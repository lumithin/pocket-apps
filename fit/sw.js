/* Keeps a complete copy of this app on the device. Each version has its own store, and saved files and settings live elsewhere, so an update never touches them. */
const APP = 'fit', NAME = APP + '-15b4a61235';
const FILES = {
 "fit-data.js": "318fc9154bd5fd8e6b0bff27ce241618f89cf1c9481b48d5e530547d083a97ea",
 "fonts/barlow-condensed-latin-600-normal.woff2": "1db1bfc7c7e6edde1d77eadf04a87b4faa074e79a3b3cf8134fa6d1e0553e3a7",
 "fonts/barlow-condensed-latin-700-normal.woff2": "7b0a1a64379e090390b827e6ec2a31d8829e4cba228c5d779184edb73bad8edf",
 "fonts/barlow-latin-400-normal.woff2": "ecda3dececea6918d19387ac89daa048fad345cbbb42abdbc8a151a6bdcf5e3a",
 "fonts/barlow-latin-500-normal.woff2": "2bb52fb4fc06f72bb4207d0ef3961530ae27fb9cddbda5581d70b14ba44e3d4e",
 "fonts/barlow-latin-600-normal.woff2": "87bea23eaaaeb69ed2a687734cdb54e8dd37f9abd02b19501d744a20e154e77a",
 "icon-180.png": "e4f795dcdc11fba4d76ae720907588f227a4138fa9e92e7ba82a4ee0614ed3bc",
 "icon-192.png": "e71f5ea3f00cb6579ae5056224fcc0416b5fc3ae1cbe505dfc75360249829d02",
 "icon-512.png": "89cf33b5dd65d47f10ce139104febac054635b8d74cacd3d5210f9a6bc613acf",
 "icon-mask.png": "3609474562942fdb5c24b4612d65056a0297cdeeab63abcd4c985575ff85231d",
 "index.html": "0f41350aefab7cec09b6396b486a0dcedd0c7164268951ae6ae2ea793d5ad71c",
 "licenses.txt": "cd88b54dbd6ed455bec0cd3f459109a894271cc5877a0a15504744ab2fa41b72",
 "manifest.webmanifest": "d9c8832e2d1df12abfec80c3766edd235b91db8d021990c6e439a645f345bda9",
 "phone.js": "4da64b1a3dca043eb4ec43c4893015d73b6ed67ac5b6ff3d4bfb58233acf3ac2"
};
// Big parts that are fetched only when first needed (phone.js puts them here, checked). The store is shared by all versions, so an update doesn't download them again.
const LATER = {}, KEEP = APP + '~later', at = f => f + '?' + LATER[f];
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
    return await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true }) || fetch(e.request);
  })());
});
