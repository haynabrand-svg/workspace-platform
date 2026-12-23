"use client";

import type { FormEvent } from "react";
import Link from "next/link";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.email?.[0] ?? data.detail ?? "Vérifie ton adresse e-mail.");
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
      <section className="auth-card" aria-labelledby="reset-request-title">
        <Link className="brand" href="/">Campus Flow<span>.</span></Link>
        <p className="eyebrow">AIDE À LA CONNEXION</p>
        <h1 id="reset-request-title">Mot de passe oublié ?</h1>
        <p className="auth-intro">Indique l’adresse e-mail associée à ton compte. Si elle correspond à un compte actif, tu recevras un lien pour choisir un nouveau mot de passe.</p>
        <form className="auth-form" onSubmit={submit}>
          <label><span>Adresse e-mail</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          {message && <p className="auth-success" role="status">{message}</p>}
          <button type="submit" disabled={loading}>{loading ? "Envoi…" : "Envoyer le lien"} <span>→</span></button>
        </form>
        <p className="auth-switch"><Link href="/login">Retour à la connexion</Link></p>
        <p className="auth-footnote">Pour protéger les comptes, le message affiché est identique que l’adresse soit associée ou non à un compte.</p>
      </section>
    </main>
  );
}
