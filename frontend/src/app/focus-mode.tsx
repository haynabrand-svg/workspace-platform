"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useSyncedPreference } from "@/lib/use-synced-preference";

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
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return false;
  try {
    const value = JSON.parse(raw) as { enabled?: boolean; value?: boolean };
    return value.enabled ?? value.value ?? false;
  } catch {
    return raw === "true";
  }
}

function getServerSnapshot() {
  return false;
}

export default function FocusMode() {
  const enabled = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const { savePreference } = useSyncedPreference(STORAGE_KEY, CHANGE_EVENT);

  useEffect(() => {
    document.documentElement.classList.toggle("focus-mode", enabled);
  }, [enabled]);

  function toggleFocusMode() {
    savePreference({ enabled: !enabled });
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
