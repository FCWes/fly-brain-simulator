import { launch, sleep } from './cdp-lib.mjs';

const FILE = process.env.BUILD_FILE; // file:// URL of a downloaded release build (see tools/README.md)
const s = await launch(FILE);
const log = (...a) => console.log(...a);

const clickVisible = (txt) => s.evaluate(`(() => {
  const els = [...document.querySelectorAll('button, [role=button], li, div, span')];
  const vis = els.filter(e => e.getClientRects().length && (e.innerText || '').trim().length <= 60);
  const el = vis.find(e => (e.innerText || '').trim() === ${JSON.stringify('')} ) ;
  return null;
})()`);

const clickText = async (txt, exact = false) => s.evaluate(`(() => {
  const els = [...document.querySelectorAll('button, [role=button]')];
  const vis = els.filter(e => e.getClientRects().length);
  const el = vis.find(e => {
    const t = (e.innerText || '').trim();
    return ${'EXACT'} ? t === ${'TXT'} : t.includes(${ 'TXT' });
  });
  if (!el) return 'NOT FOUND (visible)';
  el.click(); return 'clicked: ' + (el.innerText || '').trim().slice(0, 50);
})()`.replaceAll('EXACT', exact ? 'true' : 'false').replaceAll('TXT', JSON.stringify(txt)));

const feedStats = async (id) => s.evaluate(`(() => {
  const c = document.getElementById('${id}');
  if (!c) return { id: '${id}', missing: true };
  const out = { id: '${id}', w: c.width, h: c.height, visible: !!c.getClientRects().length };
  try {
    const url = c.toDataURL('image/png');
    out.dataUrlLen = url.length;
    let h = 0; for (let i = 0; i < url.length; i += 7) h = (h * 31 + url.charCodeAt(i)) >>> 0;
    out.urlHash = h;
  } catch (e) { out.urlError = String(e).slice(0, 80); }
  try {
    const ctx = c.getContext('2d');
    if (!ctx) { out.ctx = 'null (non-2d)'; return out; }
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
  log('REDUCED MOTION (system):', await s.evaluate(`matchMedia('(prefers-reduced-motion: reduce)').matches`));

  log('GOTO SIM:', await clickText('Simulation', true));
  await sleep(20000);
  await s.screenshot('sim-main.png');
  const simText = await s.evaluate(`(() => {
    const t = document.body.innerText;
    const lines = t.split('\\n').filter(l => /t=|SPECIMEN|INERT|ALIVE|Fly 1 @|7\\.36/.test(l));
    return lines.slice(0, 8);
  })()`);
  log('SIM STATE LINES:', JSON.stringify(simText));

  log('REVIVE:', await clickText('Revive this fly'));
  await sleep(3000);

  // --- cameras ---
  log('SECURITY:', await clickText('Security'));
  await sleep(4000);
  await s.screenshot('sim-security.png');
  log('CAM1:', await clickText('CAM 1'));
  await sleep(6000);
  await s.screenshot('sim-cam1.png');
  log('SECCV:', JSON.stringify(await feedStats('seccv')));
  log('SECFULL:', JSON.stringify(await feedStats('secfullcv')));
  await sleep(8000);
  log('SECCV +8s:', JSON.stringify(await feedStats('seccv')));

  // --- fly eye ---
  const e0 = await feedStats('eyecv');
  log('EYE T0:', JSON.stringify(e0));
  await s.screenshot('sim-eye-t0.png');
  await sleep(30000);
  const e1 = await feedStats('eyecv');
  log('EYE T+30:', JSON.stringify(e1));
  await s.screenshot('sim-eye-t30.png');
  log('EYE CHANGED (pix):', e0.pixHash !== undefined && e1.pixHash !== undefined ? e0.pixHash !== e1.pixHash : 'n/a');
  log('EYE CHANGED (url):', e0.urlHash !== e1.urlHash);
} finally {
  s.close();
}
