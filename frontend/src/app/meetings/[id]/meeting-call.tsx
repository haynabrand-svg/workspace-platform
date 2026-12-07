"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import "@livekit/components-styles";

type JoinDetails = { server_url: string; participant_token: string; room_title: string };

export default function MeetingCall({ id }: { id: string }) {
  const [details, setDetails] = useState<JoinDetails | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function connect() {
      try {
        const response = await fetch(`/api/meetings/${encodeURIComponent(id)}/token`, { method: "POST" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || "We couldn't connect to this meeting.");
        if (active) setDetails(data);
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "We couldn't connect to this meeting.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void connect();
    return () => { active = false; };
  }, [id]);

  return (
    <main className="meeting-call-page">
      <header className="meeting-call-header"><Link className="brand" href="/">workspace<span>.</span></Link><Link className="back-link" href="/meetings">← All meetings</Link></header>
      {loading ? <div className="meeting-call-state"><p className="eyebrow">CONNECTING</p><h1>Preparing your room...</h1><p>Securing your meeting connection.</p></div> : error ? <div className="meeting-call-state"><p className="eyebrow">MEETING UNAVAILABLE</p><h1>We can’t open this room yet.</h1><p>{error}</p><Link className="box-detail-back" href="/meetings">Back to Meeting Rooms</Link></div> : details ? <section className="meeting-live-shell"><div className="meeting-live-heading"><div><p className="eyebrow">LIVE MEETING</p><h1>{details.room_title}</h1></div><span className="meeting-live-indicator"><span /> SECURE ROOM</span></div><LiveKitRoom serverUrl={details.server_url} token={details.participant_token} connect={true} video={true} audio={true} onError={(reason) => setError(reason.message)}><VideoConference /></LiveKitRoom></section> : null}
    </main>
  );
}
