"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Language = "fr" | "en" | "es";
type Screen = "language" | "welcome" | "home";

type WelcomeCopy = { choose: string; languageHint: string; welcome: string; continue: string; eyebrow: string; headline: string; description: string; start: string; login: string; benefits: string[]; footer: string; terms: string; privacy: string; legal: string; };

const copy: Record<Language, WelcomeCopy> = {
  fr: {
    choose: "Choisis ta langue", languageHint: "Tu pourras la modifier à tout moment dans les paramètres.",
    welcome: "Bienvenue", continue: "Continuer", eyebrow: "TON ESPACE ÉTUDIANT, À TON RYTHME",
    headline: "Un espace clair<br/>pour avancer.", description: "Campus Flow réunit tes espaces, tes notes et tes fichiers dans un environnement simple, personnel et facile à retrouver.",
    start: "Commencer gratuitement →", login: "J’ai déjà un compte", benefits: ["Crée des espaces pour organiser tes cours, tes idées ou tes ressources.", "Capture tes idées et retrouve tes écrits au même endroit.", "Rassemble tes documents et ressources dans une bibliothèque personnelle."],
    footer: "Un espace pour apprendre, organiser et construire.", terms: "Conditions", privacy: "Confidentialité", legal: "Mentions légales",
  },
  en: {
    choose: "Choose your language", languageHint: "You can change it anytime in Settings.",
    welcome: "Welcome", continue: "Continue", eyebrow: "YOUR STUDENT SPACE, AT YOUR OWN PACE",
    headline: "A clearer space<br/>to move forward.", description: "Campus Flow brings your spaces, notes, and files together in a simple, personal place that is easy to navigate.",
    start: "Get started for free →", login: "I already have an account", benefits: ["Create spaces to organize your classes, ideas, and resources.", "Capture ideas and keep your writing in one place.", "Bring your documents and resources together in a personal library."],
    footer: "A space to learn, organize, and build.", terms: "Terms", privacy: "Privacy", legal: "Legal",
  },
  es: {
    choose: "Elige tu idioma", languageHint: "Puedes cambiarlo en cualquier momento desde Ajustes.",
    welcome: "Bienvenido/a", continue: "Continuar", eyebrow: "TU ESPACIO ESTUDIANTIL, A TU RITMO",
    headline: "Un espacio claro<br/>para avanzar.", description: "Campus Flow reúne tus espacios, notas y archivos en un entorno sencillo, personal y fácil de encontrar.",
    start: "Empezar gratis →", login: "Ya tengo una cuenta", benefits: ["Crea espacios para organizar tus clases, ideas y recursos.", "Guarda tus ideas y encuentra tus textos en un mismo lugar.", "Reúne tus documentos y recursos en una biblioteca personal."],
    footer: "Un espacio para aprender, organizar y construir.", terms: "Condiciones", privacy: "Privacidad", legal: "Aviso legal",
  },
};

const languageNames: Record<Language, string> = { fr: "Français", en: "English", es: "Español" };

export default function PublicWelcome() {
  const [language, setLanguage] = useState<Language>("fr");
  const [screen, setScreen] = useState<Screen>("language");

  useEffect(() => {
    const saved = window.localStorage.getItem("campusflow-language");
    const complete = window.localStorage.getItem("campusflow-intro-complete") === "true";
    if (saved === "fr" || saved === "en" || saved === "es") {
      // This one-time hydration sync restores the visitor preference from localStorage.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLanguage(saved);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setScreen(complete ? "home" : "welcome");
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function chooseLanguage(next: Language) {
    setLanguage(next);
    window.localStorage.setItem("campusflow-language", next);
    window.dispatchEvent(new CustomEvent("campusflow-language-change", { detail: next }));
    setScreen("welcome");
  }

  function continueToHome() {
    window.localStorage.setItem("campusflow-intro-complete", "true");
    setScreen("home");
  }

  const words = copy[language];
  const benefits = words.benefits;

  if (screen === "language") {
    return (
      <main className="public-entry-screen">
        <section className="public-entry-card" aria-labelledby="language-title">
          <div className="public-entry-mark">c.</div>
          <p className="eyebrow">CAMPUS FLOW</p>
          <h1 id="language-title">{words.choose}</h1>
          <p className="public-entry-hint">{words.languageHint}</p>
          <div className="public-language-options" role="group" aria-label={words.choose}>
            {(["fr", "en", "es"] as Language[]).map(item => (
              <button className="public-language-option" key={item} type="button" onClick={() => chooseLanguage(item)}>
                <span>{languageNames[item]}</span><span aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </section>
      </main>
    );
  }

  if (screen === "welcome") {
    return (
      <main className="public-entry-screen public-welcome-screen">
        <section className="public-welcome-card" aria-live="polite">
          <div className="public-entry-mark">c.</div>
          <p className="public-welcome-word">{words.welcome}</p>
          <h1 className="public-welcome-brand">Campus Flow<span>.</span></h1>
          <p className="public-welcome-tagline">{words.eyebrow}</p>
          <button className="public-cta public-welcome-continue" type="button" onClick={continueToHome}>{words.continue} →</button>
        </section>
      </main>
    );
  }

  return (
    <main className="public-home">
      <nav className="public-nav"><Link className="brand" href="/">Campus Flow<span>.</span></Link><div><Link href="/login">{words.login}</Link><Link className="public-cta" href="/register">{words.start}</Link></div></nav>
      <section className="public-hero"><p className="eyebrow">{words.eyebrow}</p><h1 dangerouslySetInnerHTML={{ __html: words.headline as string }} /><p className="public-lead">{words.description}</p><div className="public-actions"><Link className="public-cta" href="/register">{words.start}</Link><Link href="/login">{words.login}</Link></div></section>
      <section className="public-benefits"><article><span>01</span><h2>Boxes</h2><p>{benefits[0]}</p></article><article><span>02</span><h2>Notes</h2><p>{benefits[1]}</p></article><article><span>03</span><h2>Files</h2><p>{benefits[2]}</p></article></section>
      <footer className="public-footer"><b>Campus Flow.</b><span>{words.footer}</span><div><Link href="/terms">{words.terms}</Link><Link href="/privacy">{words.privacy}</Link><Link href="/legal">{words.legal}</Link></div></footer>
    </main>
  );
}
