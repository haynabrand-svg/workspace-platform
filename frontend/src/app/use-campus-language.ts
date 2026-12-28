"use client";

import { useEffect, useState } from "react";

export type CampusLanguage = "fr" | "en" | "es";

export function useCampusLanguage() {
  const [language, setLanguage] = useState<CampusLanguage>("fr");
  useEffect(() => {
    const apply = (value?: string) => {
      const stored = value || window.localStorage.getItem("campusflow-language") || "fr";
      const selected = stored === "auto" ? (navigator.language.startsWith("es") ? "es" : navigator.language.startsWith("en") ? "en" : "fr") : stored;
      if (selected === "fr" || selected === "en" || selected === "es") setLanguage(selected);
    };
    apply();
    let active = true;
    fetch("/api/preferences/language", { cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!active) return;
        const saved = data?.value?.language;
        if (saved === "fr" || saved === "en" || saved === "es" || saved === "auto") {
          window.localStorage.setItem("campusflow-language", saved);
          apply(saved);
        }
      })
      .catch(() => undefined);
    const listener = (event: Event) => apply((event as CustomEvent<string>).detail);
    window.addEventListener("campusflow-language-change", listener);
    return () => { active = false; window.removeEventListener("campusflow-language-change", listener); };
  }, []);
  return {
    language,
    t: (fr: string, en: string, es: string) => language === "en" ? en : language === "es" ? es : fr,
  };
}
