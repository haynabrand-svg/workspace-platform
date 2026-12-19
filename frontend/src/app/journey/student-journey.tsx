"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import LogoutButton from "../logout-button";

type Profile = { display_name:string; school_name:string; contact_email:string; phone:string; portfolio_url:string; academic_results:string[]; test_scores:string[]; country_of_residence:string; nationality:string; education_level:string; qualification_name:string; overall_grade:string|null; grade_scale:string|null; age:number|null; graduation_year:number|null; fields_of_interest:string[]; preferred_countries:string[]; languages:string[]; skills:string[]; experiences:string[]; achievements:string[]; preferred_study_language:string; annual_budget:string|null; currency:string; funding_needed:boolean; preferred_start_year:number|null };
type Opportunity = { id:number; category:string; title:string; organization:string; country:string; city?:string; delivery_mode?:string; duration_months?:number|null; duration_min_months?:number|null; duration_max_months?:number|null; program_year?:number|null; compensation_type?:string; compensation_details?:string; summary:string; academic_requirements:string; official_url:string; application_url:string; deadline:string|null; funding:string; verified_at:string|null; is_verified:boolean; verification_status:string; verification_label:string; is_institution_confirmed:boolean };
type Match = { opportunity:Opportunity; match:{score:number;eligibility:string;reasons:string[];blockers:string[];missing_information:string[];disclaimer:string} };
type Application = {id:number;status:string;personal_deadline:string|null;notes:string;opportunity_detail:Opportunity};
type Saved = {id:number;note:string;opportunity_detail:Opportunity};
type Doc = {id:number;kind:string;title:string;content:string};
const empty:Profile={display_name:"",school_name:"",contact_email:"",phone:"",portfolio_url:"",academic_results:[],test_scores:[],country_of_residence:"",nationality:"",education_level:"high_school",qualification_name:"",overall_grade:"",grade_scale:"20",age:null,graduation_year:null,fields_of_interest:[],preferred_countries:[],languages:[],skills:[],experiences:[],achievements:[],preferred_study_language:"English",annual_budget:"",currency:"USD",funding_needed:true,preferred_start_year:2027};
const countryCodes = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW".split(" ");
const countryDisplayNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryOptions = countryCodes.map(code => countryDisplayNames.of(code) || code).sort((a,b)=>a.localeCompare(b));
const citiesByCountry: Record<string,string[]> = {
  "Australia":["Adelaide","Brisbane","Canberra","Melbourne","Perth","Sydney"],
  "Belgium":["Antwerp","Brussels","Ghent","Leuven"],
  "Brazil":["Brasília","Rio de Janeiro","São Paulo"],
  "Canada":["Calgary","Edmonton","Halifax","Montreal","Ottawa","Toronto","Vancouver","Waterloo"],
  "China":["Beijing","Chengdu","Chongqing","Guangzhou","Hangzhou","Nanjing","Shanghai","Shenzhen","Suzhou","Tianjin","Wuhan","Xi'an"],
  "Denmark":["Aarhus","Copenhagen"],
  "Egypt":["Alexandria","Cairo"],
  "Finland":["Espoo","Helsinki","Tampere","Turku"],
  "France":["Bordeaux","Lille","Lyon","Marseille","Montpellier","Nantes","Nice","Paris","Rennes","Strasbourg","Toulouse"],
  "Germany":["Berlin","Cologne","Dresden","Düsseldorf","Frankfurt","Hamburg","Heidelberg","Leipzig","Munich","Stuttgart"],
  "Ghana":["Accra","Cape Coast","Kumasi"],
  "India":["Bengaluru","Chennai","Delhi","Hyderabad","Kolkata","Mumbai","Pune"],
  "Ireland":["Cork","Dublin","Galway"],
  "Italy":["Bologna","Florence","Milan","Naples","Rome","Turin"],
  "Japan":["Fukuoka","Kyoto","Nagoya","Osaka","Tokyo","Tsukuba"],
  "Kenya":["Mombasa","Nairobi"],
  "Malaysia":["Johor Bahru","Kuala Lumpur","Penang"],
  "Morocco":["Casablanca","Fes","Marrakech","Rabat"],
  "Netherlands":["Amsterdam","Delft","Eindhoven","Leiden","Rotterdam","Utrecht"],
  "New Zealand":["Auckland","Christchurch","Dunedin","Wellington"],
  "Nigeria":["Abuja","Ibadan","Lagos"],
  "Norway":["Bergen","Oslo","Trondheim"],
  "Pakistan":["Islamabad","Karachi","Lahore"],
  "Portugal":["Coimbra","Lisbon","Porto"],
  "Rwanda":["Kigali"],
  "Saudi Arabia":["Jeddah","Riyadh"],
  "Senegal":["Dakar","Kaolack","Mbour","Pikine","Saint-Louis","Thiès","Touba","Ziguinchor"],
  "Singapore":["Singapore"],
  "South Africa":["Cape Town","Durban","Johannesburg","Pretoria"],
  "South Korea":["Busan","Daejeon","Seoul"],
  "Spain":["Barcelona","Madrid","Seville","Valencia"],
  "Sweden":["Gothenburg","Lund","Stockholm","Uppsala"],
  "Switzerland":["Basel","Bern","Geneva","Lausanne","Zurich"],
  "Taiwan":["Hsinchu","Kaohsiung","Taichung","Taipei"],
  "Thailand":["Bangkok","Chiang Mai"],
  "Türkiye":["Ankara","Istanbul","Izmir"],
  "United Arab Emirates":["Abu Dhabi","Dubai"],
  "United Kingdom":["Birmingham","Bristol","Cambridge","Edinburgh","Glasgow","Leeds","London","Manchester","Oxford"],
  "United States":["Austin","Boston","Chicago","Los Angeles","New York","San Diego","San Francisco","Seattle","Washington, D.C."]
};

Object.assign(citiesByCountry, {
  "Algeria":["Algiers","Annaba","Constantine","Oran","Sétif"],
  "Argentina":["Buenos Aires","Córdoba","La Plata","Mendoza","Rosario"],
  "Austria":["Graz","Innsbruck","Linz","Salzburg","Vienna"],
  "Bangladesh":["Chattogram","Dhaka","Khulna","Rajshahi","Sylhet"],
  "Bulgaria":["Burgas","Plovdiv","Sofia","Varna"],
  "Cambodia":["Battambang","Phnom Penh","Siem Reap"],
  "Chile":["Antofagasta","Concepción","Santiago","Valparaíso"],
  "Colombia":["Bogotá","Cali","Cartagena","Medellín"],
  "Croatia":["Dubrovnik","Osijek","Split","Zagreb"],
  "Cyprus":["Larnaca","Limassol","Nicosia"],
  "Czechia":["Brno","Olomouc","Ostrava","Prague"],
  "Ecuador":["Cuenca","Guayaquil","Quito"],
  "Ethiopia":["Addis Ababa","Bahir Dar","Hawassa"],
  "Hungary":["Budapest","Debrecen","Szeged"],
  "Iceland":["Akureyri","Reykjavík"],
  "Indonesia":["Bandung","Jakarta","Medan","Surabaya","Yogyakarta"],
  "Iran":["Isfahan","Mashhad","Shiraz","Tehran"],
  "Iraq":["Baghdad","Basra","Erbil"],
  "Israel":["Haifa","Jerusalem","Tel Aviv"],
  "Jordan":["Amman","Aqaba","Irbid"],
  "Kazakhstan":["Almaty","Astana","Shymkent"],
  "Kuwait":["Kuwait City"],
  "Lebanon":["Beirut","Sidon","Tripoli"],
  "Lithuania":["Kaunas","Klaipėda","Vilnius"],
  "Luxembourg":["Luxembourg City","Esch-sur-Alzette"],
  "Madagascar":["Antananarivo","Antsirabe","Toamasina"],
  "Mexico":["Guadalajara","Mexico City","Monterrey","Puebla"],
  "Mongolia":["Darkhan","Erdenet","Ulaanbaatar"],
  "Mozambique":["Beira","Maputo","Nampula"],
  "Nepal":["Biratnagar","Kathmandu","Pokhara"],
  "Peru":["Arequipa","Cusco","Lima"],
  "Philippines":["Cebu City","Davao City","Manila","Quezon City"],
  "Poland":["Gdańsk","Kraków","Łódź","Poznań","Warsaw","Wrocław"],
  "Romania":["Bucharest","Cluj-Napoca","Iași","Timișoara"],
  "Serbia":["Belgrade","Novi Sad","Niš"],
  "Slovakia":["Bratislava","Košice"],
  "Sri Lanka":["Colombo","Galle","Kandy"],
  "Tanzania":["Arusha","Dar es Salaam","Dodoma","Mwanza"],
  "Tunisia":["Sfax","Sousse","Tunis"],
  "Uganda":["Entebbe","Kampala","Mbarara"],
  "Ukraine":["Dnipro","Kharkiv","Kyiv","Lviv","Odesa"],
  "Uruguay":["Montevideo","Punta del Este"],
  "Uzbekistan":["Samarkand","Tashkent"],
  "Vietnam":["Da Nang","Hanoi","Ho Chi Minh City"],
  "Zambia":["Kitwe","Lusaka","Ndola"],
  "Zimbabwe":["Bulawayo","Harare"],
  "Afghanistan":["Kabul"], "Albania":["Tirana"], "Andorra":["Andorra la Vella"], "Angola":["Luanda"],
  "Antigua and Barbuda":["St. John's"], "Armenia":["Yerevan"], "Azerbaijan":["Baku"], "Bahamas":["Nassau"],
  "Bahrain":["Manama"], "Barbados":["Bridgetown"], "Belarus":["Minsk"], "Belize":["Belmopan"],
  "Benin":["Cotonou","Porto-Novo"], "Bhutan":["Thimphu"], "Bolivia":["La Paz","Santa Cruz de la Sierra","Sucre"],
  "Bosnia and Herzegovina":["Sarajevo"], "Botswana":["Gaborone"], "Bulgaria":["Sofia"], "Burkina Faso":["Ouagadougou"],
  "Burundi":["Gitega"], "Cambodia":["Phnom Penh","Siem Reap"], "Cameroon":["Douala","Yaoundé"], "Central African Republic":["Bangui"],
  "Chad":["N'Djamena"], "Chile":["Santiago","Valparaíso"], "Colombia":["Bogotá","Medellín","Cali"], "Comoros":["Moroni"],
  "Costa Rica":["San José"], "Côte d’Ivoire":["Abidjan","Bouaké","Yamoussoukro"], "Croatia":["Dubrovnik","Split","Zagreb"],
  "Cyprus":["Nicosia","Limassol"], "Czechia":["Brno","Prague"], "Democratic Republic of the Congo":["Kinshasa","Lubumbashi"],
  "Dominican Republic":["Santo Domingo","Santiago de los Caballeros"], "Ecuador":["Cuenca","Guayaquil","Quito"],
  "El Salvador":["San Salvador"], "Equatorial Guinea":["Malabo"], "Eritrea":["Asmara"], "Estonia":["Tallinn","Tartu"],
  "Eswatini":["Mbabane","Manzini"], "Ethiopia":["Addis Ababa"], "Fiji":["Suva"], "Gabon":["Libreville"], "Gambia":["Banjul"],
  "Georgia":["Batumi","Tbilisi"], "Greece":["Athens","Thessaloniki"], "Guatemala":["Antigua Guatemala","Guatemala City"],
  "Guinea":["Conakry"], "Guinea-Bissau":["Bissau"], "Guyana":["Georgetown"], "Haiti":["Port-au-Prince"],
  "Honduras":["San Pedro Sula","Tegucigalpa"], "Iceland":["Reykjavík"], "Indonesia":["Bandung","Jakarta","Yogyakarta"],
  "Iran":["Isfahan","Shiraz","Tehran"], "Iraq":["Baghdad","Erbil"], "Jamaica":["Kingston"], "Jordan":["Amman","Irbid"],
  "Kazakhstan":["Almaty","Astana"], "Kuwait":["Kuwait City"], "Kyrgyzstan":["Bishkek"], "Laos":["Luang Prabang","Vientiane"],
  "Latvia":["Riga"], "Lebanon":["Beirut","Tripoli"], "Lesotho":["Maseru"], "Liberia":["Monrovia"], "Libya":["Benghazi","Tripoli"],
  "Liechtenstein":["Vaduz"], "Malawi":["Lilongwe"], "Maldives":["Malé"], "Mali":["Bamako"], "Malta":["Valletta"],
  "Mauritania":["Nouakchott"], "Mauritius":["Curepipe","Port Louis"], "Moldova":["Chișinău"], "Monaco":["Monaco"],
  "Montenegro":["Podgorica"], "Myanmar":["Mandalay","Naypyidaw","Yangon"], "Nauru":["Yaren"], "Niger":["Niamey"],
  "North Korea":["Pyongyang"], "North Macedonia":["Skopje"], "Oman":["Muscat"], "Panama":["Panama City"],
  "Paraguay":["Asunción"], "Papua New Guinea":["Port Moresby"], "Russia":["Kazan","Moscow","Saint Petersburg"],
  "San Marino":["San Marino"], "Seychelles":["Victoria"], "Sierra Leone":["Freetown"], "Slovenia":["Ljubljana"],
  "Somalia":["Mogadishu"], "South Sudan":["Juba"], "Sudan":["Khartoum"], "Suriname":["Paramaribo"], "Syria":["Damascus"],
  "Tajikistan":["Dushanbe"], "Togo":["Lomé"], "Trinidad and Tobago":["Port of Spain"], "Turkmenistan":["Ashgabat"],
  "Vanuatu":["Port Vila"], "Venezuela":["Caracas","Maracaibo"], "Yemen":["Aden","Sana'a"],
  "Antigua & Barbuda":["St. John's"], "Anguilla":["The Valley"], "American Samoa":["Pago Pago"], "Aruba":["Oranjestad"],
  "Åland Islands":["Mariehamn"], "Bosnia & Herzegovina":["Sarajevo"], "Brunei":["Bandar Seri Begawan"],
  "Caribbean Netherlands":["Kralendijk"], "Congo - Kinshasa":["Kinshasa"], "Congo - Brazzaville":["Brazzaville"],
  "Cook Islands":["Avarua"], "Cuba":["Havana"], "Cape Verde":["Praia"], "Curaçao":["Willemstad"],
  "Djibouti":["Djibouti"], "Dominica":["Roseau"], "Western Sahara":["Laayoune"], "Micronesia":["Palikir"],
  "Faroe Islands":["Tórshavn"], "Grenada":["St. George's"], "French Guiana":["Cayenne"], "Greenland":["Nuuk"],
  "Guadeloupe":["Basse-Terre"], "Hong Kong":["Hong Kong"], "Kiribati":["South Tarawa"], "St. Kitts & Nevis":["Basseterre"],
  "Cayman Islands":["George Town"], "St. Lucia":["Castries"], "Marshall Islands":["Majuro"], "Macao":["Macao"],
  "Martinique":["Fort-de-France"], "Namibia":["Windhoek"], "New Caledonia":["Nouméa"], "Nicaragua":["Managua"],
  "Palestine":["Gaza City","Ramallah"], "Palau":["Ngerulmud"], "Réunion":["Saint-Denis"], "Solomon Islands":["Honiara"],
  "São Tomé & Príncipe":["São Tomé"], "Timor-Leste":["Dili"], "Tonga":["Nuku'alofa"], "Trinidad & Tobago":["Port of Spain"],
  "Tuvalu":["Funafuti"], "Vatican City":["Vatican City"], "St. Vincent & Grenadines":["Kingstown"], "British Virgin Islands":["Road Town"],
  "Samoa":["Apia"], "Kosovo":["Pristina"], "Mayotte":["Mamoudzou"], "Puerto Rico":["San Juan"], "Guam":["Hagåtña"],
  "Jersey":["St Helier"], "Guernsey":["St Peter Port"], "Isle of Man":["Douglas"], "Bermuda":["Hamilton"],
  "Cocos (Keeling) Islands":["West Island"], "Christmas Island":["Flying Fish Cove"], "French Polynesia":["Papeete"],
  "Gibraltar":["Gibraltar"], "Niue":["Alofi"], "Tokelau":["Fakaofo"], "Wallis & Futuna":["Mata Utu"],
  "St. Helena":["Jamestown"], "Turks & Caicos Islands":["Cockburn Town"], "British Indian Ocean Territory":["Diego Garcia"],
  "Northern Mariana Islands":["Saipan"], "St. Martin":["Marigot"], "Montserrat":["Plymouth"], "Norfolk Island":["Kingston"],
  "St. Pierre & Miquelon":["Saint-Pierre"], "Pitcairn Islands":["Adamstown"], "U.S. Virgin Islands":["Charlotte Amalie"],
  "U.S. Outlying Islands":["Washington, DC"], "Falkland Islands (Islas Malvinas)":["Stanley"], "Svalbard & Jan Mayen":["Longyearbyen"], "Qatar":["Doha"], "Myanmar (Burma)":["Mandalay","Naypyidaw","Yangon"], "Sint Maarten":["Philipsburg"], "St. Barthélemy":["Gustavia"]
});

function normalizePlaceName(value:string){return value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").trim().toLocaleLowerCase();}
const placeAliases:Record<string,string>={"antigua & barbuda":"antigua and barbuda","bosnia & herzegovina":"bosnia and herzegovina","cape verde":"cabo verde","congo - kinshasa":"democratic republic of the congo","congo - brazzaville":"republic of the congo","myanmar (burma)":"myanmar","trinidad & tobago":"trinidad and tobago","são tomé & príncipe":"são tomé and príncipe","st. kitts & nevis":"saint kitts and nevis","st. lucia":"saint lucia","st. vincent & grenadines":"saint vincent and the grenadines"};
function canonicalPlaceName(value:string){const key=normalizePlaceName(value);return placeAliases[key]||key;}
function citySuggestionsFor(country:string,catalog:Record<string,string[]>){
 const key=canonicalPlaceName(country);
 const curated=Object.entries(citiesByCountry).find(([name])=>canonicalPlaceName(name)===key)?.[1]||[];
 const fromCatalog=Object.entries(catalog).find(([name])=>canonicalPlaceName(name)===key)?.[1]||[];
 return [...new Set([...curated,...fromCatalog])].sort((a,b)=>a.localeCompare(b));
}

function documentSections(content:string):{heading:string;body:string}[]{
 const sections:{heading:string;body:string}[]=[];let heading="Document content";let body:string[]=[];let structured=false;
 for(const line of content.split("\n")){
  if(line.startsWith("## ")){if(structured||body.length)sections.push({heading,body:body.join("\n").trim()});heading=line.slice(3).trim();body=[];structured=true;}
  else body.push(line);
 }
 if(structured||body.length)sections.push({heading,body:body.join("\n").trim()});
 return sections.length?sections:[{heading:"Document content",body:content}];
}


export default function StudentJourney(){
 const [profile,setProfile]=useState<Profile>(empty),[matches,setMatches]=useState<Match[]>([]),[applications,setApplications]=useState<Application[]>([]),[saved,setSaved]=useState<Saved[]>([]),[documents,setDocuments]=useState<Doc[]>([]),[catalogCitiesByCountry,setCatalogCitiesByCountry]=useState<Record<string,string[]>>({});
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[attachmentBusy,setAttachmentBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[activeTab,setActiveTab]=useState("matches"),[selectedDoc,setSelectedDoc]=useState<number|null>(null),[categoryFilter,setCategoryFilter]=useState("all"),[searchTerm,setSearchTerm]=useState(""),[destinationCountry,setDestinationCountry]=useState(""),[destinationCity,setDestinationCity]=useState(""),[fieldFilter,setFieldFilter]=useState(""),[yearFilter,setYearFilter]=useState(""),[durationFilter,setDurationFilter]=useState(""),[fundingFilter,setFundingFilter]=useState(""),[awardBasisFilter,setAwardBasisFilter]=useState(""),[deliveryFilter,setDeliveryFilter]=useState(""),[compensationFilter,setCompensationFilter]=useState(""),[filterBusy,setFilterBusy]=useState(false);
 const load=useCallback(async()=>{
  try{
   const [p,m,a,s,d]=await Promise.all([fetch("/api/journey/profile"),fetch("/api/journey/opportunities/matches"),fetch("/api/journey/applications"),fetch("/api/journey/saved-opportunities"),fetch("/api/journey/documents")]);
   if(!p.ok||!m.ok||!a.ok||!s.ok||!d.ok)throw new Error("Some student journey data could not be loaded.");
   const [pd,md,ad,sd,dd]=await Promise.all([p.json(),m.json(),a.json(),s.json(),d.json()]);
   setProfile({...empty,...pd});setMatches(md.matches??[]);setApplications(ad.results??ad);setSaved(sd.results??sd);setDocuments(dd.results??dd);
  }catch(e){setError(e instanceof Error?e.message:"CampusFlow could not load your student journey.");}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{void Promise.resolve().then(load);},[load]);
 useEffect(()=>{let active=true;fetch("/api/journey/opportunities/locations",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(data=>{if(active&&data)setCatalogCitiesByCountry(data.cities_by_country||{});}).catch(()=>undefined);return()=>{active=false;};},[]);
 function setField<K extends keyof Profile>(key:K,value:Profile[K]){setProfile(p=>({...p,[key]:value}));}
 function listField(key:"fields_of_interest"|"preferred_countries"|"languages"|"skills"|"experiences"|"achievements"|"academic_results"|"test_scores",value:string){setField(key,value.split(/[,\n]/).map(v=>v.trim()).filter(Boolean));}
 async function saveProfile(e:FormEvent){e.preventDefault();setSaving(true);setError("");setNotice("");try{const r=await fetch("/api/journey/profile",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({...profile,age:profile.age||null,graduation_year:profile.graduation_year||null,preferred_start_year:profile.preferred_start_year||null,annual_budget:profile.annual_budget||null,overall_grade:profile.overall_grade||null,grade_scale:profile.grade_scale||null})});if(!r.ok){const d=await r.json();throw new Error(d.detail||"Your profile could not be saved.");}setNotice("Your profile has been saved. Refreshing your matches…");await load();}catch(e){setError(e instanceof Error?e.message:"Profile save failed.");}finally{setSaving(false);}}
 async function saveOpportunity(id:number){setError("");try{const r=await fetch("/api/journey/saved-opportunities",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({opportunity:id})});if(!r.ok)throw new Error("This opportunity may already be saved.");setNotice("Opportunity saved to your list.");}catch(e){setError(e instanceof Error?e.message:"Could not save opportunity.");}}
 async function removeSaved(id:number){const r=await fetch("/api/journey/saved-opportunities/"+id,{method:"DELETE"});if(!r.ok){setError("Could not remove this saved opportunity.");return;}setSaved(items=>items.filter(item=>item.id!==id));}
 async function trackApplication(id:number){setError("");try{const r=await fetch("/api/journey/applications",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({opportunity:id,status:"preparing"})});if(!r.ok)throw new Error("This opportunity may already be in your application tracker.");setNotice("Added to your application tracker.");await load();}catch(e){setError(e instanceof Error?e.message:"Could not create application.");}}
 async function createDocument(kind:string){setError("");try{const r=await fetch("/api/journey/documents/generate_template",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({kind})});const d=await r.json();if(!r.ok)throw new Error(d.detail||"Could not create document.");setDocuments(ds=>[d,...ds]);setSelectedDoc(d.id);setActiveTab("documents");setNotice("A draft has been created from your profile. Review and edit every section.");}catch(e){setError(e instanceof Error?e.message:"Could not create document.");}}
 async function saveDocument(doc:Doc):Promise<boolean>{try{const r=await fetch("/api/journey/documents/"+doc.id+"/",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({title:doc.title,content:doc.content})});if(!r.ok){const data=await r.json().catch(()=>null);throw new Error(data?.detail||"Document could not be saved.");}setDocuments(ds=>ds.map(item=>item.id===doc.id?doc:item));setNotice("Document saved.");setError("");return true;}catch(e){setError(e instanceof Error?e.message:"Document could not be saved.");return false;}}
 async function exportDocument(doc:Doc,format:"pdf"|"docx"){setError("");try{if(!(await saveDocument(doc)))return;setNotice("Preparing your "+format.toUpperCase()+" file…");window.location.assign("/api/journey/documents/"+doc.id+"/export/?file_format="+format);}catch(e){setError(e instanceof Error?e.message:"Document export failed.");}}
 function updateDocumentSection(doc:Doc,index:number,value:string){const sections=documentSections(doc.content);const content=sections.map((section,i)=>"## "+section.heading+"\n"+(i===index?value:section.body)).join("\n\n");setDocuments(ds=>ds.map(item=>item.id===doc.id?{...item,content}:item));}
 async function importExistingCv(file:File){if(file.size>5*1024*1024){setError("CV files must be 5 MB or smaller.");return;}setAttachmentBusy(true);setError("");setNotice("");try{const form=new FormData();form.append("upload",file);const response=await fetch("/api/journey/documents/import_cv/",{method:"POST",body:form});const data=await response.json().catch(()=>null);if(!response.ok)throw new Error(data?.detail||"The CV could not be imported.");setDocuments(ds=>[data,...ds]);setSelectedDoc(data.id);setActiveTab("documents");setNotice("Your CV was saved in Files and its selectable text was imported into an editable draft. Review every section.");}catch(e){setError(e instanceof Error?e.message:"The CV could not be imported.");}finally{setAttachmentBusy(false);}}
 function updateDocumentField(doc:Doc,sectionIndex:number,lineIndex:number,value:string){const sections=documentSections(doc.content);const lines=sections[sectionIndex].body.split("\n");const separator=lines[lineIndex].indexOf(":");const label=separator>=0?lines[lineIndex].slice(0,separator):"Details";lines[lineIndex]=label+": "+value;const content=sections.map((section,i)=>"## "+section.heading+"\n"+(i===sectionIndex?lines.join("\n"):section.body)).join("\n\n");setDocuments(ds=>ds.map(item=>item.id===doc.id?{...item,content}:item));}
 async function uploadDocumentAttachment(file:File,doc:Doc){if(file.size>5*1024*1024){setError("Files must be 5 MB or smaller.");return;}setAttachmentBusy(true);setError("");try{const form=new FormData();form.append("upload",file);const response=await fetch("/api/files",{method:"POST",body:form});const data=await response.json().catch(()=>null);if(!response.ok)throw new Error(data?.upload?.[0]||data?.detail||"The file could not be uploaded.");const attachment="## ATTACHED SOURCE FILE\nFilename: "+(data.original_name||file.name)+"\nFiles library: /files?file="+data.id;const content=doc.content.trim()+"\n\n"+attachment;const next={...doc,content};setDocuments(ds=>ds.map(item=>item.id===doc.id?next:item));if(!(await saveDocument(next)))throw new Error("The file is safely stored in Files, but the link could not be saved to this draft. Please save the draft again.");setNotice("The original file is stored in Files and linked to this draft.");}catch(e){setError(e instanceof Error?e.message:"The file could not be attached.");}finally{setAttachmentBusy(false);}}
 async function updateApplication(app:Application,status:string){if(status==="submitted"&&!window.confirm("Have you already submitted this application yourself through the institution’s official website? Only confirm if the submission is complete."))return;const r=await fetch("/api/journey/applications/"+app.id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({status})});if(!r.ok){setError("Application status could not be updated.");return;}await load();}
 async function clearOpportunityFilters(){setSearchTerm("");setCategoryFilter("all");setDestinationCountry("");setDestinationCity("");setFieldFilter("");setYearFilter("");setDurationFilter("");setFundingFilter("");setAwardBasisFilter("");setDeliveryFilter("");setCompensationFilter("");setFilterBusy(true);setError("");try{const response=await fetch("/api/journey/opportunities/matches",{cache:"no-store"});if(!response.ok)throw new Error("The opportunity catalogue could not be reloaded.");const data=await response.json();setMatches(data.matches||[]);}catch(e){setError(e instanceof Error?e.message:"The opportunity catalogue could not be reloaded.");}finally{setFilterBusy(false);}}
 async function applyOpportunityFilters(){
  setFilterBusy(true);setError("");setNotice("");
  try{
   const params=new URLSearchParams();
   if(categoryFilter!=="all")params.set("category",categoryFilter);
   if(searchTerm.trim())params.set("q",searchTerm.trim());
   if(destinationCountry.trim())params.set("country",placeAliases[normalizePlaceName(destinationCountry)]||destinationCountry.trim());
   if(destinationCity.trim())params.set("city",destinationCity.trim());
   if(fieldFilter.trim())params.set("field",fieldFilter.trim());
   if(yearFilter)params.set("year",yearFilter);
   if(durationFilter)params.set("duration_months",durationFilter);
   if(fundingFilter)params.set("funding",fundingFilter);
   if(awardBasisFilter)params.set("award_basis",awardBasisFilter);
   if(deliveryFilter)params.set("delivery",deliveryFilter);
   if(compensationFilter)params.set("compensation",compensationFilter);
   const response=await fetch("/api/journey/opportunities/matches?"+params.toString(),{cache:"no-store"});
   const data=await response.json();
   if(!response.ok)throw new Error(data.detail||"Opportunity search failed.");
   setMatches(data.matches||[]);
   if(data.detail)setNotice(data.detail);
  }catch(e){setError(e instanceof Error?e.message:"Opportunity search failed.");}
  finally{setFilterBusy(false);}
 }
 const currentDoc=documents.find(d=>d.id===selectedDoc);
 if(loading)return <main className="dashboard-content"><p>Loading your student journey…</p></main>;
 return <div className="workspace-app">
  <aside className="sidebar"><Link className="brand" href="/">CampusFlow<span>.</span></Link><div className="sidebar-label">YOUR STUDENT JOURNEY</div><nav className="side-nav"><Link className="nav-link" href="/">⌂ Overview</Link><Link className="nav-link active" href="/journey">✦ Student Journey</Link><Link className="nav-link" href="/projects">◷ Projects</Link><Link className="nav-link" href="/files">▤ Files</Link><Link className="nav-link" href="/guide">? User guide</Link></nav><div className="sidebar-bottom"><div className="sidebar-label">YOUR NEXT STEP</div><p className="sidebar-caption">Complete your profile to make recommendations more relevant.</p></div></aside>
  <main className="main-content"><header className="topbar"><div><p className="topbar-kicker">CAMPUSFLOW · PERSONAL SPACE</p><p className="topbar-title">Student Journey</p></div><LogoutButton/></header>
   <div className="dashboard-content">
    <section className="welcome-section"><div><p className="eyebrow">FROM YOUR GOALS TO YOUR NEXT OPPORTUNITY</p><h1>Build your next<br/><span>step with purpose.</span></h1><p className="welcome-copy">Tell CampusFlow what you want to study, where you can go and what support you need. Your profile powers the match explanations and application tools below.</p></div><div className="welcome-aside"><span className="welcome-mark">cf.</span><span className="welcome-aside-caption">YOUR PROFILE<br/>YOUR PATH</span></div></section>
    {error?<p className="form-error" role="alert">{error}</p>:null}{notice?<p className="form-success" role="status">{notice}</p>:null}
    <div className="journey-module-grid" aria-label="Student Journey sections">{[{id:"profile",title:"My profile",description:"Your education, interests and goals."},{id:"matches",title:"Universities & opportunities",description:"Search institutions, internships and programmes."},{id:"saved",title:"Saved",description:"Your shortlist of opportunities."},{id:"applications",title:"My applications",description:"Follow your application progress."},{id:"documents",title:"CV & statements",description:"Prepare and organise your documents."}].map(item=><button type="button" key={item.id} className={activeTab===item.id?"journey-module-card active":"journey-module-card"} aria-pressed={activeTab===item.id} onClick={()=>setActiveTab(item.id)}><strong>{item.title}</strong><span>{item.description}</span><small>{activeTab===item.id?"Currently open":"Open section →"}</small></button>)}</div>
    {activeTab==="profile"?<section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">YOUR MATCHING PROFILE</p><h2>Tell us about yourself</h2><p>Only information you provide is used. You can update it at any time.</p></div></div><form className="journey-profile-form" onSubmit={saveProfile}>
     <label>Display name<input value={profile.display_name} onChange={e=>setField("display_name",e.target.value)}/></label><label>School / institution<input value={profile.school_name} onChange={e=>setField("school_name",e.target.value)}/></label><label>Contact email<input type="email" value={profile.contact_email} onChange={e=>setField("contact_email",e.target.value)}/></label><label>Phone<input value={profile.phone} onChange={e=>setField("phone",e.target.value)}/></label><label>Portfolio URL<input value={profile.portfolio_url} onChange={e=>setField("portfolio_url",e.target.value)}/></label><label>Country of residence<input value={profile.country_of_residence} onChange={e=>setField("country_of_residence",e.target.value)} placeholder="e.g. Senegal"/></label><label>Nationality<input value={profile.nationality} onChange={e=>setField("nationality",e.target.value)} placeholder="e.g. Senegalese"/></label><label>Current education level<select value={profile.education_level} onChange={e=>setField("education_level",e.target.value)}><option value="high_school">High school</option><option value="undergraduate">Undergraduate</option><option value="graduate">Graduate</option><option value="other">Other</option></select></label><label>School-leaving qualification<input value={profile.qualification_name} onChange={e=>setField("qualification_name",e.target.value)} placeholder="e.g. Senegalese Baccalauréat"/></label><label>Overall grade<input type="number" step="0.01" value={profile.overall_grade??""} onChange={e=>setField("overall_grade",e.target.value)}/></label><label>Grade scale<input type="number" step="0.01" value={profile.grade_scale??""} onChange={e=>setField("grade_scale",e.target.value)}/></label><label>Age<input type="number" min="13" max="100" value={profile.age??""} onChange={e=>setField("age",e.target.value?Number(e.target.value):null)}/></label><label>Expected graduation year<input type="number" value={profile.graduation_year??""} onChange={e=>setField("graduation_year",e.target.value?Number(e.target.value):null)}/></label>
     <label>Fields of interest <small>Separate with commas</small><textarea value={profile.fields_of_interest.join(", ")} onChange={e=>listField("fields_of_interest",e.target.value)} placeholder="Business, engineering, climate…"/></label><label>Preferred countries <small>Separate with commas</small><textarea value={profile.preferred_countries.join(", ")} onChange={e=>listField("preferred_countries",e.target.value)} placeholder="Singapore, China, Canada…"/></label><label>Languages and proficiency <small>Example: English B2, French C1</small><textarea value={profile.languages.join(", ")} onChange={e=>listField("languages",e.target.value)} placeholder="English B2, French C1…"/></label><label>Skills<textarea value={profile.skills.join(", ")} onChange={e=>listField("skills",e.target.value)} placeholder="Research, writing, teamwork…"/></label><label>Experiences and projects <small>Use one entry per line</small><textarea value={profile.experiences.join("\n")} onChange={e=>listField("experiences",e.target.value)} placeholder="Projects, volunteering, work experience…"/></label><label>Achievements<textarea value={profile.achievements.join(", ")} onChange={e=>listField("achievements",e.target.value)}/></label><label>Academic results <small>List subjects and grades, e.g. Mathematics 17/20</small><textarea value={profile.academic_results.join(", ")} onChange={e=>listField("academic_results",e.target.value)}/></label><label>Test scores <small>IELTS, TOEFL, Duolingo English Test, etc.</small><textarea value={profile.test_scores.join(", ")} onChange={e=>listField("test_scores",e.target.value)}/></label><label>Preferred study language<input value={profile.preferred_study_language} onChange={e=>setField("preferred_study_language",e.target.value)}/></label><label>Annual budget (amount)<input type="number" min="0" value={profile.annual_budget??""} onChange={e=>setField("annual_budget",e.target.value)}/></label><label>Currency<input value={profile.currency} onChange={e=>setField("currency",e.target.value.toUpperCase())}/></label><label>Preferred start year<input type="number" value={profile.preferred_start_year??""} onChange={e=>setField("preferred_start_year",e.target.value?Number(e.target.value):null)}/></label><label className="journey-check"><input type="checkbox" checked={profile.funding_needed} onChange={e=>setField("funding_needed",e.target.checked)}/> I need a scholarship or financial support</label><div className="journey-form-actions"><button className="primary-button" disabled={saving}>{saving?"Saving…":"Save profile and refresh matches"}</button></div>
    </form></section>:null}
    {activeTab==="matches"?<section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">MATCHED TO YOUR PROFILE</p><h2>Opportunities worth exploring</h2><p>Ranked using published criteria, with explanations and missing information.</p></div><div className="journey-search-filters"><label>What are you looking for?<input value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} placeholder="Research internship, business degree…"/></label><label>Opportunity type<select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">All types</option><option value="university">University programmes</option><option value="internship">Internships</option><option value="scholarship">Scholarships</option><option value="summer_program">Summer programmes</option><option value="competition">Competitions</option><option value="volunteer">Volunteering</option></select></label><label>Country<input list="journey-country-options" value={destinationCountry} onChange={e=>{setDestinationCountry(e.target.value);setDestinationCity("");}} placeholder="Type or choose any country" autoComplete="off"/><datalist id="journey-country-options">{countryOptions.map(value=><option key={value} value={value}/>)}</datalist><small>Countries are listed A–Z. Type a country name to find it quickly.</small></label><label>City<input list="journey-city-options" value={destinationCity} onChange={e=>setDestinationCity(e.target.value)} placeholder={destinationCountry?"Type or choose a city":"Choose a country first"} autoComplete="off" disabled={!destinationCountry.trim()}/><datalist id="journey-city-options">{citySuggestionsFor(destinationCountry,catalogCitiesByCountry).map(value=><option key={value} value={value}/>)}</datalist><small>Suggestions update with your country. You can also type any city yourself.</small></label><label>Field / subject<input value={fieldFilter} onChange={e=>setFieldFilter(e.target.value)} placeholder="Business, climate, AI…"/></label><label>Opportunity year<input type="number" min="2026" max="2100" value={yearFilter} onChange={e=>setYearFilter(e.target.value)} placeholder="Any year"/></label><label>Duration (months)<input type="number" min="1" max="120" value={durationFilter} onChange={e=>setDurationFilter(e.target.value)} placeholder="Any duration"/></label><label>Funding<select value={fundingFilter} onChange={e=>setFundingFilter(e.target.value)}><option value="">Any funding</option><option value="full">Fully funded</option><option value="partial">Partially funded</option><option value="none">Unfunded</option><option value="unknown">Not specified</option></select></label><label>Scholarship basis<select value={awardBasisFilter} onChange={e=>setAwardBasisFilter(e.target.value)}><option value="">Any scholarship type</option><option value="need_based">Need-based</option><option value="merit_based">Merit-based</option><option value="need_and_merit">Need and merit</option><option value="automatic">Automatic consideration</option><option value="other">Other</option><option value="unknown">Not specified</option></select></label><label>Format<select value={deliveryFilter} onChange={e=>setDeliveryFilter(e.target.value)}><option value="">Any format</option><option value="in_person">In person</option><option value="online">Online / remote</option><option value="hybrid">Hybrid</option></select></label><label>Pay / expenses<select value={compensationFilter} onChange={e=>setCompensationFilter(e.target.value)}><option value="">Any arrangement</option><option value="paid">Paid role</option><option value="stipend">Stipend</option><option value="expenses_covered">Expenses covered</option><option value="tuition_waiver">Tuition fee waiver</option><option value="unpaid">Unpaid</option><option value="unknown">Not specified</option></select></label><div className="journey-search-actions"><button className="primary-button" type="button" onClick={()=>void applyOpportunityFilters()} disabled={filterBusy}>{filterBusy?"Searching…":"Search opportunities"}</button><button className="secondary-button" type="button" onClick={()=>void clearOpportunityFilters()}>Clear filters</button><button className="secondary-button" type="button" onClick={()=>setActiveTab("profile")}>Edit matching profile</button></div></div></div>
     {matches.length===0?<div className="journey-empty"><h3>No opportunities match this search.</h3><p>Try a different university name, keyword, country, city or opportunity type. You can also clear the filters to browse the full catalogue.</p><button type="button" className="secondary-button" onClick={()=>void clearOpportunityFilters()}>Clear search and show all</button></div>:<div className="journey-results-count">{matches.filter(({opportunity})=>categoryFilter==="all"||opportunity.category===categoryFilter).length} results · select a card to view the full information</div><div className="journey-opportunity-grid">{matches.filter(({opportunity})=>categoryFilter==="all"||opportunity.category===categoryFilter).map(({opportunity:o,match:m})=><article className="journey-opportunity-card journey-opportunity-card-compact" key={o.id}><div className="journey-card-top"><span className="journey-category">{o.category==="volunteer"?"Volunteer opportunity":o.category.replaceAll("_"," ")}</span><span className={m.eligibility==="likely_eligible"?"match-good":m.eligibility==="ineligible"?"match-bad":"match-review"}>{m.eligibility.replaceAll("_"," ")}</span></div><h3><Link href={"/journey/opportunities/"+o.id}>{o.title}</Link></h3><p className="journey-org">{o.organization} · {[o.city,o.country].filter(Boolean).join(", ")||"Location not specified"}</p><p className="journey-card-summary">{o.summary}</p><div className="journey-card-meta">{o.program_year?<span>{o.program_year}</span>:null}{o.deadline?<span>Deadline: {o.deadline}</span>:null}{o.funding==="full"?<span>Fully funded</span>:o.funding==="partial"?<span>Partial funding</span>:null}</div><p className="journey-source">{o.verification_status==="institution_confirmed"||o.verification_status==="partner_confirmed"?"Institution-confirmed information":o.verification_status==="public_source"?"Official public source checked · no institutional endorsement":"Not verified yet"}</p><div className="journey-card-actions"><Link href={"/journey/opportunities/"+o.id}>View information →</Link><button type="button" onClick={()=>saveOpportunity(o.id)}>Save</button><button type="button" onClick={()=>trackApplication(o.id)}>Track</button></div><small>{m.score}% profile relevance · not admission probability</small></article>)}</div>}{matches.length>0&&matches.filter(({opportunity})=>categoryFilter==="all"||opportunity.category===categoryFilter).length===0?<div className="journey-empty"><h3>No listings in this category yet.</h3><p>We are adding verified opportunities as official eligibility and deadline information is confirmed.</p></div>:null}
    </section>:null}
    {activeTab==="saved"?<section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">YOUR SHORTLIST</p><h2>Saved opportunities</h2><p>Keep promising options together while you compare them.</p></div></div>{saved.length===0?<div className="journey-empty"><h3>No saved opportunities yet.</h3><p>Save an opportunity from Find opportunities to build your shortlist.</p><button className="secondary-button" onClick={()=>setActiveTab("matches")}>Find opportunities</button></div>:<div className="journey-app-list">{saved.map(item=><article key={item.id}><div><h3>{item.opportunity_detail.title}</h3><p>{item.opportunity_detail.organization} · {item.opportunity_detail.country}</p></div><a href={item.opportunity_detail.official_url} target="_blank" rel="noreferrer">Official details ↗</a><button className="secondary-button" onClick={()=>removeSaved(item.id)}>Remove</button><button className="primary-button" onClick={()=>trackApplication(item.opportunity_detail.id)}>Track application</button></article>)}</div>}</section>:null}
    {activeTab==="applications"?<section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">YOUR APPLICATION PIPELINE</p><h2>Applications</h2><p>Track your progress. You remain responsible for every answer and for submitting the application through the institution’s official channel.</p></div></div><div className="journey-disclaimer"><strong>Candidate-led applications:</strong> CampusFlow helps you prepare and organize. It does not fill in personal answers for you or submit applications. Questions about your motivations, experiences, choices and personal circumstances must be answered and approved by you. Mark an application as “submitted” only after you have submitted it yourself on the official website.</div>{applications.length===0?<div className="journey-empty"><h3>No applications tracked yet.</h3><p>When you find an opportunity that interests you, select “Track application” to add it here.</p><button className="secondary-button" onClick={()=>setActiveTab("matches")}>Explore opportunities</button></div>:<div className="journey-app-list">{applications.map(a=><article key={a.id}><div><h3>{a.opportunity_detail.title}</h3><p>{a.opportunity_detail.organization} · {a.opportunity_detail.category}</p></div><label>Status<select value={a.status} onChange={e=>updateApplication(a,e.target.value)}>{["saved","preparing","submitted","interview","accepted","rejected","withdrawn"].map(s=><option key={s} value={s}>{s.replace("_"," ")}</option>)}</select></label><span>{a.personal_deadline||a.opportunity_detail.deadline||"No deadline set"}</span></article>)}</div>}</section>:null}
    {activeTab==="documents"?<section className="dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">APPLICATION DOCUMENTS</p><h2>CV & personal statements</h2><p>Create an editable starting draft from your profile. Nothing is submitted automatically.</p></div></div><div className="journey-doc-actions"><button onClick={()=>createDocument("cv")}>Create CV draft</button><label className="secondary-button journey-import-cv-button">{attachmentBusy?"Importing CV…":"Import existing CV"}<input type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" disabled={attachmentBusy} onChange={e=>{const file=e.target.files?.[0];if(file)void importExistingCv(file);e.currentTarget.value="";}}/></label><button onClick={()=>createDocument("personal_statement")}>Create personal statement draft</button><button onClick={()=>createDocument("essay")}>Create essay outline</button></div>{documents.length===0?<p className="journey-empty">Your drafts will appear here. Complete your profile first so the templates can reuse your own information.</p>:<div className="journey-doc-layout"><div className="journey-doc-list">{documents.map(d=><button key={d.id} className={selectedDoc===d.id?"selected":""} onClick={()=>setSelectedDoc(d.id)}>{d.title}<small>{d.kind.replace("_"," ")}</small></button>)}</div>{currentDoc?<div className="journey-doc-editor"><label className="journey-doc-title-field">Document title<input aria-label="Document title" value={currentDoc.title} onChange={e=>setDocuments(ds=>ds.map(d=>d.id===currentDoc.id?{...d,title:e.target.value}:d))}/></label><div className="journey-attachment-row"><label className="secondary-button journey-attachment-button">{attachmentBusy?"Uploading…":"Attach an existing file"}<input type="file" accept=".pdf,.doc,.docx,.txt,.rtf" disabled={attachmentBusy} onChange={e=>{const file=e.target.files?.[0];if(file)void uploadDocumentAttachment(file,currentDoc);e.currentTarget.value="";}}/></label><span>PDF, DOC/DOCX, TXT or RTF · max 5 MB · stored in Files</span></div>{(()=>{const match=/Files library: (\/files\?file=\d+)/.exec(currentDoc.content);return match?<p className="journey-attached-file">Attached source: <a href={match[1]}>Open file in Files ↗</a></p>:null;})()}<div className="journey-structured-fields">{documentSections(currentDoc.content).map((section,index)=><label className="journey-doc-section" key={index}><span>{section.heading}</span>{currentDoc.kind==="cv"&&!["PROFESSIONAL PROFILE","IMPORTED CV CONTENT — REVIEW AND ORGANISE","ATTACHED SOURCE FILE","REFERENCES"].includes(section.heading)?<div className="journey-doc-field-grid">{section.body.split("\n").map((line,fieldIndex)=>{const separator=line.indexOf(":");const fieldLabel=separator>=0?line.slice(0,separator):section.heading==="EXPERIENCE & PROJECTS"||section.heading==="ACHIEVEMENTS & ACTIVITIES"?"Experience / achievement":"Details";const fieldValue=separator>=0?line.slice(separator+1).trimStart():line;const inputType=fieldLabel.toLowerCase().includes("email")?"email":fieldLabel.toLowerCase().includes("phone")?"tel":fieldLabel.toLowerCase().includes("portfolio")?"url":"text";const longField=section.heading==="EXPERIENCE & PROJECTS"||section.heading==="ACHIEVEMENTS & ACTIVITIES";return <label className={longField?"journey-doc-field-long":""} key={fieldIndex}><span>{fieldLabel} {fieldIndex+1}</span>{longField?<textarea rows={3} value={fieldValue} onChange={e=>updateDocumentField(currentDoc,index,fieldIndex,e.target.value)}/>:<input type={inputType} value={fieldValue} onChange={e=>updateDocumentField(currentDoc,index,fieldIndex,e.target.value)}/>}</label>;})}</div>:<textarea rows={Math.max(5,Math.min(10,section.body.split("\n").length+3))} aria-label={section.heading} value={section.body} onChange={e=>updateDocumentSection(currentDoc,index,e.target.value)}/>}</label>)}</div><div className="journey-doc-export-actions"><button className="primary-button" onClick={()=>void saveDocument(currentDoc)}>Save draft</button><button type="button" onClick={()=>void exportDocument(currentDoc,"docx")}>Download DOCX</button><button type="button" onClick={()=>void exportDocument(currentDoc,"pdf")}>Download PDF</button></div></div>:<p>Select a document to edit.</p>}</div>}<p className="journey-disclaimer">These are editable writing templates, not completed applications or AI-generated claims. You must supply the personal answers only you can give, verify every detail, use your own voice and tailor each statement to the institution or programme. CampusFlow never submits the document or application for you.</p></section>:null}
   </div>
  </main>
 </div>;
}
