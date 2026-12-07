import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LogoutButton from "../logout-button";

export default async function FilesPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  return (
    <main className="boxes-page">
      <header className="boxes-topbar"><Link className="brand" href="/">workspace<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Overview</Link><LogoutButton /></div></header>
      <div className="boxes-content">
        <p className="eyebrow">YOUR RESOURCE LIBRARY</p>
        <div className="boxes-heading"><div><h1>Files<span>.</span></h1><p className="boxes-intro">A dedicated home for documents, images and other project resources.</p></div><span className="boxes-count">IN DEVELOPMENT</span></div>
        <div className="box-content-panel"><div className="box-content-empty"><span className="empty-box-symbol">▤</span><h3>Your Files space is being built.</h3><p>The Files module will support uploads, folders, previews, downloads and links to Cartons and Projects.</p><small>File uploads are not available yet.</small></div></div>
      </div>
    </main>
  );
}
