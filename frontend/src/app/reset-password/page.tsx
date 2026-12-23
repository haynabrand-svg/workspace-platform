"use client";

import type { FormEvent } from "react";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const uid = searchParams.get("uid") ?? "";
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (password !== confirmation) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/password-reset/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ uid, token, new_password: password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.new_password?.[0] ?? data.detail ?? "Impossible de réinitialiser le mot de passe.");
        return;
      }
      setMessage(data.detail);
    } catch {
      setError("Le service est momentanément indisponible. Réessaie dans quelques instants.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="reset-password-title">
        <Link className="brand" href="/">Campus Flow<span>.</span></Link>
        <p className="eyebrow">SÉCURITÉ DU COMPTE</p>
        <h1 id="reset-password-title">Choisis un nouveau mot de passe.</h1>
        <p className="auth-intro">Ton nouveau mot de passe doit contenir au moins 10 caractères et respecter les règles de sécurité.</p>
        {!uid || !token ? (
          <p className="auth-error" role="alert">Ce lien est incomplet. Demande un nouveau lien de réinitialisation.</p>
        ) : (
          <form className="auth-form" onSubmit={submit}>
            <label><span>Nouveau mot de passe</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={10} required /></label>
            <label><span>Confirmer le mot de passe</span><input type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="new-password" minLength={10} required /></label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {message && <p className="auth-success" role="status">{message}</p>}
            <button type="submit" disabled={loading || password.length < 10 || confirmation.length < 10}>{loading ? "Modification…" : "Modifier le mot de passe"} <span>→</span></button>
          </form>
        )}
        <p className="auth-switch"><Link href="/login">Retour à la connexion</Link></p>
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="auth-page"><section className="auth-card">Chargement…</section></main>}><ResetPasswordForm /></Suspense>;
}
