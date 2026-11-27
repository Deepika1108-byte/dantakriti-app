const C='dantakriti-v2',F=['./','index.html','style.css','app.js','measure.js','manifest.webmanifest','img/logo.png','img/bvdu.png','img/sample_block.jpg','img/icon-192.png','img/icon-512.png','img/apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
