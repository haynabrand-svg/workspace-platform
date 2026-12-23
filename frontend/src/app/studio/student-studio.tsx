"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import LogoutButton from "../logout-button";

type BoardItem = { id: string; type: "note" | "text" | "rect" | "circle" | "line"; x: number; y: number; width: number; height: number; text?: string; color?: string };
type Slide = { id: string; title: string; body: string; notes: string };
type Board = { id: number; title: string; workspace: number | null; workspace_name: string | null; content: { items: BoardItem[] }; slides: Slide[]; version: number; updated_at: string };
type Workspace = { id: number; name: string; role: string };

const palette = ["#fff0b8", "#dcebd8", "#e6e3f5", "#f7dfdf", "#e1edf2"];

export default function StudentStudio() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [active, setActive] = useState<Board | null>(null);
  const [items, setItems] = useState<BoardItem[]>([]);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [activeSlideId, setActiveSlideId] = useState<string | null>(null);
  const [studioMode, setStudioMode] = useState<"board" | "presentation">("board");
  const [title, setTitle] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const activeItem = useMemo(() => items.find(item => item.id === selected) || null, [items, selected]);

  const loadBoards = useCallback(async () => {
    const [boardResponse, workspaceResponse] = await Promise.all([fetch("/api/studio/boards", { cache: "no-store" }), fetch("/api/workspaces", { cache: "no-store" })]);
    if (!boardResponse.ok) throw new Error("Tes tableaux could not be loaded.");
    const boardData = await boardResponse.json() as Board[];
    setBoards(boardData);
    if (workspaceResponse.ok) setWorkspaces(await workspaceResponse.json() as Workspace[]);
    return boardData;
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      fetch("/api/studio/boards", { cache: "no-store" }),
      fetch("/api/workspaces", { cache: "no-store" }),
    ]).then(async ([boardResponse, workspaceResponse]) => {
      if (!boardResponse.ok) throw new Error("Tes tableaux could not be loaded.");
      const boardData = await boardResponse.json() as Board[];
      const workspaceData = workspaceResponse.ok ? await workspaceResponse.json() as Workspace[] : [];
      if (!mounted) return;
      setBoards(boardData);
      setWorkspaces(workspaceData);
    }).catch(err => { if (mounted) setError(err instanceof Error ? err.message : "Studio étudiant could not be loaded."); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!active) return;
    const boardId = active.id;
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/studio/boards/${boardId}`, { cache: "no-store" });
        if (!response.ok) return;
        const latest = await response.json() as Board;
        if (latest.version === active.version) return;
        if (dirty) {
          setMessage("A teammate has saved a newer version. Save is paused to protect your edits; reload the board to merge their changes.");
          return;
        }
        setActive(latest);
        setTitle(latest.title);
        setItems(latest.content?.items || []);
        setSlides(latest.slides || []);
        setActiveSlideId(latest.slides?.[0]?.id || null);
        setSelected(null);
        setMessage("Board updated with the latest changes from your Workspace.");
      } catch {
        // A temporary polling failure should not interrupt editing.
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [active, dirty]);

  async function openBoard(board: Board) {
    if (dirty && !window.confirm("You have unsaved changes. Discard them and open another board?")) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/studio/boards/${board.id}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "This board could not be opened.");
      setActive(data); setTitle(data.title); setItems(data.content?.items || []); setSlides(data.slides || []); setActiveSlideId(data.slides?.[0]?.id || null); setSelected(null); setStudioMode("board"); setDirty(false); setMessage("");
    } catch (err) { setError(err instanceof Error ? err.message : "Board unavailable."); }
    finally { setBusy(false); }
  }

  async function createBoard() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/studio/boards", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Untitled board", workspace: workspaceId || null }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "The board could not be created.");
      await loadBoards(); setActive(data); setTitle(data.title); setItems([]); setSlides(data.slides || []); setActiveSlideId(null); setStudioMode("board"); setDirty(false); setSelected(null); setMessage("Nouveau tableau created.");
    } catch (err) { setError(err instanceof Error ? err.message : "Board creation failed."); }
    finally { setBusy(false); }
  }

  function addItem(type: BoardItem["type"]) {
    if (!active) { setError("Create or open a board first."); return; }
    const id = crypto.randomUUID();
    const item: BoardItem = { id, type, x: 150 + (items.length % 5) * 24, y: 110 + (items.length % 5) * 22, width: type === "line" ? 190 : type === "circle" ? 110 : type === "text" ? 260 : 190, height: type === "line" ? 4 : type === "circle" ? 110 : type === "text" ? 56 : type === "note" ? 135 : 110, text: type === "note" ? "Write an idea…" : type === "text" ? "Add a heading" : "", color: palette[items.length % palette.length] };
    setItems(current => [...current, item]); setSelected(id); setDirty(true);
  }

  function point(event: React.PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * 1000 / rect.width, y: (event.clientY - rect.top) * 650 / rect.height };
  }

  function startDrag(event: React.PointerEvent<SVGElement>, item: BoardItem) {
    event.stopPropagation();
    const p = point(event as unknown as React.PointerEvent<SVGSVGElement>);
    dragRef.current = { id: item.id, dx: p.x - item.x, dy: p.y - item.y };
    setSelected(item.id);
    (event.currentTarget as SVGElement).setPointerCapture?.(event.pointerId);
  }

  function movePointer(event: React.PointerEvent<SVGSVGElement>) {
    if (!dragRef.current) return;
    const p = point(event);
    const drag = dragRef.current;
    setItems(current => current.map(item => item.id === drag.id ? { ...item, x: Math.max(0, Math.min(1000 - item.width, p.x - drag.dx)), y: Math.max(0, Math.min(650 - item.height, p.y - drag.dy)) } : item));
    setDirty(true);
  }

  async function saveBoard() {
    if (!active) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/studio/boards/${active.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title, content: { items }, slides, expected_version: active.version }) });
      const data = await response.json();
      if (response.status === 409) {
        setMessage("Someone else saved a newer version. Reload this board before making another save.");
        throw new Error(data.detail || "This board changed in another session.");
      }
      if (!response.ok) throw new Error(data.detail || "Your changes could not be saved.");
      setActive(data); setSlides(data.slides || []); setDirty(false); setMessage("All changes saved."); await loadBoards();
    } catch (err) { setError(err instanceof Error ? err.message : "Save failed."); }
    finally { setBusy(false); }
  }

  async function removeBoard() {
    if (!active || !window.confirm("Delete this board permanently?")) return;
    const response = await fetch(`/api/studio/boards/${active.id}`, { method: "DELETE" });
    if (!response.ok) { setError("This board could not be deleted."); return; }
    setActive(null); setItems([]); setSlides([]); setTitle(""); setDirty(false); setSelected(null); await loadBoards();
  }

  function updateSelected(patch: Partial<BoardItem>) {
    if (!selected) return;
    setItems(current => current.map(item => item.id === selected ? { ...item, ...patch } : item)); setDirty(true);
  }

  return <div className="workspace-app">
    <aside className="sidebar" aria-label="Workspace sidebar">
      <Link className="brand" href="/">Campus Flow<span>.</span></Link>
      <div className="sidebar-label">YOUR SPACE</div>
      <nav className="side-nav">
        <Link className="nav-link" href="/">⌂ Overview</Link>
        <Link className="nav-link" href="/projects">◷ Projects</Link>
        <Link className="nav-link" href="/workspaces">◎ Espaces partagés</Link>
        <Link className="nav-link active" href="/studio">✎ Studio étudiant</Link>\n        <Link className="nav-link" href="/design">▧ Studio de création</Link>\n        <Link className="nav-link" href="/ai">✧ Fournisseurs IA</Link>
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-label">STUDIO</div><p className="sidebar-caption">A space to sketch, map and develop ideas.</p></div>
    </aside>
    <main className="main-content studio-main">
      <header className="topbar"><div><p className="topbar-kicker">CREATE & THINK</p><p className="topbar-title">Studio étudiant</p></div><LogoutButton /></header>
      <div className={active ? "studio-content studio-fullscreen" : "studio-content"}>
        <section className="studio-intro" style={active ? { display: "none" } : undefined}><div><p className="eyebrow">TON ESPACE CRÉATIF</p><h1>Imagine. Organise.<br/><span>Donne forme à tes idées.</span></h1><p>Crée des notes visuelles, des schémas et des premières idées de projet. Les tableaux sont enregistrés dans ton espace personnel ou dans un espace partagé.</p></div><div className="studio-create"><label htmlFor="studio-workspace">Enregistrer le tableau dans</label><select id="studio-workspace" value={workspaceId} onChange={e => setWorkspaceId(e.target.value)}><option value="">Mon espace personnel</option>{workspaces.map(workspace => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}</select><button onClick={createBoard} disabled={busy}>＋ Nouveau tableau</button></div></section>
        <div className="studio-layout" style={active ? { gridTemplateColumns: "minmax(0, 1fr)" } : undefined}>
          <aside className="studio-board-list" style={active ? { display: "none" } : undefined}><h2>Tes tableaux</h2>{boards.length ? boards.map(board => <button key={board.id} className={active?.id === board.id ? "studio-board-choice active" : "studio-board-choice"} onClick={() => void openBoard(board)}><strong>{board.title}</strong><small>{board.workspace_name || "Personal board"}</small></button>) : <p className="studio-muted">Aucun tableau pour le moment. Crée ton premier tableau.</p>}</aside>
          <section className="studio-editor">
            {active ? <>
              <div className="studio-editor-head">{active ? <button type="button" className="design-export-button" onClick={() => { if (dirty && !window.confirm("Leave the editor and discard your unsaved changes? Save first if you want to keep them.")) return; setActive(null); setSelected(null); }}>← Tous les tableaux</button> : null}<input aria-label="Board title" value={title} maxLength={140} onChange={e => { setTitle(e.target.value); setDirty(true); }} /><div><span className={dirty ? "studio-unsaved" : "studio-saved"}>{dirty ? "Modifications non enregistrées" : "Enregistré"}</span><button className="studio-save" onClick={saveBoard} disabled={busy || !dirty}>{busy ? "Saving…" : "Enregistrer le tableau"}</button></div></div>
              <div className="studio-mode-tabs"><button className={studioMode === "board" ? "active" : ""} onClick={() => setStudioMode("board")}>Tableau blanc</button><button className={studioMode === "presentation" ? "active" : ""} onClick={() => { setStudioMode("presentation"); if (!slides.length) { const first = { id: crypto.randomUUID(), title: "Title slide", body: "Introduce your idea…", notes: "" }; setSlides([first]); setActiveSlideId(first.id); setDirty(true); } }}>Présentation</button></div>
              {studioMode === "board" ? <>
              <div className="studio-toolbar"><span>AJOUTER AU TABLEAU</span><button onClick={() => addItem("note")}>▤ Note</button><button onClick={() => addItem("text")}>T Text</button><button onClick={() => addItem("rect")}>□ Rectangle</button><button onClick={() => addItem("circle")}>○ Circle</button><button onClick={() => addItem("line")}>／ Connecteur</button>{selected && <button className="studio-delete-item" onClick={() => { setItems(current => current.filter(item => item.id !== selected)); setSelected(null); setDirty(true); }}>Supprimer la sélection</button>}</div>
              <div className="studio-canvas-wrap"><svg ref={svgRef} viewBox="0 0 1000 650" className="studio-canvas" role="img" aria-label="Editable visual board" onPointerMove={movePointer} onPointerUp={() => { dragRef.current = null; }} onPointerLeave={() => { dragRef.current = null; }} onPointerDown={() => setSelected(null)}>
                <defs><pattern id="studio-dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1" fill="#dfe4da"/></pattern></defs><rect width="1000" height="650" fill="url(#studio-dots)"/>
                {items.map(item => <g key={item.id} onPointerDown={event => startDrag(event, item)} className="studio-canvas-object" style={{ cursor: "grab" }}>
                  {item.type === "note" && <><rect x={item.x} y={item.y} width={item.width} height={item.height} rx="5" fill={item.color || "#fff0b8"} stroke={selected === item.id ? "#687d5d" : "#e8dcae"} strokeWidth={selected === item.id ? 3 : 1}/><foreignObject x={item.x+12} y={item.y+10} width={item.width-24} height={item.height-20}><div contentEditable suppressContentEditableWarning onBlur={e => updateSelected({ text: e.currentTarget.textContent || "" })} className="studio-note-text">{item.text}</div></foreignObject></>}
                  {item.type === "text" && <><rect x={item.x} y={item.y} width={item.width} height={item.height} rx="4" fill={selected === item.id ? "#eef2e9" : "transparent"} stroke={selected === item.id ? "#9ba991" : "transparent"}/><foreignObject x={item.x+8} y={item.y+4} width={item.width-16} height={item.height-8}><div contentEditable suppressContentEditableWarning onBlur={e => updateSelected({ text: e.currentTarget.textContent || "" })} className="studio-heading-text">{item.text}</div></foreignObject></>}
                  {item.type === "rect" && <rect x={item.x} y={item.y} width={item.width} height={item.height} rx="8" fill="white" fillOpacity=".75" stroke={selected === item.id ? "#687d5d" : "#9ba991"} strokeWidth={selected === item.id ? 4 : 2}/>}
                  {item.type === "circle" && <circle cx={item.x+item.width/2} cy={item.y+item.height/2} r={item.width/2} fill="#e6edf0" fillOpacity=".8" stroke={selected === item.id ? "#687d5d" : "#8ba1a8"} strokeWidth={selected === item.id ? 4 : 2}/>}
                  {item.type === "line" && <line x1={item.x} y1={item.y} x2={item.x+item.width} y2={item.y+item.height} stroke="#7c8c70" strokeWidth="4" strokeLinecap="round"/>}
                  {selected === item.id && <rect x={item.x-5} y={item.y-5} width={item.width+10} height={item.height+10} fill="none" stroke="#687d5d" strokeDasharray="5 5" pointerEvents="none"/>}
                </g>)}
                {!items.length && <text x="500" y="320" textAnchor="middle" fill="#a1a99a" fontSize="22">Choose a tool above to start creating</text>}
              </svg></div>
              {activeItem && <div className="studio-selection"><span>Selected: {activeItem.type}</span>{activeItem.type !== "line" && activeItem.type !== "rect" && activeItem.type !== "circle" && <input aria-label="Selected text" value={activeItem.text || ""} onChange={e => updateSelected({ text: e.target.value })} placeholder="Edit selected text"/>}<label>Colour <select value={activeItem.color || "#fff0b8"} onChange={e => updateSelected({ color: e.target.value })}>{palette.map(color => <option key={color} value={color}>{color}</option>)}</select></label></div>}
              </> : <section className="studio-presentation">
                <div className="studio-slide-sidebar"><div className="studio-slide-sidebar-head"><strong>Slides · {slides.length}</strong><button onClick={() => { const slide = { id: crypto.randomUUID(), title: "New slide", body: "Add your key points…", notes: "" }; setSlides(current => [...current, slide]); setActiveSlideId(slide.id); setDirty(true); }}>＋ Add</button></div>
                  {slides.map((slide, index) => <button key={slide.id} className={slide.id === activeSlideId ? "studio-slide-thumb active" : "studio-slide-thumb"} onClick={() => setActiveSlideId(slide.id)}><span>{index + 1}</span><strong>{slide.title || "Untitled slide"}</strong><small>{slide.body.slice(0, 65) || "Empty slide"}</small></button>)}
                </div>
                <div className="studio-slide-workarea">
                  {slides.find(slide => slide.id === activeSlideId) ? (() => { const slide = slides.find(item => item.id === activeSlideId)!; return <>
                    <div className="studio-slide-preview"><span>SLIDE {slides.findIndex(item => item.id === activeSlideId) + 1}</span><h2>{slide.title || "Untitled slide"}</h2><p>{slide.body}</p></div>
                    <div className="studio-slide-fields"><label>Slide title<input value={slide.title} maxLength={180} onChange={event => { setSlides(current => current.map(item => item.id === slide.id ? { ...item, title: event.target.value } : item)); setDirty(true); }}/></label><label>Main content<textarea rows={7} value={slide.body} onChange={event => { setSlides(current => current.map(item => item.id === slide.id ? { ...item, body: event.target.value } : item)); setDirty(true); }} placeholder="Write the key ideas for this slide…"/></label><label>Speaker notes<textarea rows={3} value={slide.notes} onChange={event => { setSlides(current => current.map(item => item.id === slide.id ? { ...item, notes: event.target.value } : item)); setDirty(true); }} placeholder="Private notes for the presenter…"/></label><button className="studio-delete-item" onClick={() => { const next = slides.filter(item => item.id !== slide.id); setSlides(next); setActiveSlideId(next[0]?.id || null); setDirty(true); }}>Delete slide</button></div>
                  </>; })() : <p className="studio-muted">Add a slide to start your presentation.</p>}
                  <div className="studio-presentation-actions"><button onClick={() => window.print()}>Print / Save as PDF</button><span>Use your browser’s print dialog and choose “Save as PDF”.</span></div>
                </div>
                <div className="studio-print-deck">{slides.map((slide, index) => <article className="studio-print-slide" key={slide.id}><small>SLIDE {index + 1}</small><h1>{slide.title}</h1><p>{slide.body}</p></article>)}</div>
              </section>}
              <div className="studio-editor-foot"><span>{items.length} objects · {active.workspace_name || "Private to you"}</span><button onClick={removeBoard}>Delete board</button></div>
            </> : <div className="studio-empty"><div className="studio-empty-mark">✳</div><h2>Start with a blank board</h2><p>Create a personal board or choose a shared Workspace above. Add sticky notes, text, shapes and connectors, then save your work.</p><button onClick={createBoard} disabled={busy}>Create your first board</button></div>}
            {message && <p className="studio-feedback">{message}</p>}{error && <p className="studio-error" role="alert">{error}</p>}
          </section>
        </div>
        <p className="studio-disclaimer">Prototype note: boards are saved persistently. Editing is not yet live-synced between collaborators; members with access can open and save changes, one save at a time.</p>
      </div>
    </main>
  </div>;
}
