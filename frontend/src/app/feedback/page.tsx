"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import WorkspaceShell from "../workspace-shell";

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
      if (!response.ok) throw new Error("Impossible de charger tes retours.");
      const payload = await response.json();
      setItems(payload.results ?? []);
      setIsStaff(Boolean(payload.is_staff));
    } catch {
      setError("Impossible de charger tes messages. Actualise la page et réessaie.");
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
    <WorkspaceShell activeSection="profile" pageTitle="Donner un avis" isStaff={isStaff}>
      <main className="boxes-page">
      <div className="boxes-content feedback-content">
        <p className="eyebrow">AIDE-NOUS À AMÉLIORER CAMPUSFLOW</p>
        <div className="boxes-heading">
          <div><h1>Suggestions et retours<span>.</span></h1><p className="boxes-intro">Partage une idée, signale un problème ou explique ce qui pourrait mieux fonctionner.</p></div>
        </div>
        <section className="box-content-panel feedback-panel">
          <form className="feedback-form" onSubmit={submit}>
            <h2>Envoyer un message</h2>
            <label><span>Quel est le sujet ?</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="suggestion">Suggestion</option>
                <option value="bug">Signaler un problème</option>
                <option value="complaint">Réclamation</option>
                <option value="other">Autre</option>
              </select>
            </label>
            <label><span>Objet</span><input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={140} placeholder="Un court résumé" required /></label>
            <label><span>Détails</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={5000} rows={6} placeholder="Explique ce qui s’est passé ou ce que tu aimerais voir…" required /></label>
            <div className="feedback-form-footer"><small>{message.length}/5000 caractères · Seuls toi et les membres autorisés de l’équipe peuvent voir ce message.</small><button className="note-save-button" type="submit" disabled={saving || !title.trim() || !message.trim()}>{saving ? "Envoi…" : "Envoyer le retour"} <span>→</span></button></div>
          </form>
        </section>
        {error && <p className="boxes-error" role="alert">{error}</p>}
        {notice && <p className="feedback-success" role="status">{notice}</p>}
        <section className="feedback-history">
          <div className="boxes-section-title"><div><p className="eyebrow">TES MESSAGES</p><h2>Historique des envois</h2></div></div>
          {loading ? <p className="boxes-empty">Chargement de tes messages…</p> : items.length === 0 ? <div className="boxes-empty"><h3>Tu n’as pas encore envoyé de retour.</h3><p>Tes messages apparaîtront ici après leur envoi.</p></div> : <div className="feedback-list">{items.map((item) => (
            <article className="feedback-item" key={item.id}>
              <div className="feedback-item-top"><span>{item.category_label}</span><span className="feedback-status">{item.status_label}</span></div>
              <h3>{item.title}</h3><p>{item.message}</p><small>Envoyé le {new Date(item.created_at).toLocaleString()}</small>{item.replies?.length > 0 && <div className="feedback-user-replies"><strong>Équipe CampusFlow</strong>{item.replies.map((reply) => <p key={reply.id}>{reply.message}<small>{new Date(reply.created_at).toLocaleString()}</small></p>)}</div>}
            </article>
          ))}</div>}
        </section>
      </div>
      </main>
    </WorkspaceShell>
  );
}
