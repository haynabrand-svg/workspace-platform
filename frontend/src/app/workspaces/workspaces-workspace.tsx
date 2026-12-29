"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type Workspace = { id: number; name: string; description: string; members_can_manage_tasks: boolean; role: "owner" | "admin" | "member"; member_count: number; created_at: string };
type Member = { id: number; user_id: number; username: string; role: string; joined_at: string };
type Invitation = { id: number; token: string; join_path: string; expires_at: string; detail: string };
type SharedBox = { id: number; name: string; description: string; workspace: number | null; color: string };
type WorkspaceProject = { id: number; name: string; workspace: number | null };
type IdeaComment = { id: number; author_username: string; body: string; created_at: string };
type Idea = { id: number; title: string; description: string; status: string; author_username: string; decision_note: string; comments: IdeaComment[]; comment_count: number; linked_task: number | null };

export default function WorkspacesWorkspace() {
  const [items, setItems] = useState<Workspace[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [sharedBoxes, setSharedBoxes] = useState<SharedBox[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [workspaceProjects, setWorkspaceProjects] = useState<WorkspaceProject[]>([]);
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaDescription, setIdeaDescription] = useState("");
  const [ideaCommentDrafts, setIdeaCommentDrafts] = useState<Record<number, string>>({});
  const [convertProject, setConvertProject] = useState<Record<number, string>>({});
  const [boxName, setBoxName] = useState("");
  const [boxDescription, setBoxDescription] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/workspaces", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data: Workspace[] = await response.json();
      setItems(data);
      if (selected && !data.some(item => item.id === selected)) setSelected(null);
    } catch {
      setError("Impossible de charger tes espaces partagés. Réessaie.");
    } finally {
      setLoading(false);
    }
  }, [selected]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    Promise.all([
      fetch(`/api/workspaces/${selected}/members`, { cache: "no-store" }),
      fetch("/api/boxes", { cache: "no-store" }),
      fetch(`/api/workspaces/${selected}/ideas`, { cache: "no-store" }),
      fetch("/api/projects", { cache: "no-store" }),
    ])
      .then(async ([membersResponse, boxesResponse, ideasResponse, projectsResponse]) => {
        if (!membersResponse.ok || !boxesResponse.ok || !ideasResponse.ok || !projectsResponse.ok) throw new Error();
        const [memberData, boxData, ideaData, projectPayload] = await Promise.all([
          membersResponse.json(), boxesResponse.json(), ideasResponse.json(), projectsResponse.json(),
        ]);
        const projectData = Array.isArray(projectPayload) ? projectPayload : projectPayload.results ?? [];
        return {
          memberData: memberData as Member[],
          boxData: boxData as SharedBox[],
          ideaData: ideaData as Idea[],
          projectData: projectData as WorkspaceProject[],
        };
      })
      .then(({ memberData, boxData, ideaData, projectData }) => {
        if (active) {
          setMembers(memberData);
          setSharedBoxes(boxData.filter(box => box.workspace === selected));
          setIdeas(ideaData);
          setWorkspaceProjects(projectData.filter(project => project.workspace === selected));
        }
      })
      .catch(() => { if (active) setError("Impossible de charger la liste des membres, des Boxes partagées ou des idées."); });
    return () => { active = false; };
  }, [selected]);

  async function updateMemberRole(member: Member, role: "admin" | "member") {
    if (!selected) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/workspaces/${selected}/members/${member.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ role }) });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.detail || "Le rôle du membre n’a pas pu être actualisé.");
      setMembers(current => current.map(item => item.id === member.id ? { ...item, role } : item));
      setNotice(`Updated ${member.username}'s role to ${role}.`);
    } catch (err) { setError(err instanceof Error ? err.message : "Le rôle du membre n’a pas pu être actualisé."); }
    finally { setSaving(false); }
  }

  async function refreshIdeas() {
    if (!selected) return;
    const response = await fetch(`/api/workspaces/${selected}/ideas`, { cache: "no-store" });
    if (!response.ok) throw new Error("Impossible d’actualiser les idées.");
    setIdeas(await response.json());
  }

  async function createIdea(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/workspaces/${selected}/ideas`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: ideaTitle.trim(), description: ideaDescription.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "L’idée n’a pas pu être envoyée.");
      setIdeaTitle(""); setIdeaDescription(""); await refreshIdeas();
      setNotice("Idea submitted to the Workspace.");
    } catch (err) { setError(err instanceof Error ? err.message : "L’idée n’a pas pu être envoyée."); }
    finally { setSaving(false); }
  }

  async function addIdeaComment(ideaId: number) {
    const body = (ideaCommentDrafts[ideaId] || "").trim();
    if (!selected || !body) return;
    try {
      const response = await fetch(`/api/workspaces/${selected}/ideas/${ideaId}?action=comments`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body }),
      });
      if (!response.ok) throw new Error();
      setIdeaCommentDrafts(current => ({ ...current, [ideaId]: "" }));
      await refreshIdeas();
    } catch { setError("Ton commentaire n’a pas pu être ajouté."); }
  }

  async function decideIdea(ideaId: number, status: string) {
    if (!selected) return;
    try {
      const response = await fetch(`/api/workspaces/${selected}/ideas/${ideaId}?action=decide`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error();
      await refreshIdeas();
    } catch { setError("La décision n’a pas pu être enregistrée. Les propriétaires et administrateurs peuvent modifier le statut d’une idée."); }
  }

  async function convertIdea(ideaId: number) {
    if (!selected || !convertProject[ideaId]) return;
    try {
      const response = await fetch(`/api/workspaces/${selected}/ideas/${ideaId}?action=convert`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ project: Number(convertProject[ideaId]) }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.detail || "Seules les idées acceptées peuvent être converties.");
      }
      await refreshIdeas();
      setNotice("Accepted idea converted into a task.");
    } catch (err) { setError(err instanceof Error ? err.message : "L’idée n’a pas pu être convertie."); }
  }

  async function createWorkspace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "La création de l’espace a échoué.");
      setName(""); setDescription(""); setSelected(data.id);
      setNotice("Your shared Workspace is ready. You are its owner.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "L’espace n’a pas pu être créé.");
    } finally { setSaving(false); }
  }

  async function toggleMemberTaskPermissions(workspace: Workspace) {
    if (!selected || workspace.role === "member") return;
    const nextValue = !workspace.members_can_manage_tasks;
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/workspaces/${selected}`, {
        method: "PATCH", headers: { "content-type": "application/json" },
        body: JSON.stringify({ members_can_manage_tasks: nextValue }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.detail || "Le réglage des tâches n’a pas pu être modifié.");
      setItems(current => current.map(item => item.id === selected ? { ...item, members_can_manage_tasks: nextValue } : item));
      setNotice(nextValue
        ? "Les membres peuvent maintenant créer, modifier, attribuer et supprimer les tâches partagées."
        : "La gestion des tâches partagées est désormais réservée aux propriétaires et administrateurs.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Le réglage des tâches n’a pas pu être modifié.");
    } finally { setSaving(false); }
  }

  async function createSharedBox(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/boxes", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: boxName.trim(), description: boxDescription.trim(), workspace: selected, color: "sage" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "La Box partagée n’a pas pu être créée.");
      setBoxName(""); setBoxDescription("");
      setSharedBoxes(current => [data as SharedBox, ...current]);
      setNotice("Shared Box created. Membres of this Workspace can access it.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "La Box partagée n’a pas pu être créée.");
    } finally { setSaving(false); }
  }

  async function createInvite() {
    if (!selected) return;
    setSaving(true); setError(""); setNotice(""); setInviteUrl("");
    try {
      const response = await fetch(`/api/workspaces/${selected}/invitations`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ expires_in_days: 7 }),
      });
      const data: Invitation & { detail?: string } = await response.json();
      if (!response.ok) throw new Error(data.detail || "L’invitation n’a pas pu être créée.");
      setInviteUrl(window.location.origin + data.join_path);
      setNotice("Invitation created. Copier the link and share it with the intended member. It expires in 7 days and can be used once.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "L’invitation n’a pas pu être créée.");
    } finally { setSaving(false); }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setNotice("Invitation link copied.");
    } catch {
      setError("L’accès au presse-papiers a été bloqué. Sélectionne et copie manuellement le lien d’invitation.");
    }
  }

  return <main className="boxes-page">
    <header className="boxes-topbar"><Link className="brand" href="/">Campus Flow<span>.</span></Link><div className="topbar-actions"><Link className="back-link" href="/">← Accueil</Link><LogoutButton /></div></header>
    <div className="boxes-content">
      <p className="eyebrow">COLLABORE AVEC D’AUTRES PERSONNES</p>
      <div className="boxes-heading"><div><h1>Espaces partagés<span>.</span></h1><p className="boxes-intro">Crée un espace pour ton groupe d’étude, ton club ou ton projet communautaire.</p></div><span className="boxes-count">{items.length} SPACES</span></div>

      <section className="box-content-panel">
        <form className="note-editor" onSubmit={createWorkspace}>
          <div className="note-editor-heading"><h3>Créer un espace partagé</h3></div>
          <label><span>Nom de l’espace</span><input value={name} onChange={event => setName(event.target.value)} placeholder="ex. Club d’action climatique" maxLength={120} required /></label>
          <label><span>Description <small>Optional</small></span><textarea value={description} onChange={event => setDescription(event.target.value)} placeholder="Sur quoi ce groupe va-t-il travailler ?" maxLength={1000} rows={3} /></label>
          <button className="note-save-button" disabled={saving || !name.trim()}>{saving ? "Création…" : "Créer l’espace"} <span>→</span></button>
        </form>
      </section>

      {error && <p className="boxes-error" role="alert">{error}</p>}
      {notice && <p className="files-limit-note" role="status">{notice}</p>}
      {inviteUrl && <section className="box-content-panel"><div className="note-editor"><label><span>One-time invitation link</span><input readOnly value={inviteUrl} onFocus={event => event.currentTarget.select()} /></label><button className="note-save-button" type="button" onClick={() => void copyInvite()}>Copy invitation link</button><small>Anyone with this link can join while it is valid. Share it privately.</small></div></section>}

      <section className="notes-list-section">
        <div className="boxes-section-title"><div><p className="eyebrow">TES GROUPES</p><h2>Espaces auxquels tu appartiens</h2></div></div>
        {loading ? <p className="boxes-empty">Chargement des espaces…</p> : items.length === 0 ? <div className="boxes-empty"><h3>Ta communauté commence ici.</h3><p>Créer un espace partagé, then invite the people you want to work with.</p></div> :
          <div className="boxes-list">{items.map(item => <article className="box-item" key={item.id}>
            <span className="box-item-icon box-color-blue">◎</span>
            <div className="box-item-copy"><h3>{item.name}</h3><p>{item.description || "Un espace partagé pour ton groupe."}</p><small>{item.member_count} {item.member_count === 1 ? "member" : "membres"} · {item.role}</small></div>
            <div className="box-item-actions"><button className="box-open-button" type="button" onClick={() => { setSelected(item.id); setMembers([]); setSharedBoxes([]); setIdeas([]); setWorkspaceProjects([]); setInviteUrl(""); setError(""); setNotice(""); }}>Manage</button></div>
          </article>)}</div>}
      </section>

      {selected && (() => {
        const current = items.find(item => item.id === selected);
        if (!current) return null;
        return <section className="box-content-panel">
          <div className="boxes-section-title"><div><p className="eyebrow">MEMBRES ET ACCÈS</p><h2>{current.name}</h2></div><button className="box-cancel-button" type="button" onClick={() => setSelected(null)}>Close</button></div>
          <p className="files-limit-note">Your role: <strong>{current.role}</strong>. Only owners and admins can create invitations. Members can view the group member list.</p>
          {current.role !== "member" && <section className="box-content-panel">
            <div className="note-editor">
              <h3>Permissions des tâches partagées</h3>
              <p className="files-limit-note">Choisis si les membres ordinaires peuvent gérer les tâches de cet espace. Les propriétaires et administrateurs conservent toujours ces droits.</p>
              <p><strong>{current.members_can_manage_tasks ? "Autorisé pour les membres" : "Réservé aux propriétaires et administrateurs"}</strong></p>
              <button className="note-save-button" type="button" disabled={saving} onClick={() => void toggleMemberTaskPermissions(current)}>
                {saving ? "Enregistrement…" : current.members_can_manage_tasks ? "Désactiver les actions des membres" : "Autoriser les membres à gérer les tâches"}
              </button>
            </div>
          </section>}
          {current.role !== "member" && <button className="note-save-button" type="button" disabled={saving} onClick={() => void createInvite()}>＋ Create 7-day invitation link</button>}
          <div className="boxes-section-title"><div><p className="eyebrow">SHARED RESOURCES</p><h3>Boxes ({sharedBoxes.length})</h3></div></div>
          <form className="note-editor" onSubmit={createSharedBox}>
            <label><span>New shared Box</span><input value={boxName} onChange={event => setBoxName(event.target.value)} placeholder="e.g. Research and resources" maxLength={100} required /></label>
            <label><span>Description <small>Optional</small></span><input value={boxDescription} onChange={event => setBoxDescription(event.target.value)} placeholder="What belongs in this Box?" maxLength={500} /></label>
            <button className="note-save-button" disabled={saving || !boxName.trim()}>Create shared Box →</button>
          </form>
          {sharedBoxes.length > 0 && <div className="boxes-list">{sharedBoxes.map(box => <article className="box-item" key={box.id}>
            <span className="box-item-icon box-color-sage">▦</span><div className="box-item-copy"><h3>{box.name}</h3><p>{box.description || "Shared resources and notes."}</p></div>
            <div className="box-item-actions"><Link className="box-open-button" href={"/boxes/" + box.id}>Open</Link></div>
          </article>)}</div>}
          <div className="boxes-section-title"><div><p className="eyebrow">IDEAS & DECISIONS</p><h3>Ideas from the group ({ideas.length})</h3></div></div>
          <form className="note-editor" onSubmit={createIdea}>
            <label><span>Idea title</span><input value={ideaTitle} onChange={event => setIdeaTitle(event.target.value)} placeholder="What should this group try?" maxLength={160} required /></label>
            <label><span>Explain the idea <small>Optional</small></span><textarea value={ideaDescription} onChange={event => setIdeaDescription(event.target.value)} placeholder="Why is it useful? What would it involve?" maxLength={5000} rows={3} /></label>
            <button className="note-save-button" disabled={saving || !ideaTitle.trim()}>Submit idea →</button>
          </form>
          {ideas.length === 0 ? <p className="files-limit-note">No ideas yet. Share the first suggestion and invite the group to discuss it.</p> : <div className="notes-list">{ideas.map(idea => <article className="note-card" key={idea.id}>
            <div className="note-card-copy"><div className="library-note-meta"><span>{idea.status.replaceAll("_", " ")}</span><small>Proposed by {idea.author_username} · {idea.comment_count} comments</small></div><h3>{idea.title}</h3><p>{idea.description || "No additional details."}</p>
              {idea.decision_note && <p className="files-limit-note">Decision note: {idea.decision_note}</p>}
              {idea.linked_task && <p className="files-limit-note">Converted to task #{idea.linked_task}</p>}
              <div className="project-linked-files"><strong>Discussion</strong>{idea.comments.map(comment => <p className="files-limit-note" key={comment.id}><strong>{comment.author_username}:</strong> {comment.body}</p>)}
                <label><span className="sr-only">Comment on {idea.title}</span><input value={ideaCommentDrafts[idea.id] || ""} onChange={event => setIdeaCommentDrafts(current => ({ ...current, [idea.id]: event.target.value }))} placeholder="Add a constructive comment…" maxLength={2000} /></label>
                <button className="box-open-button" type="button" disabled={!(ideaCommentDrafts[idea.id] || "").trim()} onClick={() => void addIdeaComment(idea.id)}>Comment</button>
              </div>
            </div>
            {current.role !== "member" && idea.status !== "converted" && <div className="note-card-actions">
              <button className="box-open-button" type="button" onClick={() => void decideIdea(idea.id, "discussing")}>Discussing</button>
              <button className="box-open-button" type="button" onClick={() => void decideIdea(idea.id, "accepted")}>Accept</button>
              <button className="box-open-button" type="button" onClick={() => void decideIdea(idea.id, "changes_requested")}>Request changes</button>
              <button className="box-delete-button" type="button" onClick={() => void decideIdea(idea.id, "declined")}>Decline</button>
            </div>}
            {idea.status === "accepted" && <div className="note-card-actions"><label><span>Project for task</span><select value={convertProject[idea.id] || ""} onChange={event => setConvertProject(current => ({ ...current, [idea.id]: event.target.value }))}><option value="">Choose a shared Project</option>{workspaceProjects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><button className="note-save-button" type="button" disabled={!convertProject[idea.id]} onClick={() => void convertIdea(idea.id)}>Convert to task →</button></div>}
          </article>)}</div>}
          <div className="boxes-section-title"><div><p className="eyebrow">PEOPLE</p><h3>Members ({members.length})</h3></div></div>
          <div className="dashboard-list">{members.map(member => <div className="dashboard-list-item" key={member.id}><span className="box-item-icon box-color-sage">◎</span><span className="dashboard-list-copy"><strong>{member.username}</strong><small>{member.role} · Joined {new Date(member.joined_at).toLocaleDateString()}</small></span>{current.role === "owner" && member.role !== "owner" ? <label className="member-role-control"><span className="sr-only">Role for {member.username}</span><select value={member.role} disabled={saving} onChange={event => void updateMemberRole(member,event.target.value as "admin"|"member")}><option value="member">Member</option><option value="admin">Admin</option></select></label> : null}</div>)}</div>
        </section>;
      })()}
    </div>
  </main>;
}
