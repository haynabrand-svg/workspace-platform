"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";\nimport { useSyncedPreference } from "@/lib/use-synced-preference";

type PageTheme = { background: string; accent: string; image: string };
type ThemeMap = Record<string, PageTheme>;

const STORAGE_KEY = "workspace-page-themes";
const CHANGE_EVENT = "workspace-page-themes-change";
const DEFAULT_THEME: PageTheme = { background: "#fbfcf9", accent: "#7c8c70", image: "" };
const PRESETS = [
  { name: "Sage", background: "#fbfcf9", accent: "#7c8c70" },
  { name: "Ocean", background: "#f4f8fb", accent: "#527c9b" },
  { name: "Lavender", background: "#f8f6fb", accent: "#8a76a8" },
  { name: "Rose", background: "#fcf7f7", accent: "#b77d86" },
  { name: "Sand", background: "#faf7f0", accent: "#a58a5e" },
];

function readThemes(): ThemeMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) as ThemeMap : {};
  } catch {
    return {};
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function pageKey(pathname: string) {
  if (pathname === "/") return "overview";
  const segment = pathname.split("/").filter(Boolean)[0] || "overview";
  return ["boxes", "files", "notes", "pages", "projects", "search", "meetings"].includes(segment) ? segment : "other";
}

function pageLabel(key: string) {
  return ({ overview: "Home page", boxes: "Boxes", files: "Files", notes: "Notes", pages: "Pages", projects: "Projects", search: "Search", meetings: "Meeting Rooms" } as Record<string, string>)[key] || "This page";
}

export default function PagePersonalization() {
  const pathname = usePathname();\n  const { savePreference, syncStatus } = useSyncedPreference(STORAGE_KEY, CHANGE_EVENT);
  const key = pageKey(pathname);
  const snapshot = useCallback(() => {
    const theme = readThemes()[key] || DEFAULT_THEME;
    return JSON.stringify(theme);
  }, [key]);
  const rawTheme = useSyncExternalStore(subscribe, snapshot, () => JSON.stringify(DEFAULT_THEME));
  const theme = useMemo(() => {
    try { return { ...DEFAULT_THEME, ...JSON.parse(rawTheme) } as PageTheme; }
    catch { return DEFAULT_THEME; }
  }, [rawTheme]);
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--page-bg", theme.background);
    root.style.setProperty("--page-accent", theme.accent);
    const safeImage = theme.image.replace(/["\\\\]/g, "\\\\$&");
    root.style.setProperty("--page-bg-image", theme.image ? `url("${safeImage}")` : "none");
  }, [theme]);
  const [open, setOpen] = useState(false);
  const [imageDraft, setImageDraft] = useState("");

  function save(next: PageTheme) {
    const themes = readThemes();
    themes[key] = next;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(themes));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  function choosePreset(preset: typeof PRESETS[number]) {
    save({ ...theme, background: preset.background, accent: preset.accent });
  }

  function applyImage() {
    const value = imageDraft.trim();
    if (!value) { save({ ...theme, image: "" }); return; }
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== "https:") return;
      save({ ...theme, image: parsed.toString() });
      setImageDraft("");
    } catch {
      // Keep the current image when the URL is invalid.
    }
  }

  function resetPage() {
    const themes = readThemes();
    delete themes[key];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(themes));
    window.dispatchEvent(new Event(CHANGE_EVENT));
    setImageDraft("");
  }

  return (
    <div className="page-personalization">
      <button type="button" className="personalization-trigger" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="personalization-panel">
        <span aria-hidden="true">✳</span> Customize
      </button>
      {open ? (
        <section className="personalization-panel" id="personalization-panel" aria-label="Page appearance settings">
          <header className="personalization-heading">
            <div><p className="eyebrow">MAKE IT YOURS</p><h2>{pageLabel(key)} appearance</h2></div>
            <button type="button" className="personalization-close" onClick={() => setOpen(false)} aria-label="Close customization">×</button>
          </header>
          <div className="personalization-group">
            <span className="personalization-label">Choose a color theme</span>
            <div className="personalization-presets">
              {PRESETS.map((preset) => (
                <button key={preset.name} type="button" className="personalization-preset" onClick={() => choosePreset(preset)} aria-label={preset.name} title={preset.name}>
                  <span style={{ background: preset.background, borderColor: preset.accent }}><i style={{ background: preset.accent }} /></span>
                  <small>{preset.name}</small>
                </button>
              ))}
            </div>
          </div>
          <div className="personalization-fields">
            <label>Background color<input type="color" value={theme.background} onChange={(event) => save({ ...theme, background: event.target.value })} /></label>
            <label>Accent color<input type="color" value={theme.accent} onChange={(event) => save({ ...theme, accent: event.target.value })} /></label>
          </div>
          <div className="personalization-group">
            <label className="personalization-label" htmlFor="personalization-image">Background image URL</label>
            <div className="personalization-image-row">
              <input id="personalization-image" type="url" placeholder="https://example.com/image.jpg" value={imageDraft} onChange={(event) => setImageDraft(event.target.value)} />
              <button type="button" onClick={applyImage}>Apply</button>
            </div>
            {theme.image ? <div className="personalization-image-actions"><span>Background image active</span><button type="button" onClick={() => save({ ...theme, image: "" })}>Remove image</button></div> : <p className="personalization-help">Use a public HTTPS image link. The image is applied to this page only.</p>}
          </div>
          <footer className="personalization-footer"><span>{syncStatus === "loading" ? "Syncing…" : syncStatus === "synced" ? "Synced to your account · per page" : "Saved on this device · per page"}</span><button type="button" onClick={resetPage}>Reset page</button></footer>
        </section>
      ) : null}
    </div>
  );
}
