"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import LogoutButton from "../logout-button";
import { useCampusLanguage } from "../use-campus-language";

type Course = { id:number; name:string; subject:string; instructor:string; term:string; color:string };
type StudyItem = { id:number; course:number|null; course_name:string; title:string; item_type:string; description:string; due_date:string|null; scheduled_at:string|null; estimated_minutes:number|null; status:string; priority:string };
type Summary = { course_count:number; open_items:number; completed_items:number; overdue_items:number; due_this_week:number; upcoming:StudyItem[] };

const emptyCourse = { name:"", subject:"", instructor:"", term:"" };
const emptyItem = { title:"", course:"", item_type:"assignment", description:"", due_date:"", scheduled_at:"", estimated_minutes:"", priority:"normal", recurrence:"none", repeat_until:"" };

function formatDate(value:string|null) {
  if(!value) return "Aucune date définie";
  return new Date(value+"T00:00:00").toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short",year:"numeric"});
}
function calendarKey(value:Date) { return [value.getFullYear(),String(value.getMonth()+1).padStart(2,"0"),String(value.getDate()).padStart(2,"0")].join("-"); }
function itemCalendarDate(item:StudyItem) { if(item.scheduled_at){const d=new Date(item.scheduled_at);return calendarKey(d);} return item.due_date; }
function typeLabel(value:string) {
  return ({assignment:"Devoir",exam:"Examen",study_session:"Session d’étude",class:"Cours",reading:"Lecture",deadline:"Date limite",other:"Autre"} as Record<string,string>)[value] || value;
}

export default function SchoolLifePage() {
  const { t } = useCampusLanguage();
  const [courses,setCourses] = useState<Course[]>([]);
  const [items,setItems] = useState<StudyItem[]>([]);
  const [summary,setSummary] = useState<Summary>({course_count:0,open_items:0,completed_items:0,overdue_items:0,due_this_week:0,upcoming:[]});
  const [courseForm,setCourseForm] = useState(emptyCourse);
  const [itemForm,setItemForm] = useState(emptyItem);
  const [statusFilter,setStatusFilter] = useState("all");
  const [calendarMonth,setCalendarMonth] = useState(()=>new Date());
  const [calendarMode,setCalendarMode] = useState<"month"|"week">("month");
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [courseResponse,itemResponse,summaryResponse] = await Promise.all([
        fetch("/api/study/courses",{cache:"no-store"}),
        fetch("/api/study/items",{cache:"no-store"}),
        fetch("/api/study/summary",{cache:"no-store"}),
      ]);
      if([courseResponse,itemResponse,summaryResponse].some(response=>response.status===401)) throw new Error("Connecte-toi pour ouvrir ton agenda scolaire privé.");
      if(!courseResponse.ok||!itemResponse.ok||!summaryResponse.ok) throw new Error("Impossible de charger ton espace Vie scolaire. Réessaie.");
      const [courseData,itemData,summaryData] = await Promise.all([courseResponse.json(),itemResponse.json(),summaryResponse.json()]);
      setCourses(courseData);setItems(itemData);setSummary(summaryData);setError("");
    } catch(e) { setError(e instanceof Error?e.message:"Impossible de charger ton espace Vie scolaire."); }
    finally { setLoading(false); }
  },[]);

  useEffect(()=>{const timer=window.setTimeout(()=>{void load();},0);return ()=>window.clearTimeout(timer);},[load]);

  async function createCourse(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setSaving(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/study/courses",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(courseForm)});
      const data=await response.json();
      if(!response.ok) throw new Error(data.detail||"Le cours n’a pas pu être enregistré.");
      setCourseForm(emptyCourse);setNotice("Cours ajouté à ton espace Vie scolaire.");await load();
    } catch(e){setError(e instanceof Error?e.message:"Le cours n’a pas pu être enregistré.");}
    finally{setSaving(false);}
  }

  async function createItem(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setSaving(true);setError("");setNotice("");
    try {
      const payload={...itemForm,course:itemForm.course?Number(itemForm.course):null,estimated_minutes:itemForm.estimated_minutes?Number(itemForm.estimated_minutes):null,scheduled_at:itemForm.scheduled_at?new Date(itemForm.scheduled_at).toISOString():null,due_date:itemForm.due_date||null,repeat_until:itemForm.recurrence==="none"?undefined:itemForm.repeat_until};
      const response=await fetch("/api/study/items",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
      const data=await response.json();
      if(!response.ok) throw new Error(data.detail||"L’élément scolaire n’a pas pu être enregistré.");
      setItemForm(emptyItem);setNotice("Ajouté à ton agenda scolaire.");await load();
    } catch(e){setError(e instanceof Error?e.message:"L’élément scolaire n’a pas pu être enregistré.");}
    finally{setSaving(false);}
  }

  async function deleteCourse(course:Course) {
    if(!window.confirm("Supprimer "+course.name+" ? Les éléments scolaires resteront dans ton agenda sans cours associé.")) return;
    const response=await fetch("/api/study/courses/"+course.id,{method:"DELETE"});
    if(!response.ok){setError("Le cours n’a pas pu être supprimé.");return;}
    setNotice("Cours supprimé.");await load();
  }

  async function deleteItem(item:StudyItem) {
    if(!window.confirm("Supprimer cet élément scolaire ?")) return;
    const response=await fetch("/api/study/items/"+item.id,{method:"DELETE"});
    if(!response.ok){setError("L’élément scolaire n’a pas pu être supprimé.");return;}
    setNotice("Élément scolaire supprimé.");await load();
  }

  async function updateStatus(item:StudyItem,status:string) {
    setError("");setNotice("");
    try {
      const response=await fetch("/api/study/items/"+item.id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({status})});
      if(!response.ok) throw new Error("L’élément scolaire n’a pas pu être actualisé.");
      setNotice(status==="done"?"Marqué comme terminé.":"Élément scolaire rouvert.");await load();
    } catch(e){setError(e instanceof Error?e.message:"L’élément scolaire n’a pas pu être actualisé.");}
  }

  const visibleItems=items.filter(item=>statusFilter==="all"||item.status===statusFilter);
  const firstOfMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1);
  const calendarStartOffset=(firstOfMonth.getDay()+6)%7;
  const calendarDays=Array.from({length:42},(_,index)=>new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),1-calendarStartOffset+index));
  const weekStart=new Date(calendarMonth);
  weekStart.setDate(weekStart.getDate()-((weekStart.getDay()+6)%7));
  const weekDays=Array.from({length:7},(_,index)=>new Date(weekStart.getFullYear(),weekStart.getMonth(),weekStart.getDate()+index));
  const visibleCalendarDays=calendarMode==="week"?weekDays:calendarDays;
  const todayKey=calendarKey(new Date());
  const monthLabel=calendarMonth.toLocaleDateString(undefined,{month:"long",year:"numeric"});
  const weekLabel=weekStart.toLocaleDateString(undefined,{day:"numeric",month:"short"})+" – "+new Date(weekStart.getFullYear(),weekStart.getMonth(),weekStart.getDate()+6).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
  const calendarLabel=calendarMode==="week"?weekLabel:monthLabel;
  return <main className="app-shell">
    <aside className="sidebar">
      <Link className="brand" href="/">Campus Flow<span>.</span></Link>
      <p className="sidebar-caption">TON ESPACE ÉTUDIANT</p>
      <nav className="sidebar-nav">
        <Link className="nav-link" href="/">⌂ Overview</Link>
        <Link className="nav-link" href="/journey">✦ Student Journey</Link>
        <Link className="nav-link active" href="/school-life">▤ Vie scolaire</Link>
        <Link className="nav-link" href="/ai">✧ Assistant IA</Link>
        <Link className="nav-link" href="/guide">? Guide utilisateur</Link>
      </nav>
      <div className="sidebar-bottom"><LogoutButton /></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div><p className="eyebrow">LEARN · PLAN · MAKE PROGRESS</p><h1>{t("Vie scolaire", "School life", "Vida escolar")}</h1><p className="page-subtitle">{t("Retrouve tes cours, devoirs, examens et sessions d’étude au même endroit.", "Keep your classes, assignments, exams, and study sessions in one place.", "Encuentra tus clases, tareas, exámenes y sesiones de estudio en un solo lugar.")}</p></div><div className="topbar-actions"><Link className="button-secondary" href="/ai">Ouvrir l’assistant IA</Link><Link className="button-secondary" href="/guide">Ouvrir le guide utilisateur</Link></div></header>
      <div className="page-content school-life-page">
        {error?<div className="form-error" role="alert">{error}</div>:null}
        {notice?<div className="form-success" role="status">{notice}</div>:null}
        <div className="school-life-stats">
          <div className="school-life-stat"><strong>{summary.course_count}</strong><span>{t("Cours", "Courses", "Cursos")}</span></div>
          <div className="school-life-stat"><strong>{summary.open_items}</strong><span>{t("Éléments à terminer", "To-do items", "Tareas pendientes")}</span></div>
          <div className="school-life-stat"><strong>{summary.due_this_week}</strong><span>{t("À rendre cette semaine", "Due this week", "Para entregar esta semana")}</span></div>
          <div className="school-life-stat"><strong>{summary.completed_items}</strong><span>{t("Terminés", "Completed", "Completados")}</span></div>
        </div>
        {summary.overdue_items>0?<div className="school-life-overdue"><strong>{summary.overdue_items} élément(s) en retard</strong><span>Vérifie tes échéances et actualise le statut lorsque tu as terminé une tâche.</span></div>:null}
        <div className="school-life-grid">
          <section className="studio-panel">
            <div className="panel-heading"><div><p className="eyebrow">TES MATIÈRES</p><h2>Mes cours</h2></div><span className="module-status">{courses.length} enregistrés</span></div>
            {courses.length?<div className="school-course-list">{courses.map(course=><article className="school-course-card" key={course.id}><span className="school-course-dot" style={{background:course.color}}/><div><strong>{course.name}</strong><small>{[course.subject,course.term,course.instructor].filter(Boolean).join(" · ")||"Détails du cours non renseignés"}</small></div><button type="button" className="school-delete-button" onClick={()=>void deleteCourse(course)} aria-label={"Supprimer "+course.name}>×</button></article>)}</div>:<p className="studio-muted">Ajoute ton premier cours pour organiser tes devoirs et examens par matière.</p>}
            <form className="school-form" onSubmit={createCourse}>
              <label>Nom du cours<input required maxLength={120} value={courseForm.name} onChange={e=>setCourseForm({...courseForm,name:e.target.value})} placeholder="ex. Mathématiques"/></label>
              <label>Matière<input value={courseForm.subject} onChange={e=>setCourseForm({...courseForm,subject:e.target.value})} placeholder="ex. Économie"/></label>
              <label>Trimestre / semestre<input value={courseForm.term} onChange={e=>setCourseForm({...courseForm,term:e.target.value})} placeholder="ex. Printemps 2027"/></label>
              <label>Enseignant(e) (facultatif)<input value={courseForm.instructor} onChange={e=>setCourseForm({...courseForm,instructor:e.target.value})} placeholder="Professeur ou enseignant"/></label>
              <button className="primary-button" type="submit" disabled={saving}>{saving?"Enregistrement…":"Ajouter le cours"}</button>
            </form>
          </section>
          <section className="studio-panel">
            <div className="panel-heading"><div><p className="eyebrow">PLANIFIE TA SEMAINE</p><h2>Ajouter à ton agenda</h2></div></div>
            <form className="school-form" onSubmit={createItem}>
              <label>Titre<input required maxLength={180} value={itemForm.title} onChange={e=>setItemForm({...itemForm,title:e.target.value})} placeholder="ex. Préparer un exposé d’économie"/></label>
              <label>Type<select value={itemForm.item_type} onChange={e=>setItemForm({...itemForm,item_type:e.target.value,...(e.target.value==="class"?{}:{recurrence:"none",repeat_until:""})})}><option value="assignment">Devoir</option><option value="exam">Examen</option><option value="study_session">Session d’étude</option><option value="class">Cours</option><option value="reading">Lecture</option><option value="deadline">Date limite</option><option value="other">Autre</option></select></label>
              <label>Cours<select value={itemForm.course} onChange={e=>setItemForm({...itemForm,course:e.target.value})}><option value="">Aucun cours sélectionné</option>{courses.map(course=><option value={course.id} key={course.id}>{course.name}</option>)}</select></label>
              <label>Date limite<input type="date" value={itemForm.due_date} onChange={e=>setItemForm({...itemForm,due_date:e.target.value})}/></label>
              <label>Horaire prévu (facultatif)<input type="datetime-local" value={itemForm.scheduled_at} onChange={e=>setItemForm({...itemForm,scheduled_at:e.target.value})}/></label>{itemForm.item_type==="class"?<><label>Répétition<select value={itemForm.recurrence} onChange={e=>setItemForm({...itemForm,recurrence:e.target.value})}><option value="none">Ne se répète pas</option><option value="weekly">Chaque semaine</option><option value="biweekly">Toutes les deux semaines</option></select></label>{itemForm.recurrence!=="none"?<label>Répéter jusqu’au<input type="date" min={itemForm.scheduled_at?itemForm.scheduled_at.slice(0,10):undefined} value={itemForm.repeat_until} onChange={e=>setItemForm({...itemForm,repeat_until:e.target.value})} required/></label>:null}</>:null}
              <label>Temps de travail estimé (minutes)<input type="number" min="5" max="600" step="5" value={itemForm.estimated_minutes} onChange={e=>setItemForm({...itemForm,estimated_minutes:e.target.value})} placeholder="ex. 45"/></label>
              <label>Priorité<select value={itemForm.priority} onChange={e=>setItemForm({...itemForm,priority:e.target.value})}><option value="low">Basse</option><option value="normal">Normale</option><option value="high">Haute</option></select></label>
              <label className="school-form-wide">Notes<textarea rows={2} value={itemForm.description} onChange={e=>setItemForm({...itemForm,description:e.target.value})} placeholder="Que dois-tu préparer ?"/></label>
              <button className="primary-button" type="submit" disabled={saving}>{saving?"Enregistrement…":"Ajouter à l’agenda"}</button>
            </form>
          </section>
        </div>
        <section className="studio-panel school-calendar-panel">
          <div className="panel-heading"><div><p className="eyebrow">{calendarMode==="week"?"APERÇU DE LA SEMAINE":"APERÇU DU MOIS"}</p><h2>Calendrier scolaire</h2><p>Visualise ensemble tes cours, sessions d’étude et échéances.</p></div><div className="school-calendar-controls"><div className="school-calendar-view-toggle"><button type="button" className={calendarMode==="month"?"active":""} onClick={()=>setCalendarMode("month")}>Mois</button><button type="button" className={calendarMode==="week"?"active":""} onClick={()=>setCalendarMode("week")}>Semaine</button></div><button type="button" onClick={()=>setCalendarMonth(current=>calendarMode==="week"?new Date(current.getFullYear(),current.getMonth(),current.getDate()-7):new Date(current.getFullYear(),current.getMonth()-1,1))} aria-label={calendarMode==="week"?"Previous week":"Previous month"}>←</button><strong>{calendarLabel}</strong><button type="button" onClick={()=>setCalendarMonth(current=>calendarMode==="week"?new Date(current.getFullYear(),current.getMonth(),current.getDate()+7):new Date(current.getFullYear(),current.getMonth()+1,1))} aria-label={calendarMode==="week"?"Next week":"Next month"}>→</button><button type="button" onClick={()=>setCalendarMonth(new Date())}>Aujourd’hui</button></div></div>
          <div className="school-calendar-grid" role="grid" aria-label={calendarLabel}>
            {["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"].map(day=><div className="school-calendar-weekday" role="columnheader" key={day}>{day}</div>)}
            {visibleCalendarDays.map(day=>{
              const key=calendarKey(day);
              const dayItems=items.filter(item=>itemCalendarDate(item)===key);
              return <div className={"school-calendar-day "+(calendarMode==="month"&&day.getMonth()!==calendarMonth.getMonth()?"is-outside":"")+(key===todayKey?" is-today":"")} role="gridcell" key={key}>
                <span className="school-calendar-date">{day.getDate()}</span>
                <div className="school-calendar-events">{dayItems.slice(0,3).map(item=><div className={"school-calendar-event priority-"+item.priority} key={item.id} title={item.title}>{item.title}</div>)}{dayItems.length>3?<small>+{dayItems.length-3} autres</small>:null}</div>
              </div>;
            })}
          </div>
          <p className="school-calendar-note">Les événements utilisent la date prévue lorsqu’elle est renseignée, sinon la date limite. Sélectionne un élément ci-dessous pour actualiser son statut.</p>
        </section>
        <section className="studio-panel school-planner-panel">
          <div className="panel-heading"><div><p className="eyebrow">TON PROGRAMME SCOLAIRE</p><h2>Éléments scolaires</h2></div><select aria-label="Filtrer les éléments scolaires" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">Tous les éléments</option><option value="todo">À faire</option><option value="in_progress">En cours</option><option value="done">Terminés</option></select></div>
          {loading?<p className="studio-muted">Chargement de ton agenda…</p>:visibleItems.length?<div className="school-item-list">{visibleItems.map(item=><article className={"school-item-card "+(item.status==="done"?"is-done":"")} key={item.id}><div className="school-item-main"><div className="school-item-tags"><span>{typeLabel(item.item_type)}</span><span className={"school-priority priority-"+item.priority}>{item.priority}</span></div><strong>{item.title}</strong><small>{item.course_name||"Travail personnel"} · {item.due_date?formatDate(item.due_date):item.scheduled_at?new Date(item.scheduled_at).toLocaleString():"Aucune date définie"}{item.estimated_minutes?" · "+item.estimated_minutes+" min":""}</small>{item.description?<p>{item.description}</p>:null}</div><div className="school-item-actions">{item.status!=="done"?<><button type="button" onClick={()=>void updateStatus(item,"in_progress")} disabled={item.status==="in_progress"}>Commencer</button><button type="button" className="primary-button" onClick={()=>void updateStatus(item,"done")}>Terminer</button></>:<button type="button" onClick={()=>void updateStatus(item,"todo")}>Rouvrir</button>}<button type="button" className="school-delete-button" onClick={()=>void deleteItem(item)}>Supprimer</button></div></article>)}</div>:<p className="studio-muted">Aucun élément ne correspond encore à ce filtre. Ajoute un devoir, un examen ou une session d’étude ci-dessus.</p>}
        </section>
        <section className="school-life-upcoming"><div><p className="eyebrow">LES SEPT PROCHAINS JOURS</p><h2>À venir</h2></div>{summary.upcoming.length?<ul>{summary.upcoming.map(item=><li key={item.id}><span>{typeLabel(item.item_type)}</span><strong>{item.title}</strong><small>{item.course_name||"Travail personnel"} · {item.due_date?formatDate(item.due_date):item.scheduled_at?new Date(item.scheduled_at).toLocaleString():"Bientôt prévu"}</small></li>)}</ul>:<p className="studio-muted">Rien à rendre dans les sept prochains jours. Ajoute un élément lorsque tu souhaites planifier à l’avance.</p>}</section>
      </div>
    </section>
  </main>;
}
