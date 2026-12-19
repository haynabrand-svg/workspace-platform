"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type Provider = "openai" | "anthropic" | "gemini" | "mistral" | "groq" | "openrouter" | "deepseek" | "custom";
type Credential = { provider: Provider; key_hint: string; base_url: string; default_model: string; created_at: string; updated_at: string; verified_at: string | null };
const providers: { id: Provider; name: string; description: string; url: string; baseUrl: string; compatible: boolean }[] = [
  { id: "openai", name: "OpenAI", description: "GPT models through the OpenAI API.", url: "https://platform.openai.com/api-keys", baseUrl: "https://api.openai.com/v1", compatible: true },
  { id: "anthropic", name: "Anthropic", description: "Claude models through Anthropic's native API.", url: "https://console.anthropic.com/settings/keys", baseUrl: "", compatible: false },
  { id: "gemini", name: "Google Gemini", description: "Gemini models through Google AI Studio.", url: "https://aistudio.google.com/app/apikey", baseUrl: "", compatible: false },
  { id: "mistral", name: "Mistral", description: "Mistral models through an OpenAI-compatible endpoint.", url: "https://console.mistral.ai/api-keys/", baseUrl: "https://api.mistral.ai/v1", compatible: true },
  { id: "groq", name: "Groq", description: "Fast hosted models, including supported open models.", url: "https://console.groq.com/keys", baseUrl: "https://api.groq.com/openai/v1", compatible: true },
  { id: "openrouter", name: "OpenRouter", description: "One API key to route requests to many model providers.", url: "https://openrouter.ai/keys", baseUrl: "https://openrouter.ai/api/v1", compatible: true },
  { id: "deepseek", name: "DeepSeek", description: "DeepSeek models through its OpenAI-compatible API.", url: "https://platform.deepseek.com/api_keys", baseUrl: "https://api.deepseek.com", compatible: true },
  { id: "custom", name: "Other provider / custom endpoint", description: "Connect another OpenAI-compatible service by entering its HTTPS API base URL.", url: "", baseUrl: "", compatible: true },
];

export default function AiProviderCenter() {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [provider, setProvider] = useState<Provider>("openai");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("https://api.openai.com/v1");
  const [modelName, setModelName] = useState("");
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
      const response = await fetch("/api/ai/providers", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ provider, api_key: apiKey, base_url: baseUrl, default_model: modelName }) });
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

  return <div className="workspace-app"><aside className="sidebar" aria-label="Workspace sidebar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="sidebar-label">YOUR SPACE</div><nav className="side-nav"><Link className="nav-link" href="/">⌂ Overview</Link><Link className="nav-link" href="/studio">✎ Student Studio</Link><Link className="nav-link active" href="/ai">✧ AI providers</Link></nav><div className="sidebar-bottom"><div className="sidebar-label">AI CENTRE</div><p className="sidebar-caption">Connect your own AI provider accounts.</p></div></aside><main className="main-content"><header className="topbar"><div><p className="topbar-kicker">SETTINGS & INTEGRATIONS</p><p className="topbar-title">AI provider centre</p></div><LogoutButton /></header><div className="studio-content"><section className="studio-intro"><div><p className="eyebrow">YOUR AI CONNECTIONS</p><h1>Bring your AI tools into Workspace.</h1><p>Connect your own API credentials. Your keys are encrypted on the server and never shown again after saving.</p></div></section><section className="studio-panel"><div className="boxes-section-title"><div><p className="eyebrow">AVAILABLE PROVIDERS</p><h2>Provider accounts</h2></div></div><div className="dashboard-list">{providers.map(item => { const saved = credentials.find(credential => credential.provider === item.id); return <article className="dashboard-list-item" key={item.id}><span className="box-item-icon box-color-sage">✧</span><span className="dashboard-list-copy"><strong>{item.name}</strong><small>{item.description}</small>{saved ? <small>Credential stored · ending in {saved.key_hint} · {saved.default_model || "No model selected"} · {saved.verified_at ? "Verified" : "Not yet verified"}</small> : <small>Not connected</small>}</span><span className="dashboard-list-actions">{saved ? <button type="button" className="button button-secondary" disabled={busy} onClick={() => void disconnect(item.id)}>Disconnect</button> : <a className="text-link" href={item.url} target="_blank" rel="noreferrer">Get API key ↗</a>}</span></article>; })}</div></section><section className="studio-panel"><div className="boxes-section-title"><div><p className="eyebrow">CONNECT A PROVIDER</p><h2>Save an API key</h2></div></div><form className="stack-form" onSubmit={save}><label htmlFor="ai-provider">Provider</label><select id="ai-provider" value={provider} onChange={event => { const next = event.target.value as Provider; setProvider(next); setBaseUrl(providers.find(item => item.id === next)?.baseUrl || ""); }}><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="gemini">Google Gemini</option><option value="mistral">Mistral</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option><option value="deepseek">DeepSeek</option><option value="custom">Other / custom compatible API</option></select><label htmlFor="ai-model-name">Default model (optional)</label><input id="ai-model-name" value={modelName} onChange={event => setModelName(event.target.value)} placeholder="Enter the model ID from your provider" maxLength={160} />{providers.find(item => item.id === provider)?.compatible ? <><label htmlFor="ai-base-url">API base URL</label><input id="ai-base-url" type="url" value={baseUrl} onChange={event => setBaseUrl(event.target.value)} placeholder="https://api.example.com/v1" required={provider === "custom"} maxLength={500} /></> : null}<label htmlFor="ai-api-key">API key</label><input id="ai-api-key" type="password" autoComplete="off" value={apiKey} onChange={event => setApiKey(event.target.value)} placeholder="Paste your provider API key" required maxLength={4096} /><p className="studio-muted">The key is sent to Workplace over your authenticated connection, encrypted before database storage, and never returned to the browser. Do not paste it into a chat or support message. For custom endpoints, use HTTPS only.</p><button className="button button-primary" type="submit" disabled={busy || !apiKey.trim()}>{busy ? "Saving…" : "Save encrypted key"}</button></form></section>{error ? <p className="form-error" role="alert">{error}</p> : null}{message ? <p className="form-success" role="status">{message}</p> : null}<section className="studio-panel"><p className="eyebrow">IMPORTANT BEFORE USING AI</p><p>Saving a key only stores the credential. Provider verification and AI chat are not enabled yet. Provider/model settings are saved for the next integration step. API usage can cost money; a ChatGPT, Claude or Google consumer subscription does not automatically include API credits. Workspace will not send your notes, files or board content to a provider without a separate, explicit choice.</p></section></div></main></div>;
}
