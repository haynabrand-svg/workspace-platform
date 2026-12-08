import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LogoutButton from "./logout-button";
import { backendFetch } from "@/lib/backend";

type BoxItem = { id: number; name: string; description: string; color: string; updated_at: string };
type NoteItem = { id: number; box: number | null; title: string; content: string; updated_at: string };
type PageItem = { id: number; box: number | null; title: string; content: string; updated_at: string };

async function getWorkspaceData() {
  try {
    const [boxResponse, noteResponse, pageResponse] = await Promise.all([
      backendFetch("/api/v1/boxes/"),
      backendFetch("/api/v1/notes/"),
      backendFetch("/api/v1/pages/"),
    ]);
    if (!boxResponse.ok || !noteResponse.ok || !pageResponse.ok) throw new Error("Workspace data unavailable");
    const [boxes, notes, pages] = await Promise.all([boxResponse.json(), noteResponse.json(), pageResponse.json()]);
    return { boxes: boxes as BoxItem[], notes: notes as NoteItem[], pages: pages as PageItem[], connected: true };
  } catch {
    return { boxes: [] as BoxItem[], notes: [] as NoteItem[], pages: [] as PageItem[], connected: false };
  }
}
export default async function HomePage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  const data = await getWorkspaceData();
  const recentNotes = data.notes.slice(0, 4);
  const recentBoxes = data.boxes.slice(0, 3);
  const recentPages = data.pages.slice(0, 4);

  return (
    <div className="workspace-app">
      <aside className="sidebar" aria-label="Workspace sidebar">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Workspace navigation">
          <Link className="nav-link active" href="/"><span className="nav-icon">⌂</span>Overview</Link>
          <Link className="nav-link" href="/boxes"><span className="nav-icon">▦</span>Boxes</Link>
          <Link className="nav-link" href="/pages"><span className="nav-icon">▤</span>Pages</Link>
          <Link className="nav-link" href="/notes"><span className="nav-icon">▧</span>Notes</Link>
          <Link className="nav-link" href="/meetings"><span className="nav-icon">◉</span>Meeting Rooms</Link>
          <Link className="nav-link" href="/files"><span className="nav-icon">▤</span>Files</Link>
          <Link className="nav-link" href="/projects"><span className="nav-icon">◷</span>Projects</Link>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-label">WORKSPACE STATUS</div>
          <div className="sidebar-status"><span className={data.connected ? "status-dot online" : "status-dot"} /><span>{data.connected ? "Services connected" : "Data unavailable"}</span></div>
          <p className="sidebar-caption">A calm place to bring your work together.</p>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div><p className="topbar-kicker">PERSONAL SPACE</p><p className="topbar-title">Overview</p></div>
          <div className="topbar-actions">
            <div className={data.connected ? "connection-pill connected" : "connection-pill"}><span className={data.connected ? "status-dot online" : "status-dot"} />{data.connected ? "Your workspace is up to date" : "Could not load workspace data"}</div>
            <LogoutButton />
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-section">
            <div><p className="eyebrow">YOUR WORKSPACE</p><h1>A little more room<br /><span>for what matters.</span></h1><p className="welcome-copy">A home for your ideas, resources and projects. Start with one space, then shape it around the way you work.</p></div>
            <div className="welcome-aside"><span className="welcome-mark">w.</span><span className="welcome-aside-caption">YOUR SPACE<br />YOUR PACE</span></div>
          </section>

          <section className="stats-grid" aria-label="Workspace summary">
            <article className="stat-card"><span className="stat-label">YOUR BOXES</span><strong>{data.boxes.length}</strong><Link href="/boxes">View all spaces →</Link></article>
            <article className="stat-card"><span className="stat-label">NOTES</span><strong>{data.notes.length}</strong><Link href="/notes">Browse your notes →</Link></article>
            <article className="stat-card"><span className="stat-label">PAGES</span><strong>{data.pages.length}</strong><Link href="/pages">Browse your Pages →</Link></article>
          </section>

          <section className="dashboard-columns">
            <article className="dashboard-panel">
              <div className="panel-heading"><div><p className="eyebrow">YOUR SPACES</p><h2>Recently updated Boxes</h2></div><Link className="panel-link" href="/boxes">All Boxes →</Link></div>
              {recentBoxes.length ? <div className="dashboard-list">{recentBoxes.map((box) => <Link className="dashboard-list-item" href={`/boxes/${box.id}`} key={box.id}><span className={`box-item-icon box-color-${box.color || "sage"}`}>▦</span><span className="dashboard-list-copy"><strong>{box.name}</strong><small>{box.description || "Your personal space"}</small></span><span className="list-arrow">→</span></Link>)}</div> : <div className="dashboard-empty"><p>No Boxes yet.</p><Link href="/boxes">Create your first Box →</Link></div>}
            </article>
            <article className="dashboard-panel">
              <div className="panel-heading"><div><p className="eyebrow">RECENT WRITING</p><h2>Latest notes</h2></div><Link className="panel-link" href="/notes">All notes →</Link></div>
              {recentNotes.length ? <div className="dashboard-list">{recentNotes.map((note) => <Link className="dashboard-note-item" href={note.box ? `/boxes/${note.box}` : "/notes"} key={note.id}><strong>{note.title}</strong><small>{note.content ? note.content.slice(0, 92) : "No content yet."}</small></Link>)}</div> : <div className="dashboard-empty"><p>Your notes will appear here.</p><Link href="/notes">Create your first Note →</Link></div>}
            </article>
            <article className="dashboard-panel">
              <div className="panel-heading"><div><p className="eyebrow">LONG-FORM WRITING</p><h2>Recently updated Pages</h2></div><Link className="panel-link" href="/pages">All Pages →</Link></div>
              {recentPages.length ? <div className="dashboard-list">{recentPages.map((page) => <Link className="dashboard-note-item" href={page.box ? `/boxes/${page.box}` : "/pages"} key={page.id}><strong>{page.title}</strong><small>{page.content ? page.content.replace(/<[^>]*>/g, " ").slice(0, 92) : "No content yet."}</small></Link>)}</div> : <div className="dashboard-empty"><p>Your documents will appear here.</p><Link href="/pages">Create your first Page →</Link></div>}
            </article>
          </section>

          <section className="overview-section" aria-labelledby="modules-heading">
            <div className="section-heading"><div><p className="eyebrow">YOUR TOOLS</p><h2>Open a workspace module</h2></div><span className="section-note">Module pages are available; feature verification is ongoing.</span></div>
            <div className="module-grid">
              <Link className="module-card" href="/files"><div className="module-card-top"><span className="module-number">03</span><span className="module-status">OPEN MODULE</span></div><h3>Files</h3><p className="module-description">Upload, preview, download and organize resources in folders.</p><p className="module-detail">Open Files →</p></Link>
              <Link className="module-card" href="/projects"><div className="module-card-top"><span className="module-number">04</span><span className="module-status">OPEN MODULE</span></div><h3>Projects</h3><p className="module-description">Organize projects, tasks, priorities and due dates.</p><p className="module-detail">Open Projects →</p></Link>
              <Link className="module-card" href="/meetings"><div className="module-card-top"><span className="module-number">05</span><span className="module-status">OPEN MODULE</span></div><h3>Meeting Rooms</h3><p className="module-description">Create rooms and invite Workspace members to join.</p><p className="module-detail">Open Meeting Rooms →</p></Link>
            </div>
          </section>

          <footer className="dashboard-footer"><span>WORKSPACE PLATFORM</span><span>Built carefully, one reliable feature at a time.</span></footer>
        </div>
      </main>
    </div>
  );
}
