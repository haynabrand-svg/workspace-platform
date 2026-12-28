"use client";

import { useCallback, useEffect, useState } from "react";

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
    const listener = (event: Event) => apply((event as CustomEvent<string>).detail);
    window.addEventListener("campusflow-language-change", listener);
    return () => { window.removeEventListener("campusflow-language-change", listener); };
  }, []);
  const t = useCallback((fr: string, en: string, es: string) => language === "en" ? en : language === "es" ? es : fr, [language]);
  return { language, t };
}
