'use strict';
(()=>{
 const status=document.getElementById('offline-status');
 function refresh(){
  status.hidden=navigator.onLine;
  if(!navigator.onLine)status.textContent='Hors connexion · tes séances restent enregistrées sur cet appareil.';
 }
 globalThis.addEventListener('online',refresh);globalThis.addEventListener('offline',refresh);
 refresh();
 if('serviceWorker' in navigator&&location.protocol==='https:'){
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{
   if(navigator.onLine){status.hidden=false;status.textContent='Application disponible hors connexion sur cet appareil.'}
  }).catch(()=>{if(navigator.onLine){status.hidden=false;status.textContent='Mode hors connexion non activé sur ce navigateur.'}});
 }
})();
