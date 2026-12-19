"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import LogoutButton from "../../../logout-button";

type Opportunity = {
  id:number; category:string; title:string; organization:string; country:string; city:string;
  delivery_mode:string; duration_months:number|null; duration_min_months:number|null; duration_max_months:number|null; program_year:number|null; summary:string; description:string;
  official_url:string; application_url:string; source_name:string; source_url:string;
  eligible_countries:string[]; education_levels:string[]; fields_of_study:string[]; academic_requirements:string;
  minimum_grade:string|null; minimum_grade_scale:string|null; accepted_qualifications:string[]; languages:string[];
  min_age:number|null; max_age:number|null; funding:string; cost_amount:string|null; cost_currency:string;
  award_basis:string; compensation_type:string; compensation_details:string; deadline:string|null; start_date:string|null; end_date:string|null;
  verification_status:string; verification_label:string; is_verified:boolean; verified_at:string|null; is_institution_confirmed:boolean;
};
const categoryLabel:Record<string,string>={university:"University programme",internship:"Internship",scholarship:"Scholarship",summer_program:"Summer programme",competition:"Competition",volunteer:"Volunteering"};
const pretty=(value:string)=>value?value.replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase()):"Not specified";

export default function OpportunityDetailPage(){
  const params=useParams<{id:string}>();
  const [item,setItem]=useState<Opportunity|null>(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    let active=true;
    fetch("/api/journey/opportunities/"+params.id,{cache:"no-store"}).then(async response=>{
      const data=await response.json();
      if(!response.ok)throw new Error(data.detail||"Opportunity details could not be loaded.");
      if(active)setItem(data as Opportunity);
    }).catch(e=>{if(active)setError(e instanceof Error?e.message:"Opportunity details could not be loaded.");}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[params.id]);
  async function save(kind:"saved"|"application"){
    if(!item)return;
    setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch(kind==="saved"?"/api/journey/saved-opportunities":"/api/journey/applications",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(kind==="saved"?{opportunity:item.id}:{opportunity:item.id,status:"preparing"})});
      const data=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(data?.detail||"This opportunity may already be in your list.");
      setNotice(kind==="saved"?"Added to your saved opportunities.":"Added to your application tracker.");
    }catch(e){setError(e instanceof Error?e.message:"Could not update your list.");}
    finally{setBusy(false);}
  }
  if(loading)return <main className="boxes-page"><div className="boxes-content"><p>Loading opportunity details…</p></div></main>;
  if(!item)return <main className="boxes-page"><div className="boxes-content"><p className="boxes-error">{error||"Opportunity not found."}</p><Link href="/journey">Back to Student Journey</Link></div></main>;
  return <div className="workspace-app">
    <aside className="sidebar"><Link className="brand" href="/">CampusFlow<span>.</span></Link><div className="sidebar-label">STUDENT JOURNEY</div><nav className="side-nav"><Link className="nav-link" href="/">⌂ Overview</Link><Link className="nav-link active" href="/journey">✦ Find opportunities</Link><Link className="nav-link" href="/journey">My applications</Link><Link className="nav-link" href="/guide">? User guide</Link></nav></aside>
    <main className="main-content"><header className="topbar"><div><p className="topbar-kicker">OPPORTUNITY RADAR</p><p className="topbar-title">{categoryLabel[item.category]||pretty(item.category)}</p></div><LogoutButton/></header>
      <div className="dashboard-content opportunity-detail-content">
        <Link className="back-link" href="/journey">← Back to opportunities</Link>
        <section className="dashboard-panel opportunity-detail-hero"><p className="eyebrow">{categoryLabel[item.category]||pretty(item.category)}</p><h1>{item.title}</h1><p className="journey-org">{item.organization} · {[item.city,item.country].filter(Boolean).join(", ")||"Location not specified"}</p><p>{item.summary}</p><div className="opportunity-detail-tags"><span>{pretty(item.delivery_mode)}</span>{item.program_year?<span>{item.program_year} cycle</span>:null}{item.duration_months?<span>{item.duration_months} months</span>:null}<span>{pretty(item.funding)} funding</span></div><div className="journey-card-actions"><button className="secondary-button" type="button" disabled={busy} onClick={()=>void save("saved")}>Save opportunity</button><button className="primary-button" type="button" disabled={busy} onClick={()=>void save("application")}>Add to application tracker</button><a href={item.official_url} target="_blank" rel="noreferrer">Official website ↗</a></div>{error?<p className="form-error" role="alert">{error}</p>:null}{notice?<p className="form-success" role="status">{notice}</p>:null}</section>
        <div className="opportunity-detail-grid">
          <section className="dashboard-panel"><p className="eyebrow">PROGRAMME INFORMATION</p><h2>What to know</h2><dl className="opportunity-detail-list"><div><dt>Application deadline</dt><dd>{item.deadline||"Not published / varies by programme"}</dd></div><div><dt>Programme dates</dt><dd>{item.start_date||"Not specified"}{item.end_date?" – "+item.end_date:""}</dd></div><div><dt>Duration</dt><dd>{item.duration_min_months&&item.duration_max_months?item.duration_min_months+"–"+item.duration_max_months+" months":item.duration_months?item.duration_months+" months":"Not specified"}</dd></div><div><dt>Location</dt><dd>{[item.city,item.country].filter(Boolean).join(", ")||"Not specified"}</dd></div><div><dt>Delivery</dt><dd>{pretty(item.delivery_mode)}</dd></div><div><dt>Funding</dt><dd>{pretty(item.funding)}{item.cost_amount?" · "+item.cost_amount+" "+item.cost_currency:""} </dd></div><div><dt>Scholarship basis</dt><dd>{pretty(item.award_basis)}</dd></div><div><dt>Pay / expenses</dt><dd>{pretty(item.compensation_type)}</dd></div></dl></section>
          <section className="dashboard-panel"><p className="eyebrow">ELIGIBILITY</p><h2>Who can apply?</h2><dl className="opportunity-detail-list"><div><dt>Eligible countries</dt><dd>{item.eligible_countries?.join(", ")||"Check the official requirements"}</dd></div><div><dt>Education level</dt><dd>{item.education_levels?.map(pretty).join(", ")||"Not specified"}</dd></div><div><dt>Age</dt><dd>{item.min_age||item.max_age?(item.min_age?"From "+item.min_age:"")+" "+(item.max_age?"to "+item.max_age:""):"No age range listed"}</dd></div><div><dt>Fields / subjects</dt><dd>{item.fields_of_study?.join(", ")||"Depends on the programme"}</dd></div><div><dt>Languages</dt><dd>{item.languages?.join(", ")||"See official requirements"}</dd></div><div><dt>Accepted qualifications</dt><dd>{item.accepted_qualifications?.join(", ")||"See official requirements"}</dd></div></dl></section>
        </div>
        {item.compensation_details?<section className="dashboard-panel"><p className="eyebrow">PAY & COST DETAILS</p><h2>What is covered?</h2><p className="opportunity-detail-description">{item.compensation_details}</p></section>:null}
        {item.description?<section className="dashboard-panel"><p className="eyebrow">DETAILS</p><h2>About this opportunity</h2><p className="opportunity-detail-description">{item.description}</p></section>:null}
        {item.academic_requirements?<section className="dashboard-panel"><p className="eyebrow">APPLICATION CRITERIA</p><h2>Academic and application requirements</h2><p className="opportunity-detail-description">{item.academic_requirements}</p>{item.minimum_grade?<p>Minimum grade: {item.minimum_grade}{item.minimum_grade_scale?"/"+item.minimum_grade_scale:""}</p>:null}</section>:null}
        <section className="dashboard-panel"><p className="eyebrow">SOURCE & VERIFICATION</p><h2>Where this information comes from</h2><p>{item.verification_status==="unverified"?"This listing has not been verified yet.":item.verification_label}{item.verified_at?" · Last checked "+item.verified_at.slice(0,10):""}</p><p>Public-source verification means CampusFlow checked a public official source. It does not mean the university has approved CampusFlow, endorsed this listing or entered into a partnership.</p>{item.source_name?<p>Source: {item.source_name}</p>:null}{item.source_url?<a href={item.source_url} target="_blank" rel="noreferrer">Open source page ↗</a>:null}<p className="journey-disclaimer">The eligibility information is a guide, not an admission decision. Requirements can change. Check the institution&apos;s current official page before spending money or applying. CampusFlow does not guarantee admission and never submits an application on your behalf.</p><div className="journey-card-actions"><a href={item.application_url||item.official_url} target="_blank" rel="noreferrer">Go to official application page ↗</a></div></section>
      </div>
    </main>
  </div>;
}
