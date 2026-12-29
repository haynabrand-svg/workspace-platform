"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import WorkspaceShell from "../workspace-shell";
import { useCampusLanguage } from "../use-campus-language";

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
  const { t } = useCampusLanguage();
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
      if (!response.ok) throw new Error(t("Impossible de charger tes retours.", "Could not load your feedback.", "No se pudieron cargar tus comentarios."));
      const payload = await response.json();
      setItems(payload.results ?? []);
      setIsStaff(Boolean(payload.is_staff));
    } catch {
      setError(t("Impossible de charger tes messages. Actualise la page et réessaie.", "Could not load your messages. Refresh the page and try again.", "No se pudieron cargar tus mensajes. Actualiza la página e inténtalo de nuevo."));
    } finally {
      setLoading(false);
    }
  }, [t]);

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
      if (!response.ok) throw new Error(payload.detail || t("Ton retour n’a pas pu être envoyé.", "Your feedback could not be sent.", "No se pudieron enviar tus comentarios."));
      setTitle("");
      setMessage("");
      setNotice(t("Merci. Ton retour a été envoyé de manière confidentielle.", "Thank you. Your feedback has been submitted privately.", "Gracias. Tus comentarios se han enviado de forma privada."));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("Ton retour n’a pas pu être envoyé.", "Your feedback could not be sent.", "No se pudieron enviar tus comentarios."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <WorkspaceShell activeSection="profile" pageTitle="Donner un avis" isStaff={isStaff}>
      <main className="boxes-page">
      <div className="boxes-content feedback-content">
        <p className="eyebrow">{t("AIDE-NOUS À AMÉLIORER CAMPUS FLOW", "HELP US IMPROVE CAMPUS FLOW", "AYÚDANOS A MEJORAR CAMPUS FLOW")}</p>
        <div className="boxes-heading">
          <div><h1>{t("Suggestions et retours", "Suggestions & feedback", "Sugerencias y comentarios")}<span>.</span></h1><p className="boxes-intro">{t("Partage une idée, signale un problème ou explique ce qui pourrait mieux fonctionner.", "Share an idea, report a problem, or tell us what could work better.", "Comparte una idea, informa de un problema o cuéntanos qué podría funcionar mejor.")}</p></div>
        </div>
        <section className="box-content-panel feedback-panel">
          <form className="feedback-form" onSubmit={submit}>
            <h2>{t("Envoyer un message", "Send a message", "Enviar un mensaje")}</h2>
            <label><span>{t("Quel est le sujet ?", "What is it about?", "¿De qué se trata?")}</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="suggestion">{t("Suggestion", "Suggestion", "Sugerencia")}</option>
                <option value="bug">{t("Signaler un problème", "Report a problem", "Informar de un problema")}</option>
                <option value="complaint">{t("Réclamation", "Complaint", "Reclamación")}</option>
                <option value="other">{t("Autre", "Other", "Otro")}</option>
              </select>
            </label>
            <label><span>{t("Objet", "Subject", "Asunto")}</span><input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={140} placeholder={t("Un court résumé", "A short summary", "Un breve resumen")} required /></label>
            <label><span>{t("Détails", "Details", "Detalles")}</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={5000} rows={6} placeholder={t("Explique ce qui s’est passé ou ce que tu aimerais voir…", "Tell us what happened or what you would like to see…", "Cuéntanos qué ocurrió o qué te gustaría ver…")} required /></label>
            <div className="feedback-form-footer"><small>{message.length}/5000 caractères · {t("Seuls toi et les membres autorisés de l’équipe peuvent voir ce message.", "Only you and authorized team members can see this message.", "Solo tú y los miembros autorizados del equipo pueden ver este mensaje.")}</small><button className="note-save-button" type="submit" disabled={saving || !title.trim() || !message.trim()}>{saving ? t("Envoi…", "Sending…", "Enviando…") : t("Envoyer le retour", "Send feedback", "Enviar comentarios")} <span>→</span></button></div>
          </form>
        </section>
        {error && <p className="boxes-error" role="alert">{error}</p>}
        {notice && <p className="feedback-success" role="status">{notice}</p>}
        <section className="feedback-history">
          <div className="boxes-section-title"><div><p className="eyebrow">{t("TES MESSAGES", "YOUR MESSAGES", "TUS MENSAJES")}</p><h2>{t("Historique des envois", "Submission history", "Historial de envíos")}</h2></div></div>
          {loading ? <p className="boxes-empty">{t("Chargement de tes messages…", "Loading your messages…", "Cargando tus mensajes…")}</p> : items.length === 0 ? <div className="boxes-empty"><h3>{t("Tu n’as pas encore envoyé de retour.", "You haven’t sent any feedback yet.", "Todavía no has enviado comentarios.")}</h3><p>{t("Tes messages apparaîtront ici après leur envoi.", "Your messages will appear here after you send them.", "Tus mensajes aparecerán aquí después de enviarlos.")}</p></div> : <div className="feedback-list">{items.map((item) => (
            <article className="feedback-item" key={item.id}>
              <div className="feedback-item-top"><span>{item.category_label}</span><span className="feedback-status">{item.status_label}</span></div>
              <h3>{item.title}</h3><p>{item.message}</p><small>{t("Envoyé le", "Sent on", "Enviado el")} {new Date(item.created_at).toLocaleString()}</small>{item.replies?.length > 0 && <div className="feedback-user-replies"><strong>{t("Équipe Campus Flow", "Campus Flow team", "Equipo de Campus Flow")}</strong>{item.replies.map((reply) => <p key={reply.id}>{reply.message}<small>{new Date(reply.created_at).toLocaleString()}</small></p>)}</div>}
            </article>
          ))}</div>}
        </section>
      </div>
      </main>
    </WorkspaceShell>
  );
}
