"use client";

import Link from "next/link";
import LogoutButton from "../logout-button";
import { FormEvent, useEffect, useState } from "react";

type Meeting = { id: string; title: string; created_at: string };

export default function MeetingRooms() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    let active = true;
    void fetch("/api/meetings", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load meetings.");
        return response.json() as Promise<Meeting[]>;
      })
      .then((data) => { if (active) setMeetings(data); })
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
      setTitle("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create meeting.");
    } finally {
      setCreating(false);
    }
  }

  async function copyInvite(id: string) {
    const url = `${window.location.origin}/meetings/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(id);
    } catch {
      setError("Copy failed. Open the meeting and copy its address from your browser.");
    }
  }

  return (
    <main className="boxes-page">
      <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
      <div className="boxes-content">
        <p className="eyebrow">COLLABORATION</p>
        <div className="boxes-heading"><div><h1>Meeting Rooms<span>.</span></h1><p className="boxes-intro">Meet face to face, share ideas and keep the conversation close to your work.</p></div><span className="boxes-count">{meetings.length} ROOMS</span></div>
        <section className="meeting-create-panel">
          <div><p className="eyebrow">START A CONVERSATION</p><h2>Create a meeting room</h2><p>Give your room a name. You can invite another signed-in Workspace member with its private link.</p></div>
          <form onSubmit={createMeeting} className="meeting-create-form"><label htmlFor="meeting-title">Meeting name</label><div><input id="meeting-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Project check-in" maxLength={120} required /><button className="note-save-button" type="submit" disabled={creating || !title.trim()}>{creating ? "Creating..." : "Create room"} <span>→</span></button></div></form>
        </section>
        {error && <p className="boxes-error" role="alert">{error}</p>}
        <section className="meeting-list-section"><div className="boxes-section-title"><div><p className="eyebrow">YOUR ROOMS</p><h2>Recent meetings</h2></div></div>
          {loading ? <p className="boxes-empty">Loading your rooms...</p> : meetings.length === 0 ? <div className="box-content-empty"><span className="empty-box-symbol">◉</span><h3>Your meeting space starts here.</h3><p>Create a room to start a video conversation. Share its link with a Workspace member to invite them.</p></div> : <div className="meeting-room-list">{meetings.map((meeting) => <article className="meeting-room-card" key={meeting.id}><div className="meeting-room-card-icon">◉</div><div className="meeting-room-card-copy"><h3>{meeting.title}</h3><small>Created {new Date(meeting.created_at).toLocaleString()}</small></div><div className="meeting-room-card-actions"><button className="box-edit-button" type="button" onClick={() => void copyInvite(meeting.id)}>{copied === meeting.id ? "Copied!" : "Copy invite"}</button><Link className="box-open-button" href={`/meetings/${meeting.id}`}>Join room</Link></div></article>)}</div>}
        </section>
        <p className="meeting-note">Meeting links are private and require a Workspace account. Camera and microphone access will be requested when you join.</p>
      </div>
    </main>
  );
}
