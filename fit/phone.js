/* phone.js: what an installed app needs and a web page doesn't. Offline copy, updates, keeping data, and saving through the share sheet. */
window.Phone = (() => {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const make = (tag, css, text) => { const e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; };
  const BTN = 'font:600 16px/1.2 system-ui,sans-serif;min-height:44px;padding:10px 16px;border-radius:10px;border:0;cursor:pointer;';

  /* a small bar at the bottom: install steps, "ready offline", or "new version" */
  let bar;
  function tell(text, label, act, ms) {
    bar?.remove();
    bar = make('div', 'position:fixed;z-index:60;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom) + var(--lift, 0px));max-width:520px;margin:auto;background:#1c1c1e;color:#fff;border:1px solid #ffffff2e;border-radius:16px;padding:12px 14px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:flex-end;box-shadow:0 4px 24px #0008;font:15px/1.4 system-ui,sans-serif');
    bar.setAttribute('role', 'status');
    bar.id = 'phonebar'; const me = bar, close = make('button', BTN + 'background:#3a3a3c;color:#fff', label ? 'Later' : 'OK');
    close.onclick = () => me.remove();
    const row = make('div', 'display:flex;gap:8px;margin-left:auto'); row.append(close); bar.append(make('span', 'flex:1 1 180px;text-wrap:balance', text), row);
    if (label) { const b = make('button', BTN + 'background:#fff;color:#111', label); b.onclick = () => act(b, me); row.append(b); }
    document.body.append(bar);
    if (ms) setTimeout(() => me.remove(), ms);
  }

  /* saving: the share sheet on a phone ("Save to Files", "Save Image"), a normal download on a computer */
  function tapToShare(files) { // iOS only opens the share sheet straight after a tap, so ask for one when making the file took too long
    const d = make('dialog', 'border:0;border-radius:18px;padding:20px;max-width:340px;width:88vw;margin:auto;background:light-dark(#fff,#2c2c2e);color:light-dark(#111,#fff);font:17px/1.4 system-ui,sans-serif');
    const row = make('div', 'display:flex;gap:10px;justify-content:flex-end;margin-top:16px'), no = make('button', BTN + 'background:light-dark(#e9e9eb,#48484a);color:inherit', 'Not now'), yes = make('button', BTN + 'background:light-dark(#111,#fff);color:light-dark(#fff,#111)', 'Save or share');
    d.append(make('div', '', files.length > 1 ? `Your ${files.length} files are ready.` : 'Your file is ready.'), row); row.append(no, yes); document.body.append(d); d.showModal();
    return new Promise((ok, bad) => {
      const end = (f, v) => { d.close(); d.remove(); f(v); };
      no.onclick = () => end(bad, { code: 'declined' }); d.oncancel = e => { e.preventDefault(); no.onclick(); };
      yes.onclick = () => navigator.share({ files }).then(() => end(ok), e => end(bad, e));
    });
  }
  // one share sheet for one file or several, so "Save 5 Images" is a single tap
  async function saveAll(list) {
    const files = list.map(({ filename, data }) => new File([data], filename, { type: data.type || 'application/octet-stream' }));
    const phone = ios || matchMedia('(pointer: coarse)').matches;
    if (phone && navigator.canShare?.({ files })) {
      try {
        try { await navigator.share({ files }); }
        catch (e) { if (e?.name !== 'NotAllowedError') throw e; await tapToShare(files); }
      } catch (e) { throw e?.name === 'AbortError' || e?.code === 'declined' ? { code: 'declined' } : { code: 'failed', why: e }; }
      return 'shared';
    }
    if (ios && installed) throw { code: 'failed' }; // a plain download traps an installed iOS app on a screen with no way back
    for (const [i, f] of files.entries()) {
      if (i) await new Promise(ok => setTimeout(ok, 300)); // browsers drop downloads that start together
      const u = URL.createObjectURL(f), a = make('a', 'display:none'); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 60000);
    }
    return 'downloaded';
  }
  const save = one => saveAll([one]);

  /* offline copy and updates */
  const busy = () => !!document.querySelector('[data-busy]:not([hidden])'); // in the middle of a file or photo: the update offer waits until they're done
  let later;
  const seen = { get(k) { try { return localStorage.getItem('phone.' + k + location.pathname); } catch { return '1'; } }, set(k) { try { localStorage.setItem('phone.' + k + location.pathname, '1'); } catch {} } };
  async function start() {
    if (ios && !installed && !location.hash) tell('To install: tap Share, then Add to Home Screen. Keep “Open as Web App” on and tap Add. Then use the icon, because it keeps its own files.');
    if (installed) navigator.storage?.persist?.().catch(() => {});
    if (!navigator.serviceWorker) return;
    const sw = navigator.serviceWorker, had = !!sw.controller; let reg, asked = false, told = false, shown = false;
    // The copy for offline use. If the download is cut short, say so once and try again as soon as there's a connection.
    const short = () => { if (installed && !sw.controller && !reg?.active && !told) { told = true; tell(navigator.onLine === false ? 'You’re offline, and this app hasn’t finished saving itself yet. Open it once with internet.' : 'This app hasn’t finished saving itself for offline use. Keep it open for a moment while you’re online.'); } };
    const get = async () => {
      try { reg = await sw.register('sw.js', { updateViaCache: 'none' }); } catch { return short(); }
      watch(reg.installing); offer();
      if (!reg.hooked) { reg.hooked = true; reg.addEventListener('updatefound', () => watch(reg.installing)); }
    };
    const watch = w => { if (!w || w.seen) return; w.seen = true; w.addEventListener('statechange', () => { if (w.state === 'installed') offer(); if (w.state === 'redundant') short(); }); };
    // An update waits for a tap. Everything typed or drawn is saved first, and only then does the new version take over.
    const offer = () => { if (!reg?.waiting || !sw.controller || asked || shown) return; if (busy()) return void (later = offer); shown = true; tell('A new version is ready. Your saved things stay.', 'Update', (b, me) => {
      asked = true; b.disabled = true; b.textContent = 'Updating…'; b.previousElementSibling?.remove();
      document.activeElement?.blur?.(); dispatchEvent(new Event('pagehide'));
      setTimeout(() => reg.waiting ? reg.waiting.postMessage('update') : location.reload(), 1200);
      setTimeout(() => { asked = shown = false; me.remove(); tell('The update didn’t start. Close the app, open it again and tap Update.'); }, 15000);
    }); };
    sw.addEventListener('controllerchange', () => { if (asked) location.reload(); });
    await get();
    sw.ready.then(() => { if (installed && !had && !seen.get('ready')) { seen.set('ready'); tell('Ready. This app now works without internet.', null, null, 6000); } });
    addEventListener('online', () => { told = false; if (!reg?.active) get(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg?.active ? reg.update().catch(() => {}) : get(); });
  }

  /* big parts an app needs only sometimes (window.LATER: name -> [fingerprint, size]): fetched once, checked, then kept for offline use */
  const LATER = window.LATER || {}, store = () => caches.open(location.pathname.replace(/[^/]*$/, '').split('/').filter(Boolean).pop() + '~later'), at = f => f + '?' + LATER[f][0];
  async function kept(list) { try { const c = await store(); return (await Promise.all(list.map(f => c.match(at(f))))).every(Boolean); } catch { return false; } }
  async function fetchParts(list, step = () => {}) {
    let c; try { c = await store(); } catch { return; } // no store here (a private window): the page loads the parts straight from the site
    const need = []; for (const f of list) if (!await c.match(at(f))) need.push(f);
    const all = need.reduce((n, f) => n + LATER[f][1], 0); let got = 0;
    for (const f of need) {
      step(Math.floor(got / all * 100)); let bytes;
      try {
        const r = await fetch(at(f), { cache: 'no-store' }); if (!r.ok) throw 0;
        const chunks = [], read = r.body.getReader(); let n = 0;
        for (;;) { const { done, value } = await read.read(); if (done) break; chunks.push(value); n += value.length; try { step(Math.min(99, Math.floor((got + n) / all * 100))); } catch (e) { read.cancel().catch(() => {}); throw e; } }
        bytes = new Uint8Array(n); let i = 0; for (const x of chunks) { bytes.set(x, i); i += x.length; }
        const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(x => x.toString(16).padStart(2, '0')).join(''); if (sum !== LATER[f][0]) throw 0;
      } catch (e) { throw e?.message === 'stop' ? e : Error('load'); }
      got += bytes.length;
      try { await c.put(at(f), new Response(bytes, { headers: { 'content-type': 'text/javascript' } })); } catch { return; } // no room to keep it: still usable while online
    }
  }

  /* the strip behind the clock and battery takes the color of whatever is at the top of the screen */
  function tint() {
    const meta = document.querySelector('meta[name=theme-color]'); if (!meta || !document.elementFromPoint) return;
    let e = document.elementFromPoint(innerWidth / 2, 1), c = '';
    while (e && !c) { const b = getComputedStyle(e).backgroundColor; if (b && b !== 'transparent' && !/,\s*0\)$|\/\s*0\)$/.test(b)) c = b; e = e.parentElement; }
    if (c && meta.content !== c) meta.content = c;
  }
  let due; const soon = () => { clearTimeout(due); due = setTimeout(() => { tint(); if (later && !busy()) { const f = later; later = null; f(); } }, 120); };
  addEventListener('load', () => {
    tint(); addEventListener('scroll', soon, { passive: true, capture: true }); addEventListener('resize', soon);
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', soon);
    new MutationObserver(soon).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
  });
  addEventListener('load', start);
  return { ios, installed, save, saveAll, tell, kept, fetchParts };
})();
