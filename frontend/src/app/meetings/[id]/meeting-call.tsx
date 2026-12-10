"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import "@livekit/components-styles";

const LiveKitRoom = dynamic(
  () => import("@livekit/components-react").then((module) => module.LiveKitRoom),
  {
    ssr: false,
    loading: () => <div className="meeting-call-state"><p className="eyebrow">LOADING MEETING</p><h1>Preparing your room...</h1></div>,
  },
);

const VideoConference = dynamic(
  () => import("@livekit/components-react").then((module) => module.VideoConference),
  { ssr: false },
);

type JoinDetails = { server_url: string; participant_token: string; room_title: string };

export default function MeetingCall({ id }: { id: string }) {
  const [details, setDetails] = useState<JoinDetails | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function connect() {
      try {
        const invitationToken = new URLSearchParams(window.location.hash.slice(1)).get("invite") || "";
        const response = await fetch(`/api/meetings/${encodeURIComponent(id)}/token`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(invitationToken ? { invitation_token: invitationToken } : {}),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.detail || "We couldn't connect to this meeting.");
        }
        if (!data.server_url || !data.participant_token || !data.room_title) {
          throw new Error("The meeting service returned incomplete connection details. Please try again.");
        }
        if (active) {
          setDetails(data);
          if (invitationToken) window.history.replaceState(null, "", window.location.pathname);
        }
      } catch (reason) {
        if (active) {
          setError(reason instanceof Error ? reason.message : "We couldn't connect to this meeting.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void connect();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <main className="meeting-call-page">
      <header className="meeting-call-header">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <Link className="back-link" href="/meetings">← All meetings</Link>
      </header>

      {loading ? (
        <div className="meeting-call-state">
          <p className="eyebrow">CONNECTING</p>
          <h1>Preparing your room...</h1>
          <p>Securing your meeting connection.</p>
        </div>
      ) : error ? (
        <div className="meeting-call-state">
          <p className="eyebrow">MEETING UNAVAILABLE</p>
          <h1>We can’t open this room yet.</h1>
          <p>{error}</p>
          <button className="box-detail-back" type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
          <Link className="box-detail-back" href="/meetings">Back to Meeting Rooms</Link>
        </div>
      ) : details ? (
        <section className="meeting-live-shell">
          <div className="meeting-live-heading">
            <div>
              <p className="eyebrow">LIVE MEETING</p>
              <h1>{details.room_title}</h1>
            </div>
            <span className="meeting-live-indicator"><span /> SECURE ROOM</span>
          </div>
          <div data-lk-theme="default">
            <LiveKitRoom
              serverUrl={details.server_url}
              token={details.participant_token}
              connect={true}
              options={{
                adaptiveStream: true,
                dynacast: true,
              }}
              video={true}
              audio={{
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              }}
              onError={(reason) => setError(reason.message || "The connection to the meeting was interrupted.")}
            >
              <VideoConference />
            </LiveKitRoom>
          </div>
        </section>
      ) : null}
    </main>
  );
}
