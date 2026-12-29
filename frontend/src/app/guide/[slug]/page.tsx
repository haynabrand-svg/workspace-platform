import Link from "next/link";
import { notFound } from "next/navigation";
import WorkspaceShell from "../../workspace-shell";
import { guideSections } from "../guide-data";

type Props = { params: Promise<{ slug: string }> };
function slugify(value: string) { return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }

export default async function GuideSectionPage({ params }: Props) {
  const { slug } = await params;
  const section = guideSections.find(item => ["Overview", "Boxes", "Notes", "Files"].includes(item.title) && slugify(item.title) === slug);
  if (!section) notFound();

  return (
    <WorkspaceShell activeSection="profile" pageTitle={section.title === "Overview" ? "Guide · Tableau de bord" : `Guide · ${section.title}`} backHref="/guide">
      <main className="guide-workspace-page">
        <div className="dashboard-content">
          <p className="eyebrow"><Link href="/guide">GUIDE UTILISATEUR</Link> / {section.title.toUpperCase()}</p>
          <section className="welcome-section">
            <div><h1>{section.title === "Overview" ? "Tableau de bord" : section.title}<br /><span>Comment l’utiliser.</span></h1><p className="welcome-copy">{section.purpose}</p></div>
            <div className="welcome-aside" aria-hidden="true"><span className="welcome-mark">?</span><span className="welcome-aside-caption">GUIDE PAS À PAS</span></div>
          </section>
          <section className="dashboard-panel">
            <div className="panel-heading"><div><p className="eyebrow">INSTRUCTIONS</p><h2>Les étapes à suivre</h2></div></div>
            <ol>{section.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
          </section>
          <section className="dashboard-panel">
            <div className="panel-heading"><div><p className="eyebrow">PRÊTE À CONTINUER ?</p><h2>Ouvrir {section.title === "Overview" ? "le tableau de bord" : section.title}</h2></div></div>
            <p>Tu peux maintenant mettre ces étapes en pratique.</p>
            <div className="guide-detail-actions"><Link className="panel-link" href={section.href}>Ouvrir →</Link><Link className="back-link" href="/guide">← Tous les guides</Link></div>
          </section>
        </div>
      </main>
    </WorkspaceShell>
  );
}
