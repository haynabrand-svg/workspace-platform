"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import WorkspaceShell from "../workspace-shell";
import WorkspaceLayoutCustomizer from "../workspace-layout-customizer";
import { useCampusLanguage } from "../use-campus-language";

type Folder = { id: number; name: string; parent: number | null };
type Box = { id: number; name: string };
type Asset = { id: number; folder: number | null; box: number | null; original_name: string; content_type: string; size: number; created_at: string; download_url: string; can_manage: boolean };

export default function FilesWorkspace() {
  const { t } = useCampusLanguage();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [currentFolder, setCurrentFolder] = useState<number | null>(null);
  const [folderName, setFolderName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedBox, setSelectedBox] = useState("");
  const [preview, setPreview] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const folderQuery = currentFolder === null ? "root" : String(currentFolder);
      const requestedFile = new URLSearchParams(window.location.search).get("file");
      const fileLibraryUrl = requestedFile ? "/api/files" : `/api/files?folder=${encodeURIComponent(folderQuery)}`;
      const [f, a, b] = await Promise.all([
        fetch("/api/files/folders", { cache: "no-store" }),
        fetch(fileLibraryUrl, { cache: "no-store" }),
        fetch("/api/boxes", { cache: "no-store" }),
      ]);
      if (!f.ok || !a.ok || !b.ok) throw new Error();
      const [fd, ad, bd] = await Promise.all([f.json(), a.json(), b.json()]);
      setFolders(fd.results ?? fd);
      setAssets(ad.results ?? ad);
      setBoxes(bd.results ?? bd);
      setError("");
    } catch {
      setError("Impossible de charger les fichiers. Actualise la page et réessaie.");
    } finally {
      setLoading(false);
    }
  }, [currentFolder]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const folder = params.get("folder");
    if (folder && folder !== "root" && /^\d+$/.test(folder)) void Promise.resolve().then(() => setCurrentFolder(Number(folder)));
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  useEffect(() => {
    const fileId = new URLSearchParams(window.location.search).get("file");
    if (!fileId || !assets.length) return;
    const asset = assets.find((item) => String(item.id) === fileId);
    if (asset) {
      void Promise.resolve().then(() => { setCurrentFolder(asset.folder); setPreview(asset); });
      const url = new URL(window.location.href);
      url.searchParams.delete("file");
      window.history.replaceState({}, "", url.toString());
    }
  }, [assets]);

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
        throw new Error(data?.name?.[0] || "Le dossier n’a pas pu être créé.");
      }
      setFolderName("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Le dossier n’a pas pu être créé.");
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
      if (selectedBox) form.append("box", selectedBox);
      const response = await fetch("/api/files", { method: "POST", body: form });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.upload?.[0] || detail?.box?.[0] || detail?.detail || "Le fichier n’a pas pu être ajouté.");
      }
      setSelectedFile(null);
      setSelectedBox("");
      const input = document.getElementById("workspace-file-input") as HTMLInputElement | null;
      if (input) input.value = "";
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Le fichier n’a pas pu être ajouté.");
    } finally { setSaving(false); }
  }

  async function deleteFile(id: number) {
    if (!window.confirm("Supprimer définitivement ce fichier ?")) return;
    try {
      const response = await fetch(`/api/files/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.detail || "Le fichier n’a pas pu être supprimé.");
      }
      if (preview?.id === id) setPreview(null);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Le fichier n’a pas pu être supprimé."); }
  }

  async function deleteFolder(id: number) {
    if (!window.confirm("Supprimer ce dossier et ses sous-dossiers ? Les fichiers qu’il contient seront conservés dans la bibliothèque principale.")) return;
    try {
      const response = await fetch(`/api/files/folders/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      if (currentFolder === id || breadcrumbs.some(item => item.id === id)) setCurrentFolder(null);
      await load();
    } catch { setError("Le dossier n’a pas pu être supprimé."); }
  }

  const formatSize = (size: number) => size < 1024 ? `${size} B` : size < 1024 * 1024 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;
  const childFolders = folders.filter(folder => folder.parent === currentFolder);

  return <WorkspaceShell activeSection="files" pageTitle="Fichiers">
    <main className="boxes-page">
    <div className="boxes-content" id="files-layout-container">
      <WorkspaceLayoutCustomizer storageKey="workspace-files-layout" pageLabel="PAGE FICHIERS" containerId="files-layout-container" sections={[{ id: "file-upload", label: "Ajouter un fichier" }, { id: "folder-create", label: "Créer un dossier" }, { id: "file-library", label: "Bibliothèque" }]} />
      <p className="eyebrow">BIBLIOTHÈQUE DE FICHIERS</p>
      <div className="boxes-heading"><div><h1>{t("Fichiers", "Files", "Archivos")}<span>.</span></h1><p className="boxes-intro">{t("Rassemble tes documents et organise-les dans des dossiers ou des Boxes.", "Bring your documents together and organize them into folders or Boxes.", "Reúne tus documentos y organízalos en carpetas o Boxes.")}</p></div><span className="boxes-count">{assets.length} FICHIERS ICI</span></div>
      <div className="box-content-panel" data-workspace-layout-section="file-upload">
        <form className="note-editor" onSubmit={uploadFile}>
          <div className="note-editor-heading"><h3>{t("Ajouter un fichier", "Add a file", "Añadir un archivo")}</h3></div>
          <p className="files-limit-note">Limite de stockage : 5 Mo par fichier et 25 Mo au total par compte. Le fichier sera ajouté au dossier actuellement ouvert.</p>
          <label><span>Choisir un fichier</span><input id="workspace-file-input" type="file" onChange={event => setSelectedFile(event.target.files?.[0] ?? null)} required /></label>
          <label><span>Associer à une Box (facultatif)</span><select value={selectedBox} onChange={event => setSelectedBox(event.target.value)}><option value="">Aucune Box</option>{boxes.map(box => <option key={box.id} value={box.id}>{box.name}</option>)}</select></label>
          <button className="note-save-button" disabled={saving || !selectedFile}>{saving ? "Envoi en cours…" : "Ajouter le fichier"} <span>→</span></button>
        </form>
      </div>
      <div className="box-content-panel" data-workspace-layout-section="folder-create">
        <form className="note-editor" onSubmit={createFolder}>
          <div className="note-editor-heading"><h3>Créer un dossier {currentFolder !== null ? `dans ${folders.find(item => item.id === currentFolder)?.name ?? "ce dossier"}` : "dans ta bibliothèque"}</h3></div>
          <label><span>Nom du dossier</span><input value={folderName} onChange={event => setFolderName(event.target.value)} placeholder="ex. Documents de recherche" maxLength={120} required /></label>
          <button className="note-save-button" disabled={saving || !folderName.trim()}>Créer le dossier <span>→</span></button>
        </form>
      </div>
      {error && <p className="boxes-error" role="alert">{error}</p>}
      <section className="notes-list-section" data-workspace-layout-section="file-library">
        <div className="boxes-section-title"><div><p className="eyebrow">BIBLIOTHÈQUE</p><h2>Mes fichiers et dossiers</h2></div></div>
        <nav className="files-breadcrumbs" aria-label="Chemin du dossier">
          <button type="button" onClick={() => setCurrentFolder(null)}>Mes fichiers</button>
          {breadcrumbs.map(folder => <span key={folder.id}><span aria-hidden="true">/</span><button type="button" onClick={() => setCurrentFolder(folder.id)}>{folder.name}</button></span>)}
        </nav>
        {loading ? <p className="boxes-empty">Chargement des fichiers…</p> : <div className="notes-list">
          {childFolders.map(folder => <article className="note-card files-folder-card" key={folder.id}>
            <button className="files-folder-open" type="button" onClick={() => setCurrentFolder(folder.id)} aria-label={`Ouvrir le dossier ${folder.name}`}>
              <span className="files-folder-icon">▰</span><span className="note-card-copy"><span className="library-note-meta">DOSSIER</span><strong>{folder.name}</strong><small>Ouvrir le dossier →</small></span>
            </button>
            <div className="note-card-actions"><button className="box-delete-button" type="button" onClick={() => void deleteFolder(folder.id)}>Supprimer</button></div>
          </article>)}
          {assets.map(asset => {
            const boxName = boxes.find(box => box.id === asset.box)?.name;
            return <article className="note-card" key={asset.id}>
              <div className="note-card-copy">
                <div className="library-note-meta"><span>{asset.content_type}</span><small>{formatSize(asset.size)} · {new Date(asset.created_at).toLocaleDateString()}</small></div>
                <h3>▤ {asset.original_name}</h3>
                {asset.box && <div className="library-note-meta">
                  {asset.box && <Link href={`/boxes/${asset.box}`}>Box : {boxName ?? "Ouvrir la Box"}</Link>}
                </div>}
              </div>
              <div className="note-card-actions"><button className="box-open-button" type="button" onClick={() => setPreview(asset)}>Ouvrir</button><a className="box-open-button" href={`/api/files/${asset.id}/download`}>Télécharger</a>{asset.can_manage && <button className="box-delete-button" type="button" onClick={() => void deleteFile(asset.id)}>Supprimer</button>}</div>
            </article>;
          })}
          {childFolders.length === 0 && assets.length === 0 && <div className="boxes-empty"><h3>{currentFolder === null ? "Ta bibliothèque est vide." : "Ce dossier est vide."}</h3><p>Ajoute un document ou crée un dossier pour commencer.</p></div>}
        </div>}
      </section>
    </div>
    {preview && <div className="files-preview-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setPreview(null); }}>
      <section className="files-preview-dialog" role="dialog" aria-modal="true" aria-label={`Aperçu de ${preview.original_name}`}>
        <header><div><p className="eyebrow">APERÇU DU FICHIER</p><h2>{preview.original_name}</h2></div><button type="button" className="box-delete-button" onClick={() => setPreview(null)}>Fermer</button></header>
        <iframe key={preview.id} title={`Aperçu de ${preview.original_name}`} src={`/api/files/${preview.id}/preview`} sandbox="allow-scripts" referrerPolicy="no-referrer" />
        <footer><span>{preview.content_type} · {formatSize(preview.size)}</span><a className="box-open-button" href={`/api/files/${preview.id}/download`}>Télécharger le fichier</a></footer>
      </section>
    </div>}
  </main></WorkspaceShell>;
}
