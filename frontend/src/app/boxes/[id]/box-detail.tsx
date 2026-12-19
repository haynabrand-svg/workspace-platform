"use client";

import Link from "next/link";
import LogoutButton from "../../logout-button";
import RichTextEditor from "./rich-text-editor";
import { FormEvent, useCallback, useEffect, useState } from "react";

type BoxItem = {
  id: number;
  name: string;
  description: string;
  color: string;
  created_at: string;
  updated_at: string;
};

type NoteItem = { id: number; box: number; title: string; content: string; created_at: string; updated_at: string };
type PageItem = { id: number; box: number | null; title: string; content: string; updated_at: string };
type ProjectItem = { id: number; box: number | null; name: string; status: string; priority: string; due_date: string | null };
type FileItem = { id: number; box: number | null; original_name: string; content_type: string; size: number; created_at: string };

export default function BoxDetail({ id }: { id: string }) {
  const [box, setBox] = useState<BoxItem | null>(null);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(true);
  const [relatedError, setRelatedError] = useState("");
  const [pagesLoading, setPagesLoading] = useState(true);
  const [pagesError, setPagesError] = useState("");
  const [loading, setLoading] = useState(true);
  const [notesLoading, setNotesLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [noteError, setNoteError] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);

  const loadNotes = useCallback(async () => {
    try {
      const response = await fetch(`/api/notes?box=${id}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load notes.");
      setNotes(await response.json());
    } catch {
      setNoteError("We couldn't load the notes in this Box. Please try again.");
    } finally {
      setNotesLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    async function fetchPages() {
      try {
        const response = await fetch(`/api/pages?box=${id}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load Pages.");
        const data: PageItem[] = await response.json();
        if (active) setPages(data);
      } catch {
        if (active) setPagesError("We couldn't load the Pages in this Box. Please try again.");
      } finally {
        if (active) setPagesLoading(false);
      }
    }
    void fetchPages();
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    let active = true;
    async function fetchRelatedResources() {
      try {
        const [projectResponse, fileResponse] = await Promise.all([
          fetch("/api/projects", { cache: "no-store" }),
          fetch(`/api/files?box=${encodeURIComponent(id)}`, { cache: "no-store" }),
        ]);
        if (!projectResponse.ok || !fileResponse.ok) throw new Error();
        const [projectData, fileData] = await Promise.all([projectResponse.json(), fileResponse.json()]);
        if (active) {
          const projectList: ProjectItem[] = projectData.results ?? projectData;
          setProjects(projectList.filter((project) => project.box === Number(id)));
          setFiles(fileData.results ?? fileData);
        }
      } catch {
        if (active) setRelatedError("We couldn't load the Projects and Files linked to this Box.");
      } finally {
        if (active) setRelatedLoading(false);
      }
    }
    void fetchRelatedResources();
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    let active = true;
    async function loadBox() {
      try {
        const response = await fetch(`/api/boxes/${id}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Box not found");
        const data: BoxItem = await response.json();
        if (active) setBox(data);
      } catch {
        if (active) setError("We couldn't find this Box. It may have been deleted or is temporarily unavailable.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadBox();
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    let active = true;
    async function fetchNotes() {
      try {
        const response = await fetch(`/api/notes?box=${id}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load notes.");
        const data: NoteItem[] = await response.json();
        if (active) setNotes(data);
      } catch {
        if (active) setNoteError("We couldn't load the notes in this Box. Please try again.");
      } finally {
        if (active) setNotesLoading(false);
      }
    }
    void fetchNotes();
    return () => { active = false; };
  }, [id]);

  function resetNoteForm() {
    setTitle("");
    setContent("");
    setEditingNoteId(null);
    setNoteError("");
  }

  function editNote(note: NoteItem) {
    setEditingNoteId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setNoteError("");
    document.getElementById("note-editor")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setNoteError("");
    try {
      const editing = editingNoteId !== null;
      const response = await fetch(editing ? `/api/notes/${editingNoteId}` : "/api/notes", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          box: Number(id),
          title: title.trim(),
          content,
        }),
      });
      if (!response.ok) throw new Error("Could not save note.");
      resetNoteForm();
      await loadNotes();
    } catch {
      setNoteError("Your note couldn't be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(noteId: number) {
    if (!window.confirm("Delete this note? This action cannot be undone.")) return;
    try {
      const response = await fetch(`/api/notes/${noteId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete note.");
      setNotes((current) => current.filter((note) => note.id !== noteId));
      if (editingNoteId === noteId) resetNoteForm();
    } catch {
      setNoteError("This note couldn't be deleted. Please try again.");
    }
  }

  return (
    <main className="boxes-page">
      <header className="boxes-topbar">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <div className="topbar-actions"><Link className="back-link" href="/boxes">← All Boxes</Link><LogoutButton /></div>
      </header>
      <div className="boxes-content box-detail-content">
        {loading ? (
          <p className="boxes-empty">Loading your Box...</p>
        ) : error ? (
          <div className="boxes-empty">
            <h2>Box unavailable</h2>
            <p>{error}</p>
            <Link className="box-detail-back" href="/boxes">Return to your Boxes</Link>
          </div>
        ) : box ? (
          <>
            <p className="eyebrow">YOUR PERSONAL SPACE / BOX</p>
            <div className="box-detail-heading">
              <div>
                <h1>{box.name}<span>.</span></h1>
                <p className="boxes-intro">{box.description || "A space ready for your content."}</p>
              </div>
              <Link className="box-detail-back" href="/boxes">All Boxes</Link>
            </div>
            <section className="box-content-panel">
              <div className="boxes-section-title">
                <div><p className="eyebrow">DOCUMENTS IN THIS BOX</p><h2>{pages.length} {pages.length === 1 ? "Page" : "Pages"}</h2></div>
                <Link className="box-detail-back" href="/pages">Manage Pages →</Link>
              </div>
              {pagesError ? <p className="boxes-error" role="alert">{pagesError}</p> : pagesLoading ? <p className="boxes-empty">Loading Pages...</p> : pages.length === 0 ? <div className="box-content-empty"><span className="empty-box-symbol">▤</span><h3>No Pages in this Box yet.</h3><p>Create a Page in the Pages library and select this Box to keep your long-form documents together.</p><Link className="box-detail-back" href="/pages">Create a Page →</Link></div> : <div className="notes-list">{pages.map((page) => <article className="note-card" key={page.id}><div className="note-card-copy"><h3>{page.title}</h3><p>{page.content ? page.content.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim() : "No content yet."}</p><small>Updated {new Date(page.updated_at).toLocaleDateString()}</small></div><Link className="box-edit-button" href={`/pages?item=${page.id}`}>Open Page →</Link></article>)}</div>}
              <section className="notes-list-section">
                <div className="boxes-section-title">
                  <div><p className="eyebrow">CONNECTED WORK</p><h2>Projects &amp; Files</h2></div>
                </div>
                {relatedError && <p className="boxes-error" role="alert">{relatedError}</p>}
                {relatedLoading ? <p className="boxes-empty">Loading connected resources...</p> : (
                  <>
                    <div className="boxes-section-title"><div><p className="eyebrow">PROJECTS</p><h3>{projects.length} linked {projects.length === 1 ? "Project" : "Projects"}</h3></div><Link className="box-detail-back" href="/projects">Manage Projects →</Link></div>
                    {projects.length ? <div className="notes-list">{projects.map((project) => <article className="note-card" key={project.id}><div className="note-card-copy"><div className="library-note-meta"><span>{project.status.replace("_", " ")}</span><small>{project.priority} priority{project.due_date ? ` · Due ${project.due_date}` : ""}</small></div><h3>{project.name}</h3></div><Link className="box-edit-button" href={`/projects?project=${project.id}`}>Open Project →</Link></article>)}</div> : <p className="files-limit-note">No Projects are connected to this Box yet. You can link one when creating or editing a Project.</p>}
                    <div className="boxes-section-title"><div><p className="eyebrow">FILES</p><h3>{files.length} linked {files.length === 1 ? "file" : "files"}</h3></div><Link className="box-detail-back" href="/files">Open Files →</Link></div>
                    {files.length ? <div className="notes-list">{files.map((file) => <article className="note-card" key={file.id}><div className="note-card-copy"><div className="library-note-meta"><span>{file.content_type}</span><small>{file.size < 1024 ? `${file.size} B` : `${(file.size / 1024).toFixed(1)} KB`}</small></div><h3>{file.original_name}</h3></div><div className="note-card-actions"><Link className="box-open-button" href={`/files?file=${file.id}`}>Preview</Link><a className="box-open-button" href={`/api/files/${file.id}/download`}>Download</a></div></article>)}</div> : <p className="files-limit-note">No Files are connected to this Box yet. Upload a file from Files and select this Box.</p>}
                  </>
                )}
              </section>
              <div className="boxes-section-title">
                <div>
                  <p className="eyebrow">INSIDE THIS BOX</p>
                  <h2>Pages &amp; Notes</h2>
                </div>
                <span className={`create-box-icon box-color-${box.color || "sage"}`}>▤</span>
              </div>

              <form id="note-editor" className="note-editor" onSubmit={saveNote}>
                <div className="note-editor-heading">
                  <h3>{editingNoteId === null ? "Create a note" : "Edit note"}</h3>
                  {editingNoteId !== null && <button className="note-text-button" type="button" onClick={resetNoteForm}>Cancel</button>}
                </div>
                <label>
                  <span>Title</span>
                  <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give your note a title" maxLength={160} required />
                </label>
                <div className="note-editor-field">
                  <span>Content</span>
                  <RichTextEditor key={editingNoteId ?? "new-note"} value={content} onChange={setContent} placeholder="Start writing your thoughts..." />
                </div>
                <button className="note-save-button" type="submit" disabled={saving || !title.trim()}>{saving ? "Saving..." : editingNoteId === null ? "Add note" : "Save changes"} <span>→</span></button>
              </form>

              {noteError && <p className="boxes-error" role="alert">{noteError}</p>}
              <div className="notes-list-section">
                <div className="boxes-section-title">
                  <div>
                    <p className="eyebrow">YOUR CONTENT</p>
                    <h2>{notes.length} {notes.length === 1 ? "note" : "notes"}</h2>
                  </div>
                </div>
                {notesLoading ? (
                  <p className="boxes-empty">Loading notes...</p>
                ) : notes.length === 0 ? (
                  <div className="box-content-empty">
                    <span className="empty-box-symbol">＋</span>
                    <h3>Your first note starts here.</h3>
                    <p>Create a note above to collect ideas, course notes, plans or anything you want to keep in this Box.</p>
                  </div>
                ) : (
                  <div className="notes-list">
                    {notes.map((note) => (
                      <article className="note-card" key={note.id}>
                        <div className="note-card-copy">
                          <h3>{note.title}</h3>
                          <p>{note.content ? note.content.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim() : "No content yet."}</p>
                          <small>Updated {new Date(note.updated_at).toLocaleDateString()}</small>
                        </div>
                        <div className="note-card-actions">
                          <Link className="box-open-button" href={`/notes?item=${note.id}`}>Open in Notes →</Link><button className="box-edit-button" type="button" onClick={() => editNote(note)}>Edit here</button>
                          <button className="box-delete-button" type="button" onClick={() => void deleteNote(note.id)}>Delete</button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
            <p className="box-detail-meta">Created {new Date(box.created_at).toLocaleDateString()} · Updated {new Date(box.updated_at).toLocaleDateString()}</p>
          </>
        ) : null}
      </div>
    </main>
  );
}
