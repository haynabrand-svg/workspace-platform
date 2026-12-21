import Link from "next/link";
import { cookies } from "next/headers";
import LogoutButton from "./logout-button";
import { backendFetch } from "@/lib/backend";

type BoxItem = { id: number; name: string; description: string; color: string; updated_at: string };
type NoteItem = { id: number; box: number | null; title: string; content: string; updated_at: string };
type ActivityItem = { id: number; event_type: "created" | "updated" | "deleted"; object_type: string; title: string; url: string; created_at: string };
type OverviewData = {
  counts: { boxes: number; notes: number };
  boxes: BoxItem[];
  notes: NoteItem[];
  activity: ActivityItem[];
  is_staff: boolean;
  connected: boolean;
};

async function getWorkspaceData(): Promise<OverviewData> {
  try {
    const response = await backendFetch("/api/v1/overview/");
    if (!response.ok) throw new Error("Workspace data unavailable");
    const overview = await response.json();
    return { ...overview, connected: true } as OverviewData;
  } catch {
    return { counts: { boxes: 0, notes: 0 }, boxes: [], notes: [], activity: [], is_staff: false, connected: false };
  }
}

export default async function HomePage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) {
    return (
      <main className="public-home">
        <nav className="public-nav"><Link className="brand" href="/">CampusFlow<span>.</span></Link><div><Link href="/login">Se connecter</Link><Link className="public-cta" href="/register">Créer un compte</Link></div></nav>
        <section className="public-hero"><p className="eyebrow">TON ESPACE ÉTUDIANT, À TON RYTHME</p><h1>Un espace clair<br/><span>pour avancer.</span></h1><p className="public-lead">CampusFlow réunit tes espaces, tes notes et tes fichiers dans un environnement simple, personnel et facile à retrouver.</p><div className="public-actions"><Link className="public-cta" href="/register">Commencer gratuitement →</Link><Link href="/login">J’ai déjà un compte</Link></div></section>
        <section className="public-benefits"><article><span>01</span><h2>Boxes</h2><p>Crée des espaces pour organiser tes cours, tes idées ou tes projets.</p></article><article><span>02</span><h2>Notes</h2><p>Capture tes idées et retrouve tes écrits au même endroit.</p></article><article><span>03</span><h2>Files</h2><p>Rassemble tes documents et ressources dans une bibliothèque personnelle.</p></article></section>
        <footer className="public-footer"><b>CampusFlow.</b><span>Un espace pour apprendre, organiser et construire.</span><div><Link href="/terms">Conditions</Link><Link href="/privacy">Confidentialité</Link><Link href="/legal">Mentions légales</Link></div></footer>
      </main>
    );
  }

  const data = await getWorkspaceData();
  const recentBoxes = data.boxes.slice(0, 4);
  const recentNotes = data.notes.slice(0, 4);
  const recentActivity = data.activity.slice(0, 6);

  return (
    <div className="workspace-app hub-app">
      <aside className="sidebar hub-sidebar" aria-label="Navigation principale">
        <Link className="brand" href="/">CampusFlow<span>.</span></Link>
        <div className="sidebar-label">ESPACE PERSONNEL</div>
        <nav className="side-nav" aria-label="Navigation">
          <Link className="nav-link active" href="/"><span className="nav-icon">⌂</span>Vue d’ensemble</Link>
          <div className="sidebar-label nav-group-label">MON ESPACE</div>
          <Link className="nav-link" href="/boxes"><span className="nav-icon">▦</span>Boxes</Link>
          <Link className="nav-link" href="/notes"><span className="nav-icon">▤</span>Notes</Link>
          <Link className="nav-link" href="/files"><span className="nav-icon">↥</span>Fichiers</Link>
          {data.is_staff ? <><div className="sidebar-label nav-group-label">ADMINISTRATION</div><Link className="nav-link" href="/admin"><span className="nav-icon">⚙</span>Administration</Link><Link className="nav-link" href="/feedback-admin"><span className="nav-icon">✉</span>Retours</Link></> : null}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-label">ÉTAT DU SERVICE</div>
          <div className="sidebar-status"><span className={data.connected ? "status-dot online" : "status-dot"} /><span>{data.connected ? "Espace synchronisé" : "Connexion indisponible"}</span></div>
          <p className="sidebar-caption">Un espace calme pour retrouver l’essentiel.</p>
        </div>
      </aside>

      <main className="main-content hub-main">
        <header className="topbar hub-topbar">
          <div><p className="topbar-kicker">TON ESPACE PERSONNEL</p><p className="topbar-title">Vue d’ensemble</p></div>
          <div className="topbar-actions"><span className={data.connected ? "connection-pill connected" : "connection-pill"}><span className={data.connected ? "status-dot online" : "status-dot"} />{data.connected ? "Synchronisé" : "Hors connexion"}</span><LogoutButton /></div>
        </header>

        <div className="dashboard-content hub-content">
          <section className="hub-welcome">
            <div><p className="eyebrow">BIENVENUE DANS TON ESPACE</p><h1>Bonjour,<br/><span>prête à avancer ?</span></h1><p>Tout ce que tu organises ici reste à portée de main. Choisis simplement par où commencer.</p></div>
            <div className="hub-welcome-art" aria-hidden="true"><span>c.</span><small>YOUR SPACE<br/>YOUR PACE</small></div>
          </section>

          <section className="hub-stats" aria-label="Résumé de ton espace">
            <article><span>MES BOXES</span><strong>{data.counts.boxes}</strong><Link href="/boxes">Voir mes espaces <span>→</span></Link></article>
            <article><span>MES NOTES</span><strong>{data.counts.notes}</strong><Link href="/notes">Retrouver mes notes <span>→</span></Link></article>
            <article className="hub-stat-tip"><span>UN PETIT CONSEIL</span><strong>Une chose à la fois.</strong><p>Crée une Box pour donner un point de départ à ton prochain projet.</p></article>
          </section>

          <section className="hub-quick">
            <div className="hub-section-heading"><div><p className="eyebrow">POUR COMMENCER</p><h2>Accès rapide</h2></div></div>
            <div className="hub-quick-grid">
              <Link href="/boxes" className="hub-quick-card"><span className="hub-quick-icon">▦</span><span><strong>Créer une Box</strong><small>Un espace pour organiser tes contenus</small></span><b>↗</b></Link>
              <Link href="/notes" className="hub-quick-card"><span className="hub-quick-icon">✎</span><span><strong>Écrire une note</strong><small>Garder une idée à portée de main</small></span><b>↗</b></Link>
              <Link href="/files" className="hub-quick-card"><span className="hub-quick-icon">↥</span><span><strong>Ajouter un fichier</strong><small>Centraliser un document utile</small></span><b>↗</b></Link>
            </div>
          </section>

          <div className="hub-columns">
            <section className="dashboard-panel hub-panel">
              <div className="panel-heading"><div><p className="eyebrow">ESPACES RÉCENTS</p><h2>Mes Boxes</h2></div><Link className="panel-link" href="/boxes">Tout voir →</Link></div>
              {recentBoxes.length ? <div className="dashboard-list">{recentBoxes.map(box => <Link className="dashboard-list-item" href={`/boxes/${box.id}`} key={box.id}><span className={`box-item-icon box-color-${box.color || "sage"}`}>▦</span><span className="dashboard-list-copy"><strong>{box.name}</strong><small>{box.description || "Ton espace personnel"}</small></span><span className="list-arrow">→</span></Link>)}</div> : <div className="dashboard-empty"><p>Ton premier espace t’attend.</p><Link href="/boxes">Créer ma première Box →</Link></div>}
            </section>
            <section className="dashboard-panel hub-panel">
              <div className="panel-heading"><div><p className="eyebrow">DERNIÈRES NOTES</p><h2>Mon carnet</h2></div><Link className="panel-link" href="/notes">Tout voir →</Link></div>
              {recentNotes.length ? <div className="dashboard-list">{recentNotes.map(note => <Link className="dashboard-note-item" href={note.box ? `/boxes/${note.box}` : "/notes"} key={note.id}><strong>{note.title}</strong><small>{note.content ? note.content.slice(0, 100) : "Aucun contenu pour le moment."}</small></Link>)}</div> : <div className="dashboard-empty"><p>Tes idées trouveront leur place ici.</p><Link href="/notes">Écrire une première note →</Link></div>}
            </section>
          </div>

          <section className="dashboard-panel hub-activity">
            <div className="panel-heading"><div><p className="eyebrow">TON ESPACE EN MOUVEMENT</p><h2>Activité récente</h2></div></div>
            {recentActivity.length ? <div className="activity-list">{recentActivity.map(event => {
              const action = event.event_type === "created" ? "Créé" : event.event_type === "updated" ? "Modifié" : "Supprimé";
              const content = <><span className={`activity-marker activity-${event.event_type}`} /><span className="activity-copy"><strong>{event.title}</strong><small>{action} · {event.object_type}</small></span><time dateTime={event.created_at}>{new Date(event.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}</time></>;
              return event.event_type === "deleted" ? <div className="activity-item" key={event.id}>{content}</div> : <Link className="activity-item" href={event.url} key={event.id}>{content}</Link>;
            })}</div> : <div className="dashboard-empty"><p>Ton activité apparaîtra ici.</p><small>Les changements récents seront regroupés dans cette section.</small></div>}
          </section>
          <footer className="dashboard-footer"><span>CAMPUSFLOW</span><span>Un espace clair, à ton rythme.</span></footer>
        </div>
      </main>
    </div>
  );
}
