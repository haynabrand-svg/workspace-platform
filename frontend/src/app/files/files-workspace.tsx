"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import LogoutButton from "../logout-button";

type Folder = { id: number; name: string; parent: number | null };
type Asset = { id: number; folder: number | null; original_name: string; content_type: string; size: number; created_at: string; download_url: string };

export default function FilesWorkspace() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [currentFolder, setCurrentFolder] = useState<number | null>(null);
  const [folderName, setFolderName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const folderQuery = currentFolder === null ? "root" : String(currentFolder);
      const [f, a] = await Promise.all([
        fetch("/api/files/folders", { cache: "no-store" }),
        fetch(`/api/files?folder=${encodeURIComponent(folderQuery)}`, { cache: "no-store" }),
      ]);
      if (!f.ok || !a.ok) throw new Error();
      const [fd, ad] = await Promise.all([f.json(), a.json()]);
      setFolders(fd.results ?? fd);
      setAssets(ad.results ?? ad);
      setError("");
    } catch {
      setError("Files couldn't be loaded. Refresh the page and try again.");
    } finally {
      setLoading(false);
    }
  }, [currentFolder]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const breadcrumbs = useMemo(() => {
    const path: Folder[] = [];
    let folder = folders.find(item => item.id === currentFolder);
    while (folder) {
      path.unshift(folder);
      folder = folder.parent ? folders.find(item => item.id === folder?.parent) : undefined;
    }
    return path;
  }, [folders, currentFolder]);

  async function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!folderName.trim()) return;
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/files/folders", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: folderName.trim(), parent: currentFolder }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.name?.[0] || "The folder couldn't be created.");
      }
      setFolderName("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The folder couldn't be created.");
    } finally { setSaving(false); }
  }

  async function uploadFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile) return;
    setSaving(true); setError("");
    try {
      const form = new FormData();
      form.append("upload", selectedFile);
      if (currentFolder !== null) form.append("folder", String(currentFolder));
      const response = await fetch("/api/files", { method: "POST", body: form });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.upload?.[0] || detail?.detail || "The file couldn't be uploaded.");
      }
      setSelectedFile(null);
      const input = document.getElementById("workspace-file-input") as HTMLInputElement | null;
      if (input) input.value = "";
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The file couldn't be uploaded.");
    } finally { setSaving(false); }
  }

  async function deleteFile(id: number) {
    if (!window.confirm("Delete this file permanently?")) return;
    try {
      const response = await fetch(`/api/files/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      if (preview?.id === id) setPreview(null);
      await load();
    } catch { setError("The file couldn't be deleted."); }
  }

  async function deleteFolder(id: number) {
    if (!window.confirm("Delete this folder and any subfolders? Files inside will be kept in the main library.")) return;
    try {
      const response = await fetch(`/api/files/folders/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      if (currentFolder === id || breadcrumbs.some(item => item.id === id)) setCurrentFolder(null);
      await load();
    } catch { setError("The folder couldn't be deleted."); }
  }

  const formatSize = (size: number) => size < 1024 ? `${size} B` : size < 1024 * 1024 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;
  const childFolders = folders.filter(folder => folder.parent === currentFolder);

  return <main className="boxes-page">
    <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
    <div className="boxes-content">
      <p className="eyebrow">YOUR RESOURCE LIBRARY</p>
      <div className="boxes-heading"><div><h1>Files<span>.</span></h1><p className="boxes-intro">Keep your documents together and organize them into folders.</p></div><span className="boxes-count">{assets.length} FILES HERE</span></div>
      <div className="box-content-panel">
        <form className="note-editor" onSubmit={uploadFile}>
          <div className="note-editor-heading"><h3>Upload a file</h3></div>
          <p className="files-limit-note">Storage without extra services: 5 MB per file, 25 MB total per account. Uploads go directly into the folder currently open.</p>
          <label><span>Choose a file</span><input id="workspace-file-input" type="file" onChange={event => setSelectedFile(event.target.files?.[0] ?? null)} required /></label>
          <button className="note-save-button" disabled={saving || !selectedFile}>{saving ? "Uploading..." : "Upload file"} <span>→</span></button>
        </form>
      </div>
      <div className="box-content-panel">
        <form className="note-editor" onSubmit={createFolder}>
          <div className="note-editor-heading"><h3>Create a folder {currentFolder !== null ? `inside ${folders.find(item => item.id === currentFolder)?.name ?? "this folder"}` : "in your library"}</h3></div>
          <label><span>Folder name</span><input value={folderName} onChange={event => setFolderName(event.target.value)} placeholder="e.g. Research documents" maxLength={120} required /></label>
          <button className="note-save-button" disabled={saving || !folderName.trim()}>Create folder <span>→</span></button>
        </form>
      </div>
      {error && <p className="boxes-error" role="alert">{error}</p>}
      <section className="notes-list-section">
        <div className="boxes-section-title"><div><p className="eyebrow">LIBRARY</p><h2>Your files and folders</h2></div></div>
        <nav className="files-breadcrumbs" aria-label="Folder path">
          <button type="button" onClick={() => setCurrentFolder(null)}>My files</button>
          {breadcrumbs.map(folder => <span key={folder.id}><span aria-hidden="true">/</span><button type="button" onClick={() => setCurrentFolder(folder.id)}>{folder.name}</button></span>)}
        </nav>
        {loading ? <p className="boxes-empty">Loading files...</p> : <div className="notes-list">
          {childFolders.map(folder => <article className="note-card files-folder-card" key={folder.id}>
            <button className="files-folder-open" type="button" onClick={() => setCurrentFolder(folder.id)} aria-label={`Open folder ${folder.name}`}>
              <span className="files-folder-icon">▰</span><span className="note-card-copy"><span className="library-note-meta">FOLDER</span><strong>{folder.name}</strong><small>Open folder →</small></span>
            </button>
            <div className="note-card-actions"><button className="box-delete-button" type="button" onClick={() => void deleteFolder(folder.id)}>Delete</button></div>
          </article>)}
          {assets.map(asset => <article className="note-card" key={asset.id}>
            <div className="note-card-copy"><div className="library-note-meta"><span>{asset.content_type}</span><small>{formatSize(asset.size)} · {new Date(asset.created_at).toLocaleDateString()}</small></div><h3>▤ {asset.original_name}</h3></div>
            <div className="note-card-actions"><button className="box-open-button" type="button" onClick={() => setPreview(asset)}>Open</button><a className="box-open-button" href={`/api/files/${asset.id}/download`}>Download</a><button className="box-delete-button" type="button" onClick={() => void deleteFile(asset.id)}>Delete</button></div>
          </article>)}
          {childFolders.length === 0 && assets.length === 0 && <div className="boxes-empty"><h3>{currentFolder === null ? "Your Files library is empty." : "This folder is empty."}</h3><p>Upload a document or create a folder here to get started.</p></div>}
        </div>}
      </section>
    </div>
    {preview && <div className="files-preview-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setPreview(null); }}>
      <section className="files-preview-dialog" role="dialog" aria-modal="true" aria-label={`Preview ${preview.original_name}`}>
        <header><div><p className="eyebrow">FILE PREVIEW</p><h2>{preview.original_name}</h2></div><button type="button" className="box-delete-button" onClick={() => setPreview(null)}>Close</button></header>
        <iframe key={preview.id} title={`Preview of ${preview.original_name}`} src={`/api/files/${preview.id}/preview`} sandbox="" referrerPolicy="no-referrer" />
        <footer><span>{preview.content_type} · {formatSize(preview.size)}</span><a className="box-open-button" href={`/api/files/${preview.id}/download`}>Download file</a></footer>
      </section>
    </div>}
  </main>;
}
