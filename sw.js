// 離線使用：保存網頁本體。修改網頁檔案時，請將版本號加一。
const V='swap-app-39',FILES=['./','nearby.html','index.html','bridge.js','stations.json','places.json','manifest.webmanifest','icon-180.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('swap-app-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),own=u.origin===location.origin;if(e.request.method!=='GET')return;
  // 導航頁面：連線時取最新版，無網路或逾時則使用裝置內已保存者；地圖程式版本固定，優先使用已保存者
  const nav=own&&/\/nav\.(html|js)$/.test(u.pathname);if(nav||/^https:\/\/cdn\.jsdelivr\.net\/npm\/maplibre-gl@/.test(u.href)){e.respondWith(caches.open('swap-page').then(async c=>{const h=await c.match(e.request,{ignoreSearch:true});if(!h)return fetch(e.request);if(!nav)return h;try{const r=await Promise.race([fetch(e.request),new Promise((_,n)=>setTimeout(n,4000))]);if(r.ok)e.waitUntil(c.put(u.origin+u.pathname,r.clone()).catch(()=>{}));return r.ok?r:h}catch{return h}}));return}
  if(!own)return;
  e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
