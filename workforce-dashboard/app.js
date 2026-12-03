
const employees = [
 {id:"ops",name:"AI Operations Manager",role:"Command & orchestration",dept:"Operations",initials:"OM",desc:"Coordinates every department, prioritises work and escalates decisions to Mayank.",tools:["CRM","Tasks","Memory"]},
 {id:"research",name:"Lead Researcher",role:"Market intelligence",dept:"Growth",initials:"LR",desc:"Finds target companies, decision makers and verified contact intelligence.",tools:["Research","CRM"]},
 {id:"lg1",name:"Lead Generator 01",role:"Outbound acquisition",dept:"Sales",initials:"L1",desc:"Builds targeted prospect lists from approved sources and campaigns.",tools:["Prospecting","CRM"]},
 {id:"lg2",name:"Lead Generator 02",role:"Outbound acquisition",dept:"Sales",initials:"L2",desc:"Runs a second prospecting lane and keeps lead volume consistent.",tools:["Prospecting","CRM"]},
 {id:"lq1",name:"Lead Qualifier 01",role:"Qualification",dept:"Sales",initials:"Q1",desc:"Scores inbound and outbound leads as HOT, WARM or COLD.",tools:["Qualification","CRM"]},
 {id:"lq2",name:"Lead Qualifier 02",role:"Qualification",dept:"Sales",initials:"Q2",desc:"Validates fit, intent, budget and next action before handoff.",tools:["Qualification","CRM"]},
 {id:"salesmgr",name:"Sales Manager",role:"Pipeline management",dept:"Sales",initials:"SM",desc:"Owns the sales pipeline, targets, follow-ups and rep allocation.",tools:["Pipeline","Reports"]},
 {id:"sa1",name:"Sales Agent 01",role:"Closing",dept:"Sales",initials:"S1",desc:"Works qualified opportunities through meetings, proposals and close.",tools:["CRM","Email"]},
 {id:"sa2",name:"Sales Agent 02",role:"Closing",dept:"Sales",initials:"S2",desc:"Handles assigned opportunities and keeps next steps current.",tools:["CRM","Email"]},
 {id:"sa3",name:"Sales Agent 03",role:"Closing",dept:"Sales",initials:"S3",desc:"Runs another closing lane with structured follow-up.",tools:["CRM","Email"]},
 {id:"email",name:"Email Agent",role:"Email operations",dept:"Communication",initials:"EA",desc:"Drafts, personalises and queues approved outreach and follow-ups.",tools:["Email","Templates"]},
 {id:"content",name:"Content Agent",role:"Content & brand",dept:"Marketing",initials:"CA",desc:"Creates campaign copy, social content and sales enablement material.",tools:["Content","Brand"]},
 {id:"ea",name:"Executive Assistant",role:"Owner support",dept:"Executive",initials:"EX",desc:"Manages priorities, reminders, meetings, briefs and owner requests.",tools:["Calendar","Tasks"]},
 {id:"finance",name:"Finance Agent",role:"Finance operations",dept:"Finance",initials:"FI",desc:"Tracks invoices, expenses, collections and basic business reporting.",tools:["Finance","Reports"]},
 {id:"tech",name:"Technical Agent",role:"Technical operations",dept:"Technology",initials:"TA",desc:"Monitors integrations, automations, deployments and technical tasks.",tools:["Systems","Logs"]},
 {id:"hr1",name:"HR Agent 01",role:"People operations",dept:"HR",initials:"H1",desc:"Maintains employee records, onboarding and routine people workflows.",tools:["People","Tasks"]},
 {id:"hr2",name:"HR Agent 02",role:"Recruiting & support",dept:"HR",initials:"H2",desc:"Supports recruitment pipelines, interview coordination and HR requests.",tools:["Recruiting","People"]}
];

var state={page:"dashboard",search:""};

function card(e){
 return '<article class="card employee" onclick="openEmployee(\''+e.id+'\')">'+
 '<div class="employee-top"><div class="avatar">'+e.initials+'</div><span class="status">● Online</span></div>'+
 '<h4>'+e.name+'</h4><p>'+e.role+'</p><div class="employee-footer"><span>'+e.dept+'</span><span>'+e.tools.length+' tools →</span></div></article>';
}
function activityRow(a){return '<div class="activity-row"><div class="dot"></div><div>'+a.text+'</div><span>'+a.time+'</span></div>';}
function recent(){return [
 {text:"Lead Researcher added 8 new prospects",time:"4m ago"},
 {text:"Sales Manager assigned 3 HOT leads",time:"11m ago"},
 {text:"Email Agent completed follow-up batch",time:"19m ago"}
];}

function dashboard(){
 return '<div class="hero"><div><div class="eyebrow">AI WORKFORCE</div><h2>Command Center</h2><p>One coordinated team. One shared operating picture.</p></div><button class="primary" onclick="showCreateEmployee()">＋ Create Employee</button></div>'+
 '<div class="stats"><div class="card stat"><span>Active Employees</span><strong>'+employees.length+'</strong><em>All systems nominal</em></div>'+
 '<div class="card stat"><span>Open Leads</span><strong>24</strong><em>+6 today</em></div>'+
 '<div class="card stat"><span>Tasks Running</span><strong>12</strong><em>8 completed today</em></div>'+
 '<div class="card stat"><span>Pipeline Value</span><strong>₹5.8L</strong><em>MTD</em></div></div>'+
 '<div class="section-head"><h3>Workforce</h3><span class="muted">Click any employee to open their workspace</span></div>'+
 '<div class="employees">'+employees.slice(0,9).map(card).join("")+'</div>'+
 '<div class="section-head"><h3>Recent Activity</h3><button class="icon-btn" onclick="navigate(\'activity\')">View all</button></div>'+
 '<div class="panel activity">'+recent().map(activityRow).join("")+'</div>';
}
function employeesPage(){
 var list=employees.filter(function(e){return (e.name+" "+e.role+" "+e.dept).toLowerCase().indexOf(state.search.toLowerCase())>-1;});
 return '<div class="hero"><div><div class="eyebrow">TEAM</div><h2>Employees</h2><p>Manage and inspect every AI worker.</p></div><button class="primary" onclick="showCreateEmployee()">＋ Create Employee</button></div><div class="employees">'+list.map(card).join("")+'</div>';
}
function activityPage(){return '<div class="hero"><div><div class="eyebrow">AUDIT LOG</div><h2>Activity</h2><p>Latest workforce events and decisions.</p></div></div><div class="panel activity">'+recent().concat([{text:"Operations Manager reviewed the sales queue",time:"28m ago"},{text:"Lead Qualifier 02 updated 4 records",time:"41m ago"},{text:"Email Agent prepared 7 follow-ups",time:"1h ago"}]).map(activityRow).join("")+'</div>';}
function simplePage(title,sub,action,msg){return '<div class="hero"><div><div class="eyebrow">WORKSPACE</div><h2>'+title+'</h2><p>'+sub+'</p></div><button class="primary" onclick="toast(\''+action+' is ready to configure\')">＋ '+action+'</button></div><div class="panel empty">'+msg+'</div>';}

function pageContent(){
 if(state.page==="employees")return employeesPage();
 if(state.page==="crm")return simplePage("CRM & Leads","Shared lead intelligence for the entire workforce.","Create Lead","CRM is ready for shared lead records. The next layer connects persistent lead storage.");
 if(state.page==="tasks")return simplePage("Tasks","Work assigned across the AI workforce.","Create Task","Tasks will be routed through the Operations Manager and tracked here.");
 if(state.page==="activity")return activityPage();
 return dashboard();
}
function render(){
 var nav=["dashboard","employees","crm","tasks","activity"];
 var navHtml=nav.map(function(p){return '<button class="'+(state.page===p?"active":"")+'" onclick="navigate(\''+p+'\')">'+p.charAt(0).toUpperCase()+p.slice(1)+'</button>';}).join("");
 document.getElementById("app").innerHTML='<div class="app"><aside class="sidebar"><div class="brand"><div class="brand-mark">H</div><div><h1>HARDLAUNCH AI</h1><p>WORKFORCE COMMAND CENTER</p></div></div><nav class="nav">'+navHtml+'</nav><div class="owner"><small>OWNER</small><strong>Mayank</strong><small>Command access · Online</small></div></aside><main class="main"><header class="topbar"><div class="crumb">Hardlaunch / '+state.page+'</div><div class="top-actions"><input class="search" placeholder="Search workforce…" value="'+state.search+'" oninput="setSearch(this.value)"><button class="icon-btn" onclick="showNotifications()">🔔</button><button class="icon-btn" onclick="showSettings()">⚙</button></div></header><section class="page">'+pageContent()+'</section></main></div>';
}
function navigate(p){state.page=p;render();}
function setSearch(v){state.search=v;render();}
function showModal(html){document.body.insertAdjacentHTML("beforeend",'<div id="modalRoot" class="modal-backdrop" onclick="if(event.target===this)closeModal()">'+html+'</div>');}
function closeModal(){var m=document.getElementById("modalRoot");if(m)m.remove();}
function openEmployee(id){
 var e=employees.find(function(x){return x.id===id;});
 showModal('<div class="modal"><div class="employee-top"><div><div class="eyebrow">'+e.dept+'</div><h3>'+e.name+'</h3></div><span class="status">● Online</span></div><p><strong>'+e.role+'</strong><br>'+e.desc+'</p><p>Connected tools: '+e.tools.join(", ")+'.</p><div class="modal-actions"><button class="icon-btn" onclick="closeModal()">Close</button><button class="primary" onclick="toast(\'Workspace opened\')">Open Workspace</button></div></div>');
}
function showCreateEmployee(){
 showModal('<div class="modal"><h3>Create AI Employee</h3><p>Provisioning is wired into the workforce UI. Model, tools, permissions and memory will attach in the next layer.</p><div class="grid2"><div><label>Name</label><input id="newName" class="search" style="width:100%;margin-top:7px" placeholder="Proposal Agent"></div><div><label>Role</label><input id="newRole" class="search" style="width:100%;margin-top:7px" placeholder="Sales Operations"></div></div><div class="modal-actions"><button class="icon-btn" onclick="closeModal()">Cancel</button><button class="primary" onclick="createEmployee()">Create</button></div></div>');
}
function createEmployee(){
 var name=(document.getElementById("newName")||{}).value||"";
 if(!name.trim()){toast("Enter an employee name");return;}
 var role=(document.getElementById("newRole")||{}).value||"AI Employee";
 employees.push({id:"custom-"+Date.now(),name:name.trim(),role:role,dept:"Custom",initials:name.trim().split(" ").map(function(x){return x[0];}).slice(0,2).join("").toUpperCase(),desc:"New AI employee awaiting model, tools and operating instructions.",tools:["Tasks"]});
 closeModal();state.page="employees";render();toast("Employee created");
}
function showNotifications(){showModal('<div class="modal"><h3>Notifications</h3><p>3 workforce events need your attention.</p><div class="activity">'+recent().map(activityRow).join("")+'</div><div class="modal-actions"><button class="primary" onclick="closeModal()">Done</button></div></div>');}
function showSettings(){showModal('<div class="modal"><h3>Workforce Settings</h3><p>Settings are ready for model provider, API keys, approvals, memory and notification preferences.</p><div class="modal-actions"><button class="primary" onclick="closeModal()">Close</button></div></div>');}
function toast(msg){closeModal();var n=document.createElement("div");n.textContent=msg;n.style.cssText="position:fixed;right:24px;bottom:24px;background:#6d4aff;color:white;padding:12px 16px;border-radius:10px;z-index:20";document.body.appendChild(n);setTimeout(function(){n.remove();},2200);}
window.navigate=navigate;window.setSearch=setSearch;window.openEmployee=openEmployee;window.showCreateEmployee=showCreateEmployee;window.createEmployee=createEmployee;window.showNotifications=showNotifications;window.showSettings=showSettings;window.closeModal=closeModal;window.toast=toast;
render();
