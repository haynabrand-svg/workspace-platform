"use client";

import { useEffect, useState } from "react";
import WorkspaceShell from "../workspace-shell";

type Language = "fr" | "en" | "es" | "auto";
const choices: { value: Language; label: string; detail: string }[] = [
  { value: "fr", label: "Français", detail: "Utiliser Campus Flow en français." },
  { value: "en", label: "English", detail: "Use Campus Flow in English." },
  { value: "es", label: "Español", detail: "Usar Campus Flow en español." },
  { value: "auto", label: "Toutes les langues", detail: "Choisir automatiquement selon la langue de ton navigateur, parmi les langues disponibles." },
];

export default function SettingsPage() {
  const [language, setLanguage] = useState<Language>("fr");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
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
          <p className="eyebrow">TON ESPACE · PERSONNALISATION</p>
          <h1>Paramètres<span>.</span></h1>
          <p>Personnalise ton expérience Campus Flow. Tu peux modifier tes choix à tout moment.</p>
        </header>
        <section className="settings-card" aria-labelledby="language-heading">
          <div className="settings-card-icon" aria-hidden="true">◎</div>
          <div className="settings-card-copy">
            <p className="eyebrow">LANGUE ET AFFICHAGE</p>
            <h2 id="language-heading">Langue de l’application</h2>
            <p>Choisis la langue dans laquelle tu préfères utiliser Campus Flow.</p>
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
            {saved ? <p className="settings-feedback" role="status">Préférence enregistrée. Les traductions seront appliquées dans les modules progressivement.</p> : null}
            <button className="settings-save" type="button" onClick={saveLanguage} disabled={loading}>{loading ? "Chargement…" : "Enregistrer la préférence →"}</button>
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
