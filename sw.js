/* Offline: the page tries the network first, so updates arrive, and falls back to the last copy */
const C='planner-v12',FILES=['./','index.html','app.js','site.js','garden3d.js','foods.json','manifest.webmanifest','fonts/onest.woff2','fonts/onest-ext.woff2','fonts/unbounded.woff2','icons/192.png','icons/512.png','icons/180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('planner-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  if(/\.(woff2|png|wasm)$/.test(u.pathname)){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok&&/wasm$/.test(u.pathname)){const k=n.clone();caches.open(C).then(c=>c.put(e.request,k))}return n})));return}
  e.respondWith(fetch(u.href,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});

/* reminders. iPhones show the message by themselves; everywhere else this does */
self.addEventListener('push',e=>{
  let n={};try{const j=e.data.json();n=j.notification||j}catch(x){}const d=n.data||{};
  e.waitUntil(self.registration.showNotification(n.title||'Planner',{body:n.body||'',tag:n.tag,icon:'icons/192.png',badge:'icons/192.png',data:{url:n.navigate||d.url,acts:d.actions},actions:(d.actions||[]).map(a=>({action:a.action,title:a.title}))}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const d=e.notification.data||{},a=(d.acts||[]).find(x=>x.action===e.action),url=new URL((a&&a.url)||d.url||'./',self.registration.scope);if(url.origin!==location.origin)return;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async L=>{const c=L.find(c=>c.url.startsWith(self.registration.scope));if(c){try{await c.focus()}catch(x){}c.postMessage({go:url.hash});return}return self.clients.openWindow(url.href)}));
});
