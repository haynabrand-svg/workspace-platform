"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

type AuthFormProps = { mode: "login" | "register" };

export default function AuthForm({ mode }: AuthFormProps) {
  const isRegister = mode === "register";
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(isRegister ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        const detail = data.detail;
        setError(typeof detail === "string" ? detail : "Please check your details and try again.");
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
      setError("The service is unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <p className="eyebrow">{isRegister ? "CREATE YOUR PERSONAL SPACE" : "WELCOME BACK"}</p>
        <h1>{isRegister ? "Make room for what matters." : "Your space, ready when you are."}</h1>
        <p className="auth-intro">{isRegister ? "Create an account to keep your Boxes and notes private." : "Sign in to continue to your personal workspace."}</p>
        <form className="auth-form" onSubmit={submit}>
          <label>
            <span>Username</span>
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" minLength={3} maxLength={150} required />
          </label>
          {isRegister && (
            <label>
              <span>Email address</span>
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
            </label>
          )}
          <label>
            <span>Password</span>
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 10 : 1} required />
          </label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button type="submit" disabled={loading}>{loading ? "Please wait..." : isRegister ? "Create account" : "Sign in"} <span>→</span></button>
        </form>
        <p className="auth-switch">
          {isRegister ? "Already have an account?" : "New to Workspace?"}{" "}
          <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link>
        </p>
        <p className="auth-footnote">Your password is securely hashed. Your session tokens are stored in HttpOnly cookies.</p>
      </section>
    </main>
  );
}
