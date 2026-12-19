"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

type SearchType = "all" | "box" | "project" | "task" | "page" | "note" | "file" | "folder";
type SearchResult = {
  id: number;
  type: Exclude<SearchType, "all">;
  title: string;
  subtitle: string;
  url: string;
  updated_at: string | null;
};
type SearchResponse = { query: string; results: SearchResult[]; count: number };

const filters: { value: SearchType; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "box", label: "Boxes" },
  { value: "project", label: "Projects" },
  { value: "task", label: "Tasks" },
  { value: "page", label: "Pages" },
  { value: "note", label: "Notes" },
  { value: "file", label: "Files" },
  { value: "folder", label: "Folders" },
];

const labels: Record<SearchResult["type"], string> = {
  box: "BOX",
  project: "PROJECT",
  task: "TASK",
  page: "PAGE",
  note: "NOTE",
  file: "FILE",
  folder: "FOLDER",
};

export default function SearchWorkspace() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<SearchType>("all");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = query.trim();
    if (term.length < 2) {
      setError("Enter at least 2 characters to search.");
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ q: term, type });
      const response = await fetch(`/api/search?${params.toString()}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || "Search could not be completed.");
      setResults((payload as SearchResponse).results);
      setSearched(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Search could not be completed.");
      setResults([]);
      setSearched(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="workspace-app">
      <aside className="sidebar" aria-label="Workspace sidebar">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <div className="sidebar-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Workspace navigation">
          <Link className="nav-link" href="/">⌂ Overview</Link>
          <Link className="nav-link" href="/boxes">▦ Boxes</Link>
          <Link className="nav-link" href="/pages">▤ Pages</Link>
          <Link className="nav-link" href="/notes">▧ Notes</Link>
          <Link className="nav-link" href="/files">▤ Files</Link>
          <Link className="nav-link" href="/projects">◷ Projects</Link>
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-label">FIND YOUR WORK</div><p className="sidebar-caption">Search across the content in your personal workspace.</p></div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div><p className="topbar-kicker">PERSONAL SPACE</p><p className="topbar-title">Search</p></div>
          <Link className="panel-link" href="/">Back to Overview →</Link>
        </header>
        <div className="dashboard-content">
          <section className="welcome-section">
            <div><p className="eyebrow">GLOBAL SEARCH</p><h1>Find what<br /><span>you’re looking for.</span></h1><p className="welcome-copy">Search Boxes, Projects, tasks, Pages, Notes and Files from one place.</p></div>
            <div className="welcome-aside"><span className="welcome-mark">⌕</span><span className="welcome-aside-caption">ONE SEARCH<br />YOUR WORKSPACE</span></div>
          </section>

          <section className="dashboard-panel" aria-label="Search controls">
            <form onSubmit={handleSearch} className="search-form">
              <label htmlFor="workspace-search" className="stat-label">SEARCH YOUR WORKSPACE</label>
              <div className="search-input-row">
                <input id="workspace-search" className="workspace-search-input" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try a project name, an idea, a file…" />
                <button className="search-submit" type="submit" disabled={loading}>{loading ? "Searching…" : "Search"}</button>
              </div>
              <label htmlFor="search-type" className="stat-label">CONTENT TYPE</label>
              <select id="search-type" className="workspace-search-select" value={type} onChange={(event) => setType(event.target.value as SearchType)}>
                {filters.map((filter) => <option value={filter.value} key={filter.value}>{filter.label}</option>)}
              </select>
              {error ? <p className="search-feedback" role="alert">{error}</p> : null}
            </form>
          </section>

          {searched ? (
            <section className="dashboard-panel search-results-panel">
              <div className="panel-heading"><div><p className="eyebrow">SEARCH RESULTS</p><h2>{results.length} {results.length === 1 ? "result" : "results"} for “{query.trim()}”</h2></div></div>
              {results.length ? <div className="dashboard-list">{results.map((result) => (
                <Link className="dashboard-list-item" href={result.url} key={`${result.type}-${result.id}`}>
                  <span className="search-result-type">{labels[result.type]}</span>
                  <span className="dashboard-list-copy"><strong>{result.title}</strong><small>{result.subtitle}</small></span>
                  <span className="list-arrow">→</span>
                </Link>
              ))}</div> : <div className="dashboard-empty"><p>No matching content found.</p><span>Try another keyword or content type.</span></div>}
            </section>
          ) : <section className="dashboard-empty search-hint"><p>Your results will appear here.</p><span>Enter at least two characters to get started.</span></section>}
          <footer className="dashboard-footer"><span>WORKSPACE PLATFORM</span><span>Search only returns content you’re allowed to access.</span></footer>
        </div>
      </main>
    </div>
  );
}
