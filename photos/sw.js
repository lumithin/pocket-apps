/* Keeps a complete copy of this app on the device. Each version has its own store, and saved files and settings live elsewhere, so an update never touches them. */
const APP = 'photos', NAME = APP + '-e86900ff27';
const FILES = {
 "fonts/gabarito-latin-500-normal.woff2": "22aed4cee5be31d7345329d1e5da53e739f670e9726d4ddc49d08aa80cc87fcb",
 "fonts/gabarito-latin-700-normal.woff2": "ee9f3b6b93023fe5fde50ba1cb3772ccf1df9db05adff0e0673ca394def721a3",
 "icon-180.png": "4f0b0a75429c7af6285b61960f7b1c2dc04d24e648baa3f3fc402cdd1c261ee5",
 "icon-192.png": "48842803cc0a567404cc3f955f40b8ac1afde5c7ed3e5c2bce4ab2b8cf45441e",
 "icon-512.png": "1d4294365c4752bd455ed68c729d505765dd84bf52a8e2436b181b262b966641",
 "icon-mask.png": "b5af0bac51e778a2cecd608ce6b0c503ebeb02fd67d8c90ed248b9f14b3068ad",
 "index.html": "ce19690043f12aba8a5474ed0635638bf028c08fa26dbb8035302362e1d1caa7",
 "licenses.txt": "2ce8d984d5f0aeda261013e1540e7b240ca5e22f7fc352c740d4842a2e69bd4b",
 "manifest.webmanifest": "6533b88638686e67534fda2eb707e4def581e91028a1403134d5cc70b7ecce12",
 "phone.js": "3d4baa72d5d36a6e4626de1a969fde177b4d145b64df13fc7435fcf7578055d5"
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
