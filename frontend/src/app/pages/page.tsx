import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LogoutButton from "../logout-button";

export default async function PagesPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return (
    <main className="boxes-page">
      <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
      <div className="boxes-content">
        <p className="eyebrow">YOUR DOCUMENT LIBRARY</p>
        <div className="boxes-heading"><div><h1>Pages<span>.</span></h1><p className="boxes-intro">Long-form documents for writing, planning and developing ideas.</p></div><span className="boxes-count">DOCUMENTS</span></div>
        <div className="box-content-panel">
          <div className="box-content-empty"><span className="empty-box-symbol">▤</span><h3>Your Pages space is being built.</h3><p>Pages will be for substantial, structured documents such as project plans, reports, letters and writing drafts. It will use the same rich-text editor as Notes, while keeping documents separate from quick notes.</p><small>Pages are not yet saved or editable here. Your existing Notes remain available.</small><Link className="box-detail-back" href="/notes">Go to Notes →</Link></div>
        </div>
      </div>
    </main>
  );
}
