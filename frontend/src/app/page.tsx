import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LogoutButton from "./logout-button";
import OverviewCustomizer from "./overview-customizer";
import { backendFetch } from "@/lib/backend";

type BoxItem = { id: number; name: string; description: string; color: string; updated_at: string };
type NoteItem = { id: number; box: number | null; title: string; content: string; updated_at: string };
type PageItem = { id: number; box: number | null; title: string; content: string; updated_at: string };
type ActivityItem = { id: number; event_type: "created" | "updated" | "deleted"; object_type: string; title: string; url: string; created_at: string };
type DeadlineAlert = { type: "task" | "project" | "academic"; id: number; title: string; project_id: number | null; project_name: string; due_date: string; status: string; assignee: string; is_overdue: boolean };
type OverviewData = { counts: { boxes: number; notes: number; pages: number; projects: number; tasks: number; tasks_done: number; tasks_in_progress: number; tasks_overdue: number; task_completion_percent: number }; boxes: BoxItem[]; notes: NoteItem[]; pages: PageItem[]; activity: ActivityItem[]; deadline_alerts: DeadlineAlert[]; is_staff: boolean; connected: boolean };

async function getWorkspaceData(): Promise<OverviewData> {
  try {
    const response = await backendFetch("/api/v1/overview/");
    if (!response.ok) throw new Error("Workspace data unavailable");
    const overview = await response.json();
    return { ...overview, connected: true } as OverviewData;
  } catch {
    return { counts: { boxes: 0, notes: 0, pages: 0, projects: 0, tasks: 0, tasks_done: 0, tasks_in_progress: 0, tasks_overdue: 0, task_completion_percent: 0 }, boxes: [], notes: [], pages: [], activity: [], deadline_alerts: [], is_staff: false, connected: false };
  }
}
export default async function HomePage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) {
    return (
      <main className="public-home">
        <nav className="public-nav"><Link className="brand" href="/">CampusFlow<span>.</span></Link><div><Link href="/login">Se connecter</Link><Link className="public-cta" href="/register">Créer un compte</Link></div></nav>
        <section className="public-hero"><p className="eyebrow">TON ESPACE ÉTUDIANT, À TON RYTHME</p><h1>Fais de la place<br/><span>à ce qui compte.</span></h1><p className="public-lead">CampusFlow rassemble ton organisation scolaire, tes projets, tes notes et tes prochaines opportunités dans un espace pensé pour avancer sereinement.</p><div className="public-actions"><Link className="public-cta" href="/register">Commencer gratuitement →</Link><Link href="/login">J’ai déjà un compte</Link></div></section>
        <section className="public-benefits"><article><span>01</span><h2>Organise tes études</h2><p>Planifie tes cours, devoirs, examens et séances de travail avec une vue d’ensemble.</p></article><article><span>02</span><h2>Prépare tes prochaines étapes</h2><p>Centralise tes candidatures universitaires, documents, bourses et opportunités.</p></article><article><span>03</span><h2>Construis et garde tes idées</h2><p>Rassemble tes notes, projets, créations et ressources dans des espaces personnalisés.</p></article></section>
        <section className="public-explain"><div><p className="eyebrow">UN ESPACE QUI T’APPARTIENT</p><h2>Tout ce qui t’aide à avancer, au même endroit.</h2><p>Les « Boxes » sont simplement des espaces personnalisés : crée-en un pour un cours, un projet, une candidature ou toute idée que tu souhaites organiser. Tu peux y regrouper notes et pages.</p></div><div className="public-preview" aria-label="Aperçu illustratif du tableau de bord CampusFlow"><div className="preview-top"><b>CampusFlow.</b><span>TON ESPACE</span></div><div className="preview-welcome">Bonjour !<br/><strong>Par quoi veux-tu commencer ?</strong></div><div className="preview-tiles"><i>Academic Planner</i><i>Opportunity Tracker</i><i>University Applications</i><i>Student Portfolio</i></div></div></section>
        <footer className="public-footer"><b>CampusFlow.</b><span>Un espace pour apprendre, organiser et construire.</span><div><Link href="/terms">Conditions</Link><Link href="/privacy">Confidentialité</Link><Link href="/legal">Mentions légales</Link></div></footer>
      </main>
    );
  }
  const data = await getWorkspaceData();
  const recentNotes = data.notes.slice(0, 4);
  const recentBoxes = data.boxes.slice(0, 3);
  const recentPages = data.pages.slice(0, 4);
  const recentActivity = data.activity.slice(0, 8);

  return (
    <div className="workspace-app">
      <aside className="sidebar" aria-label="Workspace sidebar">
        <Link className="brand" href="/">CampusFlow<span>.</span></Link>
        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Workspace navigation">
          <Link className="nav-link active" href="/"><span className="nav-icon">⌂</span>Dashboard</Link>
          <div className="sidebar-label nav-group-label">YOUR STUDENT JOURNEY</div>
          <Link className="nav-link" href="/journey?tab=matches"><span className="nav-icon">✦</span>Opportunity Tracker</Link>
          <Link className="nav-link" href="/journey?tab=applications"><span className="nav-icon">◎</span>University Applications</Link>
          <Link className="nav-link" href="/school-life"><span className="nav-icon">▤</span>Academic Planner</Link>
          <div className="sidebar-label nav-group-label">YOUR TOOLS</div>
          <Link className="nav-link" href="/studio"><span className="nav-icon">✎</span>Student Portfolio</Link>
          <Link className="nav-link" href="/design"><span className="nav-icon">▧</span>Design Studio</Link>
          <Link className="nav-link" href="/ai"><span className="nav-icon">✧</span>AI Workspace</Link>
          <div className="sidebar-label nav-group-label">ORGANISE & COLLABORATE</div>
          <Link className="nav-link" href="/projects"><span className="nav-icon">◷</span>Projects & tasks</Link>
          <Link className="nav-link" href="/workspaces"><span className="nav-icon">◎</span>Shared Workspaces</Link>
          <Link className="nav-link" href="/meetings"><span className="nav-icon">◉</span>Meetings</Link>
          <Link className="nav-link" href="/boxes"><span className="nav-icon">▦</span>Boxes & collections</Link>
          <Link className="nav-link" href="/pages"><span className="nav-icon">▤</span>Pages</Link>
          <Link className="nav-link" href="/notes"><span className="nav-icon">▧</span>Notes</Link>
          <Link className="nav-link" href="/files"><span className="nav-icon">▤</span>Files</Link>
          <div className="sidebar-label nav-group-label">DISCOVER & HELP</div>
          <Link className="nav-link" href="/map"><span className="nav-icon">▦</span>Module directory</Link>
          <Link className="nav-link" href="/search"><span className="nav-icon">⌕</span>Search</Link>
          <Link className="nav-link" href="/guide"><span className="nav-icon">?</span>Help & guide</Link>
          <Link className="nav-link" href="/feedback"><span className="nav-icon">✉</span>Feedback</Link>
          <Link className="nav-link" href="/announcements"><span className="nav-icon">↗</span>What&apos;s new</Link>
          <Link className="nav-link" href="/announcement-preferences"><span className="nav-icon">✉</span>Email preferences</Link>
          {data.is_staff ? <><Link className="nav-link" href="/admin"><span className="nav-icon">▥</span>CampusFlow administration</Link><Link className="nav-link" href="/feedback-admin"><span className="nav-icon">✉</span>Feedback inbox</Link><Link className="nav-link" href="/opportunity-admin"><span className="nav-icon">⚙</span>Opportunity curation</Link></> : null}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-label">WORKSPACE STATUS</div>
          <div className="sidebar-status"><span className={data.connected ? "status-dot online" : "status-dot"} /><span>{data.connected ? "Services connected" : "Data unavailable"}</span></div>
          <p className="sidebar-caption">A calm place to bring your work together.</p>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div><p className="topbar-kicker">PERSONAL SPACE</p><p className="topbar-title">Dashboard</p></div>
          <div className="topbar-actions">
            <div className={data.connected ? "connection-pill connected" : "connection-pill"}><span className={data.connected ? "status-dot online" : "status-dot"} />{data.connected ? "Your workspace is up to date" : "Could not load workspace data"}</div>
            <LogoutButton />
          </div>
        </header>

        <div className="dashboard-content">
          <OverviewCustomizer panels={[
            { id: "welcome", label: "Welcome", content: <section className="welcome-section">
              <div><p className="eyebrow">YOUR WORKSPACE</p><h1>A little more room<br /><span>for what matters.</span></h1><p className="welcome-copy">A home for your ideas, resources and projects. Start with one space, then shape it around the way you work.</p><p><Link className="panel-link" href="/map">Explore all CampusFlow modules →</Link></p></div>
              <div className="welcome-aside"><span className="welcome-mark">c.</span><span className="welcome-aside-caption">YOUR CAMPUS<br />YOUR PACE</span></div>
            </section> },
            { id: "module-journey", label: "Opportunity Tracker", content: <Link className="module-card module-card-featured" href="/journey?tab=matches"><div className="module-card-top"><span className="module-number">01</span><span className="module-status">OPPORTUNITY TRACKER</span></div><h3>Opportunity Tracker</h3><p className="module-description">Discover and compare scholarships, internships, summer programmes, volunteering and other opportunities.</p><p className="module-detail">Explore opportunities →</p></Link> },
            { id: "module-school-life", label: "Academic Planner", content: <Link className="module-card" href="/school-life"><div className="module-card-top"><span className="module-number">02</span><span className="module-status">ACADEMIC PLANNER</span></div><h3>Academic Planner</h3><p className="module-description">Bring courses, assignments, exams, study sessions and academic deadlines into one organised plan.</p><p className="module-detail">Open your planner →</p></Link> },
            { id: "module-map", label: "University Application Tracker", content: <Link className="module-card" href="/journey?tab=applications"><div className="module-card-top"><span className="module-number">03</span><span className="module-status">APPLICATION TRACKER</span></div><h3>University Application Tracker</h3><p className="module-description">Keep applications, target universities, documents, deadlines and progress together as you prepare your next step.</p><p className="module-detail">Track applications →</p></Link> },
            { id: "module-ai", label: "Student Portfolio", content: <Link className="module-card" href="/studio"><div className="module-card-top"><span className="module-number">04</span><span className="module-status">STUDENT PORTFOLIO</span></div><h3>Student Portfolio</h3><p className="module-description">Collect projects, achievements, creative work and experiences in one space you can shape and share.</p><p className="module-detail">Build your portfolio →</p></Link> },
            { id: "deadline-alerts", label: "Project deadline alerts", content: <section className="dashboard-panel deadline-alert-panel"><div className="panel-heading"><div><p className="eyebrow">TEAM REMINDERS</p><h2>Deadlines needing attention</h2></div><Link className="panel-link" href="/projects">View projects →</Link></div>{data.deadline_alerts.length ? <div className="deadline-alert-list">{data.deadline_alerts.map(item => <Link className={item.is_overdue ? "deadline-alert-item overdue" : "deadline-alert-item"} key={item.type+"-"+item.id} href={item.type==="academic"?"/school-life":"/projects/"+item.project_id}><span className="deadline-alert-icon">{item.is_overdue ? "!" : "◷"}</span><span className="deadline-alert-main"><strong>{item.title}</strong><small>{item.type === "task" ? item.project_name+" · "+item.assignee : item.type === "academic" ? item.project_name+" · School Life" : "Project deadline"}</small></span><span className="deadline-alert-date">{item.is_overdue ? "Overdue" : "Due"} · {item.due_date}</span></Link>)}</div> : <p className="studio-muted">No project or task deadlines are overdue or due within the next seven days.</p>}</section> },
            { id: "progress-overview", label: "Progress overview", content: <article className="dashboard-panel progress-overview">
              <div className="panel-heading"><div><p className="eyebrow">YOUR PROGRESS</p><h2>Work at a glance</h2></div><Link className="panel-link" href="/projects">Open projects →</Link></div>
              <div className="progress-metrics">
                <div><span>Projects</span><strong>{data.counts.projects}</strong></div>
                <div><span>All tasks</span><strong>{data.counts.tasks}</strong></div>
                <div><span>In progress</span><strong>{data.counts.tasks_in_progress}</strong></div>
                <div><span>Overdue</span><strong>{data.counts.tasks_overdue}</strong></div>
              </div>
              <div className="progress-bar-heading"><span>Tasks completed</span><strong>{data.counts.task_completion_percent}%</strong></div>
              <div className="progress-track" role="progressbar" aria-label="Tasks completed" aria-valuemin={0} aria-valuemax={100} aria-valuenow={data.counts.task_completion_percent}><span style={{ width: data.counts.task_completion_percent + "%" }} /></div>
              <p className="progress-footnote">{data.counts.tasks_done} of {data.counts.tasks} tasks completed. Shared workspace tasks are included where you are a member.</p>
            </article> },
            { id: "stat-boxes", label: "Boxes count", content: <article className="stat-card"><span className="stat-label">YOUR BOXES</span><strong>{data.counts.boxes}</strong><Link href="/boxes">View all spaces →</Link></article> },
            { id: "stat-notes", label: "Notes count", content: <article className="stat-card"><span className="stat-label">NOTES</span><strong>{data.counts.notes}</strong><Link href="/notes">Browse your notes →</Link></article> },
            { id: "stat-pages", label: "Pages count", content: <article className="stat-card"><span className="stat-label">PAGES</span><strong>{data.counts.pages}</strong><Link href="/pages">Browse your Pages →</Link></article> },
            { id: "recent-boxes", label: "Recently updated Boxes", content: <article className="dashboard-panel">
              <div className="panel-heading"><div><p className="eyebrow">YOUR SPACES</p><h2>Recently updated Boxes</h2></div><Link className="panel-link" href="/boxes">All Boxes →</Link></div>
              {recentBoxes.length ? <div className="dashboard-list">{recentBoxes.map((box) => <Link className="dashboard-list-item" href={`/boxes/${box.id}`} key={box.id}><span className={`box-item-icon box-color-${box.color || "sage"}`}>▦</span><span className="dashboard-list-copy"><strong>{box.name}</strong><small>{box.description || "Your personal space"}</small></span><span className="list-arrow">→</span></Link>)}</div> : <div className="dashboard-empty"><p>No Boxes yet.</p><Link href="/boxes">Create your first Box →</Link></div>}
            </article> },
            { id: "recent-notes", label: "Latest notes", content: <article className="dashboard-panel">
              <div className="panel-heading"><div><p className="eyebrow">RECENT WRITING</p><h2>Latest notes</h2></div><Link className="panel-link" href="/notes">All notes →</Link></div>
              {recentNotes.length ? <div className="dashboard-list">{recentNotes.map((note) => <Link className="dashboard-note-item" href={note.box ? `/boxes/${note.box}` : "/notes"} key={note.id}><strong>{note.title}</strong><small>{note.content ? note.content.slice(0, 92) : "No content yet."}</small></Link>)}</div> : <div className="dashboard-empty"><p>Your notes will appear here.</p><Link href="/notes">Create your first Note →</Link></div>}
            </article> },
            { id: "recent-pages", label: "Recently updated Pages", content: <article className="dashboard-panel">
              <div className="panel-heading"><div><p className="eyebrow">LONG-FORM WRITING</p><h2>Recently updated Pages</h2></div><Link className="panel-link" href="/pages">All Pages →</Link></div>
              {recentPages.length ? <div className="dashboard-list">{recentPages.map((page) => <Link className="dashboard-note-item" href={page.box ? `/boxes/${page.box}` : "/pages"} key={page.id}><strong>{page.title}</strong><small>{page.content ? page.content.replace(/<[^>]*>/g, " ").slice(0, 92) : "No content yet."}</small></Link>)}</div> : <div className="dashboard-empty"><p>Your documents will appear here.</p><Link href="/pages">Create your first Page →</Link></div>}
            </article> },
            { id: "activity", label: "Recent activity", content: <article className="dashboard-panel activity-panel">
              <div className="panel-heading"><div><p className="eyebrow">ACTIVITY TIMELINE</p><h2>Recent activity</h2></div><span className="activity-count">{data.activity.length} recent</span></div>
              {recentActivity.length ? <div className="activity-list">{recentActivity.map((event) => {
                const action = event.event_type === "created" ? "Created" : event.event_type === "updated" ? "Updated" : "Deleted";
                const label = `${action} ${event.object_type}`;
                const content = <><span className={`activity-marker activity-${event.event_type}`} /><span className="activity-copy"><strong>{event.title}</strong><small>{label}</small></span><time dateTime={event.created_at}>{new Date(event.created_at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</time></>;
                return event.event_type === "deleted" ? <div className="activity-item" key={event.id}>{content}</div> : <Link className="activity-item" href={event.url} key={event.id}>{content}</Link>;
              })}</div> : <div className="dashboard-empty"><p>No activity recorded yet.</p><small>New changes will appear here as you work.</small></div>}
            </article> },
            { id: "module-files", label: "Files module", content: <Link className="module-card" href="/files"><div className="module-card-top"><span className="module-number">03</span><span className="module-status">OPEN MODULE</span></div><h3>Files</h3><p className="module-description">Upload, preview, download and organize resources in folders.</p><p className="module-detail">Open Files →</p></Link> },
            { id: "module-projects", label: "Projects module", content: <Link className="module-card" href="/projects"><div className="module-card-top"><span className="module-number">04</span><span className="module-status">OPEN MODULE</span></div><h3>Projects</h3><p className="module-description">Organize projects, tasks, priorities and due dates.</p><p className="module-detail">Open Projects →</p></Link> },
            { id: "module-meetings", label: "Meeting Rooms module", content: <Link className="module-card" href="/meetings"><div className="module-card-top"><span className="module-number">05</span><span className="module-status">OPEN MODULE</span></div><h3>Meeting Rooms</h3><p className="module-description">Create rooms and invite Workspace members to join.</p><p className="module-detail">Open Meeting Rooms →</p></Link> },
          ]} />

          <footer className="dashboard-footer"><span>WORKSPACE PLATFORM</span><span>Built carefully, one reliable feature at a time.</span></footer>
        </div>
      </main>
    </div>
  );
}
