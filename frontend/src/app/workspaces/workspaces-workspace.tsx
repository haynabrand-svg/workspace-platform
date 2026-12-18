"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type Workspace = { id: number; name: string; description: string; role: "owner" | "admin" | "member"; member_count: number; created_at: string };
type Member = { id: number; user_id: number; username: string; role: string; joined_at: string };
type Invitation = { id: number; token: string; join_path: string; expires_at: string; detail: string };
type SharedBox = { id: number; name: string; description: string; workspace: number | null; color: string };

export default function WorkspacesWorkspace() {
  const [items, setItems] = useState<Workspace[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [sharedBoxes, setSharedBoxes] = useState<SharedBox[]>([]);
  const [boxName, setBoxName] = useState("");
  const [boxDescription, setBoxDescription] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/workspaces", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data: Workspace[] = await response.json();
      setItems(data);
      if (selected && !data.some(item => item.id === selected)) setSelected(null);
    } catch {
      setError("We couldn't load your shared Workspaces. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [selected]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    Promise.all([
      fetch(`/api/workspaces/${selected}/members`, { cache: "no-store" }),
      fetch("/api/boxes", { cache: "no-store" }),
    ])
      .then(async ([membersResponse, boxesResponse]) => {
        if (!membersResponse.ok || !boxesResponse.ok) throw new Error();
        const [memberData, boxData] = await Promise.all([membersResponse.json(), boxesResponse.json()]);
        return { memberData: memberData as Member[], boxData: boxData as SharedBox[] };
      })
      .then(({ memberData, boxData }) => {
        if (active) { setMembers(memberData); setSharedBoxes(boxData.filter(box => box.workspace === selected)); }
      })
      .catch(() => { if (active) setError("The member or shared Box list couldn't be loaded."); });
    return () => { active = false; };
  }, [selected]);

  async function createWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Workspace creation failed.");
      setName(""); setDescription(""); setSelected(data.id);
      setNotice("Your shared Workspace is ready. You are its owner.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The Workspace couldn't be created.");
    } finally { setSaving(false); }
  }

  async function createSharedBox(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/boxes", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: boxName.trim(), description: boxDescription.trim(), workspace: selected, color: "sage" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "The shared Box couldn't be created.");
      setBoxName(""); setBoxDescription("");
      setSharedBoxes(current => [data as SharedBox, ...current]);
      setNotice("Shared Box created. Members of this Workspace can access it.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The shared Box couldn't be created.");
    } finally { setSaving(false); }
  }

  async function createInvite() {
    if (!selected) return;
    setSaving(true); setError(""); setNotice(""); setInviteUrl("");
    try {
      const response = await fetch(`/api/workspaces/${selected}/invitations`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ expires_in_days: 7 }),
      });
      const data: Invitation & { detail?: string } = await response.json();
      if (!response.ok) throw new Error(data.detail || "The invitation couldn't be created.");
      setInviteUrl(window.location.origin + data.join_path);
      setNotice("Invitation created. Copy the link and share it with the intended member. It expires in 7 days and can be used once.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The invitation couldn't be created.");
    } finally { setSaving(false); }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setNotice("Invitation link copied.");
    } catch {
      setError("Clipboard access was blocked. Select and copy the invitation link manually.");
    }
  }

  return <main className="boxes-page">
    <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
    <div className="boxes-content">
      <p className="eyebrow">WORK WITH OTHER PEOPLE</p>
      <div className="boxes-heading"><div><h1>Shared Workspaces<span>.</span></h1><p className="boxes-intro">Create a home for your study group, club or community project.</p></div><span className="boxes-count">{items.length} SPACES</span></div>

      <section className="box-content-panel">
        <form className="note-editor" onSubmit={createWorkspace}>
          <div className="note-editor-heading"><h3>Create a shared Workspace</h3></div>
          <label><span>Workspace name</span><input value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Climate Action Club" maxLength={120} required /></label>
          <label><span>Description <small>Optional</small></span><textarea value={description} onChange={event => setDescription(event.target.value)} placeholder="What will this group work on?" maxLength={1000} rows={3} /></label>
          <button className="note-save-button" disabled={saving || !name.trim()}>{saving ? "Creating..." : "Create Workspace"} <span>→</span></button>
        </form>
      </section>

      {error && <p className="boxes-error" role="alert">{error}</p>}
      {notice && <p className="files-limit-note" role="status">{notice}</p>}
      {inviteUrl && <section className="box-content-panel"><div className="note-editor"><label><span>One-time invitation link</span><input readOnly value={inviteUrl} onFocus={event => event.currentTarget.select()} /></label><button className="note-save-button" type="button" onClick={() => void copyInvite()}>Copy invitation link</button><small>Anyone with this link can join while it is valid. Share it privately.</small></div></section>}

      <section className="notes-list-section">
        <div className="boxes-section-title"><div><p className="eyebrow">YOUR GROUPS</p><h2>Workspaces you belong to</h2></div></div>
        {loading ? <p className="boxes-empty">Loading Workspaces...</p> : items.length === 0 ? <div className="boxes-empty"><h3>Your community starts here.</h3><p>Create a shared Workspace, then invite the people you want to work with.</p></div> :
          <div className="boxes-list">{items.map(item => <article className="box-item" key={item.id}>
            <span className="box-item-icon box-color-blue">◎</span>
            <div className="box-item-copy"><h3>{item.name}</h3><p>{item.description || "A shared space for your group."}</p><small>{item.member_count} {item.member_count === 1 ? "member" : "members"} · {item.role}</small></div>
            <div className="box-item-actions"><button className="box-open-button" type="button" onClick={() => { setSelected(item.id); setMembers([]); setSharedBoxes([]); setInviteUrl(""); setError(""); setNotice(""); }}>Manage</button></div>
          </article>)}</div>}
      </section>

      {selected && (() => {
        const current = items.find(item => item.id === selected);
        if (!current) return null;
        return <section className="box-content-panel">
          <div className="boxes-section-title"><div><p className="eyebrow">MEMBERSHIP & ACCESS</p><h2>{current.name}</h2></div><button className="box-cancel-button" type="button" onClick={() => setSelected(null)}>Close</button></div>
          <p className="files-limit-note">Your role: <strong>{current.role}</strong>. Only owners and admins can create invitations. Members can view the group member list.</p>
          {current.role !== "member" && <button className="note-save-button" type="button" disabled={saving} onClick={() => void createInvite()}>＋ Create 7-day invitation link</button>}
          <div className="boxes-section-title"><div><p className="eyebrow">SHARED RESOURCES</p><h3>Boxes ({sharedBoxes.length})</h3></div></div>
          <form className="note-editor" onSubmit={createSharedBox}>
            <label><span>New shared Box</span><input value={boxName} onChange={event => setBoxName(event.target.value)} placeholder="e.g. Research and resources" maxLength={100} required /></label>
            <label><span>Description <small>Optional</small></span><input value={boxDescription} onChange={event => setBoxDescription(event.target.value)} placeholder="What belongs in this Box?" maxLength={500} /></label>
            <button className="note-save-button" disabled={saving || !boxName.trim()}>Create shared Box →</button>
          </form>
          {sharedBoxes.length > 0 && <div className="boxes-list">{sharedBoxes.map(box => <article className="box-item" key={box.id}>
            <span className="box-item-icon box-color-sage">▦</span><div className="box-item-copy"><h3>{box.name}</h3><p>{box.description || "Shared resources and notes."}</p></div>
            <div className="box-item-actions"><Link className="box-open-button" href={"/boxes/" + box.id}>Open</Link></div>
          </article>)}</div>}
          <div className="boxes-section-title"><div><p className="eyebrow">PEOPLE</p><h3>Members ({members.length})</h3></div></div>
          <div className="dashboard-list">{members.map(member => <div className="dashboard-list-item" key={member.id}><span className="box-item-icon box-color-sage">◎</span><span className="dashboard-list-copy"><strong>{member.username}</strong><small>{member.role} · Joined {new Date(member.joined_at).toLocaleDateString()}</small></span></div>)}</div>
        </section>;
      })()}
    </div>
  </main>;
}
