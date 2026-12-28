/* Keeps a complete copy of this app on the device. Each version has its own store, and saved files and settings live elsewhere, so an update never touches them. */
const APP = 'pdf', NAME = APP + '-791b3f2f2b';
const FILES = {
 "icon-180.png": "fedeca2e790b3bc7ba7d38a64aefcedb1b5d71c7cbb456a9c042bcdab121ea88",
 "icon-192.png": "5bd0a22023b108295c076039ab03140bf9172c4363b9cf8e70e223e437d487f5",
 "icon-512.png": "0c978d5206db3ad0578fa27d3522edfd1ec6319814dd587e8ec98649ea3deb2d",
 "icon-mask.png": "49b94edc6b346c3e727ad900cbefae274713ecb122b7c3f19a66354a835c98c4",
 "index.html": "e4feaf179e31c4f3d27168c1d5a79a64e2cbc209f459c445ed4fb9ecaa341fd2",
 "lib/fonts/caveat-latin-ext.woff2": "6b2d69ede08a6e302867ad5be6617e5b07569d90996d58dfba74d3df9069b112",
 "lib/fonts/caveat-latin.woff2": "64e0cfdfd2d6a58119d28f5ca308da6bef3bc42efad1f11d22db6b54a69eda2c",
 "lib/fonts/dancing-latin-ext.woff2": "7473333e9132196470502672f8efb87027fe312a1658f9213069cbecd64124f6",
 "lib/fonts/dancing-latin.woff2": "264960c35e4c55ab12980af5f3da9a28766099a560916be27ed10cc3dec050ae",
 "lib/fonts/hanken-latin-ext.woff2": "19b66dd5a7d0e60afe2dd881d5267d3d718f4ec68adfb0dfc1962d34c0231fec",
 "lib/fonts/hanken-latin.woff2": "d13336905b9d4300fcc457ec86a8d1ae52b64ee16fa9e208c6e81e061af51c85",
 "lib/fonts/vibes-latin-ext.woff2": "6892f22484a814fbdede31b822e420fbe4c19d07dee01b6ca528701b905bb822",
 "lib/fonts/vibes-latin.woff2": "80702a61a2f7662ad2728f6583a27dc7211d559b6f5d9df6311e4b54ae737ea1",
 "lib/pdf-lib.min.js": "205d2c163982f2d3f4cc6472a86e2d36ae0ac4093f3761093322dd0ba987f8e4",
 "lib/pdf.min.js": "978fd1b2d134a98e98966186a97777bebf87d8e770dadab1ece3687e21a5aa6c",
 "lib/pdf.worker.min.js": "38cde5311957b86bc3669f93e7d2566de333a90055ed6635bef60d9bf00e96f2",
 "licenses.txt": "cd88b54dbd6ed455bec0cd3f459109a894271cc5877a0a15504744ab2fa41b72",
 "manifest.webmanifest": "1096b6c8228dc4db1daa39b49a00a43a8b07561a3e3ffd50db8c5f48305e88bd",
 "phone.js": "4da64b1a3dca043eb4ec43c4893015d73b6ed67ac5b6ff3d4bfb58233acf3ac2"
};
// Big parts that are fetched only when first needed (phone.js puts them here, checked). The store is shared by all versions, so an update doesn't download them again.
const LATER = {
 "lib/tesseract-core.wasm.js": "9d7c43fb206dc9f48475228b46bf35f888fa9e6259da2e67d5a75c77049f2dc7",
 "lib/tesseract-worker.min.js": "4542118159bc4ae7d3de7b242005f40d1dfce0e30f35a39c508060653e85fde6",
 "lib/tesseract.min.js": "9a4661785817fa85e73085494f15a90273783d55a6cced31815b76ab5713b074",
 "lib/words-eng.js": "03030d87d7399b24e0bb342bbffb03c5eb9946bcb5dd7d20e33f3c24ab192795",
 "lib/words-spa.js": "239de99b83a08f6b7540f15ae813b984e50a841ed5049019a2297dd624ae7dad"
}, KEEP = APP + '~later', at = f => f + '?' + LATER[f];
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
