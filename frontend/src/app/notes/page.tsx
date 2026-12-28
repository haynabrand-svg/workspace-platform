"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import WorkspaceShell from "../workspace-shell";
import RichTextEditor from "../boxes/[id]/rich-text-editor";
import WorkspaceLayoutCustomizer from "../workspace-layout-customizer";
import VoiceNoteRecorder from "./voice-note-recorder";
import { useCampusLanguage } from "../use-campus-language";

type BoxItem = { id: number; name: string; workspace: number | null };
type NoteItem = { id: number; box: number | null; audio_file: number | null; audio_visibility: "private" | "shared"; can_manage_audio: boolean; can_manage_location: boolean; can_delete: boolean; title: string; content: string; created_at: string; updated_at: string };

export default function NotesPage() {
  const { t } = useCampusLanguage();
  const [boxes, setBoxes] = useState<BoxItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [box, setBox] = useState("");
  const [audioFile, setAudioFile] = useState<number | null>(null);
  const [audioVisibility, setAudioVisibility] = useState<"private" | "shared">("private");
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
      if (!boxResponse.ok || !noteResponse.ok) throw new Error("Impossible de charger tes notes.");
      const [boxData, noteData] = await Promise.all([boxResponse.json(), noteResponse.json()]);
      setBoxes(boxData);
      setNotes(noteData);
      const itemId = new URLSearchParams(window.location.search).get("item");
      const requestedNote = noteData.find((entry: NoteItem) => String(entry.id) === itemId);
      if (requestedNote) {
        setEditing(requestedNote.id); setTitle(requestedNote.title); setContent(requestedNote.content); setBox(requestedNote.box ? String(requestedNote.box) : ""); setAudioFile(requestedNote.can_manage_audio ? requestedNote.audio_file ?? null : null); setAudioVisibility(requestedNote.audio_visibility ?? "private");
        window.history.replaceState({}, "", "/notes");
      }
    } catch {
      setError("Impossible de charger tes notes. Actualise la page et réessaie.");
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
    setAudioVisibility("private");
    setRecording(null);
    setTranscription("");
    setError("");
  }

  function editNote(note: NoteItem) {
    setEditing(note.id);
    setTitle(note.title);
    setContent(note.content);
    setBox(note.box ? String(note.box) : "");
    setAudioFile(note.can_manage_audio ? note.audio_file ?? null : null);
    setAudioVisibility(note.audio_visibility ?? "private");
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
        if (!uploadResponse.ok || !uploaded.id) throw new Error(uploaded.upload?.[0] || "L’enregistrement vocal n’a pas pu être téléversé.");
        uploadedAudioId = Number(uploaded.id);
      }
      const transcriptHtml = transcription.trim()
        ? `<p>${transcription.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</p>`
        : "";
      const response = await fetch(editing ? `/api/notes/${editing}` : "/api/notes", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content: [content, transcriptHtml].filter(Boolean).join(""), box: box ? Number(box) : null, audio_file: uploadedAudioId, audio_visibility: audioVisibility }),
      });
      if (!response.ok) {
        if (recording && uploadedAudioId) await fetch(`/api/files/${uploadedAudioId}`, { method: "DELETE" }).catch(() => undefined);
        throw new Error("La sauvegarde de la note a échoué.");
      }
      reset();
      await load();
    } catch {
      setError("Ta note n’a pas pu être enregistrée. Réessaie.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm("Supprimer cette note ? Cette action est irréversible.")) return;
    try {
      const response = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("La suppression de la note a échoué.");
      setNotes((current) => current.filter((note) => note.id !== id));
      if (editing === id) reset();
    } catch {
      setError("Cette note n’a pas pu être supprimée. Réessaie.");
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
    <WorkspaceShell activeSection="notes" pageTitle="Notes">
      <main className="boxes-page">
      <div className="boxes-content" id="notes-layout-container">
        <div style={editing !== null ? {display:"none"} : undefined}><WorkspaceLayoutCustomizer storageKey="workspace-notes-layout" pageLabel="PAGE NOTES" containerId="notes-layout-container" sections={[{ id: "note-editor", label: "Éditeur de note" }, { id: "note-filters", label: "Recherche et filtres" }, { id: "notes-library", label: "Bibliothèque de notes" }]} /></div>
        <p className="eyebrow" style={editing !== null ? {display:"none"} : undefined}>TA BIBLIOTHÈQUE DE NOTES</p>
        <div className="boxes-heading" style={editing !== null ? {display:"none"} : undefined}><div><h1>{t("Notes", "Notes", "Notas")}<span>.</span></h1><p className="boxes-intro">{t("Note rapidement tes idées, tes rappels et tes réflexions. Garde une note indépendante ou associe-la à une Box.", "Quickly capture ideas, reminders, and thoughts. Keep a note on its own or link it to a Box.", "Anota rápidamente tus ideas, recordatorios y reflexiones. Mantén una nota independiente o vincúlala a una Box.")}</p></div><span className="boxes-count">{notes.length} {notes.length === 1 ? "NOTE" : "NOTES"}</span></div>

        <section className="box-content-panel pages-editor-panel" data-workspace-layout-section="note-editor">
          <form className="note-editor" onSubmit={save}>
            <div className="note-editor-heading"><h3>{editing ? t("Modifier la note", "Edit note", "Editar nota") : t("Écrire une note", "Write a note", "Escribir una nota")}</h3>{editing !== null && <button className="note-text-button" type="button" onClick={reset}>Annuler</button>}</div>
            <label><span>Titre de la note</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Que veux-tu retenir ?" maxLength={160} required /></label>
            <label><span>Associer à une Box (facultatif)</span><select value={box} disabled={editing !== null && !notes.find((note) => note.id === editing)?.can_manage_location} onChange={(event) => { const nextBox = event.target.value; setBox(nextBox); if (!boxes.find(item => String(item.id) === nextBox)?.workspace) setAudioVisibility("private"); }}><option value="">Garder séparée</option>{boxes.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select></label>
            <div className="note-editor-field"><span>Ta note</span><RichTextEditor key={editing ?? "new-note"} value={content} onChange={setContent} placeholder="Écris une idée, un rappel ou une note rapide…" /></div>
            {(!editing || notes.find(note => note.id === editing)?.can_manage_audio) && <VoiceNoteRecorder onTranscriptChange={setTranscription} onRecordingReady={(blob) => { setRecording(blob); if (blob) { setAudioFile(null); setAudioVisibility("private"); } }} />}
            {audioFile && !recording && <div className="existing-voice-note"><span>Enregistrement vocal sauvegardé</span><audio controls preload="none" src={`/api/files/${audioFile}/preview`} /><button type="button" className="voice-note-clear" onClick={() => { setAudioFile(null); setAudioVisibility("private"); }}>Supprimer l’enregistrement</button></div>}
            {box && boxes.find(item => String(item.id) === box)?.workspace && Boolean(audioFile || recording) && (!editing || notes.find(note => note.id === editing)?.can_manage_audio) && <label><span>Qui peut écouter cet enregistrement ?</span><select value={audioVisibility} onChange={event => setAudioVisibility(event.target.value as "private" | "shared")}><option value="private">Moi uniquement</option><option value="shared">Tous les membres de cet espace partagé</option></select><small>Le partage concerne uniquement l’audio, pas les autres données de ton compte.</small></label>}
            <button className="note-save-button" type="submit" disabled={saving || !title.trim()}>{saving ? "Enregistrement…" : editing ? "Enregistrer les modifications" : "Créer la note"} <span>→</span></button>
          </form>
        </section>

        {error && <p className="boxes-error" role="alert">{error}</p>}
        <section className="library-toolbar" aria-label="Filtrer les notes" data-workspace-layout-section="note-filters" style={editing !== null ? {display:"none"} : undefined}>
          <label className="library-search"><span>Rechercher des notes</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher dans les titres ou le contenu…" /></label>
          <label className="library-filter"><span>Box</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Toutes les notes</option><option value="standalone">Notes indépendantes</option>{boxes.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select></label>
        </section>

        <section className="notes-list-section pages-list-section" data-workspace-layout-section="notes-library" style={editing !== null ? {display:"none"} : undefined}>
          <div className="boxes-section-title"><div><p className="eyebrow">TA COLLECTION</p><h2>{visibleNotes.length} {visibleNotes.length === 1 ? "Note" : "Notes"}</h2></div></div>
          {loading ? <p className="boxes-empty">Chargement de tes notes…</p> : visibleNotes.length === 0 ? <div className="boxes-empty"><span className="empty-box-symbol">✎</span><h3>{notes.length === 0 ? "Ta première note commence ici." : "Aucune note ne correspond à cette vue."}</h3><p>{notes.length === 0 ? "Écris une note ci-dessus. Elle peut rester indépendante ou être associée à une Box." : "Essaie une autre recherche ou un autre filtre."}</p></div> : <div className="notes-list">{visibleNotes.map((note) => {
            const boxName = boxes.find((item) => item.id === note.box)?.name;
            return <article className="note-card" key={note.id}>
              <div className="note-card-copy"><div className="library-note-meta"><span>{note.box ? boxName ?? "Box" : "Indépendante"}{note.audio_file ? " · Note vocale" : ""}</span><small>Modifiée le {new Date(note.updated_at).toLocaleDateString()}</small></div><h3>{note.title}</h3><p>{plainText(note.content) || "Pas encore de contenu."}</p>{note.audio_file && <audio className="note-card-audio" controls preload="none" src={`/api/files/${note.audio_file}/preview`} />}</div>
              <div className="note-card-actions">{note.box && <Link className="box-open-button" href={`/boxes/${note.box}`}>Ouvrir la Box</Link>}<button className="box-edit-button" type="button" onClick={() => editNote(note)}>Modifier</button>{note.can_delete && <button className="box-delete-button" type="button" onClick={() => void remove(note.id)}>Supprimer</button>}</div>
            </article>;
          })}</div>}
        </section>
      </div>
      </main>
    </WorkspaceShell>
  );
}
