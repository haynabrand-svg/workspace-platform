"use client";

import { useEffect, useState } from "react";
import WorkspaceShell from "../workspace-shell";
import { useCampusLanguage } from "../use-campus-language";

type Language = "fr" | "en" | "es" | "auto";
const choices: { value: Language; label: string; detail: string }[] = [
  { value: "fr", label: "Français", detail: "Utiliser Campus Flow en français." },
  { value: "en", label: "English", detail: "Use Campus Flow in English." },
  { value: "es", label: "Español", detail: "Usar Campus Flow en español." },
  { value: "auto", label: "Automatique", detail: "Détecter la langue du navigateur parmi les langues actuellement disponibles." },
];

export default function SettingsPage() {\n  const { t } = useCampusLanguage();
  const [language, setLanguage] = useState<Language>("fr");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");\n  const [studyLevel, setStudyLevel] = useState("");\n  const [startingPriority, setStartingPriority] = useState("");\n  const [priorityDetail, setPriorityDetail] = useState("");\n  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/preferences/profile-onboarding").then(async response => response.ok ? response.json() : null).then(data => { if (!active) return; const value = data?.value; setStudyLevel(value?.study_level ?? ""); setStartingPriority(value?.starting_priority ?? ""); setPriorityDetail(value?.priority_detail ?? ""); }).catch(() => undefined);\n    fetch("/api/preferences/language")
      .then(async response => response.ok ? response.json() : null)
      .then(data => {
        if (!active) return;
        const value = data?.value?.language;
        if (value === "fr" || value === "en" || value === "es" || value === "auto") setLanguage(value);
      })
      .catch(() => { if (active) setError("La préférence n’a pas pu être chargée. Tu peux tout de même choisir une langue."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function saveProfile() {\n    setProfileSaved(false);\n    try {\n      const response = await fetch("/api/preferences/profile-onboarding", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: { study_level: studyLevel, starting_priority: startingPriority, priority_detail: priorityDetail, skipped: false } }) });\n      if (!response.ok) throw new Error("Impossible d’enregistrer ton profil.");\n      setProfileSaved(true);\n    } catch (cause) { setError(cause instanceof Error ? cause.message : "Une erreur est survenue."); }\n  }\n\n  async function saveLanguage() {
    setSaved(false);
    setError("");
    try {
      const response = await fetch("/api/preferences/language", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ value: { language } }),
      });
      if (!response.ok) throw new Error("La préférence n’a pas pu être enregistrée.");
      const effective = language === "auto" ? (navigator.language.startsWith("es") ? "es" : navigator.language.startsWith("en") ? "en" : "fr") : language;
      document.documentElement.lang = effective;
      window.localStorage.setItem("campusflow-language", language);
      window.dispatchEvent(new CustomEvent("campusflow-language-change", { detail: language }));
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Une erreur est survenue.");
    }
  }

  return (
    <WorkspaceShell activeSection="profile" pageTitle="Paramètres">
      <main className="settings-page">
        <header className="settings-hero">
          <p className="eyebrow">{t("TON ESPACE · PERSONNALISATION", "YOUR SPACE · PERSONALIZATION", "TU ESPACIO · PERSONALIZACIÓN")}</p>
          <h1>{t("Paramètres", "Settings", "Ajustes")}<span>.</span></h1>
          <p>{t("Personnalise ton expérience Campus Flow. Tu peux modifier tes choix à tout moment.", "Personalize your Campus Flow experience. You can change your choices at any time.", "Personaliza tu experiencia Campus Flow. Puedes cambiar tus opciones cuando quieras.")}</p>
        </header>
        <section className="settings-card" aria-labelledby="language-heading">
          <div className="settings-card-icon" aria-hidden="true">◎</div>
          <div className="settings-card-copy">
            <p className="eyebrow">{t("LANGUE ET AFFICHAGE", "LANGUAGE & DISPLAY", "IDIOMA Y PANTALLA")}</p>
            <h2 id="language-heading">{t("Langue de l’application", "App language", "Idioma de la aplicación")}</h2>
            <p>{t("Choisis la langue dans laquelle tu préfères utiliser Campus Flow.", "Choose the language you prefer for Campus Flow.", "Elige el idioma que prefieres para Campus Flow.")}</p>
            <div className="settings-language-options">
              {choices.map(choice => (
                <label key={choice.value} className={language === choice.value ? "settings-language-option is-selected" : "settings-language-option"}>
                  <input type="radio" name="campusflow-language" value={choice.value} checked={language === choice.value} onChange={() => { setLanguage(choice.value); setSaved(false); }} />
                  <span className="settings-language-check">{choice.value === "fr" ? "🇫🇷" : choice.value === "en" ? "🇬🇧" : choice.value === "es" ? "🇪🇸" : "🌐"}</span>
                  <span><strong>{choice.label}</strong><small>{choice.detail}</small></span>
                </label>
              ))}
            </div>
            {error ? <p className="settings-feedback is-error" role="alert">{error}</p> : null}
            {saved ? <p className="settings-feedback" role="status">{t("Préférence enregistrée. Les traductions sont disponibles progressivement dans les modules.", "Preference saved. Translations are being rolled out across modules.", "Preferencia guardada. Las traducciones se están incorporando progresivamente en los módulos.")}</p> : null}
            <button className="settings-save" type="button" onClick={saveLanguage} disabled={loading}>{loading ? t("Chargement…", "Loading…", "Cargando…") : t("Enregistrer la préférence →", "Save preference →", "Guardar preferencia →")}</button>
          </div>
        </section>
        <section className="settings-card settings-note">
          <div className="settings-card-icon" aria-hidden="true">✦</div>
          <div className="settings-card-copy"><p className="eyebrow">PERSONNALISATION</p><h2>Tes choix restent facultatifs</h2><p>Tu peux utiliser Campus Flow sans indiquer ton niveau d’études, tes objectifs ou tes centres d’intérêt. Tu pourras compléter ton profil plus tard.</p></div>
        </section>
      </main>
    </WorkspaceShell>
  );
}
