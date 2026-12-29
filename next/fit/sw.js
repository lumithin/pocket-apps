/* Keeps a complete copy of this app on the device. Each version has its own store, and saved files and settings live elsewhere, so an update never touches them. */
const APP = 'fit', NAME = APP + '-3392c4c958';
const FILES = {
 "fit-data.js": "a52c4f9d888fab760f7442c8d2197ba6282a087c83726254ff0e2367e546da06",
 "fonts/bodoni-moda-latin-opsz-normal.woff2": "5b38f2a5b3125d6562e82213b52f59f8abcc2e3bbd6655336e3fa07e2239643b",
 "fonts/instrument-sans-latin-wght-normal.woff2": "b9cbb9d1f8cd2a9e55ce9e6972a0841102f9a748b9954410583501402cb3758c",
 "icon-180.png": "dd655d51ab690227a67f53381645a69262c1aeeb110de7bc310c4f1a9f930b7d",
 "icon-192.png": "8e0a4fffc228a4f6a8b1253eb1362b974702905fbe1657bcb2bc95eb0377aa6b",
 "icon-512.png": "0fd19a5c6784b184cc4750780fa6f73709ab38d5b773efcd04dc7ee494692ac7",
 "icon-mask.png": "f360a7fa3ec3dceb88598dcffeb4aac7142b503b95a36dec1ab687f1cc4f0c9f",
 "index.html": "3958f01797c84899f0fc6f5e9cb0a5c37bc352ff10e7efcce43ca94fd5481160",
 "licenses.txt": "c87600a03d8bd214073eaeda13050a01797f1cf7c50f77b71406f9b77112ee13",
 "manifest.webmanifest": "e3111444ebf3d00914966dae843ad2ce2ee8506af433cc188276c808c33b0809",
 "phone.js": "d74234f03839df3d58b43a4fdd1d27340f6b0894b7d23f75bf674dc5332f9cc8"
};
// Big parts that are fetched only when first needed (phone.js puts them here, checked). The store is shared by all versions, so an update doesn't download them again.
const LATER = {}, KEEP = APP + '~later', at = f => f + '?' + LATER[f];
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const same = async (r, sum) => hex(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer())) === sum;
self.addEventListener('install', e => e.waitUntil((async () => {
  const had = (await caches.keys()).includes(NAME), c = await caches.open(NAME);
  const all = await Promise.allSettled(Object.entries(FILES).map(async ([f, sum]) => {
    const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw Error(f + ' ' + r.status);
    // a half-finished upload of a new version is refused, and the old version keeps working
    if (!await same(r, sum)) throw Error(f + ' is not the expected version');
    await c.put(f, r);
  }));
  // a copy that didn't finish (full phone, lost connection) is cleared, so it doesn't sit there taking room
  const bad = all.find(x => x.status === 'rejected'); if (bad) { if (!had) await caches.delete(NAME); throw bad.reason; }
})()));
// shown only if the phone cleared the app's copy to make room and there's no connection
const GONE = '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Go online once</title><style>:root{color-scheme:light dark}body{font:18px/1.5 system-ui,sans-serif;margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;box-sizing:border-box}main{max-width:340px}h1{font-size:26px;line-height:1.2;margin:0 0 10px}button{font:600 17px system-ui,sans-serif;min-height:48px;padding:0 22px;border:0;border-radius:12px;background:light-dark(#111,#fff);color:light-dark(#fff,#111)}</style><main><h1>Go online once</h1><p>Your phone cleared part of this app to make room. Connect to the internet and it puts itself back.</p><button onclick="location.reload()">Try again</button></main></html>';
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(APP + '-') && k !== NAME) await caches.delete(k);
  if (Object.keys(LATER).length) { const c = await caches.open(KEEP), now = Object.keys(LATER).map(f => new URL(at(f), self.registration.scope).href); for (const r of await c.keys()) if (r.url.startsWith(self.registration.scope) && !now.includes(r.url)) await c.delete(r); }
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const f = u.href.split(/[?#]/)[0].slice(self.registration.scope.length);
    if (LATER[f]) return await (await caches.open(KEEP)).match(at(f)) || fetch(e.request);
    const c = await caches.open(NAME);
    const page = e.request.mode === 'navigate', kept = await c.match(page ? 'index.html' : e.request, { ignoreSearch: true }); if (kept) return kept;
    // a piece is missing: fetch it, and keep it again if it's exactly this version's
    let r; try { r = await fetch(e.request); } catch (x) { if (page) return new Response(GONE, { status: 503, headers: { 'content-type': 'text/html' } }); throw x; }
    const name = page ? 'index.html' : f; if (r.ok && FILES[name]) try { if (await same(r, FILES[name])) await c.put(name, r.clone()); } catch {}
    return r;
  })());
});
