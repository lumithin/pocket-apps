/* fit-data.js: keeps this app's data on the phone, under the same names as every version before it. */
{
const KEY = 'fit.data.v1', clone = v => JSON.parse(JSON.stringify(v));
let docs = {}; try { docs = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const subs = new Set();
const write = next => { localStorage.setItem(KEY, JSON.stringify(next)); docs = next; for (const s of [...subs]) s(); }; // storage first: if it's full, nothing changes on screen
const snap = p => ({ id: p.split('/').pop(), exists: p in docs, metadata: { fromCache: false }, data: () => p in docs ? clone(docs[p]) : undefined });
const watch = (fn, bad) => { const go = () => { try { fn(); } catch (e) { bad ? bad(e) : console.error(e); } }; subs.add(go); queueMicrotask(go); return () => subs.delete(go); };
const doc = p => ({ set: async v => write({ ...docs, [p]: clone(v) }), delete: async () => { const n = { ...docs }; delete n[p]; write(n); }, onSnapshot: (f, bad) => watch(() => f(snap(p)), bad) });
const inside = p => Object.keys(docs).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).map(snap);
const collection = p => ({ onSnapshot: (f, bad) => watch(() => f({ docs: inside(p), metadata: { fromCache: false } }), bad) });
window.claude = { use: async n => ({ db: { doc, collection }, user: { id: async () => 'me' } })[n] || null };
}
