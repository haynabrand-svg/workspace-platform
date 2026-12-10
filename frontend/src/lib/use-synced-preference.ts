"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type SyncStatus = "loading" | "synced" | "local";

export function useSyncedPreference(storageKey: string, changeEvent: string) {
  const [status, setStatus] = useState<SyncStatus>("loading");
  const edited = useRef(false);
  const endpoint = `/api/preferences/${storageKey.replace(/^workspace-/, "")}`;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch(endpoint, { cache: "no-store" });
        if (!response.ok) throw new Error("Preference sync unavailable");
        const result = await response.json() as { value: Record<string, unknown> | null };
        if (!active || edited.current) return;
        if (result.value && typeof result.value === "object" && !Array.isArray(result.value)) {
          window.localStorage.setItem(storageKey, JSON.stringify(result.value));
          window.dispatchEvent(new Event(changeEvent));
        } else {
          const local = window.localStorage.getItem(storageKey);
          if (local) {
            const parsed = JSON.parse(local);
            const value = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : { value: parsed };
            const saved = await fetch(endpoint, {
              method: "PUT",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ value }),
            });
            if (!saved.ok) throw new Error("Preference sync unavailable");
          }
        }
        if (active) setStatus("synced");
      } catch {
        if (active) setStatus("local");
      }
    }
    void load();
    return () => { active = false; };
  }, [endpoint, storageKey, changeEvent]);

  const savePreference = useCallback((value: Record<string, unknown>) => {
    edited.current = true;
    window.localStorage.setItem(storageKey, JSON.stringify(value));
    window.dispatchEvent(new Event(changeEvent));
    void fetch(endpoint, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value }),
    }).then((response) => {
      if (!response.ok) throw new Error("Preference sync unavailable");
      setStatus("synced");
    }).catch(() => setStatus("local"));
  }, [endpoint, storageKey, changeEvent]);

  const resetPreference = useCallback(() => {
    edited.current = true;
    window.localStorage.removeItem(storageKey);
    window.dispatchEvent(new Event(changeEvent));
    void fetch(endpoint, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ value: {} }),
    }).then((response) => {
      if (!response.ok) throw new Error("Preference sync unavailable");
      setStatus("synced");
    }).catch(() => setStatus("local"));
  }, [endpoint, storageKey, changeEvent]);

  return { savePreference, resetPreference, syncStatus: status };
}
