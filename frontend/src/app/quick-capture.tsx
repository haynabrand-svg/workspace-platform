"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type BoxItem = { id: number; name: string };
type ProjectItem = { id: number; name: string };
type CaptureMode = "note" | "task";

function asList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object" && "results" in payload && Array.isArray((payload as { results: unknown }).results)) return (payload as { results: T[] }).results;
  return [];
}

export default function QuickCapture() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<CaptureMode>("note");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [box, setBox] = useState("");
  const [project, setProject] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [boxes, setBoxes] = useState<BoxItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedHref, setSavedHref] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape" && !saving) setOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, saving]);

  async function openCapture() {
    setOpen(true); setError(""); setSavedHref(""); setLoadingOptions(true);
    try {
      const [boxResponse, projectResponse] = await Promise.all([fetch("/api/boxes", { cache: "no-store" }), fetch("/api/projects", { cache: "no-store" })]);
      if (!boxResponse.ok || !projectResponse.ok) throw new Error("Impossible de charger les options de ton espace.");
      const [boxData, projectData] = await Promise.all([boxResponse.json(), projectResponse.json()]);
      setBoxes(asList<BoxItem>(boxData)); setProjects(asList<ProjectItem>(projectData));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible de charger les options de ton espace.");
    } finally { setLoadingOptions(false); }
  }

  function resetFields() { setTitle(""); setContent(""); setBox(""); setProject(""); setPriority("medium"); setDueDate(""); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || (mode === "task" && !project)) return;
    setSaving(true); setError("");
    try {
      const response = await fetch(mode === "note" ? "/api/notes" : "/api/projects/tasks", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(mode === "note"
          ? { title: title.trim(), content, box: box ? Number(box) : null }
          : { title: title.trim(), project: Number(project), priority, due_date: dueDate || null }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "Ton élément n’a pas pu être enregistré. Réessaie.");
      setSavedHref(mode === "note" ? "/notes" : "/projects"); resetFields();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Ton élément n’a pas pu être enregistré. Réessaie.");
    } finally { setSaving(false); }
  }

  return (
    <>
      <button className="quick-capture-trigger" type="button" onClick={() => void openCapture()} aria-haspopup="dialog"><span aria-hidden="true">＋</span><span>Quick Capture</span></button>
      {open ? (
        <div className="quick-capture-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setOpen(false); }}>
          <section className="quick-capture-dialog" role="dialog" aria-modal="true" aria-labelledby="quick-capture-title">
            <div className="quick-capture-heading"><div><p className="eyebrow">SAVE IT BEFORE YOU FORGET</p><h2 id="quick-capture-title">Quick Capture<span>.</span></h2></div><button className="quick-capture-close" type="button" onClick={() => setOpen(false)} aria-label="Close Capture rapide" disabled={saving}>×</button></div>
            <div className="quick-capture-tabs" role="group" aria-label="What would you like to capture?">
              <button type="button" className={mode === "note" ? "active" : ""} onClick={() => { setMode("note"); setError(""); setSavedHref(""); }}>✎ Note</button>
              <button type="button" className={mode === "task" ? "active" : ""} onClick={() => { setMode("task"); setError(""); setSavedHref(""); }}>☑ Task</button>
            </div>
            {savedHref ? (
              <div className="quick-capture-success" role="status"><strong>{mode === "note" ? "Note enregistrée." : "Tâche créée."}</strong><p>Your item is now in your Workspace.</p><Link href={savedHref} onClick={() => setOpen(false)}>Open {mode === "note" ? "Notes" : "Projets"} →</Link><button type="button" className="quick-capture-another" onClick={() => setSavedHref("")}>Capture another</button></div>
            ) : (
              <form className="quick-capture-form" onSubmit={submit}>
                <label><span>{mode === "note" ? "Titre de la note" : "Titre de la tâche"}</span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={mode === "note" ? 160 : 200} placeholder={mode === "note" ? "Une idée à conserver…" : "Que faut-il accomplir ?"} required /></label>
                {mode === "note" ? <>
                  <label><span>Details <small>(optional)</small></span><textarea value={content} onChange={(event) => setContent(event.target.value)} rows={4} placeholder="Ajoute quelques précisions…" /></label>
                  <label><span>Connect to a Box <small>(optional)</small></span><select value={box} onChange={(event) => setBox(event.target.value)} disabled={loadingOptions}><option value="">Keep standalone</option>{boxes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                </> : <>
                  <label><span>Project</span><select value={project} onChange={(event) => setProject(event.target.value)} disabled={loadingOptions || projects.length === 0} required><option value="">{loadingOptions ? "Chargement des projets…" : projects.length ? "Choisir un projet" : "Create a Projet first"}</option>{projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                  <div className="quick-capture-fields"><label><span>Priority</span><select value={priority} onChange={(event) => setPriority(event.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label><span>Due date <small>(optional)</small></span><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label></div>
                </>}
                {error ? <p className="quick-capture-error" role="alert">{error}</p> : null}
                <div className="quick-capture-actions"><button type="button" className="quick-capture-cancel" onClick={() => setOpen(false)} disabled={saving}>Cancel</button><button type="submit" className="note-save-button" disabled={saving || loadingOptions || !title.trim() || (mode === "task" && (!project || projects.length === 0))}>{saving ? "Saving…" : mode === "note" ? "Enregistrer Note →" : "Create Task →"}</button></div>
              </form>
            )}
            {error && savedHref ? <p className="quick-capture-error" role="alert">{error}</p> : null}
          </section>
        </div>
      ) : null}
    </>
  );
}
