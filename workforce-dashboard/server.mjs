import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root=path.dirname(fileURLToPath(import.meta.url));
const staticRoot=path.join(root,"workforce-dashboard");
const port=Number(process.env.PORT||8787);
const OPENAI_MODEL=process.env.OPENAI_MODEL||"gpt-5-mini";

const employees=JSON.parse(await fs.readFile(path.join(staticRoot,"workforce.agents.json"),"utf8")).agents;
const memory=[];

function json(res,status,data){res.writeHead(status,{"content-type":"application/json","access-control-allow-origin":"*"});res.end(JSON.stringify(data));}
function body(req){return new Promise((resolve,reject)=>{let s="";req.on("data",c=>s+=c);req.on("end",()=>{try{resolve(s?JSON.parse(s):{})}catch(e){reject(e)}});});}
function promptFor(agent){
 return "You are "+agent.name+", the "+agent.department+" AI employee at Hardlaunch. You report to "+agent.reports_to+". Work like a reliable company employee: be concise, practical, preserve context, never invent completed actions, and escalate approvals to Mayank when an external or irreversible action is required.";
}
async function callModel(agent,messages){
 if(!process.env.OPENAI_API_KEY) return {text:"AI provider is not configured yet. Add OPENAI_API_KEY to the server environment, then retry.",configured:false};
 const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{"content-type":"application/json","authorization:"Bearer "+process.env.OPENAI_API_KEY},body:JSON.stringify({model:OPENAI_MODEL,instructions:promptFor(agent),input:messages})});
 if(!r.ok) return {text:"Model request failed ("+r.status+"). Check the server logs and API configuration.",configured:true,error:await r.text()};
 const d=await r.json();
 return {text:d.output_text||"No response returned.",configured:true};
}
function safeFile(p){return path.resolve(staticRoot,p.replace(/^\/+/, ""));}
const server=http.createServer(async(req,res)=>{
 try{
  if(req.method==="OPTIONS"){res.writeHead(204,{"access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"content-type"});return res.end();}
  if(req.url==="/api/health") return json(res,200,{ok:true,provider:!!process.env.OPENAI_API_KEY,model:OPENAI_MODEL,employees:employees.length});
  if(req.url==="/api/employees"&&req.method==="GET") return json(res,200,{employees});
  if(req.url==="/api/memory"&&req.method==="GET") return json(res,200,{memory});
  if(req.url==="/api/chat"&&req.method==="POST"){
   const b=await body(req); const agent=employees.find(x=>x.id===b.agentId)||employees[0];
   const messages=[...(b.history||[]).slice(-12),{role:"user",content:String(b.message||"")}];
   const out=await callModel(agent,messages);
   memory.push({time:new Date().toISOString(),agent:agent.name,user:b.message,response:out.text});
   return json(res,200,{agent:agent.name,...out});
  }
  if(req.url==="/api/command"&&req.method==="POST"){
   const b=await body(req);
   const ops=employees.find(x=>x.id==="ops")||employees[0];
   const out=await callModel(ops,[{role:"user",content:"Act as Operations Manager. Break this owner request into a short execution plan, name the responsible AI employees, dependencies, and what needs Mayank's approval. Request: "+String(b.message||"")}]);
   return json(res,200,{...out,manager:ops.name});
  }
  if(req.url?.startsWith("/api/")) return json(res,404,{error:"API route not found"});
  let file=req.url===" /"?"/index.html":(req.url||"/index.html").split("?")[0];
  if(file==="/") file="/index.html";
  const p=safeFile(file);
  const data=await fs.readFile(p);
  const ext=path.extname(p);
  const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json"};
  res.writeHead(200,{"content-type":types[ext]||"application/octet-stream"});res.end(data);
 }catch(e){json(res,500,{error:e.message});}
});
server.listen(port,()=>console.log("Hardlaunch Workforce running on http://localhost:"+port));
