'use strict';
const PREFIX='mon-renforcement:'+self.registration.scope+':';
const VERSION='4',CACHE=PREFIX+VERSION;
const shell=new URL('./index.html',self.registration.scope).href;
const ASSETS=['./index.html','./style.css?v=4','./plan.js?v=4','./app.js?v=5','./backup.js?v=4','./offline.js?v=4','./intervals.js?v=1','./manifest.json','./icon-192.png','./icon-512.png'];
const URLS=ASSETS.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(URLS.map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim();
 for(const key of await caches.keys())if(key!==CACHE&&key.startsWith(PREFIX))await caches.delete(key);
})()));
self.addEventListener('message',event=>{
 if(event.data?.type!=='OFFLINE_CHECK'||!event.ports?.[0])return;
 event.waitUntil((async()=>{
  let ready=false;
  try{const c=await caches.open(CACHE);ready=(await Promise.all(URLS.map(url=>c.match(url)))).every(Boolean)}catch{}
  event.ports[0].postMessage({version:VERSION,ready});
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
 // The standalone 3D prototype must not receive the workout app shell.
 const prototypePath=new URL('./lit-escamotable',self.registration.scope).pathname;
 if(u.pathname===prototypePath||u.pathname.startsWith(prototypePath+'/'))return;
 if(req.mode==='navigate'){
  const root=new URL(self.registration.scope).pathname;
  if(u.pathname!==root&&u.pathname!==new URL('./index.html',self.registration.scope).pathname)return;
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const saved=await cache.match(shell);
   if(saved)return saved;
   return fetch(req);
  })());return;
 }
 if(URLS.includes(req.url))event.respondWith((async()=>{
  const cache=await caches.open(CACHE);return await cache.match(req)||fetch(req)
 })());
});
