"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import LogoutButton from "./logout-button";
import WorkspaceNotifications from "./workspace-notifications";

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

export default function WorkspaceShell({ activeSection, pageTitle, backHref, isStaff = false, children }: WorkspaceShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [language, setLanguage] = useState<"fr" | "en" | "es">("fr");

  useEffect(() => {
    const apply = (value?: string) => {
      const stored = value || window.localStorage.getItem("campusflow-language") || "fr";
      const next = stored === "auto" ? (navigator.language.startsWith("es") ? "es" : navigator.language.startsWith("en") ? "en" : "fr") : stored;
      if (next === "fr" || next === "en" || next === "es") setLanguage(next);
    };
    apply();
    let active = true;
    fetch("/api/preferences/language", { cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!active) return;
        const saved = data?.value?.language;
        if (saved === "fr" || saved === "en" || saved === "es" || saved === "auto") {
          window.localStorage.setItem("campusflow-language", saved);
          apply(saved);
          window.dispatchEvent(new CustomEvent("campusflow-language-change", { detail: saved }));
        }
      })
      .catch(() => undefined);
    const listener = (event: Event) => apply((event as CustomEvent<string>).detail);
    window.addEventListener("campusflow-language-change", listener);
    return () => { active = false; window.removeEventListener("campusflow-language-change", listener); };
  }, []);

  const t = (fr: string, en: string, es: string) => language === "en" ? en : language === "es" ? es : fr;
  const journeyTab = searchParams.get("tab") || "dashboard";
  const effectiveBackHref = backHref ?? (activeSection === "home" ? undefined : "/");
  const localizedPageTitle = pageTitle === "Tableau de bord" ? t("Tableau de bord", "Dashboard", "Panel") : pageTitle === "Paramètres" ? t("Paramètres", "Settings", "Ajustes") : pageTitle;

  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar" aria-label={t("Navigation principale", "Main navigation", "Navegación principal")}>
        <Link className="workspace-brand" href="/">Campus Flow<span>.</span></Link>
        <div className="workspace-sidebar-caption">{t("TON ESPACE PERSONNEL", "YOUR PERSONAL SPACE", "TU ESPACIO PERSONAL")}</div>
        <nav className="workspace-nav" aria-label={t("Navigation principale", "Main navigation", "Navegación principal")}>
          <div className="workspace-nav-group">
            <p className="workspace-nav-heading">{t("01 · ACCUEIL", "01 · HOME", "01 · INICIO")}</p>
            <Link className={activeSection === "home" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/"><span className="workspace-nav-icon">⌂</span><span>{t("Accueil", "Home", "Inicio")}</span></Link>
          </div>
          <div className="workspace-nav-group" aria-label={t("Parcours étudiant", "Student journey", "Trayectoria estudiantil")}>
            <p className="workspace-nav-heading">{t("02 · PARCOURS ÉTUDIANT", "02 · STUDENT JOURNEY", "02 · TRAYECTORIA ESTUDIANTIL")}</p>
            <Link className={pathname === "/journey" && journeyTab !== "matches" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/journey?tab=dashboard"><span className="workspace-nav-icon">▤</span><span>{t("Mon parcours", "My journey", "Mi trayectoria")}</span></Link>
            <Link className={pathname === "/journey" && journeyTab === "matches" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/journey?tab=matches"><span className="workspace-nav-icon">✧</span><span>{t("Opportunités", "Opportunities", "Oportunidades")}</span></Link>
            <Link className={pathname === "/journey" && journeyTab === "profile" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/journey?tab=profile"><span className="workspace-nav-icon">◉</span><span>{t("Mon profil étudiant", "My student profile", "Mi perfil estudiantil")}</span></Link>
          </div>
          <div className="workspace-nav-group">
            <p className="workspace-nav-heading">{t("03 · ORGANISATION", "03 · ORGANIZATION", "03 · ORGANIZACIÓN")}</p>
            {boxLinks.map(item => <Link key={item.key} className={activeSection === item.key ? "workspace-nav-link is-active" : "workspace-nav-link"} href={item.href}><span className="workspace-nav-icon">{item.icon}</span><span>{item.key === "files" ? t("Fichiers", "Files", "Archivos") : item.label}</span></Link>)}
            <Link className={pathname === "/pages" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/pages"><span className="workspace-nav-icon">▤</span><span>{t("Pages", "Pages", "Páginas")}</span></Link>
            <Link className={pathname.startsWith("/projects") ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/projects"><span className="workspace-nav-icon">◇</span><span>{t("Mes projets", "My projects", "Mis proyectos")}</span></Link>
          </div>
          <div className="workspace-nav-group">
            <p className="workspace-nav-heading">{t("04 · ÉTUDES ET CRÉATION", "04 · STUDY & CREATE", "04 · ESTUDIO Y CREACIÓN")}</p>
            <Link className={pathname === "/school-life" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/school-life"><span className="workspace-nav-icon">▣</span><span>{t("Vie scolaire", "School life", "Vida escolar")}</span></Link>
            <Link className={pathname === "/studio" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/studio"><span className="workspace-nav-icon">✎</span><span>{t("Studio étudiant", "Student studio", "Estudio estudiantil")}</span></Link>
            <Link className={pathname === "/design" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/design"><span className="workspace-nav-icon">▧</span><span>{t("Studio de création", "Creative studio", "Estudio creativo")}</span></Link>
            <Link className={pathname === "/ai" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/ai"><span className="workspace-nav-icon">✧</span><span>{t("Assistant IA", "AI assistant", "Asistente IA")}</span></Link>
          </div>
          <div className="workspace-nav-group">
            <p className="workspace-nav-heading">{t("05 · COMPTE", "05 · ACCOUNT", "05 · CUENTA")}</p>
            <Link className={pathname.startsWith("/guide") ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/guide"><span className="workspace-nav-icon">◉</span><span>{t("Guide & assistance", "Guide & support", "Guía y ayuda")}</span></Link>
            <Link className={pathname === "/privacy" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/privacy"><span className="workspace-nav-icon">◇</span><span>{t("Confidentialité", "Privacy", "Privacidad")}</span></Link>
            <Link className={pathname === "/terms" || pathname === "/legal" ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/terms"><span className="workspace-nav-icon">§</span><span>{t("Conditions & mentions", "Terms & legal", "Términos y avisos")}</span></Link>
            <Link className={pathname.startsWith("/feedback") ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/feedback"><span className="workspace-nav-icon">↗</span><span>{t("Donner un avis", "Send feedback", "Enviar comentarios")}</span></Link>
            <Link className={pathname.startsWith("/settings") ? "workspace-nav-link is-active" : "workspace-nav-link"} href="/settings"><span className="workspace-nav-icon">⚙</span><span>{t("Paramètres", "Settings", "Ajustes")}</span></Link>
          </div>
          {isStaff ? <div className="workspace-nav-group workspace-staff-nav"><p className="workspace-nav-heading">{t("ÉQUIPE", "TEAM", "EQUIPO")}</p><Link className="workspace-nav-link" href="/admin"><span className="workspace-nav-icon">⚙</span><span>{t("Administration", "Administration", "Administración")}</span></Link><Link className="workspace-nav-link" href="/feedback-admin"><span className="workspace-nav-icon">✉</span><span>{t("Retours", "Feedback", "Comentarios")}</span></Link></div> : null}
        </nav>
        <div className="workspace-sidebar-footer"><span className="workspace-status-mark" /><div><strong>{t("Ton espace, à ton rythme.", "Your space, at your pace.", "Tu espacio, a tu ritmo.")}</strong><small>{t("Retrouve l’essentiel au même endroit.", "Find what matters in one place.", "Encuentra lo esencial en un solo lugar.")}</small></div></div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-page-context"><span>{t("ESPACE PERSONNEL", "PERSONAL SPACE", "ESPACIO PERSONAL")}</span><strong>{localizedPageTitle}</strong></div>
          <form className="workspace-global-search" action="/search" method="get" role="search"><span aria-hidden="true">⌕</span><input type="search" name="q" placeholder={t("Rechercher dans mon espace…", "Search my space…", "Buscar en mi espacio…")} aria-label={t("Recherche globale", "Global search", "Búsqueda global")} /><kbd>↵</kbd></form>
          <div className="workspace-topbar-actions">{effectiveBackHref ? <Link className="workspace-back-link" href={effectiveBackHref} aria-label={t("Retour à la page principale", "Back to the main page", "Volver a la página principal")}><span aria-hidden="true">←</span><span>{t("Retour", "Back", "Volver")}</span></Link> : null}{activeSection !== "home" ? <Link className="workspace-home-link" href="/">{t("Accueil", "Home", "Inicio")}</Link> : null}<WorkspaceNotifications /><LogoutButton /></div>
        </header>
        <div className="workspace-page-content">{children}</div>
      </div>
    </div>
  );
}
