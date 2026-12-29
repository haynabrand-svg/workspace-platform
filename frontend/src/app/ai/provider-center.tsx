"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import LogoutButton from "../logout-button";

type Provider = "openai" | "anthropic" | "gemini" | "mistral" | "groq" | "openrouter" | "deepseek" | "custom";
type Credential = { provider: Provider; key_hint: string; base_url: string; default_model: string; created_at: string; updated_at: string; verified_at: string | null };
type Usage = { requests_this_month: number; requests_all_time: number; input_characters_this_month: number; output_characters_this_month: number; by_provider: {provider:string;requests:number;input_characters:number;output_characters:number}[]; note:string };
const providers: { id: Provider; name: string; description: string; url: string; baseUrl: string; compatible: boolean }[] = [
  { id: "openai", name: "OpenAI", description: "GPT models through the OpenAI API.", url: "https://platform.openai.com/api-keys", baseUrl: "https://api.openai.com/v1", compatible: true },
  { id: "anthropic", name: "Anthropic", description: "Claude models through Anthropic's native API.", url: "https://platform.claude.com/keys/api-keys", baseUrl: "", compatible: false },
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
  const [chatProvider, setChatProvider] = useState<Provider>("openai");
  const [prompt, setPrompt] = useState("");
  const [consent, setConsent] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [answer, setAnswer] = useState("");
  const [chatNotice, setChatNotice] = useState("");
  const [usage, setUsage] = useState<Usage | null>(null);

  async function refreshUsage() {
    try { const response = await fetch("/api/ai/usage", { cache: "no-store" }); if (response.ok) setUsage(await response.json()); } catch { /* usage metrics are supplementary */ }
  }

  async function load() {
    const response = await fetch("/api/ai/providers", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Could not load provider settings.");
    setCredentials(data as Credential[]); setChatProvider(current => data.some((item: Credential) => item.provider === current) ? current : (data[0]?.provider || "openai"));
  }
  useEffect(() => { let active = true; fetch("/api/ai/providers", { cache: "no-store" }).then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.detail || "Could not load provider settings."); if (active) { setCredentials(data as Credential[]); setChatProvider(current => data.some((item: Credential) => item.provider === current) ? current : (data[0]?.provider || "openai")); } }).catch(err => { if (active) setError(err instanceof Error ? err.message : "Could not load provider settings."); }); fetch("/api/ai/usage",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>{if(active&&data)setUsage(data);}).catch(()=>undefined); return () => { active = false; }; }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/ai/providers", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ provider, api_key: apiKey, base_url: baseUrl, default_model: modelName }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Credential could not be saved.");
      setApiKey(""); setMessage(data.detail || "Credential saved."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Credential could not be saved."); }
    finally { setBusy(false); }
  }

  async function verify(id: Provider) {
    if (!window.confirm("This sends a short test prompt to the selected provider. The provider may charge for API usage. Continue?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/ai/providers/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ provider: id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Connection could not be verified.");
      setMessage(data.detail || "Connection verified."); await load(); await refreshUsage();
    } catch (err) { setError(err instanceof Error ? err.message : "Connection could not be verified."); }
    finally { setBusy(false); }
  }

  async function askAi(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setChatBusy(true); setConsent(false); setError(""); setAnswer(""); setChatNotice("");
    try {
      const response = await fetch("/api/ai/assist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ provider: chatProvider, prompt, consent }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "La demande à l’IA n’a pas pu aboutir.");
      setAnswer(data.answer); setChatNotice(data.notice); setPrompt(""); await refreshUsage();
    } catch (err) { setError(err instanceof Error ? err.message : "La demande à l’IA n’a pas pu aboutir."); }
    finally { setChatBusy(false); }
  }

  async function disconnect(id: Provider) {
    if (!window.confirm(`Disconnect ${providers.find(item => item.id === id)?.name}?`)) return;
    setBusy(true); setError(""); setMessage("");
    try { const response = await fetch(`/api/ai/providers/${id}`, { method: "DELETE" }); if (!response.ok) { const data = await response.json(); throw new Error(data.detail || "Could not disconnect provider."); } setMessage("Identifiants du fournisseur supprimés."); await load(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not disconnect provider."); }
    finally { setBusy(false); }
  }

  return <div className="workspace-app"><aside className="sidebar" aria-label="Workspace sidebar"><Link className="brand" href="/">Campus Flow<span>.</span></Link><div className="sidebar-label">TON ESPACE</div><nav className="side-nav"><Link className="nav-link" href="/">⌂ Accueil</Link><Link className="nav-link" href="/studio">✎ Studio étudiant</Link><Link className="nav-link active" href="/ai">✧ Fournisseurs IA</Link></nav><div className="sidebar-bottom"><div className="sidebar-label">CENTRE IA</div><p className="sidebar-caption">Connecte tes propres comptes de fournisseurs d’IA.</p></div></aside><main className="main-content"><header className="topbar"><div><p className="topbar-kicker">PARAMÈTRES ET INTÉGRATIONS</p><p className="topbar-title">Centre des fournisseurs IA</p></div><LogoutButton /></header><div className="studio-content"><section className="studio-intro"><div><p className="eyebrow">TES CONNEXIONS IA</p><h1>Bring your AI tools into Campus Flow.</h1><p>Connecte tes propres identifiants API. Tes clés sont chiffrées sur le serveur et ne sont plus affichées après leur enregistrement.</p></div></section><section className="studio-panel ai-assistant-workspace" id="ai-chat"><div className="boxes-section-title"><div><p className="eyebrow">ASSISTANT IA SUR DEMANDE</p><h2>Ton assistant IA étudiant</h2><p className="studio-muted">Use AI as a study companion: ask for explanations, revision plans, project brainstorming, language practice or feedback on text you wrote. It will not access your student profile or files automatically.</p></div></div>{credentials.length === 0 ? <div><p className="studio-muted">The assistant becomes available after you connect and test an API provider below. A saved key alone is not proof that requests work.</p><div className="guide-grid"><article className="guide-card guide-card-compact"><h3>Understand a lesson</h3><p>Ask for a simple explanation, examples and a short knowledge check.</p></article><article className="guide-card guide-card-compact"><h3>Plan revision</h3><p>Turn your subjects and available time into a realistic study plan.</p></article><article className="guide-card guide-card-compact"><h3>Develop a project</h3><p>Explore ideas, compare approaches and identify what needs validation.</p></article><article className="guide-card guide-card-compact"><h3>Improve your writing</h3><p>Get grammar, clarity and structure feedback while keeping your own ideas.</p></article></div><p><a className="panel-link" href="#connect-provider">Connect a provider to start →</a></p></div> : <form className="stack-form" onSubmit={askAi}><label htmlFor="ai-chat-provider">Provider</label><select id="ai-chat-provider" value={chatProvider} onChange={event => setChatProvider(event.target.value as Provider)}>{credentials.map(item => <option key={item.provider} value={item.provider}>{providers.find(p => p.id === item.provider)?.name || item.provider} · {item.default_model || "provider default model"}</option>)}</select><label htmlFor="ai-prompt">What would you like help with?</label><div className="ai-prompt-starters"><button type="button" className="button button-secondary" onClick={() => setPrompt("Explain this topic in simple language, give me a concrete example, then ask me three questions to check my understanding: ")}>Explain a lesson</button><button type="button" className="button button-secondary" onClick={() => setPrompt("Help me create a realistic revision plan. My subjects, deadlines and available study time are: ")}>Plan revision</button><button type="button" className="button button-secondary" onClick={() => setPrompt("Help me brainstorm and evaluate practical project ideas. The problem I want to address is: ")}>Brainstorm a project</button><button type="button" className="button button-secondary" onClick={() => setPrompt("Review the text below for grammar, clarity and structure. Keep my ideas and voice; explain your changes: ")}>Review my writing</button></div><textarea id="ai-prompt" rows={6} maxLength={12000} value={prompt} onChange={event => setPrompt(event.target.value)} placeholder="Ask for an explanation, study plan, brainstorming help or feedback on text you choose to share." required /><small>{prompt.length.toLocaleString()} / 12,000 characters. Only this text is sent; files, profile, notes and projects are not attached.</small><label className="ai-consent-row"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} required /><span>I understand that the prompt above will be sent to the selected external AI provider, under that provider&apos;s own privacy and data-retention terms. I have removed sensitive information and choose to send it.</span></label><button className="button button-primary" type="submit" disabled={chatBusy || !prompt.trim() || !consent}>{chatBusy ? "Waiting for provider…" : "Send prompt to provider"}</button></form>}{answer ? <div className="ai-answer" aria-live="polite"><h3>AI response</h3><p>{answer}</p><small>{chatNotice}</small><p className="studio-muted">AI can make mistakes. Verify important information and do not submit generated application content without checking every detail.</p></div> : null}</section><section className="studio-panel"><div className="boxes-section-title"><div><p className="eyebrow">AVAILABLE PROVIDERS</p><h2>Provider accounts</h2></div></div><div className="dashboard-list">{providers.map(item => { const saved = credentials.find(credential => credential.provider === item.id); return <article className="dashboard-list-item" key={item.id}><span className="box-item-icon box-color-sage">✧</span><span className="dashboard-list-copy"><strong>{item.name}</strong><small>{item.description}</small>{saved ? <><small>Credential stored · ending in {saved.key_hint} · {saved.default_model || "No model selected"} · {saved.verified_at ? "Verified" : "Not yet verified"}</small><small>Test connection sends a short provider request and may incur a small API charge.</small></> : <small>Not connected</small>}</span><span className="dashboard-list-actions">{saved ? <><button type="button" className="button button-secondary" disabled={busy} onClick={() => void verify(item.id)}>Test connection</button><button type="button" className="button button-secondary" disabled={busy} onClick={() => void disconnect(item.id)}>Disconnect</button></> : <a className="text-link" href={item.url} target="_blank" rel="noreferrer">Get API key ↗</a>}</span></article>; })}</div></section><section className="studio-panel ai-usage-panel"><div className="boxes-section-title"><div><p className="eyebrow">YOUR API ACTIVITY</p><h2>Usage this month</h2></div></div>{usage?<div className="ai-usage-metrics"><div><strong>{usage.requests_this_month}</strong><span>requests</span></div><div><strong>{usage.input_characters_this_month.toLocaleString()}</strong><span>characters sent</span></div><div><strong>{usage.output_characters_this_month.toLocaleString()}</strong><span>characters received</span></div></div>:<p className="studio-muted">Usage metrics will appear after your first AI request.</p>}<small>{usage?.note||"Campus Flow stores usage counts only, never prompt or response text. Character totals are not a dollar-cost estimate."}</small></section><section className="studio-panel" id="connect-provider"><div className="boxes-section-title"><div><p className="eyebrow">CONNECT A PROVIDER</p><h2>Save an API key</h2></div></div><form className="stack-form" onSubmit={save}><label htmlFor="ai-provider">Provider</label><select id="ai-provider" value={provider} onChange={event => { const next = event.target.value as Provider; setProvider(next); setBaseUrl(providers.find(item => item.id === next)?.baseUrl || ""); setModelName(""); }}><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="gemini">Google Gemini</option><option value="mistral">Mistral</option><option value="groq">Groq</option><option value="openrouter">OpenRouter</option><option value="deepseek">DeepSeek</option><option value="custom">Other / custom compatible API</option></select><label htmlFor="ai-model-name">Model ID</label><input id="ai-model-name" value={modelName} onChange={event => setModelName(event.target.value)} placeholder="e.g. the exact model ID shown in your provider console" maxLength={160} required /><small>Use the exact model identifier supported by your API account. Model names differ between providers and may change.</small>{provider === "custom" ? <><label htmlFor="ai-base-url">API base URL</label><input id="ai-base-url" type="url" value={baseUrl} onChange={event => setBaseUrl(event.target.value)} placeholder="https://api.example.com/v1" required maxLength={500} /><small>Use a public HTTPS endpoint that supports the OpenAI chat-completions format.</small></> : providers.find(item => item.id === provider)?.compatible ? <small>API endpoint: {providers.find(item => item.id === provider)?.baseUrl}</small> : null}<label htmlFor="ai-api-key">API key</label><input id="ai-api-key" type="password" autoComplete="off" value={apiKey} onChange={event => setApiKey(event.target.value)} placeholder="Paste your provider API key" required maxLength={4096} /><p className="studio-muted">The key is sent to Campus Flow over your authenticated connection, encrypted before database storage, and never returned to the browser. Do not paste it into a chat or support message. For custom endpoints, use HTTPS only.</p><button className="button button-primary" type="submit" disabled={busy || !apiKey.trim()}>{busy ? "Saving…" : "Save encrypted key"}</button></form></section>{error ? <p className="form-error" role="alert">{error}</p> : null}{message ? <p className="form-success" role="status">{message}</p> : null}<section className="studio-panel"><p className="eyebrow">PRIVACY & COST</p><p>Each request is sent only after you press the send button and confirm consent. Campus Flow sends only the prompt you typed—not your student profile, Files, projects or application records. Provider API usage may cost money and is billed separately from consumer subscriptions. You can disconnect a provider at any time. Custom endpoints must use public HTTPS hosts; redirects and private-network targets are blocked.</p><p>For university applications, use AI to understand instructions, organize your thoughts or edit text you wrote. Verify every fact, keep your own voice and submit through the university&apos;s official portal.</p></section></div></main></div>;
}
