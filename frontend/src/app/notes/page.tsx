"use client";

import Link from "next/link";
import LogoutButton from "../logout-button";
import { useEffect, useMemo, useState } from "react";

type BoxItem = { id: number; name: string; color: string };
type NoteItem = { id: number; box: number; title: string; content: string; created_at: string; updated_at: string };

export default function NotesPage() {
  const [boxes, setBoxes] = useState<BoxItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [boxResponse, noteResponse] = await Promise.all([
          fetch("/api/boxes", { cache: "no-store" }),
          fetch("/api/notes", { cache: "no-store" }),
        ]);
        if (!boxResponse.ok || !noteResponse.ok) throw new Error("Unable to load your content.");
        const [boxData, noteData] = await Promise.all([boxResponse.json(), noteResponse.json()]);
        if (active) { setBoxes(boxData); setNotes(noteData); }
      } catch {
        if (active) setError("We couldn't load your pages and notes. Please refresh and try again.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const visibleNotes = useMemo(() => notes.filter((note) => {
    const matchesBox = filter === "all" || String(note.box) === filter;
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || note.title.toLowerCase().includes(term) || note.content.toLowerCase().includes(term);
    return matchesBox && matchesSearch;
  }), [notes, filter, search]);

  const boxName = (id: number) => boxes.find((box) => box.id === id)?.name ?? "Box";

  return (
    <main className="boxes-page">
      <header className="boxes-topbar">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div>
      </header>
      <div className="boxes-content">
        <p className="eyebrow">YOUR NOTES LIBRARY</p>
        <div className="boxes-heading">
          <div><h1>Notes<span>.</span></h1><p className="boxes-intro">Quick thoughts, reminders and working notes, gathered in one place and kept connected to their Boxes.</p></div>
          <span className="boxes-count">{notes.length} {notes.length === 1 ? "NOTE" : "NOTES"}</span>
        </div>
        <section className="library-toolbar" aria-label="Filter notes">
          <label className="library-search"><span>Search notes</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search titles or content..." /></label>
          <label className="library-filter"><span>Box</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All Boxes</option>{boxes.map((box) => <option key={box.id} value={String(box.id)}>{box.name}</option>)}</select></label>
        </section>
        {error && <p className="boxes-error" role="alert">{error}</p>}
        {loading ? <div className="boxes-empty">Loading your pages and notes...</div> : visibleNotes.length === 0 ? (
          <div className="boxes-empty"><span className="empty-box-symbol">✎</span><h3>{notes.length === 0 ? "Your notes will appear here." : "No notes match this search."}</h3><p>{notes.length === 0 ? "Open a Box to create your first note. Your notes will then be collected in this library." : "Try another search term or choose a different Box."}</p><Link className="box-detail-back" href="/boxes">Explore your Boxes</Link></div>
        ) : (
          <div className="notes-list library-notes">
            {visibleNotes.map((note) => (
              <article className="note-card" key={note.id}>
                <div className="note-card-copy"><div className="library-note-meta"><span>{boxName(note.box)}</span><small>Updated {new Date(note.updated_at).toLocaleDateString()}</small></div><h3>{note.title}</h3><p>{note.content || "No content yet."}</p></div>
                <Link className="box-open-button" href={`/boxes/${note.box}`}>Open Box</Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
