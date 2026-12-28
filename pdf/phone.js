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
    bar = make('div', 'position:fixed;z-index:60;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));max-width:520px;margin:auto;background:#1c1c1e;color:#fff;border-radius:14px;padding:12px 14px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:flex-end;box-shadow:0 4px 24px #0008;font:15px/1.4 system-ui,sans-serif');
    bar.setAttribute('role', 'status');
    const me = bar, close = make('button', BTN + 'background:#3a3a3c;color:#fff', label ? 'Later' : 'OK');
    close.onclick = () => me.remove();
    bar.append(make('span', 'flex:1 1 200px', text), close);
    if (label) { const b = make('button', BTN + 'background:#fff;color:#111', label); b.onclick = () => { me.remove(); act(); }; bar.append(b); }
    document.body.append(bar);
    if (ms) setTimeout(() => me.remove(), ms);
  }

  /* saving: the share sheet on a phone ("Save to Files", "Save Image"), a normal download on a computer */
  function tapToShare(file) { // iOS only opens the share sheet straight after a tap, so ask for one when making the file took too long
    const d = make('dialog', 'border:0;border-radius:18px;padding:20px;max-width:340px;width:88vw;margin:auto;background:#fff;color:#111;font:17px/1.4 system-ui,sans-serif;color-scheme:light');
    const row = make('div', 'display:flex;gap:10px;justify-content:flex-end;margin-top:16px'), no = make('button', BTN + 'background:#e9e9eb;color:#111', 'Not now'), yes = make('button', BTN + 'background:#111;color:#fff', 'Save or share');
    d.append(make('div', '', 'Your file is ready.'), row); row.append(no, yes); document.body.append(d); d.showModal();
    return new Promise((ok, bad) => {
      const end = (f, v) => { d.close(); d.remove(); f(v); };
      no.onclick = () => end(bad, { code: 'declined' }); d.oncancel = e => { e.preventDefault(); no.onclick(); };
      yes.onclick = () => navigator.share({ files: [file] }).then(() => end(ok), e => end(bad, e));
    });
  }
  async function save({ filename, data }) {
    const file = new File([data], filename, { type: data.type || 'application/octet-stream' });
    const phone = ios || matchMedia('(pointer: coarse)').matches;
    if (phone && navigator.canShare?.({ files: [file] })) {
      try {
        try { await navigator.share({ files: [file] }); }
        catch (e) { if (e?.name !== 'NotAllowedError') throw e; await tapToShare(file); }
      } catch (e) { throw e?.name === 'AbortError' || e?.code === 'declined' ? { code: 'declined' } : { code: 'failed', why: e }; }
      return 'shared';
    }
    if (ios && installed) throw { code: 'failed' }; // a plain download traps an installed iOS app on a screen with no way back
    const u = URL.createObjectURL(data), a = make('a', 'display:none'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
    return 'downloaded';
  }

  /* offline copy and updates */
  const seen = { get(k) { try { return localStorage.getItem('phone.' + k + location.pathname); } catch { return '1'; } }, set(k) { try { localStorage.setItem('phone.' + k + location.pathname, '1'); } catch {} } };
  async function start() {
    if (ios && !installed) tell('To install: tap Share, then Add to Home Screen. Keep “Open as Web App” on and tap Add. Then use the icon, because it keeps its own files.');
    if (installed) navigator.storage?.persist?.().catch(() => {});
    if (!navigator.serviceWorker) return;
    let reg; const had = !!navigator.serviceWorker.controller;
    try { reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); } catch { return; }
    const offer = () => { if (reg.waiting && navigator.serviceWorker.controller) tell('A new version is ready. Your saved things stay.', 'Update', () => { asked = true; reg.waiting?.postMessage('update'); }); };
    let asked = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
    offer();
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(); }); });
    navigator.serviceWorker.ready.then(() => { if (installed && !had && !seen.get('ready')) { seen.set('ready'); tell('Ready. This app now works without internet.', null, null, 6000); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }
  addEventListener('load', start);
  return { ios, installed, save, tell };
})();
