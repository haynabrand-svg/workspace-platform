"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";
import WorkspaceLayoutCustomizer from "../workspace-layout-customizer";

type Tâche = { id: number; title: string; status: "todo" | "in_progress" | "done"; priorité: string; due_date: string | null; parent: number | null; assignee: number | null; assignee_username: string | null };
type Projet = { id: number; owner: number; workspace: number | null; name: string; description: string; status: string; priorité: string; due_date: string | null; box: number | null; tasks: Tâche[]; task_count: number; completed_task_count: number };
type Box = { id: number; name: string };
type ProjetFile = { id: number; project: number | null; original_name: string; content_type: string; size: number; created_at: string };
type LinkedNote = { id: number; box: number | null; title: string; content: string; updated_at: string };
type LinkedPage = { id: number; box: number | null; title: string; content: string; updated_at: string };

export default function ProjetsWorkspace() {
  const [projects, setProjets] = useState<Projet[]>([]);
  const [editingProjetId, setModifieringProjetId] = useState<number | null>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [files, setFiles] = useState<ProjetFile[]>([]);
  const [notes, setNotes] = useState<LinkedNote[]>([]);
  const [pages, setPages] = useState<LinkedPage[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatut] = useState("planning");
  const [priorité, setPriorité] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [box, setBox] = useState("");
  const [taskTitle, setTâcheTitle] = useState("");
  const [taskProjet, setTâcheProjet] = useState("");
  const [taskResponsable, setTâcheResponsable] = useState("");
  const [taskResponsables, setTâcheResponsables] = useState<{ id: number; username: string }[]>([]);
  const [taskDueDate, setTâcheDueDate] = useState("");
  const [taskPriorité, setTâchePriorité] = useState("medium");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [targetProjetId, setTargetProjetId] = useState<number | null>(null);
  const [targetTâcheId, setTargetTâcheId] = useState<number | null>(null);
  const [draggedFileId, setDraggedFileId] = useState<number | null>(null);
  const [dropTargetProjetId, setDropTargetProjetId] = useState<number | null>(null);
  const [linkingFileId, setLinkingFileId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, b, f, n, pg] = await Promise.all([fetch("/api/projects", { cache: "no-store" }), fetch("/api/boxes", { cache: "no-store" }), fetch("/api/files", { cache: "no-store" }), fetch("/api/notes", { cache: "no-store" }), fetch("/api/pages", { cache: "no-store" })]);
      if (!p.ok || !b.ok || !f.ok || !n.ok || !pg.ok) throw new Error();
      const [pd, bd, fd, nd, pgd] = await Promise.all([p.json(), b.json(), f.json(), n.json(), pg.json()]);
      setProjets(pd.results ?? pd);
      setBoxes(bd.results ?? bd);
      const params = new URLSearchParams(window.location.search);
      const projectId = Number(params.get("project"));
      const taskId = Number(params.get("task"));
      if (Number.isInteger(projectId) && projectId > 0) setTargetProjetId(projectId);
      if (Number.isInteger(taskId) && taskId > 0) setTargetTâcheId(taskId);
      setFiles(fd.results ?? fd);
      setNotes(nd.results ?? nd);
      setPages(pgd.results ?? pgd);
    } catch { setError("Impossible de charger tes projets. Actualise la page et réessaie."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  useEffect(() => {
    const project = projects.find(item => String(item.id) === taskProjet);
    if (!taskProjet || !project) return;
    const selectedProjet = project;
    let active = true;
    async function loadResponsables() {
      try {
        if (!selectedProjet.workspace) {
          if (active) setTâcheResponsables([{ id: selectedProjet.owner, username: "Propriétaire du projet" }]);
          return;
        }
        const response = await fetch(`/api/workspaces/${selectedProjet.workspace}/members`, { cache: "no-store" });
        if (!response.ok) throw new Error();
        const members: { user_id: number; username: string }[] = await response.json();
        if (active) setTâcheResponsables(members.map(member => ({ id: member.user_id, username: member.username })));
      } catch {
        if (active) setTâcheResponsables([]);
      }
    }
    void Promise.resolve().then(loadResponsables);
    return () => { active = false; };
  }, [taskProjet, projects]);

  useEffect(() => {
    if (targetTâcheId) document.getElementById(`task-${targetTâcheId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    else if (targetProjetId) document.getElementById(`project-${targetProjetId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [projects, targetProjetId, targetTâcheId]);

  function resetProjetForm() { setModifieringProjetId(null); setName(""); setDescription(""); setStatut("planning"); setPriorité("medium"); setDueDate(""); setBox(""); }

  function editProjet(project: Projet) {
    setModifieringProjetId(project.id); setName(project.name); setDescription(project.description); setStatut(project.status); setPriorité(project.priorité); setDueDate(project.due_date || ""); setBox(project.box ? String(project.box) : "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function createProjet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch(editingProjetId ? `/api/projects/${editingProjetId}` : "/api/projects", { method: editingProjetId ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: name.trim(), description, status, priorité, due_date: dueDate || null, box: box ? Number(box) : null }) });
      if (!response.ok) throw new Error();
      resetProjetForm();
      await load();
    } catch { setError("Le projet n’a pas pu être enregistré. Vérifie les informations et réessaie."); }
    finally { setSaving(false); }
  }

  async function createTâche(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!taskProjet) return; setSaving(true); setError("");
    try {
      const response = await fetch("/api/projects/tasks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ project: Number(taskProjet), title: taskTitle.trim(), due_date: taskDueDate || null, priorité: taskPriorité, assignee: taskResponsable ? Number(taskResponsable) : null }) });
      if (!response.ok) throw new Error();
      setTâcheTitle(""); setTâcheDueDate(""); setTâcheResponsable(""); await load();
    } catch { setError("La tâche n’a pas pu être créée. Réessaie."); }
    finally { setSaving(false); }
  }

  async function updateTâche(task: Tâche, status: Tâche["status"]) {
    try {
      const response = await fetch(`/api/projects/tasks/${task.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
      if (!response.ok) throw new Error();
      await load();
    } catch { setError("Le statut de la tâche n’a pas pu être actualisé."); }
  }

  async function deleteTâche(id: number) {
    if (!window.confirm("Supprimer cette tâche ?")) return;
    try {
      const response = await fetch(`/api/projects/tasks/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      await load();
    } catch { setError("La tâche n’a pas pu être supprimée."); }
  }

  async function deleteProjet(id: number) {
    if (!window.confirm("Supprimer ce projet et toutes ses tâches ?")) return;
    try {
      const response = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      await load();
    } catch { setError("Le projet n’a pas pu être supprimé."); }
  }

  async function linkFileToProjet(fileId: number, projectId: number | null) {
    setLinkingFileId(fileId);
    setError("");
    try {
      const response = await fetch("/api/files/" + fileId, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ project: projectId }) });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.project?.[0] || detail?.detail || "Le fichier n’a pas pu être associé.");
      }
      setDraggedFileId(null);
      setDropTargetProjetId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Le fichier n’a pas pu être associé à ce projet.");
    } finally { setLinkingFileId(null); }
  }

  function handleProjetDrop(event: React.DragEvent<HTMLElement>, projectId: number) {
    event.preventDefault();
    const fileId = Number(event.dataTransfer.getData("application/x-workspace-file"));
    const draggedId = Number.isInteger(fileId) && fileId > 0 ? fileId : draggedFileId;
    setDropTargetProjetId(null);
    if (draggedId) void linkFileToProjet(draggedId, projectId);
  }

  return <main className="boxes-page">
    <header className="boxes-topbar"><Link className="brand" href="/">Campus Flow<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Accueil</Link><LogoutButton /></div></header>
    <div className="boxes-content" id="projects-layout-container">
      <WorkspaceLayoutCustomizer storageKey="workspace-projects-layout" pageLabel="PAGE PROJETS" containerId="projects-layout-container" sections={[{ id: "project-form", label: "Éditeur de projet" }, { id: "task-form", label: "Ajout rapide d’une tâche" }, { id: "project-overview", label: "Vue d’ensemble des projets" }]} />
      <p className="eyebrow">PLANIFIE ET SUIVIS TES PROJETS</p>
      <div className="boxes-heading"><div><h1>Projets<span>.</span></h1><p className="boxes-intro">Transforme tes objectifs en projets organisés, étapes et tâches concrètes.</p></div><span className="boxes-count">{projects.length} PROJETS</span></div>
      <div className="box-content-panel" data-workspace-layout-section="project-form"><form className="note-editor" onSubmit={createProjet}>
        <div className="note-editor-heading"><h3>{editingProjetId ? "Modifier le projet" : "Créer un projet"}</h3>{editingProjetId && <button className="note-text-button" type="button" onClick={resetProjetForm}>Annuler</button>}</div>
        <label><span>Nom du projet</span><input value={name} onChange={e=>setName(e.target.value)} placeholder="ex. Lancement de Sourcea" maxLength={160} required /></label>
        <label><span>Description</span><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Quel résultat souhaites-tu atteindre ?" rows={3}/></label>
        <div className="projects-fields">
          <label><span>Statut</span><select value={status} onChange={e=>setStatut(e.target.value)}><option value="planning">Planification</option><option value="active">En cours</option><option value="on_hold">En pause</option><option value="completed">Terminé</option></select></label>
          <label><span>Priorité</span><select value={priorité} onChange={e=>setPriorité(e.target.value)}><option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option></select></label>
          <label><span>Date limite</span><input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></label>
          <label><span>Associer à une Box</span><select value={box} onChange={e=>setBox(e.target.value)}><option value="">Aucune Box</option>{boxes.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        </div>
        <button className="note-save-button" disabled={saving || !name.trim()}>{saving ? "Enregistrement…" : editingProjetId ? "Enregistrer les modifications" : "Créer le projet"} <span>→</span></button>
      </form></div>
      <div className="box-content-panel" data-workspace-layout-section="task-form"><form className="note-editor" onSubmit={createTâche}>
        <div className="note-editor-heading"><h3>Ajouter une tâche</h3></div>
        <label><span>Tâche</span><input value={taskTitle} onChange={e=>setTâcheTitle(e.target.value)} placeholder="Que faut-il accomplir ?" required/></label>
        <div className="projects-fields">
          <label><span>Projet</span><select value={taskProjet} onChange={e=>{setTâcheProjet(e.target.value);setTâcheResponsable("");setTâcheResponsables([]);}} required><option value="">Choose a project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label><span>Assign to</span><select value={taskResponsable} onChange={e=>setTâcheResponsable(e.target.value)} disabled={!taskProjet}><option value="">Non attribuée</option>{taskResponsables.map(person=><option key={person.id} value={person.id}>{person.username}</option>)}</select></label>
          <label><span>Priorité</span><select value={taskPriorité} onChange={e=>setTâchePriorité(e.target.value)}><option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option></select></label>
          <label><span>Date limite</span><input type="date" value={taskDueDate} onChange={e=>setTâcheDueDate(e.target.value)}/></label>
        </div>
        <button className="note-save-button" disabled={saving || !taskTitle.trim() || !taskProjet}>Add Tâche <span>→</span></button>
      </form></div>
      {error && <p className="boxes-error" role="alert">{error}</p>}
      <section className="notes-list-section project-file-organizer" aria-label="Organize files into projects">
        <div className="boxes-section-title"><div><p className="eyebrow">ORGANISER LES RESSOURCES</p><h2>Organize files into Projets</h2></div><span className="boxes-count">{files.length} FICHIERS</span></div>
        <p className="files-limit-note">Drag a file onto a Projet below to link it. On touch devices, or if you prefer, use the Projet selector beside each file. This changes the file’s Projet link; it does not move or duplicate the file.</p>
        {files.length ? <div className="project-file-drop-list">{files.map(file => (
          <article className={"project-file-drop-item" + (draggedFileId === file.id ? " is-file-dragging" : "")} key={file.id} draggable={linkingFileId !== file.id}
            onDragStart={event => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("application/x-workspace-file", String(file.id)); setDraggedFileId(file.id); }}
            onDragEnd={() => { setDraggedFileId(null); setDropTargetProjetId(null); }}>
            <div className="project-file-drop-copy"><strong>▤ {file.original_name}</strong><small>{file.project ? "Associé à " + (projects.find(item => item.id === file.project)?.name ?? "a Projet") : "Not linked to a Projet"}</small></div>
            <label><span className="sr-only">Projet for {file.original_name}</span><select value={file.project ? String(file.project) : ""} disabled={linkingFileId === file.id} onChange={event => void linkFileToProjet(file.id, event.target.value ? Number(event.target.value) : null)}>
              <option value="">No Projet</option>{projects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></label>
            {linkingFileId === file.id && <small role="status">Enregistrement…</small>}
          </article>
        ))}</div> : <p className="files-limit-note">No files yet. Ajoute des fichiers dans la bibliothèque Fichiers, puis reviens ici pour les organiser.</p>}
      </section>
      <section className="notes-list-section" data-workspace-layout-section="project-overview"><div className="boxes-section-title"><div><p className="eyebrow">TON ESPACE DE TRAVAIL</p><h2>Vue d’ensemble des projets</h2></div></div>
        {loading ? <p className="boxes-empty">Chargement des projets…</p> : projects.length === 0 ? <div className="boxes-empty"><h3>Aucun projet pour le moment.</h3><p>Crée ton premier projet ci-dessus, puis ajoute des tâches pour le faire avancer.</p></div> : <div className="notes-list project-overview-grid">{projects.filter(project => targetProjetId === null || project.id === targetProjetId).map(project=><article
          className={"note-card project-drop-target" + (dropTargetProjetId === project.id ? " is-drop-active" : "")}
          id={"project-" + project.id}
          key={project.id}
          onDragOver={event => { if (draggedFileId !== null || event.dataTransfer.types.includes("application/x-workspace-file")) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; setDropTargetProjetId(project.id); } }}
          onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropTargetProjetId(null); }}
          onDrop={event => handleProjetDrop(event, project.id)}
        >
          <div className="note-card-copy"><div className="library-note-meta"><span>{project.status.replace("_"," ")}</span><small>{project.priorité} priorité{project.due_date ? ` · Échéance : ${project.due_date}` : ""}</small></div><h3>{project.name}</h3><p>{project.description || "No description yet."}</p>{dropTargetProjetId === project.id && <p className="project-drop-hint" role="status">Release to link this file to {project.name}</p>}
          <div className="project-progress"><span>{project.completed_task_count ?? project.tasks.filter(t=>t.status==="done").length} / {project.task_count ?? project.tasks.length} tâches terminées</span><div className="project-progress-track"><span style={{width:`${(project.task_count ?? project.tasks.length) ? ((project.completed_task_count ?? project.tasks.filter(t=>t.status==="done").length)/(project.task_count ?? project.tasks.length))*100 : 0}%`}}/></div></div>
          {project.box && <p className="library-note-meta">Box : {boxes.find(item=>item.id===project.box)?.name ?? "Box associée"}</p>}
          {project.box && <div className="project-linked-files"><div className="library-note-meta"><strong>Pages &amp; Notes from {boxes.find(item=>item.id===project.box)?.name ?? "linked Box"}</strong><span>{pages.filter(page=>page.box===project.box).length} Pages · {notes.filter(note=>note.box===project.box).length} Notes</span></div>
            {pages.filter(page=>page.box===project.box).map(page=><div className="project-task" key={`page-${page.id}`}><span>▤ {page.title}</span><Link className="box-open-button" href={`/pages?item=${page.id}`}>Ouvrir la page</Link></div>)}
            {notes.filter(note=>note.box===project.box).map(note=><div className="project-task" key={`note-${note.id}`}><span>✎ {note.title}</span><Link className="box-open-button" href={`/notes?item=${note.id}`}>Ouvrir la note</Link></div>)}
            {pages.every(page=>page.box!==project.box) && notes.every(note=>note.box!==project.box) && <p className="files-limit-note">Aucune page ni note n’est encore associée à cette Box.</p>}
          </div>}
          <div className="project-linked-files"><div className="library-note-meta"><strong>Projet files</strong><span>{files.filter(file=>file.project===project.id).length} associés</span></div>
            {files.filter(file=>file.project===project.id).length > 0 ? files.filter(file=>file.project===project.id).map(file=><div className="project-task" key={file.id}><span>▤ {file.original_name}</span><small>{file.size < 1024 ? `${file.size} B` : `${(file.size/1024).toFixed(1)} KB`}</small><div className="note-card-actions"><Link className="box-open-button" href={`/files?file=${file.id}`}>Prévisualiser</Link><a className="box-open-button" href={`/api/files/${file.id}/download`}>Télécharger</a></div></div>) : <p className="files-limit-note">No files linked yet. Upload a file from Files and select this Projet.</p>}
          </div>
          {project.tasks.map(task=><div className="project-task" id={`task-${task.id}`} key={task.id}><span>{task.title}</span><small>{task.assignee_username ? `Attribuée à ${task.assignee_username}` : "Non attribuée"}</small><select aria-label={`Statut for ${task.title}`} value={task.status} onChange={e=>void updateTâche(task,e.target.value as Tâche["status"])}><option value="todo">À faire</option><option value="in_progress">En cours</option><option value="done">Terminé</option></select><small>{task.priorité}</small><button className="box-delete-button" type="button" onClick={()=>void deleteTâche(task.id)} aria-label={`Supprimer ${task.title}`}>×</button></div>)}
          </div><div className="note-card-actions"><Link className="box-open-button" href={"/projects/"+project.id}>Ouvrir l’espace du projet →</Link><button className="box-edit-button" type="button" onClick={()=>editProjet(project)}>Modifier</button><button className="box-delete-button" type="button" onClick={()=>void deleteProjet(project.id)}>Supprimer</button></div>
        </article>)}</div>}
      </section>
    </div>
  </main>;
}
