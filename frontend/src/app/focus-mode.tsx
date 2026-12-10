"use client";

import { useEffect, useSyncExternalStore } from "react";

const STORAGE_KEY = "workspace-focus-mode";
const CHANGE_EVENT = "workspace-focus-mode-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getSnapshot() {
  return window.localStorage.getItem(STORAGE_KEY) === "true";
}

function getServerSnapshot() {
  return false;
}

export default function FocusMode() {
  const enabled = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.classList.toggle("focus-mode", enabled);
  }, [enabled]);

  function toggleFocusMode() {
    window.localStorage.setItem(STORAGE_KEY, String(!enabled));
    window.dispatchEvent(new Event(CHANGE_EVENT));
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
