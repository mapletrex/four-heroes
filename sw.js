/* keeps the page on the device, so it opens fast and also without internet. The game file is never handled here. */
const NAME='four-heroes-a139244c-2',FILES=['./','peerjs.min.js','icon-180.png','icon.png','manifest.webmanifest',...["game.json?v=ba0286c5","music.wasm?v=100b8078","maker.js?v=c5633c7f"]];
addEventListener('install',e=>{e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting()));});
addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('four-heroes-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>clients.claim()));});
addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.pathname.includes('/portal/'))return; /* another page with its own files */
  /* the page itself: newest version if the internet answers within 3 seconds, else the saved one */
  if(r.mode==='navigate'){e.respondWith((async()=>{const c=await caches.open(NAME),old=await c.match('./');const net=fetch(u.origin+u.pathname,{cache:'no-cache',credentials:'same-origin'}).then(x=>{if(x.ok)c.put('./',x.clone());return x;});if(!old)return net;return Promise.race([net.catch(()=>old),new Promise(y=>setTimeout(()=>y(old.clone()),3000))]);})());return;}
  if(u.origin===location.origin||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith((async()=>{const c=await caches.open(NAME),h=await c.match(r);if(h)return h;const x=await fetch(r);if(x.ok)c.put(r,x.clone());return x;})());
});
