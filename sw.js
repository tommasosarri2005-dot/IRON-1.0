const C='iron-v30';
const F=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./barlow-800.woff2','./barlow-700.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// Pagina: prova la rete per 2,5 secondi (così gli aggiornamenti arrivano subito), altrimenti apre la copia salvata.
// Altri file: copia salvata subito, aggiornata in background.
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const page=r.mode==='navigate'||r.destination==='document';
  e.respondWith(caches.open(C).then(c=>c.match(r,{ignoreSearch:true}).then(hit=>{
    const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok)c.put(r,res.clone());return res});
    if(!page)return hit||net.catch(()=>c.match('./index.html'));
    const fb=()=>Promise.resolve(hit||c.match('./index.html')).then(x=>x||Response.error());
    return new Promise(ok=>{let done=0;const t=setTimeout(()=>{if(!done){done=1;fb().then(ok)}},2500);
      net.then(res=>{if(!done){done=1;clearTimeout(t);if(res.ok)ok(res);else fb().then(x=>ok(x.type==='error'?res:x))}}).catch(()=>{if(!done){done=1;clearTimeout(t);fb().then(ok)}})});
  })));
});
