"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Project = {
  id: number;
  name: string;
  status: string;
  due_date: string | null;
  tasks?: { id: number; title: string; status: string; due_date: string | null }[];
  task_count?: number;
  completed_task_count?: number;
};
type StudyItem = { id: number; title: string; item_type: string; status: string; due_date: string | null; scheduled_at: string | null };
type StudySummary = {
  course_count: number;
  open_items: number;
  completed_items: number;
  overdue_items: number;
  due_this_week: number;
  upcoming: { id: number; title: string; item_type: string; due_date: string | null; scheduled_at: string | null }[];
};

const emptyStudy: StudySummary = { course_count: 0, open_items: 0, completed_items: 0, overdue_items: 0, due_this_week: 0, upcoming: [] };

function dateLabel(value: string | null) {
  if (!value) return "Date non définie";
  const date = new Date(value.length === 10 ? value + "T00:00:00" : value);
  return Number.isNaN(date.getTime()) ? "Date non définie" : date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export default function DashboardFocusWidgets() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [study, setStudy] = useState<StudySummary>(emptyStudy);
  const [studyItems, setStudyItems] = useState<StudyItem[]>([]);
  const [studyItemsLoaded, setStudyItemsLoaded] = useState(false);
  const [projectLoaded, setProjectLoaded] = useState(false);
  const [studyLoaded, setStudyLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/projects", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Projects unavailable");
        return response.json();
      })
      .then(data => { if (active) setProjects(data.results ?? data); })
      .catch(() => { if (active) setProjects([]); })
      .finally(() => { if (active) setProjectLoaded(true); });
    fetch("/api/study/items", { cache: "no-store" })
      .then(async response => { if (!response.ok) throw new Error("Study items unavailable"); return response.json(); })
      .then(data => { if (active) setStudyItems(data.results ?? data); })
      .catch(() => { if (active) setStudyItems([]); })
      .finally(() => { if (active) setStudyItemsLoaded(true); });
    fetch("/api/study/summary", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Study summary unavailable");
        return response.json();
      })
      .then(data => { if (active) setStudy({ ...emptyStudy, ...data }); })
      .catch(() => { if (active) setStudy(emptyStudy); })
      .finally(() => { if (active) setStudyLoaded(true); });
    return () => { active = false; };
  }, []);

  const activeProjects = projects.filter(project => project.status === "active" || project.status === "planning");
  const openTasks = projects.reduce((total, project) => total + (project.tasks ?? []).filter(task => task.status !== "done").length, 0);
  const upcoming = study.upcoming.slice(0, 3);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStamp = today.getTime();
  const weekLimit = todayStamp + 7 * 24 * 60 * 60 * 1000;
  const dateValue = (value: string | null) => {
    if (!value) return null;
    const parsed = new Date(value.length === 10 ? value + "T00:00:00" : value);
    return Number.isNaN(parsed.getTime()) ? null : parsed.getTime();
  };
  const attention = [
    ...studyItems.filter(item => item.status !== "done" && (item.due_date || item.scheduled_at)).map(item => ({
      id: "study-" + item.id, title: item.title, kind: item.item_type.replaceAll("_", " "),
      date: (item.due_date || item.scheduled_at) as string, href: "/school-life", stamp: dateValue(item.due_date || item.scheduled_at)
    })),
    ...projects.flatMap(project => [
      ...(project.tasks ?? []).filter(task => task.status !== "done" && task.due_date).map(task => ({
        id: "task-" + task.id, title: task.title, kind: "tâche · " + project.name,
        date: task.due_date as string, href: "/projects?project=" + project.id, stamp: dateValue(task.due_date)
      })),
      ...(!["completed", "done"].includes(project.status) && project.due_date ? [{
        id: "project-" + project.id, title: project.name, kind: "échéance du projet",
        date: project.due_date, href: "/projects?project=" + project.id, stamp: dateValue(project.due_date)
      }] : [])
    ])
  ].filter(item => item.stamp !== null && (item.stamp as number) <= weekLimit)
    .sort((a, b) => (a.stamp as number) - (b.stamp as number)).slice(0, 5);


  return (
    <section className="dashboard-focus-widgets" data-workspace-layout-section="focus">
      <div className="hub-section-heading"><div><p className="eyebrow">TES PRIORITÉS</p><h2>En cours et à venir</h2></div></div>
      <div className="dashboard-focus-grid">
        <article className="dashboard-focus-card">
          <div className="dashboard-focus-card-heading"><span className="hub-quick-icon">◇</span><span>PROJETS</span></div>
          {projectLoaded ? <><strong className="dashboard-focus-number">{activeProjects.length}</strong><p>projet(s) actif(s) ou en préparation</p><small>{openTasks} tâche(s) à terminer dans tes projets</small></> : <p>Chargement de tes projets…</p>}
          <Link href="/projects">Ouvrir mes projets <span>→</span></Link>
        </article>
        <article className="dashboard-focus-card">
          <div className="dashboard-focus-card-heading"><span className="hub-quick-icon">▤</span><span>VIE SCOLAIRE</span></div>
          {studyLoaded ? <><strong className="dashboard-focus-number">{study.open_items}</strong><p>élément(s) scolaire(s) à terminer</p><small>{study.due_this_week} à rendre cette semaine · {study.overdue_items} en retard</small></> : <p>Chargement de ton agenda…</p>}
          <Link href="/school-life">Ouvrir mon agenda <span>→</span></Link>
        </article>
        <article className="dashboard-focus-card dashboard-focus-upcoming">
          <div className="dashboard-focus-card-heading"><span className="hub-quick-icon">◷</span><span>PROCHAINES ÉCHÉANCES</span></div>
          {studyLoaded && upcoming.length ? <ul>{upcoming.map(item => <li key={item.id}><span><strong>{item.title}</strong><small>{item.item_type.replaceAll("_", " ")}</small></span><time>{dateLabel(item.due_date || item.scheduled_at)}</time></li>)}</ul> : <p>{studyLoaded ? "Aucune échéance à venir enregistrée." : "Chargement des prochaines échéances…"}</p>}
          <Link href="/school-life">Voir le calendrier <span>→</span></Link>
        </article>
      </div>
      <section className="dashboard-attention-center" data-workspace-layout-section="attention">
        <div className="hub-section-heading"><div><p className="eyebrow">À NE PAS OUBLIER</p><h2>Priorités et alertes</h2></div><span className="dashboard-attention-count">{!projectLoaded || !studyLoaded || !studyItemsLoaded ? "…" : attention.length + " à surveiller"}</span></div>
        {!projectLoaded || !studyLoaded || !studyItemsLoaded ? <p className="dashboard-attention-empty">Vérification de tes échéances…</p> : attention.length ? <ul className="dashboard-attention-list">{attention.map(item => {
          const overdue = (item.stamp as number) < todayStamp;
          return <li key={item.id} className={overdue ? "is-overdue" : ""}>
            <span className="dashboard-attention-indicator" aria-hidden="true" />
            <span className="dashboard-attention-copy"><strong>{item.title}</strong><small>{item.kind}</small></span>
            <span className="dashboard-attention-date"><small>{overdue ? "En retard" : "À venir"}</small><time>{dateLabel(item.date)}</time></span>
            <Link href={item.href} aria-label={"Ouvrir " + item.title}>→</Link>
          </li>;
        })}</ul> : <p className="dashboard-attention-empty">Aucune échéance en retard ou prévue dans les sept prochains jours. Tu es à jour !</p>}
      </section>
    </section>
  );
}
