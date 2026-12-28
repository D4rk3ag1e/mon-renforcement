'use strict';
const PREFIX='mon-renforcement:'+self.registration.scope+':';
const CACHE=PREFIX+'1';
const ASSETS=['./','./index.html','./style.css?v=4','./plan.js?v=4','./app.js?v=4','./backup.js?v=4','./offline.js?v=1','./manifest.json','./icon-192.png','./icon-512.png'];
const URLS=new Set(ASSETS.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(ASSETS.map(p=>new Request(new URL(p,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key!==CACHE&&key.startsWith(PREFIX))await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
 if(req.mode==='navigate'){
  event.respondWith((async()=>{
   try{const response=await fetch(req);if(response.ok)return response;throw Error('Network response not available')}
   catch{return await (await caches.open(CACHE)).match(new URL('./index.html',self.registration.scope).href)||Response.error()}
  })());return;
 }
 if(URLS.has(req.url))event.respondWith((async()=>{
  const cache=await caches.open(CACHE);return await cache.match(req)||fetch(req)
 })());
});
