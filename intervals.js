'use strict';
(()=>{
const $=id=>document.getElementById(id);
const HOST='https://intervals.icu', REDIRECT='https://d4rk3ag1e.github.io/mon-renforcement/';
const START='2026-12-31T06:42:00Z', OLDEST='2026-12-31';
const KEY='renforcement.icu.readonly.v1', FLOW='renforcement.icu.pkce.v1', CLIENT='renforcement.icu.client.v1';
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const del=k=>{try{localStorage.removeItem(k)}catch{}};
const status=t=>{$('icu-status').textContent=t};
let conn=read(KEY), generation=0, busy=false, lastFetch=0, runs=[];
const validClient=v=>typeof v==='string'&&/^[\w.-]{1,128}$/.test(v);
if(!conn||typeof conn.token!=='string'||!conn.token||!validClient(conn.client))conn=null;
const fmt=(n,d=0)=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:d});
const num=v=>v===null||v===''||v===undefined?null:Number.isFinite(+v)&&+v>=0?+v:null;
const duration=s=>s===null?'durée inconnue':(s>=3600?Math.floor(s/3600)+' h ':'')+Math.floor(s%3600/60)+' min';
const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
const random=()=>b64url(crypto.getRandomValues(new Uint8Array(32)));
function normalize(data){
 if(!Array.isArray(data))throw new Error('Données inattendues');
 const seen=new Set(),list=[];
 for(const a of data){
  if(!a||a.source!=='SUUNTO'||!['Run','TrailRun','VirtualRun'].includes(a.type)||a.deleted===true)continue;
  const utc=Date.parse(a.start_date||'');
  // If UTC is absent, fail closed for the cutoff day rather than importing an old run.
  if(!Number.isFinite(utc)||utc<Date.parse(START)||utc>Date.now())continue;
  const id=String(a.id||'');if(!/^i?\d+$/.test(id)||seen.has(id))continue;seen.add(id);
  const local=typeof a.start_date_local==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(a.start_date_local)?a.start_date_local.slice(0,10):new Date(utc).toISOString().slice(0,10);
  list.push({id,date:local,utc,name:typeof a.name==='string'?a.name.slice(0,160):'Course',km:num(a.icu_distance??a.distance),elevation:num(a.total_elevation_gain),seconds:num(a.moving_time??a.elapsed_time)});
 }
 return list.sort((a,b)=>b.utc-a.utc);
}
function display(){
 $('icu-setup').hidden=!!conn;$('icu-controls').hidden=!conn;
 const list=$('icu-runs');list.replaceChildren();$('icu-stats').textContent='';
 if(!conn)return;
 if(!runs.length){const p=document.createElement('p');p.className='backup-copy';p.textContent='Aucune nouvelle course à afficher.';list.append(p);return}
 const km=runs.reduce((v,r)=>v+(r.km??0),0)/1000, elev=runs.reduce((v,r)=>v+(r.elevation??0),0);
 $('icu-stats').textContent=runs.length+' sortie'+(runs.length>1?'s':'')+' · '+fmt(km,1)+' km · '+fmt(elev)+' m D+';
 for(const r of runs){
  const row=document.createElement('div');row.className='week-note';
  const date=document.createElement('small');date.textContent=r.date.split('-').reverse().join('/');
  const title=document.createElement('strong');title.textContent=r.name;
  const detail=document.createElement('p');detail.textContent=[r.km===null?'distance inconnue':fmt(r.km/1000,2)+' km',r.elevation===null?'D+ inconnu':fmt(r.elevation)+' m D+',duration(r.seconds)].join(' · ');
  const a=document.createElement('a');a.textContent='Voir dans Intervals.icu';a.href=HOST+'/activities/'+encodeURIComponent(r.id);a.target='_blank';a.rel='noopener noreferrer';
  row.append(date,document.createElement('br'),title,detail,a);list.append(row);
 }
}
async function request(path,opts={}){
 const response=await fetch(HOST+path,{cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',...opts});
 if(!response.ok){const e=new Error('HTTP '+response.status);e.code=response.status;throw e;}return response;
}
async function refresh(force=false){
 if(!conn||busy||(!force&&Date.now()-lastFetch<60000))return;
 if(!navigator.onLine){status('Hors connexion : synchronisation à la prochaine ouverture.');return}
 busy=true;lastFetch=Date.now();const runGen=generation,c=conn;status('Synchronisation Suunto…');
 try{
  const params=new URLSearchParams({oldest:OLDEST,fields:'id,start_date,start_date_local,type,source,name,icu_distance,distance,total_elevation_gain,moving_time,elapsed_time,deleted'});
  const data=await (await request('/api/v1/athlete/0/activities?'+params,{headers:{Authorization:'Bearer '+c.token,Accept:'application/json'}})).json();
  if(runGen!==generation||conn!==c)return;
  runs=normalize(data);display();status('Synchronisé à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+'.');
 }catch(e){if(runGen===generation){status(e.code===401||e.code===403?'Accès expiré ou révoqué. Déconnecte et reconnecte ton compte.':e.code===429?'Limite de synchronisation atteinte. Réessaie plus tard.':'Synchronisation impossible. Vérifie ta connexion Internet et Intervals.icu.');}}
 finally{busy=false}
}
async function authorize(e){
 e.preventDefault();const client=$('icu-client').value.trim();
 if(!validClient(client)){status('Saisis le Client ID public de ton application Intervals.icu.');return}
 if(!navigator.onLine){status('Connexion Internet requise.');return}
 if(!crypto.subtle){status('Autorisation disponible uniquement sur HTTPS.');return}
 const verifier=random(),state=random();
 const challenge=b64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 if(!put(FLOW,{client,verifier,state,created:Date.now()})||!put(CLIENT,client)){status('Stockage local indisponible : autorisation annulée.');return}
 const p=new URLSearchParams({client_id:client,redirect_uri:REDIRECT,scope:'ACTIVITY:READ',state,code_challenge:challenge,code_challenge_method:'S256',response_type:'code'});
 location.assign(HOST+'/oauth/authorize?'+p);
}
async function callback(){
 const q=new URLSearchParams(location.search);
 if(!q.has('code')&&!q.has('error'))return false;
 const code=q.get('code'),state=q.get('state'),flow=read(FLOW);
 // Remove codes immediately from the address bar; never write credentials to logs.
 history.replaceState(null,'',REDIRECT);del(FLOW);
 document.querySelector('[data-tab="tracking"]')?.click();
 if(q.has('error')){status('Autorisation refusée ou annulée. Réessaie si tu le souhaites.');return true}
 if(!flow||state!==flow.state||!validClient(flow.client)||typeof flow.verifier!=='string'||Date.now()-flow.created>600000||!code){status('Autorisation expirée ou ouverte dans un autre navigateur. Recommence depuis la même fenêtre.');return true}
 try{
  status('Connexion à Intervals.icu…');
  const body=new URLSearchParams({client_id:flow.client,code,code_verifier:flow.verifier,redirect_uri:REDIRECT});
  const data=await(await request('/api/oauth/token',{method:'POST',body})).json();
  const scopes=String(data.scope||'').split(/[\s,]+/).filter(Boolean);
  if(data.token_type?.toLowerCase()!=='bearer'||typeof data.access_token!=='string'||!data.access_token||scopes.length!==1||scopes[0]!=='ACTIVITY:READ'){
   // An unexpected or broader token is not saved or used.
   if(typeof data.access_token==='string'&&data.access_token)try{await request('/api/v1/disconnect-app',{method:'DELETE',headers:{Authorization:'Bearer '+data.access_token}})}catch{}
   status('Autorisation différente de la lecture seule : connexion annulée.');return true
  }
  const candidate={client:flow.client,token:data.access_token};
  if(!put(KEY,candidate)){try{await request('/api/v1/disconnect-app',{method:'DELETE',headers:{Authorization:'Bearer '+candidate.token}})}catch{} status('Impossible de conserver la connexion sur cet appareil.');return true}
  generation++;conn=candidate;display();await refresh(true);
 }catch(e){status('Connexion non validée. Vérifie que ton application Intervals.icu est approuvée et que le Client ID est correct.')}
 return true;
}
async function disconnect(){
 if(!conn)return;const c=conn;generation++;conn=null;runs=[];del(KEY);del(FLOW);display();status('Déconnexion…');
 try{await request('/api/v1/disconnect-app',{method:'DELETE',headers:{Authorization:'Bearer '+c.token}});status('Compte déconnecté et autorisation révoquée.')}
 catch{status('Compte effacé de cet appareil. Pour révoquer l’accès, retire Mon renforcement dans Paramètres → Applications sur Intervals.icu.')}
}
$('icu-setup').addEventListener('submit',e=>authorize(e).catch(()=>status('Autorisation impossible. Réessaie.')));
$('icu-refresh').addEventListener('click',()=>refresh(true));$('icu-disconnect').addEventListener('click',disconnect);
const saved=read(CLIENT);if(validClient(saved))$('icu-client').value=saved;
display();status(conn?'Connexion enregistrée sur cet appareil.':'Connecte ton compte pour afficher les nouvelles sorties.');
callback().then(handled=>{if(!handled&&conn)refresh()});
window.addEventListener('pageshow',()=>refresh());window.addEventListener('online',()=>refresh(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
document.querySelector('[data-tab="tracking"]')?.addEventListener('click',()=>refresh());
})();
