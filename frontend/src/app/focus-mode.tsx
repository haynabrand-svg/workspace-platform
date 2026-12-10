"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "workspace-focus-mode";

export default function FocusMode() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) === "true";
    setEnabled(saved);
    document.documentElement.classList.toggle("focus-mode", saved);
  }, []);

  function toggleFocusMode() {
    const next = !enabled;
    setEnabled(next);
    document.documentElement.classList.toggle("focus-mode", next);
    window.localStorage.setItem(STORAGE_KEY, String(next));
  }

  return (
    <button
      type="button"
      className={`focus-mode-toggle${enabled ? " is-active" : ""}`}
      onClick={toggleFocusMode}
      aria-pressed={enabled}
      title={enabled ? "Show workspace navigation" : "Hide workspace navigation"}
    >
      <span aria-hidden="true">{enabled ? "↗" : "◌"}</span>
      {enabled ? "Exit focus mode" : "Focus mode"}
    </button>
  );
}
