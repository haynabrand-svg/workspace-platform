"use client";

import Link from "next/link";
import LogoutButton from "../logout-button";
import { FormEvent, useEffect, useState } from "react";

type Meeting = { id: string; title: string; created_at: string };
type Invitation = { id: string; created_at: string; expires_at: string };

export default function MeetingRooms() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [invitations, setInvitations] = useState<Record<string, Invitation[]>>({});
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyRoom, setBusyRoom] = useState("");
  const [busyInvitation, setBusyInvitation] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    let active = true;
    void fetch("/api/meetings", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load meetings.");
        return response.json() as Promise<Meeting[]>;
      })
      .then(async (data) => {
        if (!active) return;
        setMeetings(data);
        const invitationResults = await Promise.all(data.map(async (meeting) => {
          try {
            const response = await fetch(`/api/meetings/${encodeURIComponent(meeting.id)}/invitations`, { cache: "no-store" });
            if (!response.ok) return [meeting.id, []] as const;
            return [meeting.id, await response.json() as Invitation[]] as const;
          } catch {
            return [meeting.id, []] as const;
          }
        }));
        if (active) setInvitations(Object.fromEntries(invitationResults));
      })
      .catch(() => { if (active) setError("We couldn't load your meeting rooms. Please refresh and try again."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function createMeeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    setError("");
    try {
      const response = await fetch("/api/meetings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not create meeting.");
      setMeetings((current) => [data, ...current]);
      setInvitations((current) => ({ ...current, [data.id]: [] }));
      setTitle("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create meeting.");
    } finally {
      setCreating(false);
    }
  }

  async function createInvite(meeting: Meeting) {
    setBusyRoom(meeting.id);
    setError("");
    try {
      const response = await fetch(`/api/meetings/${encodeURIComponent(meeting.id)}/invitations`, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not create invitation.");
      const url = `${window.location.origin}/meetings/${meeting.id}#invite=${encodeURIComponent(data.token)}`;
      await navigator.clipboard.writeText(url);
      setInvitations((current) => ({
        ...current,
        [meeting.id]: [{ id: data.id, created_at: new Date().toISOString(), expires_at: data.expires_at }, ...(current[meeting.id] || [])],
      }));
      setCopied(meeting.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create or copy invitation.");
    } finally {
      setBusyRoom("");
    }
  }

  async function revokeInvite(roomId: string, invitationId: string) {
    setBusyInvitation(invitationId);
    setError("");
    try {
      const response = await fetch(`/api/meetings/${encodeURIComponent(roomId)}/invitations/${encodeURIComponent(invitationId)}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || "Could not revoke invitation.");
      }
      setInvitations((current) => ({
        ...current,
        [roomId]: (current[roomId] || []).filter((invitation) => invitation.id !== invitationId),
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not revoke invitation.");
    } finally {
      setBusyInvitation("");
    }
  }

  return (
    <main className="boxes-page">
      <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
      <div className="boxes-content">
        <p className="eyebrow">COLLABORATION</p>
        <div className="boxes-heading"><div><h1>Meeting Rooms<span>.</span></h1><p className="boxes-intro">Meet face to face, share ideas and keep the conversation close to your work.</p></div><span className="boxes-count">{meetings.length} ROOMS</span></div>
        <section className="meeting-create-panel">
          <div><p className="eyebrow">START A CONVERSATION</p><h2>Create a meeting room</h2><p>Create a room, then generate an invitation link for the people you want to join. Links expire after seven days and can be revoked.</p></div>
          <form onSubmit={createMeeting} className="meeting-create-form"><label htmlFor="meeting-title">Meeting name</label><div><input id="meeting-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Project check-in" maxLength={120} required /><button className="note-save-button" type="submit" disabled={creating || !title.trim()}>{creating ? "Creating..." : "Create room"} <span>→</span></button></div></form>
        </section>
        {error && <p className="boxes-error" role="alert">{error}</p>}
        <section className="meeting-list-section"><div className="boxes-section-title"><div><p className="eyebrow">YOUR ROOMS</p><h2>Recent meetings</h2></div></div>
          {loading ? <p className="boxes-empty">Loading your rooms...</p> : meetings.length === 0 ? <div className="box-content-empty"><span className="empty-box-symbol">◉</span><h3>Your meeting space starts here.</h3><p>Create a room to start a video conversation. Share a generated invitation link with a signed-in Workspace member.</p></div> : <div className="meeting-room-list">{meetings.map((meeting) => <article className="meeting-room-card" key={meeting.id}><div className="meeting-room-card-icon">◉</div><div className="meeting-room-card-copy"><h3>{meeting.title}</h3><small>Created {new Date(meeting.created_at).toLocaleString()}</small><div className="meeting-invitation-list">{(invitations[meeting.id] || []).map((invitation) => <div className="meeting-invitation-row" key={invitation.id}><small>Invitation expires {new Date(invitation.expires_at).toLocaleDateString()}</small><button className="box-edit-button" type="button" disabled={busyInvitation === invitation.id} onClick={() => void revokeInvite(meeting.id, invitation.id)}>{busyInvitation === invitation.id ? "Revoking..." : "Revoke"}</button></div>)}</div></div><div className="meeting-room-card-actions"><button className="box-edit-button" type="button" disabled={busyRoom === meeting.id} onClick={() => void createInvite(meeting)}>{busyRoom === meeting.id ? "Creating..." : copied === meeting.id ? "New link copied" : "Create invite"}</button><Link className="box-open-button" href={`/meetings/${meeting.id}`}>Join room</Link></div></article>)}</div>}
        </section>
        <p className="meeting-note">Only the room owner or a signed-in member with a valid invitation can join. Invitation links expire after seven days and can be revoked by the owner.</p>
      </div>
    </main>
  );
}
