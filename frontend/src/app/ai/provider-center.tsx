"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type Provider = "openai" | "anthropic" | "gemini";
type Credential = { provider: Provider; key_hint: string; created_at: string; updated_at: string; verified_at: string | null };
const providers: { id: Provider; name: string; description: string; url: string }[] = [
  { id: "openai", name: "OpenAI", description: "Connect an OpenAI API key for future GPT-powered tools.", url: "https://platform.openai.com/api-keys" },
  { id: "anthropic", name: "Anthropic", description: "Connect an Anthropic API key for future Claude-powered tools.", url: "https://console.anthropic.com/settings/keys" },
  { id: "gemini", name: "Google Gemini", description: "Connect a Gemini API key for future Google AI tools.", url: "https://aistudio.google.com/app/apikey" },
];

export default function AiProviderCenter() {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [provider, setProvider] = useState<Provider>("openai");
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/ai/providers", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Could not load provider settings.");
    setCredentials(data as Credential[]);
  }
  useEffect(() => { let active = true; fetch("/api/ai/providers", { cache: "no-store" }).then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.detail || "Could not load provider settings."); if (active) setCredentials(data as Credential[]); }).catch(err => { if (active) setError(err instanceof Error ? err.message : "Could not load provider settings."); }); return () => { active = false; }; }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/ai/providers", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ provider, api_key: apiKey }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Credential could not be saved.");
      setApiKey(""); setMessage(data.detail || "Credential saved."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Credential could not be saved."); }
    finally { setBusy(false); }
  }

  async function disconnect(id: Provider) {
    if (!window.confirm(`Disconnect ${providers.find(item => item.id === id)?.name}?`)) return;
    setBusy(true); setError(""); setMessage("");
    try { const response = await fetch(`/api/ai/providers/${id}`, { method: "DELETE" }); if (!response.ok) { const data = await response.json(); throw new Error(data.detail || "Could not disconnect provider."); } setMessage("Provider credential removed."); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not disconnect provider."); }
    finally { setBusy(false); }
  }

  return <div className="workspace-app"><aside className="sidebar" aria-label="Workspace sidebar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="sidebar-label">YOUR SPACE</div><nav className="side-nav"><Link className="nav-link" href="/">⌂ Overview</Link><Link className="nav-link" href="/studio">✎ Student Studio</Link><Link className="nav-link active" href="/ai">✧ AI providers</Link></nav><div className="sidebar-bottom"><div className="sidebar-label">AI CENTRE</div><p className="sidebar-caption">Connect your own AI provider accounts.</p></div></aside><main className="main-content"><header className="topbar"><div><p className="topbar-kicker">SETTINGS & INTEGRATIONS</p><p className="topbar-title">AI provider centre</p></div><LogoutButton /></header><div className="studio-content"><section className="studio-intro"><div><p className="eyebrow">YOUR AI CONNECTIONS</p><h1>Bring your AI tools into Workspace.</h1><p>Connect your own API credentials. Your keys are encrypted on the server and never shown again after saving.</p></div></section><section className="studio-panel"><div className="boxes-section-title"><div><p className="eyebrow">AVAILABLE PROVIDERS</p><h2>Provider accounts</h2></div></div><div className="dashboard-list">{providers.map(item => { const saved = credentials.find(credential => credential.provider === item.id); return <article className="dashboard-list-item" key={item.id}><span className="box-item-icon box-color-sage">✧</span><span className="dashboard-list-copy"><strong>{item.name}</strong><small>{item.description}</small>{saved ? <small>Credential stored · ending in {saved.key_hint} · {saved.verified_at ? "Verified" : "Not yet verified"}</small> : <small>Not connected</small>}</span><span className="dashboard-list-actions">{saved ? <button type="button" className="button button-secondary" disabled={busy} onClick={() => void disconnect(item.id)}>Disconnect</button> : <a className="text-link" href={item.url} target="_blank" rel="noreferrer">Get API key ↗</a>}</span></article>; })}</div></section><section className="studio-panel"><div className="boxes-section-title"><div><p className="eyebrow">CONNECT A PROVIDER</p><h2>Save an API key</h2></div></div><form className="stack-form" onSubmit={save}><label htmlFor="ai-provider">Provider</label><select id="ai-provider" value={provider} onChange={event => setProvider(event.target.value as Provider)}><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="gemini">Google Gemini</option></select><label htmlFor="ai-api-key">API key</label><input id="ai-api-key" type="password" autoComplete="off" value={apiKey} onChange={event => setApiKey(event.target.value)} placeholder="Paste your provider API key" required maxLength={4096} /><p className="studio-muted">The key is sent to Workspace over your authenticated connection, encrypted before database storage, and never returned to the browser. Do not paste it into a chat or support message.</p><button className="button button-primary" type="submit" disabled={busy || !apiKey.trim()}>{busy ? "Saving…" : "Save encrypted key"}</button></form></section>{error ? <p className="form-error" role="alert">{error}</p> : null}{message ? <p className="form-success" role="status">{message}</p> : null}<section className="studio-panel"><p className="eyebrow">IMPORTANT BEFORE USING AI</p><p>Saving a key only stores the credential. Provider verification and AI chat are not enabled yet. API usage can cost money, and a ChatGPT, Claude or Google consumer subscription does not automatically include API credits. Workspace will not send your notes, files or board content to a provider without a separate, explicit choice.</p></section></div></main></div>;
}
