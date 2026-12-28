/* fit-ui.js: the parts of the page that exist only in the installed app. */
{
const $ = i => document.getElementById(i);
const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} a.remove(); return ok; } };
$('askClaude').onclick = async () => {
  const p = window.FitPrompt(), ok = await copy(p.text);
  $('askPic').textContent = p.brand ? `Send it. Claude looks for ${p.brand}’s size chart on the web.` : 'Add your pictures of the chart and send it. To have Claude look for a brand instead, type the brand at the top first and copy again.';
  $('askSteps').hidden = false; $('askMsg').textContent = ok ? 'Copied. Now:' : 'Copying was blocked. Tap the link again, or tap Type a chart in. The steps are:';
};
window.FitAsk = () => { $('more').open = true; $('chartText').value = ''; $('askClaude').click(); };
$('typeIn').onclick = () => window.FitBlank();
$('addSize').onclick = () => { const n = $('newSize').value.trim(); if (n && window.FitAddSize(n)) $('newSize').value = ''; };
if (!FitData.count()) $('more').open = true;
const say = t => { $('backMsg').textContent = t; };
$('backCopy').onclick = async () => { if (!FitData.count()) return say('There’s nothing to back up yet.'); say(await copy(FitData.pack()) ? 'Copied. Paste it somewhere you’ll keep it, such as Notes.' : 'Copying was blocked. Use Save backup file instead.'); };
$('backFile').onclick = async () => { if (!FitData.count()) return say('There’s nothing to back up yet.'); try { await Phone.save({ filename: 'Will it fit backup.txt', data: new Blob([FitData.pack()], { type: 'text/plain' }) }); say('Backup made.'); } catch (e) { say(e.code === 'declined' ? 'Not saved.' : 'That didn’t work. Use Copy my data instead.'); } };
let held = null;
const bring = t => {
  const got = FitData.unpack(t); if (!got) { held = null; return say('That isn’t a code from this app. It starts with FIT1, and all of it has to be there.'); }
  if (FitData.count() && JSON.stringify(held) !== JSON.stringify(got)) { held = got; const old = 'Bring it in'; $('backIn').textContent = 'Yes, bring it in'; setTimeout(() => { held = null; $('backIn').textContent = old; }, 20000); return say('This replaces your measurements, and any shop with the same name. Your other shops stay. Tap again to go ahead.'); }
  held = null; $('backIn').textContent = 'Bring it in'; $('backText').value = '';
  try { FitData.put(got); } catch { return say('This phone couldn’t save it. Free up some space and try again.'); }
  const n = Object.keys(got).filter(k => k.includes('/shops/')).length; say('Done.' + (Object.keys(got).some(k => k.endsWith('/measurements')) ? ' Your measurements are in.' : '') + (n ? ` ${n} shop${n > 1 ? 's are' : ' is'} in your list.` : ''));
};
$('backIn').onclick = () => bring($('backText').value);
$('backOpen').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) { $('backText').value = (await f.text()).trim(); bring($('backText').value); } };
}
