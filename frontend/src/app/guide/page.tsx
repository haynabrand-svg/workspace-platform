import Link from "next/link";
import LogoutButton from "../logout-button";

const sections = [
  { title: "Overview", purpose: "Your starting point. See your progress, recent activity and shortcuts to the areas you use most.", steps: ["Check your tasks and project progress.", "Open a recent Box, Note or Page.", "Use the shortcuts to continue where you left off."] },
  { title: "Boxes", purpose: "Create focused spaces to organize the information for a subject, club, event or project. A Box can bring related notes, pages, files and projects together.", steps: ["Create a Box and give it a clear name.", "Add a description so members understand its purpose.", "Keep related resources together and use the links to open them."] },
  { title: "Projects", purpose: "Turn an idea into work that can be planned and completed. Projects contain tasks, owners, priorities and due dates.", steps: ["Create a project and describe the intended result.", "Add tasks, assign owners and choose due dates.", "Update task status as work progresses."] },
  { title: "Shared Workspaces", purpose: "Collaborate with other students in a shared area. Members can contribute to shared work according to their role.", steps: ["Create a Workspace or accept an invitation.", "Invite teammates using the available invitation flow.", "Create shared projects and resources; check whether an item is personal or shared before adding content."] },
  { title: "Notes", purpose: "Capture quick thoughts, meeting notes, research snippets and decisions without creating a long document.", steps: ["Create a note and write the key information.", "Link it to a Box when it belongs to a subject or project.", "Return to the note from its Box or the Notes area."] },
  { title: "Pages", purpose: "Write longer documents such as plans, briefs, reports and project descriptions.", steps: ["Create a Page for content that needs structure.", "Keep the title descriptive and the content up to date.", "Use a Box to organize related Pages."] },
  { title: "Files", purpose: "Store and organize documents and images. Files can be placed in folders and linked to a Box or Project.", steps: ["Upload a file (currently up to 5 MB each; 25 MB total per account).", "Create folders to organize resources.", "Preview or download a file. Images in this library can also be inserted into Design Studio."] },
  { title: "Student Studio", purpose: "Use the creative workspace for brainstorming, whiteboards and basic presentations.", steps: ["Start a board for ideas or a presentation for a topic.", "Add notes, shapes or slide content.", "Save your work and use the available print-to-PDF option when needed."] },
  { title: "Design Studio", purpose: "Create visual materials such as posters, flyers, social posts, CVs and presentation covers.", steps: ["Choose a template and page format.", "Add text and shapes, or select an image from Files.", "Arrange the elements, save the design and export or print it."] },
  { title: "Student Journey", purpose: "Build your student profile, compare opportunities against published criteria, track your own application progress, and prepare editable CV and statement drafts.", steps: ["Complete your education, interests, language, budget and funding profile; keep it accurate and up to date.", "Review each match, its eligibility reasons, blockers, missing information and official source. A match is not an admission guarantee.", "Prepare and edit your CV or statement drafts. Answer personal questions yourself; CampusFlow can help structure and proofread your words, not invent your motivations or experiences.", "Use the institution’s official website to complete and submit the application yourself. Update the tracker only to reflect what you have actually done."] },
  { title: "Suggestions & feedback", purpose: "Tell the team what is confusing, broken or missing. You can also follow replies to your submitted feedback.", steps: ["Describe the issue or suggestion clearly.", "Include the page or action where it happened.", "Return to your feedback area to check its status and any reply."] },
];

export default function UserGuidePage() {
  return <div className="workspace-app">
    <aside className="sidebar" aria-label="Workspace sidebar">
      <Link className="brand" href="/">CampusFlow<span>.</span></Link>
      <div className="sidebar-label">YOUR SPACE</div>
      <nav className="side-nav" aria-label="Workspace navigation">
        <Link className="nav-link" href="/">⌂ Overview</Link>
        <Link className="nav-link" href="/boxes">▦ Boxes</Link>
        <Link className="nav-link" href="/projects">◷ Projects</Link>
        <Link className="nav-link" href="/workspaces">◎ Shared Workspaces</Link>
        <Link className="nav-link" href="/files">▤ Files</Link>
        <Link className="nav-link" href="/journey">✦ Student Journey</Link>
        <Link className="nav-link active" href="/guide">? User guide</Link>
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-label">NEED A HAND?</div><p className="sidebar-caption">Start with one small step. You can explore the other areas as your work grows.</p></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><p className="topbar-kicker">HELP & GETTING STARTED</p><p className="topbar-title">User guide</p></div><LogoutButton /></header>
      <div className="dashboard-content">
        <section className="welcome-section"><div><p className="eyebrow">CAMPUSFLOW · QUICK START</p><h1>Know where to go.<br/><span>Know what to do.</span></h1><p className="welcome-copy">This guide explains what each area is for and the first useful action to take. You do not need to use everything at once.</p></div><div className="welcome-aside"><span className="welcome-mark">?</span><span className="welcome-aside-caption">START SMALL<br/>BUILD YOUR WAY</span></div></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">FIRST 3 STEPS</p><h2>Getting started</h2></div></div><ol><li><strong>Set up your personal space.</strong> Start from Overview and explore the areas you need today.</li><li><strong>Create one place for your work.</strong> Use a Box for a subject, club or initiative, or a Project when you need tasks and deadlines.</li><li><strong>Decide what should be shared.</strong> Personal items stay yours; use a Shared Workspace when you want teammates to contribute.</li></ol></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">PAGE-BY-PAGE MANUAL</p><h2>What each area does</h2></div></div><div className="guide-grid">{sections.map((section, index) => <article className="guide-card" key={section.title}><p className="eyebrow">{String(index + 1).padStart(2,"0")}</p><h3>{section.title}</h3><p>{section.purpose}</p><strong>What to do</strong><ul>{section.steps.map(step => <li key={step}>{step}</li>)}</ul></article>)}</div></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">CAMPUSFLOW ROADMAP</p><h2>Where the product is heading</h2></div></div><p>CampusFlow is being shaped into a connected student journey. The areas below describe the intended direction; not every feature is available in the current prototype yet.</p><div className="guide-roadmap"><article><h3>School Life</h3><p>Courses, assignments, exams, study planning and academic goals.</p><small>Planned module</small></article><article><h3>Application Center</h3><p>University shortlist, application deadlines, required documents and application status.</p><small>Planned module</small></article><article><h3>Opportunity Radar</h3><p>Save and track scholarships, internships, competitions, summer programs and volunteering opportunities, including remote and local options.</p><small>Planned module</small></article><article><h3>Team Workspace</h3><p>Collaborative projects, teammates, tasks, deadlines and blockers.</p><small>Built from existing shared workspaces and projects</small></article><article><h3>Personal Portfolio & Projects</h3><p>Document personal projects, skills, experiences and achievements.</p><small>Partially supported; further development planned</small></article></div></section>
        <section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">STILL CONFUSED?</p><h2>Tell us what was unclear</h2></div><Link className="panel-link" href="/feedback">Send feedback →</Link></div><p>Your feedback helps us improve labels, page descriptions and the first-time experience.</p></section>
      </div>
    </main>
  </div>;
}
