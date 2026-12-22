// Generat de unelte/sw.py. Nu edita sw.js direct.
// Ține toată aplicația pe telefon: fișierele se descarcă o dată, apoi totul merge fără internet.
const FILES = /*FILES*/;
const CACHE = 'postura-fit', ROOT = new URL('./', self.location).href;
const keyOf = p => ROOT + p + '?h=' + FILES[p][0];
const tell = async m => { for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) if (c.url.startsWith(ROOT)) c.postMessage(m); };

async function download() {
  const cache = await caches.open(CACHE), todo = [];
  let done = 0, total = 0;
  for (const p in FILES) { total += FILES[p][1]; if (await cache.match(keyOf(p))) done += FILES[p][1]; else todo.push(p); }
  const work = async () => {
    for (let p; (p = todo.shift());) {
      const r = await fetch(ROOT + p, { cache: 'reload' });
      if (!r.ok) throw new Error(p + ' ' + r.status);
      await cache.put(keyOf(p), r);
      done += FILES[p][1]; tell({ offline: done / total });
    }
  };
  await Promise.all([work(), work(), work(), work()]);
}
self.addEventListener('install', e => e.waitUntil(download().then(() => self.skipWaiting()).catch(err => { tell({ offline: -1 }); throw err; })));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), keep = new Set(Object.keys(FILES).map(keyOf));
  for (const k of await cache.keys()) if (!keep.has(k.url)) await cache.delete(k);
  await self.clients.claim(); tell({ offline: 1 });
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(ROOT)) return;
  const p = decodeURIComponent(e.request.url.slice(ROOT.length).split(/[?#]/)[0]) || 'index.html';
  if (FILES[p]) e.respondWith(serve(e.request, p));
});
async function serve(req, p) {
  const r = await (await caches.open(CACHE)).match(keyOf(p));
  if (!r) return fetch(req);
  // sunetele se cer pe bucăți
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!m) return r;
  const b = await r.arrayBuffer(), a = +m[1], z = m[2] ? Math.min(+m[2], b.byteLength - 1) : b.byteLength - 1;
  if (a >= b.byteLength) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + b.byteLength } });
  return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${a}-${z}/${b.byteLength}`, 'Content-Length': String(z - a + 1), 'Accept-Ranges': 'bytes' } });
}
