"use client";

import { useEffect, useState } from "react";

const steps = [
  {
    eyebrow: "BIENVENUE SUR CAMPUS FLOW",
    title: "Un espace clair pour avancer.",
    description: "Campus Flow rassemble tes espaces, tes notes et tes fichiers dans un même endroit. Tu peux commencer simplement, sans tout organiser dès le premier jour.",
    label: "Ton espace personnel",
    icon: "c.",
    bullets: ["Retrouver tes contenus au même endroit", "Organiser tes notes et tes documents", "Avancer à ton rythme"],
  },
  {
    eyebrow: "01 · TON ACCUEIL",
    title: "Commence par l’essentiel.",
    description: "Ton tableau de bord te donne une vue d’ensemble de ton espace, de tes Boxes, de tes notes et de ton activité récente.",
    label: "Accueil",
    icon: "⌂",
    bullets: ["Accéder rapidement à tes espaces", "Retrouver tes dernières notes", "Voir les changements récents"],
  },
  {
    eyebrow: "02 · TES OUTILS",
    title: "Organise ce qui compte.",
    description: "Les Boxes t’aident à classer tes contenus. Les Notes gardent tes idées à portée de main et les Fichiers regroupent tes documents.",
    label: "Boxes · Notes · Fichiers",
    icon: "▦",
    bullets: ["Créer une Box pour chaque matière ou besoin", "Écrire et retrouver tes notes", "Centraliser tes documents"],
  },
];

const STORAGE_KEY = "campusflow-intro-completed-v2";

export default function CampusFlowOnboarding() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);


  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const replay = new URLSearchParams(window.location.search).get("tour") === "1";
      const completed = window.localStorage.getItem(STORAGE_KEY) === "yes";
      if (replay || !completed) setOpen(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function closeTour() {
    window.localStorage.setItem(STORAGE_KEY, "yes");
    setOpen(false);
    const url = new URL(window.location.href);
    if (url.searchParams.has("tour")) {
      url.searchParams.delete("tour");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
  }

  const current = steps[step];

  return <>
    <button className="cf-guide-launcher" type="button" onClick={() => { setStep(0); setOpen(true); }}>
      <span aria-hidden="true">?</span> Guide Campus Flow
    </button>
    {open ? <div className="cf-tour-backdrop" role="presentation">
      <section className="cf-tour-dialog" role="dialog" aria-modal="true" aria-labelledby="cf-tour-title">
        <div className="cf-tour-top">
          <span className="cf-tour-brand">Campus Flow<span>.</span></span>
          <button type="button" className="cf-tour-skip" onClick={closeTour}>Passer la présentation <span aria-hidden="true">↗</span></button>
        </div>
        <div className="cf-tour-progress" aria-label={`Étape ${step + 1} sur ${steps.length}`}>
          {steps.map((item, index) => <span key={item.eyebrow} className={index <= step ? "is-active" : ""} />)}
        </div>
        <div className="cf-tour-content">
          <div className="cf-tour-visual">
            <div className="cf-tour-visual-window">
              <div className="cf-tour-window-bar"><i /><i /><i /><span>TON CAMPUS FLOW</span></div>
              <div className="cf-tour-preview">
                <div className="cf-tour-preview-sidebar"><b>c.</b><span className="selected" /><span /><span /><span /><span /></div>
                <div className="cf-tour-preview-main">
                  <div className="cf-tour-preview-kicker">{current.label}</div>
                  <div className="cf-tour-preview-icon">{current.icon}</div>
                  <div className="cf-tour-preview-lines"><i /><i /><i /></div>
                  <div className="cf-tour-preview-cards"><i /><i /><i /></div>
                </div>
              </div>
            </div>
            <p className="cf-tour-visual-caption">Une visite rapide de ton espace étudiant</p>
          </div>
          <div className="cf-tour-copy">
            <p className="cf-tour-eyebrow">{current.eyebrow}</p>
            <h2 id="cf-tour-title">{current.title}</h2>
            <p className="cf-tour-description">{current.description}</p>
            <ul>{current.bullets.map(item => <li key={item}><span>✓</span>{item}</li>)}</ul>
          </div>
        </div>
        <div className="cf-tour-footer">
          <span className="cf-tour-count">{String(step + 1).padStart(2, "0")} <span>/ {String(steps.length).padStart(2, "0")}</span></span>
          <div className="cf-tour-actions">
            <button type="button" className="cf-tour-back" onClick={() => setStep(value => Math.max(0, value - 1))} disabled={step === 0}>Précédent</button>
            {step < steps.length - 1
              ? <button type="button" className="cf-tour-next" onClick={() => setStep(value => Math.min(steps.length - 1, value + 1))}>Suivant <span>→</span></button>
              : <button type="button" className="cf-tour-next" onClick={closeTour}>Entrer dans Campus Flow <span>→</span></button>}
          </div>
        </div>
      </section>
    </div> : null}
  </>;
}
