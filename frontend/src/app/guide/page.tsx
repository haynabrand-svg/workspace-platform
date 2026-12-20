import Link from "next/link";
import LogoutButton from "../logout-button";
import { guideSections as sections } from "./guide-data";



export default function UserGuidePage() {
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
      <div className="sidebar-bottom"><div className="sidebar-label">NEED A HAND?</div><p className="sidebar-caption">Start with one small step. You can explore the other areas as your work grows.</p></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><p className="topbar-kicker">HELP & GETTING STARTED</p><p className="topbar-title">User guide</p></div><LogoutButton /></header>
      <div className="dashboard-content">
        <section className="welcome-section"><div><p className="eyebrow">CAMPUSFLOW · QUICK START</p><h1>Know where to go.<br/><span>Know what to do.</span></h1><p className="welcome-copy">This guide explains what each area is for and the first useful action to take. You do not need to use everything at once.</p></div><div className="welcome-aside"><span className="welcome-mark">?</span><span className="welcome-aside-caption">START SMALL<br/>BUILD YOUR WAY</span></div></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">START HERE</p><h2>Take the interactive tour</h2><p className="studio-muted">A guided introduction to the main CampusFlow areas, with a short explanation at every step.</p></div><Link className="panel-link" href="/?tour=1">Replay introduction →</Link></div><div className="panel-heading"><div><p className="eyebrow">PAGE-BY-PAGE MANUAL</p><h2>What each area does</h2></div></div><div className="guide-grid">{sections.map((section, index) => { const slug = section.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,""); return <Link className="guide-card guide-card-compact" href={"/guide/" + slug} key={section.title}><p className="eyebrow">{String(index + 1).padStart(2,"0")} · QUICK GUIDE</p><h3>{section.title}</h3><span className="guide-card-open">Read guide →</span></Link>; })}</div></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">STILL CONFUSED?</p><h2>Tell us what was unclear</h2></div><Link className="panel-link" href="/feedback">Send feedback →</Link></div><p>Your feedback helps us improve labels, page descriptions and the first-time experience.</p></section>
      </div>
    </main>
  </div>;
}
