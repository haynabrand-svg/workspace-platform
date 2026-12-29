"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function VerifyEmailPage() {
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Vérification de ton adresse e-mail…");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      Promise.resolve().then(() => {
        setState("error");
        setMessage("Ce lien de vérification ne contient pas de jeton.");
      });
      return;
    }
    fetch("/api/announcement-preferences/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.detail || "Ce lien de vérification ne peut pas être utilisé.");
        setState("success");
        setMessage(payload.detail || "Ton adresse e-mail pour les actualités a été vérifiée.");
      })
      .catch((error: unknown) => {
        setState("error");
        setMessage(error instanceof Error ? error.message : "This verification link could not be used.");
      });
  }, []);

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand" href="/">CampusFlow<span>.</span></Link>
        <p className="eyebrow">VÉRIFICATION DES E-MAILS</p>
        <h1>{state === "success" ? "Adresse e-mail vérifiée." : state === "error" ? "Vérification impossible." : "Un instant…"}</h1>
        <p role="status">{message}</p>
        <Link className="auth-submit-link" href="/announcement-preferences">Retour aux préférences d’e-mail →</Link>
      </section>
    </main>
  );
}
