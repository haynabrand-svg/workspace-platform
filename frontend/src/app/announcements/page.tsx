"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type Announcement = { id: number; subject: string; message: string; release_date: string | null; status: string; created_at: string; updated_at: string };

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/announcements", { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (response.status === 403) throw new Error("This area is restricted to administrators.");
      if (!response.ok) throw new Error(payload.detail || "Could not load release announcements.");
      setItems(payload.results ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load release announcements.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function createDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/announcements", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ subject: subject.trim(), message: message.trim(), release_date: releaseDate || null }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "Draft could not be saved.");
      setSubject(""); setMessage(""); setReleaseDate("");
      setNotice("Draft saved. It has not been emailed to anyone.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Draft could not be saved."); }
    finally { setSaving(false); }
  }

  return (
    <main className="boxes-page">
      <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
      <div className="boxes-content feedback-content">
        <p className="eyebrow">ADMINISTRATION</p>
        <div className="boxes-heading"><div><h1>Release announcements<span>.</span></h1><p className="boxes-intro">Prepare clear product updates for the community. Only administrators can access this area.</p></div></div>
        {error && <p className="boxes-error" role="alert">{error}</p>}
        {!error && <>
          <section className="box-content-panel announcement-panel">
            <div className="announcement-delivery-state"><strong>Email delivery: Not configured</strong><p>Sending is deliberately disabled. Before delivery can be enabled, the platform needs verified email addresses, explicit opt-in, unsubscribe controls and a configured sender.</p></div>
            <form className="feedback-form" onSubmit={createDraft}>
              <h2>Create a draft</h2>
              <label><span>Subject</span><input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={180} required placeholder="What changed?" /></label>
              <label><span>Release date (optional)</span><input type="date" value={releaseDate} onChange={(event) => setReleaseDate(event.target.value)} /></label>
              <label><span>Message</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={12000} rows={7} required placeholder="Explain the update, its impact and anything users should know..." /></label>
              <div className="feedback-form-footer"><small>{message.length}/12000 characters · Saving creates a private draft only.</small><button className="note-save-button" type="submit" disabled={saving || !subject.trim() || !message.trim()}>{saving ? "Saving..." : "Save draft"} <span>→</span></button></div>
            </form>
          </section>
          {notice && <p className="feedback-success" role="status">{notice}</p>}
          <section className="feedback-history"><div className="boxes-section-title"><div><p className="eyebrow">WORK IN PROGRESS</p><h2>Saved drafts</h2></div></div>
            {loading ? <p className="boxes-empty">Loading drafts...</p> : items.length === 0 ? <div className="boxes-empty"><h3>No drafts yet.</h3><p>New release announcements will appear here.</p></div> : <div className="feedback-list">{items.map((item) => <article className="feedback-item" key={item.id}><div className="feedback-item-top"><span>{item.release_date ? "Release date: " + item.release_date : "No release date"}</span><span className="feedback-status">Draft</span></div><h3>{item.subject}</h3><p>{item.message}</p><small>Last updated {new Date(item.updated_at).toLocaleString()}</small></article>)}</div>}
          </section>
        </>}
      </div>
    </main>
  );
}
