import Link from "next/link";
import { cookies, headers } from "next/headers";
import WorkspaceShell from "./workspace-shell";
import CampusFlowOnboarding from "./campusflow-onboarding";
import CampusFlowProfileSetup from "./campusflow-profile-setup";
import PublicWelcome from "./public-welcome";
import { backendFetch } from "@/lib/backend";
import SessionRefresh from "./session-refresh";
import PagePersonalization from "./page-personalization";
import WorkspaceLayoutCustomizer from "./workspace-layout-customizer";
import DashboardFocusWidgets from "./dashboard-focus-widgets";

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
  authExpired: boolean;
};

async function getWorkspaceData(): Promise<OverviewData> {
  try {
    const response = await backendFetch("/api/v1/overview/", {}, { refreshOnUnauthorized: false });
    if (!response.ok) {
      return { counts: { boxes: 0, notes: 0 }, boxes: [], notes: [], activity: [], is_staff: false, connected: false, authExpired: response.status === 401 };
    }
    const overview = await response.json();
    return { ...overview, connected: true, authExpired: false } as OverviewData;
  } catch {
    return { counts: { boxes: 0, notes: 0 }, boxes: [], notes: [], activity: [], is_staff: false, connected: false, authExpired: false };
  }
}

export default async function HomePage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) {
    return <PublicWelcome />;
  }

  const data = await getWorkspaceData();
  let language: "fr" | "en" | "es" = "fr";
  const browserLanguages = (await headers()).get("accept-language") || "";
  const browserLanguage: "fr" | "en" | "es" = browserLanguages.startsWith("es") ? "es" : browserLanguages.startsWith("en") ? "en" : "fr";
  try {
    const preferenceResponse = await backendFetch("/api/v1/preferences/language/");
    if (preferenceResponse.ok) {
      const preference = await preferenceResponse.json();
      const saved = preference?.value?.language;
      language = saved === "en" || saved === "es" ? saved : saved === "auto" ? browserLanguage : "fr";
    }
  } catch { /* Keep French as the safe default if the preference service is unavailable. */ }
  const t = (fr: string, en: string, es: string) => language === "en" ? en : language === "es" ? es : fr;
  const recentBoxes = data.boxes.slice(0, 4);
  const recentNotes = data.notes.slice(0, 4);
  const recentActivity = data.activity.slice(0, 6);

  return (
    <WorkspaceShell activeSection="home" pageTitle="Tableau de bord" isStaff={data.is_staff}>
      {data.authExpired ? <SessionRefresh /> : null}
      <CampusFlowOnboarding />
      <CampusFlowProfileSetup />
      <div className="dashboard-content hub-content">
          <div className="dashboard-tools"><div className="dashboard-tools-copy"><span className="eyebrow">{t("TON ESPACE, TES RÈGLES", "YOUR SPACE, YOUR RULES", "TU ESPACIO, TUS REGLAS")}</span><small>{t("Personnalise l’apparence et l’organisation de ton tableau de bord.", "Personalize the look and layout of your dashboard.", "Personaliza el aspecto y la organización de tu panel.")}</small></div><div className="dashboard-tools-actions"><WorkspaceLayoutCustomizer storageKey="campus-flow-dashboard-layout" pageLabel="Dashboard" containerId="campus-flow-dashboard-sections" sections={[{id:"welcome",label:"Welcome"},{id:"stats",label:"Overview cards"},{id:"focus",label:"Projects and upcoming deadlines"},{id:"attention",label:"Priorities and alerts"},{id:"quick",label:"Quick access"},{id:"content",label:"Recent spaces and notes"},{id:"activity",label:"Recent activity"}]} /><PagePersonalization /></div></div>
          <div id="campus-flow-dashboard-sections" className="dashboard-customizable-sections">
          <section className="hub-welcome" data-workspace-layout-section="welcome">
            <div><p className="eyebrow">{t("BIENVENUE DANS TON ESPACE", "WELCOME TO YOUR SPACE", "BIENVENIDO A TU ESPACIO")}</p><h1>{t("Bonjour,", "Hello,", "Hola,")}<br/><span>{t("prête à avancer ?", "ready to move forward?", "¿lista para avanzar?")}</span></h1><p>{t("Tout ce que tu organises ici reste à portée de main. Choisis simplement par où commencer.", "Everything you organize here stays within reach. Just choose where to begin.", "Todo lo que organizas aquí está al alcance. Solo tienes que elegir por dónde empezar.")}</p></div>
            <div className="hub-welcome-art" aria-hidden="true"><span>c.</span><small>YOUR SPACE<br/>YOUR PACE</small></div>
          </section>

          <section className="hub-stats" aria-label="Résumé de ton espace" data-workspace-layout-section="stats">
            <article><span>{t("MES BOXES", "MY BOXES", "MIS BOXES")}</span><strong>{data.counts.boxes}</strong><Link href="/boxes">{t("Voir mes espaces", "View my spaces", "Ver mis espacios")} <span>→</span></Link></article>
            <article><span>{t("MES NOTES", "MY NOTES", "MIS NOTAS")}</span><strong>{data.counts.notes}</strong><Link href="/notes">{t("Retrouver mes notes", "Find my notes", "Encontrar mis notas")} <span>→</span></Link></article>
            <article className="hub-stat-tip"><span>{t("UN PETIT CONSEIL", "A QUICK TIP", "UN PEQUEÑO CONSEJO")}</span><strong>{t("Une chose à la fois.", "One thing at a time.", "Una cosa a la vez.")}</strong><p>{t("Crée une Box pour donner un point de départ à ton prochain projet.", "Create a Box to give your next project a starting point.", "Crea una Box para dar un punto de partida a tu próximo proyecto.")}</p></article>
          </section>

          <DashboardFocusWidgets />

          <section className="hub-quick" data-workspace-layout-section="quick">
            <div className="hub-section-heading"><div><p className="eyebrow">{t("POUR COMMENCER", "GET STARTED", "PARA EMPEZAR")}</p><h2>{t("Accès rapide", "Quick access", "Acceso rápido")}</h2></div></div>
            <div className="hub-quick-grid">
              <Link href="/boxes" className="hub-quick-card"><span className="hub-quick-icon">▦</span><span><strong>{t("Créer une Box", "Create a Box", "Crear una Box")}</strong><small>{t("Un espace pour organiser tes contenus", "A space to organize your content", "Un espacio para organizar tu contenido")}</small></span><b>↗</b></Link>
              <Link href="/notes" className="hub-quick-card"><span className="hub-quick-icon">✎</span><span><strong>{t("Écrire une note", "Write a note", "Escribir una nota")}</strong><small>{t("Garder une idée à portée de main", "Keep an idea close at hand", "Mantén una idea a mano")}</small></span><b>↗</b></Link>
              <Link href="/files" className="hub-quick-card"><span className="hub-quick-icon">↥</span><span><strong>{t("Ajouter un fichier", "Add a file", "Añadir un archivo")}</strong><small>{t("Centraliser un document utile", "Keep useful documents together", "Reúne documentos útiles")}</small></span><b>↗</b></Link>
              <Link href="/projects" className="hub-quick-card"><span className="hub-quick-icon">◇</span><span><strong>{t("Mes projets", "My projects", "Mis proyectos")}</strong><small>{t("Planifier mes objectifs et suivre leur avancement", "Plan goals and track progress", "Planifica tus objetivos y sigue su progreso")}</small></span><b>↗</b></Link>
              <Link href="/school-life" className="hub-quick-card"><span className="hub-quick-icon">▤</span><span><strong>{t("Vie scolaire", "School life", "Vida escolar")}</strong><small>{t("Organiser mes cours, devoirs et examens", "Organize classes, assignments, and exams", "Organiza tus clases, tareas y exámenes")}</small></span><b>↗</b></Link>
              <Link href="/journey?tab=dashboard" className="hub-quick-card"><span className="hub-quick-icon">✦</span><span><strong>{t("Mon parcours étudiant", "My student journey", "Mi trayectoria estudiantil")}</strong><small>{t("Explorer les opportunités et préparer mes candidatures", "Explore opportunities and prepare applications", "Explora oportunidades y prepara tus solicitudes")}</small></span><b>↗</b></Link>
              <Link href="/account/data-export" className="hub-quick-card"><span className="hub-quick-icon">⇩</span><span><strong>{t("Mes données", "My data", "Mis datos")}</strong><small>{t("Télécharger une copie de mes informations", "Download a copy of my information", "Descarga una copia de tu información")}</small></span><b>↗</b></Link>
            </div>
          </section>

          <div className="hub-columns" data-workspace-layout-section="content">
            <section className="dashboard-panel hub-panel">
              <div className="panel-heading"><div><p className="eyebrow">{t("ESPACES RÉCENTS", "RECENT SPACES", "ESPACIOS RECIENTES")}</p><h2>{t("Mes Boxes", "My Boxes", "Mis Boxes")}</h2></div><Link className="panel-link" href="/boxes">{t("Tout voir →", "View all →", "Ver todo →")}</Link></div>
              {recentBoxes.length ? <div className="dashboard-list">{recentBoxes.map(box => <Link className="dashboard-list-item" href={`/boxes/${box.id}`} key={box.id}><span className={`box-item-icon box-color-${box.color || "sage"}`}>▦</span><span className="dashboard-list-copy"><strong>{box.name}</strong><small>{box.description || t("Ton espace personnel", "Your personal space", "Tu espacio personal")}</small></span><span className="list-arrow">→</span></Link>)}</div> : <div className="dashboard-empty"><p>{t("Ton premier espace t’attend.", "Your first space is waiting.", "Tu primer espacio te espera.")}</p><Link href="/boxes">{t("Créer ma première Box →", "Create my first Box →", "Crear mi primera Box →")}</Link></div>}
            </section>
            <section className="dashboard-panel hub-panel">
              <div className="panel-heading"><div><p className="eyebrow">{t("DERNIÈRES NOTES", "LATEST NOTES", "ÚLTIMAS NOTAS")}</p><h2>{t("Mon carnet", "My notebook", "Mi cuaderno")}</h2></div><Link className="panel-link" href="/notes">{t("Tout voir →", "View all →", "Ver todo →")}</Link></div>
              {recentNotes.length ? <div className="dashboard-list">{recentNotes.map(note => <Link className="dashboard-note-item" href={note.box ? `/boxes/${note.box}` : "/notes"} key={note.id}><strong>{note.title}</strong><small>{note.content ? note.content.slice(0, 100) : t("Aucun contenu pour le moment.", "No content yet.", "Aún no hay contenido.")}</small></Link>)}</div> : <div className="dashboard-empty"><p>{t("Tes idées trouveront leur place ici.", "Your ideas will find a home here.", "Tus ideas encontrarán su lugar aquí.")}</p><Link href="/notes">{t("Écrire une première note →", "Write your first note →", "Escribe tu primera nota →")}</Link></div>}
            </section>
          </div>

          <section className="dashboard-panel hub-activity" data-workspace-layout-section="activity">
            <div className="panel-heading"><div><p className="eyebrow">{t("TON ESPACE EN MOUVEMENT", "YOUR SPACE IN MOTION", "TU ESPACIO EN MOVIMIENTO")}</p><h2>{t("Activité récente", "Recent activity", "Actividad reciente")}</h2></div></div>
            {recentActivity.length ? <div className="activity-list">{recentActivity.map(event => {
              const action = event.event_type === "created" ? "Créé" : event.event_type === "updated" ? "Modifié" : "Supprimé";
              const content = <><span className={`activity-marker activity-${event.event_type}`} /><span className="activity-copy"><strong>{event.title}</strong><small>{action} · {event.object_type}</small></span><time dateTime={event.created_at}>{new Date(event.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}</time></>;
              return event.event_type === "deleted" ? <div className="activity-item" key={event.id}>{content}</div> : <Link className="activity-item" href={event.url} key={event.id}>{content}</Link>;
            })}</div> : <div className="dashboard-empty"><p>Ton activité apparaîtra ici.</p><small>Les changements récents seront regroupés dans cette section.</small></div>}
          </section>
          </div>
          <footer className="dashboard-footer"><span>CAMPUS FLOW</span><span>Un espace clair, à ton rythme.</span></footer>
      </div>
    </WorkspaceShell>
  );
}
