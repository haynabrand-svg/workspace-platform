"use client";

import Link from "next/link";
import { useState } from "react";
import LogoutButton from "../../logout-button";

export default function JoinWorkspace({ token }: { token: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [joined, setJoined] = useState<{ workspace_name: string; role: string } | null>(null);

  async function acceptInvitation() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/workspaces/invitations/accept", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "This invitation couldn't be accepted.");
      setJoined({ workspace_name: data.workspace_name, role: data.role });
    } catch (err) {
      setError(err instanceof Error ? err.message : "This invitation couldn't be accepted.");
    } finally { setLoading(false); }
  }

  return <main className="auth-page"><section className="auth-card">
    <Link className="brand" href="/">workspace<span>.</span></Link>
    <p className="eyebrow">YOU'VE BEEN INVITED</p>
    {joined ? <>
      <h1>You're in.</h1>
      <p className="auth-intro">You joined <strong>{joined.workspace_name}</strong> as a {joined.role}.</p>
      <Link className="note-save-button" href="/workspaces">Open shared Workspaces →</Link>
    </> : <>
      <h1>Join a shared Workspace.</h1>
      <p className="auth-intro">Accept this invitation to collaborate with the group. The link can only be used once and may expire.</p>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button type="button" onClick={() => void acceptInvitation()} disabled={loading}>{loading ? "Joining..." : "Accept invitation"} <span>→</span></button>
    </>}
    <div className="auth-switch"><Link href="/workspaces">Go to your Workspaces</Link></div>
    <div className="auth-footnote"><LogoutButton /></div>
  </section></main>;
}
