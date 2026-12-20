"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import LogoutButton from "../logout-button";
import RichTextEditor from "../boxes/[id]/rich-text-editor";
import WorkspaceLayoutCustomizer from "../workspace-layout-customizer";
import VoiceNoteRecorder from "./voice-note-recorder";

type BoxItem = { id: number; name: string };
type NoteItem = { id: number; box: number | null; audio_file: number | null; title: string; content: string; created_at: string; updated_at: string };

export default function NotesPage() {
  const [boxes, setBoxes] = useState<BoxItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [box, setBox] = useState("");
  const [audioFile, setAudioFile] = useState<number | null>(null);
  const [recording, setRecording] = useState<Blob | null>(null);
  const [transcription, setTranscription] = useState("");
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
        setEditing(requestedNote.id); setTitle(requestedNote.title); setContent(requestedNote.content); setBox(requestedNote.box ? String(requestedNote.box) : ""); setAudioFile(requestedNote.audio_file ?? null);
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
    setAudioFile(null);
    setRecording(null);
    setTranscription("");
    setError("");
  }

  function editNote(note: NoteItem) {
    setEditing(note.id);
    setTitle(note.title);
    setContent(note.content);
    setBox(note.box ? String(note.box) : "");
    setAudioFile(note.audio_file ?? null);
    setRecording(null);
    setTranscription("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      let uploadedAudioId = audioFile;
      if (recording) {
        const extension = recording.type.includes("mp4") ? "m4a" : recording.type.includes("ogg") ? "ogg" : "webm";
        const upload = new FormData();
        upload.append("upload", new File([recording], `voice-note-${Date.now()}.${extension}`, { type: recording.type.split(";")[0] || "audio/webm" }));
        const uploadResponse = await fetch("/api/files", { method: "POST", body: upload });
        const uploaded = await uploadResponse.json().catch(() => ({}));
        if (!uploadResponse.ok || !uploaded.id) throw new Error(uploaded.upload?.[0] || "The voice recording could not be uploaded.");
        uploadedAudioId = Number(uploaded.id);
      }
      const transcriptHtml = transcription.trim()
        ? `<p>${transcription.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</p>`
        : "";
      const response = await fetch(editing ? `/api/notes/${editing}` : "/api/notes", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content: [content, transcriptHtml].filter(Boolean).join(""), box: box ? Number(box) : null, audio_file: uploadedAudioId }),
      });
      if (!response.ok) {
        if (recording && uploadedAudioId) await fetch(`/api/files/${uploadedAudioId}`, { method: "DELETE" }).catch(() => undefined);
        throw new Error("Save failed");
      }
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
      <header className="boxes-topbar"><Link className="brand" href="/">CampusFlow<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Dashboard</Link><LogoutButton /></div></header>
      <div className="boxes-content" id="notes-layout-container">
        <div style={editing !== null ? {display:"none"} : undefined}><WorkspaceLayoutCustomizer storageKey="workspace-notes-layout" pageLabel="NOTES PAGE" containerId="notes-layout-container" sections={[{ id: "note-editor", label: "Note editor" }, { id: "note-filters", label: "Search and filters" }, { id: "notes-library", label: "Notes library" }]} /></div>
        <p className="eyebrow" style={editing !== null ? {display:"none"} : undefined}>YOUR NOTES LIBRARY</p>
        <div className="boxes-heading" style={editing !== null ? {display:"none"} : undefined}><div><h1>Notes<span>.</span></h1><p className="boxes-intro">Capture quick thoughts, reminders and working notes. Keep a Note on its own or connect it to a Box.</p></div><span className="boxes-count">{notes.length} {notes.length === 1 ? "NOTE" : "NOTES"}</span></div>

        <section className="box-content-panel pages-editor-panel" data-workspace-layout-section="note-editor">
          <form className="note-editor" onSubmit={save}>
            <div className="note-editor-heading"><h3>{editing ? "Edit Note" : "Capture a Note"}</h3>{editing !== null && <button className="note-text-button" type="button" onClick={reset}>Cancel</button>}</div>
            <label><span>Note title</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What do you want to remember?" maxLength={160} required /></label>
            <label><span>Connect to a Box (optional)</span><select value={box} onChange={(event) => setBox(event.target.value)}><option value="">Keep standalone</option>{boxes.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select></label>
            <div className="note-editor-field"><span>Your Note</span><RichTextEditor key={editing ?? "new-note"} value={content} onChange={setContent} placeholder="Write a thought, reminder or quick note..." /></div>
            <VoiceNoteRecorder onTranscriptChange={setTranscription} onRecordingReady={(blob) => { setRecording(blob); if (blob) setAudioFile(null); }} />
            {audioFile && !recording && <div className="existing-voice-note"><span>Saved voice recording</span><audio controls preload="none" src={`/api/files/${audioFile}/preview`} /><button type="button" className="voice-note-clear" onClick={() => setAudioFile(null)}>Remove recording</button></div>}
            <button className="note-save-button" type="submit" disabled={saving || !title.trim()}>{saving ? "Saving..." : editing ? "Save changes" : "Create Note"} <span>→</span></button>
          </form>
        </section>

        {error && <p className="boxes-error" role="alert">{error}</p>}
        <section className="library-toolbar" aria-label="Filter notes" data-workspace-layout-section="note-filters" style={editing !== null ? {display:"none"} : undefined}>
          <label className="library-search"><span>Search Notes</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search titles or content..." /></label>
          <label className="library-filter"><span>Box</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All Notes</option><option value="standalone">Standalone Notes</option>{boxes.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select></label>
        </section>

        <section className="notes-list-section pages-list-section" data-workspace-layout-section="notes-library" style={editing !== null ? {display:"none"} : undefined}>
          <div className="boxes-section-title"><div><p className="eyebrow">YOUR COLLECTION</p><h2>{visibleNotes.length} {visibleNotes.length === 1 ? "Note" : "Notes"}</h2></div></div>
          {loading ? <p className="boxes-empty">Loading your Notes...</p> : visibleNotes.length === 0 ? <div className="boxes-empty"><span className="empty-box-symbol">✎</span><h3>{notes.length === 0 ? "Your first Note starts here." : "No Notes match this view."}</h3><p>{notes.length === 0 ? "Create a quick note above. It can stay standalone or be connected to a Box." : "Try another search or filter."}</p></div> : <div className="notes-list">{visibleNotes.map((note) => {
            const boxName = boxes.find((item) => item.id === note.box)?.name;
            return <article className="note-card" key={note.id}>
              <div className="note-card-copy"><div className="library-note-meta"><span>{note.box ? boxName ?? "Box" : "Standalone"}{note.audio_file ? " · Voice note" : ""}</span><small>Updated {new Date(note.updated_at).toLocaleDateString()}</small></div><h3>{note.title}</h3><p>{plainText(note.content) || "No content yet."}</p>{note.audio_file && <audio className="note-card-audio" controls preload="none" src={`/api/files/${note.audio_file}/preview`} />}</div>
              <div className="note-card-actions">{note.box && <Link className="box-open-button" href={`/boxes/${note.box}`}>Open Box</Link>}<button className="box-edit-button" type="button" onClick={() => editNote(note)}>Edit</button><button className="box-delete-button" type="button" onClick={() => void remove(note.id)}>Delete</button></div>
            </article>;
          })}</div>}
        </section>
      </div>
    </main>
  );
}
