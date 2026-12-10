"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import LogoutButton from "../logout-button";
import RichTextEditor from "../boxes/[id]/rich-text-editor";
import WorkspaceLayoutCustomizer from "../workspace-layout-customizer";

type BoxItem = { id: number; name: string };
type NoteItem = { id: number; box: number | null; title: string; content: string; created_at: string; updated_at: string };

export default function NotesPage() {
  const [boxes, setBoxes] = useState<BoxItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [box, setBox] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [boxResponse, noteResponse] = await Promise.all([
        fetch("/api/boxes", { cache: "no-store" }),
        fetch("/api/notes", { cache: "no-store" }),
      ]);
      if (!boxResponse.ok || !noteResponse.ok) throw new Error("Could not load your notes.");
      const [boxData, noteData] = await Promise.all([boxResponse.json(), noteResponse.json()]);
      setBoxes(boxData);
      setNotes(noteData);
      const itemId = new URLSearchParams(window.location.search).get("item");
      const requestedNote = noteData.find((entry: NoteItem) => String(entry.id) === itemId);
      if (requestedNote) {
        setEditing(requestedNote.id); setTitle(requestedNote.title); setContent(requestedNote.content); setBox(requestedNote.box ? String(requestedNote.box) : "");
        window.history.replaceState({}, "", "/notes");
      }
    } catch {
      setError("We couldn't load your Notes. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  function reset() {
    setEditing(null);
    setTitle("");
    setContent("");
    setBox("");
    setError("");
  }

  function editNote(note: NoteItem) {
    setEditing(note.id);
    setTitle(note.title);
    setContent(note.content);
    setBox(note.box ? String(note.box) : "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      const response = await fetch(editing ? `/api/notes/${editing}` : "/api/notes", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content, box: box ? Number(box) : null }),
      });
      if (!response.ok) throw new Error("Save failed");
      reset();
      await load();
    } catch {
      setError("Your Note couldn't be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm("Delete this Note? This action cannot be undone.")) return;
    try {
      const response = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");
      setNotes((current) => current.filter((note) => note.id !== id));
      if (editing === id) reset();
    } catch {
      setError("This Note couldn't be deleted. Please try again.");
    }
  }

  const visibleNotes = useMemo(() => notes.filter((note) => {
    const matchesBox = filter === "all" || (filter === "standalone" ? note.box === null : String(note.box) === filter);
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || note.title.toLowerCase().includes(term) || note.content.replace(/<[^>]*>/g, " ").toLowerCase().includes(term);
    return matchesBox && matchesSearch;
  }), [notes, filter, search]);

  const plainText = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

  return (
    <main className="boxes-page">
      <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
      <div className="boxes-content" id="notes-layout-container">
        <WorkspaceLayoutCustomizer storageKey="workspace-notes-layout" pageLabel="NOTES PAGE" containerId="notes-layout-container" sections={[{ id: "note-editor", label: "Note editor" }, { id: "note-filters", label: "Search and filters" }, { id: "notes-library", label: "Notes library" }]} />
        <p className="eyebrow">YOUR NOTES LIBRARY</p>
        <div className="boxes-heading"><div><h1>Notes<span>.</span></h1><p className="boxes-intro">Capture quick thoughts, reminders and working notes. Keep a Note on its own or connect it to a Box.</p></div><span className="boxes-count">{notes.length} {notes.length === 1 ? "NOTE" : "NOTES"}</span></div>

        <section className="box-content-panel pages-editor-panel" data-workspace-layout-section="note-editor">
          <form className="note-editor" onSubmit={save}>
            <div className="note-editor-heading"><h3>{editing ? "Edit Note" : "Capture a Note"}</h3>{editing !== null && <button className="note-text-button" type="button" onClick={reset}>Cancel</button>}</div>
            <label><span>Note title</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What do you want to remember?" maxLength={160} required /></label>
            <label><span>Connect to a Box (optional)</span><select value={box} onChange={(event) => setBox(event.target.value)}><option value="">Keep standalone</option>{boxes.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select></label>
            <div className="note-editor-field"><span>Your Note</span><RichTextEditor key={editing ?? "new-note"} value={content} onChange={setContent} placeholder="Write a thought, reminder or quick note..." /></div>
            <button className="note-save-button" type="submit" disabled={saving || !title.trim()}>{saving ? "Saving..." : editing ? "Save changes" : "Create Note"} <span>→</span></button>
          </form>
        </section>

        {error && <p className="boxes-error" role="alert">{error}</p>}
        <section className="library-toolbar" aria-label="Filter notes" data-workspace-layout-section="note-filters">
          <label className="library-search"><span>Search Notes</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search titles or content..." /></label>
          <label className="library-filter"><span>Box</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All Notes</option><option value="standalone">Standalone Notes</option>{boxes.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select></label>
        </section>

        <section className="notes-list-section pages-list-section" data-workspace-layout-section="notes-library">
          <div className="boxes-section-title"><div><p className="eyebrow">YOUR COLLECTION</p><h2>{visibleNotes.length} {visibleNotes.length === 1 ? "Note" : "Notes"}</h2></div></div>
          {loading ? <p className="boxes-empty">Loading your Notes...</p> : visibleNotes.length === 0 ? <div className="boxes-empty"><span className="empty-box-symbol">✎</span><h3>{notes.length === 0 ? "Your first Note starts here." : "No Notes match this view."}</h3><p>{notes.length === 0 ? "Create a quick note above. It can stay standalone or be connected to a Box." : "Try another search or filter."}</p></div> : <div className="notes-list">{visibleNotes.map((note) => {
            const boxName = boxes.find((item) => item.id === note.box)?.name;
            return <article className="note-card" key={note.id}>
              <div className="note-card-copy"><div className="library-note-meta"><span>{note.box ? boxName ?? "Box" : "Standalone"}</span><small>Updated {new Date(note.updated_at).toLocaleDateString()}</small></div><h3>{note.title}</h3><p>{plainText(note.content) || "No content yet."}</p></div>
              <div className="note-card-actions">{note.box && <Link className="box-open-button" href={`/boxes/${note.box}`}>Open Box</Link>}<button className="box-edit-button" type="button" onClick={() => editNote(note)}>Edit</button><button className="box-delete-button" type="button" onClick={() => void remove(note.id)}>Delete</button></div>
            </article>;
          })}</div>}
        </section>
      </div>
    </main>
  );
}
