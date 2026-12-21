"use client";

import Link from "next/link";
import WorkspaceShell from "../workspace-shell";
import WorkspaceLayoutCustomizer from "../workspace-layout-customizer";
import { FormEvent, useCallback, useEffect, useState } from "react";

type BoxItem = {
  id: number;
  name: string;
  description: string;
  color: string;
  created_at: string;
  updated_at: string;
};

export default function BoxesWorkspace() {
  const [boxes, setBoxes] = useState<BoxItem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setCouleur] = useState("sage");
  const [editingId, setModifieringId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadBoxes = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/boxes", { cache: "no-store" });
      if (!response.ok) throw new Error("Impossible de charger tes Boxes.");
      setBoxes(await response.json());
    } catch {
      setError("Impossible de charger tes Boxes. Réessaie.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitialBoxes() {
      try {
        const response = await fetch("/api/boxes", { cache: "no-store" });
        if (!response.ok) throw new Error("Impossible de charger tes Boxes.");
        const data: BoxItem[] = await response.json();
        if (active) setBoxes(data);
      } catch {
        if (active) setError("Impossible de charger tes Boxes. Réessaie.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInitialBoxes();
    return () => { active = false; };
  }, []);

  function resetForm() {
    setName("");
    setDescription("");
    setCouleur("sage");
    setModifieringId(null);
  }

  function startModifiering(box: BoxItem) {
    setModifieringId(box.id);
    setName(box.name);
    setDescription(box.description);
    setCouleur(box.color || "sage");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveBox(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError("");
    try {
      const editing = editingId !== null;
      const response = await fetch(editing ? `/api/boxes/${editingId}` : "/api/boxes", {
        method: editing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          color,
        }),
      });
      if (!response.ok) throw new Error("Impossible d’enregistrer cette Box.");
      resetForm();
      await loadBoxes();
    } catch {
      setError("Ta Box n’a pas pu être enregistrée. Réessaie.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteBox(id: number) {
    if (!window.confirm("Supprimer this Box? This action cannot be undone.")) return;
    try {
      const response = await fetch(`/api/boxes/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete this Box.");
      setBoxes((current) => current.filter((box) => box.id !== id));
      if (editingId === id) resetForm();
    } catch {
      setError("Cette Box n’a pas pu être supprimée. Réessaie.");
    }
  }

  return (
    <WorkspaceShell activeSection="boxes" pageTitle="Boxes">
      <main className="boxes-page">
      <div className="boxes-content" id="boxes-layout-container">
        <WorkspaceLayoutCustomizer storageKey="workspace-boxes-layout" pageLabel="BOXES PAGE" containerId="boxes-layout-container" sections={[{ id: "create-box", label: "Créer une Box" }, { id: "box-library", label: "Your Boxes" }]} />
        <p className="eyebrow">TON ESPACE PERSONNEL</p>
        <div className="boxes-heading">
          <div>
            <h1>Mes Boxes<span>.</span></h1>
            <p className="boxes-intro">Crée un espace pour organiser tes cours, tes idées ou tes projets.</p>
          </div>
          <span className="boxes-count">{boxes.length} {boxes.length === 1 ? "BOX" : "BOXES"}</span>
        </div>
        <section className="create-box-panel" data-workspace-layout-section="create-box">
          <div className="create-box-heading">
            <div>
              <p className="eyebrow">{editingId === null ? "COMMENCER PAR UN ESPACE" : "MODIFIER TON ESPACE"}</p>
              <h2>{editingId === null ? "Créer une nouvelle Box" : "Modifier ta Box"}</h2>
            </div>
            <span className="create-box-icon">{editingId === null ? "＋" : "✎"}</span>
          </div>
          <form className="create-box-form" onSubmit={saveBox}>
            <label>
              <span>Nom de la Box</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="ex. Études, projets personnels…" maxLength={100} required />
            </label>
            <label>
              <span>Couleur</span>
              <select value={color} onChange={(event) => setCouleur(event.target.value)}>
                <option value="sage">Vert sauge</option>
                <option value="blue">Bleu</option>
                <option value="lavender">Lavande</option>
                <option value="peach">Pêche</option>
                <option value="sand">Sable</option>
              </select>
            </label>
            <label>
              <span>Description <small>Facultatif</small></span>
              <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Que souhaites-tu conserver ici ?" maxLength={500} />
            </label>
            <div className="box-form-actions">
              <button type="submit" disabled={saving || !name.trim()}>{saving ? "Enregistrement…" : editingId === null ? "Create Box" : "Enregistrer les modifications"} <span>→</span></button>
              {editingId !== null && <button className="box-cancel-button" type="button" onClick={resetForm}>Annuler</button>}
            </div>
          </form>
        </section>
        <section className="your-boxes-section" data-workspace-layout-section="box-library">
          <div className="boxes-section-title">
            <div>
              <p className="eyebrow">TOUS TES ESPACES</p>
              <h2>Récemment modifiées</h2>
            </div>
          </div>
          {error && <p className="boxes-error" role="alert">{error}</p>}
          {loading ? (
            <p className="boxes-empty">Chargement de tes Boxes…</p>
          ) : boxes.length === 0 ? (
            <div className="boxes-empty">
              <span className="empty-box-symbol">▦</span>
              <h3>Ta première Box commence ici.</h3>
              <p>Crée un espace ci-dessus pour donner une place à tes idées.</p>
            </div>
          ) : (
            <div className="boxes-list">
              {boxes.map((box) => (
                <article className="box-item" key={box.id}>
                  <span className={`box-item-icon box-color-${box.color || "sage"}`}>▦</span>
                  <div className="box-item-copy">
                    <h3><Link className="box-title-link" href={`/boxes/${box.id}`}>{box.name}</Link></h3>
                    <p>{box.description || "Un espace prêt à accueillir tes contenus."}</p>
                    <small>Modifiée le {new Date(box.updated_at).toLocaleDateString()}</small>
                  </div>
                  <div className="box-item-actions">
                    <Link className="box-open-button" href={`/boxes/${box.id}`}>Ouvrir</Link>
                    <button className="box-edit-button" type="button" onClick={() => startModifiering(box)}>Modifier</button>
                    <button className="box-delete-button" type="button" onClick={() => void deleteBox(box.id)} aria-label={`Supprimer ${box.name}`}>Supprimer</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
      </main>
    </WorkspaceShell>
  );
}
