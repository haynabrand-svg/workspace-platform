"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type ActivityEvent = {
  id: number;
  event_type: "created" | "updated" | "deleted";
  object_type: string;
  title: string;
  url: string;
  created_at: string;
};

type DeadlineAlert = {
  type: "task" | "project" | "academic";
  id: number;
  title: string;
  project_id: number | null;
  project_name: string;
  due_date: string;
  status: string;
  is_overdue: boolean;
};

type NotificationItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  date: string;
  category: "activity" | "deadlines";
  important: boolean;
};

type NotificationSettings = {
  activity: boolean;
  deadlines: boolean;
  readIds: string[];
};

const DEFAULT_SETTINGS: NotificationSettings = {
  activity: true,
  deadlines: true,
  readIds: [],
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(date);
}

function buildNotifications(activity: ActivityEvent[], deadlines: DeadlineAlert[]): NotificationItem[] {
  const activityItems: NotificationItem[] = activity.map((event) => {
    const action = event.event_type === "created" ? "Création" : event.event_type === "deleted" ? "Suppression" : "Modification";
    const kind = event.object_type === "task" ? "une tâche" : event.object_type === "project" ? "un projet" : event.object_type === "box" ? "une Box" : event.object_type === "file" ? "un fichier" : event.object_type === "note" ? "une note" : event.object_type === "page" ? "une page" : "un élément";
    return {
      id: `activity-${event.id}`,
      title: event.title || "Activité dans ton espace",
      description: `${action} · ${kind}`,
      href: event.url || "/",
      date: event.created_at,
      category: "activity",
      important: false,
    };
  });

  const deadlineItems: NotificationItem[] = deadlines.map((item) => ({
    id: `deadline-${item.type}-${item.id}-${item.due_date}`,
    title: item.title,
    description: item.is_overdue ? `En retard · échéance du ${formatDate(item.due_date)}` : `Échéance · ${formatDate(item.due_date)}`,
    href: item.type === "academic" ? "/school-life" : item.type === "task" ? `/projects?project=${item.project_id}&task=${item.id}` : `/projects?project=${item.project_id}`,
    date: `${item.due_date}T12:00:00`,
    category: "deadlines",
    important: item.is_overdue,
  }));

  return [
    ...deadlineItems.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    ...activityItems.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
  ].slice(0, 24);
}

export default function WorkspaceNotifications() {
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [overviewResponse, preferenceResponse] = await Promise.all([
          fetch("/api/notifications", { cache: "no-store" }),
          fetch("/api/preferences/notification-center", { cache: "no-store" }),
        ]);
        const overview = await overviewResponse.json().catch(() => ({}));
        const preference = await preferenceResponse.json().catch(() => ({}));
        if (!overviewResponse.ok) throw new Error(overview.detail || "Les notifications sont momentanément indisponibles.");
        if (!preferenceResponse.ok) throw new Error(preference.detail || "Les préférences de notification n'ont pas pu être chargées.");
        if (!active) return;
        const saved = preference.value || {};
        setSettings({
          activity: typeof saved.activity === "boolean" ? saved.activity : true,
          deadlines: typeof saved.deadlines === "boolean" ? saved.deadlines : true,
          readIds: Array.isArray(saved.readIds) ? saved.readIds.filter((id: unknown): id is string => typeof id === "string").slice(-200) : [],
        });
        setNotifications(buildNotifications(overview.activity || [], overview.deadline_alerts || []));
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Impossible de charger les notifications.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const visibleNotifications = useMemo(
    () => notifications.filter((item) => settings[item.category]),
    [notifications, settings],
  );
  const unreadCount = visibleNotifications.filter((item) => !settings.readIds.includes(item.id)).length;

  async function persist(next: NotificationSettings) {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/preferences/notification-center", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ value: { activity: next.activity, deadlines: next.deadlines, readIds: next.readIds.slice(-200) } }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || "Les préférences n'ont pas pu être enregistrées.");
      setSettings(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Les préférences n'ont pas pu être enregistrées.");
    } finally {
      setSaving(false);
    }
  }

  function toggleRead(id: string) {
    const readIds = settings.readIds.includes(id)
      ? settings.readIds.filter((savedId) => savedId !== id)
      : [...settings.readIds, id].slice(-200);
    void persist({ ...settings, readIds });
  }

  function markAllRead() {
    void persist({ ...settings, readIds: [...new Set([...settings.readIds, ...visibleNotifications.map((item) => item.id)])].slice(-200) });
  }

  function toggleCategory(category: "activity" | "deadlines") {
    void persist({ ...settings, [category]: !settings[category] });
  }

  return (
    <div className="workspace-notifications">
      <button
        className={open ? "workspace-notification-trigger is-open" : "workspace-notification-trigger"}
        type="button"
        aria-label={unreadCount ? `Notifications, ${unreadCount} non lues` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">♧</span>
        {unreadCount > 0 && <span className="workspace-notification-count">{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </button>

      {open && (
        <section className="workspace-notification-panel" aria-label="Centre de notifications">
          <header className="workspace-notification-heading">
            <div><span className="eyebrow">TON ESPACE</span><h2>Notifications</h2><p>{unreadCount ? `${unreadCount} non lue(s)` : "Tout est à jour"}</p></div>
            <button type="button" className="workspace-notification-close" aria-label="Fermer" onClick={() => setOpen(false)}>×</button>
          </header>

          <div className="workspace-notification-toolbar">
            <button type="button" onClick={markAllRead} disabled={saving || unreadCount === 0}>Tout marquer comme lu</button>
            <button type="button" onClick={() => setSettingsOpen((value) => !value)} aria-expanded={settingsOpen}>Préférences</button>
          </div>

          {settingsOpen && (
            <div className="workspace-notification-settings">
              <label><span>Activité de mon espace</span><input type="checkbox" checked={settings.activity} disabled={saving} onChange={() => toggleCategory("activity")} /></label>
              <label><span>Échéances et rappels</span><input type="checkbox" checked={settings.deadlines} disabled={saving} onChange={() => toggleCategory("deadlines")} /></label>
              <small>Ces réglages s'appliquent à ton centre de notifications. Aucun email ni notification push n'est envoyé.</small>
            </div>
          )}

          {error && <p className="workspace-notification-error" role="alert">{error}</p>}
          <div className="workspace-notification-list" aria-live="polite">
            {loading ? <p className="workspace-notification-empty">Chargement des notifications…</p> : visibleNotifications.length === 0 ? (
              <p className="workspace-notification-empty">Aucune notification pour le moment. Les nouvelles activités et échéances apparaîtront ici.</p>
            ) : visibleNotifications.map((item) => {
              const isRead = settings.readIds.includes(item.id);
              return (
                <article className={isRead ? "workspace-notification-item is-read" : "workspace-notification-item is-unread"} key={item.id}>
                  <span className={item.important ? "workspace-notification-dot is-important" : "workspace-notification-dot"} />
                  <div className="workspace-notification-item-copy">
                    <Link href={item.href} onClick={() => markRead(item.id)}>{item.title}</Link>
                    <p>{item.description}</p>
                    <time>{formatDate(item.date)}</time>
                  </div>
                  <button type="button" aria-label={isRead ? `Marquer ${item.title} comme non lue` : `Marquer ${item.title} comme lue`} title={isRead ? "Marquer comme non lue" : "Marquer comme lue"} onClick={() => toggleRead(item.id)} disabled={saving}>{isRead ? "○" : "✓"}</button>
                </article>
              );
            })}
          </div>
          <footer className="workspace-notification-footer"><Link href="/school-life" onClick={() => setOpen(false)}>Voir mes échéances scolaires</Link><Link href="/projects" onClick={() => setOpen(false)}>Voir mes projets</Link></footer>
        </section>
      )}
    </div>
  );
}
