"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type Reply = { id: number; message: string; sender: string; is_staff: boolean; created_at: string };
type Item = { id: number; category_label: string; title: string; message: string; status: string; status_label: string; submitted_by: string; created_at: string; replies: Reply[] };

const statuses = [
  ["new", "New"], ["in_review", "In review"], ["awaiting_user", "Awaiting user"], ["resolved", "Resolved"], ["declined", "Declined"],
];

export default function FeedbackAdminWorkspace() {
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/feedback", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (response.status === 403) throw new Error("This inbox is restricted to authorized Workplace administrators.");
      if (!response.ok || !data.is_staff) throw new Error(data.detail || "You do not have permission to access this inbox.");
      setItems(data.results || []);
      setSelected((current) => current && data.results?.some((item: Item) => item.id === current) ? current : data.results?.[0]?.id ?? null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load feedback.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const current = items.find((item) => item.id === selected) || null;

  async function updateStatus(status: string) {
    if (!current) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/feedback/${current.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Status could not be updated.");
      setItems((all) => all.map((item) => item.id === data.id ? data : item));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Status could not be updated."); }
    finally { setBusy(false); }
  }

  async function sendReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!current || !reply.trim()) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/feedback/${current.id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: reply.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Reply could not be sent.");
      setItems((all) => all.map((item) => item.id === data.id ? data : item));
      setReply("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Reply could not be sent."); }
    finally { setBusy(false); }
  }

  return <main className="boxes-page">
    <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/feedback">← Feedback</Link><LogoutButton /></div></header>
    <div className="boxes-content feedback-content">
      <p className="eyebrow">WORKPLACE ADMINISTRATION</p>
      <div className="boxes-heading"><div><h1>Feedback inbox<span>.</span></h1><p className="boxes-intro">Review suggestions, complaints and bug reports. Replies are delivered privately to the person who submitted the message.</p></div></div>
      {error && <p className="boxes-error" role="alert">{error}</p>}
      {loading ? <p className="boxes-empty">Loading inbox...</p> : error && !items.length ? null : <div className="feedback-admin-layout">
        <section className="feedback-admin-list" aria-label="Submissions">
          <div className="boxes-section-title"><div><p className="eyebrow">INCOMING</p><h2>{items.length} messages</h2></div></div>
          {items.length === 0 ? <div className="boxes-empty"><h3>Inbox is clear.</h3><p>New user messages will appear here.</p></div> : items.map((item) => <button key={item.id} type="button" className={selected === item.id ? "feedback-admin-row selected" : "feedback-admin-row"} onClick={() => setSelected(item.id)}>
            <span className="feedback-item-top"><span>{item.category_label}</span><span className="feedback-status">{item.status_label}</span></span><strong>{item.title}</strong><small>From {item.submitted_by} · {new Date(item.created_at).toLocaleDateString()}</small>
          </button>)}
        </section>
        {current && <section className="feedback-admin-detail">
          <div className="feedback-item-top"><span>{current.category_label} · #{current.id}</span><span className="feedback-status">{current.status_label}</span></div>
          <h2>{current.title}</h2><p className="feedback-admin-author">Submitted by <strong>{current.submitted_by}</strong> · {new Date(current.created_at).toLocaleString()}</p>
          <div className="feedback-admin-original">{current.message}</div>
          <label className="feedback-admin-status"><span>Case status</span><select value={current.status} disabled={busy} onChange={(event) => void updateStatus(event.target.value)}>{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <div className="feedback-admin-thread"><h3>Conversation</h3>{current.replies.map((item) => <article className={item.is_staff ? "feedback-thread-message staff" : "feedback-thread-message"} key={item.id}><div><strong>{item.sender}</strong><small>{item.is_staff ? "Workplace support" : "User"} · {new Date(item.created_at).toLocaleString()}</small></div><p>{item.message}</p></article>)}</div>
          <form className="feedback-form" onSubmit={sendReply}><label><span>Reply privately to {current.submitted_by}</span><textarea rows={4} maxLength={5000} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Write a helpful response..." required /></label><div className="feedback-form-footer"><small>{reply.length}/5000 characters</small><button className="note-save-button" type="submit" disabled={busy || !reply.trim()}>{busy ? "Sending..." : "Send reply"} <span>→</span></button></div></form>
        </section>}
      </div>}
    </div>
  </main>;
}
