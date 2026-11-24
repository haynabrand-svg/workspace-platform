import Link from "next/link";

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
      detail: data.status === "ok" ? "Django API is responding." : "Unexpected API response.",
    };
  } catch {
    return { status: "unavailable", detail: "Start the backend to enable the connection." };
  }
}

export default async function HomePage() {
  const api = await getApiStatus();

  return (
    <main className="page-shell">
      <nav className="topbar" aria-label="Main navigation">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <span className="prototype-label">TECHNICAL PROTOTYPE</span>
      </nav>

      <section className="hero">
        <p className="eyebrow">ONE PLACE FOR YOUR WORK</p>
        <h1>Your work, <span>in one space.</span></h1>
        <p className="intro">
          A flexible workspace to organize files, ideas, projects and collaboration.
          We are building the foundations first.
        </p>

        <div className="status-card">
          <div className="status-heading">
            <span className={api.status === "connected" ? "status-dot online" : "status-dot"} />
            <strong>Backend connection</strong>
            <span className="status-value">{api.status === "connected" ? "Connected" : "Waiting"}</span>
          </div>
          <p>{api.detail}</p>
        </div>
      </section>

      <section className="module-section" aria-labelledby="modules-title">
        <div>
          <p className="eyebrow">THE FOUNDATION</p>
          <h2 id="modules-title">A workspace that grows with you.</h2>
        </div>
        <div className="module-grid">
          <article className="module-card"><span>01</span><h3>Boxes</h3><p>Flexible spaces for different areas of work.</p></article>
          <article className="module-card"><span>02</span><h3>Files</h3><p>Your resources, organized with clear ownership.</p></article>
          <article className="module-card"><span>03</span><h3>Projects</h3><p>Tasks and plans connected to your work.</p></article>
        </div>
      </section>

      <footer>Built carefully, one reliable feature at a time.</footer>
    </main>
  );
}
