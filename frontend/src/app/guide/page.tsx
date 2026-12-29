"use client";

import Link from "next/link";
import WorkspaceShell from "../workspace-shell";
import { useCampusLanguage } from "../use-campus-language";
import { guideSections as sections } from "./guide-data";

export default function UserGuidePage() {
  const { t } = useCampusLanguage();
  const mvpSections = sections.filter((section) => ["Overview", "Boxes", "Notes", "Files"].includes(section.title));
  const sectionLabel = (title: string) => title === "Overview"
    ? t("Tableau de bord", "Dashboard", "Panel")
    : title === "Boxes" ? t("Boîtes", "Boxes", "Cajas")
    : title === "Notes" ? t("Notes", "Notes", "Notas")
    : t("Fichiers", "Files", "Archivos");

  return (
    <WorkspaceShell activeSection="profile" pageTitle={t("Guide utilisateur", "User guide", "Guía de usuario")}>
      <main className="guide-workspace-page">
        <div className="dashboard-content">
          <section className="welcome-section">
            <div>
              <p className="eyebrow">CAMPUS FLOW · {t("BIEN DÉMARRER", "GETTING STARTED", "PRIMEROS PASOS")}</p>
              <h1>{t("Sache où aller.", "Know where to go.", "Sabe adónde ir.")}<br /><span>{t("Et quoi faire.", "And what to do.", "Y qué hacer.")}</span></h1>
              <p className="welcome-copy">{t("Ce guide présente les espaces essentiels de Campus Flow et les premières actions à effectuer. Tu n’as pas besoin de tout utiliser en même temps.", "This guide introduces Campus Flow’s essential spaces and the first actions to take. You do not need to use everything at once.", "Esta guía presenta los espacios esenciales de Campus Flow y las primeras acciones. No necesitas usarlo todo a la vez.")}</p>
            </div>
            <div className="welcome-aside" aria-hidden="true"><span className="welcome-mark">?</span><span className="welcome-aside-caption">{t("COMMENCER PETIT", "START SMALL", "EMPIEZA POCO A POCO")}<br />{t("AVANCER À TON RYTHME", "MOVE AT YOUR OWN PACE", "AVANZA A TU RITMO")}</span></div>
          </section>
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">{t("COMMENCER ICI", "START HERE", "EMPIEZA AQUÍ")}</p><h2>{t("Suivre la visite guidée", "Take the guided tour", "Seguir la visita guiada")}</h2><p className="studio-muted">{t("Une courte présentation des espaces principaux de Campus Flow.", "A short introduction to Campus Flow’s main spaces.", "Una breve presentación de los espacios principales de Campus Flow.")}</p></div>
              <Link className="panel-link" href="/?tour=1">{t("Revoir la présentation", "Replay the tour", "Volver a ver la presentación")} →</Link>
            </div>
            <div className="panel-heading"><div><p className="eyebrow">{t("GUIDE PAR ESPACE", "GUIDE BY SPACE", "GUÍA POR ESPACIO")}</p><h2>{t("À quoi sert chaque espace", "What each space is for", "Para qué sirve cada espacio")}</h2></div></div>
            <div className="guide-grid">
              {mvpSections.map((section, index) => {
                const slug = section.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                return <Link className="guide-card guide-card-compact" href={"/guide/" + slug} key={section.title}>
                  <p className="eyebrow">{String(index + 1).padStart(2, "0")} · {t("GUIDE RAPIDE", "QUICK GUIDE", "GUÍA RÁPIDA")}</p>
                  <h3>{sectionLabel(section.title)}</h3>
                  <span className="guide-card-open">{t("Lire le guide", "Read the guide", "Leer la guía")} →</span>
                </Link>;
              })}
            </div>
          </section>
          <section className="dashboard-panel">
            <div className="panel-heading"><div><p className="eyebrow">{t("UNE QUESTION ?", "A QUESTION?", "¿ALGUNA PREGUNTA?")}</p><h2>{t("Dis-nous ce qui n’était pas clair", "Tell us what was unclear", "Cuéntanos qué no quedó claro")}</h2></div><Link className="panel-link" href="/feedback">{t("Donner un avis", "Give feedback", "Enviar comentarios")} →</Link></div>
            <p>{t("Tes retours nous aident à améliorer les intitulés, les descriptions et la prise en main.", "Your feedback helps us improve labels, descriptions, and the overall experience.", "Tus comentarios nos ayudan a mejorar los nombres, las descripciones y la experiencia.")}</p>
          </section>
        </div>
      </main>
    </WorkspaceShell>
  );
}
