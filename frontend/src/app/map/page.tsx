import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LogoutButton from "../logout-button";

const groups = [
  { title: "Student journey", intro: "Plan your next academic and professional steps.", items: [
    ["Student profile", "Your education, interests, skills and preferences.", "/journey"],
    ["Universities & programmes", "Search institutions and study programmes.", "/journey"],
    ["Scholarships & funding", "Explore funding opportunities and eligibility.", "/journey"],
    ["Internships & opportunities", "Find internships, competitions and programmes.", "/journey"],
    ["Applications", "Track saved opportunities and application progress.", "/journey"],
  ]},
  { title: "Academic life", intro: "Keep your everyday studies organised.", items: [
    ["School Life dashboard", "Your courses, assignments, exams and study sessions.", "/school-life"],
    ["Calendar & weekly plan", "See upcoming classes, deadlines and study blocks.", "/school-life"],
  ]},
  { title: "Create & design", intro: "Open a focused workspace for each creative task.", items: [
    ["Design Studio", "Create flyers, posters, CVs, social posts and presentations.", "/design"],
    ["Whiteboard", "Map ideas, build diagrams and brainstorm visually.", "/studio"],
    ["Presentation workspace", "Prepare and edit slide-based presentations.", "/studio"],
  ]},
  { title: "Organise your work", intro: "Keep information, documents and projects connected.", items: [
    ["Boxes · Collections", "A container for grouping related notes, Pages, files and project resources. It organises content; it is not itself a long document.", "/boxes"],
    ["Pages · Documents", "Write and edit longer content such as plans, reports, briefs and project descriptions.", "/pages"],
    ["Notes · Quick capture", "Save short thoughts, meeting notes and research snippets without creating a full document.", "/notes"],
    ["Files", "Store, preview and reuse your documents.", "/files"],
  ]},
  { title: "Collaborate", intro: "Work with classmates and project teams.", items: [
    ["Projects", "Assign tasks, roles, priorities and deadlines.", "/projects"],
    ["Shared Workspaces", "Invite teammates and collaborate in shared spaces.", "/workspaces"],
    ["Meeting Rooms", "Find your meeting and collaboration area.", "/meetings"],
  ]},
  { title: "AI & guidance", intro: "Get help using tools you have explicitly connected.", items: [
    ["AI Assistant & Providers", "Connect a provider, test it and ask for study or writing help.", "/ai"],
    ["Student Guide", "Learn how each CampusFlow area works.", "/guide"],
    ["Search", "Find content across your workspace.", "/search"],
    ["Feedback", "Report a problem or suggest an improvement.", "/feedback"],
  ]},
];

export default async function WorkspaceMapPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return <div className="workspace-app">
    <aside className="sidebar" aria-label="Workspace sidebar">
      <Link className="brand" href="/">CampusFlow<span>.</span></Link>
      <div className="sidebar-label">YOUR SPACE</div>
      <nav className="side-nav" aria-label="Workspace navigation">
        <Link className="nav-link" href="/">⌂ Dashboard</Link>
        <Link className="nav-link active" href="/map">▦ All modules</Link>
        <Link className="nav-link" href="/journey">✦ Student Journey</Link>
        <Link className="nav-link" href="/school-life">▤ School Life</Link>
        <Link className="nav-link" href="/design">▧ Design Studio</Link>
        <Link className="nav-link" href="/ai">✧ AI Assistant</Link>
        <Link className="nav-link" href="/guide">? Student Guide</Link>
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-label">CAMPUSFLOW MAP</div><p className="sidebar-caption">A clear view of every area and where each tool belongs.</p></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><p className="topbar-kicker">NAVIGATION & WORKSPACE</p><p className="topbar-title">All modules</p></div><LogoutButton /></header>
      <div className="dashboard-content">
        <section className="welcome-section"><div><p className="eyebrow">CAMPUSFLOW · WORKSPACE MAP</p><h1>Everything has<br/><span>its own place.</span></h1><p className="welcome-copy">Start with a main area, then open the tool you need. Each card takes you directly to its workspace.</p><p><Link className="panel-link" href="/">← Back to Dashboard</Link></p></div><div className="welcome-aside"><span className="welcome-mark">⌘</span><span className="welcome-aside-caption">FIND YOUR WAY<br/>STAY FOCUSED</span></div></section>
        {groups.map((group, index) => <section className="dashboard-panel" key={group.title}><div className="panel-heading"><div><p className="eyebrow">AREA {String(index+1).padStart(2,"0")}</p><h2>{group.title}</h2><p className="studio-muted">{group.intro}</p></div></div><div className="guide-grid">{group.items.map(([title, description, href]) => <Link className="guide-card guide-card-compact" href={href} key={title}><p className="eyebrow">OPEN WORKSPACE</p><h3>{title}</h3><p>{description}</p><span className="guide-card-open">Open →</span></Link>)}</div></section>)}
        <section className="dashboard-panel"><p className="eyebrow">A NOTE ABOUT AVAILABILITY</p><p>Some cards lead to the same workspace because related tools currently share one page. The labels show the intended task, while the destination opens the available workspace. We will separate tools into dedicated screens where that makes the experience clearer.</p></section>
      </div>
    </main>
  </div>;
}
