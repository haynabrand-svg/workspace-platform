"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import LogoutButton from "../logout-button";

type Opportunity = {
  id:number; title:string; organization:string; category:string; country:string; city:string;
  status:string; verification_status:string; verified_at:string|null; summary:string; official_url:string; source_name:string;
  source_url:string; deadline:string|null; delivery_mode:string; program_year:number|null;
  duration_months:number|null; duration_min_months:number|null; duration_max_months:number|null; funding:string; award_basis:string; compensation_type:string;
  eligible_countries:string[]; education_levels:string[]; fields_of_study:string[]; languages:string[];
  accepted_qualifications:string[]; academic_requirements:string; description:string;
  application_url:string; min_age:number|null; max_age:number|null; cost_amount:string|null;
  cost_currency:string; minimum_grade:string|null; minimum_grade_scale:string|null;
  start_date:string|null; end_date:string|null; verification_notes:string;
};
type FormState = Record<string,string>;
const blank:FormState={
  title:"",organization:"",category:"internship",country:"",city:"",delivery_mode:"in_person",
  duration_months:"",duration_min_months:"",duration_max_months:"",program_year:"2027",deadline:"",start_date:"",end_date:"",funding:"unknown",
  award_basis:"unknown",compensation_type:"unknown",compensation_details:"",cost_amount:"",cost_currency:"USD",
  min_age:"",max_age:"",minimum_grade:"",minimum_grade_scale:"",eligible_countries:"worldwide",
  education_levels:"",fields_of_study:"",languages:"",accepted_qualifications:"",summary:"",
  description:"",academic_requirements:"",official_url:"",application_url:"",source_name:"",
  source_url:"",status:"draft",verification_status:"unverified",verification_notes:""
};
const arrayFields=["eligible_countries","education_levels","fields_of_study","languages","accepted_qualifications"];
function toForm(item:Opportunity):FormState{
  const result={...blank} as FormState;
  for(const key of Object.keys(blank)) {
    const value=(item as unknown as Record<string,unknown>)[key];
    if(value!==undefined&&value!==null)result[key]=Array.isArray(value)?value.join(", "):String(value);
  }
  return result;
}
function toPayload(form:FormState){
  const result:Record<string,unknown>={...form};
  for(const key of arrayFields)result[key]=form[key].split(",").map(v=>v.trim()).filter(Boolean);
  for(const key of ["duration_months","duration_min_months","duration_max_months","program_year","min_age","max_age"])result[key]=form[key]?Number(form[key]):null;
  for(const key of ["minimum_grade","minimum_grade_scale","cost_amount"])result[key]=form[key]?Number(form[key]):null;
  for(const key of ["deadline","start_date","end_date"])result[key]=form[key]||null;
  return result;
}
export default function OpportunityCurationPage(){
  const [items,setItems]=useState<Opportunity[]>([]);
  const [form,setForm]=useState<FormState>(blank);
  const [editing,setEditing]=useState<number|null>(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [denied,setDenied]=useState(false);
  const [verificationRechecked,setVerificationRechecked]=useState(false);
  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try{const r=await fetch("/api/journey/curation",{cache:"no-store"});const data=await r.json();if(r.status===403){setDenied(true);throw new Error("This workspace is restricted to authorised staff accounts.");}if(!r.ok)throw new Error(data.detail||"Could not load the opportunity catalogue.");setItems(data as Opportunity[]);setDenied(false);}
    catch(e){setError(e instanceof Error?e.message:"Could not load the catalogue.");}
    finally{setLoading(false);}
  },[]);
  useEffect(()=>{void load();},[load]);
  function update(key:string,value:string){setForm(current=>({...current,[key]:value}));}
  function startNew(){setEditing(null);setForm({...blank});setVerificationRechecked(false);setError("");setMessage("");}
  function edit(item:Opportunity){setEditing(item.id);setForm(toForm(item));setVerificationRechecked(false);setError("");setMessage("");}
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setError("");setMessage("");
    try{
      const r=await fetch(editing?"/api/journey/curation/"+editing:"/api/journey/curation",{method:editing?"PATCH":"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...toPayload(form),verification_rechecked:verificationRechecked})});
      const data=await r.json();if(!r.ok)throw new Error(typeof data==="object"?Object.entries(data).map(([k,v])=>k+": "+(Array.isArray(v)?v.join(", "):String(v))).join(" · "):"Could not save this opportunity.");
      setMessage(data.status==="draft"&&form.status==="published"&&!verificationRechecked?"Material changes saved as a draft. Recheck the official source and publish again when ready.":"Opportunity saved.");await load();setEditing(data.id);setForm(toForm(data));setVerificationRechecked(false);
    }catch(e){setError(e instanceof Error?e.message:"Could not save this opportunity.");}
    finally{setBusy(false);}
  }
  async function remove(item:Opportunity){
    if(!window.confirm("Delete this opportunity record? This cannot be undone."))return;
    setBusy(true);setError("");setMessage("");
    try{const r=await fetch("/api/journey/curation/"+item.id,{method:"DELETE"});if(!r.ok)throw new Error("Could not delete this opportunity.");if(editing===item.id)startNew();setMessage("Opportunity deleted.");await load();}
    catch(e){setError(e instanceof Error?e.message:"Could not delete this opportunity.");}
    finally{setBusy(false);}
  }
  const field=(key:string,label:string,type="text",placeholder="")=><label className="curation-field" key={key}><span>{label}</span><input type={type} step={type==="number"?"any":undefined} value={form[key]||""} onChange={e=>update(key,e.target.value)} placeholder={placeholder}/></label>;
  const select=(key:string,label:string,options:[string,string][]) => <label className="curation-field" key={key}><span>{label}</span><select value={form[key]||""} onChange={e=>update(key,e.target.value)}>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>;
  const area=(key:string,label:string,rows=4)=><label className="curation-field curation-wide" key={key}><span>{label}</span><textarea rows={rows} value={form[key]||""} onChange={e=>update(key,e.target.value)}/></label>;
  if(denied)return <main className="boxes-page"><div className="boxes-content"><h1>Staff access only</h1><p>{error}</p><Link href="/">Return to CampusFlow</Link></div></main>;
  return <div className="workspace-app"><aside className="sidebar"><Link className="brand" href="/">CampusFlow<span>.</span></Link><div className="sidebar-label">STAFF TOOLS</div><nav className="side-nav"><Link className="nav-link" href="/">Overview</Link><Link className="nav-link" href="/journey">Student Journey</Link><Link className="nav-link active" href="/opportunity-admin">Opportunity curation</Link><Link className="nav-link" href="/guide">User guide</Link></nav></aside>
    <main className="main-content"><header className="topbar"><div><p className="topbar-kicker">STAFF WORKSPACE</p><p className="topbar-title">Opportunity curation</p></div><LogoutButton/></header>
      <div className="dashboard-content curation-page"><section className="dashboard-panel"><p className="eyebrow">CATALOGUE MANAGEMENT</p><h1>Review and publish opportunities</h1><p>Only authorised staff can use this page. Every published record must include an official source and accurate eligibility, dates, costs and location. A public-source check is not an institutional endorsement.</p><div className="curation-actions"><button className="primary-button" type="button" onClick={startNew}>+ New opportunity</button><button className="secondary-button" type="button" onClick={()=>void load()} disabled={loading}>Refresh catalogue</button></div></section>
        {error?<p className="form-error" role="alert">{error}</p>:null}{message?<p className="form-success" role="status">{message}</p>:null}
        <section className="dashboard-panel"><div className="boxes-section-title"><div><p className="eyebrow">PUBLISHED & DRAFT RECORDS</p><h2>Catalogue ({items.length})</h2></div></div>{loading?<p>Loading catalogue…</p>:items.length===0?<p>No opportunities found.</p>:<div className="curation-list">{items.map(item=><article className="curation-list-item" key={item.id}><div><strong>{item.title}</strong><span>{item.organization} · {[item.city,item.country].filter(Boolean).join(", ")}</span><small>{item.category} · {item.status} · {item.verification_status}{item.verified_at?" · Checked "+item.verified_at.slice(0,10):" · Not checked"}{item.deadline?" · Deadline "+item.deadline:""}</small></div><div><button className="secondary-button" type="button" onClick={()=>edit(item)}>Edit</button><button className="secondary-button" type="button" disabled={busy} onClick={()=>void remove(item)}>Delete</button></div></article>)}</div>}</section>
        <section className="dashboard-panel"><div className="boxes-section-title"><div><p className="eyebrow">{editing?"EDIT RECORD #"+editing:"CREATE RECORD"}</p><h2>{editing?"Update opportunity":"New opportunity"}</h2></div></div>
          <form className="curation-form" onSubmit={save}>
            {field("title","Title")}{field("organization","Organisation")}{select("category","Category",[["university","University programme"],["internship","Internship"],["scholarship","Scholarship"],["summer_program","Summer programme"],["competition","Competition"],["volunteer","Volunteering"]])}{field("country","Country")}{field("city","City")}{select("delivery_mode","Delivery mode",[["in_person","In person"],["online","Online / remote"],["hybrid","Hybrid"],["unknown","Not specified"]])}
            {field("program_year","Programme year","number")}{field("duration_months","Fixed duration (months)","number")}{field("duration_min_months","Minimum duration (months)","number")}{field("duration_max_months","Maximum duration (months)","number")}{field("deadline","Application deadline","date")}{field("start_date","Start date","date")}{field("end_date","End date","date")}
            {select("funding","Funding",[["full","Fully funded"],["partial","Partially funded"],["none","No funding"],["unknown","Not specified"]])}{select("award_basis","Scholarship basis",[["need_based","Need-based"],["merit_based","Merit-based"],["need_and_merit","Need and merit"],["automatic","Automatic consideration"],["other","Other"],["unknown","Not specified"]])}{select("compensation_type","Pay / expenses",[["paid","Paid role"],["stipend","Stipend"],["expenses_covered","Expenses covered"],["tuition_waiver","Tuition fee waiver"],["unpaid","Unpaid"],["unknown","Not specified"]])}
            {area("compensation_details","Pay / expense details",3)}{field("cost_amount","Participation cost","number")}{field("cost_currency","Cost currency")}{field("min_age","Minimum age","number")}{field("max_age","Maximum age","number")}
            {field("eligible_countries","Eligible countries (comma-separated)")}{field("education_levels","Education levels (comma-separated)")}{field("fields_of_study","Fields / subjects (comma-separated)")}{field("languages","Required languages (comma-separated)")}{field("accepted_qualifications","Accepted qualifications (comma-separated)")}{field("minimum_grade","Minimum grade","number")}{field("minimum_grade_scale","Grade scale","number")}
            {area("summary","Short summary",3)}{area("description","Full description")}{area("academic_requirements","Academic and eligibility requirements")}{field("official_url","Official information URL","url")}{field("application_url","Official application URL","url")}{field("source_name","Source name")}{field("source_url","Source URL","url")}
            {select("status","Publication status",[["draft","Draft"],["published","Published"],["archived","Archived"]])}{select("verification_status","Verification level",[["unverified","Not verified"],["public_source","Checked against public official source"],["institution_confirmed","Confirmed by institution"],["partner_confirmed","Confirmed through documented partnership"]])}
            {area("verification_notes","Internal verification notes (not shown to students)",3)}
            <div className="curation-guidance curation-wide"><strong>Verification policy</strong><p>Use “Checked against public official source” only after checking the source and recording the date and relevant facts. “Confirmed by institution” and “Confirmed through documented partnership” require direct evidence; include who confirmed it, when and how. Material edits automatically unpublish the record unless you explicitly confirm that you rechecked the updated details against the official source.</p><label className="curation-reverify"><input type="checkbox" checked={verificationRechecked} onChange={e=>setVerificationRechecked(e.target.checked)}/><span>I have rechecked all changed details against the official source and the selected verification level is still accurate.</span></label></div>
            <div className="curation-actions curation-wide"><button className="primary-button" type="submit" disabled={busy}>{busy?"Saving…":editing?"Save changes":"Create opportunity"}</button><button className="secondary-button" type="button" onClick={startNew}>Clear form</button></div>
          </form>
        </section>
      </div>
    </main>
  </div>;
}
