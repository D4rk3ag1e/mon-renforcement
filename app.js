'use strict';
const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
let effort=Number(read('renforcement.effort',40));if(!Number.isInteger(effort)||effort<5||effort>55)effort=40;
let rounds=Number(read('renforcement.rounds',1));if(![1,2,3].includes(rounds))rounds=1;
let mode='morning',performed=0,skipped=false,activeTab='morning';
let sound=read('renforcement.sound','true')==='true',seq=[],idx=0,left=30000,running=false,started=false,end=0,lastBeep=-1,ctx=null,wake=null;
const totalTime=()=>seq.reduce((a,p)=>a+p.t,0);
const warmup=['Cat / Dog Freestyle','Child to Cobra','Reach Through — gauche','Reach Through — droite','W-Raise','High Plank'];
const workout=['High Plank Rotation','W-Y Raise','High Plank Shoulder Tap','Plank Steps','Push-Up','Tricep Dip','Renegade Row','Tricep Push-Up','Mule Kick','Hand Release Push-Up'];
const stretching=["Child’s Pose","Cat Stretch","Torso Stretch — gauche","Torso Stretch — droite"];
const legWarmup=['Marche active sur place','Mobilité des chevilles','Cercles de hanches','Squats lents sans charge','Fentes arrière alternées','Montées sur pointes'];
const legWorkout=['Squats contrôlés','Fentes arrière alternées','Step-up — gauche','Step-up — droite','Élévations mollets','Pont fessier','Équilibre — gauche','Équilibre — droite','Step-down lent — gauche','Step-down lent — droite'];
const legStretch=['Mollet — gauche','Mollet — droite','Quadriceps — gauche','Quadriceps — droite'];
const mobility=['Respiration calme','Cat / Dog Freestyle','Mobilité chevilles — gauche','Mobilité chevilles — droite','Ouverture de hanches — gauche','Ouverture de hanches — droite','Rotation thoracique — gauche','Rotation thoracique — droite','Child’s Pose','Respiration et relâchement'];
const names=['Échauffement','Effort','Repos','Étirement','Mobilité'];
const colors=['var(--warm)','var(--work)','var(--rest)','var(--stretch)','var(--stretch)'];
function build(){
  seq=[];
  if(mode==='mobility'){mobility.forEach((name,i)=>seq.push({type:4,group:2,n:i+1,count:mobility.length,t:60,name}));return}
  const w=mode==='legs'?legWarmup:warmup,ex=mode==='legs'?legWorkout:workout,st=mode==='legs'?legStretch:stretching;
  w.forEach((name,i)=>seq.push({type:0,group:0,n:i+1,count:w.length,t:30,name}));
  for(let round=1;round<=rounds;round++)ex.forEach((name,i)=>{
    const common={group:1,n:i+1,count:ex.length,name,round};
    seq.push({...common,type:1,t:effort});
    seq.push({...common,type:2,t:60-effort});
  });
  st.forEach((name,i)=>seq.push({type:3,group:2,n:i+1,count:st.length,t:30,name}));
}
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
// iOS Home Screen apps can lose Web Audio after an interruption, even when
// AudioContext reports "running". Use one reusable media element for iOS beeps.
const appleMobile=/iPad|iPhone|iPod/.test(navigator.userAgent||'')||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let media=null,lastSignal=0;
const tones=new Map();
function toneURL(freq,duration){
  const key=freq+':'+duration;
  if(tones.has(key))return tones.get(key);
  const rate=24000,n=Math.round(rate*duration),bytes=new Uint8Array(44+n*2),view=new DataView(bytes.buffer);
  const str=(at,s)=>{for(let i=0;i<s.length;i++)bytes[at+i]=s.charCodeAt(i)};
  str(0,'RIFF');view.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);
  view.setUint16(34,16,true);str(36,'data');view.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){const t=i/rate,env=Math.min(1,t/.006,(duration-t)/.025)*Math.exp(-2*t/duration);
    view.setInt16(44+i*2,Math.round(32767*.36*env*Math.sin(2*Math.PI*freq*t)),true)}
  let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const url='data:audio/wav;base64,'+btoa(binary);tones.set(key,url);return url;
}
function audio(){
  if(!sound)return;
  try{if(appleMobile&&navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  try{if(appleMobile&&typeof Audio==='function'){media??=new Audio();media.preload='auto';return}}catch{}
  prepareContext();
}
function prepareContext(){
  try{
    if(!ctx||ctx.state==='closed'){const C=window.AudioContext||window.webkitAudioContext;if(C)ctx=new C()}
    if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
  }catch{}
}
function oscillator(freq,duration,signal){
  if(!sound||signal!==lastSignal)return;
  prepareContext();const current=ctx,requested=Date.now();if(!current)return;
  const play=()=>{if(!sound||signal!==lastSignal||Date.now()-requested>750||current.state!=='running')return;
    try{const osc=current.createOscillator(),gain=current.createGain(),t=current.currentTime;
      osc.frequency.value=freq;gain.gain.setValueAtTime(.22,t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
      osc.connect(gain);gain.connect(current.destination);osc.start(t);osc.stop(t+duration)}catch{}
  };
  if(current.state==='running')play();else current.resume().then(play).catch(()=>{});
}
function beep(freq=880,duration=.18){
  if(!sound)return;
  const signal=++lastSignal;
  if(appleMobile&&typeof Audio==='function'){
    try{
      audio();const src=toneURL(freq,duration);
      if(media.src!==src)media.src=src;else media.currentTime=0;
      const result=media.play();if(result&&result.catch)result.catch(()=>oscillator(freq,duration,signal));return;
    }catch{}
  }
  oscillator(freq,duration,signal);
}
function stopAudio(){lastSignal++;try{media?.pause()}catch{}}
async function keepAwake(){if(!running||wake||!navigator.wakeLock)return;try{const w=await navigator.wakeLock.request('screen');if(!running){await w.release();return}wake=w;w.addEventListener('release',()=>{if(wake===w)wake=null})}catch{}}
function releaseWake(){if(wake){wake.release().catch(()=>{});wake=null}}
function settings(){const locked=started&&idx<seq.length;$('ratio').disabled=locked;$('ratio').value=effort;$('ratio').style.setProperty('--split',((effort-5)/50*100)+'%');$('effortText').innerHTML=effort+'<span>s</span>';$('restText').innerHTML=(60-effort)+'<span>s</span>';document.querySelectorAll('[data-effort]').forEach(b=>{b.disabled=locked;b.classList.toggle('active',Number(b.dataset.effort)===effort);b.setAttribute('aria-pressed',String(Number(b.dataset.effort)===effort))});document.querySelectorAll('[data-rounds]').forEach(b=>{b.disabled=locked;const selected=Number(b.dataset.rounds)===rounds;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))});$('work-duration').textContent=(rounds*10)+' min';$('session-summary').textContent=(totalTime()/60)+' min · '+(mode==='mobility'?mobility.length:10+rounds*10)+' exercices';$('settings-note').textContent=locked?'Réinitialise la séance pour modifier les réglages.':'Tes réglages sont enregistrés sur cet appareil.'}
function render(){
  const done=idx>=seq.length,p=seq[idx],seconds=Math.ceil(left/1000),total=totalTime();
  const elapsed=done?total:seq.slice(0,idx).reduce((a,b)=>a+b.t,0)+p.t-seconds;
  document.documentElement.style.setProperty('--phase',done?colors[1]:colors[p.type]);
  $('clock').textContent=fmt(done?0:seconds);
  $('phase').textContent=done?'SÉANCE TERMINÉE':names[p.type].toUpperCase();
  $('exercise-name').textContent=done?'Bravo !':p.type===2?'Après : '+p.name:p.name;
  $('counter').textContent=done?(mode==='mobility'?'Mobilité terminée':rounds+' tour'+(rounds>1?'s':'')+' de renforcement'):(p.group===1?'Tour '+p.round+' / '+rounds+' · ':'')+'Exercice '+p.n+' / '+p.count;
  $('status').textContent=done?(skipped?'Séance partielle':(total/60)+' min accomplies'):running?'En cours':started?'En pause':'Prêt à démarrer';
  $('ring').style.setProperty('--progress',done?'100%':Math.max(0,Math.min(100,left/(p.t*1000)*100))+'%');
  $('start').textContent=done?'Refaire la séance':running?'Pause':started?'Reprendre':'Démarrer';
  $('skip').disabled=done;
  $('bar').style.width=elapsed/total*100+'%';$('elapsed').textContent=fmt(elapsed)+' / '+fmt(total);
  const n=seq[idx+1];
  $('next').textContent=done?'Séance complète':n?(n.type===2?'Repos':n.name+(n.group===1&&n.round!==p.round?' · Tour '+n.round:''))+' · '+n.t+' s':'Dernier intervalle';
  document.querySelectorAll('.phase').forEach((el,i)=>el.classList.toggle('on',!done&&p.group===i));
}
function reset(){idx=0;left=seq[0].t*1000;running=false;started=false;lastBeep=-1;performed=0;skipped=false;releaseWake();settings();render()}
function advance(at=Date.now(),skip=false){const p=seq[idx];if(skip){skipped=true;performed+=Math.max(0,p.t-left/1000)}else performed+=p.t;idx++;lastBeep=-1;if(idx>=seq.length){running=false;left=0;releaseWake();settings();beep(1050,.5);if(performed>0)Plan.recordRoutine(mode,Math.round(performed/60*10)/10,skipped)}else{left=seq[idx].t*1000;end=at+left;beep(seq[idx].type===2?660:900,.3)}render()}
function tick(){if(!running)return;const now=Date.now();while(running&&now>=end)advance(end);if(!running)return;left=Math.max(0,end-now);const s=Math.ceil(left/1000);if(s<=3&&s!==lastBeep)beep(520,.10);lastBeep=s;render()}
$('start').onclick=()=>{audio();if(idx>=seq.length)reset();if(running){tick();if(!running)return;left=Math.max(0,end-Date.now());running=false;releaseWake()}else{started=true;running=true;end=Date.now()+left;lastBeep=-1;beep(720);keepAwake()}settings();render()};
$('reset').onclick=()=>{if(started&&idx<seq.length&&!confirm('Recommencer la séance depuis le début ?'))return;reset()};
$('skip').onclick=()=>{if(idx>=seq.length)return;audio();if(running){tick();if(idx>=seq.length)return}started=true;advance(Date.now(),true);settings()};
function updateEffort(n){if(started&&idx<seq.length)return;effort=n;save(mode==='legs'?'renforcement.legs.effort':'renforcement.effort',n);build();reset()}
function updateRounds(n){if(started&&idx<seq.length||![1,2,3].includes(n))return;rounds=n;save(mode==='legs'?'renforcement.legs.rounds':'renforcement.rounds',n);build();reset()}
document.querySelectorAll('[data-rounds]').forEach(b=>b.onclick=()=>updateRounds(Number(b.dataset.rounds)));
$('ratio').oninput=e=>updateEffort(Number(e.target.value));document.querySelectorAll('[data-effort]').forEach(b=>b.onclick=()=>updateEffort(Number(b.dataset.effort)));
function soundLabel(){$('sound').textContent=sound?'Son activé':'Son coupé';$('sound').setAttribute('aria-pressed',String(sound));$('sound').setAttribute('aria-label',sound?'Désactiver les signaux sonores':'Activer les signaux sonores')}
$('sound').onclick=()=>{sound=!sound;save('renforcement.sound',sound);soundLabel();if(sound){audio();beep(720)}else{stopAudio();try{if(navigator.audioSession)navigator.audioSession.type='auto'}catch{}}};
function setMode(next){
  if(mode===next)return true;
  if(started&&idx<seq.length&&!confirm('Changer de routine et arrêter la séance en cours ?'))return false;
  mode=next;
  effort=Number(read(mode==='legs'?'renforcement.legs.effort':'renforcement.effort',40));if(!Number.isInteger(effort)||effort<5||effort>55)effort=40;
  rounds=Number(read(mode==='legs'?'renforcement.legs.rounds':'renforcement.rounds',1));if(![1,2,3].includes(rounds))rounds=1;
  $('routine-title').textContent=mode==='legs'?'Jambes spécial trail':mode==='mobility'?'Mobilité douce':'Morning Routine';
  $('routine-hint').textContent=mode==='legs'?'10 mouvements · sans aller à l’épuisement. Marche stable pour les step-ups et step-downs.':mode==='mobility'?'10 minutes de récupération, à ton rythme, sans forcer.':'Ta routine originale · gainage et haut du corps';
  $('phase-list').hidden=mode==='mobility';$('round-selector').hidden=mode==='mobility';$('ratio-settings').hidden=mode==='mobility';
  document.querySelectorAll('[data-mode]').forEach(b=>{const on=b.dataset.mode===mode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
  build();reset();return true;
}
function showTab(tab){
  if(tab==='morning'&&mode==='legs'&&!setMode('morning'))return;
  if(tab==='legs'&&!setMode('legs'))return;
  activeTab=tab;
  $('timer-view').hidden=!['morning','legs'].includes(tab);
  $('trail-view').hidden=tab!=='trail';$('tracking-view').hidden=tab!=='tracking';
  $('routine-switch').hidden=tab==='legs';
  $('sound').hidden=!['morning','legs'].includes(tab);
  document.querySelectorAll('[data-tab]').forEach(b=>{if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(tab==='trail')Plan.render();if(tab==='tracking')Plan.renderTracking();
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(running)audio();tick();keepAwake()}});build();reset();soundLabel();setInterval(tick,100);
