"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import LogoutButton from "../logout-button";

type Kind = "text" | "rect" | "circle" | "line" | "image";
type ElementItem = { id: string; type: Kind; x: number; y: number; width: number; height: number; text?: string; src?: string; color?: string; background?: string; fontSize?: number; rotation?: number };
type Page = { id: string; background: string; elements: ElementItem[] };
type Design = { id: number; title: string; workspace: number | null; workspace_name: string | null; format: string; width: number; height: number; pages: Page[]; version: number };
type Workspace = { id: number; name: string };
type LibraryAsset = { id: number; original_name: string; content_type: string; size: number; created_at: string };
type Drag = { id: string; mode: "move" | "resize"; startX: number; startY: number; x: number; y: number; width: number; height: number };

const formats = [
  { id: "a4-portrait", label: "A4 · Portrait", width: 794, height: 1123 },
  { id: "a4-landscape", label: "A4 · Landscape", width: 1123, height: 794 },
  { id: "presentation", label: "Presentation · 16:9", width: 1280, height: 720 },
  { id: "square", label: "Square · Social post", width: 1080, height: 1080 },
  { id: "social-story", label: "Story · 9:16", width: 1080, height: 1920 },
  { id: "poster", label: "Poster", width: 900, height: 1200 },
];
const swatches = ["#20251f", "#ffffff", "#7c8c70", "#e8c7bd", "#f3e6c8", "#dce8e5", "#dce1f0", "#e8d8ef"];
const templates = [{ id: "blank", label: "Blank canvas" }, { id: "event-flyer", label: "Event flyer" }, { id: "social-post", label: "Social media post" }, { id: "project-poster", label: "Project poster" }, { id: "cv", label: "Simple CV" }, { id: "cover", label: "Presentation cover" }];
function starterPage(template: string, width: number, height: number): Page {
  const t = (id: string, x: number, y: number, w: number, h: number, value: string, size: number, color = "#20251f"): ElementItem => ({ id, type: "text", x: width*x, y: height*y, width: width*w, height: height*h, text: value, fontSize: size*width/794, color });
  const r = (id: string, x: number, y: number, w: number, h: number, fill: string): ElementItem => ({ id, type: "rect", x: width*x, y: height*y, width: width*w, height: height*h, background: fill, color: fill });
  let background = "#ffffff"; let elements: ElementItem[] = [];
  if (template === "event-flyer") { background = "#f3e6c8"; elements = [r("panel",.06,.06,.88,.88,"#fffaf0"),t("eyebrow",.12,.13,.75,.05,"YOU'RE INVITED",20,"#7c8c70"),t("headline",.12,.25,.76,.2,"A DAY TO\nCONNECT",62),t("details",.12,.53,.72,.13,"WORKSHOPS · IDEAS · COMMUNITY",22,"#7c8c70"),t("date",.12,.72,.72,.1,"SATURDAY · 10:00 AM",30),t("footer",.12,.84,.72,.06,"VENUE / REGISTRATION DETAILS",16)]; }
  if (template === "social-post") { background = "#dce8e5"; elements = [r("panel",.07,.07,.86,.86,"#f9f7f1"),t("label",.14,.15,.72,.06,"A NOTE FOR OUR COMMUNITY",18,"#7c8c70"),t("headline",.14,.29,.72,.28,"BIG IDEAS\nSTART HERE.",66),t("body",.14,.67,.7,.12,"Share a thought. Start a conversation. Make something useful.",23),t("brand",.14,.84,.65,.05,"YOUR NAME / PROJECT",16)]; }
  if (template === "project-poster") { background = "#e8d8ef"; elements = [t("tag",.09,.09,.8,.06,"STUDENT PROJECT · 2026",18,"#7c8c70"),t("headline",.09,.2,.82,.22,"THE PROBLEM\nWE WANT TO SOLVE",52),r("accent",.09,.48,.82,.015,"#7c8c70"),t("summary",.09,.55,.8,.16,"What is happening? Who is affected? What can we test?",25),t("team",.09,.82,.8,.07,"TEAM · SCHOOL · CONTACT",18)]; }
  if (template === "cv") { background = "#ffffff"; elements = [r("side",0,0,.3,1,"#e9eee8"),t("name",.36,.08,.58,.1,"YOUR NAME",40),t("role",.36,.18,.58,.06,"STUDENT · ASPIRING PROFESSIONAL",16,"#7c8c70"),t("profile",.36,.31,.58,.14,"PROFILE\nWrite a short introduction about your interests and goals.",17),t("experience",.36,.51,.58,.17,"EXPERIENCE\nRole / project · Dates\nDescribe your contribution and impact.",17),t("education",.36,.72,.58,.12,"EDUCATION\nSchool · Qualification · Year",17),t("contact",.05,.12,.22,.2,"CONTACT\nEmail\nPhone\nCity",16),t("skills",.05,.42,.22,.22,"SKILLS\nCommunication\nResearch\nTeamwork",16),t("languages",.05,.73,.22,.15,"LANGUAGES\nLanguage · Level",16)]; }
  if (template === "cover") { background = "#20251f"; elements = [t("tag",.1,.14,.8,.06,"PRESENTATION / PROJECT",18,"#dce8e5"),t("title",.1,.32,.8,.22,"YOUR BIG\nIDEA",72,"#ffffff"),r("accent",.1,.63,.25,.012,"#7c8c70"),t("subtitle",.1,.7,.76,.1,"A clear subtitle that explains your topic.",24,"#ffffff"),t("author",.1,.86,.76,.05,"YOUR NAME · DATE",16,"#dce8e5")]; }
  return { id: crypto.randomUUID(), background, elements };
}

export default function DesignStudio() {
  const [documents, setDocuments] = useState<Design[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [libraryImages, setLibraryImages] = useState<LibraryAsset[]>([]);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [imagePickerLoading, setImagePickerLoading] = useState(false);
  const [imageUploadBusy, setImageUploadBusy] = useState(false);
  const [imagePickerError, setImagePickerError] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [active, setActive] = useState<Design | null>(null);
  const [title, setTitle] = useState("");
  const [pages, setPages] = useState<Page[]>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [newFormat, setNewFormat] = useState("a4-portrait");
  const [newTemplate, setNewTemplate] = useState("blank");
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const undoStackRef = useRef<Page[][]>([]);
  const redoStackRef = useRef<Page[][]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const page = pages[pageIndex];
  const selectedElement = useMemo(() => page?.elements.find(item => item.id === selected) || null, [page, selected]);

  async function load() {
    const [designResponse, workspaceResponse] = await Promise.all([fetch("/api/designs", { cache: "no-store" }), fetch("/api/workspaces", { cache: "no-store" })]);
    if (!designResponse.ok) throw new Error("Your designs could not be loaded.");
    setDocuments(await designResponse.json() as Design[]);
    if (workspaceResponse.ok) setWorkspaces(await workspaceResponse.json() as Workspace[]);
  }
  useEffect(() => { let alive = true; Promise.all([fetch("/api/designs", { cache: "no-store" }), fetch("/api/workspaces", { cache: "no-store" })]).then(async ([d, w]) => { if (!d.ok) throw new Error("Your designs could not be loaded."); const ds = await d.json() as Design[]; const ws = w.ok ? await w.json() as Workspace[] : []; if (alive) { setDocuments(ds); setWorkspaces(ws); } }).catch(e => { if (alive) setError(e instanceof Error ? e.message : "Design Studio could not be loaded."); }); return () => { alive = false; }; }, []);

  function rememberCurrent() {
    undoStackRef.current = [...undoStackRef.current.slice(-49), JSON.parse(JSON.stringify(pages)) as Page[]];
    redoStackRef.current = [];
    setCanUndo(true); setCanRedo(false);
  }
  function resetHistory() {
    undoStackRef.current = []; redoStackRef.current = [];
    setCanUndo(false); setCanRedo(false);
  }
  function markPages(next: Page[], record = true) {
    if (record) rememberCurrent();
    setPages(next); setDirty(true);
  }
  function updateElement(id: string, patch: Partial<ElementItem>, record = true) {
    markPages(pages.map((p, i) => i === pageIndex ? { ...p, elements: p.elements.map(el => el.id === id ? { ...el, ...patch } : el) } : p), record);
  }
  function undo() {
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    redoStackRef.current.push(JSON.parse(JSON.stringify(pages)) as Page[]);
    setPages(previous); setDirty(true); setCanUndo(undoStackRef.current.length > 0); setCanRedo(true); setSelected(null);
  }
  function redo() {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current.push(JSON.parse(JSON.stringify(pages)) as Page[]);
    setPages(next); setDirty(true); setCanUndo(true); setCanRedo(redoStackRef.current.length > 0); setSelected(null);
  }
  async function createDesign() {
    setBusy(true); setError(""); setMessage("");
    try {
      const format = formats.find(f => f.id === newFormat) || formats[0];
      const starter = starterPage(newTemplate, format.width, format.height);
      const response = await fetch("/api/designs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "Untitled design", format: newFormat, workspace: workspaceId || null, pages: [starter] }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Design could not be created.");
      await load(); setActive(data); setTitle(data.title); setPages(data.pages); resetHistory(); setPageIndex(0); setSelected(null); setDirty(false);
      setMessage(newTemplate === "blank" ? "Blank canvas created. Add text, shapes or images to begin." : `${templates.find(t => t.id === newTemplate)?.label || "Template"} created. Select an element to customize it.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Design creation failed."); } finally { setBusy(false); }
  }

  async function changeActiveFormat(formatId: string) {
    if (!active || formatId === active.format) return;
    const nextFormat = formats.find(item => item.id === formatId);
    if (!nextFormat) return;
    if (dirty && !window.confirm("Apply this new page format and keep your current design scaled to fit?")) return;
    const scaleX = nextFormat.width / active.width;
    const scaleY = nextFormat.height / active.height;
    const nextPages = pages.map(current => ({
      ...current,
      elements: current.elements.map(element => ({
        ...element,
        x: element.x * scaleX,
        y: element.y * scaleY,
        width: element.width * scaleX,
        height: element.height * scaleY,
        fontSize: element.fontSize ? element.fontSize * Math.sqrt(scaleX * scaleY) : element.fontSize,
      })),
    }));
    setPages(nextPages); setActive({ ...active, format: formatId, width: nextFormat.width, height: nextFormat.height });
    setDirty(true); setMessage(`Page format changed to ${nextFormat.label}. Save to keep this change.`);
    setSelected(null); resetHistory();
  }
  async function openDesign(item: Design) {
    if (dirty && !window.confirm("Discard unsaved changes and open another design?")) return;
    setBusy(true); setError("");
    try { const response = await fetch(`/api/designs/${item.id}`, { cache: "no-store" }); const data = await response.json(); if (!response.ok) throw new Error(data.detail || "Design could not be opened."); setActive(data); setTitle(data.title); setPages(data.pages); resetHistory(); setPageIndex(0); setSelected(null); setDirty(false); setMessage(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Design could not be opened."); } finally { setBusy(false); }
  }
  async function saveDesign() {
    if (!active) return; setBusy(true); setError(""); setMessage("");
    try { const response = await fetch(`/api/designs/${active.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, pages, format: active.format, expected_version: active.version }) }); const data = await response.json(); if (response.status === 409) throw new Error(data.detail || "This design has changed elsewhere. Reload before saving."); if (!response.ok) throw new Error(data.detail || "Design could not be saved."); setActive(data); setDirty(false); setMessage("Design saved."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Save failed."); } finally { setBusy(false); }
  }
  async function deleteDesign() {
    if (!active || !window.confirm("Delete this design permanently?")) return;
    const response = await fetch(`/api/designs/${active.id}`, { method: "DELETE" });
    if (!response.ok) { setError("Design could not be deleted."); return; }
    setActive(null); setPages([]); setTitle(""); setDirty(false); setSelected(null); await load();
  }
  function addElement(type: Kind) {
    if (!page) return;
    if (type === "image") {
      setImagePickerOpen(true); setImagePickerError(""); setImagePickerLoading(true);
      fetch("/api/files", { cache: "no-store" }).then(async response => {
        if (!response.ok) throw new Error("Your Files library could not be loaded.");
        const data = await response.json(); const items = (data.results ?? data) as LibraryAsset[];
        setLibraryImages(items.filter(item => item.content_type?.toLowerCase().startsWith("image/") || new RegExp("[.](png|jpe?g|gif|webp|svg)$", "i").test(item.original_name)));
      }).catch(error => setImagePickerError(error instanceof Error ? error.message : "Your Files library could not be loaded.")).finally(() => setImagePickerLoading(false));
      return;
    }
    const item: ElementItem = { id: crypto.randomUUID(), type, x: 100 + page.elements.length * 14, y: 100 + page.elements.length * 14, width: type === "text" ? 340 : type === "line" ? 260 : 220, height: type === "text" ? 90 : type === "line" ? 8 : 180, text: type === "text" ? "Your text here" : "", color: "#20251f", background: type === "text" || type === "line" ? "transparent" : "#dce8e5", fontSize: 44 };
    markPages(pages.map((p, i) => i === pageIndex ? { ...p, elements: [...p.elements, item] } : p)); setSelected(item.id);
  }
  async function uploadAndInsertImage(file: File) {
    if (!file.type.startsWith("image/") && !/\.(png|jpe?g|gif|webp|svg)$/i.test(file.name)) {
      setImagePickerError("Choose a PNG, JPG, GIF, WebP or SVG image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImagePickerError("Images must be 5 MB or smaller.");
      return;
    }
    setImageUploadBusy(true);
    setImagePickerError("");
    try {
      const form = new FormData();
      form.append("upload", file);
      const response = await fetch("/api/files", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.upload?.[0] || data.detail || "Image upload failed.");
      const asset = data as LibraryAsset;
      setLibraryImages(current => [asset, ...current.filter(item => item.id !== asset.id)]);
      insertLibraryImage(asset);
      setMessage("Image uploaded to Files and added to your design. Save your design to keep it.");
    } catch (err) {
      setImagePickerError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setImageUploadBusy(false);
    }
  }

  function insertLibraryImage(asset: LibraryAsset) {
    if (!page) return;
    const item: ElementItem = { id: crypto.randomUUID(), type: "image", x: 140, y: 130, width: 300, height: 220, src: "/api/files/" + asset.id + "/preview", color: "#ffffff" };
    markPages(pages.map((p, i) => i === pageIndex ? { ...p, elements: [...p.elements, item] } : p));
    setSelected(item.id); setImagePickerOpen(false);
  }
  function onStagePointerDown(event: React.PointerEvent<HTMLElement>, item: ElementItem, mode: "move" | "resize" = "move") {
    event.stopPropagation(); const rect = stageRef.current?.getBoundingClientRect(); if (!rect || !active) return;
    const scaleX = active.width / rect.width, scaleY = active.height / rect.height;
    rememberCurrent();
    dragRef.current = { id: item.id, mode, startX: event.clientX, startY: event.clientY, x: item.x, y: item.y, width: item.width, height: item.height };
    (event.currentTarget as HTMLDivElement).setPointerCapture(event.pointerId); setSelected(item.id);
    (stageRef.current as HTMLDivElement).dataset.scale = `${scaleX},${scaleY}`;
  }
  function moveStagePointer(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current; if (!drag || !active || !stageRef.current) return;
    const [sx, sy] = (stageRef.current.dataset.scale || "1,1").split(",").map(Number);
    const dx = (event.clientX - drag.startX) * sx, dy = (event.clientY - drag.startY) * sy;
    if (drag.mode === "move") updateElement(drag.id, { x: Math.max(0, Math.min(active.width - 20, drag.x + dx)), y: Math.max(0, Math.min(active.height - 20, drag.y + dy)) }, false);
    else updateElement(drag.id, { width: Math.max(30, Math.min(active.width - drag.x, drag.width + dx)), height: Math.max(30, Math.min(active.height - drag.y, drag.height + dy)) }, false);
  }
  function addPage() { const p: Page = { id: crypto.randomUUID(), background: "#ffffff", elements: [] }; markPages([...pages, p]); setPageIndex(pages.length); setSelected(null); }
  function duplicatePage() { if (!page) return; const copy: Page = { ...page, id: crypto.randomUUID(), elements: page.elements.map(el => ({ ...el, id: crypto.randomUUID() })) }; markPages([...pages, copy]); setPageIndex(pages.length); }
  function removePage() { if (pages.length <= 1) return; markPages(pages.filter((_, i) => i !== pageIndex)); setPageIndex(Math.max(0, pageIndex - 1)); setSelected(null); }
  function duplicateSelected() {
    if (!selected || !page) return;
    const original = page.elements.find(el => el.id === selected); if (!original) return;
    const copy = { ...original, id: crypto.randomUUID(), x: Math.min(active!.width - 20, original.x + 24), y: Math.min(active!.height - 20, original.y + 24) };
    markPages(pages.map((p, i) => i === pageIndex ? { ...p, elements: [...p.elements, copy] } : p)); setSelected(copy.id);
  }
  function moveLayer(direction: -1 | 1) {
    if (!selected || !page) return;
    const elements = [...page.elements]; const index = elements.findIndex(el => el.id === selected); const target = index + direction;
    if (index < 0 || target < 0 || target >= elements.length) return;
    [elements[index], elements[target]] = [elements[target], elements[index]];
    markPages(pages.map((p, i) => i === pageIndex ? { ...p, elements } : p));
  }
  function downloadSvg() {
    if (!active || !page) return;
    const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] || c));
    const nodes = page.elements.map(el => {
      const transform = `transform="rotate(${el.rotation || 0} ${el.x + el.width / 2} ${el.y + el.height / 2})"`;
      if (el.type === "text") return `<text x="${el.x}" y="${el.y + (el.fontSize || 44)}" fill="${esc(el.color || "#20251f")}" font-family="Arial,sans-serif" font-size="${el.fontSize || 44}" ${transform}>${esc(el.text || "")}</text>`;
      if (el.type === "image") return `<image href="${esc(el.src || "")}" x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" preserveAspectRatio="xMidYMid slice" />`;
      if (el.type === "line") return `<path d="M ${el.x} ${el.y} l ${el.width} 0" stroke="${esc(el.color || "#20251f")}" stroke-width="${el.height}" ${transform}/>`;
      if (el.type === "circle") return `<ellipse cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${esc(el.background || "#dce8e5")}" stroke="${esc(el.color || "none")}" ${transform}/>`;
      return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="8" fill="${esc(el.background || "#dce8e5")}" stroke="${esc(el.color || "none")}" ${transform}/>`;
    }).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${active.width}" height="${active.height}" viewBox="0 0 ${active.width} ${active.height}"><rect width="100%" height="100%" fill="${page.background}"/>${nodes}</svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `${title || "design"}-page-${pageIndex + 1}.svg`; link.click(); URL.revokeObjectURL(url);
  }
  function downloadPng() {
    if (!active || !page) return;
    const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] || c));
    const nodes = page.elements.map(el => {
      if (el.type === "text") return `<text x="${el.x}" y="${el.y + (el.fontSize || 44)}" fill="${esc(el.color || "#20251f")}" font-family="Arial,sans-serif" font-size="${el.fontSize || 44}">${esc(el.text || "")}</text>`;
      if (el.type === "image") return `<image href="${esc(el.src || "")}" x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" preserveAspectRatio="xMidYMid slice"/>`;
      if (el.type === "circle") return `<ellipse cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" rx="${el.width / 2}" ry="${el.height / 2}" fill="${esc(el.background || "#dce8e5")}"/>`;
      if (el.type === "line") return `<path d="M ${el.x} ${el.y} l ${el.width} 0" stroke="${esc(el.color || "#20251f")}" stroke-width="${el.height}"/>`;
      return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="8" fill="${esc(el.background || "#dce8e5")}"/>`;
    }).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${active.width}" height="${active.height}" viewBox="0 0 ${active.width} ${active.height}"><rect width="100%" height="100%" fill="${page.background}"/>${nodes}</svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" }); const url = URL.createObjectURL(blob); const image = new Image(); image.onload = () => { try { const canvas = document.createElement("canvas"); canvas.width = active.width; canvas.height = active.height; const ctx = canvas.getContext("2d"); if (ctx) { ctx.drawImage(image, 0, 0); const a = document.createElement("a"); a.download = `${title || "design"}-page-${pageIndex + 1}.png`; a.href = canvas.toDataURL("image/png"); a.click(); } } catch { setError("PNG export could not access an external image. Try SVG or print to PDF, or use an image host that permits export."); } finally { URL.revokeObjectURL(url); } }; image.onerror = () => { URL.revokeObjectURL(url); setError("PNG export failed. Try SVG or print to PDF."); }; image.src = url;
  }

  return <div className="workspace-app">
    <aside className="sidebar" aria-label="Workspace sidebar"><Link className="brand" href="/">CampusFlow<span>.</span></Link><div className="sidebar-label">YOUR SPACE</div><nav className="side-nav"><Link className="nav-link" href="/">⌂ Overview</Link><Link className="nav-link" href="/studio">✎ Student Studio</Link><Link className="nav-link active" href="/design">▧ Design Studio</Link><Link className="nav-link" href="/guide">? User guide</Link><Link className="nav-link" href="/ai">✧ AI providers</Link></nav><div className="sidebar-bottom"><div className="sidebar-label">DESIGN STUDIO</div><p className="sidebar-caption">Create posters, social posts, CVs and visual project materials.</p></div></aside>
    <main className="main-content"><header className="topbar"><div><p className="topbar-kicker">CREATE & COMMUNICATE</p><p className="topbar-title">Design Studio</p></div><LogoutButton /></header>
      <div className={active ? "studio-content design-fullscreen" : "studio-content"}><section className="studio-intro" style={active ? { display: "none" } : undefined}><div><p className="eyebrow">YOUR VISUAL WORKSPACE</p><h1>Make your ideas<br/><span>look like something.</span></h1><p>Start with a blank canvas, build your pages and export your work.</p></div><div className="studio-create design-create-panel">
          <div><label>1 · Choose a starting template</label><div className="design-template-grid">{templates.map(t => <button type="button" key={t.id} className={newTemplate === t.id ? "design-choice-card active" : "design-choice-card"} aria-pressed={newTemplate === t.id} onClick={() => setNewTemplate(t.id)}><strong>{t.label}</strong><small>{t.id === "blank" ? "Start with an empty page." : t.id === "event-flyer" ? "A ready-made event announcement." : t.id === "social-post" ? "A square post for social media." : t.id === "project-poster" ? "Present a project and its impact." : t.id === "cv" ? "A simple, editable student CV." : "A title page for a presentation."}</small><span>{newTemplate === t.id ? "Selected" : "Choose template"}</span></button>)}</div><p className="studio-muted">Tap a card to select a template. The preview updates below; the editable design opens when you press “Create selected design”.</p></div>
          <div className="design-selection-preview design-selection-preview-clickable" role="button" tabIndex={0} aria-label="Open the selected template in the full-screen editor" onClick={() => void createDesign()} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); void createDesign(); } }} aria-live="polite">
            <div className="design-selection-preview-heading"><strong>Preview: {templates.find(t => t.id === newTemplate)?.label}</strong><span>{formats.find(f => f.id === newFormat)?.label} · {formats.find(f => f.id === newFormat)?.width} × {formats.find(f => f.id === newFormat)?.height}</span></div>
            <div className={"design-template-mini design-mini-" + newTemplate} style={{ aspectRatio: String(formats.find(f => f.id === newFormat)?.width) + "/" + String(formats.find(f => f.id === newFormat)?.height) }}>
              <small>{newTemplate === "event-flyer" ? "EVENT INVITATION" : newTemplate === "social-post" ? "A NOTE FOR OUR COMMUNITY" : newTemplate === "project-poster" ? "STUDENT PROJECT" : newTemplate === "cv" ? "YOUR NAME" : newTemplate === "cover" ? "PRESENTATION / PROJECT" : "BLANK CANVAS"}</small>
              <strong>{newTemplate === "event-flyer" ? "A DAY TO CONNECT" : newTemplate === "social-post" ? "BIG IDEAS START HERE." : newTemplate === "project-poster" ? "THE PROBLEM WE WANT TO SOLVE" : newTemplate === "cv" ? "Student CV" : newTemplate === "cover" ? "YOUR BIG IDEA" : "Start with your own idea"}</strong>
              <span>{newTemplate === "blank" ? "Add text, shapes and images." : "Editable starter layout · Customize every element"}</span>
            </div>
            <p className="studio-muted">Choosing a template or size selects it. Press “Create selected design” below to open the editable canvas.</p>
          </div>
          <div><label>2 · Choose your page format</label><div className="design-format-grid">{formats.map(f => <button type="button" key={f.id} className={newFormat === f.id ? "design-format-choice active" : "design-format-choice"} aria-pressed={newFormat === f.id} onClick={() => setNewFormat(f.id)}><strong>{f.label}</strong><small>{f.width} × {f.height}</small></button>)}</div></div>
          <div className="design-create-footer"><label htmlFor="design-workspace">3 · Save in</label><select id="design-workspace" value={workspaceId} onChange={e => setWorkspaceId(e.target.value)}><option value="">My personal space</option>{workspaces.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}</select><p className="studio-muted" aria-live="polite">Selected: <strong>{templates.find(t => t.id === newTemplate)?.label}</strong> · {formats.find(f => f.id === newFormat)?.label}. Choose a template and format, then create your canvas.</p><button onClick={() => void createDesign()} disabled={busy}>{busy ? "Creating…" : "Create selected design →"}</button></div>
        </div></section>
      <div className="design-layout" style={active ? { gridTemplateColumns: "minmax(0, 1fr)" } : undefined}><aside className="design-library" style={active ? { display: "none" } : undefined}><h2>Your designs</h2>{documents.length ? documents.map(item => <button key={item.id} className={active?.id === item.id ? "studio-board-choice active" : "studio-board-choice"} onClick={() => void openDesign(item)}><strong>{item.title}</strong><small>{item.workspace_name || "Personal design"} · {item.format}</small></button>) : <p className="studio-muted">No designs yet. Create your first one.</p>}</aside>
      <section className="design-workspace">{active && page ? <>
        {imagePickerOpen ? <div className="files-preview-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setImagePickerOpen(false); }}><section className="files-preview-dialog" role="dialog" aria-modal="true" aria-label="Choose an image from Files"><header><div><p className="eyebrow">YOUR RESOURCE LIBRARY</p><h2>Choose an image</h2></div><button type="button" className="box-delete-button" onClick={() => setImagePickerOpen(false)}>Close</button></header><p className="studio-muted">Choose an image already in Files, or upload one here. The uploaded image is also saved in your Files library.</p><label className="design-upload-inline"><span>{imageUploadBusy ? "Uploading image…" : "Upload an image (PNG, JPG, GIF, WebP or SVG · max 5 MB)"}</span><input type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml" disabled={imageUploadBusy} onChange={event => { const file = event.target.files?.[0]; if (file) void uploadAndInsertImage(file); event.currentTarget.value = ""; }}/></label>{imagePickerLoading ? <p>Loading images…</p> : imagePickerError ? <p className="form-error">{imagePickerError}</p> : libraryImages.length ? <div className="design-image-picker">{libraryImages.map(asset => <button type="button" key={asset.id} onClick={() => insertLibraryImage(asset)}><img src={"/api/files/" + asset.id + "/preview"} alt="" /><span>{asset.original_name}</span></button>)}</div> : <div className="boxes-empty"><h3>No supported images found.</h3><p>Upload a PNG, JPG, GIF, WebP or SVG in Files, then return here.</p><Link className="box-open-button" href="/files">Open Files library</Link></div>}</section></div> : null}
        <div className="design-topbar">{active ? <button type="button" className="design-export-button" onClick={() => { if (dirty && !window.confirm("Leave the editor and discard your unsaved changes? Save first if you want to keep them.")) return; setActive(null); setSelected(null); }}>← All designs</button> : null}<input aria-label="Design title" value={title} onChange={e => { setTitle(e.target.value); setDirty(true); }} maxLength={140}/><span className={dirty ? "studio-unsaved" : "studio-saved"}>{dirty ? "Unsaved changes" : "Saved"}</span><button className="design-export-button" onClick={undo} disabled={!canUndo} title="Undo (Ctrl/Cmd + Z)">Undo</button><button className="design-export-button" onClick={redo} disabled={!canRedo} title="Redo (Ctrl/Cmd + Shift + Z)">Redo</button><button className="studio-save" onClick={saveDesign} disabled={busy || !dirty}>{busy ? "Saving…" : "Save"}</button><button className="design-export-button" onClick={downloadPng}>PNG</button><button className="design-export-button" onClick={downloadSvg}>SVG</button><button className="design-export-button" onClick={() => window.print()}>Print / PDF</button></div>
        <div className="design-toolbar"><span>ADD</span><button onClick={() => addElement("text")}>T Text</button><button onClick={() => addElement("rect")}>□ Shape</button><button onClick={() => addElement("circle")}>○ Circle</button><button onClick={() => addElement("line")}>／ Line</button><button onClick={() => addElement("image")}>▧ Choose image from Files</button><span className="design-toolbar-spacer"/><button onClick={duplicateSelected} disabled={!selected}>Duplicate element</button><button onClick={() => moveLayer(1)} disabled={!selected}>Bring forward</button><button onClick={() => moveLayer(-1)} disabled={!selected}>Send backward</button><button onClick={() => { if (selected) { markPages(pages.map((p, i) => i === pageIndex ? { ...p, elements: p.elements.filter(el => el.id !== selected) } : p)); setSelected(null); } }} disabled={!selected}>Delete selected</button><button onClick={deleteDesign}>Delete design</button></div>
        <div className="design-canvas-area"><div className="design-stage" ref={stageRef} style={{ width: "min(100%, 820px)", aspectRatio: `${active.width}/${active.height}`, background: page.background }} onPointerDown={() => setSelected(null)} onPointerMove={moveStagePointer} onPointerUp={() => { dragRef.current = null; }} onPointerCancel={() => { dragRef.current = null; }}>
          {page.elements.map(el => <div key={el.id} className={selected === el.id ? "design-element selected" : "design-element"} style={{ left: `${el.x / active.width * 100}%`, top: `${el.y / active.height * 100}%`, width: `${el.width / active.width * 100}%`, height: `${el.height / active.height * 100}%`, transform: `rotate(${el.rotation || 0}deg)`, color: el.color || "#20251f", background: el.type === "text" || el.type === "line" || el.type === "image" ? "transparent" : el.background || "#dce8e5", fontSize: `clamp(10px, ${(el.fontSize || 44) / active.width * 100}cqw, 100px)` }} onPointerDown={e => onStagePointerDown(e, el)}>{el.type === "text" ? <span>{el.text}</span> : el.type === "image" ? <img src={el.src} alt="" draggable={false}/> : el.type === "line" ? <div className="design-line" style={{ background: el.color || "#20251f" }}/> : null}{selected === el.id ? <button className="design-resize" aria-label="Resize element" onPointerDown={e => onStagePointerDown(e, el, "resize")}/> : null}</div>)}
          {!page.elements.length ? <div className="design-empty">Choose a tool above to start designing</div> : null}
        </div></div>
        <div className="design-format-below"><label className="design-format-control">Page format <select aria-label="Change page format" value={active.format} onChange={e => void changeActiveFormat(e.target.value)}>{formats.map(format => <option key={format.id} value={format.id}>{format.label}</option>)}</select></label><span>Change the page size at any time; your current elements are scaled to fit.</span></div>
        <div className="design-page-controls"><span>Page {pageIndex + 1} of {pages.length}</span><button onClick={addPage}>＋ Add page</button><button onClick={duplicatePage}>Duplicate page</button><button onClick={removePage} disabled={pages.length <= 1}>Delete page</button><div className="design-page-list">{pages.map((p, i) => <button key={p.id} className={i === pageIndex ? "active" : ""} onClick={() => { setPageIndex(i); setSelected(null); }}>{i + 1}</button>)}</div></div>
        <section className="design-properties"><div><strong>Page background</strong><div className="design-swatches">{swatches.map(c => <button key={c} aria-label={`Set background ${c}`} style={{ background: c }} onClick={() => markPages(pages.map((p, i) => i === pageIndex ? { ...p, background: c } : p))}/>)}</div></div>{selectedElement ? <div className="design-property-fields"><strong>Selected {selectedElement.type}</strong>{selectedElement.type === "text" ? <label>Text<textarea rows={2} value={selectedElement.text || ""} onChange={e => updateElement(selectedElement.id, { text: e.target.value })}/></label> : null}<label>Color<input type="color" value={selectedElement.color || "#20251f"} onChange={e => updateElement(selectedElement.id, { color: e.target.value })}/></label>{selectedElement.type !== "text" && selectedElement.type !== "line" && selectedElement.type !== "image" ? <label>Fill<input type="color" value={selectedElement.background || "#dce8e5"} onChange={e => updateElement(selectedElement.id, { background: e.target.value })}/></label> : null}{selectedElement.type === "text" ? <label>Font size<input type="range" min="16" max="120" value={selectedElement.fontSize || 44} onChange={e => updateElement(selectedElement.id, { fontSize: Number(e.target.value) })}/></label> : null}<label>Rotation<input type="range" min="-180" max="180" value={selectedElement.rotation || 0} onChange={e => updateElement(selectedElement.id, { rotation: Number(e.target.value) })}/></label></div> : <p className="studio-muted">Select an element to edit its properties. Drag to move; use the corner handle to resize.</p>}</section>
      </> : <div className="design-welcome"><h2>Your canvas is waiting.</h2><p>Create a new design or open one from your library.</p></div>}</section></div>
      {active && pages.length ? <div className="design-print-pages">{pages.map((p, index) => <div className="design-print-page" key={p.id} style={{ aspectRatio: `${active.width}/${active.height}`, background: p.background }}><div className="design-print-label">Page {index + 1}</div>{p.elements.map(el => <div key={el.id} style={{ position: "absolute", left: `${el.x / active.width * 100}%`, top: `${el.y / active.height * 100}%`, width: `${el.width / active.width * 100}%`, height: `${el.height / active.height * 100}%`, color: el.color || "#20251f", background: el.type === "text" || el.type === "line" || el.type === "image" ? "transparent" : el.background || "#dce8e5", fontSize: `${(el.fontSize || 44) / active.width * 100}cqw`, whiteSpace: "pre-wrap", overflow: "hidden" }}>{el.type === "text" ? el.text : el.type === "image" ? <img src={el.src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }}/> : el.type === "line" ? <div style={{ height: "100%", background: el.color || "#20251f" }}/> : el.type === "circle" ? <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: el.background || "#dce8e5" }}/> : null}</div>)}</div>)}</div> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}{message ? <p className="form-success" role="status">{message}</p> : null}
      </div>
    </main>
  </div>;
}
