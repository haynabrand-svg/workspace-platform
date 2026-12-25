import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LogoutButton from "../logout-button";
import { backendFetch } from "@/lib/backend";
import SessionRefresh from "../session-refresh";

type AdminData = {
  generated_at: string;
  users: {
    total: number; active_7_days: number; active_30_days: number;
    new_7_days: number; new_30_days: number;
    registration_trend_14_days: { date: string; count: number }[];
  };
  feedback: {
    total: number; new: number; in_review: number; resolved: number;
    by_category: { category: string; count: number }[];
  };
  activity: {
    events_7_days: number; events_30_days: number;
    by_module_30_days: { object_type: string; count: number }[];
  };
  forecast: { available: boolean; reason: string };
  staff_accounts: { id: number; username: string; email: string; is_superuser: boolean; last_login: string | null }[];
};

async function getAdminData(): Promise<{ data: AdminData | null; authExpired: boolean }> {
  try {
    const response = await backendFetch("/api/v1/admin/overview/", {}, { refreshOnUnauthorized: false });
    if (!response.ok) return { data: null, authExpired: response.status === 401 };
    return { data: await response.json() as AdminData, authExpired: false };
  } catch { return { data: null, authExpired: false }; }
}

export default async function CampusFlowAdminPage() {
  const cookieStore = await cookies();
  if (!cookieStore.get("workspace_access") && !cookieStore.get("workspace_refresh")) redirect("/login");
  const { data, authExpired } = await getAdminData();
  return <main className="boxes-page">
    <header className="boxes-topbar">
      <Link className="brand" href="/">CampusFlow<span>.</span></Link>
      <div className="topbar-actions"><Link className="back-link" href="/">← Dashboard</Link><LogoutButton /></div>
    </header>
    <div className="boxes-content admin-content">
      {authExpired ? <SessionRefresh /> : null}
      <p className="eyebrow">PRIVATE · STAFF ONLY</p>
      <div className="boxes-heading"><div><h1>CampusFlow control room<span>.</span></h1><p className="boxes-intro">A central overview of the platform, its users, feedback and recent activity.</p></div></div>
      {!data ? <section className="admin-panel"><h2>Access unavailable</h2><p>This area is restricted to authorised staff accounts. If you believe you should have access, ask the platform owner to verify your administrator role.</p></section> : <>
        <div className="admin-stat-grid">
          <article className="admin-stat"><span>Total accounts</span><strong>{data.users.total.toLocaleString()}</strong><small>+{data.users.new_30_days} in the last 30 days</small></article>
          <article className="admin-stat"><span>Active · 7 days</span><strong>{data.users.active_7_days.toLocaleString()}</strong><small>{data.users.active_30_days} active in 30 days</small></article>
          <article className="admin-stat"><span>New accounts · 7 days</span><strong>{data.users.new_7_days.toLocaleString()}</strong><small>{data.users.new_30_days} in 30 days</small></article>
          <article className="admin-stat"><span>Feedback to review</span><strong>{data.feedback.new.toLocaleString()}</strong><small>{data.feedback.total} messages received overall</small></article>
        </div>
        <div className="admin-grid">
          <section className="admin-panel">
            <div className="panel-heading"><div><p className="eyebrow">GROWTH</p><h2>New accounts · 14 days</h2></div></div>
            {data.users.registration_trend_14_days.length ? <div className="admin-bars">{data.users.registration_trend_14_days.map(day => {
              const max = Math.max(1, ...data.users.registration_trend_14_days.map(item => item.count));
              return <div className="admin-bar-column" key={day.date}><strong>{day.count}</strong><span style={{height: Math.max(4, day.count / max * 100) + "%"}} /><small>{new Date(day.date+"T12:00:00").toLocaleDateString("en",{day:"numeric",month:"short"})}</small></div>;
            })}</div> : <p className="admin-muted">No registration history yet.</p>}
          </section>
          <section className="admin-panel">
            <div className="panel-heading"><div><p className="eyebrow">USER VOICE</p><h2>Feedback inbox</h2></div><Link className="panel-link" href="/feedback-admin">Open inbox →</Link></div>
            <div className="admin-breakdown"><div><span>New</span><strong>{data.feedback.new}</strong></div><div><span>In review</span><strong>{data.feedback.in_review}</strong></div><div><span>Resolved</span><strong>{data.feedback.resolved}</strong></div></div>
            <p className="admin-muted">Messages are private and only visible to the sender and authorised staff.</p>
          </section>
          <section className="admin-panel">
            <div className="panel-heading"><div><p className="eyebrow">PLATFORM HEALTH</p><h2>Activity by module · 30 days</h2></div></div>
            <p className="admin-activity-total">{data.activity.events_7_days.toLocaleString()} <span>events in 7 days</span></p>
            {data.activity.by_module_30_days.length ? <div className="admin-module-list">{data.activity.by_module_30_days.map(item => <div key={item.object_type}><span>{item.object_type}</span><strong>{item.count}</strong></div>)}</div> : <p className="admin-muted">No activity events recorded yet.</p>}
          </section>
          <section className="admin-panel">
            <div className="panel-heading"><div><p className="eyebrow">OUTLOOK</p><h2>Trends and forecasts</h2></div></div>
            <p className="admin-muted">{data.forecast.reason}</p>
            <p className="admin-muted">Current dashboard values are measured counts. Predictive estimates will be enabled only when the platform has enough consistent historical data.</p>
          </section>
        </div>
        <section className="admin-panel admin-team-panel"><div className="panel-heading"><div><p className="eyebrow">ACCESS CONTROL</p><h2>Authorised CampusFlow team</h2></div><span className="activity-count">{data.staff_accounts.length} accounts</span></div><p className="admin-muted">Only staff accounts can access this control room and the feedback inbox. Account privileges are assigned outside the student-facing registration flow.</p><div className="admin-module-list">{data.staff_accounts.map(member => <div key={member.id}><span><strong>{member.username}</strong><small>{member.email || "No email on file"} · {member.is_superuser ? "Super administrator" : "Platform staff"} · {member.last_login ? "Last active " + new Date(member.last_login).toLocaleDateString() : "Not signed in yet"}</small></span><strong>{member.is_superuser ? "Owner" : "Staff"}</strong></div>)}</div></section>
        <section className="admin-actions-panel">
          <div><p className="eyebrow">OPERATIONS</p><h2>Manage CampusFlow</h2><p>Review user messages and maintain the opportunity catalogue.</p></div>
          <div className="admin-action-links"><Link href="/feedback-admin">Feedback inbox →</Link><Link href="/opportunity-admin">Opportunity curation →</Link></div>
        </section>
        <p className="admin-updated">Data refreshed at {new Date(data.generated_at).toLocaleString()} · Activity is based on events currently recorded by CampusFlow.</p>
      </>}
    </div>
  </main>;
}
