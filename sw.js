// Eleven Lab: funziona anche offline dopo la prima apertura
const CACHE='elevenlab-v101';
const APP='./app.202612031941.js';
const SHELL=['./','./index.html',APP,'./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&!k.startsWith('el-')).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  // il codice dell'app ha la versione nel nome: si prende dalla cache (già compilato), la rete solo la prima volta
  if(u.origin===location.origin&&/\/app\.\d+\.js$/.test(u.pathname)){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{const c=n.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return n})));return}
  // pagina: prima la rete (per ricevere gli aggiornamenti), poi la cache
  if(u.origin===location.origin){e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))));return}
  // font e librerie (Google Fonts, cdnjs): prima la cache
  if(/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(u.host)){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{const c=n.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return n})))}
});
// --- extra ---
// notifiche push dal servizio personale (Cloudflare Worker). Ai ragazzi il testo arriva dentro la notifica, cifrato per quel telefono
// (e.data); allo staff e alle versioni vecchie la notifica arriva vuota e il testo si chiede al servizio, che poi lo cancella.
self.addEventListener('push',e=>{e.waitUntil((async()=>{let m=null;
 try{if(e.data){const j=e.data.json();if(j&&typeof j==='object'&&(j.t||j.title))m={t:String(j.t||j.title),b:String(j.b||j.body||''),go:String(j.go||'')}}}catch(err){}
 if(!m){m={t:'Eleven Lab',b:'Apri l’app per i dettagli.'};
  try{const c=await caches.open('el-cfg');const r=await c.match('./el-cfg.json');const cfg=r?await r.json():null;const sub=await self.registration.pushManager.getSubscription();
   if(cfg?.url&&sub){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(sub.endpoint));const id=btoa(String.fromCharCode(...new Uint8Array(h))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'').slice(0,32);
    const x=await fetch(cfg.url.replace(/\/+$/,'')+'/push/msg?id='+id,{cache:'no-store'});if(x.ok){const y=await x.json();m={t:y.t||m.t,b:y.b||m.b,go:y.go||''}}}}catch(err){}}
 await self.registration.showNotification(m.t||'Eleven Lab',{body:m.b||'',icon:'icon-192.png',badge:'icon-192.png',tag:'el-'+(m.t||''),data:{go:m.go||''}});
 try{if(m.go&&self.navigator&&self.navigator.setAppBadge)await self.navigator.setAppBadge(1)}catch(err){}})())});
self.addEventListener('notificationclick',e=>{e.notification.close();const go=(e.notification.data&&e.notification.data.go)||'';
 e.waitUntil((async()=>{const l=await clients.matchAll({type:'window',includeUncontrolled:true});for(const c of l){if('focus' in c){try{c.postMessage({elgo:go})}catch(x){}return c.focus()}}return clients.openWindow('./'+(go?'#go='+go:''))})())});
// foto degli esercizi (free-exercise-db, pubblico dominio): restano in una cache a parte, così si vedono anche offline
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(!/free-exercise-db/.test(u.pathname)||!/(^|\.)cdn\.jsdelivr\.net$|^raw\.githubusercontent\.com$/.test(u.host))return;
 e.respondWith(caches.open('el-ex').then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok)c.put(e.request,n.clone()).catch(()=>{});return n}))))});
