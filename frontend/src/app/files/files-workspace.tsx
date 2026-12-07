"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type Folder = { id: number; name: string; parent: number | null };
type Asset = { id: number; folder: number | null; original_name: string; content_type: string; size: number; created_at: string; download_url: string };

export default function FilesWorkspace() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [folderFilter, setFolderFilter] = useState("all");
  const [folderName, setFolderName] = useState("");
  const [uploadFolder, setUploadFolder] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const query = folderFilter === "all" ? "" : `?folder=${encodeURIComponent(folderFilter)}`;
      const [f, a] = await Promise.all([
        fetch("/api/files/folders", { cache: "no-store" }),
        fetch(`/api/files${query}`, { cache: "no-store" }),
      ]);
      if (!f.ok || !a.ok) throw new Error();
      const [fd, ad] = await Promise.all([f.json(), a.json()]);
      setFolders(fd.results ?? fd);
      setAssets(ad.results ?? ad);
    } catch {
      setError("Files couldn't be loaded. Refresh the page and try again.");
    } finally {
      setLoading(false);
    }
  }, [folderFilter]);

  useEffect(() => { void load(); }, [load]);

  async function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!folderName.trim()) return;
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/files/folders", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: folderName.trim(), parent: null }),
      });
      if (!response.ok) throw new Error();
      setFolderName("");
      await load();
    } catch {
      setError("The folder couldn't be created. Try another name.");
    } finally { setSaving(false); }
  }

  async function uploadFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile) return;
    setSaving(true); setError("");
    try {
      const form = new FormData();
      form.append("upload", selectedFile);
      if (uploadFolder) form.append("folder", uploadFolder);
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
      await load();
    } catch { setError("The file couldn't be deleted."); }
  }

  async function deleteFolder(id: number) {
    if (!window.confirm("Delete this folder? Files inside it will be kept outside the folder.")) return;
    try {
      const response = await fetch(`/api/files/folders/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      if (folderFilter === String(id)) setFolderFilter("all");
      await load();
    } catch { setError("The folder couldn't be deleted."); }
  }

  const formatSize = (size: number) => size < 1024 ? `${size} B` : size < 1024 * 1024 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;

  return <main className="boxes-page">
    <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
    <div className="boxes-content">
      <p className="eyebrow">YOUR RESOURCE LIBRARY</p>
      <div className="boxes-heading"><div><h1>Files<span>.</span></h1><p className="boxes-intro">Keep your small documents together and connect them to your work.</p></div><span className="boxes-count">{assets.length} FILES</span></div>
      <div className="box-content-panel">
        <form className="note-editor" onSubmit={uploadFile}>
          <div className="note-editor-heading"><h3>Upload a file</h3></div>
          <p className="files-limit-note">No additional storage service is used. Limit: 5 MB per file and 25 MB total per account.</p>
          <label><span>Choose a file</span><input id="workspace-file-input" type="file" onChange={event => setSelectedFile(event.target.files?.[0] ?? null)} required /></label>
          <label><span>Save in folder</span><select value={uploadFolder} onChange={event => setUploadFolder(event.target.value)}><option value="">No folder</option>{folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select></label>
          <button className="note-save-button" disabled={saving || !selectedFile}>{saving ? "Uploading..." : "Upload file"} <span>→</span></button>
        </form>
      </div>
      <div className="box-content-panel">
        <form className="note-editor" onSubmit={createFolder}>
          <div className="note-editor-heading"><h3>Create a folder</h3></div>
          <label><span>Folder name</span><input value={folderName} onChange={event => setFolderName(event.target.value)} placeholder="e.g. Research documents" maxLength={120} required /></label>
          <button className="note-save-button" disabled={saving || !folderName.trim()}>Create folder <span>→</span></button>
        </form>
      </div>
      {error && <p className="boxes-error" role="alert">{error}</p>}
      <section className="notes-list-section">
        <div className="boxes-section-title"><div><p className="eyebrow">LIBRARY</p><h2>Your files and folders</h2></div></div>
        <label className="library-filter"><span>Show</span><select value={folderFilter} onChange={event => setFolderFilter(event.target.value)}><option value="all">All files</option>{folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select></label>
        {loading ? <p className="boxes-empty">Loading files...</p> : <div className="notes-list">
          {folders.filter(folder => folderFilter === "all" || folderFilter === String(folder.id)).map(folder => <article className="note-card" key={`folder-${folder.id}`}><div className="note-card-copy"><div className="library-note-meta"><span>FOLDER</span></div><h3>▰ {folder.name}</h3></div><div className="note-card-actions"><button className="box-delete-button" type="button" onClick={() => void deleteFolder(folder.id)}>Delete folder</button></div></article>)}
          {assets.map(asset => <article className="note-card" key={asset.id}><div className="note-card-copy"><div className="library-note-meta"><span>{asset.folder ? folders.find(folder => folder.id === asset.folder)?.name ?? "Folder" : "Unfiled"}</span><small>{formatSize(asset.size)} · {new Date(asset.created_at).toLocaleDateString()}</small></div><h3>▤ {asset.original_name}</h3><p>{asset.content_type}</p></div><div className="note-card-actions"><a className="box-open-button" href={`/api/files/${asset.id}/download`}>Download</a><button className="box-delete-button" type="button" onClick={() => void deleteFile(asset.id)}>Delete</button></div></article>)}
          {folders.length === 0 && assets.length === 0 && <div className="boxes-empty"><h3>Your Files library is empty.</h3><p>Upload a small document or create a folder to get started.</p></div>}
          {assets.length === 0 && folders.length > 0 && folderFilter !== "all" && <div className="boxes-empty"><p>No files in this folder yet.</p></div>}
        </div>}
      </section>
    </div>
  </main>;
}
