"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import LogoutButton from "../../logout-button";

export default function AccountDataExportPage() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/account/export", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
        cache: "no-store",
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.detail || "L’export n'a pas pu être généré.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "campus-flow-account-export.zip";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setPassword("");
      setNotice("Ton export a été préparé. Vérifie le dossier de téléchargements de ton appareil.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Une erreur est survenue pendant l'export.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="boxes-page">
      <header className="boxes-topbar">
        <Link className="brand" href="/">Campus Flow<span>.</span></Link>
        <div className="topbar-actions">
          <Link className="back-link" href="/">← Mon espace</Link>
          <LogoutButton />
        </div>
      </header>
      <div className="boxes-content feedback-content">
        <p className="eyebrow">MON COMPTE</p>
        <div className="boxes-heading">
          <div>
            <h1>Exporter mes données<span>.</span></h1>
            <p className="boxes-intro">Télécharge une copie des informations et des fichiers associés à ton compte Campus Flow.</p>
          </div>
        </div>
        <section className="box-content-panel announcement-panel">
          <h2>Avant de commencer</h2>
          <ul>
            <li>L&apos;export contient les données que tu possèdes ou que tu as créées, ainsi que tes fichiers personnels.</li>
            <li>Les mots de passe, jetons de session et clés API des fournisseurs IA ne sont jamais inclus.</li>
            <li>Les données privées des autres membres ne sont pas incluses.</li>
            <li>La génération est limitée en taille. Si ton compte dépasse cette limite, contacte l’équipe avant de réessayer.</li>
            <li>Cette opération ne supprime aucune donnée et ne ferme pas ton compte.</li>
          </ul>
          <form onSubmit={handleSubmit} className="feedback-form">
            <label htmlFor="account-export-password">Confirme ton mot de passe actuel</label>
            <input
              id="account-export-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              maxLength={256}
            />
            <button type="submit" disabled={busy || !password}>
              {busy ? "Préparation de l'archive…" : "Télécharger mes données"}
            </button>
          </form>
        </section>
        {error && <p className="boxes-error" role="alert">{error}</p>}
        {notice && <p className="feedback-success" role="status">{notice}</p>}
        <p className="announcement-back-link"><Link href="/account/closure-preview">Préparer une éventuelle fermeture de compte →</Link></p>
        <p className="announcement-back-link"><Link href="/announcement-preferences">Préférences de mon compte →</Link></p>
        <p className="announcement-back-link"><Link href="/privacy">Politique de confidentialité →</Link></p>
      </div>
    </main>
  );
}
