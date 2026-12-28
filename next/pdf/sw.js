/* Keeps a complete copy of this app on the device. Each version has its own store, and saved files and settings live elsewhere, so an update never touches them. */
const APP = 'pdf', NAME = APP + '-da062e4c15';
const FILES = {
 "fonts/hanken-grotesk-latin-wght-normal.woff2": "d13336905b9d4300fcc457ec86a8d1ae52b64ee16fa9e208c6e81e061af51c85",
 "icon-180.png": "cf2a79f9b5c0bf0b3b6a92746a7a8db69bee4c2870e6f6e05cc0f4d0f994d8e8",
 "icon-192.png": "b7e87139643e5cecd9500634cb2b23d829dd7072d45ce85e16f11f69fc93c1d8",
 "icon-512.png": "dbce54a3e30dbd1c1ced52c488dcf724afe8baecdf7fbefe17c1eff872c71e40",
 "index.html": "454c98c8ce6ec70d8566b2570d3442ca93c484c66359da6a1ae8dfece4bd9c90",
 "lib/pdf-lib.min.js": "278627f3a5e3efa95e77ab565f10831d3cdb9cbb617ef8388d6ff4bf962d4887",
 "lib/pdf.min.js": "978fd1b2d134a98e98966186a97777bebf87d8e770dadab1ece3687e21a5aa6c",
 "lib/pdf.worker.min.js": "38cde5311957b86bc3669f93e7d2566de333a90055ed6635bef60d9bf00e96f2",
 "licenses.txt": "96a9d785ae17e8e60af307c56f52cafc3dfee0af9eade702e61d8659a06857dd",
 "manifest.webmanifest": "18c9c28cc196becae1826dee4e48788a80156682a08e368200f5bc16d412c497",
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
