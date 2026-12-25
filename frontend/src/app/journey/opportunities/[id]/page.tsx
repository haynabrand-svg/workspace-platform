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
const categoryLabel:Record<string,string>={university:"Programme universitaire",internship:"Stage",scholarship:"Bourse",summer_program:"Programme d’été",competition:"Concours",volunteer:"Bénévolat"};
const valueLabels:Record<string,string>={high_school:"Secondaire",undergraduate:"Premier cycle universitaire",graduate:"Deuxième ou troisième cycle",other:"Autre",in_person:"En présentiel",online:"En ligne",hybrid:"Hybride",full:"Entièrement financé",partial:"Partiellement financé",none:"Non financé",unknown:"Non précisé",need_based:"Selon les besoins financiers",merit_based:"Selon le mérite",need_and_merit:"Selon les besoins et le mérite",automatic:"Examen automatique",paid:"Rémunéré",stipend:"Allocation",expenses_covered:"Frais pris en charge",tuition_waiver:"Exonération des frais de scolarité",unpaid:"Non rémunéré"};
const pretty=(value:string)=>value?valueLabels[value]||value.replaceAll("_"," "):"Non précisé";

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
      if(!response.ok)throw new Error(data.detail||"Les détails de cette opportunité n’ont pas pu être chargés.");
      if(active)setItem(data as Opportunity);
    }).catch(e=>{if(active)setError(e instanceof Error?e.message:"Les détails de cette opportunité n’ont pas pu être chargés.");}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[params.id]);
  async function save(kind:"saved"|"application"){
    if(!item)return;
    setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch(kind==="saved"?"/api/journey/saved-opportunities":"/api/journey/applications",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(kind==="saved"?{opportunity:item.id}:{opportunity:item.id,status:"preparing"})});
      const data=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(data?.detail||"Cette opportunité figure peut-être déjà dans ta liste.");
      setNotice(kind==="saved"?"Opportunité ajoutée à tes favoris.":"Opportunité ajoutée à ton suivi de candidatures.");
    }catch(e){setError(e instanceof Error?e.message:"La liste n’a pas pu être mise à jour.");}
    finally{setBusy(false);}
  }
  if(loading)return <main className="boxes-page"><div className="boxes-content"><p>Chargement des détails de l’opportunité…</p></div></main>;
  if(!item)return <main className="boxes-page"><div className="boxes-content"><p className="boxes-error">{error||"Opportunité introuvable."}</p><Link href="/journey?tab=matches">Retour aux opportunités</Link></div></main>;
  return <div className="workspace-app">
    <aside className="sidebar"><Link className="brand" href="/">Campus Flow<span>.</span></Link><div className="sidebar-label">PARCOURS ÉTUDIANT</div><nav className="side-nav"><Link className="nav-link" href="/">⌂ Accueil</Link><Link className="nav-link active" href="/journey?tab=matches">✦ Opportunités</Link><Link className="nav-link" href="/journey?tab=applications">Mes candidatures</Link><Link className="nav-link" href="/guide">? Guide utilisateur</Link></nav></aside>
    <main className="main-content"><header className="topbar"><div><p className="topbar-kicker">EXPLORER LES OPPORTUNITÉS</p><p className="topbar-title">{categoryLabel[item.category]||pretty(item.category)}</p></div><LogoutButton/></header>
      <div className="dashboard-content opportunity-detail-content">
        <Link className="back-link" href="/journey?tab=matches">← Retour aux opportunités</Link>
        <section className="dashboard-panel opportunity-detail-hero"><p className="eyebrow">{categoryLabel[item.category]||pretty(item.category)}</p><h1>{item.title}</h1><p className="journey-org">{item.organization} · {[item.city,item.country].filter(Boolean).join(", ")||"Lieu non précisé"}</p><p>{item.summary}</p><div className="opportunity-detail-tags"><span>{pretty(item.delivery_mode)}</span>{item.program_year?<span>Rentrée {item.program_year}</span>:null}{item.duration_months?<span>{item.duration_months} mois</span>:null}<span>Financement : {pretty(item.funding)}</span></div><div className="journey-card-actions"><button className="secondary-button" type="button" disabled={busy} onClick={()=>void save("saved")}>Enregistrer l’opportunité</button><button className="primary-button" type="button" disabled={busy} onClick={()=>void save("application")}>Suivre la candidature</button><a href={item.official_url} target="_blank" rel="noreferrer">Site officiel ↗</a></div>{error?<p className="form-error" role="alert">{error}</p>:null}{notice?<p className="form-success" role="status">{notice}</p>:null}</section>
        <div className="opportunity-detail-grid">
          <section className="dashboard-panel"><p className="eyebrow">INFORMATIONS SUR LE PROGRAMME</p><h2>À retenir</h2><dl className="opportunity-detail-list"><div><dt>Date limite de candidature</dt><dd>{item.deadline||"Non publiée ou variable selon le programme"}</dd></div><div><dt>Dates du programme</dt><dd>{item.start_date||"Non précisé"}{item.end_date?" – "+item.end_date:""}</dd></div><div><dt>Durée</dt><dd>{item.duration_min_months&&item.duration_max_months?item.duration_min_months+"–"+item.duration_max_months+" mois":item.duration_months?item.duration_months+" mois":"Non précisé"}</dd></div><div><dt>Lieu</dt><dd>{[item.city,item.country].filter(Boolean).join(", ")||"Non précisé"}</dd></div><div><dt>Format</dt><dd>{pretty(item.delivery_mode)}</dd></div><div><dt>Financement</dt><dd>{pretty(item.funding)}{item.cost_amount?" · "+item.cost_amount+" "+item.cost_currency:""} </dd></div><div><dt>Critères d’attribution de la bourse</dt><dd>{pretty(item.award_basis)}</dd></div><div><dt>Rémunération / frais</dt><dd>{pretty(item.compensation_type)}</dd></div></dl></section>
          <section className="dashboard-panel"><p className="eyebrow">ÉLIGIBILITÉ</p><h2>Qui peut candidater ?</h2><dl className="opportunity-detail-list"><div><dt>Pays éligibles</dt><dd>{item.eligible_countries?.join(", ")||"Consulte les critères officiels"}</dd></div><div><dt>Niveau d’études</dt><dd>{item.education_levels?.map(pretty).join(", ")||"Non précisé"}</dd></div><div><dt>Âge</dt><dd>{item.min_age||item.max_age?(item.min_age?"À partir de "+item.min_age:"")+" "+(item.max_age?"jusqu’à "+item.max_age:""):"Aucune tranche d’âge indiquée"}</dd></div><div><dt>Domaines / matières</dt><dd>{item.fields_of_study?.join(", ")||"Selon le programme"}</dd></div><div><dt>Langues</dt><dd>{item.languages?.join(", ")||"Consulte les critères officiels"}</dd></div><div><dt>Diplômes acceptés</dt><dd>{item.accepted_qualifications?.join(", ")||"Consulte les critères officiels"}</dd></div></dl></section>
        </div>
        {item.compensation_details?<section className="dashboard-panel"><p className="eyebrow">RÉMUNÉRATION ET COÛTS</p><h2>Quels frais sont couverts ?</h2><p className="opportunity-detail-description">{item.compensation_details}</p></section>:null}
        {item.description?<section className="dashboard-panel"><p className="eyebrow">DÉTAILS</p><h2>À propos de cette opportunité</h2><p className="opportunity-detail-description">{item.description}</p></section>:null}
        {item.academic_requirements?<section className="dashboard-panel"><p className="eyebrow">CRITÈRES DE CANDIDATURE</p><h2>Conditions académiques et modalités de candidature</h2><p className="opportunity-detail-description">{item.academic_requirements}</p>{item.minimum_grade?<p>Note minimale : {item.minimum_grade}{item.minimum_grade_scale?"/"+item.minimum_grade_scale:""}</p>:null}</section>:null}
        <section className="dashboard-panel"><p className="eyebrow">SOURCE ET VÉRIFICATION</p><h2>Origine et vérification des informations</h2><p>{item.verification_status==="unverified"?"Cette fiche n’a pas encore été vérifiée.":item.verification_label}{item.verified_at?" · Dernière vérification : "+item.verified_at.slice(0,10):""}</p><p>La vérification d’une source publique signifie que Campus Flow a consulté une source officielle accessible au public. Elle ne signifie pas que l’établissement a approuvé Campus Flow, soutient cette fiche ou conclu un partenariat.</p>{item.source_name?<p>Source : {item.source_name}</p>:null}{item.source_url?<a href={item.source_url} target="_blank" rel="noreferrer">Ouvrir la source ↗</a>:null}<p className="journey-disclaimer">Les informations d’éligibilité sont indicatives et ne constituent pas une décision d’admission. Les critères peuvent changer. Consulte la page officielle actuelle de l’établissement avant de dépenser de l’argent ou de candidater. Campus Flow ne garantit aucune admission et n’envoie jamais de candidature à ta place.</p><div className="journey-card-actions"><a href={item.application_url||item.official_url} target="_blank" rel="noreferrer">Accéder à la page officielle de candidature ↗</a></div></section>
      </div>
    </main>
  </div>;
}
