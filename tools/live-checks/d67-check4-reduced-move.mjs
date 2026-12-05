import { launch, sleep } from './cdp-lib.mjs';

const FILE = process.env.BUILD_FILE; // file:// URL of a downloaded release build (see tools/README.md)
const s = await launch(FILE);
const log = (...a) => console.log(...a);

const clickText = async (txt, exact = false) => s.evaluate(`(() => {
  const els = [...document.querySelectorAll('button, [role=button]')];
  const vis = els.filter(e => e.getClientRects().length);
  const el = vis.find(e => {
    const t = (e.innerText || '').trim();
    return ${exact ? 'true' : 'false'} ? t === ${JSON.stringify(txt)} : t.includes(${JSON.stringify(txt)});
  });
  if (!el) return 'NOT FOUND (visible)';
  el.click(); return 'clicked: ' + (el.innerText || '').trim().slice(0, 50);
})()`);

const setMotion = (label) => s.evaluate(`(() => {
  const sels = [...document.querySelectorAll('select')];
  const sel = sels.find(x => [...x.options].some(o => /Reduced/i.test(o.text)));
  if (!sel) return 'motion select NOT FOUND';
  const opt = [...sel.options].find(o => o.text.trim().startsWith('${label}'));
  if (!opt) return 'option NOT FOUND';
  sel.value = opt.value;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  sel.dispatchEvent(new Event('input', { bubbles: true }));
  return 'set to: ' + sel.options[sel.selectedIndex].text;
})()`);

const probe = async () => s.evaluate(`(() => {
  const out = {};
  const c = document.getElementById('eyecv');
  if (c) {
    try {
      const ctx = c.getContext('2d');
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let n = 0, nonBlack = 0, hash = 0;
      for (let i = 0; i < d.length; i += 16) {
        const lum = d[i] + d[i+1] + d[i+2];
        if (lum > 48) nonBlack++;
        hash = (hash * 31 + lum) >>> 0; n++;
      }
      out.eyeHash = hash; out.eyeNonBlack = +(100 * nonBlack / n).toFixed(1);
    } catch (e) { out.eyeError = String(e).slice(0, 60); }
  }
  const m = document.body.innerText.match(/t=([0-9.]+)s — Fly 1 @ ([0-9,]+)/);
  out.clock = m ? m[1] : null;
  out.flyPos = m ? m[2] : null;
  return out;
})()`);

try {
  for (let i = 0; i < 40; i++) {
    const ok = await s.evaluate(`document.querySelectorAll('canvas').length >= 8`);
    if (ok) break;
    await sleep(1500);
  }
  await sleep(8000);
  log('GOTO SIM:', await clickText('Simulation', true));
  await sleep(15000);
  log('MOTION:', await setMotion('Reduced'));
  await sleep(5000);
  const p0 = await probe();
  log('REDUCED T0:', JSON.stringify(p0));
  await sleep(45000);
  const p1 = await probe();
  log('REDUCED T+45:', JSON.stringify(p1));
  log('FLY MOVED under reduced:', p0.flyPos !== p1.flyPos, '| EYE CHANGED:', p0.eyeHash !== p1.eyeHash);
  log('MOTION:', await setMotion('Full'));
  await sleep(12000);
  const p2 = await probe();
  log('FULL T+12:', JSON.stringify(p2));
  log('EYE CHANGED after Full:', p1.eyeHash !== p2.eyeHash);
} finally {
  s.close();
}
