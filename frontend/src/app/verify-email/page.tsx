"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function VerifyEmailPage() {
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      Promise.resolve().then(() => {
        setState("error");
        setMessage("This verification link is missing its token.");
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
        if (!response.ok) throw new Error(payload.detail || "This verification link could not be used.");
        setState("success");
        setMessage(payload.detail || "Your email address has been verified.");
      })
      .catch((error: unknown) => {
        setState("error");
        setMessage(error instanceof Error ? error.message : "This verification link could not be used.");
      });
  }, []);

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <p className="eyebrow">EMAIL VERIFICATION</p>
        <h1>{state === "success" ? "Email verified." : state === "error" ? "Verification unavailable." : "One moment..."}</h1>
        <p role="status">{message}</p>
        <Link className="auth-submit-link" href="/announcement-preferences">Return to email preferences →</Link>
      </section>
    </main>
  );
}
