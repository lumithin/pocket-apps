/* Keeps a complete copy of this app on the device. Each version has its own store, and saved files and settings live elsewhere, so an update never touches them. */
const APP = 'pdf', NAME = APP + '-bd62a7bc68';
const FILES = {
 "fonts/hanken-grotesk-latin-wght-normal.woff2": "d13336905b9d4300fcc457ec86a8d1ae52b64ee16fa9e208c6e81e061af51c85",
 "icon-180.png": "fedeca2e790b3bc7ba7d38a64aefcedb1b5d71c7cbb456a9c042bcdab121ea88",
 "icon-192.png": "5bd0a22023b108295c076039ab03140bf9172c4363b9cf8e70e223e437d487f5",
 "icon-512.png": "0c978d5206db3ad0578fa27d3522edfd1ec6319814dd587e8ec98649ea3deb2d",
 "icon-mask.png": "49b94edc6b346c3e727ad900cbefae274713ecb122b7c3f19a66354a835c98c4",
 "index.html": "5675a30106bd7770d007fb21ddc148592479857c1bb76ef3d194b94e54ff6638",
 "lib/pdf-lib.min.js": "278627f3a5e3efa95e77ab565f10831d3cdb9cbb617ef8388d6ff4bf962d4887",
 "lib/pdf.min.js": "978fd1b2d134a98e98966186a97777bebf87d8e770dadab1ece3687e21a5aa6c",
 "lib/pdf.worker.min.js": "38cde5311957b86bc3669f93e7d2566de333a90055ed6635bef60d9bf00e96f2",
 "licenses.txt": "2ce8d984d5f0aeda261013e1540e7b240ca5e22f7fc352c740d4842a2e69bd4b",
 "manifest.webmanifest": "1096b6c8228dc4db1daa39b49a00a43a8b07561a3e3ffd50db8c5f48305e88bd",
 "phone.js": "9addaff8e8266252fa015dcb30e92507107f1ab800cbd49a21215a75f20eb1bf"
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
