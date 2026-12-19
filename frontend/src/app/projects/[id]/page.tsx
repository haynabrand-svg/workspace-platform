"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../../logout-button";

type Task = { id:number; title:string; description:string; status:"todo"|"in_progress"|"done"; priority:string; due_date:string|null; assignee:number|null; assignee_username:string|null };
type Project = { id:number; owner:number; workspace:number|null; name:string; description:string; status:string; priority:string; due_date:string|null; tasks:Task[]; task_count:number; completed_task_count:number; team_roles:Record<string,string>; can_manage:boolean };
type Member = { user_id:number; username:string; role:string };

function deadlineLabel(value:string|null) {
  if (!value) return "No deadline set";
  const due = new Date(value + "T00:00:00");
  const today = new Date(); today.setHours(0,0,0,0);
  const days = Math.ceil((due.getTime()-today.getTime())/86400000);
  if (days < 0) return "Overdue by " + Math.abs(days) + (Math.abs(days)===1?" day":" days");
  if (days === 0) return "Due today";
  if (days <= 7) return "Due in " + days + (days===1?" day":" days");
  return "Due " + due.toLocaleDateString();
}

export default function ProjectDetailPage() {
  const params = useParams<{id:string}>();
  const id = params.id;
  const [project,setProject]=useState<Project|null>(null);
  const [members,setMembers]=useState<Member[]>([]);
  const [roleDrafts,setRoleDrafts]=useState<Record<string,string>>({});
  const [roleSaving,setRoleSaving]=useState<number|null>(null);
  const [taskTitle,setTaskTitle]=useState("");
  const [taskDue,setTaskDue]=useState("");
  const [taskAssignee,setTaskAssignee]=useState("");
  const [taskPriority,setTaskPriority]=useState("medium");
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");

  const load=useCallback(async()=>{
    try {
      const response=await fetch("/api/projects/"+id,{cache:"no-store"});
      const data=await response.json();
      if(!response.ok) throw new Error(data.detail||"Project could not be loaded.");
      setProject(data);
      setRoleDrafts(data.team_roles||{});
      if(data.workspace){
        const m=await fetch("/api/workspaces/"+data.workspace+"/members",{cache:"no-store"});
        if(m.ok) setMembers(await m.json());
      } else {
        setMembers([{user_id:data.owner,username:"Project owner",role:"owner"}]);
      }
    } catch(e) { setError(e instanceof Error?e.message:"Project could not be loaded."); }
    finally { setLoading(false); }
  },[id]);
  useEffect(()=>{void Promise.resolve().then(load);},[load]);

  async function saveTeamRole(member:Member) {
    if(!project||!project.can_manage) return;
    setRoleSaving(member.user_id);setError("");setNotice("");
    const next={...(project.team_roles||{})};
    const value=(roleDrafts[String(member.user_id)]||"").trim();
    if(value) next[String(member.user_id)]=value; else delete next[String(member.user_id)];
    try {
      const response=await fetch("/api/projects/"+id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({team_roles:next})});
      const data=await response.json().catch(()=>null);
      if(!response.ok) throw new Error(data?.team_roles?.[0]||data?.detail||"Team role could not be saved.");
      setProject(data);setRoleDrafts(data.team_roles||{});setNotice("Team responsibility saved for "+member.username+".");
    } catch(e) {setError(e instanceof Error?e.message:"Team role could not be saved.");}
    finally {setRoleSaving(null);}
  }

  async function updateTask(task:Task, patch:Partial<Task>) {
    setError(""); setNotice("");
    const response=await fetch("/api/projects/tasks/"+task.id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify(patch)});
    if(!response.ok){const d=await response.json().catch(()=>null);setError(d?.detail||"Task could not be updated.");return;}
    setNotice("Task updated."); await load();
  }
  async function createTask(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(!project||!taskTitle.trim()) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const response=await fetch("/api/projects/tasks",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({project:project.id,title:taskTitle.trim(),due_date:taskDue||null,priority:taskPriority,assignee:taskAssignee?Number(taskAssignee):null})});
      const data=await response.json().catch(()=>null);
      if(!response.ok) throw new Error(data?.detail||data?.assignee?.[0]||"Task could not be created.");
      setTaskTitle("");setTaskDue("");setTaskAssignee("");setTaskPriority("medium");setNotice("Task added to the project.");await load();
    } catch(e) {setError(e instanceof Error?e.message:"Task could not be created.");}
    finally {setSaving(false);}
  }

  const tasks=project?.tasks||[];
  const completed=tasks.filter(t=>t.status==="done").length;
  const progress=tasks.length?Math.round(completed/tasks.length*100):0;
  const due=project?.due_date?deadlineLabel(project.due_date):"No project deadline";
  const dueUrgent=project?.due_date?deadlineLabel(project.due_date).startsWith("Overdue")||deadlineLabel(project.due_date)==="Due today"||deadlineLabel(project.due_date).startsWith("Due in "):false;
  const urgentTasks=tasks.filter(task=>task.status!=="done"&&task.due_date&&(deadlineLabel(task.due_date).startsWith("Overdue")||deadlineLabel(task.due_date)==="Due today"||deadlineLabel(task.due_date).startsWith("Due in ")));
  const projectNeedsAttention=dueUrgent||urgentTasks.length>0;

  if(loading) return <main className="boxes-page"><div className="boxes-content"><p>Loading project workspace…</p></div></main>;
  if(!project) return <main className="boxes-page"><div className="boxes-content"><p className="boxes-error">{error||"Project not found."}</p><Link className="box-open-button" href="/projects">Back to Projects</Link></div></main>;

  return <div className="workspace-app">
    <aside className="sidebar"><Link className="brand" href="/">CampusFlow<span>.</span></Link><div className="sidebar-label">PROJECT WORKSPACE</div><nav className="side-nav"><Link className="nav-link" href="/">⌂ Overview</Link><Link className="nav-link" href="/projects">◷ All projects</Link><Link className="nav-link" href="/workspaces">◎ Shared Workspaces</Link><Link className="nav-link" href="/files">▤ Files</Link></nav></aside>
    <main className="main-content"><header className="topbar"><div><p className="topbar-kicker">TEAM PROJECT · OVERVIEW</p><p className="topbar-title">{project.name}</p></div><LogoutButton/></header>
      <div className="dashboard-content project-detail-content">
        <div className="project-detail-heading"><div><p className="eyebrow">PROJECT WORKSPACE</p><h1>{project.name}</h1><p>{project.description||"Your team's shared space for tasks, deadlines and progress."}</p></div><Link className="box-open-button" href="/projects">← All projects</Link></div>
        <div className="project-detail-metrics">
          <article><small>PROGRESS</small><strong>{progress}%</strong><div className="project-progress-track"><span style={{width:progress+"%"}}/></div><span>{completed} of {tasks.length} tasks complete</span></article>
          <article><small>PROJECT STATUS</small><strong>{project.status.replace("_"," ")}</strong><span>{project.priority} priority</span></article>
          <article className={dueUrgent?"project-deadline-urgent":""}><small>PROJECT DEADLINE</small><strong>{due}</strong><span>{project.due_date||"Set a deadline in project settings"}</span></article>
          <article><small>TEAM</small><strong>{members.length} members</strong><span>{project.workspace?"Shared workspace":"Personal project"}</span></article>
        </div>
        {projectNeedsAttention?<section className="project-deadline-alert" role="status"><div><p className="eyebrow">DEADLINE REMINDER</p><h2>Some deadlines need attention</h2><p>{dueUrgent?"Project deadline: "+due+". ":""}{urgentTasks.length?urgentTasks.length+" open task"+(urgentTasks.length===1?"":"s")+" due within 7 days or overdue.":""}</p></div>{urgentTasks.length?<ul>{urgentTasks.map(task=><li key={task.id}><strong>{task.title}</strong><span>{deadlineLabel(task.due_date)}{task.assignee_username?" · "+task.assignee_username:""}</span></li>)}</ul>:null}</section>:null}
        {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p className="form-success" role="status">{notice}</p>}
        <section className="dashboard-panel project-team-roles">
          <div className="panel-heading"><div><p className="eyebrow">WHO DOES WHAT</p><h2>Team roles &amp; responsibilities</h2><p>Give each teammate a clear role in this project. You can still assign individual tasks below.</p></div></div>
          <div className="project-team-role-list">{members.map(member=><div className="project-team-role-row" key={member.user_id}>
            <div className="project-team-role-member"><strong>{member.username}</strong><small>Workspace access: {member.role}</small></div>
            <label>Project role<input maxLength={80} value={roleDrafts[String(member.user_id)]||""} disabled={!project.can_manage} onChange={e=>setRoleDrafts(current=>({...current,[String(member.user_id)]:e.target.value}))} placeholder="e.g. Research lead, designer, presenter"/></label>
            <button type="button" className="primary-button" disabled={!project.can_manage||roleSaving===member.user_id} onClick={()=>void saveTeamRole(member)}>{roleSaving===member.user_id?"Saving…":"Save role"}</button>
          </div>)}</div>
          {!project.can_manage?<p className="studio-muted">Only the project owner or a workspace owner/admin can edit team roles.</p>:null}
        </section>
        <section className="dashboard-panel project-task-create"><div className="panel-heading"><div><p className="eyebrow">DIVIDE THE WORK</p><h2>Assign a task</h2><p>Give each teammate a clear responsibility and deadline.</p></div></div>
          <form className="journey-profile-form" onSubmit={createTask}>
            <label>Task title<input value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} placeholder="e.g. Research local water data" required/></label>
            <label>Responsible teammate<select value={taskAssignee} onChange={e=>setTaskAssignee(e.target.value)}><option value="">Unassigned</option>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.username}</option>)}</select></label>
            <label>Task deadline<input type="date" value={taskDue} onChange={e=>setTaskDue(e.target.value)}/></label>
            <label>Priority<select value={taskPriority} onChange={e=>setTaskPriority(e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
            <div className="journey-form-actions"><button className="primary-button" disabled={saving||!taskTitle.trim()}>{saving?"Adding…":"Add task"}</button></div>
          </form>
        </section>
        <section className="project-kanban-section"><div className="boxes-section-title"><div><p className="eyebrow">TEAM EXECUTION</p><h2>Project board</h2></div><span className="boxes-count">{tasks.length} TASKS</span></div>
          <div className="project-kanban">{(["todo","in_progress","done"] as const).map(status=><section className="project-kanban-column" key={status}><h3>{status==="todo"?"To do":status==="in_progress"?"In progress":"Completed"} <span>{tasks.filter(t=>t.status===status).length}</span></h3>{tasks.filter(t=>t.status===status).map(task=><article className="project-kanban-task" key={task.id}><strong>{task.title}</strong><small>{task.assignee_username?"Assigned to "+task.assignee_username:"No owner assigned"}</small><small className={task.due_date&&(deadlineLabel(task.due_date).startsWith("Overdue")||deadlineLabel(task.due_date)==="Due today"||deadlineLabel(task.due_date).startsWith("Due in "))?"project-task-deadline-urgent":""}>{task.due_date?deadlineLabel(task.due_date):"No task deadline"}</small><div><label><span className="sr-only">Assignee</span><select value={task.assignee??""} onChange={e=>void updateTask(task,{assignee:e.target.value?Number(e.target.value):null})}><option value="">Unassigned</option>{members.map(m=><option key={m.user_id} value={m.user_id}>{m.username}</option>)}</select></label><label><span className="sr-only">Task status</span><select value={task.status} onChange={e=>void updateTask(task,{status:e.target.value as Task["status"]})}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Done</option></select></label></div></article>)}{tasks.filter(t=>t.status===status).length===0&&<p className="studio-muted">No tasks in this column.</p>}</section>)}</div>
        </section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">PEOPLE & RESPONSIBILITIES</p><h2>Team members</h2></div></div><div className="dashboard-list">{members.map(m=><div className="dashboard-list-item" key={m.user_id}><span className="box-item-icon box-color-sage">◎</span><span className="dashboard-list-copy"><strong>{m.username}</strong><small>{m.role}</small></span></div>)}</div></section>
      </div>
    </main>
  </div>;
}
