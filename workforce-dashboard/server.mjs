import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import * as db from "./data-store.mjs";

function loadDotEnv(file) {
  try {
    const raw = fs.readFileSync(file, "utf8");
    for (const line of raw.split(/\\r?\\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const i = trimmed.indexOf("=");
      if (i < 1) continue;
      const key = trimmed.slice(0, i).trim();
      let value = trimmed.slice(i + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = value;
    }
  } catch {}
}

const root = path.dirname(fileURLToPath(import.meta.url));
loadDotEnv(path.join(root, "..", ".env"));
loadDotEnv(path.join(root, ".env"));
const staticRoot = root;
const port = Number(process.env.PORT || 8787);
const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const roster = JSON.parse(await fs.readFile(path.join(staticRoot, "workforce.agents.json"), "utf8")).agents;

function json(res, status, data) {
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
    "access-control-allow-headers": "content-type"
  });
  res.end(JSON.stringify(data));
}
function body(req) {
  return new Promise((resolve, reject) => {
    let s = "";
    req.on("data", c => s += c);
    req.on("end", () => {
      try { resolve(s ? JSON.parse(s) : {}); } catch (e) { reject(e); }
    });
  });
}
function agent(id) { return roster.find(x => x.id === id) || roster[0]; }

async function ai(a, input, jsonMode = false) {
  if (!process.env.GEMINI_API_KEY) {
    return { text: "AI provider is not configured. Set GEMINI_API_KEY on the server.", configured: false };
  }
  const instructions = [
    "You are " + a.name + ", an AI employee at Hardlaunch.",
    "Department: " + a.department + ". Reports to: " + a.reports_to + ".",
    "Work like a real employee inside a coordinated company.",
    "Be practical, concise and truthful about what you actually executed.",
    "Never claim an external action happened unless a connected tool or API confirms it.",
    "Escalate decisions requiring Mayank's approval instead of pretending approval exists."
  ].join(" ");

  const prompt = instructions + "\n\n" + (Array.isArray(input)
    ? input.map(m => (m.role || "user") + ": " + (typeof m.content === "string" ? m.content : JSON.stringify(m.content))).join("\n")
    : String(input));

  const payload = {
    contents: [{ role: "user", parts: [{ text: prompt }] }]
  };

  const url = "https://generativelanguage.googleapis.com/v1beta/models/" +
    model + ":generateContent";

  const r = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": process.env.GEMINI_API_KEY
    },
    body: JSON.stringify(payload)
  });

  const x = await r.json().catch(() => ({}));
  if (!r.ok) {
    return {
      text: "Gemini request failed: " + r.status + " " + (x.error?.message || "Unknown error"),
      configured: true
    };
  }

  const text = x.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "No response returned.";
  if (jsonMode) {
    const cleaned = text.replace(/^\s*\`\`\`json\s*/i, "").replace(/\s*\`\`\`\s*$/i, "");
    return { text: cleaned, configured: true };
  }
  return { text, configured: true };
}

function needsApproval(text) {
  return /\b(send|email|mail|purchase|pay|refund|delete|remove|publish|post|hire|fire|contract|commit|transfer)\b/i.test(text);
}

async function planCommand(command) {
  const ops = agent("ops");
  const prompt = [{
    role: "user",
    content: [
      "Owner command:",
      command,
      "",
      "Create an execution plan for the workforce.",
      "Return strict JSON with this shape:",
      '{"objective":"string","tasks":[{"title":"string","description":"string","agent_id":"one of the roster ids","priority":"LOW|MEDIUM|HIGH|URGENT","requires_approval":true}],"dependencies":["string"],"risks":["string"]}',
      "Use only real roster agent ids."
    ].join("\n")
  }];
  const out = await ai(ops, prompt, true);
  try { return { ...out, plan: JSON.parse(out.text) }; }
  catch { return { ...out, plan: null }; }
}

async function delegate(fromAgentId, toAgentId, message) {
  const from = agent(fromAgentId), to = agent(toAgentId);
  const out = await ai(to, [{ role: "user", content: "Internal delegation from " + from.name + ": " + message + "\nReturn the work result and any blocker. Do not claim external actions." }]);
  await db.add("activity", { type: "delegation", agent: from.name, text: "Delegated to " + to.name, detail: out.text });
  await db.add("memory", { agent_id: to.id, agent: to.name, content: "Delegation from " + from.name + ": " + message, response: out.text });
  return { from: from.name, to: to.name, ...out };
}

async function dispatchTask(task) {
  const a = agent(task.assigned_to || "ops");
  const prompt = [{
    role: "user",
    content: [
      "You are receiving a task from the Operations Manager.",
      "Task title: " + task.title,
      "Task description: " + (task.description || ""),
      "Priority: " + (task.priority || "MEDIUM"),
      "Execute only what is possible with the currently available tools/context.",
      "If the task requires an external action that is not connected, produce the exact next action and mark it blocked.",
      "Return a concise execution result with status, result, next_action and approval_needed."
    ].join("\n")
  }];
  const out = await ai(a, prompt);
  const approval = task.requires_approval || needsApproval(task.title + " " + (task.description || ""));
  await db.update("tasks", task.id, {
    status: approval ? "WAITING_APPROVAL" : "COMPLETED",
    result: out.text,
    completed_by: a.name
  });
  await db.add("activity", {
    type: approval ? "approval_required" : "task_completed",
    agent: a.name,
    text: task.title,
    detail: out.text
  });
  await db.add("memory", { agent_id: a.id, agent: a.name, content: task.title, response: out.text });
  if (approval) await db.add("approvals", {
    task_id: task.id,
    requested_by: a.name,
    reason: "This task may cause an external or irreversible action.",
    status: "PENDING"
  });
  return { agent: a.name, ...out, status: approval ? "WAITING_APPROVAL" : "COMPLETED" };
}

const srv = http.createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") return json(res, 204, {});
    const url = new URL(req.url, "http://localhost");
    const p = url.pathname;

    if (p === "/api/health") return json(res, 200, {
      ok: true, provider: !!process.env.GEMINI_API_KEY, model, employees: roster.length
    });
    if (p === "/api/employees") return json(res, 200, { employees: roster });
    if (p === "/api/tools") return json(res, 200, { tools: { web_research: { mode: "planned", permission: "research" }, crm: { mode: "internal", permission: "crm" }, email: { mode: "approval", permission: "email" }, calendar: { mode: "approval", permission: "calendar" }, finance: { mode: "approval", permission: "finance" }, code: { mode: "approval", permission: "technical" } } });
    if (p === "/api/data") return json(res, 200, await db.list());

    if (p === "/api/chat" && req.method === "POST") {
      const b = await body(req), a = agent(b.agentId);
      const message = String(b.message || "");
      const out = await ai(a, [...(b.history || []).slice(-12), { role: "user", content: message }]);
      await db.add("activity", { type: "chat", agent: a.name, text: message, detail: out.text });
      await db.add("memory", { agent_id: a.id, agent: a.name, content: message, response: out.text });
      return json(res, 200, { agent: a.name, ...out });
    }

    if (p === "/api/command" && req.method === "POST") {
      const b = await body(req), command = String(b.message || "");
      const planned = await planCommand(command);
      const plan = planned.plan;
      if (!plan?.tasks?.length) return json(res, 200, { manager: agent("ops").name, ...planned, status: "PLAN_ONLY" });

      const created = [];
      for (const t of plan.tasks) {
        const a = agent(t.agent_id);
        created.push(await db.add("tasks", {
          title: t.title,
          description: t.description,
          status: "QUEUED",
          owner: "Mayank",
          assigned_to: a.id,
          assigned_name: a.name,
          priority: t.priority || "MEDIUM",
          requires_approval: !!t.requires_approval
        }));
      }
      await db.add("activity", { type: "command", agent: agent("ops").name, text: command, detail: JSON.stringify(plan) });
      return json(res, 200, { manager: agent("ops").name, ...planned, tasks: created, status: "QUEUED" });
    }

    if (p === "/api/delegate" && req.method === "POST") {
      const b = await body(req);
      if (!b.fromAgentId || !b.toAgentId || !b.message) return json(res, 400, { error: "fromAgentId, toAgentId and message are required" });
      return json(res, 200, await delegate(b.fromAgentId, b.toAgentId, String(b.message)));
    }

    if (p === "/api/dispatch" && req.method === "POST") {
      const b = await body(req);
      if (b.taskId) {
        const d = await db.list();
        const task = (d.tasks || []).find(x => x.id === b.taskId);
        if (!task) return json(res, 404, { error: "Task not found" });
        return json(res, 200, await dispatchTask(task));
      }
      const d = await db.list();
      const queued = (d.tasks || []).filter(x => ["QUEUED", "PLANNED"].includes(x.status)).slice(0, Number(b.limit || 5));
      const results = [];
      for (const task of queued) results.push(await dispatchTask(task));
      return json(res, 200, { dispatched: results.length, results });
    }

    if (p === "/api/leads" && req.method === "POST") {
      const b = await body(req);
      return json(res, 201, { lead: await db.add("leads", {
        name: b.name || "", company: b.company || "", email: b.email || "", phone: b.phone || "",
        status: b.status || "NEW", owner: b.owner || "lq1"
      }) });
    }

    if (p === "/api/tasks" && req.method === "POST") {
      const b = await body(req);
      return json(res, 201, { task: await db.add("tasks", {
        title: b.title || "", description: b.description || "", status: b.status || "TODO",
        assigned_to: b.assigned_to || "ops", priority: b.priority || "MEDIUM"
      }) });
    }

    if (p.startsWith("/api/tasks/") && req.method === "PATCH") {
      const id = p.split("/").pop(), b = await body(req);
      const task = await db.update("tasks", id, b);
      if (!task) return json(res, 404, { error: "Task not found" });
      return json(res, 200, { task });
    }

    if (p === "/api/approvals" && req.method === "GET") {
      const d = await db.list();
      return json(res, 200, { approvals: d.approvals || [] });
    }

    if (p.startsWith("/api/approvals/") && req.method === "PATCH") {
      const id = p.split("/").pop(), b = await body(req);
      const approval = await db.update("approvals", id, {
        status: b.status || "PENDING",
        decided_by: "Mayank",
        decision_note: b.decision_note || ""
      });
      if (!approval) return json(res, 404, { error: "Approval not found" });
      if (approval.status === "APPROVED" && approval.task_id) {
        const d = await db.list();
        const task = (d.tasks || []).find(x => x.id === approval.task_id);
        if (task) await db.update("tasks", task.id, { status: "QUEUED" });
      }
      return json(res, 200, { approval });
    }

    if (p.startsWith("/api/")) return json(res, 404, { error: "Not found" });

    let file = p === "/" ? "/index.html" : p;
    const safe = path.resolve(staticRoot, file.replace(/^\/+/, ""));
    const data = await fs.readFile(safe);
    const ext = path.extname(safe);
    const types = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".json":"application/json" };
    res.writeHead(200, { "content-type": types[ext] || "application/octet-stream" });
    res.end(data);
  } catch (e) {
    json(res, 500, { error: e.message });
  }
});
srv.listen(port, () => console.log("Hardlaunch Workforce: http://localhost:" + port));
