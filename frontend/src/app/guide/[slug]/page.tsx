import Link from "next/link";
import { notFound } from "next/navigation";
import LogoutButton from "../../logout-button";
import { guideSections } from "../guide-data";

type Props = { params: Promise<{ slug: string }> };
function slugify(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }

export default async function GuideSectionPage({ params }: Props) {
  const { slug } = await params;
  const section = guideSections.find(item => slugify(item.title) === slug);
  if (!section) notFound();
  return <div className="workspace-app">
    <aside className="sidebar" aria-label="Workspace sidebar">
      <Link className="brand" href="/">CampusFlow<span>.</span></Link>
      <div className="sidebar-label">YOUR SPACE</div>
      <nav className="side-nav" aria-label="Workspace navigation">
        <Link className="nav-link" href="/">⌂ Overview</Link>
        <Link className="nav-link" href="/journey">✦ Student Journey</Link>
        <Link className="nav-link" href="/school-life">▤ School Life</Link>
        <Link className="nav-link" href="/ai">✧ AI Providers</Link>
        <Link className="nav-link" href="/design">▧ Design Studio</Link>
        <Link className="nav-link" href="/boxes">▦ Boxes</Link>
        <Link className="nav-link" href="/projects">◷ Projects</Link>
        <Link className="nav-link" href="/workspaces">◎ Shared Workspaces</Link>
        <Link className="nav-link" href="/files">▤ Files</Link>
        <Link className="nav-link active" href="/guide">? User guide</Link>
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-label">NEED A HAND?</div><p className="sidebar-caption">Follow the steps, then open the workspace area when you are ready.</p></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><p className="topbar-kicker">HELP & GETTING STARTED</p><p className="topbar-title">User guide</p></div><LogoutButton /></header>
      <div className="dashboard-content">
        <p className="eyebrow"><Link href="/guide">USER GUIDE</Link> / SECTION</p>
        <section className="welcome-section"><div><h1>{section.title}<br/><span>How it works.</span></h1><p className="welcome-copy">{section.purpose}</p></div><div className="welcome-aside"><span className="welcome-mark">?</span><span className="welcome-aside-caption">STEP-BY-STEP<br/>HELP</span></div></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">QUICK INSTRUCTIONS</p><h2>What to do</h2></div></div><ol>{section.steps.map((step, index) => <li key={index}>{step}</li>)}</ol></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">READY TO CONTINUE?</p><h2>Open {section.title}</h2></div></div><p>Go to this area to put the instructions into practice.</p><div className="guide-detail-actions"><Link className="panel-link" href={section.href}>Open {section.title} →</Link><Link className="back-link" href="/guide">← All guide topics</Link></div></section>
      </div>
    </main>
  </div>;
}
