"use client";

import Link from "next/link";
import WorkspaceShell from "../../workspace-shell";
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
type FileItem = { id: number; box: number | null; original_name: string; content_type: string; size: number; created_at: string };

export default function BoxDetail({ id }: { id: string }) {
  const [box, setBox] = useState<BoxItem | null>(null);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(true);
  const [relatedError, setRelatedError] = useState("");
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
      if (!response.ok) throw new Error("Impossible de charger les notes.");
      setNotes(await response.json());
    } catch {
      setNoteError("Impossible de charger les notes de cette Box. Réessaie.");
    } finally {
      setNotesLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    async function fetchRelatedFiles() {
      try {
        const response = await fetch(`/api/files?box=${encodeURIComponent(id)}`, { cache: "no-store" });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (active) setFiles(data.results ?? data);
      } catch {
        if (active) setRelatedError("Impossible de charger les fichiers associés à cette Box.");
      } finally {
        if (active) setRelatedLoading(false);
      }
    }
    void fetchRelatedFiles();
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    let active = true;
    async function loadBox() {
      try {
        const response = await fetch(`/api/boxes/${id}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Box introuvable");
        const data: BoxItem = await response.json();
        if (active) setBox(data);
      } catch {
        if (active) setError("Impossible de trouver cette Box. Elle a peut-être été supprimée ou est temporairement indisponible.");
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
        if (active) setNoteError("Impossible de charger les notes de cette Box. Réessaie.");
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
      if (!response.ok) throw new Error("Impossible d’enregistrer la note.");
      resetNoteForm();
      await loadNotes();
    } catch {
      setNoteError("Ta note n’a pas pu être enregistrée. Réessaie.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote(noteId: number) {
    if (!window.confirm("Supprimer cette note ? Cette action est irréversible.")) return;
    try {
      const response = await fetch(`/api/notes/${noteId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Impossible de supprimer la note.");
      setNotes((current) => current.filter((note) => note.id !== noteId));
      if (editingNoteId === noteId) resetNoteForm();
    } catch {
      setNoteError("Cette note n’a pas pu être supprimée. Réessaie.");
    }
  }

  return (
    <WorkspaceShell activeSection="boxes" pageTitle={box?.name ?? "Détail d’une Box"} backHref="/boxes">
      <main className="boxes-page">
      <div className="boxes-content box-detail-content">
        {loading ? (
          <p className="boxes-empty">Chargement de ta Box…</p>
        ) : error ? (
          <div className="boxes-empty">
            <h2>Box indisponible</h2>
            <p>{error}</p>
            <Link className="box-detail-back" href="/boxes">Retour aux Boxes</Link>
          </div>
        ) : box ? (
          <>
            <p className="eyebrow">TON ESPACE PERSONNEL / BOX</p>
            <div className="box-detail-heading">
              <div>
                <h1>{box.name}<span>.</span></h1>
                <p className="boxes-intro">{box.description || "Un espace prêt à accueillir tes contenus."}</p>
              </div>
              <Link className="box-detail-back" href="/boxes">Toutes les Boxes</Link>
            </div>
            <section className="box-content-panel">
              <div className="boxes-section-title">
                <div><p className="eyebrow">FICHIERS DE CETTE BOX</p><h2>{files.length} {files.length === 1 ? "fichier" : "fichiers"}</h2></div>
                <Link className="box-detail-back" href="/files">Ouvrir les fichiers →</Link>
              </div>
              {relatedError && <p className="boxes-error" role="alert">{relatedError}</p>}
              {relatedLoading ? <p className="boxes-empty">Chargement des fichiers…</p> : files.length ? (
                <div className="notes-list">{files.map((file) => <article className="note-card" key={file.id}>
                  <div className="note-card-copy"><div className="library-note-meta"><span>{file.content_type}</span><small>{file.size < 1024 ? `${file.size} B` : `${(file.size / 1024).toFixed(1)} KB`}</small></div><h3>{file.original_name}</h3></div>
                  <div className="note-card-actions"><Link className="box-open-button" href={`/files?file=${file.id}`}>Aperçu</Link><a className="box-open-button" href={`/api/files/${file.id}/download`}>Télécharger</a></div>
                </article>)}</div>
              ) : <div className="box-content-empty"><span className="empty-box-symbol">↥</span><h3>Aucun fichier dans cette Box.</h3><p>Ajoute un document depuis ta bibliothèque de fichiers et associe-le à cette Box.</p><Link className="box-detail-back" href="/files">Ajouter un fichier →</Link></div>}
            </section>
            <section className="box-content-panel">
              <div className="boxes-section-title">
                <div>
                  <p className="eyebrow">DANS CETTE BOX</p>
                  <h2>Notes</h2>
                </div>
                <span className={`create-box-icon box-color-${box.color || "sage"}`}>▤</span>
              </div>

              <form id="note-editor" className="note-editor" onSubmit={saveNote}>
                <div className="note-editor-heading">
                  <h3>{editingNoteId === null ? "Créer une note" : "Modifier la note"}</h3>
                  {editingNoteId !== null && <button className="note-text-button" type="button" onClick={resetNoteForm}>Annuler</button>}
                </div>
                <label>
                  <span>Titre</span>
                  <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Donne un titre à ta note" maxLength={160} required />
                </label>
                <div className="note-editor-field">
                  <span>Contenu</span>
                  <RichTextEditor key={editingNoteId ?? "new-note"} value={content} onChange={setContent} placeholder="Commence à écrire…" />
                </div>
                <button className="note-save-button" type="submit" disabled={saving || !title.trim()}>{saving ? "Enregistrement…" : editingNoteId === null ? "Ajouter la note" : "Enregistrer les modifications"} <span>→</span></button>
              </form>

              {noteError && <p className="boxes-error" role="alert">{noteError}</p>}
              <div className="notes-list-section">
                <div className="boxes-section-title">
                  <div>
                    <p className="eyebrow">TES NOTES</p>
                    <h2>{notes.length} {notes.length === 1 ? "note" : "notes"}</h2>
                  </div>
                </div>
                {notesLoading ? (
                  <p className="boxes-empty">Chargement des notes…</p>
                ) : notes.length === 0 ? (
                  <div className="box-content-empty">
                    <span className="empty-box-symbol">＋</span>
                    <h3>Ta première note commence ici.</h3>
                    <p>Écris une note ci-dessus pour conserver tes idées, tes cours ou tes projets dans cette Box.</p>
                  </div>
                ) : (
                  <div className="notes-list">
                    {notes.map((note) => (
                      <article className="note-card" key={note.id}>
                        <div className="note-card-copy">
                          <h3>{note.title}</h3>
                          <p>{note.content ? note.content.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim() : "Pas encore de contenu."}</p>
                          <small>Modifiée le {new Date(note.updated_at).toLocaleDateString()}</small>
                        </div>
                        <div className="note-card-actions">
                          <Link className="box-open-button" href={`/notes?item=${note.id}`}>Ouvrir dans Notes →</Link><button className="box-edit-button" type="button" onClick={() => editNote(note)}>Modifier ici</button>
                          <button className="box-delete-button" type="button" onClick={() => void deleteNote(note.id)}>Supprimer</button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </section>
            <p className="box-detail-meta">Créée le {new Date(box.created_at).toLocaleDateString()} · modifiée le {new Date(box.updated_at).toLocaleDateString()}</p>
          </>
        ) : null}
      </div>
      </main>
    </WorkspaceShell>
  );
}
