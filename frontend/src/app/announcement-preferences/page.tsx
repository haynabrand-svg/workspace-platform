"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type Preferences = {
  email: string;
  product_updates_opt_in: boolean;
  email_verified: boolean;
  verification_status: string;
  delivery_available: boolean;
  delivery_block_reason: string;
};

export default function AnnouncementPreferencesPage() {
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [requestingVerification, setRequestingVerification] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/announcement-preferences", { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "Could not load your preferences.");
      setPreferences(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your preferences.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function requestVerification() {
    setRequestingVerification(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/announcement-preferences", { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "A verification email could not be sent.");
      setNotice(payload.detail || "Verification email sent.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "A verification email could not be sent.");
    } finally { setRequestingVerification(false); }
  }

  async function updatePreference(enabled: boolean) {
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/announcement-preferences", {
        method: "PUT", headers: { "content-type": "application/json" },
        body: JSON.stringify({ product_updates_opt_in: enabled }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "Your preference could not be saved.");
      setPreferences(payload);
      setNotice(enabled ? "Your preference has been saved. You have opted in to product updates." : "Your preference has been saved. You have opted out of product updates.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your preference could not be saved.");
    } finally { setSaving(false); }
  }

  return (
    <main className="boxes-page">
      <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
      <div className="boxes-content feedback-content">
        <p className="eyebrow">YOUR ACCOUNT</p>
        <div className="boxes-heading"><div><h1>Email preferences<span>.</span></h1><p className="boxes-intro">Choose whether you want to receive occasional product news and workspace update announcements.</p></div></div>
        {loading ? <p className="boxes-empty">Loading your preferences...</p> : preferences && <>
          <section className="box-content-panel announcement-panel">
            <div><p className="eyebrow">ACCOUNT EMAIL</p><h2 className="announcement-account-email">{preferences.email || "No email address on this account"}</h2><p className="announcement-muted-copy">Email verification: {preferences.email_verified ? "Verified" : preferences.verification_status === "pending" ? "Pending — check your inbox" : "Not verified"}</p>{!preferences.email_verified && <button type="button" className="announcement-secondary-button" onClick={requestVerification} disabled={requestingVerification || !preferences.email}>{requestingVerification ? "Sending..." : preferences.verification_status === "pending" ? "Send another verification email" : "Send verification email"}</button>}</div>
            <div className="announcement-preference-toggle"><div><strong>Product updates and release announcements</strong><p>Receive occasional emails about new features, improvements and important workspace changes. This is optional and you can opt out at any time.</p></div><button type="button" role="switch" aria-checked={preferences.product_updates_opt_in} disabled={saving} className={preferences.product_updates_opt_in ? "announcement-switch is-on" : "announcement-switch"} onClick={() => updatePreference(!preferences.product_updates_opt_in)}><span /></button></div>
            <div className="announcement-delivery-state"><strong>Email delivery is not active yet</strong><p>{preferences.delivery_block_reason} Your choice is saved, but no product-update emails will be sent at this stage.</p></div>
          </section>
        </>}
        {error && <p className="boxes-error" role="alert">{error}</p>}
        {notice && <p className="feedback-success" role="status">{notice}</p>}
        <p className="announcement-back-link"><Link href="/account/data-export">Exporter mes données personnelles →</Link></p>
        <p className="announcement-back-link"><Link href="/">Return to your workspace →</Link></p>
      </div>
    </main>
  );
}
