"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "./logout-button";

type WorkspaceShellProps = {
  activeSection: "home" | "boxes" | "notes" | "files" | "profile";
  pageTitle: string;
  backHref?: string;
  isStaff?: boolean;
  children: React.ReactNode;
};

const boxLinks = [
  { href: "/boxes", label: "Boxes", icon: "▦", key: "boxes" },
  { href: "/notes", label: "Notes", icon: "✎", key: "notes" },
  { href: "/files", label: "Fichiers", icon: "↥", key: "files" },
];

export default function WorkspaceShell({
  activeSection,
  pageTitle,
  backHref,
  isStaff = false,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const effectiveBackHref = backHref ?? (activeSection === "home" ? undefined : "/");
  const profileActive = activeSection === "profile" || pathname.startsWith("/guide") || pathname === "/privacy" || pathname === "/terms" || pathname === "/legal" || pathname.startsWith("/feedback");

  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar" aria-label="Navigation principale">
        <Link className="workspace-brand" href="/">CampusFlow<span>.</span></Link>
        <div className="workspace-sidebar-caption">TON ESPACE PERSONNEL</div>
        <nav className="workspace-nav" aria-label="Navigation principale">
          <div className="workspace-nav-group">
            <p className="workspace-nav-heading">01 · ACCUEIL</p>
            <Link className={activeSection === "home" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/">
              <span className="workspace-nav-icon">⌂</span><span>Accueil</span>
            </Link>
          </div>
          <div className="workspace-nav-group workspace-nav-deferred" aria-label="Études — bientôt disponible">
            <p className="workspace-nav-heading">02 · ÉTUDES</p>
            <span className="workspace-nav-link is-disabled" aria-disabled="true" title="Cette section sera activée dans une prochaine version">
              <span className="workspace-nav-icon">▤</span><span>Études</span><small>Bientôt</small>
            </span>
          </div>
          <div className="workspace-nav-group workspace-nav-deferred" aria-label="Opportunités — bientôt disponible">
            <p className="workspace-nav-heading">03 · OPPORTUNITÉS</p>
            <span className="workspace-nav-link is-disabled" aria-disabled="true" title="Cette section sera activée dans une prochaine version">
              <span className="workspace-nav-icon">✧</span><span>Opportunités</span><small>Bientôt</small>
            </span>
          </div>
          <div className="workspace-nav-group">
            <p className="workspace-nav-heading">04 · BOXES</p>
            {boxLinks.map((item) => (
              <Link key={item.key} className={activeSection === item.key ? "workspace-nav-link is-active" : "workspace-nav-link"} href={item.href}>
                <span className="workspace-nav-icon">{item.icon}</span><span>{item.label}</span>
              </Link>
            ))}
          </div>
          <div className="workspace-nav-group">
            <p className="workspace-nav-heading">05 · PROFIL</p>
            <Link className={profileActive ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/guide"><span className="workspace-nav-icon">◉</span><span>Mon profil &amp; aide</span></Link>
            <Link className={pathname === "/privacy" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/privacy"><span className="workspace-nav-icon">◇</span><span>Confidentialité</span></Link>
            <Link className={pathname === "/terms" || pathname === "/legal" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/terms"><span className="workspace-nav-icon">§</span><span>Conditions &amp; mentions</span></Link>
            <Link className={pathname.startsWith("/feedback") ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/feedback"><span className="workspace-nav-icon">↗</span><span>Donner un avis</span></Link>
          </div>
          {isStaff ? <div className="workspace-nav-group workspace-staff-nav">
            <p className="workspace-nav-heading">ÉQUIPE</p>
            <Link className="workspace-nav-link" href="/admin"><span className="workspace-nav-icon">⚙</span><span>Administration</span></Link>
            <Link className="workspace-nav-link" href="/feedback-admin"><span className="workspace-nav-icon">✉</span><span>Retours</span></Link>
          </div> : null}
        </nav>
        <div className="workspace-sidebar-footer">
          <span className="workspace-status-mark" />
          <div><strong>Ton espace, à ton rythme.</strong><small>Retrouve l’essentiel au même endroit.</small></div>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-page-context">
            <span>ESPACE PERSONNEL</span>
            <strong>{pageTitle}</strong>
          </div>
          <form className="workspace-global-search" action="/search" method="get" role="search">
            <span aria-hidden="true">⌕</span>
            <input type="search" name="q" placeholder="Rechercher dans mon espace…" aria-label="Recherche globale" />
            <kbd>↵</kbd>
          </form>
          <div className="workspace-topbar-actions">
            {effectiveBackHref ? <Link className="workspace-back-link" href={effectiveBackHref}>← Retour</Link> : null}
            <LogoutButton />
          </div>
        </header>
        <div className="workspace-page-content">{children}</div>
      </div>
    </div>
  );
}
