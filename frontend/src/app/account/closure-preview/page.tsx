"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import LogoutButton from "../../logout-button";

type Impact = {
  status: "preview_only";
  closure_available: false;
  message: string;
  personal_record_counts: Record<string, number>;
  shared_content_counts: Record<string, number>;
  protected_relationship_counts: Record<string, number>;
  protected_relationship_total: number;
  required_before_closure: string[];
};

const labels: Record<string, string> = {
  boxes: "Boxes personnelles",
  notes: "Notes personnelles",
  pages: "Pages personnelles",
  projects: "Projets personnels",
  tasks_in_owned_projects: "Tâches dans tes projets",
  file_folders: "Dossiers de fichiers",
  files: "Fichiers personnels",
  study_courses: "Cours",
  study_items: "Éléments d'étude",
  weekly_study_goals: "Objectifs hebdomadaires",
  student_profiles: "Profils Student Journey",
  saved_opportunities: "Opportunités enregistrées",
  applications: "Candidatures",
  student_documents: "Documents étudiants",
  feedback_submissions: "Messages de feedback",
  meeting_rooms: "Salles de réunion",
  ai_provider_credentials: "Connexions IA enregistrées",
  ai_usage_records: "Enregistrements d'utilisation IA",
  ideas_authored: "Idées créées",
  idea_comments_authored: "Commentaires créés",
  workspace_memberships: "Appartenances à des espaces",
  shared_boxes_owned: "Boxes partagées dont tu es propriétaire",
  shared_projects_owned: "Projets partagés dont tu es propriétaire",
  shared_notes_authored: "Notes créées dans des Boxes partagées",
  shared_pages_authored: "Pages créées dans des Boxes partagées",
  shared_files_owned: "Fichiers associés à des espaces ou projets partagés",
  studio_boards_owned: "Tableaux Studio partagés",
  design_documents_owned: "Documents Design partagés",
  ideas_authored_in_workspaces: "Idées créées dans les espaces de travail",
  workspaces_created: "Espaces créés",
  invitations_created: "Invitations créées",
  feedback_replies_authored: "Réponses de feedback envoyées",
  release_announcements_created: "Annonces de version créées",
};

function CountList({ title, values }: { title: string; values: Record<string, number> }) {
  return (
    <section className="box-content-panel announcement-panel">
      <h2>{title}</h2>
      <dl>
        {Object.entries(values).map(([key, value]) => (
          <div key={key} className="account-impact-row">
            <dt>{labels[key] || key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function AccountClosurePreviewPage() {
  const [impact, setImpact] = useState<Impact | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/account/closure-impact", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.detail || "Impossible de charger l'analyse du compte.");
        return payload as Impact;
      })
      .then((payload) => { if (active) setImpact(payload); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Une erreur est survenue."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="boxes-page">
      <header className="boxes-topbar">
        <Link className="brand" href="/">Campus Flow<span>.</span></Link>
        <div className="topbar-actions">
          <Link className="back-link" href="/account/data-export">← Mes données</Link>
          <LogoutButton />
        </div>
      </header>
      <div className="boxes-content feedback-content">
        <p className="eyebrow">MON COMPTE</p>
        <div className="boxes-heading">
          <div>
            <h1>Préparer la fermeture du compte<span>.</span></h1>
            <p className="boxes-intro">Consulte les données liées à ton compte et les relations à résoudre avant toute fermeture.</p>
          </div>
        </div>
        {loading && <p className="boxes-empty">Analyse de tes données…</p>}
        {error && <p className="boxes-error" role="alert">{error}</p>}
        {impact && <>
          <section className="box-content-panel announcement-panel">
            <p className="eyebrow">ANALYSE UNIQUEMENT</p>
            <h2>La fermeture n’est pas activée</h2>
            <p>{impact.message} Cette page ne modifie aucune donnée et ne lance aucune suppression.</p>
            <p><strong>{impact.protected_relationship_total}</strong> relation(s) nécessitent une résolution avant qu’un processus de fermeture puisse être envisagé.</p>
          </section>
          <CountList title="Données personnelles" values={impact.personal_record_counts} />
          <CountList title="Contenus partagés et collaborations" values={impact.shared_content_counts} />
          <CountList title="Relations bloquantes" values={impact.protected_relationship_counts} />
          <section className="box-content-panel announcement-panel">
            <h2>À résoudre avant une fermeture</h2>
            <ul>{impact.required_before_closure.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        </>}
        <p className="announcement-back-link"><Link href="/account/data-export">Télécharger d’abord une copie de mes données →</Link></p>
      </div>
    </main>
  );
}
