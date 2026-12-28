/* Keeps a complete copy of this app on the device. Each version has its own store, and saved files and settings live elsewhere, so an update never touches them. */
const APP = 'fit', NAME = APP + '-80aa413ecf';
const FILES = {
 "fit-data.js": "834912fddf295bd4177f481b488b8671c9c0daafc241d2e8aaaf06a8b4588ae7",
 "fit-ui.js": "e508af0a0717258d109cecfe28fcacd4f5c6e4a52bb5f2cea59e478bc3e42362",
 "fonts/barlow-condensed-latin-600-normal.woff2": "1db1bfc7c7e6edde1d77eadf04a87b4faa074e79a3b3cf8134fa6d1e0553e3a7",
 "fonts/barlow-condensed-latin-700-normal.woff2": "7b0a1a64379e090390b827e6ec2a31d8829e4cba228c5d779184edb73bad8edf",
 "fonts/barlow-latin-400-normal.woff2": "ecda3dececea6918d19387ac89daa048fad345cbbb42abdbc8a151a6bdcf5e3a",
 "fonts/barlow-latin-500-normal.woff2": "2bb52fb4fc06f72bb4207d0ef3961530ae27fb9cddbda5581d70b14ba44e3d4e",
 "fonts/barlow-latin-600-normal.woff2": "87bea23eaaaeb69ed2a687734cdb54e8dd37f9abd02b19501d744a20e154e77a",
 "icon-180.png": "e4f795dcdc11fba4d76ae720907588f227a4138fa9e92e7ba82a4ee0614ed3bc",
 "icon-192.png": "e71f5ea3f00cb6579ae5056224fcc0416b5fc3ae1cbe505dfc75360249829d02",
 "icon-512.png": "89cf33b5dd65d47f10ce139104febac054635b8d74cacd3d5210f9a6bc613acf",
 "icon-mask.png": "3609474562942fdb5c24b4612d65056a0297cdeeab63abcd4c985575ff85231d",
 "index.html": "7e217b345daa5f9e74c3e8478c526e34d915d8fc7a0cd6f4f6f89d5d2e16cdca",
 "licenses.txt": "2ce8d984d5f0aeda261013e1540e7b240ca5e22f7fc352c740d4842a2e69bd4b",
 "manifest.webmanifest": "d9c8832e2d1df12abfec80c3766edd235b91db8d021990c6e439a645f345bda9",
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
