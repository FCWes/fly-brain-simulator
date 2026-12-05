import { launch, sleep } from './cdp-lib.mjs';

const FILE = process.env.BUILD_FILE; // file:// URL of a downloaded release build (see tools/README.md)
const s = await launch(FILE);
const log = (...a) => console.log(...a);
try {
  for (let i = 0; i < 40; i++) {
    const ok = await s.evaluate(`document.querySelectorAll('canvas').length >= 8`);
    if (ok) break;
    await sleep(1500);
  }
  await sleep(10000);
  log('BOOTED');

  const clickByText = async (txt) => s.evaluate(`(() => {
    const els = [...document.querySelectorAll('button, [role=button]')];
    const el = els.find(e => (e.innerText || '').trim().startsWith(${JSON.stringify('')}) && (e.innerText || '').includes(${JSON.stringify(txt)}));
    if (!el) return 'NOT FOUND';
    el.click(); return 'clicked: ' + (el.innerText || '').trim().slice(0, 40);
  })()`);

  const canvasStats = async (id) => s.evaluate(`(() => {
    const c = document.getElementById(${JSON.stringify('')}) ;
    return null;
  })()`);

  const stats = async (id) => s.evaluate(`(() => {
    const c = document.getElementById('${id}');
    if (!c) return { id: '${id}', missing: true };
    try {
      const ctx = c.getContext('2d', { willReadFrequently: true });
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let n = 0, nonBlack = 0, sum = 0, hash = 0;
      for (let i = 0; i < d.length; i += 16) { // every 4th pixel
        const lum = d[i] + d[i+1] + d[i+2];
        sum += lum; if (lum > 48) nonBlack++;
        hash = (hash * 31 + lum) >>> 0; n++;
      }
      return { id: '${id}', w: c.width, h: c.height, meanLum: +(sum / n / 3).toFixed(1), nonBlackPct: +(100 * nonBlack / n).toFixed(1), hash };
    } catch (e) { return { id: '${id}', error: String(e).slice(0, 120) }; }
  })()`);

  // --- security panel ---
  log('SECURITY CLICK:', await clickByText('Security'));
  await sleep(3000);
  await s.screenshot('security-panel.png');
  const wall = await s.evaluate(`(() => {
    const t = document.body.innerText;
    const i = t.indexOf('Camera wall');
    return i >= 0 ? t.slice(i, i + 400) : 'no camera wall text';
  })()`);
  log('CAMERA WALL:', JSON.stringify(wall));
  log('SECCV before select:', JSON.stringify(await stats('seccv')));
  log('SECFULLCV:', JSON.stringify(await stats('secfullcv')));

  // try selecting a camera in the wall: click any element mentioning CAM or camera name inside the wall panel
  const sel = await s.evaluate(`(() => {
    const els = [...document.querySelectorAll('button, [role=button], li, div')];
    const cand = els.filter(e => e.childElementCount <= 2 && /cam/i.test(e.innerText || '') && (e.innerText || '').length < 60);
    return cand.slice(0, 10).map(e => (e.innerText || '').trim());
  })()`);
  log('CAM CANDIDATES:', JSON.stringify(sel));

  // --- revive the fly so the eye is live ---
  log('REVIVE:', await clickByText('Revive this fly'));
  await sleep(2000);

  // --- fly eye: two samples 30s apart ---
  const e0 = await stats('eyecv');
  log('EYE T0:', JSON.stringify(e0));
  await s.screenshot('eye-t0.png');
  await sleep(30000);
  const e1 = await stats('eyecv');
  log('EYE T+30:', JSON.stringify(e1));
  await s.screenshot('eye-t30.png');
  log('EYE CHANGED:', e0 && e1 && e0.hash !== e1.hash);
  log('SECCV later:', JSON.stringify(await stats('seccv')));
} finally {
  s.close();
}
