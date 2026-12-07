import Link from "next/link";
import LogoutButton from "../logout-button";

export default function MeetingRoomsPage() {
  return (
    <main className="boxes-page">
      <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
      <div className="boxes-content">
        <p className="eyebrow">COLLABORATION</p>
        <div className="boxes-heading"><div><h1>Meeting Rooms<span>.</span></h1><p className="boxes-intro">A dedicated place to meet, discuss and work together without leaving your workspace.</p></div><span className="boxes-count">COMING NEXT</span></div>
        <section className="meeting-intro-panel">
          <span className="meeting-room-symbol">◉</span>
          <p className="eyebrow">REAL-TIME MEETINGS</p>
          <h2>Meetings that belong to your work.</h2>
          <p>We’re preparing the first working version: create a room, invite people with a link, then join with your microphone and camera. Screen sharing and workspace-connected meeting history will come in later stages.</p>
          <div className="meeting-stages"><div><span>01</span><strong>Rooms &amp; invitations</strong><small>Create a room and share a private invite link.</small></div><div><span>02</span><strong>Audio &amp; video</strong><small>Join securely with your camera and microphone.</small></div><div><span>03</span><strong>Team collaboration</strong><small>Screen sharing, chat and links to Boxes or Projects.</small></div></div>
          <p className="meeting-note">No fake call interface: video will be enabled once the video service and secure room-token backend are configured.</p>
        </section>
      </div>
    </main>
  );
}
