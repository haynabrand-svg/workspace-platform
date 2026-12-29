"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";
import RichTextEditor from "../boxes/[id]/rich-text-editor";
import WorkspaceLayoutCustomizer from "../workspace-layout-customizer";

type PageItem = { id: number; box: number | null; title: string; content: string; can_delete: boolean; can_manage_location: boolean; created_at: string; updated_at: string };
type BoxItem = { id: number; name: string };

export default function PagesWorkspace() {
  const [pages, setPages] = useState<PageItem[]>([]);
  const [boxes, setBoxes] = useState<BoxItem[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [box, setBox] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      const [pageResponse, boxResponse] = await Promise.all([
        fetch("/api/pages", { cache: "no-store" }),
        fetch("/api/boxes", { cache: "no-store" }),
      ]);
      if (!pageResponse.ok || !boxResponse.ok) throw new Error("Impossible de charger tes documents.");
      const [pageData, boxData] = await Promise.all([pageResponse.json(), boxResponse.json()]);
      setPages(pageData);
      setBoxes(boxData);
      const itemId = new URLSearchParams(window.location.search).get("item");
      const requestedPage = pageData.find((entry: PageItem) => String(entry.id) === itemId);
      if (requestedPage) {
        setEditing(requestedPage.id); setTitle(requestedPage.title); setContent(requestedPage.content); setBox(requestedPage.box ? String(requestedPage.box) : "");
        window.history.replaceState({}, "", "/pages");
      }
    } catch {
      setError("Impossible de charger tes Pages. Actualise la page et réessaie.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  function reset() {
    setEditing(null); setTitle(""); setContent(""); setBox(""); setError("");
  }

  function editPage(page: PageItem) {
    setEditing(page.id); setTitle(page.title); setContent(page.content); setBox(page.box ? String(page.box) : "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true); setError("");
    try {
      const response = await fetch(editing ? `/api/pages/${editing}` : "/api/pages", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content, box: box ? Number(box) : null }),
      });
      if (!response.ok) throw new Error("L’enregistrement a échoué");
      reset();
      await load();
    } catch {
      setError("Ta page n’a pas pu être enregistrée. Réessaie.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm("Supprimer cette page ? Cette action est irréversible.")) return;
    try {
      const response = await fetch(`/api/pages/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("La suppression a échoué");
      setPages((current) => current.filter((page) => page.id !== id));
      if (editing === id) reset();
    } catch {
      setError("Cette page n’a pas pu être supprimée. Réessaie.");
    }
  }

  const plainText = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

  const visiblePages = pages.filter((page) => {
    const matchesBox = filter === "all" || (filter === "standalone" ? page.box === null : String(page.box) === filter);
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || page.title.toLowerCase().includes(term) || plainText(page.content).toLowerCase().includes(term);
    return matchesBox && matchesSearch;
  });

  return (
    <main className="boxes-page">
      <header className="boxes-topbar"><Link className="brand" href="/">Campus Flow<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Accueil</Link><LogoutButton /></div></header>
      <div className="boxes-content" id="pages-layout-container">
        <div style={editing !== null ? {display:"none"} : undefined}><WorkspaceLayoutCustomizer storageKey="workspace-pages-layout" pageLabel="PAGE PAGES" containerId="pages-layout-container" sections={[{ id: "page-editor", label: "Éditeur de page" }, { id: "page-filters", label: "Recherche et filtres" }, { id: "pages-library", label: "Bibliothèque de pages" }]} /></div>
        <p className="eyebrow" style={editing !== null ? {display:"none"} : undefined}>TA BIBLIOTHÈQUE DE DOCUMENTS</p>
        <div className="boxes-heading" style={editing !== null ? {display:"none"} : undefined}><div><h1>Pages<span>.</span></h1><p className="boxes-intro">Des documents structurés pour rédiger, planifier et développer tes idées.</p></div><span className="boxes-count">{pages.length} {pages.length === 1 ? "PAGE" : "PAGES"}</span></div>
        <section className="box-content-panel pages-editor-panel" data-workspace-layout-section="page-editor">
          <form className="note-editor" onSubmit={save}>
            <div className="note-editor-heading"><h3>{editing ? "Modifier la page" : "Créer une page"}</h3>{editing && <button className="note-text-button" type="button" onClick={reset}>Annuler</button>}</div>
            <label><span>Titre du document</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Donne un titre à ta page" maxLength={200} required /></label>
            <label><span>Associer à une Box (facultatif)</span><select value={box} onChange={(event) => setBox(event.target.value)} disabled={editing !== null && !pages.find((page) => page.id === editing)?.can_manage_location}><option value="">Page indépendante</option>{boxes.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select></label>
            <div className="note-editor-field"><span>Document</span><RichTextEditor key={editing ?? "new-page"} value={content} onChange={setContent} placeholder="Commence à rédiger ton document…" /></div>
            <button className="note-save-button" type="submit" disabled={saving || !title.trim()}>{saving ? "Enregistrement…" : editing ? "Enregistrer les modifications" : "Créer la page"} <span>→</span></button>
          </form>
        </section>
        {error && <p className="boxes-error" role="alert">{error}</p>}
        <section className="library-toolbar" aria-label="Filtrer les pages" data-workspace-layout-section="page-filters" style={editing !== null ? {display:"none"} : undefined}>
          <label className="library-search"><span>Rechercher des pages</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher dans les titres ou le contenu…" /></label>
          <label className="library-filter"><span>Box</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Toutes les pages</option><option value="standalone">Pages indépendantes</option>{boxes.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select></label>
        </section>
        <section className="notes-list-section pages-list-section" data-workspace-layout-section="pages-library" style={editing !== null ? {display:"none"} : undefined}>
          <div className="boxes-section-title"><div><p className="eyebrow">TES DOCUMENTS</p><h2>{visiblePages.length} {visiblePages.length === 1 ? "Page" : "Pages"}</h2></div></div>
          {loading ? <p className="boxes-empty">Chargement de tes pages…</p> : pages.length === 0 ? <div className="boxes-empty"><span className="empty-box-symbol">▤</span><h3>Ta première page commence ici.</h3><p>Crée un document ci-dessus. Tu peux le conserver seul ou l’associer à l’une de tes Boxes.</p></div> : visiblePages.length === 0 ? <div className="boxes-empty"><h3>Aucune page ne correspond à cette recherche.</h3><p>Essaie une autre recherche ou un autre filtre.</p></div> : <div className="notes-list">{visiblePages.map((page) => <article className="note-card" key={page.id}><div className="note-card-copy"><div className="library-note-meta"><span>{page.box ? boxes.find((item) => item.id === page.box)?.name ?? "Box" : "Sans Box"}</span><small>Modifié le {new Date(page.updated_at).toLocaleDateString()}</small></div><h3>{page.title}</h3><p>{plainText(page.content) || "Aucun contenu pour le moment."}</p></div><div className="note-card-actions">{page.box && <Link className="box-open-button" href={`/boxes/${page.box}`}>Ouvrir la Box</Link>}<button className="box-edit-button" type="button" onClick={() => editPage(page)}>Modifier</button>{page.can_delete && <button className="box-delete-button" type="button" onClick={() => void remove(page.id)}>Supprimer</button>}</div></article>)}</div>}
        </section>
      </div>
    </main>
  );
}
