"use client";

import { useEffect, useState } from "react";
import { useCampusLanguage } from "./use-campus-language";

type ProfileAnswers = { study_level: string; starting_priority: string; priority_detail: string };
const levels = [
  { value: "secondary", label: "Lycée / secondaire" },
  { value: "undergraduate", label: "Études supérieures" },
  { value: "postgraduate", label: "Master / études supérieures avancées" },
  { value: "other", label: "Autre situation" },
];
const priorities = [
  { value: "studies", label: "Organiser mes cours et mes études" },
  { value: "opportunities", label: "Trouver des opportunités" },
  { value: "applications", label: "Préparer mes candidatures" },
  { value: "organization", label: "Classer mes notes et mes fichiers" },
  { value: "other", label: "Autre" },
];

export default function CampusFlowProfileSetup() {
  const { t } = useCampusLanguage();
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<ProfileAnswers>({ study_level: "", starting_priority: "", priority_detail: "" });

  useEffect(() => {
    let active = true;
    fetch("/api/preferences/profile-onboarding")
      .then(async response => {
        if (!response.ok) throw new Error(t("Impossible de charger ton profil.", "Could not load your profile.", "No se pudo cargar tu perfil."));
        return response.json();
      })
      .then(data => {
        if (!active) return;
        const value = data.value as (Partial<ProfileAnswers> & { skipped?: boolean }) | null;
        if (value?.skipped === true || ((value?.study_level || value?.starting_priority))) {
          setAnswers({ study_level: value.study_level ?? "", starting_priority: value.starting_priority ?? "", priority_detail: value.priority_detail ?? "" });
        } else {
          setVisible(true);
        }
      })
      .catch(() => {
        if (active) {
          setError(t("Ton profil n’a pas pu être chargé. Tu peux compléter ces réponses puis réessayer.", "Your profile could not be loaded. You can answer these questions and try again.", "No se pudo cargar tu perfil. Puedes responder estas preguntas e intentarlo de nuevo."));
          setVisible(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function skipProfile() {
    setError("");
    try {
      const response = await fetch("/api/preferences/profile-onboarding", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: { skipped: true } }) });
      if (!response.ok) throw new Error(t("Impossible d’enregistrer ce choix pour le moment.", "Could not save this choice right now.", "No se pudo guardar esta opción."));
      setVisible(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : t("Une erreur est survenue.", "Something went wrong.", "Se ha producido un error.")); }
  }

  async function saveProfile() {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/preferences/profile-onboarding", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ value: answers }),
      });
      if (!response.ok) throw new Error(t("La sauvegarde n’a pas abouti. Réessaie.", "Could not save your answers. Please try again.", "No se pudieron guardar tus respuestas. Inténtalo de nuevo."));
      setVisible(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("Une erreur est survenue.", "Something went wrong.", "Se ha producido un error."));
    } finally {
      setSaving(false);
    }
  }

  if (loading || !visible) return null;

  return (
    <div className="cf-profile-backdrop">
      <section className="cf-profile-dialog" role="dialog" aria-modal="true" aria-labelledby="cf-profile-title">
        <p className="eyebrow">{t("POUR COMMENCER", "GETTING STARTED", "PARA EMPEZAR")}</p>
        <h2 id="cf-profile-title">{t("Faisons connaissance.", "Let’s get to know you.", "Conozcámonos.")}</h2>
        <p className="cf-profile-intro">{t("Deux petites questions pour adapter ton espace à ce dont tu as besoin. Tu pourras modifier ces réponses plus tard.", "Two quick questions to tailor your space to your needs. You can change your answers later.", "Dos preguntas rápidas para adaptar tu espacio a tus necesidades. Podrás cambiar tus respuestas más tarde.")}</p>
        <fieldset>
          <legend>{t("Où en es-tu dans tes études ?", "Where are you in your studies?", "¿En qué etapa de tus estudios estás?")}</legend>
          <div className="cf-profile-options">
            {levels.map(option => <label key={option.value} className={answers.study_level === option.value ? "is-selected" : ""}>
              <input type="radio" name="study-level" value={option.value} checked={answers.study_level === option.value} onChange={() => setAnswers(current => ({ ...current, study_level: option.value }))} />
              <span>{option.value === "secondary" ? t("Lycée / secondaire", "Secondary school", "Educación secundaria") : option.value === "undergraduate" ? t("Études supérieures", "Undergraduate", "Estudios superiores") : option.value === "postgraduate" ? t("Master / études avancées", "Postgraduate", "Posgrado") : t("Autre situation", "Other", "Otra situación")}</span>
            </label>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>{t("Quelle est ta priorité en ce moment ?", "What is your current priority?", "¿Cuál es tu prioridad ahora mismo?")}</legend>
          <div className="cf-profile-options">
            {priorities.map(option => <label key={option.value} className={answers.starting_priority === option.value ? "is-selected" : ""}>
              <input type="radio" name="starting-priority" value={option.value} checked={answers.starting_priority === option.value} onChange={() => setAnswers(current => ({ ...current, starting_priority: option.value }))} />
              <span>{option.value === "studies" ? t("Organiser mes cours et mes études", "Organize my classes and studies", "Organizar mis clases y estudios") : option.value === "opportunities" ? t("Trouver des opportunités", "Find opportunities", "Encontrar oportunidades") : option.value === "applications" ? t("Préparer mes candidatures", "Prepare applications", "Preparar mis solicitudes") : option.value === "organization" ? t("Classer mes notes et mes fichiers", "Organize my notes and files", "Organizar mis notas y archivos") : t("Autre", "Other", "Otro")}</span>
            </label>)}
          </div>
        </fieldset>
        {answers.starting_priority === "other" && (
          <div className="cf-profile-other">
            <label htmlFor="cf-profile-priority-detail">{t("Dis-nous ce que tu souhaites faire sur Campus Flow.", "Tell us what you would like to do on Campus Flow.", "Cuéntanos qué te gustaría hacer en Campus Flow.")}</label>
            <textarea
              id="cf-profile-priority-detail"
              value={answers.priority_detail}
              onChange={event => setAnswers(current => ({ ...current, priority_detail: event.target.value }))}
              placeholder={t("Je suis venu(e) pour…", "I’m here to…", "Estoy aquí para…")}
              rows={3}
              maxLength={500}
            />
          </div>
        )}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="cf-profile-skip" type="button" onClick={skipProfile}>{t("Passer cette étape pour le moment", "Skip for now", "Omitir por ahora")}</button>
        <button className="cf-profile-submit" type="button" disabled={saving} onClick={saveProfile}>{saving ? t("Enregistrement…", "Saving…", "Guardando…") : t("Enregistrer et continuer →", "Save and continue →", "Guardar y continuar →")}</button>
      </section>
    </div>
  );
}
