import Link from "next/link";
import WorkspaceShell from "../workspace-shell";
import { guideSections as sections } from "./guide-data";



export default function UserGuidePage() {
  const mvpSections = sections.filter((section) => ["Overview", "Boxes", "Notes", "Files"].includes(section.title));
  return <WorkspaceShell activeSection="profile" pageTitle="Guide utilisateur">
      <main className="guide-workspace-page">
        <div className="dashboard-content">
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
        <Link className="nav-link active" href="/guide">? Guide utilisateur</Link>
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-label">NEED A HAND?</div><p className="sidebar-caption">Start with one small step. You can explore the other areas as your work grows.</p></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><p className="topbar-kicker">AIDE ET PRISE EN MAIN</p><p className="topbar-title">Guide utilisateur</p></div><LogoutButton /></header>
      <div className="dashboard-content">
        <section className="welcome-section"><div><p className="eyebrow">CAMPUSFLOW · BIEN DÉMARRER</p><h1>Sache où aller.<br/><span>Et quoi faire.</span></h1><p className="welcome-copy">Ce guide présente les espaces essentiels de CampusFlow et les premières actions à effectuer. Tu n’as pas besoin de tout utiliser en même temps.</p></div><div className="welcome-aside"><span className="welcome-mark">?</span><span className="welcome-aside-caption">START SMALL<br/>BUILD YOUR WAY</span></div></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">COMMENCER ICI</p><h2>Suivre la visite guidée</h2><p className="studio-muted">Une courte présentation des espaces principaux de CampusFlow.</p></div><Link className="panel-link" href="/?tour=1">Revoir la présentation →</Link></div><div className="panel-heading"><div><p className="eyebrow">GUIDE PAR ESPACE</p><h2>À quoi sert chaque espace</h2></div></div><div className="guide-grid">{mvpSections.map((section, index) => { const slug = section.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,""); return <Link className="guide-card guide-card-compact" href={"/guide/" + slug} key={section.title}><p className="eyebrow">{String(index + 1).padStart(2,"0")} · GUIDE RAPIDE</p><h3>{section.title}</h3><span className="guide-card-open">Lire le guide →</span></Link>; })}</div></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">UNE QUESTION ?</p><h2>Dis-nous ce qui n’était pas clair</h2></div><Link className="panel-link" href="/feedback">Donner un avis →</Link></div><p>Tes retours nous aident à améliorer les intitulés, les descriptions et la prise en main.</p></section>
        </div>
      </main>
    </WorkspaceShell>;
}
