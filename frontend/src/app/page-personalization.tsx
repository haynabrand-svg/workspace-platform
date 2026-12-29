"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useSyncedPreference } from "@/lib/use-synced-preference";

type ThemeStyle = "minimal" | "soft" | "glass" | "3d";
type PageTheme = {
  background: string;
  accent: string;
  image: string;
  imageOverlay: number;
  surface: string;
  text: string;
  muted: string;
  border: string;
  style: ThemeStyle;
  radius: number;
  depth: number;
};
type ThemeMap = Record<string, Partial<PageTheme>> & { custom?: Record<string, PageTheme> };

const STORAGE_KEY = "workspace-page-themes";
const CHANGE_EVENT = "workspace-page-themes-change";
const DEFAULT_THEME: PageTheme = {
  background: "#fbfcf9", accent: "#7c8c70", image: "", imageOverlay: 18, surface: "#ffffff",
  text: "#20251f", muted: "#747b71", border: "#e8ebe4", style: "soft", radius: 14, depth: 2,
};
type ColorPreset = {
  name: string;
  background: string;
  accent: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
};
const PRESETS: ColorPreset[] = [
  { name: "Sage", background: "#fbfcf9", accent: "#7c8c70", surface: "#ffffff", text: "#20251f", muted: "#747b71", border: "#e8ebe4" },
  { name: "Ocean", background: "#f4f8fb", accent: "#527c9b", surface: "#ffffff", text: "#202832", muted: "#6e7c88", border: "#e1e9ef" },
  { name: "Lavender", background: "#f8f6fb", accent: "#8a76a8", surface: "#ffffff", text: "#292431", muted: "#797184", border: "#e9e4f0" },
  { name: "Rose", background: "#fcf7f7", accent: "#b77d86", surface: "#ffffff", text: "#302326", muted: "#857276", border: "#efe3e5" },
  { name: "Sand", background: "#faf7f0", accent: "#a58a5e", surface: "#fffdf8", text: "#302b22", muted: "#827967", border: "#ece5d8" },
  { name: "Midnight", background: "#171d27", accent: "#9eb7dc", surface: "#242d3a", text: "#f2f5fa", muted: "#b3bdcc", border: "#3a4657" },
  { name: "Forest", background: "#18231e", accent: "#a8c49b", surface: "#24332b", text: "#f0f5ef", muted: "#b5c4b7", border: "#3b5143" },
];

function readThemes(): ThemeMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) as ThemeMap : {};
  } catch { return {}; }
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

const isDarkColor = (hex: string): boolean => {
  const value = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return false;
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 < 145;
}

function contrastRatio(first: string, second: string): number {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
    const [red, green, blue] = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const light = Math.max(luminance(first), luminance(second));
  const dark = Math.min(luminance(first), luminance(second));
  return (light + 0.05) / (dark + 0.05);
}

function pageLabel(key: string) {
  return ({ overview: "Home page", boxes: "Boxes", files: "Files", notes: "Notes", pages: "Pages", projects: "Projects", search: "Search", meetings: "Meeting Rooms" } as Record<string, string>)[key] || "This page";
}

export default function PagePersonalization() {
  const pathname = usePathname();
  const { savePreference, syncStatus } = useSyncedPreference(STORAGE_KEY, CHANGE_EVENT);
  const key = pageKey(pathname);
  const snapshot = useCallback(() => JSON.stringify(readThemes()), []);
  const raw = useSyncExternalStore(subscribe, snapshot, () => "{}");
  const themes = useMemo(() => {
    try { return JSON.parse(raw) as ThemeMap; } catch { return {}; }
  }, [raw]);
  const theme = useMemo(() => ({ ...DEFAULT_THEME, ...(themes.global || {}), ...(themes[key] || {}) }) as PageTheme, [themes, key]);
  const backgroundContrast = contrastRatio(theme.text, theme.background);
  const surfaceContrast = contrastRatio(theme.text, theme.surface);
  const hasLowContrast = backgroundContrast < 4.5 || surfaceContrast < 4.5;
  const [open, setOpen] = useState(false);
  const [imageDraft, setImageDraft] = useState("");
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState("");
  const [themeName, setThemeName] = useState("");
  const [previewName, setPreviewName] = useState("");

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--page-bg", theme.background);
    root.style.setProperty("--page-accent", theme.accent);
    root.style.setProperty("--theme-surface", theme.surface);
    root.style.setProperty("--theme-text", theme.text);
    root.style.setProperty("--theme-muted", theme.muted);
    root.style.setProperty("--theme-border", theme.border);
    root.style.setProperty("--theme-radius", theme.radius + "px");
    root.style.setProperty("--theme-depth", String(theme.depth));
    root.style.setProperty("--theme-image-overlay", `${theme.imageOverlay ?? 18}%`);
    root.style.setProperty("--theme-shadow-y", (theme.depth * 2) + "px");
    root.style.setProperty("--theme-shadow-blur", (theme.depth * 8) + "px");
    root.style.setProperty("--theme-shadow-y-strong", (theme.depth * 3 + 3) + "px");
    root.style.setProperty("--theme-shadow-blur-strong", (theme.depth * 12 + 6) + "px");
    root.dataset.themeStyle = theme.style;
    root.dataset.themeMode = isDarkColor(theme.background) ? "dark" : "light";
    const safeImage = theme.image.replace(/["\\\\]/g, "\\\\$&");
    root.style.setProperty("--page-bg-image", theme.image ? `url("${safeImage}")` : "none");
  }, [theme]);

  function saveMap(next: ThemeMap) { savePreference(next); }
  function save(next: PageTheme) {
    saveMap({ ...readThemes(), [key]: next });
  }
  function updateColor(field: "background" | "surface" | "accent" | "text" | "muted" | "border", value: string) {
    if (/^#[0-9a-fA-F]{6}$/.test(value)) save({ ...theme, [field]: value });
  }
  function choosePreset(preset: ColorPreset) {
    save({
      ...theme,
      background: preset.background,
      accent: preset.accent,
      surface: preset.surface,
      text: preset.text,
      muted: preset.muted,
      border: preset.border,
    });
  }
  async function uploadBackgroundImage(file: File | undefined) {
    if (!file) return;
    setImageError("");
    if (!file.type.startsWith("image/")) { setImageError("Choose an image file (JPG, PNG, WebP or GIF)."); return; }
    if (file.size > 5 * 1024 * 1024) { setImageError("The image must be 5 MB or smaller."); return; }
    setImageUploading(true);
    try {
      const form = new FormData();
      form.append("upload", file);
      const response = await fetch("/api/files", { method: "POST", body: form });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.id) throw new Error(data?.upload?.[0] || data?.detail || "The image could not be uploaded.");
      save({ ...theme, image: `/api/files/${data.id}/preview` });
      setImageDraft("");
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "The image could not be uploaded.");
    } finally { setImageUploading(false); }
  }

  function applyImage() {
    const value = imageDraft.trim();
    if (!value) { save({ ...theme, image: "" }); return; }
    try {
      const parsed = new URL(value);
      if (parsed.protocol !== "https:") return;
      save({ ...theme, image: parsed.toString() });
      setImageDraft("");
    } catch { /* Keep the current image when the URL is invalid. */ }
  }
  function applyEverywhere() {
    saveMap({ global: theme });
  }
  function resetPage() {
    const next = readThemes();
    delete next[key];
    saveMap(next);
    setImageDraft("");
  }
  function resetAll() { saveMap({}); setImageDraft(""); }
  function saveNamedTheme() {
    const name = themeName.trim();
    if (!name) return;
    const current = readThemes();
    saveMap({ ...current, custom: { ...(current.custom || {}), [name]: theme } });
    setThemeName("");
    setPreviewName(name);
  }
  function applyNamedTheme(name: string) {
    const saved = readThemes().custom?.[name];
    if (saved) save(saved);
  }

  return (
    <div className="page-personalization">
      <button type="button" className="personalization-trigger" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="personalization-panel">
        <span aria-hidden="true">✳</span> Customize
      </button>
      {open ? (
        <section className="personalization-panel" id="personalization-panel" aria-label="Workspace appearance settings">
          <header className="personalization-heading">
            <div><p className="eyebrow">MAKE IT YOURS</p><h2>Customize {pageLabel(key)}</h2></div>
            <button type="button" className="personalization-close" onClick={() => setOpen(false)} aria-label="Close customization">×</button>
          </header>
          <div className="personalization-group">
            <span className="personalization-label">Color themes</span>
            <div className="personalization-presets">
              {PRESETS.map((preset) => (
                <button key={preset.name} type="button" className="personalization-preset" onClick={() => choosePreset(preset)} aria-label={preset.name} title={preset.name}>
                  <span style={{ background: preset.background, borderColor: preset.accent }}><i style={{ background: preset.accent }} /></span>
                  <small>{preset.name}</small>
                </button>
              ))}
            </div>
          </div>
          {Object.keys(themes.custom || {}).length > 0 ? (
            <div className="personalization-group">
              <span className="personalization-label">Your saved themes</span>
              <div className="personalization-presets">
                {Object.entries(themes.custom || {}).map(([name, saved]) => (
                  <button key={name} type="button" className="personalization-preset" onClick={() => { applyNamedTheme(name); setPreviewName(name); }} title={`Apply ${name}`}>
                    <span style={{ background: saved.background, borderColor: saved.accent }}><i style={{ background: saved.accent }} /></span>
                    <small>{name}</small>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <div className="personalization-group">
            <span className="personalization-label">Build your own color palette</span>
            <p className="personalization-help">Choose any color or enter its exact HEX code. Every role can be customized independently.</p>
            <div className="personalization-fields">
              {([
                ["background", "Page background"],
                ["surface", "Cards & panels"],
                ["accent", "Accent / buttons"],
                ["text", "Main text"],
                ["muted", "Secondary text"],
                ["border", "Borders & dividers"],
              ] as const).map(([field, label]) => (
                <label className="personalization-color-field" key={field}>
                  <span>{label}</span>
                  <span className="personalization-color-controls">
                    <input aria-label={label + " color picker"} type="color" value={theme[field]} onChange={(event) => updateColor(field, event.target.value)} />
                    <input aria-label={label + " HEX value"} type="text" value={theme[field].toUpperCase()} maxLength={7} pattern="^#[0-9A-Fa-f]{6}$" onChange={(event) => updateColor(field, event.target.value)} />
                  </span>
                </label>
              ))}
            </div>
          </div>
          {hasLowContrast ? (
            <p className="personalization-contrast-warning" role="status">
              Contrast warning: your text colors may be difficult to read. Aim for at least 4.5:1 against both the page background and cards. Current ratios: {backgroundContrast.toFixed(1)}:1 and {surfaceContrast.toFixed(1)}:1.
            </p>
          ) : (
            <p className="personalization-contrast-ok" role="status">Text contrast meets the 4.5:1 guideline for normal-sized text on the page and cards.</p>
          )}
          <div className="personalization-group">
            <label className="personalization-label" htmlFor="personalization-style">Visual style</label>
            <select id="personalization-style" value={theme.style} onChange={(event) => save({ ...theme, style: event.target.value as ThemeStyle })}>
              <option value="minimal">Minimal & flat</option>
              <option value="soft">Soft depth</option>
              <option value="glass">Glass effect</option>
              <option value="3d">3D depth</option>
            </select>
          </div>
          <div className="personalization-range-grid">
            <label>Corner roundness <output>{theme.radius}px</output><input type="range" min="0" max="28" step="1" value={theme.radius} onChange={(event) => save({ ...theme, radius: Number(event.target.value) })} /></label>
            <label>Depth & shadows <output>{theme.depth}/5</output><input type="range" min="0" max="5" step="1" value={theme.depth} onChange={(event) => save({ ...theme, depth: Number(event.target.value) })} /></label>
          </div>
          <div className="personalization-group">
            <label className="personalization-label" htmlFor="personalization-image-file">Upload a background image</label>
            <input id="personalization-image-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => { void uploadBackgroundImage(event.target.files?.[0]); event.currentTarget.value = ""; }} disabled={imageUploading} />
            <p className="personalization-help">{imageUploading ? "Uploading image…" : "Choose an image from your device. It will be saved in Files and applied as this page’s background (5 MB max)."}</p>
            {imageError ? <p className="personalization-error" role="alert">{imageError}</p> : null}
            <label className="personalization-label" htmlFor="personalization-image">Or use a public image URL</label>
            <div className="personalization-image-row">
              <input id="personalization-image" type="url" placeholder="https://example.com/image.jpg" value={imageDraft} onChange={(event) => setImageDraft(event.target.value)} />
              <button type="button" onClick={applyImage}>Apply</button>
            </div>
            {theme.image ? <>
              <div className="personalization-image-actions"><span>Background image active</span><button type="button" onClick={() => save({ ...theme, image: "" })}>Remove image</button></div>
              <label className="personalization-image-strength">Image visibility <output>{100 - (theme.imageOverlay ?? 18)}%</output><input type="range" min="0" max="75" step="5" value={theme.imageOverlay ?? 18} onChange={(event) => save({ ...theme, imageOverlay: Number(event.target.value) })} /><small>Lower the overlay to make the image clearer. Increase it to soften the image behind text.</small></label>
            </> : null}
          </div>
          <div className="personalization-group">
            <label className="personalization-label" htmlFor="personalization-theme-name">Save this design</label>
            <div className="personalization-image-row">
              <input id="personalization-theme-name" type="text" maxLength={32} placeholder="Name your theme" value={themeName} onChange={(event) => setThemeName(event.target.value)} />
              <button type="button" onClick={saveNamedTheme} disabled={!themeName.trim()}>Save theme</button>
            </div>
            <p className="personalization-help">Saved themes stay in your account and can be applied to any page.</p>
          </div>
          <div className="personalization-preview" aria-label="Live appearance preview">
            <span className="personalization-label">Live preview{previewName ? ` · ${previewName}` : ""}</span>
            <div className="personalization-preview-card" style={{ background: theme.surface, color: theme.text, borderColor: theme.border, borderRadius: theme.radius, boxShadow: theme.depth ? `0 ${theme.depth * 2}px ${theme.depth * 8}px rgba(20,30,20,.16)` : "none" }}>
              <span style={{ color: theme.accent, fontWeight: 700 }}>Workspace</span>
              <strong>Design your space</strong>
              <small style={{ color: theme.muted }}>A preview of your colors, surfaces and depth.</small>
              <span className="personalization-preview-action" style={{ background: theme.accent, borderRadius: Math.max(4, theme.radius / 2), color: isDarkColor(theme.accent) ? "#fff" : "#172018" }}>Example action</span>
            </div>
          </div>
          <div className="personalization-actions">
            <button type="button" onClick={applyEverywhere}>Apply this theme to all pages</button>
            <button type="button" onClick={resetPage}>Reset this page</button>
            <button type="button" onClick={resetAll}>Reset all themes</button>
          </div>
          <footer className="personalization-footer"><span>{syncStatus === "loading" ? "Syncing…" : syncStatus === "synced" ? "Synced to your account" : "Saved on this device"}</span></footer>
        </section>
      ) : null}
    </div>
  );
}
