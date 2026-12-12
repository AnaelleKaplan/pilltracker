'use strict';
const VERSION='1.8.0';
const PREFIX='pilltrack:'+new URL(self.registration.scope).pathname+':';
const CACHE=PREFIX+'v'+VERSION;
const ASSETS=['./index.html','./style.css?v='+VERSION,'./core.js?v='+VERSION,'./app.js?v='+VERSION,'./manifest.json','./icons/icon-192.png','./icons/icon-512.png','./icons/maskable-512.png'];
const scope=new URL(self.registration.scope);
const absolute=path=>new URL(path,scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // Fetch a complete release, bypassing the browser HTTP cache.
  await cache.addAll(ASSETS.map(path=>new Request(absolute(path),{cache:'reload'})));
  const html=await cache.match(absolute('./index.html'));
  if(!html||!(await html.text()).includes('name="pilltrack-version" content="'+VERSION+'"')){
    await caches.delete(CACHE);throw new Error('Release not fully deployed');
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{if(event.data?.type==='PILLTRACK_VERSION'&&event.ports[0])event.ports[0].postMessage(VERSION);});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  // A recovery page is always fetched online; older workers did not cache its URL.
  if(url.pathname===new URL('./update.html',scope).pathname){event.respondWith(fetch(event.request,{cache:'no-store'}));return;}
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(event.request.mode==='navigate'&&(url.pathname===scope.pathname||url.pathname===new URL('./index.html',scope).pathname)){
      return (await cache.match(absolute('./index.html')))||fetch(event.request,{cache:'no-store'});
    }
    const cached=await cache.match(event.request);
    if(cached)return cached;
    return fetch(event.request);
  })());
});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const url=self.registration.scope;const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});const open=clients.find(c=>c.url.startsWith(url));if(open){await open.focus();return;}await self.clients.openWindow(url);})());});
// No reliable closed-app reminder timers in a static PWA.
