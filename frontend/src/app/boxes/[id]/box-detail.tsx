"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type BoxItem = {
  id: number;
  name: string;
  description: string;
  color: string;
  created_at: string;
  updated_at: string;
};

export default function BoxDetail({ id }: { id: string }) {
  const [box, setBox] = useState<BoxItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadBox() {
      try {
        const response = await fetch(`/api/boxes/${id}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Box not found");
        const data: BoxItem = await response.json();
        if (active) setBox(data);
      } catch {
        if (active) setError("We couldn't find this Box. It may have been deleted or is temporarily unavailable.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadBox();
    return () => { active = false; };
  }, [id]);

  return (
    <main className="boxes-page">
      <header className="boxes-topbar">
        <Link className="brand" href="/">workspace<span>.</span></Link>
        <Link className="back-link" href="/boxes">← All Boxes</Link>
      </header>
      <div className="boxes-content box-detail-content">
        {loading ? (
          <p className="boxes-empty">Loading your Box...</p>
        ) : error ? (
          <div className="boxes-empty">
            <h2>Box unavailable</h2>
            <p>{error}</p>
            <Link className="box-detail-back" href="/boxes">Return to your Boxes</Link>
          </div>
        ) : box ? (
          <>
            <p className="eyebrow">YOUR PERSONAL SPACE / BOX</p>
            <div className="box-detail-heading">
              <div>
                <h1>{box.name}<span>.</span></h1>
                <p className="boxes-intro">{box.description || "A space ready for your content."}</p>
              </div>
              <Link className="box-detail-back" href="/boxes">All Boxes</Link>
            </div>
            <section className="box-content-panel">
              <div className="boxes-section-title">
                <div>
                  <p className="eyebrow">INSIDE THIS BOX</p>
                  <h2>Your content</h2>
                </div>
                <span className={`create-box-icon box-color-${box.color || "sage"}`}>▦</span>
              </div>
              <div className="box-content-empty">
                <span className="empty-box-symbol">＋</span>
                <h3>This Box is ready for its first item.</h3>
                <p>Pages, notes, files and projects will be able to live here as the workspace grows.</p>
                <small>Content tools are not available yet.</small>
              </div>
            </section>
            <p className="box-detail-meta">Created {new Date(box.created_at).toLocaleDateString()} · Updated {new Date(box.updated_at).toLocaleDateString()}</p>
          </>
        ) : null}
      </div>
    </main>
  );
}
