"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type Announcement = { id: number; subject: string; message: string; release_date: string | null; status: string; created_at: string; updated_at: string };

type DeliveryInfo = { delivery_enabled: boolean; delivery_block_reason: string; opted_in_count?: number; verified_recipient_count?: number };

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [preview, setPreview] = useState<Announcement | null>(null);
  const [deliveryInfo, setDeliveryInfo] = useState<DeliveryInfo>({ delivery_enabled: false, delivery_block_reason: "Email delivery is not configured. Verified addresses and explicit opt-in are required before sending." });

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/announcements", { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (response.status === 403) throw new Error("This area is restricted to administrators.");
      if (!response.ok) throw new Error(payload.detail || "Could not load release announcements.");
      setItems(payload.results ?? []);
      setDeliveryInfo({ delivery_enabled: Boolean(payload.delivery_enabled), delivery_block_reason: payload.delivery_block_reason || "Email delivery is not configured.", opted_in_count: payload.opted_in_count ?? 0, verified_recipient_count: payload.verified_recipient_count ?? 0 });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load release announcements.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  function editDraft(item: Announcement) {
    setEditingId(item.id); setSubject(item.subject); setMessage(item.message); setReleaseDate(item.release_date || ""); setPreview(null); setError(""); setNotice("");
    document.getElementById("announcement-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetEditor() { setEditingId(null); setSubject(""); setMessage(""); setReleaseDate(""); }

  async function createDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(editingId ? `/api/announcements/${editingId}` : "/api/announcements", {
        method: editingId ? "PATCH" : "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ subject: subject.trim(), message: message.trim(), release_date: releaseDate || null }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "Draft could not be saved.");
      resetEditor();
      setNotice(editingId ? "Draft updated. It has not been emailed to anyone." : "Draft saved. It has not been emailed to anyone.");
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
            <div className="announcement-delivery-state"><strong>Email delivery: {deliveryInfo.delivery_enabled ? "Available" : "Disabled"}</strong><p>{deliveryInfo.delivery_block_reason} Sending remains unavailable in this prototype; saving or previewing a draft never emails users.</p><div className="announcement-recipient-stats"><span><strong>{deliveryInfo.opted_in_count ?? 0}</strong> opted-in accounts</span><span><strong>{deliveryInfo.verified_recipient_count ?? 0}</strong> verified recipients</span></div></div>
            <form id="announcement-editor" className="feedback-form" onSubmit={createDraft}>
              <h2>{editingId ? "Edit draft" : "Create a draft"}</h2>
              <label><span>Subject</span><input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={180} required placeholder="What changed?" /></label>
              <label><span>Release date (optional)</span><input type="date" value={releaseDate} onChange={(event) => setReleaseDate(event.target.value)} /></label>
              <label><span>Message</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={12000} rows={7} required placeholder="Explain the update, its impact and anything users should know..." /></label>
              <div className="feedback-form-footer"><small>{message.length}/12000 characters · Saving creates a private draft only.</small><div className="announcement-editor-actions">{editingId && <button className="announcement-secondary-button" type="button" onClick={resetEditor}>Cancel edit</button>}<button className="note-save-button" type="submit" disabled={saving || !subject.trim() || !message.trim()}>{saving ? "Saving..." : editingId ? "Update draft" : "Save draft"} <span>→</span></button></div></div>
            </form>
          </section>
          {notice && <p className="feedback-success" role="status">{notice}</p>}
          {preview && (
            <section className="announcement-preview box-content-panel" aria-label="Announcement preview">
              <div className="announcement-preview-header">
                <div><p className="eyebrow">EMAIL PREVIEW · NOT SENT</p><h2>{preview.subject}</h2></div>
                <button type="button" className="announcement-secondary-button" onClick={() => setPreview(null)}>Close preview</button>
              </div>
              {preview.release_date && <p className="announcement-preview-date">Planned release: {preview.release_date}</p>}
              <div className="announcement-preview-message">{preview.message}</div>
              <p className="announcement-preview-footnote">This is an internal preview. No recipients are selected and no email has been sent.</p>
            </section>
          )}
          <section className="feedback-history"><div className="boxes-section-title"><div><p className="eyebrow">WORK IN PROGRESS</p><h2>Saved drafts</h2></div></div>
            {loading ? <p className="boxes-empty">Loading drafts...</p> : items.length === 0 ? <div className="boxes-empty"><h3>No drafts yet.</h3><p>New release announcements will appear here.</p></div> : <div className="feedback-list">{items.map((item) => <article className="feedback-item" key={item.id}><div className="feedback-item-top"><span>{item.release_date ? "Release date: " + item.release_date : "No release date"}</span><span className="feedback-status">Draft</span></div><h3>{item.subject}</h3><p>{item.message}</p><small>Last updated {new Date(item.updated_at).toLocaleString()}</small><div className="announcement-item-actions"><button type="button" className="announcement-secondary-button" onClick={() => setPreview(item)}>Preview</button><button type="button" className="announcement-secondary-button" onClick={() => editDraft(item)}>Edit draft</button></div></article>)}</div>}
          </section>
        </>}
      </div>
    </main>
  );
}
