'use strict';
(()=>{
 const status=document.getElementById('offline-status'),sw=navigator.serviceWorker;
 let attempt=0;
 const set=text=>{status.hidden=false;status.textContent=text};
 async function verify(){
  const n=++attempt;
  if(!sw||!sw.controller){
   set(navigator.onLine?'Préparation du mode hors connexion… Garde l’application ouverte.':'Hors connexion — l’application est ouverte, mais le cache n’est pas encore vérifié.');
   return;
  }
  const ch=new MessageChannel();
  const result=await new Promise(resolve=>{
   const timer=setTimeout(()=>{ch.port1.close();resolve(null)},3500);
   ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();resolve(e.data)};
   try{sw.controller.postMessage({type:'OFFLINE_CHECK'},[ch.port2])}catch{clearTimeout(timer);resolve(null)}
  });
  if(n!==attempt)return;
  if(result?.version==='4'&&result.ready){
   set(navigator.onLine?'✓ Hors connexion prêt — tu peux tester en mode avion.':'✓ Hors connexion — tes séances restent enregistrées.');
  }else{
   set(navigator.onLine?'Mode hors connexion pas encore prêt. Laisse l’application ouverte, puis rouvre-la si nécessaire.':'Hors connexion — cache non vérifié.');
  }
 }
 if(!sw||location.protocol!=='https:'){set('Mode hors connexion indisponible sur ce navigateur.');return}
 sw.addEventListener('controllerchange',verify);
 globalThis.addEventListener('online',verify);globalThis.addEventListener('offline',verify);
 globalThis.addEventListener('pageshow',verify);
 verify();
 sw.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(()=>sw.ready).then(verify).catch(()=>{
  if(!sw.controller)set('Le mode hors connexion n’a pas pu être activé. Rouvre l’application avec Internet.');
 });
 setTimeout(()=>{if(!sw.controller)set('Mode hors connexion non prêt. Rouvre l’application avec Internet.');else verify()},12000);
})();
