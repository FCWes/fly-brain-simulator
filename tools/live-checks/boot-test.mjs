import { launch, sleep } from './cdp-lib.mjs';

const FILE = process.env.BUILD_FILE; // file:// URL of a downloaded release build (see tools/README.md)
const s = await launch(FILE);
try {
  // poll for boot: canvas present + some rendered size
  let state = null;
  for (let i = 0; i < 40; i++) {
    state = await s.evaluate(`(() => ({
      ready: document.readyState,
      title: document.title,
      canvases: [...document.querySelectorAll('canvas')].map(c => [c.width, c.height, c.id || c.className || '']),
      bodyLen: document.body ? document.body.innerText.length : 0
    }))()`);
    if (state && state.canvases && state.canvases.length && state.bodyLen > 200) break;
    await sleep(1500);
  }
  console.log('BOOT STATE:', JSON.stringify(state));
  await sleep(15000); // let the scene settle/render
  const shot = await s.screenshot('boot.png');
  console.log('SCREENSHOT:', shot);
  const ui = await s.evaluate(`(() => {
    const els = [...document.querySelectorAll('button, [role=button], select, summary')];
    return els.slice(0, 120).map(e => (e.innerText || e.value || '').trim().slice(0, 40)).filter(Boolean);
  })()`);
  console.log('UI CONTROLS:', JSON.stringify(ui));
  const panels = await s.evaluate(`(() => {
    const els = [...document.querySelectorAll('div,section,aside')];
    const seen = new Set(); const out = [];
    for (const e of els) {
      const t = (e.childElementCount === 0 ? (e.innerText || '').trim() : '');
      if (t && t.length >= 3 && t.length <= 60 && !seen.has(t)) { seen.add(t); out.push(t); }
      if (out.length >= 80) break;
    }
    return out;
  })()`);
  console.log('LEAF LABELS:', JSON.stringify(panels));
} finally {
  s.close();
}
