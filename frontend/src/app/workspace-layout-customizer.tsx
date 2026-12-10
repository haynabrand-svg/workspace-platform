"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

type Section = { id: string; label: string };
type Preferences = { order: string[]; hidden: string[] };

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("workspace-page-layout-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("workspace-page-layout-change", callback);
  };
}

export default function WorkspaceLayoutCustomizer({ storageKey, pageLabel, sections, containerId }: {
  storageKey: string;
  pageLabel: string;
  sections: Section[];
  containerId: string;
}) {
  const [open, setOpen] = useState(false);
  const getSnapshot = useCallback(() => window.localStorage.getItem(storageKey) || "", [storageKey]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => "");
  const saved = useMemo(() => {
    try { return raw ? JSON.parse(raw) as Preferences : null; }
    catch { return null; }
  }, [raw]);
  const ids = sections.map((section) => section.id);
  const order = saved?.order?.filter((id) => ids.includes(id)) || [];
  const ordered = [...order, ...ids.filter((id) => !order.includes(id))];
  const hidden = new Set(saved?.hidden?.filter((id) => ids.includes(id)) || []);

  useEffect(() => {
    if (!saved) return;
    const container = document.getElementById(containerId);
    if (!container) return;
    const nodes = new Map<string, HTMLElement>();
    container.querySelectorAll<HTMLElement>("[data-workspace-layout-section]").forEach((node) => {
      nodes.set(node.dataset.workspaceLayoutSection || "", node);
    });
    [...(saved.order || []), ...ids.filter((id) => !(saved.order || []).includes(id))].forEach((id) => {
      const node = nodes.get(id);
      if (node) container.appendChild(node);
    });
    sections.forEach((section) => {
      const node = nodes.get(section.id);
      if (node) node.hidden = (saved.hidden || []).includes(section.id);
    });
  }, [raw, containerId, ids.join("|")]);

  function apply(next: Preferences) {
    window.localStorage.setItem(storageKey, JSON.stringify(next));
    window.dispatchEvent(new Event("workspace-page-layout-change"));
    const container = document.getElementById(containerId);
    if (!container) return;
    const nodes = new Map<string, HTMLElement>();
    container.querySelectorAll<HTMLElement>("[data-workspace-layout-section]").forEach((node) => {
      nodes.set(node.dataset.workspaceLayoutSection || "", node);
    });
    next.order.forEach((id) => {
      const node = nodes.get(id);
      if (node) container.appendChild(node);
    });
    sections.forEach((section) => {
      const node = nodes.get(section.id);
      if (node) node.hidden = next.hidden.includes(section.id);
    });
  }

  function toggle(id: string) {
    const nextHidden = new Set(hidden);
    if (nextHidden.has(id)) nextHidden.delete(id);
    else nextHidden.add(id);
    apply({ order: ordered, hidden: [...nextHidden] });
  }

  function move(id: string, direction: -1 | 1) {
    const next = [...ordered];
    const index = next.indexOf(id);
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    apply({ order: next, hidden: [...hidden] });
  }

  function reset() {
    window.localStorage.removeItem(storageKey);
    window.dispatchEvent(new Event("workspace-page-layout-change"));
    const container = document.getElementById(containerId);
    if (!container) return;
    const nodes = new Map<string, HTMLElement>();
    container.querySelectorAll<HTMLElement>("[data-workspace-layout-section]").forEach((node) => {
      nodes.set(node.dataset.workspaceLayoutSection || "", node);
      node.hidden = false;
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
        <header><div><p className="eyebrow">{pageLabel}</p><h2>Arrange sections</h2></div><button type="button" onClick={() => setOpen(false)} aria-label="Close settings">×</button></header>
        <p className="overview-customizer-help">Show, hide or reorder sections. Your choices are saved on this device.</p>
        <div className="overview-customizer-list">
          {ordered.map((id, index) => {
            const section = sections.find((item) => item.id === id)!;
            return <div className="overview-customizer-row" key={id}>
              <label><input type="checkbox" checked={!hidden.has(id)} onChange={() => toggle(id)} /><span>{section.label}</span></label>
              <div><button type="button" onClick={() => move(id, -1)} disabled={index === 0} aria-label={`Move ${section.label} up`}>↑</button><button type="button" onClick={() => move(id, 1)} disabled={index === ordered.length - 1} aria-label={`Move ${section.label} down`}>↓</button></div>
            </div>;
          })}
        </div>
        <footer><span>{sections.length - hidden.size} of {sections.length} visible</span><button type="button" onClick={reset}>Reset layout</button></footer>
      </section>}
    </div>
  );
}
