"use client";

import { useCallback, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useSyncedPreference } from "@/lib/use-synced-preference";

type Panel = { id: string; label: string; content: ReactNode };
type Preferences = { order: string[]; hidden: string[] };
const STORAGE_KEY = "workspace-overview-layout";
const CHANGE_EVENT = "workspace-overview-layout-change";

function readPreferences(): Preferences | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) as Preferences : null;
  } catch {
    return null;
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

export default function OverviewCustomizer({ panels }: { panels: Panel[] }) {
  const [open, setOpen] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragTargetId, setDragTargetId] = useState<string | null>(null);
  const { savePreference, resetPreference, syncStatus } = useSyncedPreference(STORAGE_KEY, CHANGE_EVENT);
  const getSnapshot = useCallback(() => window.localStorage.getItem(STORAGE_KEY) || "", []);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => "");
  const saved = useMemo(() => {
    try { return raw ? JSON.parse(raw) as Preferences : null; }
    catch { return null; }
  }, [raw]);
  const ids = panels.map((panel) => panel.id);
  const legacyOrder = saved?.order?.map((id) => {
    if (id === "recent-content") return "recent-boxes";
    if (id === "stats") return "stat-boxes";
    if (id === "modules") return "module-files";
    return id;
  }) || [];
  const order = legacyOrder.filter((id) => ids.includes(id));
  const orderedPanels = [...order, ...ids.filter((id) => !order.includes(id))]
    .map((id) => panels.find((panel) => panel.id === id)!)
    .filter(Boolean);
  const legacyHidden = [
    ...(saved?.hidden?.includes("recent-content") ? ["recent-boxes", "recent-notes", "recent-pages", "activity"] : []),
    ...(saved?.hidden?.includes("stats") ? ["stat-boxes", "stat-notes", "stat-pages"] : []),
    ...(saved?.hidden?.includes("modules") ? ["module-files", "module-projects", "module-meetings"] : []),
  ];
  const hidden = new Set([...(saved?.hidden || []), ...legacyHidden].filter((id) => ids.includes(id)));

  function save(next: Preferences) {
    savePreference(next);
  }

  function togglePanel(id: string) {
    const nextHidden = new Set(hidden);
    if (nextHidden.has(id)) nextHidden.delete(id);
    else nextHidden.add(id);
    save({ order: orderedPanels.map((panel) => panel.id), hidden: [...nextHidden] });
  }

  function movePanel(id: string, direction: -1 | 1) {
    const next = orderedPanels.map((panel) => panel.id);
    const index = next.indexOf(id);
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    save({ order: next, hidden: [...hidden] });
  }

  function reorder(draggedId: string, targetId: string) {
    if (draggedId === targetId) return;
    const next = orderedPanels.map((panel) => panel.id);
    const from = next.indexOf(draggedId);
    const to = next.indexOf(targetId);
    if (from < 0 || to < 0) return;
    next.splice(from, 1);
    next.splice(to, 0, draggedId);
    save({ order: next, hidden: [...hidden] });
  }

  function reset() {
    resetPreference();
  }

  return (
    <>
      <div className="overview-customizer-toolbar">
        <button type="button" className="overview-customizer-trigger" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="overview-customizer-panel">
          <span aria-hidden="true">☷</span> Arrange home
        </button>
      </div>
      {open ? (
        <section className="overview-customizer-panel" id="overview-customizer-panel" aria-label="Customize home page">
          <header><div><p className="eyebrow">YOUR HOME PAGE</p><h2>Arrange your dashboard</h2></div><button type="button" onClick={() => setOpen(false)} aria-label="Close settings">×</button></header>
          <p className="overview-customizer-help">Show or hide widgets, drag them into a new order, or use the arrows. Your choices sync to your account when you are signed in.</p>
          <div className="overview-customizer-list">
            {orderedPanels.map((panel, index) => (
              <div className={`overview-customizer-row${draggingId === panel.id ? " is-dragging" : ""}${dragTargetId === panel.id ? " is-drop-target" : ""}`} key={panel.id} data-widget-id={panel.id}>
                <label><input type="checkbox" checked={!hidden.has(panel.id)} onChange={() => togglePanel(panel.id)} /><span>{panel.label}</span></label>
                <div className="overview-customizer-row-actions">
                  <span className="overview-customizer-drag" role="button" tabIndex={0}
                    onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setDraggingId(panel.id); setDragTargetId(panel.id); }}
                    onPointerMove={(event) => { if (!draggingId) return; const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-widget-id]"); if (row?.dataset.widgetId) setDragTargetId(row.dataset.widgetId); }}
                    onPointerUp={() => { if (draggingId && dragTargetId) reorder(draggingId, dragTargetId); setDraggingId(null); setDragTargetId(null); }}
                    onPointerCancel={() => { setDraggingId(null); setDragTargetId(null); }}
                    onKeyDown={(event) => { if (event.key === "ArrowUp") { event.preventDefault(); movePanel(panel.id, -1); } if (event.key === "ArrowDown") { event.preventDefault(); movePanel(panel.id, 1); } }}
                    aria-label={`Drag or use arrow keys to move ${panel.label}`} title="Drag to reorder">⠿</span>
                  <button type="button" onClick={() => movePanel(panel.id, -1)} disabled={index === 0} aria-label={`Move ${panel.label} up`}>↑</button>
                  <button type="button" onClick={() => movePanel(panel.id, 1)} disabled={index === orderedPanels.length - 1} aria-label={`Move ${panel.label} down`}>↓</button>
                </div>
              </div>
            ))}
          </div>
          <footer><span>{panels.length - hidden.size} of {panels.length} widgets visible · {syncStatus === "loading" ? "Syncing…" : syncStatus === "synced" ? "Synced to your account" : "Saved on this device"}</span><button type="button" onClick={reset}>Reset layout</button></footer>
        </section>
      ) : null}
      <div className="overview-customized-panels">
        {orderedPanels.filter((panel) => !hidden.has(panel.id)).map((panel) => <div className="overview-customized-panel" key={panel.id}>{panel.content}</div>)}
      </div>
    </>
  );
}
