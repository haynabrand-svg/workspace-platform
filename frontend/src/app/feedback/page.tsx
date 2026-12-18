"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type FeedbackItem = {
  id: number;
  category: string;
  category_label: string;
  title: string;
  message: string;
  status: string;
  status_label: string;
  created_at: string;
  replies: { id: number; message: string; sender: string; is_staff: boolean; created_at: string }[];
};

export default function FeedbackPage() {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [isStaff, setIsStaff] = useState(false);
  const [category, setCategory] = useState("suggestion");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/feedback", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load feedback.");
      const payload = await response.json();
      setItems(payload.results ?? []);
      setIsStaff(Boolean(payload.is_staff));
    } catch {
      setError("We couldn't load your submissions. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ category, title: title.trim(), message: message.trim() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "Your feedback could not be sent.");
      setTitle("");
      setMessage("");
      setNotice("Thank you. Your feedback has been submitted privately.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your feedback could not be sent.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="boxes-page">
      <header className="boxes-topbar">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <div className="topbar-actions">{isStaff && <Link className="back-link" href="/feedback-admin">Admin inbox →</Link>}<Link className="back-link" href="/">← Overview</Link><LogoutButton /></div>
      </header>
      <div className="boxes-content feedback-content">
        <p className="eyebrow">HELP US IMPROVE</p>
        <div className="boxes-heading">
          <div><h1>Suggestions &amp; feedback<span>.</span></h1><p className="boxes-intro">Share an idea, report a problem or tell us about something that should work better.</p></div>
        </div>
        <section className="box-content-panel feedback-panel">
          <form className="feedback-form" onSubmit={submit}>
            <h2>Send us a message</h2>
            <label><span>What is this about?</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="suggestion">Suggestion</option>
                <option value="bug">Report a bug</option>
                <option value="complaint">Complaint</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label><span>Subject</span><input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={140} placeholder="A short summary" required /></label>
            <label><span>Details</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={5000} rows={6} placeholder="Tell us what happened or what you would like to see..." required /></label>
            <div className="feedback-form-footer"><small>{message.length}/5000 characters · Only you and authorized staff can see this submission.</small><button className="note-save-button" type="submit" disabled={saving || !title.trim() || !message.trim()}>{saving ? "Sending..." : "Submit feedback"} <span>→</span></button></div>
          </form>
        </section>
        {error && <p className="boxes-error" role="alert">{error}</p>}
        {notice && <p className="feedback-success" role="status">{notice}</p>}
        <section className="feedback-history">
          <div className="boxes-section-title"><div><p className="eyebrow">YOUR MESSAGES</p><h2>Submission history</h2></div></div>
          {loading ? <p className="boxes-empty">Loading your submissions...</p> : items.length === 0 ? <div className="boxes-empty"><h3>No feedback sent yet.</h3><p>Your messages will appear here after you submit them.</p></div> : <div className="feedback-list">{items.map((item) => (
            <article className="feedback-item" key={item.id}>
              <div className="feedback-item-top"><span>{item.category_label}</span><span className="feedback-status">{item.status_label}</span></div>
              <h3>{item.title}</h3><p>{item.message}</p><small>Sent {new Date(item.created_at).toLocaleString()}</small>{item.replies?.length > 0 && <div className="feedback-user-replies"><strong>Workplace support</strong>{item.replies.map((reply) => <p key={reply.id}>{reply.message}<small>{new Date(reply.created_at).toLocaleString()}</small></p>)}</div>}
            </article>
          ))}</div>}
        </section>
      </div>
    </main>
  );
}
