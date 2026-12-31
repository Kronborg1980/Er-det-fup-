// Gør appen klar til brug uden net, og tager imod billeder og tekst, der deles fra andre apps.
const V = 'fup-8', FILER = ['./', 'index.html', 'konfig.js', 'kendte.js', 'motor.js', 'hjaelper.js', 'ord.js', 'manifest.json', 'ikon.svg', 'skrift/400.woff2', 'skrift/700.woff2', 'skrift/titel.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILER)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== V && n !== 'fup-delt').map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (u.origin !== location.origin) return;
  if (e.request.method === 'POST' && u.pathname.endsWith('/del')) { e.respondWith((async () => {
    const d = await e.request.formData(), c = await caches.open('fup-delt'), f = d.get('billede'), t = ['title', 'text', 'url'].map(k => d.get(k)).filter(Boolean).join('\n');
    if (f && f.size) await c.put('billede', new Response(f)); if (t) await c.put('tekst', new Response(t)); return Response.redirect('./?delt=1', 303); })()); return; }
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
