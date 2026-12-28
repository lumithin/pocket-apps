/* fit-data.js: keeps this app's data on the phone, reads charts without internet, and moves data in and out as text. */
{
const KEY = 'fit.data.v1', ME = 'data/users/me/';
const clone = v => JSON.parse(JSON.stringify(v));
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
let docs = load(); const subs = new Set();
const write = next => { localStorage.setItem(KEY, JSON.stringify(next)); docs = next; for (const s of [...subs]) s(); };
const snap = p => ({ id: p.split('/').pop(), exists: p in docs, metadata: { fromCache: false }, data: () => p in docs ? clone(docs[p]) : undefined });
const watch = (fn, bad) => { const go = () => { try { fn(); } catch (e) { bad ? bad(e) : console.error(e); } }; subs.add(go); queueMicrotask(go); return () => subs.delete(go); };
const doc = p => ({ id: p.split('/').pop(), path: p, get: async () => snap(p),
  set: async (v, o) => write({ ...docs, [p]: clone(o?.merge ? { ...docs[p], ...v } : v) }), update: async v => write({ ...docs, [p]: clone({ ...docs[p], ...v }) }),
  delete: async () => { const n = { ...docs }; delete n[p]; write(n); }, onSnapshot: (f, bad) => watch(() => f(snap(p)), bad) });
const inside = p => Object.keys(docs).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/'));
const all = p => { const d = inside(p).map(snap); return { docs: d, size: d.length, empty: !d.length, metadata: { fromCache: false }, forEach: f => d.forEach(f) }; };
const collection = p => ({ path: p, doc: id => doc(p + '/' + id), get: async () => all(p), onSnapshot: (f, bad) => watch(() => f(all(p)), bad) });

/* ---- reading a chart as text, with plain rules and no guessing: anything that doesn't line up is refused ---- */
const WORDS = [['inseam', /inseam|inside leg/i], ['sleeve', /sleeve|\barm\b/i], ['chest', /chest|bust|pit to pit|\bwidth\b/i], ['waist', /waist|belly/i], ['hem', /\bhem\b|bottom width/i], ['hip', /hips?\b|\bseat\b/i], ['shoulder', /shoulders?\b/i], ['neck', /neck|collar/i], ['length', /length/i]];
const colOf = s => WORDS.find(([, r]) => r.test(s))?.[0];
const SIZE = /^(?:x{0,5}s|m|l|x{1,6}l|[1-8]xl?|small|medium|large)[\s-]*(?:t|tall|lt|big)?$/i;
const isSize = s => SIZE.test(s.trim()), isTall = s => /(?:t|tall)$/i.test(s.trim());
const NUM = String.raw`\d+(?:[.,]\d+)?(?:\s*[½¼¾⅛⅜⅝⅞]|\s+\d+\/\d+)?`, VAL = new RegExp(`${NUM}\\s*(?:["”″]|in\\b|cm\\b)?(?:\\s*(?:-|–|—|to)\\s*${NUM})?|(?<=^|\\s)(?:-|–|—|n\\/a)(?=\\s|$)`, 'gi');
const vals = s => (s.match(VAL) || []).map(v => /\d/.test(v) ? v.replace(/["”″]|\bin\b|\bcm\b/gi, '').trim() : null);
const cut = l => l.split(/\t|\||\s{2,}|;/).map(x => x.trim()).filter(Boolean);
function table(text) {
  const lines = text.replace(/\u00a0/g, ' ').split(/\r?\n/).map(l => l.trim()).filter(Boolean), rows = [];
  const add = (size, cols, v) => { if (v.length !== cols.length) return false; const o = { size: size.trim(), tall: isTall(size) }; cols.forEach((c, i) => { if (c && v[i] && !o[c]) o[c] = v[i]; }); rows.push(o); return true; };
  const lead = l => { const m = l.match(/^((?:x{0,5}s|m|l|x{1,6}l|[1-8]xl?|small|medium|large)(?:[\s-]*(?:tall|t))?)(?=[\s:,|]|$)[\s:,|]*(.*)$/i); return m && isSize(m[1]) ? [m[1], m[2]] : null; };
  // sizes down the side, labels inside each line: "L chest 42-44 length 30"
  for (const l of lines) { const s = lead(l); if (!s) continue; const parts = s[1].match(/[a-z][a-z ]*[:\s]*[^a-z]+/gi) || [], o = { size: s[0], tall: isTall(s[0]) }; for (const p of parts) { const c = colOf(p), v = vals(p.replace(/^[a-z :]+/i, '')); if (c && v.length === 1 && v[0]) o[c] = v[0]; } if (Object.keys(o).length > 2) rows.push(o); }
  if (rows.length) return rows;
  // one cell per line, the way some phones paste a table
  const first = lines.findIndex(isSize);
  if (first > 0 && lines.slice(first).filter(isSize).length > 1 && lines.every(l => cut(l).length === 1) && !lines.slice(0, first).some(l => /\d/.test(l))) {
    const head = lines.slice(0, first), h = head.findIndex(x => /^sizes?$/i.test(x)), cols = head.slice(h + 1).map(colOf), n = cols.length;
    if (n && (lines.length - first) % (n + 1) === 0) { for (let i = first; i < lines.length; i += n + 1) if (!isSize(lines[i]) || !add(lines[i], cols, lines.slice(i + 1, i + 1 + n).map(x => vals(x)[0] ?? null))) return []; if (cols.some(Boolean)) return rows; }
    rows.length = 0;
  }
  // a heading line, then one line per size; or sizes across the top, one line per measurement
  for (let i = 0; i < lines.length; i++) {
    const cells = cut(lines[i]), loose = cells.length > 1 ? cells : lines[i].split(/\s+/);
    const sizes = loose.filter(isSize);
    if (sizes.length > 1 && sizes.length >= loose.length - 1) {
      const got = sizes.map(s => ({ size: s, tall: isTall(s) })); let n = 0;
      for (const l of lines.slice(i + 1)) { const c = colOf(l.replace(/\d.*/, '')), v = vals(l.replace(/^[^\d–—-]+/, '')); if (!c) continue; if (v.length !== sizes.length) return []; v.forEach((x, k) => { if (x && !got[k][c]) got[k][c] = x; }); n++; }
      if (n) return got;
    }
    const heads = (cells.length > 1 ? cells : lines[i].match(/sleeve length|body length|arm length|pit to pit|inside leg|bottom width|[a-z]+/gi) || []).map(x => x.replace(/\(.*?\)/g, '').trim()).filter(x => x && !/^(?:sizes?|in|inches|cm)$/i.test(x)), cols = heads.map(colOf);
    if (cols.some(Boolean) && !/\d/.test(lines[i]) && !lead(lines[i])) {
      for (const l of lines.slice(i + 1)) { const s = lead(l); if (s && !add(s[0], cols, vals(s[1]))) return []; }
      if (rows.length) return rows;
    }
  }
  return [];
}
function readText(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a >= 0 && b > a) { try { const j = JSON.parse(text.slice(a, b + 1).replace(/[“”]/g, '"')); if (j && (Array.isArray(j.charts) || Array.isArray(j.sizes))) return j; } catch {} throw { code: 'invalid_json' }; }
  const sizes = table(text); if (!sizes.length) throw { code: 'invalid_json' };
  const kind = [['jacket', /jacket|coat|outerwear/i], ['hoodie', /hoodie|sweater|sweatshirt|fleece/i], ['polo', /polo/i], ['dress', /dress shirt|button/i], ['shorts', /\bshorts\b/i], ['pants', /pants|jeans|trousers|chinos/i], ['tee', /t-?shirt|\btees?\b/i]].find(([, r]) => r.test(text))?.[0] || '';
  return { charts: [{ category: kind, unit: /\bcm\b|centimet/i.test(text) && !/\binch|\bin\b|["”″]/i.test(text) ? 'cm' : 'in', basis: /laid flat|pit to pit|chest width|half chest|(?:1\/2|½) chest/i.test(text) ? 'flat' : 'unclear', sizes }] };
}
const sample = { limits: async () => ({ images: null }), json: async prompt => readText(prompt.split('CHART TEXT:\n').slice(1).join('CHART TEXT:\n')) };

/* ---- moving data: "FIT1:" and then the saved items as base64 text ---- */
const pack = () => { const o = {}; for (const k in docs) if (k.startsWith(ME)) o[k.slice(ME.length)] = docs[k]; const b = new TextEncoder().encode(JSON.stringify({ v: 1, docs: o })); let s = ''; for (const x of b) s += String.fromCharCode(x); return 'FIT1:' + btoa(s); };
const unpack = t => {
  const m = String(t).replace(/\s+/g, '').match(/FIT1:([A-Za-z0-9+/=]+)/); if (!m) return null;
  try {
    const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)))), out = {};
    if (j.v !== 1 || !j.docs) return null;
    for (const [k, v] of Object.entries(j.docs)) if (/^[\w-]+(?:\/[\w-]+)*$/.test(k) && !/__proto__/.test(k) && v && typeof v === 'object') out[ME + k] = v;
    return Object.keys(out).length ? out : null;
  } catch { return null; }
};
window.FitData = { pack, unpack, readText, count: () => Object.keys(docs).length, put: o => write({ ...docs, ...clone(o) }) };
window.claude = { use: async n => ({ db: { doc, collection }, user: { id: async () => 'me' }, sample })[n] || null };
}
