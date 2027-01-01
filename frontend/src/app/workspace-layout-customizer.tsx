"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useSyncedPreference } from "@/lib/use-synced-preference";

type Section = { id: string; label: string };
type WidgetSize = "compact" | "standard" | "wide";
type LayoutSnapshot = { order: string[]; hidden: string[]; sizes?: Record<string, WidgetSize> };
type Preferences = LayoutSnapshot & {
  layouts?: Record<string, LayoutSnapshot>;
  activeLayout?: string;
};

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("workspace-page-layout-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("workspace-page-layout-change", callback);
  };
}

function normalizeSnapshot(value: Partial<LayoutSnapshot> | null | undefined, ids: string[]): LayoutSnapshot {
  const order = Array.isArray(value?.order)
    ? [...new Set(value.order.filter((id) => typeof id === "string" && ids.includes(id)))]
    : [];
  const hidden = Array.isArray(value?.hidden)
    ? [...new Set(value.hidden.filter((id) => typeof id === "string" && ids.includes(id)))]
    : [];
  const sizes = value?.sizes && typeof value.sizes === "object" && !Array.isArray(value.sizes)
    ? Object.fromEntries(
        Object.entries(value.sizes).filter(([id, size]) =>
          ids.includes(id) && ["compact", "standard", "wide"].includes(String(size)),
        ),
      ) as Record<string, WidgetSize>
    : {};
  return { order: [...order, ...ids.filter((id) => !order.includes(id))], hidden, sizes };
}

export default function WorkspaceLayoutCustomizer({ storageKey, pageLabel, sections, containerId }: {
  storageKey: string;
  pageLabel: string;
  sections: Section[];
  containerId: string;
}) {
  const [open, setOpen] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragTargetId, setDragTargetId] = useState<string | null>(null);
  const [layoutName, setLayoutName] = useState("");
  const { savePreference, resetPreference, syncStatus } = useSyncedPreference(storageKey, "workspace-page-layout-change");
  const getSnapshot = useCallback(() => window.localStorage.getItem(storageKey) || "", [storageKey]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => "");
  const saved = useMemo(() => {
    try { return raw ? JSON.parse(raw) as Preferences : null; }
    catch { return null; }
  }, [raw]);
  const ids = sections.map((section) => section.id);
  const current = normalizeSnapshot(saved, ids);
  const ordered = current.order;
  const hidden = new Set(current.hidden);
  const sizes = current.sizes || {};
  const layouts = saved?.layouts && typeof saved.layouts === "object" ? saved.layouts : {};
  const layoutNames = Object.keys(layouts).sort((a, b) => a.localeCompare(b));
  const activeLayout = saved?.activeLayout || "";

  useEffect(() => {
    if (!saved) return;
    const container = document.getElementById(containerId);
    if (!container) return;
    const snapshot = normalizeSnapshot(saved, ids);
    const nodes = new Map<string, HTMLElement>();
    container.querySelectorAll<HTMLElement>("[data-workspace-layout-section]").forEach((node) => {
      nodes.set(node.dataset.workspaceLayoutSection || "", node);
    });
    snapshot.order.forEach((id) => {
      const node = nodes.get(id);
      if (node) container.appendChild(node);
    });
    ids.forEach((id) => {
      const node = nodes.get(id);
      if (node) { node.hidden = snapshot.hidden.includes(id); node.dataset.workspaceWidgetSize = snapshot.sizes?.[id] || "standard"; }
    });
  }, [saved, containerId, raw]);

  function apply(next: LayoutSnapshot, nextLayouts = layouts, nextActive = activeLayout) {
    const normalized = normalizeSnapshot(next, ids);
    savePreference({ order: normalized.order, hidden: normalized.hidden, sizes: normalized.sizes || {}, layouts: nextLayouts, activeLayout: nextActive });
    const container = document.getElementById(containerId);
    if (!container) return;
    const nodes = new Map<string, HTMLElement>();
    container.querySelectorAll<HTMLElement>("[data-workspace-layout-section]").forEach((node) => {
      nodes.set(node.dataset.workspaceLayoutSection || "", node);
    });
    normalized.order.forEach((id) => {
      const node = nodes.get(id);
      if (node) container.appendChild(node);
    });
    sections.forEach((section) => {
      const node = nodes.get(section.id);
      if (node) { node.hidden = normalized.hidden.includes(section.id); node.dataset.workspaceWidgetSize = normalized.sizes?.[section.id] || "standard"; }
    });
  }

  function toggle(id: string) {
    const nextHidden = new Set(hidden);
    if (nextHidden.has(id)) nextHidden.delete(id);
    else nextHidden.add(id);
    apply({ order: ordered, hidden: [...nextHidden], sizes });
  }

  function reorder(draggedId: string, targetId: string) {
    if (draggedId === targetId) return;
    const next = [...ordered];
    const from = next.indexOf(draggedId);
    const to = next.indexOf(targetId);
    if (from < 0 || to < 0) return;
    next.splice(from, 1);
    next.splice(to, 0, draggedId);
    apply({ order: next, hidden: [...hidden], sizes });
  }

  function move(id: string, direction: -1 | 1) {
    const next = [...ordered];
    const index = next.indexOf(id);
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    apply({ order: next, hidden: [...hidden], sizes });
  }

  function saveNamedLayout() {
    const name = layoutName.trim().slice(0, 32);
    if (!name) return;
    const nextLayouts = { ...layouts, [name]: { order: [...ordered], hidden: [...hidden], sizes: { ...sizes } } };
    apply({ ...current, sizes: { ...sizes } }, nextLayouts, name);
    setLayoutName("");
  }

  function loadNamedLayout(name: string) {
    const snapshot = layouts[name];
    if (snapshot) apply(snapshot, layouts, name);
  }

  function deleteNamedLayout(name: string) {
    const nextLayouts = { ...layouts };
    delete nextLayouts[name];
    apply({ ...current, sizes: { ...sizes } }, nextLayouts, activeLayout === name ? "" : activeLayout);
  }

  function reset() {
    resetPreference();
    const container = document.getElementById(containerId);
    if (!container) return;
    const nodes = new Map<string, HTMLElement>();
    container.querySelectorAll<HTMLElement>("[data-workspace-layout-section]").forEach((node) => {
      nodes.set(node.dataset.workspaceLayoutSection || "", node);
      node.hidden = false;
      delete node.dataset.workspaceWidgetSize;
    });
    sections.forEach((section) => {
      const node = nodes.get(section.id);
      if (node) container.appendChild(node);
    });
  }

  return (
    <div className="workspace-layout-customizer">
      <button type="button" className="overview-customizer-trigger" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span aria-hidden="true">☷</span> Arrange {pageLabel.toLowerCase()}
      </button>
      {open && <section className="overview-customizer-panel" aria-label={`Customize ${pageLabel}`}>
        <header><div><p className="eyebrow">{pageLabel}</p><h2>Customize widgets</h2></div><button type="button" onClick={() => setOpen(false)} aria-label="Close settings">×</button></header>
        <p className="overview-customizer-help">Choose which widgets to show, resize them, and drag to change their order. Your layout syncs to your account when you are signed in.</p>
        <div className="workspace-widget-library"><div className="workspace-widget-library-heading"><strong>Widget library</strong><span>Show, hide and resize dashboard cards</span></div>
        <div className="overview-customizer-list">
          {ordered.map((id, index) => {
            const section = sections.find((item) => item.id === id)!;
            return <div
              className={"overview-customizer-row workspace-layout-row " + (draggingId === id ? "is-dragging" : "") + (dragTargetId === id ? " is-drop-target" : "")}
              key={id}
              data-widget-id={id}
            >
              <span className="workspace-layout-drag-handle" role="button" tabIndex={0}
                onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); setDraggingId(id); setDragTargetId(id); }}
                onPointerMove={(event) => { if (!draggingId) return; const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-widget-id]"); if (row?.dataset.widgetId) setDragTargetId(row.dataset.widgetId); }}
                onPointerUp={() => { if (draggingId && dragTargetId) reorder(draggingId, dragTargetId); setDraggingId(null); setDragTargetId(null); }}
                onPointerCancel={() => { setDraggingId(null); setDragTargetId(null); }}
                onKeyDown={(event) => { if (event.key === "ArrowUp") { event.preventDefault(); move(id, -1); } if (event.key === "ArrowDown") { event.preventDefault(); move(id, 1); } }}
                aria-label={"Drag or use arrow keys to move " + section.label} title="Drag to reorder">⠿</span>
              <label><input type="checkbox" checked={!hidden.has(id)} onChange={() => toggle(id)} /><span>{section.label}</span></label>
              <div className="workspace-layout-size-control"><label><span className="sr-only">Size for {section.label}</span><select aria-label={"Size for " + section.label} value={sizes[id] || "standard"} onChange={(event) => apply({ order: ordered, hidden: [...hidden], sizes: { ...sizes, [id]: event.target.value as WidgetSize } })}><option value="compact">S</option><option value="standard">M</option><option value="wide">L</option></select></label></div>
              <div className="workspace-layout-fallback-controls">
                <button type="button" onClick={() => move(id, -1)} disabled={index === 0} aria-label={"Move " + section.label + " up"}>↑</button>
                <button type="button" onClick={() => move(id, 1)} disabled={index === ordered.length - 1} aria-label={"Move " + section.label + " down"}>↓</button>
              </div>
            </div>;
          })}
        </div>
        </div>
        <div className="workspace-saved-layouts">
          <div className="workspace-saved-layouts-heading"><strong>My saved views</strong><span>{activeLayout ? `Active: ${activeLayout}` : "Custom layout"}</span></div>
          {layoutNames.length ? <div className="workspace-saved-layout-list">
            {layoutNames.map((name) => <div className={"workspace-saved-layout" + (activeLayout === name ? " is-active" : "")} key={name}>
              <button type="button" onClick={() => loadNamedLayout(name)}>{name}</button>
              <button type="button" onClick={() => deleteNamedLayout(name)} aria-label={`Delete ${name} view`}>×</button>
            </div>)}
          </div> : <p className="overview-customizer-help">Save different arrangements for studying, projects, or everyday planning.</p>}
          <div className="workspace-save-layout-row">
            <input aria-label="Name this dashboard view" value={layoutName} maxLength={32} onChange={(event) => setLayoutName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") saveNamedLayout(); }} placeholder="e.g. Study, Projects, Daily" />
            <button type="button" onClick={saveNamedLayout} disabled={!layoutName.trim()}>Save view</button>
          </div>
        </div>
        <footer><span>{sections.length - hidden.size} widgets visible · S / M / L sizes · {syncStatus === "loading" ? "Syncing…" : syncStatus === "synced" ? "Synced to your account" : "Saved on this device"}</span><button type="button" onClick={reset}>Reset layout</button></footer>
      </section>}
    </div>
  );
}
