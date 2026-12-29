"use client";

import Link from "next/link";
import WorkspaceShell from "../workspace-shell";
import { useCampusLanguage } from "../use-campus-language";
import WorkspaceLayoutCustomizer from "../workspace-layout-customizer";
import { FormEvent, useCallback, useEffect, useState } from "react";

type BoxItem = {
  id: number;
  name: string;
  description: string;
  color: string;
  can_manage: boolean;
  created_at: string;
  updated_at: string;
};

export default function BoxesWorkspace() {
  const { t } = useCampusLanguage();
  const [boxes, setBoxes] = useState<BoxItem[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("sage");
  const [editingId, setEditingId] = useState<number | null>(null);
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
    const timer = window.setTimeout(() => { void loadBoxes(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadBoxes]);

  function resetForm() {
    setName("");
    setDescription("");
    setColor("sage");
    setEditingId(null);
  }

  function startEditing(box: BoxItem) {
    if (!box.can_manage) return;
    setEditingId(box.id);
    setName(box.name);
    setDescription(box.description);
    setColor(box.color || "sage");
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
    if (!window.confirm("Supprimer cette Box ? Cette action est irréversible.")) return;
    try {
      const response = await fetch(`/api/boxes/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Impossible de supprimer cette Box.");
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
        <WorkspaceLayoutCustomizer storageKey="workspace-boxes-layout" pageLabel="PAGE BOXES" containerId="boxes-layout-container" sections={[{ id: "create-box", label: "Créer une Box" }, { id: "box-library", label: "Tes Boxes" }]} />
        <p className="eyebrow">{t("TON ESPACE PERSONNEL", "YOUR PERSONAL SPACE", "TU ESPACIO PERSONAL")}</p>
        <div className="boxes-heading">
          <div>
            <h1>{t("Mes Boxes", "My Boxes", "Mis Boxes")}<span>.</span></h1>
            <p className="boxes-intro">{t("Crée un espace pour organiser tes cours, tes idées ou tes projets.", "Create a space to organize your classes, ideas, or projects.", "Crea un espacio para organizar tus clases, ideas o proyectos.")}</p>
          </div>
          <span className="boxes-count">{boxes.length} {boxes.length === 1 ? "BOX" : "BOXES"}</span>
        </div>
        <section className="create-box-panel" data-workspace-layout-section="create-box">
          <div className="create-box-heading">
            <div>
              <p className="eyebrow">{editingId === null ? t("COMMENCER PAR UN ESPACE", "START WITH A SPACE", "EMPIEZA CON UN ESPACIO") : t("MODIFIER TON ESPACE", "EDIT YOUR SPACE", "EDITAR TU ESPACIO")}</p>
              <h2>{editingId === null ? t("Créer une nouvelle Box", "Create a new Box", "Crear una nueva Box") : t("Modifier ta Box", "Edit your Box", "Editar tu Box")}</h2>
            </div>
            <span className="create-box-icon">{editingId === null ? "＋" : "✎"}</span>
          </div>
          <form className="create-box-form" onSubmit={saveBox}>
            <label>
              <span>{t("Nom de la Box", "Box name", "Nombre de la Box")}</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder={t("ex. Études, projets personnels…", "e.g. Studies, personal projects…", "p. ej. Estudios, proyectos personales…")} maxLength={100} required />
            </label>
            <label>
              <span>{t("Couleur", "Color", "Color")}</span>
              <select value={color} onChange={(event) => setColor(event.target.value)}>
                <option value="sage">{t("Vert sauge", "Sage", "Verde salvia")}</option>
                <option value="blue">{t("Bleu", "Blue", "Azul")}</option>
                <option value="lavender">{t("Lavande", "Lavender", "Lavanda")}</option>
                <option value="peach">{t("Pêche", "Peach", "Melocotón")}</option>
                <option value="sand">{t("Sable", "Sand", "Arena")}</option>
              </select>
            </label>
            <label>
              <span>{t("Description", "Description", "Descripción")} <small>{t("Facultatif", "Optional", "Opcional")}</small></span>
              <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder={t("Que souhaites-tu conserver ici ?", "What would you like to keep here?", "¿Qué te gustaría guardar aquí?")} maxLength={500} />
            </label>
            <div className="box-form-actions">
              <button type="submit" disabled={saving || !name.trim()}>{saving ? "Enregistrement…" : editingId === null ? "Créer la Box" : "Enregistrer les modifications"} <span>→</span></button>
              {editingId !== null && <button className="box-cancel-button" type="button" onClick={resetForm}>{t("Annuler", "Cancel", "Cancelar")}</button>}
            </div>
          </form>
        </section>
        <section className="your-boxes-section" data-workspace-layout-section="box-library">
          <div className="boxes-section-title">
            <div>
              <p className="eyebrow">{t("TOUS TES ESPACES", "ALL YOUR SPACES", "TODOS TUS ESPACIOS")}</p>
              <h2>{t("Récemment modifiées", "Recently updated", "Actualizadas recientemente")}</h2>
            </div>
          </div>
          {error && <p className="boxes-error" role="alert">{error}</p>}
          {loading ? (
            <p className="boxes-empty">{t("Chargement de tes Boxes…", "Loading your Boxes…", "Cargando tus Boxes…")}</p>
          ) : boxes.length === 0 ? (
            <div className="boxes-empty">
              <span className="empty-box-symbol">▦</span>
              <h3>{t("Ta première Box commence ici.", "Your first Box starts here.", "Tu primera Box empieza aquí.")}</h3>
              <p>{t("Crée un espace ci-dessus pour donner une place à tes idées.", "Create a space above to give your ideas a home.", "Crea un espacio arriba para dar un lugar a tus ideas.")}</p>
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
                    <Link className="box-open-button" href={`/boxes/${box.id}`}>{t("Ouvrir", "Open", "Abrir")}</Link>
                    {box.can_manage ? <><button className="box-edit-button" type="button" onClick={() => startEditing(box)}>{t("Modifier", "Edit", "Editar")}</button><button className="box-delete-button" type="button" onClick={() => void deleteBox(box.id)} aria-label={`Supprimer ${box.name}`}>{t("Supprimer", "Delete", "Eliminar")}</button></> : <small className="files-limit-note">Gestion réservée au propriétaire ou à un administrateur</small>}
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
