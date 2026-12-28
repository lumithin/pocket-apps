/* fit-data.js: keeps this app's data on the phone, under the same names as every version before it. */
{
const KEY = 'fit.data.v1', clone = v => JSON.parse(JSON.stringify(v));
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let docs = read();
const subs = new Set(), tellAll = () => { for (const s of [...subs]) s(); };
// change only the one record, on top of what's stored right now, so a second open tab never undoes the first
const write = change => { const next = { ...read() }; change(next); localStorage.setItem(KEY, JSON.stringify(next)); docs = next; tellAll(); }; // storage first: if it's full, nothing changes on screen
addEventListener('storage', e => { if (e.key === KEY || e.key === null) { docs = read(); tellAll(); } });
const snap = p => ({ id: p.split('/').pop(), exists: p in docs, metadata: { fromCache: false }, data: () => p in docs ? clone(docs[p]) : undefined });
const watch = (fn, bad) => { const go = () => { try { fn(); } catch (e) { bad ? bad(e) : console.error(e); } }; subs.add(go); queueMicrotask(go); return () => subs.delete(go); };
const doc = p => ({ set: async v => write(d => { d[p] = clone(v); }), delete: async () => write(d => { delete d[p]; }), onSnapshot: (f, bad) => watch(() => f(snap(p)), bad) });
const inside = p => Object.keys(docs).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).map(snap);
const collection = p => ({ onSnapshot: (f, bad) => watch(() => f({ docs: inside(p), metadata: { fromCache: false } }), bad) });
window.claude = { use: async n => ({ db: { doc, collection }, user: { id: async () => 'me' } })[n] || null };
}
