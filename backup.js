'use strict';
const Backup=(()=>{
const $=id=>document.getElementById(id);
const FORMAT='mon-renforcement-backup',VERSION=1,keys={
 logs:'renforcement.logs.v3',rugby:'renforcement.rugby.v3',luchon:'renforcement.luchon.v3',
 effort:'renforcement.effort',rounds:'renforcement.rounds',legEffort:'renforcement.legs.effort',legRounds:'renforcement.legs.rounds',sound:'renforcement.sound'
};
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const within=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const optNum=(n,min,max)=>n==null||within(n,min,max);
const isText=(v,max)=>typeof v==='string'&&v.length<=max;
const statuses=['done','partial','skipped'],rugbyTypes=['two','one','none','match-mon','match-thu'];
const safeDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(Date.parse(d)).toISOString().slice(0,10)===d;
function readValue(k,f){const raw=localStorage.getItem(k);return raw===null?f:JSON.parse(raw)}
function collect(){
 return {format:FORMAT,version:VERSION,createdAt:new Date().toISOString(),data:{
  logs:readValue(keys.logs,{}),rugby:readValue(keys.rugby,{}),luchon:readValue(keys.luchon,'wait'),
  effort:readValue(keys.effort,40),rounds:readValue(keys.rounds,1),legEffort:readValue(keys.legEffort,40),legRounds:readValue(keys.legRounds,1),sound:readValue(keys.sound,true)
 }}
}
function validate(obj){
 if(!isObj(obj)||obj.format!==FORMAT||obj.version!==VERSION||!isObj(obj.data))throw Error('Ce fichier n’est pas une sauvegarde Mon renforcement compatible.');
 const d=obj.data;
 if(!isObj(d.logs)||!isObj(d.rugby)||!['wait','yes','no'].includes(d.luchon)||![d.effort,d.legEffort].every(n=>Number.isInteger(n)&&within(n,5,55))||![d.rounds,d.legRounds].every(n=>[1,2,3].includes(n))||typeof d.sound!=='boolean')throw Error('Des réglages de la sauvegarde ne sont pas valides.');
 const logs=Object.create(null),rugby=Object.create(null);
 if(Object.keys(d.logs).length>10000)throw Error('La sauvegarde contient trop de séances.');
 for(const [id,e] of Object.entries(d.logs)){
  if(!/^(w(?:[1-9]|1\d|2[0-7])-[12]|routine-\d+-[a-z0-9]+)$/.test(id)||!isObj(e)||!['run','routine'].includes(e.type)||!isText(e.title,300)||!safeDate(e.date)||!statuses.includes(e.status)||!within(e.loggedAt,0,8640000000000000)||!optNum(e.km,0,200)||!optNum(e.dplus,0,20000)||!optNum(e.minutes,0,2880)||!(e.fatigue==null||[1,2,3,4,5].includes(e.fatigue))||!(e.notes==null||isText(e.notes,400)))throw Error('Une séance du fichier est invalide.');
  if((e.type==='run')!==id.startsWith('w'))throw Error('Type de séance invalide.');
  logs[id]={type:e.type,date:e.date,loggedAt:e.loggedAt,title:e.title,status:e.status,km:e.km??null,dplus:e.dplus??null,minutes:e.minutes??null,fatigue:e.fatigue??null,notes:e.notes??''};
 }
 for(const [week,value] of Object.entries(d.rugby)){
  if(!/^(?:[0-9]|1\d|2[0-6])$/.test(week)||!rugbyTypes.includes(value))throw Error('Une semaine de rugby est invalide.');
  rugby[week]=value;
 }
 return {logs,rugby,luchon:d.luchon,effort:d.effort,rounds:d.rounds,legEffort:d.legEffort,legRounds:d.legRounds,sound:d.sound};
}
function write(data){
 const previous={};
 for(const k of Object.values(keys))previous[k]=localStorage.getItem(k);
 try{for(const [field,k] of Object.entries(keys))localStorage.setItem(k,JSON.stringify(data[field]))}
 catch(error){for(const [k,v] of Object.entries(previous)){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch{}}throw Error('Impossible d’écrire dans le stockage local. Garde ton fichier de sauvegarde.')}
}
function status(msg){$('backup-status').textContent=msg}
$('backup-download').onclick=()=>{
 try{
  const snapshot=collect();validate(snapshot);
  const a=document.createElement('a'),blob=new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
  a.href=url;a.download='mon-renforcement-sauvegarde-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  status('Sauvegarde préparée. Place le fichier téléchargé dans iCloud Drive.');
 }catch(e){status('Erreur : '+e.message)}
};
$('backup-restore').onclick=()=>{
 if(typeof started!=='undefined'&&started&&idx<seq.length){status('Termine ou réinitialise d’abord la séance en cours.');return}
 $('backup-file').value='';$('backup-file').click()
};
$('backup-file').onchange=async e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(typeof started!=='undefined'&&started&&idx<seq.length){status('Termine ou réinitialise d’abord la séance en cours.');return}
 try{
  if(file.size>5000000)throw Error('Fichier trop volumineux.');
  const data=validate(JSON.parse(await file.text()));
  if(!confirm('Restaurer '+Object.keys(data.logs).length+' séance(s) ? Les données et réglages actuels de ce navigateur seront remplacés. Sauvegarde-les d’abord si tu veux les conserver.')){status('Restauration annulée.');return}
  write(data);status('Sauvegarde restaurée. L’application va se recharger.');location.reload();
 }catch(e){status('Restauration impossible : '+e.message)}
};
return {collect,validate,write};
})();
