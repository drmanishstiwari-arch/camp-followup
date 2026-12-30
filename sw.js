/* OneSignal push shares this service worker, as in FlapShots and OralWatch */
try{importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');}catch(e){}
/* Only the empty app shell is kept offline. Patient data is never cached. */
const V='camp-v11',CORE=['./','index.html','config.js','manifest.webmanifest','icon-192.png','icon-512.png','logo.webp','still.webp','ocr.js','scene.webp','i-calls.webp','i-people.webp','i-chat.webp','i-gear.webp'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('camp-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope)||u.pathname.endsWith('.mp3'))return;
  const k=r.mode==='navigate'?'index.html':r,net=fetch(r.mode==='navigate'?new Request(r.url,{cache:'no-cache'}):r).then(s=>{if(s.ok){const c=s.clone();caches.open(V).then(x=>x.put(k,c));}return s;});
  e.waitUntil(net.catch(()=>{}));
  // The page itself: newest version if it arrives within 1.5 seconds, otherwise the copy on the phone. Everything else: the phone's copy first.
  e.respondWith(caches.match(k).then(c=>!c?net:r.mode==='navigate'?Promise.race([net.catch(()=>c),new Promise(d=>setTimeout(()=>d(c),1500))]):c));});
/* App-icon badge: the number of patients to call, sent with each push */
self.addEventListener('push',e=>{let m;try{m=/"due_n"\s*:\s*"?(\d+)/.exec(e.data?e.data.text():'');}catch(x){}
  if(m&&'setAppBadge' in self.navigator)e.waitUntil((+m[1]?self.navigator.setAppBadge(+m[1]):self.navigator.clearAppBadge()).catch(()=>{}));});
