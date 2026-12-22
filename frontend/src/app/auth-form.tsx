"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

type AuthFormProps = { mode: "login" | "register" };

export default function AuthForm({ mode }: AuthFormProps) {
  const isRegister = mode === "register";
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const checks = [
    { label: "Au moins 10 caractères", valid: password.length >= 10 },
    { label: "Ne pas utiliser un mot de passe trop courant", valid: password.length >= 10 && !["password123", "1234567890", "qwerty1234"].includes(password.toLowerCase()) },
  ];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, email, password, ...(isRegister ? { terms_accepted: termsAccepted } : {}) }),
      });
      const data = await response.json();
      if (!response.ok) {
        const detail = data.detail;
        setError(typeof detail === "string" ? detail : "Vérifie les informations saisies, puis réessaie.");
        return;
      }
      const next = new URLSearchParams(window.location.search).get("next");
      let destination = "/";
      if (next) {
        const target = new URL(next, window.location.origin);
        if (target.origin === window.location.origin) destination = target.pathname + target.search + target.hash;
      }
      window.location.assign(destination);
    } catch {
      setError("Le service est momentanément indisponible. Réessaie dans quelques instants.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="brand" href="/">CampusFlow<span>.</span></Link>
        <p className="eyebrow">{isRegister ? "BIENVENUE DANS TON ESPACE" : "HEUREUX DE TE REVOIR"}</p>
        <h1 id="auth-title">{isRegister ? "Crée un espace pour tes projets." : "Retrouve ton espace."}</h1>
        <p className="auth-intro">{isRegister ? "Organise tes études, tes idées, tes notes et tes prochaines opportunités au même endroit." : "Connecte-toi pour retrouver tes notes, tes espaces et ton parcours étudiant."}</p>
        <form className="auth-form" onSubmit={submit}>
          {isRegister && <label><span>Nom d&apos;utilisateur</span><input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" minLength={3} maxLength={150} required /></label>}
          {!isRegister && <label><span>Nom d&apos;utilisateur</span><input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" minLength={3} maxLength={150} required /></label>}
          {isRegister && <label><span>Adresse e-mail</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>}
          <label>
            <span>Mot de passe</span>
            <span className="password-field"><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 10 : 1} required /><button className="password-toggle" type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}>{showPassword ? "Masquer" : "Afficher"}</button></span>
          </label>
          {isRegister && <label className="auth-consent"><input type="checkbox" checked={termsAccepted} onChange={event => setTermsAccepted(event.target.checked)} required /><span>J’accepte les <Link href="/terms" target="_blank">conditions d’utilisation</Link> et j’ai pris connaissance de la <Link href="/privacy" target="_blank">politique de confidentialité</Link>.</span></label>}
          {isRegister && <ul className="password-rules" aria-live="polite">{checks.map(check => <li key={check.label} className={check.valid ? "valid" : ""}>{check.valid ? "✓" : "○"} {check.label}</li>)}</ul>}
          {!isRegister && <p className="forgot-password"><Link href="/forgot-password">Mot de passe oublié ?</Link></p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" disabled={loading || (isRegister && (password.length < 10 || !termsAccepted))}>{loading ? "Un instant…" : isRegister ? "Créer mon compte" : "Se connecter"} <span>→</span></button>
        </form>
        <p className="auth-switch">{isRegister ? "Tu as déjà un compte&nbsp;?" : "Tu découvres CampusFlow&nbsp;?"}{" "}<Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Se connecter" : "Créer un compte"}</Link></p>
        <p className="auth-footnote">Tes données personnelles sont protégées. Consulte nos <Link href="/privacy">informations sur la confidentialité</Link>.</p>
        <nav className="auth-legal" aria-label="Informations légales"><Link href="/terms">Conditions d’utilisation</Link><Link href="/privacy">Confidentialité</Link><Link href="/legal">Mentions légales</Link></nav>
      </section>
    </main>
  );
}
