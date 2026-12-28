'use strict';
const Plan=(()=>{
const $=id=>document.getElementById(id);
const readJSON=(k,fb)=>{try{return JSON.parse(localStorage.getItem(k))??fb}catch{return fb}};
const persist=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
let logs=readJSON('renforcement.logs.v3',{}),rugby=readJSON('renforcement.rugby.v3',{}),luchon=readJSON('renforcement.luchon.v3','wait');
if(!logs||Array.isArray(logs)||typeof logs!=='object')logs={};if(!rugby||Array.isArray(rugby)||typeof rugby!=='object')rugby={};
if(!['wait','yes','no'].includes(luchon))luchon='wait';
const data=[
['Reprise','40 min EF','10–12 km · 250 m D+','Reprends progressivement, même si tu te sens bien.'],
['Reprise','45 min EF','13 km · 350 m D+','Reste à l’aisance respiratoire.'],
['Endurance','45 min vallonné','14–15 km · 400 m D+','Marche dans les montées raides.'],
['Allégée','35 min EF','10–11 km · 200 m D+','Réduis la charge pour assimiler.'],
['Côtes','5 × 2 min en côte','15–16 km · 450 m D+','Côtes uniquement si le rugby n’a pas généré de fatigue importante.'],
['Endurance','50 min EF','17 km · 500 m D+','Teste le matériel et le ravitaillement.'],
['Côtes','6 × 2 min en côte','18–19 km · 550 m D+','Côtes maîtrisées, sans sprint.'],
['Allégée','40 min EF','12–13 km · 300 m D+','Priorité à la récupération.'],
['Spécifique 28 km','50 min vallonné','20 km · 600 m D+','Enchaîne montées et descentes à allure contrôlée.'],
['Spécifique 28 km','45 min EF','21–22 km · 700 m D+','Dernière sortie longue si tu as assimilé les précédentes.'],
['Affûtage','40 min EF','12 km · 250 m D+','Allège le volume et évite les contacts intenses.'],
['Course 28 km','25 min EF','Trail 28 km · 900 m D+','Dimanche 21 mars : objectif terminer en forme. Pas de rugby avec contact cette semaine.'],
['Récupération','Repos','Repos','Après le trail : marche douce, sommeil et récupération. Reprends seulement si tu es sans douleur.'],
['Reprise','20–30 min EF si récupéré','30–45 min facile si récupéré','Pas d’obligation de courir si la récupération est incomplète.'],
['Endurance','40 min EF','1h30 trail facile','Reprise progressive selon les sensations.'],
['Endurance','45 min EF','1h45 trail · vallonné','Teste tes apports et ton équipement.'],
['Week-end spécifique','2h trail facile','1h randonnée active','Deux jours consécutifs uniquement si tu es bien récupéré. Réduis le rugby.'],
['Allégée','35–40 min EF','1h15 trail facile','Assimilation du bloc précédent.'],
['Dénivelé','45 min vallonné','2h15 trail','Montées en marche active, descentes contrôlées.'],
['Week-end spécifique','2h30 trail','1h30 randonnée-course','Enchaînement conditionnel, pas d’effort intense au rugby.'],
['Dénivelé','45–50 min EF','2h30 trail','Choisis un terrain vallonné, sans chercher une allure rapide.'],
['Allégée','35–40 min EF','1h30 trail','Récupération avant le prochain bloc.'],
['Week-end spécifique','3h trail','2h randonnée-course','Uniquement si les précédents blocs sont bien tolérés. Allège fortement le rugby.'],
['Montagne','45 min EF','2h–2h30 trail vallonné','Travaille la technique et le matériel.'],
['Dernier bloc spécifique','3h30–4h trail','2h–3h randonnée-course','Bloc ambitieux et facultatif : seulement si préparé, sans douleurs, sans fatigue persistante et sans rugby intense.'],
['Affûtage','35 min EF','1h facile','Réduis la charge ; évite le rugby avec contact.'],
['Luchon','42 km · 2 600 m D+','45 km · 2 800 m D+','Les 3 et 4 juillet, si inscrit et prêt. Sinon repos ou sorties faciles. Aucun rugby avec contact cette semaine.']
];
const first=Date.UTC(2026,11,28),day=86400000;
function localDay(d=new Date()){return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function current(){return Math.max(0,Math.min(26,Math.floor((Date.parse(localDay()+'T00:00:00Z')-first)/(7*day))))}
let week=current();
const df=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'}),full=new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
const dateAt=(w,offset)=>new Date(first+day*(w*7+offset));
const span=w=>df.format(dateAt(w,0))+' – '+df.format(dateAt(w,6));
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stateLabel={done:'Réalisée',skipped:'Non réalisée',partial:'Partielle'};
const modeNames={morning:'Morning Routine',legs:'Renforcement jambes',mobility:'Mobilité douce'};
function sessions(w){
 const d=data[w],r=rugby[w]||'two',specific=[16,19,22,24,26].includes(w);
 let a=d[1],b=d[2],dayA=specific?5:2,dayB=specific||r==='match-thu'?6:5;
 if(w===11)dayB=6;
 if(w===26&&luchon==='no'){a='Repos ou 30 min EF';b='Repos ou 45 min EF';dayA=2;dayB=5}
 if((r==='two'||r.startsWith('match'))&&a.includes('×'))a='45 min EF (côtes si rugby léger)';
 if(r==='match-mon'&&w!==11&&w!==26&&!specific&&!a.includes('Repos'))a='Footing facile · '+(w>12?'30–40':'30–45')+' min';
 const isRest=w===12;
 return [{id:'w'+(w+1)+'-1',day:dayA,title:a,rest:isRest},{id:'w'+(w+1)+'-2',day:dayB,title:b,rest:isRest}];
}
function advice(w,r){
 if(w===11||w>=25)return 'Affûtage : évite le contact et privilégie la récupération.';
 if([16,19,22,24].includes(w))return 'Week-end spécifique : allège ou saute le rugby si nécessaire. Si tu es fatigué, fais une seule sortie facile.';
 if(r==='two')return 'Deux séances de rugby : conserve des courses faciles ; pas de fractionné intense.';
 if(r==='match-mon')return 'Après le match : footing facile seulement si tu as récupéré.';
 if(r==='match-thu')return 'Décale la sortie longue au dimanche si besoin. Repos si douleurs ou fatigue.';
 if(r==='one')return 'Une séance de rugby : côtes possibles seulement si tu es frais.';
 return 'Sans rugby : suis le plan sans chercher à rattraper une séance manquée.';
}
function logCard(s,i){
 const entry=logs[s.id],status=entry?stateLabel[entry.status]:'À faire';
 if(s.rest)return '<article class="run-card"><span class="run-day">'+clean(full.format(dateAt(week,s.day)))+'</span><h3 class="run-title">Repos</h3><p class="run-detail">Pas de course prévue.</p></article>';
 return '<article class="run-card"><div class="run-top"><span class="run-day">'+clean(full.format(dateAt(week,s.day)))+'</span><span class="run-status '+clean(entry?.status||'')+'">'+clean(status)+'</span></div><h3 class="run-title">'+clean(s.title)+'</h3><p class="run-detail">'+(i===0&&s.title.includes('×')?'15 min échauffement · récupération facile en descente · 10 min retour au calme.':'EF = endurance fondamentale, aisance respiratoire.')+'</p>'+
 (entry?'<p class="run-detail">'+clean(summary(entry))+'</p>':'')+
 '<button class="log-toggle" type="button" data-edit="'+s.id+'">'+(entry?'Modifier le bilan':'Enregistrer ma séance')+'</button>'+
 '<form class="log-form" id="form-'+s.id+'" hidden data-run="'+s.id+'"><label>État<select name="status"><option value="done" '+(entry?.status==='done'?'selected':'')+'>Réalisée</option><option value="partial" '+(entry?.status==='partial'?'selected':'')+'>Partielle</option><option value="skipped" '+(entry?.status==='skipped'?'selected':'')+'>Non réalisée</option></select></label><label>Date réelle<input name="date" type="date" required value="'+clean(entry?.date??dateAt(week,s.day).toISOString().slice(0,10))+'"></label>'+
 '<div class="form-grid"><label>Distance (km)<input name="km" type="number" step="0.1" min="0" max="200" inputmode="decimal" value="'+clean(entry?.km??'')+'" placeholder="—"></label><label>D+ (m)<input name="dplus" type="number" step="1" min="0" max="20000" inputmode="numeric" value="'+clean(entry?.dplus??'')+'" placeholder="—"></label><label>Durée (min)<input name="minutes" type="number" step="1" min="0" max="2880" inputmode="numeric" value="'+clean(entry?.minutes??'')+'" placeholder="—"></label></div>'+
 '<label>Fatigue ressentie<select name="fatigue"><option value="">Non renseignée</option>'+[1,2,3,4,5].map(x=>'<option value="'+x+'" '+(entry?.fatigue===x?'selected':'')+'>'+x+' / 5'+(x===1?' · Très frais':x===5?' · Très fatigué':'')+'</option>').join('')+'</select></label><label>Notes<textarea name="notes" rows="2" maxlength="400" placeholder="Sensations, terrain, récupération…">'+clean(entry?.notes??'')+'</textarea></label><div class="form-actions"><button type="button" data-cancel="'+s.id+'">Annuler</button><button type="submit" class="save-btn">Enregistrer</button></div></form></article>';
}
function summary(e){return [e.km!=null?e.km+' km':'',e.dplus!=null?e.dplus+' m D+':'',e.minutes!=null?e.minutes+' min':'',e.fatigue?'Fatigue '+e.fatigue+'/5':''].filter(Boolean).join(' · ')||'Aucune mesure renseignée'}
function saveLog(id,entry){logs[id]=entry;if(!persist('renforcement.logs.v3',logs))alert('Stockage indisponible : les données ne seront pas conservées après fermeture.');renderTracking()}
function render(){
 const r=rugby[week]||'two';
 $('week-select').value=String(week);$('week-prev').disabled=week===0;$('week-next').disabled=week===26;
 $('week-phase').textContent=data[week][0]+(week>=14?' · Objectif Luchon':'');
 $('week-note').textContent=(week>=14&&luchon==='wait'?'Sous réserve d’inscription à Luchon. ':week>=14&&luchon==='no'?'Luchon non confirmé : utilise ce plan uniquement comme repère, sans obligation de blocs longs. ':'')+data[week][3];
 $('rugby-load').value=r;$('rugby-advice').textContent=advice(week,r);$('luchon-status').value=luchon;
 $('planned-runs').innerHTML=sessions(week).map(logCard).join('');
 $('week-extra-text').textContent=[11,25,26].includes(week)?'Mobilité douce et récupération. Évite les contacts.':'Lundi / jeudi : rugby selon ta semaine. Les matins : routine, jambes si bien récupéré, ou mobilité douce. Garde des jours sans effort intense.';
 $('planned-runs').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const f=$('form-'+b.dataset.edit);f.hidden=!f.hidden});
 $('planned-runs').querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>{$('form-'+b.dataset.cancel).hidden=true});
 $('planned-runs').querySelectorAll('form').forEach(f=>f.onsubmit=e=>{
   e.preventDefault();const v=new FormData(f),s=sessions(week).find(x=>x.id===f.dataset.run);
   const number=k=>v.get(k)===''?null:Number(v.get(k));const status=v.get('status');
   const entry={type:'run',date:String(v.get('date')||dateAt(week,s.day).toISOString().slice(0,10)),loggedAt:Date.now(),title:s.title,status,km:status==='skipped'?null:number('km'),dplus:status==='skipped'?null:number('dplus'),minutes:status==='skipped'?null:number('minutes'),fatigue:status==='skipped'?null:number('fatigue'),notes:String(v.get('notes')).slice(0,400)};
   saveLog(s.id,entry);render();
 });
}
function recordRoutine(mode,minutes,partial){
 const id='routine-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
 saveLog(id,{type:'routine',date:localDay(),loggedAt:Date.now(),title:modeNames[mode],status:partial?'partial':'done',minutes});
}
function renderTracking(){
 const data=Object.entries(logs).filter(([,e])=>e&&e.title).sort((a,b)=>(b[1].loggedAt||0)-(a[1].loggedAt||0));
 const runs=data.filter(([,e])=>e.type==='run'&&e.status!=='skipped'),routines=data.filter(([,e])=>e.type==='routine');
 const sum=k=>runs.reduce((a,[,e])=>a+(Number(e[k])||0),0);
 const digits=n=>Number(n.toFixed(1)).toLocaleString('fr-FR');
 $('metrics').innerHTML=[['Sorties réalisées',String(runs.length)],['Kilomètres enregistrés',digits(sum('km'))+' km'],['Dénivelé enregistré',digits(sum('dplus'))+' m'],['Routines réalisées',String(routines.length)]].map(([label,value])=>'<div class="metric"><span>'+label+'</span><strong>'+value+'</strong></div>').join('');
 $('activity-log').innerHTML=data.length?data.slice(0,40).map(([id,e])=>'<div class="log-row"><div><span class="run-day">'+clean(e.date)+'</span><strong>'+clean(e.title)+'</strong><p>'+clean(stateLabel[e.status]||'')+' · '+clean(summary(e))+'</p>'+(e.notes?'<p>'+clean(e.notes)+'</p>':'')+'</div><button data-delete="'+clean(id)+'" aria-label="Supprimer la séance">Supprimer</button></div>').join(''):'<p class="empty">Tu n’as encore rien enregistré. Termine une routine ou ajoute le bilan d’une sortie dans l’onglet Trail.</p>';
 $('activity-log').querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{if(confirm('Supprimer ce bilan ?')){delete logs[b.dataset.delete];persist('renforcement.logs.v3',logs);renderTracking();render()}});
}
function exportData(){
 const q=v=>{let s=String(v??'');if(/^[=+@\-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const rows=[['date','type','séance','état','km','D+ (m)','durée (min)','fatigue /5','notes'],...Object.values(logs).map(e=>[e.date,e.type,e.title,stateLabel[e.status],e.km,e.dplus,e.minutes,e.fatigue,e.notes])];
 const blob=new Blob(['\ufeff'+rows.map(r=>r.map(q).join(';')).join('\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='suivi-entrainement.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
$('week-select').innerHTML=data.map((_,i)=>'<option value="'+i+'">S'+(i+1)+' · '+span(i)+'</option>').join('');
$('week-select').onchange=e=>{week=Number(e.target.value);render()};
$('week-prev').onclick=()=>{if(week>0){week--;render()}};
$('week-next').onclick=()=>{if(week<26){week++;render()}};
$('current-week').onclick=()=>{week=current();render()};
$('rugby-load').onchange=e=>{rugby[week]=e.target.value;persist('renforcement.rugby.v3',rugby);render()};
$('luchon-status').onchange=e=>{luchon=e.target.value;persist('renforcement.luchon.v3',luchon);render()};
$('export-data').onclick=exportData;
render();renderTracking();
return {recordRoutine,render,renderTracking,sessions,data};
})();
