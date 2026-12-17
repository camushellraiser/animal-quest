const CACHE='animal-quest-v7.1';
const SHELL=['./index.html','./style.css?v=7.1','./animals.js?v=7.1','./media.js?v=7.1','./app.js?v=7.1','./game-media.js?v=7.1','./world.js?v=7.1','./icon.svg','./icon.png','./manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('animal-quest-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==location.origin||e.request.headers.has('range')||url.pathname.includes('/media/sounds/'))return;
 e.respondWith(fetch(e.request).then(r=>{
  if(r.ok&&r.status===200){const clone=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,clone)).catch(()=>{}))}
  return r;
 }).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))))
});
