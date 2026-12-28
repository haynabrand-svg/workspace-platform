"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";
import WorkspaceLayoutCustomizer from "../workspace-layout-customizer";
import { useCampusLanguage } from "../use-campus-language";

type Task = { id: number; can_manage: boolean; title: string; status: "todo" | "in_progress" | "done"; priority: string; due_date: string | null; parent: number | null; assignee: number | null; assignee_username: string | null };
type Project = { id: number; can_manage: boolean; can_manage_tasks: boolean; owner: number; workspace: number | null; name: string; description: string; status: string; priority: string; due_date: string | null; box: number | null; tasks: Task[]; task_count: number; completed_task_count: number };
type Box = { id: number; name: string };
type ProjectFile = { id: number; project: number | null; original_name: string; content_type: string; size: number; created_at: string };
type LinkedNote = { id: number; box: number | null; title: string; content: string; updated_at: string };
type LinkedPage = { id: number; box: number | null; title: string; content: string; updated_at: string };

const projectStatusLabel = (status: string) => ({ planning: "Planification", active: "En cours", on_hold: "En pause", completed: "Terminé" }[status] ?? status.replaceAll("_", " "));
const priorityLabel = (priority: string) => ({ low: "Basse", medium: "Moyenne", high: "Haute" }[priority] ?? priority);

export default function ProjectsWorkspace() {
  const { t } = useCampusLanguage();
  const [projects, setProjects] = useState<Project[]>([]);
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [notes, setNotes] = useState<LinkedNote[]>([]);
  const [pages, setPages] = useState<LinkedPage[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("planning");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [box, setBox] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskProject, setTaskProject] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("");
  const [taskAssignees, setTaskAssignees] = useState<{ id: number; username: string }[]>([]);
  const [taskDueDate, setTaskDueDate] = useState("");
  const [taskPriority, setTaskPriority] = useState("medium");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [targetProjectId, setTargetProjectId] = useState<number | null>(null);
  const [targetTaskId, setTargetTaskId] = useState<number | null>(null);
  const [draggedFileId, setDraggedFileId] = useState<number | null>(null);
  const [dropTargetProjectId, setDropTargetProjectId] = useState<number | null>(null);
  const [linkingFileId, setLinkingFileId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, b, f, n, pg] = await Promise.all([fetch("/api/projects", { cache: "no-store" }), fetch("/api/boxes", { cache: "no-store" }), fetch("/api/files", { cache: "no-store" }), fetch("/api/notes", { cache: "no-store" }), fetch("/api/pages", { cache: "no-store" })]);
      if (!p.ok || !b.ok || !f.ok || !n.ok || !pg.ok) throw new Error();
      const [pd, bd, fd, nd, pgd] = await Promise.all([p.json(), b.json(), f.json(), n.json(), pg.json()]);
      setProjects(pd.results ?? pd);
      setBoxes(bd.results ?? bd);
      const params = new URLSearchParams(window.location.search);
      const projectId = Number(params.get("project"));
      const taskId = Number(params.get("task"));
      if (Number.isInteger(projectId) && projectId > 0) setTargetProjectId(projectId);
      if (Number.isInteger(taskId) && taskId > 0) setTargetTaskId(taskId);
      setFiles(fd.results ?? fd);
      setNotes(nd.results ?? nd);
      setPages(pgd.results ?? pgd);
    } catch { setError("Impossible de charger tes projets. Actualise la page et réessaie."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  useEffect(() => {
    const project = projects.find(item => String(item.id) === taskProject);
    if (!taskProject || !project) return;
    const selectedProject = project;
    let active = true;
    async function loadAssignees() {
      try {
        if (!selectedProject.workspace) {
          if (active) setTaskAssignees([{ id: selectedProject.owner, username: "Propriétaire du projet" }]);
          return;
        }
        const response = await fetch(`/api/workspaces/${selectedProject.workspace}/members`, { cache: "no-store" });
        if (!response.ok) throw new Error();
        const members: { user_id: number; username: string }[] = await response.json();
        if (active) setTaskAssignees(members.map(member => ({ id: member.user_id, username: member.username })));
      } catch {
        if (active) setTaskAssignees([]);
      }
    }
    void Promise.resolve().then(loadAssignees);
    return () => { active = false; };
  }, [taskProject, projects]);

  useEffect(() => {
    if (targetTaskId) document.getElementById(`task-${targetTaskId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    else if (targetProjectId) document.getElementById(`project-${targetProjectId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [projects, targetProjectId, targetTaskId]);

  function resetProjectForm() { setEditingProjectId(null); setName(""); setDescription(""); setStatus("planning"); setPriority("medium"); setDueDate(""); setBox(""); }

  function editProject(project: Project) {
    setEditingProjectId(project.id); setName(project.name); setDescription(project.description); setStatus(project.status); setPriority(project.priority); setDueDate(project.due_date || ""); setBox(project.box ? String(project.box) : "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch(editingProjectId ? `/api/projects/${editingProjectId}` : "/api/projects", { method: editingProjectId ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: name.trim(), description, status, priority, due_date: dueDate || null, box: box ? Number(box) : null }) });
      if (!response.ok) throw new Error();
      resetProjectForm();
      await load();
    } catch { setError("Le projet n’a pas pu être enregistré. Vérifie les informations et réessaie."); }
    finally { setSaving(false); }
  }

  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!taskProject) return; setSaving(true); setError("");
    try {
      const response = await fetch("/api/projects/tasks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ project: Number(taskProject), title: taskTitle.trim(), due_date: taskDueDate || null, priority: taskPriority, assignee: taskAssignee ? Number(taskAssignee) : null }) });
      if (!response.ok) throw new Error();
      setTaskTitle(""); setTaskDueDate(""); setTaskAssignee(""); await load();
    } catch { setError("La tâche n’a pas pu être créée. Réessaie."); }
    finally { setSaving(false); }
  }

  async function updateTask(task: Task, status: Task["status"]) {
    try {
      const response = await fetch(`/api/projects/tasks/${task.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
      if (!response.ok) throw new Error();
      await load();
    } catch { setError("Le statut de la tâche n’a pas pu être actualisé."); }
  }

  async function deleteTask(id: number) {
    if (!window.confirm("Supprimer cette tâche ?")) return;
    try {
      const response = await fetch(`/api/projects/tasks/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      await load();
    } catch { setError("La tâche n’a pas pu être supprimée."); }
  }

  async function deleteProject(id: number) {
    if (!window.confirm("Supprimer ce projet et toutes ses tâches ?")) return;
    try {
      const response = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      await load();
    } catch { setError("Le projet n’a pas pu être supprimé."); }
  }

  async function linkFileToProject(fileId: number, projectId: number | null) {
    setLinkingFileId(fileId);
    setError("");
    try {
      const response = await fetch("/api/files/" + fileId, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ project: projectId }) });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.project?.[0] || detail?.detail || "Le fichier n’a pas pu être associé.");
      }
      setDraggedFileId(null);
      setDropTargetProjectId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Le fichier n’a pas pu être associé à ce projet.");
    } finally { setLinkingFileId(null); }
  }

  function handleProjectDrop(event: React.DragEvent<HTMLElement>, projectId: number) {
    event.preventDefault();
    const fileId = Number(event.dataTransfer.getData("application/x-workspace-file"));
    const draggedId = Number.isInteger(fileId) && fileId > 0 ? fileId : draggedFileId;
    setDropTargetProjectId(null);
    if (draggedId) void linkFileToProject(draggedId, projectId);
  }

  return <main className="boxes-page">
    <header className="boxes-topbar"><Link className="brand" href="/">Campus Flow<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Accueil</Link><LogoutButton /></div></header>
    <div className="boxes-content" id="projects-layout-container">
      <WorkspaceLayoutCustomizer storageKey="workspace-projects-layout" pageLabel="PAGE PROJETS" containerId="projects-layout-container" sections={[{ id: "project-form", label: "Éditeur de projet" }, { id: "task-form", label: "Ajout rapide d’une tâche" }, { id: "project-overview", label: "Vue d’ensemble des projets" }]} />
      <p className="eyebrow">ORGANISE TES PROJETS ET SUIS LEUR AVANCEMENT</p>
      <div className="boxes-heading"><div><h1>{t("Mes projets", "My projects", "Mis proyectos")}<span>.</span></h1><p className="boxes-intro">{t("Transforme tes objectifs en projets organisés, étapes et tâches concrètes.", "Turn your goals into organized projects, milestones, and actionable tasks.", "Convierte tus objetivos en proyectos organizados, etapas y tareas concretas.")}</p></div><span className="boxes-count">{projects.length} PROJETS</span></div>
      <div className="box-content-panel" data-workspace-layout-section="project-form"><form className="note-editor" onSubmit={createProject}>
        <div className="note-editor-heading"><h3>{editingProjectId ? t("Modifier le projet", "Edit project", "Editar proyecto") : t("Créer un projet", "Create a project", "Crear proyecto")}</h3>{editingProjectId && <button className="note-text-button" type="button" onClick={resetProjectForm}>Annuler</button>}</div>
        <label><span>Nom du projet</span><input value={name} onChange={e=>setName(e.target.value)} placeholder="ex. Lancement de Sourcea" maxLength={160} required /></label>
        <label><span>Description</span><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Quel résultat souhaites-tu atteindre ?" rows={3}/></label>
        <div className="projects-fields">
          <label><span>Statut</span><select value={status} onChange={e=>setStatus(e.target.value)}><option value="planning">Planification</option><option value="active">En cours</option><option value="on_hold">En pause</option><option value="completed">Terminé</option></select></label>
          <label><span>Priorité</span><select value={priority} onChange={e=>setPriority(e.target.value)}><option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option></select></label>
          <label><span>Date limite</span><input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></label>
          <label><span>Associer à une Box</span><select value={box} onChange={e=>setBox(e.target.value)}><option value="">Aucune Box</option>{boxes.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        </div>
        <button className="note-save-button" disabled={saving || !name.trim()}>{saving ? "Enregistrement…" : editingProjectId ? "Enregistrer les modifications" : "Créer le projet"} <span>→</span></button>
      </form></div>
      <div className="box-content-panel" data-workspace-layout-section="task-form"><form className="note-editor" onSubmit={createTask}>
        <div className="note-editor-heading"><h3>Ajouter une tâche</h3></div>
        <label><span>Tâche</span><input value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} placeholder="Que faut-il accomplir ?" required/></label>
        <div className="projects-fields">
          <label><span>Projet</span><select value={taskProject} onChange={e=>{setTaskProject(e.target.value);setTaskAssignee("");setTaskAssignees([]);}} required><option value="">Choisir un projet</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label><span>Attribuer à</span><select value={taskAssignee} onChange={e=>setTaskAssignee(e.target.value)} disabled={!taskProject}><option value="">Non attribué</option>{taskAssignees.map(person=><option key={person.id} value={person.id}>{person.username}</option>)}</select></label>
          <label><span>Priorité</span><select value={taskPriority} onChange={e=>setTaskPriority(e.target.value)}><option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option></select></label>
          <label><span>Date limite</span><input type="date" value={taskDueDate} onChange={e=>setTaskDueDate(e.target.value)}/></label>
        </div>
        {taskProject && !projects.find(p => String(p.id) === taskProject)?.can_manage_tasks && <p className="files-limit-note">Le propriétaire ou l’administrateur de cet espace n’a pas autorisé les membres à gérer les tâches.</p>}
        <button className="note-save-button" disabled={saving || !taskTitle.trim() || !taskProject || !projects.find(p => String(p.id) === taskProject)?.can_manage_tasks}>Ajouter la tâche <span>→</span></button>
      </form></div>
      {error && <p className="boxes-error" role="alert">{error}</p>}
      <section className="notes-list-section project-file-organizer" aria-label="Organiser les fichiers par projet">
        <div className="boxes-section-title"><div><p className="eyebrow">ORGANISER LES RESSOURCES</p><h2>Organiser les fichiers par projet</h2></div><span className="boxes-count">{files.length} FICHIERS</span></div>
        <p className="files-limit-note">Fais glisser un fichier sur un projet ci-dessous pour l’y associer. Sur un écran tactile, ou si tu préfères, utilise le sélecteur de projet à côté du fichier. Cela modifie son association sans déplacer ni dupliquer le fichier.</p>
        {files.length ? <div className="project-file-drop-list">{files.map(file => (
          <article className={"project-file-drop-item" + (draggedFileId === file.id ? " is-file-dragging" : "")} key={file.id} draggable={linkingFileId !== file.id}
            onDragStart={event => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("application/x-workspace-file", String(file.id)); setDraggedFileId(file.id); }}
            onDragEnd={() => { setDraggedFileId(null); setDropTargetProjectId(null); }}>
            <div className="project-file-drop-copy"><strong>▤ {file.original_name}</strong><small>{file.project ? "Associé à " + (projects.find(item => item.id === file.project)?.name ?? "un projet") : "Non associé à un projet"}</small></div>
            <label><span className="sr-only">Projet associé à {file.original_name}</span><select value={file.project ? String(file.project) : ""} disabled={linkingFileId === file.id} onChange={event => void linkFileToProject(file.id, event.target.value ? Number(event.target.value) : null)}>
              <option value="">Aucun projet</option>{projects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></label>
            {linkingFileId === file.id && <small role="status">Enregistrement…</small>}
          </article>
        ))}</div> : <p className="files-limit-note">Aucun fichier pour le moment. Ajoute des fichiers dans la bibliothèque Fichiers, puis reviens ici pour les organiser.</p>}
      </section>
      <section className="notes-list-section" data-workspace-layout-section="project-overview"><div className="boxes-section-title"><div><p className="eyebrow">TON ESPACE DE TRAVAIL</p><h2>Vue d’ensemble des projets</h2></div></div>
        {loading ? <p className="boxes-empty">Chargement des projets…</p> : projects.length === 0 ? <div className="boxes-empty"><h3>Aucun projet pour le moment.</h3><p>Crée ton premier projet ci-dessus, puis ajoute des tâches pour le faire avancer.</p></div> : <div className="notes-list project-overview-grid">{projects.filter(project => targetProjectId === null || project.id === targetProjectId).map(project=><article
          className={"note-card project-drop-target" + (dropTargetProjectId === project.id ? " is-drop-active" : "")}
          id={"project-" + project.id}
          key={project.id}
          onDragOver={event => { if (draggedFileId !== null || event.dataTransfer.types.includes("application/x-workspace-file")) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; setDropTargetProjectId(project.id); } }}
          onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTargetProjectId(null); }}
          onDrop={event => handleProjectDrop(event, project.id)}
        >
          <div className="note-card-copy"><div className="library-note-meta"><span>{projectStatusLabel(project.status)}</span><small>{priorityLabel(project.priority)} priorité{project.due_date ? ` · Échéance : ${project.due_date}` : ""}</small></div><h3>{project.name}</h3><p>{project.description || "Aucune description pour le moment."}</p>{dropTargetProjectId === project.id && <p className="project-drop-hint" role="status">Relâche le fichier pour l’associer à {project.name}</p>}
          <div className="project-progress"><span>{project.completed_task_count ?? project.tasks.filter(t=>t.status==="done").length} / {project.task_count ?? project.tasks.length} tâches terminées</span><div className="project-progress-track"><span style={{width:`${(project.task_count ?? project.tasks.length) ? ((project.completed_task_count ?? project.tasks.filter(t=>t.status==="done").length)/(project.task_count ?? project.tasks.length))*100 : 0}%`}}/></div></div>
          {project.box && <p className="library-note-meta">Box : {boxes.find(item=>item.id===project.box)?.name ?? "Box associée"}</p>}
          {project.box && <div className="project-linked-files"><div className="library-note-meta"><strong>Pages et notes de {boxes.find(item=>item.id===project.box)?.name ?? "Box associée"}</strong><span>{pages.filter(page=>page.box===project.box).length} pages · {notes.filter(note=>note.box===project.box).length} notes</span></div>
            {pages.filter(page=>page.box===project.box).map(page=><div className="project-task" key={`page-${page.id}`}><span>▤ {page.title}</span><Link className="box-open-button" href={`/pages?item=${page.id}`}>Ouvrir la page</Link></div>)}
            {notes.filter(note=>note.box===project.box).map(note=><div className="project-task" key={`note-${note.id}`}><span>✎ {note.title}</span><Link className="box-open-button" href={`/notes?item=${note.id}`}>Ouvrir la note</Link></div>)}
            {pages.every(page=>page.box!==project.box) && notes.every(note=>note.box!==project.box) && <p className="files-limit-note">Aucune page ni note n’est encore associée à cette Box.</p>}
          </div>}
          <div className="project-linked-files"><div className="library-note-meta"><strong>Fichiers du projet</strong><span>{files.filter(file=>file.project===project.id).length} associés</span></div>
            {files.filter(file=>file.project===project.id).length > 0 ? files.filter(file=>file.project===project.id).map(file=><div className="project-task" key={file.id}><span>▤ {file.original_name}</span><small>{file.size < 1024 ? `${file.size} B` : `${(file.size/1024).toFixed(1)} KB`}</small><div className="note-card-actions"><Link className="box-open-button" href={`/files?file=${file.id}`}>Prévisualiser</Link><a className="box-open-button" href={`/api/files/${file.id}/download`}>Télécharger</a></div></div>) : <p className="files-limit-note">Aucun fichier associé pour le moment. Ajoute un fichier dans Fichiers et sélectionne ce projet.</p>}
          </div>
          {project.tasks.map(task=><div className="project-task" id={`task-${task.id}`} key={task.id}><span>{task.title}</span><small>{task.assignee_username ? `Attribuée à ${task.assignee_username}` : "Non attribuée"}</small>{task.can_manage ? <select aria-label={`Statut de ${task.title}`} value={task.status} onChange={e=>void updateTask(task,e.target.value as Task["status"])}><option value="todo">À faire</option><option value="in_progress">En cours</option><option value="done">Terminé</option></select> : <small>{task.status === "done" ? "Terminée" : task.status === "in_progress" ? "En cours" : "À faire"}</small>}<small>{priorityLabel(task.priority)}</small>{task.can_manage && <button className="box-delete-button" type="button" onClick={()=>void deleteTask(task.id)} aria-label={`Supprimer ${task.title}`}>×</button>}</div>)}
          </div><div className="note-card-actions"><Link className="box-open-button" href={"/projects/"+project.id}>Ouvrir l’espace du projet →</Link>{project.can_manage && <><button className="box-edit-button" type="button" onClick={()=>editProject(project)}>Modifier</button><button className="box-delete-button" type="button" onClick={()=>void deleteProject(project.id)}>Supprimer</button></>}</div>
        </article>)}</div>}
      </section>
    </div>
  </main>;
}
