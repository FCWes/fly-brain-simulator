// Minimal CDP driver for headless Chromium (Node 24, global WebSocket).
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const CHROME = process.env.CHROME_PATH; // path to a Chromium headless-shell binary
const PORT = 9333;
const OUT = process.argv[2] || '.';
mkdirSync(OUT, { recursive: true });

export async function launch(url) {
  const proc = spawn(CHROME, [
    '--no-sandbox', '--disable-gpu-sandbox', '--no-first-run',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${OUT}/profile`,
    '--window-size=1600,1000',
    'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  proc.stderr.on('data', () => {});
  // wait for devtools endpoint
  let targets = null;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      targets = await r.json();
      if (targets && targets.length) break;
    } catch {}
    await new Promise(r => setTimeout(r, 500));
  }
  if (!targets) throw new Error('devtools never came up');
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    else if (msg.method) events.push(msg);
  };
  const send = (method, params = {}) => new Promise((res) => {
    const mid = ++id; pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) return { error: JSON.stringify(r.result.exceptionDetails).slice(0, 500) };
    return r.result?.result?.value;
  };
  const screenshot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    const b64 = r.result?.data;
    if (!b64) return null;
    const p = `${OUT}/${name}`;
    writeFileSync(p, Buffer.from(b64, 'base64'));
    return p;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  if (url) await send('Page.navigate', { url });
  return { proc, send, evaluate, screenshot, events, close: () => { try { ws.close(); } catch {} try { proc.kill('SIGKILL'); } catch {} } };
}

export const sleep = (ms) => new Promise(r => setTimeout(r, ms));
