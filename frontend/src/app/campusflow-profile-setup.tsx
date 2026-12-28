"use client";

import { useEffect, useState } from "react";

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
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<ProfileAnswers>({ study_level: "", starting_priority: "", priority_detail: "" });

  useEffect(() => {
    let active = true;
    fetch("/api/preferences/profile-onboarding")
      .then(async response => {
        if (!response.ok) throw new Error("Impossible de charger ton profil.");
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
          setError("Ton profil n’a pas pu être chargé. Tu peux compléter ces réponses puis réessayer.");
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
      if (!response.ok) throw new Error("Impossible d’enregistrer ce choix pour le moment.");
      setVisible(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Une erreur est survenue."); }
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
      if (!response.ok) throw new Error("La sauvegarde n’a pas abouti. Réessaie.");
      setVisible(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Une erreur est survenue.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !visible) return null;

  return (
    <div className="cf-profile-backdrop">
      <section className="cf-profile-dialog" role="dialog" aria-modal="true" aria-labelledby="cf-profile-title">
        <p className="eyebrow">POUR COMMENCER</p>
        <h2 id="cf-profile-title">Faisons connaissance.</h2>
        <p className="cf-profile-intro">Deux petites questions pour adapter ton espace à ce dont tu as besoin. Tu pourras modifier ces réponses plus tard.</p>
        <fieldset>
          <legend>Où en es-tu dans tes études ?</legend>
          <div className="cf-profile-options">
            {levels.map(option => <label key={option.value} className={answers.study_level === option.value ? "is-selected" : ""}>
              <input type="radio" name="study-level" value={option.value} checked={answers.study_level === option.value} onChange={() => setAnswers(current => ({ ...current, study_level: option.value }))} />
              <span>{option.label}</span>
            </label>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Quelle est ta priorité en ce moment ?</legend>
          <div className="cf-profile-options">
            {priorities.map(option => <label key={option.value} className={answers.starting_priority === option.value ? "is-selected" : ""}>
              <input type="radio" name="starting-priority" value={option.value} checked={answers.starting_priority === option.value} onChange={() => setAnswers(current => ({ ...current, starting_priority: option.value }))} />
              <span>{option.label}</span>
            </label>)}
          </div>
        </fieldset>
        {answers.starting_priority === "other" && (
          <div className="cf-profile-other">
            <label htmlFor="cf-profile-priority-detail">Dis-nous ce que tu souhaites faire sur Campus Flow.</label>
            <textarea
              id="cf-profile-priority-detail"
              value={answers.priority_detail}
              onChange={event => setAnswers(current => ({ ...current, priority_detail: event.target.value }))}
              placeholder="Je suis venu(e) pour…"
              rows={3}
              maxLength={500}
            />
          </div>
        )}
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="cf-profile-skip" type="button" onClick={skipProfile}>Passer cette étape pour le moment</button>
        <button className="cf-profile-submit" type="button" disabled={saving || !answers.study_level || !answers.starting_priority || (answers.starting_priority === "other" && !answers.priority_detail.trim())} onClick={saveProfile}>{saving ? "Enregistrement…" : "Enregistrer et continuer →"}</button>
      </section>
    </div>
  );
}
