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

export default function SettingsPage() {
  const { t } = useCampusLanguage();
  const [language, setLanguage] = useState<Language>("fr");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [studyLevel, setStudyLevel] = useState("");
  const [startingPriority, setStartingPriority] = useState("");
  const [priorityDetail, setPriorityDetail] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/preferences/profile-onboarding").then(async response => response.ok ? response.json() : null).then(data => { if (!active) return; const value = data?.value; setStudyLevel(value?.study_level ?? ""); setStartingPriority(value?.starting_priority ?? ""); setPriorityDetail(value?.priority_detail ?? ""); }).catch(() => undefined);
    fetch("/api/preferences/language")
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

  async function saveProfile() {
    setProfileSaved(false);
    try {
      const response = await fetch("/api/preferences/profile-onboarding", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: { study_level: studyLevel, starting_priority: startingPriority, priority_detail: priorityDetail, skipped: !studyLevel && !startingPriority } }) });
      if (!response.ok) throw new Error("Impossible d’enregistrer ton profil.");
      setProfileSaved(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Une erreur est survenue."); }
  }

  async function saveLanguage() {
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
                  <span><strong>{choice.value === "auto" ? t("Automatique", "Automatic", "Automático") : choice.label}</strong><small>{choice.value === "auto" ? t("Détecter la langue du navigateur parmi les langues disponibles.", "Detect your browser language among available languages.", "Detectar el idioma del navegador entre los idiomas disponibles.") : choice.detail}</small></span>
                </label>
              ))}
            </div>
            {error ? <p className="settings-feedback is-error" role="alert">{error}</p> : null}
            {saved ? <p className="settings-feedback" role="status">{t("Préférence enregistrée. Les traductions sont disponibles progressivement dans les modules.", "Preference saved. Translations are being rolled out across modules.", "Preferencia guardada. Las traducciones se están incorporando progresivamente en los módulos.")}</p> : null}
            <button className="settings-save" type="button" onClick={saveLanguage} disabled={loading}>{loading ? t("Chargement…", "Loading…", "Cargando…") : t("Enregistrer la préférence →", "Save preference →", "Guardar preferencia →")}</button>
          </div>
        </section>
        <section className="settings-card settings-profile" aria-labelledby="profile-heading">
          <div className="settings-card-icon" aria-hidden="true">✦</div>
          <div className="settings-card-copy">
            <p className="eyebrow">{t("PERSONNALISATION", "PERSONALIZATION", "PERSONALIZACIÓN")}</p>
            <h2 id="profile-heading">{t("Ton profil, à ton rythme", "Your profile, at your pace", "Tu perfil, a tu ritmo")}</h2>
            <p>{t("Ces informations sont facultatives. Elles servent uniquement à adapter certaines suggestions et ne conditionnent jamais l’accès à l’application.", "These details are optional. They only help tailor some suggestions and never determine access to the app.", "Estos datos son opcionales. Solo ayudan a adaptar algunas sugerencias y nunca condicionan el acceso a la aplicación.")}</p>
            <div className="settings-profile-fields">
              <label><span>{t("Ta situation", "Your situation", "Tu situación")}</span><select value={studyLevel} onChange={event => setStudyLevel(event.target.value)}><option value="">{t("Je préfère ne pas préciser", "Prefer not to say", "Prefiero no indicarlo")}</option><option value="secondary">{t("Lycée / secondaire", "Secondary school", "Educación secundaria")}</option><option value="undergraduate">{t("Études supérieures", "Undergraduate", "Estudios superiores")}</option><option value="postgraduate">{t("Master / études avancées", "Postgraduate", "Posgrado")}</option><option value="other">{t("Autre situation", "Other", "Otra situación")}</option></select></label>
              <label><span>{t("Pourquoi utilises-tu Campus Flow ?", "Why are you using Campus Flow?", "¿Por qué utilizas Campus Flow?")}</span><select value={startingPriority} onChange={event => setStartingPriority(event.target.value)}><option value="">{t("Je préfère ne pas préciser", "Prefer not to say", "Prefiero no indicarlo")}</option><option value="studies">{t("Organiser mes cours et mes études", "Organize my classes and studies", "Organizar mis clases y estudios")}</option><option value="opportunities">{t("Trouver des opportunités", "Find opportunities", "Encontrar oportunidades")}</option><option value="applications">{t("Préparer mes candidatures", "Prepare applications", "Preparar mis solicitudes")}</option><option value="organization">{t("Classer mes notes et mes fichiers", "Organize notes and files", "Organizar mis notas y archivos")}</option><option value="other">{t("Autre", "Other", "Otro")}</option></select></label>
              {startingPriority === "other" ? <label><span>{t("Précise ton objectif (facultatif)", "Tell us more (optional)", "Cuéntanos más (opcional)")}</span><textarea rows={3} maxLength={500} value={priorityDetail} onChange={event => setPriorityDetail(event.target.value)} /></label> : null}
            </div>
            {profileSaved ? <p className="settings-feedback" role="status">{t("Profil enregistré.", "Profile saved.", "Perfil guardado.")}</p> : null}
            <button className="settings-save" type="button" onClick={saveProfile}>{t("Enregistrer mon profil →", "Save my profile →", "Guardar mi perfil →")}</button>
          </div>
        </section>
      </main>
    </WorkspaceShell>
  );
}
