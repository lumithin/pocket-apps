/* Keeps a complete copy of this app on the device. Each version has its own store, and saved files and settings live elsewhere, so an update never touches them. */
const APP = 'photos', NAME = APP + '-dfc8f6f1fd';
const FILES = {
 "fonts/gabarito-latin-500-normal.woff2": "22aed4cee5be31d7345329d1e5da53e739f670e9726d4ddc49d08aa80cc87fcb",
 "fonts/gabarito-latin-700-normal.woff2": "ee9f3b6b93023fe5fde50ba1cb3772ccf1df9db05adff0e0673ca394def721a3",
 "icon-180.png": "1c58437b8e6144fee6f192c682396662a3a42213fa142e22ac6dbf6d02849c9d",
 "icon-192.png": "cd633568c6d1c0fed98c5a9cadf181d66e0297fc671285ecf2984098a259fa83",
 "icon-512.png": "6b3fc90892ff98d32bb70134331d9fc1c7da8eaeac7481d9478021ed4b58024a",
 "index.html": "3dca547d1ff56a5fa88f2497e8679eb2c758b938d4f749f06a936ccde236239a",
 "licenses.txt": "96a9d785ae17e8e60af307c56f52cafc3dfee0af9eade702e61d8659a06857dd",
 "manifest.webmanifest": "8baec3564ed5778de85cd4ebe363c38ff508c69ffd8160855ec223fde1e85c27",
 "phone.js": "9796c3fd464579d32e6ba49c5d5dfb67ad7fce7642fcbd16831dcf8ba7a35eec"
};
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME);
  await Promise.all(Object.entries(FILES).map(async ([f, sum]) => {
    const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw Error(f + ' ' + r.status);
    // a half-finished upload of a new version is refused, and the old version keeps working
    if (hex(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer())) !== sum) throw Error(f + ' is not the expected version');
    await c.put(f, r);
  }));
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(APP + '-') && k !== NAME) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME);
    return await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true }) || fetch(e.request);
  })());
});
