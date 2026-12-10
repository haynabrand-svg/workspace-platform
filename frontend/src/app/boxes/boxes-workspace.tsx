"use client";

import Link from "next/link";
import LogoutButton from "../logout-button";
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
  const [color, setColor] = useState("sage");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadBoxes = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/boxes", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load your Boxes.");
      setBoxes(await response.json());
    } catch {
      setError("We couldn't connect to the Boxes service. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitialBoxes() {
      try {
        const response = await fetch("/api/boxes", { cache: "no-store" });
        if (!response.ok) throw new Error("Could not load your Boxes.");
        const data: BoxItem[] = await response.json();
        if (active) setBoxes(data);
      } catch {
        if (active) setError("We couldn't connect to the Boxes service. Please try again.");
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
    setColor("sage");
    setEditingId(null);
  }

  function startEditing(box: BoxItem) {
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
      if (!response.ok) throw new Error("Could not save this Box.");
      resetForm();
      await loadBoxes();
    } catch {
      setError("Your Box couldn't be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteBox(id: number) {
    if (!window.confirm("Delete this Box? This action cannot be undone.")) return;
    try {
      const response = await fetch(`/api/boxes/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete this Box.");
      setBoxes((current) => current.filter((box) => box.id !== id));
      if (editingId === id) resetForm();
    } catch {
      setError("This Box couldn't be deleted. Please try again.");
    }
  }

  return (
    <main className="boxes-page">
      <header className="boxes-topbar">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <div className="topbar-actions"><Link className="back-link" href="/">← Back to overview</Link><LogoutButton /></div>
      </header>
      <div className="boxes-content" id="boxes-layout-container">
        <WorkspaceLayoutCustomizer storageKey="workspace-boxes-layout" pageLabel="BOXES PAGE" containerId="boxes-layout-container" sections={[{ id: "create-box", label: "Create a Box" }, { id: "box-library", label: "Your Boxes" }]} />
        <p className="eyebrow">YOUR PERSONAL SPACE</p>
        <div className="boxes-heading">
          <div>
            <h1>Your Boxes<span>.</span></h1>
            <p className="boxes-intro">Create a space for each part of your life, work or ideas.</p>
          </div>
          <span className="boxes-count">{boxes.length} {boxes.length === 1 ? "BOX" : "BOXES"}</span>
        </div>
        <section className="create-box-panel" data-workspace-layout-section="create-box">
          <div className="create-box-heading">
            <div>
              <p className="eyebrow">{editingId === null ? "START WITH A SPACE" : "UPDATE YOUR SPACE"}</p>
              <h2>{editingId === null ? "Create a new Box" : "Edit your Box"}</h2>
            </div>
            <span className="create-box-icon">{editingId === null ? "＋" : "✎"}</span>
          </div>
          <form className="create-box-form" onSubmit={saveBox}>
            <label>
              <span>Box name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. University, Personal projects..." maxLength={100} required />
            </label>
            <label>
              <span>Color</span>
              <select value={color} onChange={(event) => setColor(event.target.value)}>
                <option value="sage">Sage</option>
                <option value="blue">Blue</option>
                <option value="lavender">Lavender</option>
                <option value="peach">Peach</option>
                <option value="sand">Sand</option>
              </select>
            </label>
            <label>
              <span>Description <small>Optional</small></span>
              <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What would you like to keep here?" maxLength={500} />
            </label>
            <div className="box-form-actions">
              <button type="submit" disabled={saving || !name.trim()}>{saving ? "Saving..." : editingId === null ? "Create Box" : "Save changes"} <span>→</span></button>
              {editingId !== null && <button className="box-cancel-button" type="button" onClick={resetForm}>Cancel</button>}
            </div>
          </form>
        </section>
        <section className="your-boxes-section" data-workspace-layout-section="box-library">
          <div className="boxes-section-title">
            <div>
              <p className="eyebrow">ALL YOUR SPACES</p>
              <h2>Recently updated</h2>
            </div>
          </div>
          {error && <p className="boxes-error" role="alert">{error}</p>}
          {loading ? (
            <p className="boxes-empty">Loading your Boxes...</p>
          ) : boxes.length === 0 ? (
            <div className="boxes-empty">
              <span className="empty-box-symbol">▦</span>
              <h3>Your first Box starts here.</h3>
              <p>Create a space above to give your ideas and projects a home.</p>
            </div>
          ) : (
            <div className="boxes-list">
              {boxes.map((box) => (
                <article className="box-item" key={box.id}>
                  <span className={`box-item-icon box-color-${box.color || "sage"}`}>▦</span>
                  <div className="box-item-copy">
                    <h3><Link className="box-title-link" href={`/boxes/${box.id}`}>{box.name}</Link></h3>
                    <p>{box.description || "A space ready for your content."}</p>
                    <small>Updated {new Date(box.updated_at).toLocaleDateString()}</small>
                  </div>
                  <div className="box-item-actions">
                    <Link className="box-open-button" href={`/boxes/${box.id}`}>Open</Link>
                    <button className="box-edit-button" type="button" onClick={() => startEditing(box)}>Edit</button>
                    <button className="box-delete-button" type="button" onClick={() => void deleteBox(box.id)} aria-label={`Delete ${box.name}`}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
