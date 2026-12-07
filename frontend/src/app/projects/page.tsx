import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LogoutButton from "../logout-button";

export default async function ProjectsPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return (
    <main className="boxes-page">
      <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
      <div className="boxes-content">
        <p className="eyebrow">WORK IN PROGRESS</p>
        <div className="boxes-heading"><div><h1>Projects<span>.</span></h1><p className="boxes-intro">Turn goals into organized work, milestones and tasks.</p></div><span className="boxes-count">IN DEVELOPMENT</span></div>
        <div className="box-content-panel"><div className="box-content-empty"><span className="empty-box-symbol">◷</span><h3>Your Projects space is being built.</h3><p>The Projects module will have project overviews, tasks and subtasks, priorities, due dates and progress tracking, with links to related Cartons and Files.</p><small>Project and task creation are not available yet.</small></div></div>
      </div>
    </main>
  );
}
