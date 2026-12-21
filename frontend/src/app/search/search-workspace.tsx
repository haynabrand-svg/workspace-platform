"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import WorkspaceShell from "../workspace-shell";

type RechercherType = "all" | "box" | "note" | "file" | "folder";
type RechercherResult = {
  id: number;
  type: Exclude<RechercherType, "all">;
  title: string;
  subtitle: string;
  url: string;
  updated_at: string | null;
};
type RechercherResponse = { query: string; résultats: RechercherResult[]; count: number };

const filters: { value: RechercherType; label: string }[] = [
  { value: "all", label: "Tout" },
  { value: "box", label: "Boxes" },
  { value: "note", label: "Notes" },
  { value: "file", label: "Fichiers" },
  { value: "folder", label: "Dossiers" },
];

const labels: Record<RechercherResult["type"], string> = {
  box: "BOX",
  note: "NOTE",
  file: "FICHIER",
  folder: "DOSSIER",
};

export default function RechercherWorkspace() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<RechercherType>("all");
  const [résultats, setResults] = useState<RechercherResult[]>([]);
  const [searched, setRecherchered] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const initialQuery = new URLRechercherParams(window.location.search).get("q");
    if (initialQuery) setQuery(initialQuery);
  }, []);

  async function handleRechercher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    if (term.length < 2) {
      setError("Saisis au moins 2 caractères pour lancer la recherche.");
      setResults([]);
      setRecherchered(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const params = new URLRechercherParams({ q: term, type });
      const response = await fetch(`/api/search?${params.toString()}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || "Rechercher could not be completed.");
      setResults((payload as RechercherResponse).résultats.filter((item) => ["box", "note", "file", "folder"].includes(item.type)));
      setRecherchered(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Rechercher could not be completed.");
      setResults([]);
      setRecherchered(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <WorkspaceShell activeSection="home" pageTitle="Recherche globale">
      <main className="search-workspace-page">
        <div className="dashboard-content">
          <section className="welcome-section">
            <div><p className="eyebrow">RECHERCHE GLOBALE</p><h1>Retrouve ce que<br /><span>tu cherches.</span></h1><p className="welcome-copy">Recherche tes Boxes, tes Notes et tes Fichiers depuis un seul endroit.</p></div>
            <div className="welcome-aside"><span className="welcome-mark">⌕</span><span className="welcome-aside-caption">ONE SEARCH<br />YOUR WORKSPACE</span></div>
          </section>

          <section className="dashboard-panel" aria-label="Rechercher controls">
            <form onSubmit={handleRechercher} className="search-form">
              <label htmlFor="workspace-search" className="stat-label">RECHERCHER DANS TON ESPACE</label>
              <div className="search-input-row">
                <input id="workspace-search" className="workspace-search-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Essaie le nom d’une Box, une idée ou un fichier…" />
                <button className="search-submit" type="submit" disabled={loading}>{loading ? "Recherche…" : "Rechercher"}</button>
              </div>
              <label htmlFor="search-type" className="stat-label">TYPE DE CONTENU</label>
              <select id="search-type" className="workspace-search-select" value={type} onChange={(event) => setType(event.target.value as RechercherType)}>
                {filters.map((filter) => <option value={filter.value} key={filter.value}>{filter.label}</option>)}
              </select>
              {error ? <p className="search-feedback" role="alert">{error}</p> : null}
            </form>
          </section>

          {searched ? (
            <section className="dashboard-panel search-résultats-panel">
              <div className="panel-heading"><div><p className="eyebrow">RÉSULTATS DE RECHERCHE</p><h2>{résultats.length} {résultats.length === 1 ? "résultat" : "résultats"} for “{query.trim()}”</h2></div></div>
              {résultats.length ? <div className="dashboard-list">{résultats.map((résultat) => (
                <Link className="dashboard-list-item" href={résultat.url} key={`${résultat.type}-${résultat.id}`}>
                  <span className="search-résultat-type">{labels[résultat.type]}</span>
                  <span className="dashboard-list-copy"><strong>{résultat.title}</strong><small>{résultat.subtitle}</small></span>
                  <span className="list-arrow">→</span>
                </Link>
              ))}</div> : <div className="dashboard-empty"><p>Aucun contenu correspondant.</p><span>Essaie un autre mot-clé ou un autre type de contenu.</span></div>}
            </section>
          ) : <section className="dashboard-empty search-hint"><p>Your résultats will appear here.</p><span>Saisis au moins deux caractères pour commencer.</span></section>}
          <footer className="dashboard-footer"><span>WORKSPACE PLATFORM</span><span>Rechercher only returns content you’re allowed to access.</span></footer>
        </div>
      </main>
    </WorkspaceShell>
  );
}
