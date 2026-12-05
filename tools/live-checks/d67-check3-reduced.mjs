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

const feedStats = async (id) => s.evaluate(`(() => {
  const c = document.getElementById('${id}');
  if (!c) return { id: '${id}', missing: true };
  const out = { id: '${id}', visible: !!c.getClientRects().length };
  try {
    const ctx = c.getContext('2d');
    if (!ctx) { out.ctx = 'null'; return out; }
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0, nonBlack = 0, sum = 0, hash = 0;
    for (let i = 0; i < d.length; i += 16) {
      const lum = d[i] + d[i+1] + d[i+2];
      sum += lum; if (lum > 48) nonBlack++;
      hash = (hash * 31 + lum) >>> 0; n++;
    }
    out.meanLum = +(sum / n / 3).toFixed(1);
    out.nonBlackPct = +(100 * nonBlack / n).toFixed(1);
    out.pixHash = hash;
  } catch (e) { out.pixError = String(e).slice(0, 80); }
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

  // Set the in-page Motion control to "Reduced" — reproduces the author's machine,
  // whose system reports reduced motion (the original Fly Eye freeze condition).
  const setRes = await s.evaluate(`(() => {
    const sels = [...document.querySelectorAll('select')];
    const sel = sels.find(x => [...x.options].some(o => /Reduced/i.test(o.text)));
    if (!sel) return 'motion select NOT FOUND';
    const opt = [...sel.options].find(o => /^Reduced/i.test(o.text.trim()));
    sel.value = opt.value;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    return 'set to: ' + sel.options[sel.selectedIndex].text;
  })()`);
  log('MOTION:', setRes);
  await sleep(5000);

  const e0 = await feedStats('eyecv');
  log('EYE-REDUCED T0:', JSON.stringify(e0));
  await s.screenshot('reduced-eye-t0.png');
  await sleep(30000);
  const e1 = await feedStats('eyecv');
  log('EYE-REDUCED T+30:', JSON.stringify(e1));
  await s.screenshot('reduced-eye-t30.png');
  log('EYE-REDUCED CHANGED:', e0.pixHash !== undefined && e1.pixHash !== undefined ? e0.pixHash !== e1.pixHash : 'n/a');

  // camera feed under reduced motion too
  log('SECURITY:', await clickText('Security'));
  await sleep(3000);
  log('CAM1:', await clickText('CAM 1'));
  await sleep(6000);
  log('SECCV-REDUCED:', JSON.stringify(await feedStats('seccv')));
} finally {
  s.close();
}
