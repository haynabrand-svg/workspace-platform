import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LogoutButton from "./logout-button";

type ApiStatus = {
  status: "connected" | "unavailable";
  detail: string;
};

async function getApiStatus(): Promise<ApiStatus> {
  const baseUrl = process.env.API_BASE_URL ?? "http://127.0.0.1:8000";

  try {
    const response = await fetch(`${baseUrl}/api/v1/health/`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });

    if (!response.ok) {
      return { status: "unavailable", detail: `API responded with HTTP ${response.status}` };
    }

    const data = (await response.json()) as { status?: string };
    return {
      status: data.status === "ok" ? "connected" : "unavailable",
      detail: data.status === "ok" ? "Your workspace services are responding." : "Unexpected API response.",
    };
  } catch {
    return { status: "unavailable", detail: "Start the backend to check the connection." };
  }
}

const modules = [
  {
    id: "boxes",
    number: "01",
    name: "Boxes",
    status: "AVAILABLE",
    description: "Create focused spaces for different parts of your work.",
    detail: "Create, customize, edit and organize your personal spaces.",
    href: "/boxes",
    action: "Open Boxes",
  },
  {
    id: "notes",
    number: "02",
    name: "Pages & Notes",
    status: "AVAILABLE",
    description: "Capture ideas and keep useful information close to each space.",
    detail: "Create, edit and delete notes inside your Boxes.",
    href: "/boxes",
    action: "Open your notes",
  },
  {
    id: "files",
    number: "03",
    name: "Files",
    status: "IN DEVELOPMENT",
    description: "Keep documents and resources organized in one place.",
    detail: "File uploads, folders and previews are part of the next build.",
    href: null,
    action: null,
  },
  {
    id: "projects",
    number: "04",
    name: "Projects",
    status: "PLANNED",
    description: "Turn your plans into manageable tasks and milestones.",
    detail: "Projects, tasks, priorities and due dates will follow.",
    href: null,
    action: null,
  },
];

export default async function HomePage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  const api = await getApiStatus();

  return (
    <div className="workspace-app">
      <aside className="sidebar" aria-label="Workspace sidebar">
        <Link className="brand" href="#overview">workspace<span>.</span></Link>

        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Workspace navigation">
          <a className="nav-link active" href="#overview"><span className="nav-icon">⌂</span>Overview</a>
          <Link className="nav-link" href="/boxes"><span className="nav-icon">▦</span>Boxes</Link>
          <a className="nav-link" href="#files"><span className="nav-icon">▤</span>Files</a>
          <a className="nav-link" href="#projects"><span className="nav-icon">◷</span>Projects</a>
          <a className="nav-link" href="#notes"><span className="nav-icon">▧</span>Pages & notes</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-label">WORKSPACE STATUS</div>
          <div className="sidebar-status">
            <span className={api.status === "connected" ? "status-dot online" : "status-dot"} />
            <span>{api.status === "connected" ? "Services connected" : "Backend unavailable"}</span>
          </div>
          <p className="sidebar-caption">A calm place to bring your work together.</p>
        </div>
      </aside>

      <main className="main-content" id="overview">
        <header className="topbar">
          <div>
            <p className="topbar-kicker">PERSONAL SPACE</p>
            <p className="topbar-title">Overview</p>
          </div>
          <div className="topbar-actions">
            <div className={api.status === "connected" ? "connection-pill connected" : "connection-pill"}>
              <span className={api.status === "connected" ? "status-dot online" : "status-dot"} />
              {api.status === "connected" ? "All systems operational" : "Waiting for backend"}
            </div>
            <LogoutButton />
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-section">
            <div>
              <p className="eyebrow">YOUR WORKSPACE</p>
              <h1>A little more room<br /><span>for what matters.</span></h1>
              <p className="welcome-copy">A home for your ideas, resources and projects. Start with one space, then shape it around the way you work.</p>
            </div>
            <div className="welcome-aside">
              <span className="welcome-mark">w.</span>
              <span className="welcome-aside-caption">YOUR SPACE<br />YOUR PACE</span>
            </div>
          </section>

          <section className="overview-section" aria-labelledby="modules-heading">
            <div className="section-heading">
              <div>
                <p className="eyebrow">BUILT AROUND YOUR WORK</p>
                <h2 id="modules-heading">Your workspace, at a glance</h2>
              </div>
              <span className="section-note">Your first working modules</span>
            </div>

            <div className="module-grid">
              {modules.map((module) => (
                <article className="module-card" id={module.id} key={module.id}>
                  <div className="module-card-top">
                    <span className="module-number">{module.number}</span>
                    <span className="module-status">{module.status}</span>
                  </div>
                  <h3>{module.name}</h3>
                  <p className="module-description">{module.description}</p>
                  <p className="module-detail">{module.detail}</p>
                  {module.href && module.action && (
                    <Link className="module-open-link" href={module.href}>{module.action} <span>→</span></Link>
                  )}
                </article>
              ))}
            </div>
          </section>

          <section className="bottom-grid">
            <article className="empty-panel" id="notes-overview">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">YOUR CONTENT</p>
                  <h2>Pages & notes</h2>
                </div>
                <span className="panel-symbol">✎</span>
              </div>
              <p className="empty-message">Your ideas have a place to land.</p>
              <p className="panel-footnote">Notes currently live inside each Box, keeping information connected to its context.</p>
              <Link className="module-open-link" href="/boxes">Go to your Boxes <span>→</span></Link>
            </article>

            <article className="system-panel" id="activity">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">SYSTEM CHECK</p>
                  <h2>Connection</h2>
                </div>
                <span className={api.status === "connected" ? "status-dot online" : "status-dot"} />
              </div>
              <p className="system-state">{api.status === "connected" ? "You're connected." : "Backend not detected."}</p>
              <p className="panel-footnote">{api.detail}</p>
              <span className="system-endpoint">API · /api/v1/health/</span>
            </article>
          </section>

          <footer className="dashboard-footer">
            <span>WORKSPACE PLATFORM</span>
            <span>Built carefully, one reliable feature at a time.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
