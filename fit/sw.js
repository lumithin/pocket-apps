/* Keeps a complete copy of this app on the device. Each version has its own store, and saved files and settings live elsewhere, so an update never touches them. */
const APP = 'fit', NAME = APP + '-48fe1c3a6c';
const FILES = {
 "fit-data.js": "834912fddf295bd4177f481b488b8671c9c0daafc241d2e8aaaf06a8b4588ae7",
 "fit-ui.js": "55b60db5079e7f5fda2fc470715ed6c2ba5131ae763bcc94aca9280d7cef201d",
 "fonts/barlow-condensed-latin-600-normal.woff2": "1db1bfc7c7e6edde1d77eadf04a87b4faa074e79a3b3cf8134fa6d1e0553e3a7",
 "fonts/barlow-condensed-latin-700-normal.woff2": "7b0a1a64379e090390b827e6ec2a31d8829e4cba228c5d779184edb73bad8edf",
 "fonts/barlow-latin-400-normal.woff2": "ecda3dececea6918d19387ac89daa048fad345cbbb42abdbc8a151a6bdcf5e3a",
 "fonts/barlow-latin-500-normal.woff2": "2bb52fb4fc06f72bb4207d0ef3961530ae27fb9cddbda5581d70b14ba44e3d4e",
 "fonts/barlow-latin-600-normal.woff2": "87bea23eaaaeb69ed2a687734cdb54e8dd37f9abd02b19501d744a20e154e77a",
 "icon-180.png": "7db07e0d92177b7dd7421eabd92614936b28db27a71fea0dfc1d6bb854355c53",
 "icon-192.png": "fd2ded916653a10516ef410f3c802b7f52ad41353a88e8f40efcf47e6df13719",
 "icon-512.png": "dc401c52426cdbfd369a191b798f3ba79f18f0b2aff0b546f578e4d3b6d446df",
 "index.html": "a8411686adf158db85325bf5ccc69dad4ab9508e1b43cd7baca498212ec781bd",
 "licenses.txt": "96a9d785ae17e8e60af307c56f52cafc3dfee0af9eade702e61d8659a06857dd",
 "manifest.webmanifest": "353b6700d3c0d7626194d980bcc2f0f17c99fc2d3c33f561aceebc29326e1d38",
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
