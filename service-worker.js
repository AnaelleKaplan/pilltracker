'use strict';
const PREFIX='pilltrack:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'v1.6.0';
const ASSETS=['./','./index.html','./style.css','./core.js','./app.js','./manifest.json','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);const scope=new URL(self.registration.scope);if(event.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  // Keep the installed app internally consistent; a new version activates after old tabs close.
  event.respondWith((async()=>{const cache=await caches.open(CACHE);const cached=await cache.match(event.request,{ignoreSearch:true});if(cached)return cached;try{return await fetch(event.request);}catch(e){if(event.request.mode==='navigate')return (await cache.match('./index.html'))||Response.error();return Response.error();}})());
});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const url=self.registration.scope;const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});const open=clients.find(c=>c.url.startsWith(url));if(open){await open.focus();return;}await self.clients.openWindow(url);})());});
// No background timers: browsers cannot reliably wake this static PWA at a specific time.
