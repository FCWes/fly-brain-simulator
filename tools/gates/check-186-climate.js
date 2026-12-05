// check-186-climate.js — SCAFFOLD for build 186, Item 186-7 (terrarium
// climate curves, ✦ TRIAL, default-off). Written during 186 prep
// (2026-11-30). Run: node check-186-climate.js
//
// Contract (SPEC-186 §186-7):
//  - ZERO-TOGGLE: with sky.climate absent or on:false, the WX target
//    trace over a full day is IDENTICAL to the 183 behaviour (presets
//    drive targets; nothing else does).
//  - ON: tempT/humidT/windT track the curves (linear interp, wraparound
//    over DAY.t) before the existing ~2.5 s lerp; rain/fog untouched.
//  - Evaluation reads the SIM clock only (184 determinism: no wall time
//    in sensed paths).
//  - Round-trip: curve points survive currentMap/applyMap exactly; a
//    map without sky.climate loads with identical weather behaviour.
const path = require('path');
const fs = require('fs');
const { boot } = require('../harness/runner.js');
// TODO(186): point at the 186 candidate file in its ship dir.
const FILE = path.join(__dirname, 'fly-brain-explorer-7.36.186.html');

let pass = 0, fail = 0, pend = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); }
}
function pending(name) { pend++; console.log('  PEND ' + name + ' (needs a 186 hook — see SPEC-186 §186-7)'); }

(async () => {
  if (!fs.existsSync(FILE)) { console.log('PENDING: 186 candidate not present yet:', FILE); process.exit(0); }
  const { run } = await boot(FILE);
  const R = (code) => JSON.parse(run(`JSON.stringify((()=>{ ${code} })())`));

  const dayTrace = (setup) => R(`
    window.DAY.t = 0; window.DAY.cycle = true; window.DAY.len = 240;
    setWeatherPreset('clear');
    ${setup}
    const pts = [];
    for (let i = 0; i < 48; i++) {           // half-day steps across a full day
      for (let j = 0; j < 100; j++) stepSim(0.05);
      pts.push([+window.WX.tempT.toFixed(4), +window.WX.humidT.toFixed(4), +window.WX.windT.toFixed(4)]);
    }
    return pts;
  `);

  console.log('— zero-toggle: climate off == no climate data —');
  const off = dayTrace(`if (window.__climate) window.__climate.on = false;`);
  const absent = dayTrace('');
  ok(JSON.stringify(off) === JSON.stringify(absent), 'off trace identical to absent trace');
  // TODO(186): also diff against the recorded 183 baseline trace file
  // (produce it at 186 stage 0 from the shipped 185 file, same driver).
  pending('off trace vs recorded 185 baseline trace');

  console.log('— on: targets track the curve —');
  const on = R(`
    if (typeof window.__climate === 'undefined') return { nohook: true };
    window.__climate.points = { temp: [[0, 10], [0.5, 34], [1, 10]], humid: [[0, 0.3], [1, 0.3]], wind: [[0, 0.1], [1, 0.1]] };
    window.__climate.on = true;
    window.DAY.cycle = false;
    const at = (t) => { window.DAY.t = t; stepSim(0.05); return window.WX.tempT; };
    return { dawn: at(0.0), noon: at(0.5), mid: at(0.25) };
  `);
  if (on.nohook) pending('climate hook (window.__climate or map sky.climate accessor)');
  else {
    ok(Math.abs(on.dawn - 10) < 0.6, 'curve value at t=0 (within one lerp step)', on);
    ok(Math.abs(on.noon - 34) < 0.6, 'curve peak at t=0.5', on);
    ok(Math.abs(on.mid - 22) < 1.2, 'linear interp midpoint t=0.25', on);
  }

  console.log('— round-trip —');
  const rt = R(`
    if (typeof window.__climate === 'undefined') return { nohook: true };
    window.__climate.points = { temp: [[0, 10], [0.5, 34], [1, 10]], humid: [[0, 0.3], [1, 0.3]], wind: [[0, 0.1], [1, 0.1]] };
    window.__climate.on = true;
    const m = currentMap('clim-rt');
    const saved = m.sky && m.sky.climate;
    window.__climate.on = false; window.__climate.points = null;
    applyMap(m);
    return { saved, back: window.__climate };
  `);
  if (rt.nohook) pending('climate round-trip via sky.climate');
  else ok(rt.saved && rt.back && rt.back.on === true &&
          JSON.stringify(rt.back.points.temp) === JSON.stringify([[0, 10], [0.5, 34], [1, 10]]),
          'curve points + on flag survive save/load exactly', rt);

  console.log('— on: humid + wind targets track their curves —');
  // 186 batch 7 extension (disclosed in the batch-7 CALL; readiness gap
  // C3): the base gate samples tempT only. Same drive shape as the temp
  // section — one step per sample, cycle off.
  const onHW = R(`
    if (typeof window.__climate === 'undefined') return { nohook: true };
    window.__climate.points = { temp: [[0, 22], [1, 22]], humid: [[0, 0.2], [0.5, 0.9], [1, 0.2]], wind: [[0, 0.8], [0.5, 0.1], [1, 0.8]] };
    window.__climate.on = true;
    window.DAY.cycle = false;
    const at = (t) => { window.DAY.t = t; stepSim(0.05); return [window.WX.humidT, window.WX.windT]; };
    const a = at(0.0), b = at(0.5), c = at(0.25);
    return { h0: a[0], w0: a[1], hN: b[0], wN: b[1], hM: c[0], wM: c[1] };
  `);
  if (onHW.nohook) pending('climate humid/wind tracking (window.__climate hook)');
  else {
    ok(Math.abs(onHW.h0 - 0.2) < 0.03 && Math.abs(onHW.w0 - 0.8) < 0.03, 'humid/wind curve values at t=0', onHW);
    ok(Math.abs(onHW.hN - 0.9) < 0.03 && Math.abs(onHW.wN - 0.1) < 0.03, 'humid peak / wind trough at t=0.5', onHW);
    ok(Math.abs(onHW.hM - 0.55) < 0.06 && Math.abs(onHW.wM - 0.45) < 0.06, 'humid/wind linear interp midpoint t=0.25', onHW);
  }

  console.log('— wraparound: interp is continuous across t=1 -> 0 —');
  // 186 batch 7 extension (disclosed in the batch-7 CALL; readiness gap
  // C4): a two-point curve straddling the wrap must read continuously
  // at 0.98 / 0.0 / 0.02 — the wrap segment interpolates last -> first.
  const wrap = R(`
    if (typeof window.__climate === 'undefined') return { nohook: true };
    window.__climate.points = { temp: [[0.9, 30], [0.1, 10]], humid: [[0, 0.4], [1, 0.4]], wind: [[0, 0.1], [1, 0.1]] };
    window.__climate.on = true;
    window.DAY.cycle = false;
    const at = (t) => { window.DAY.t = t; stepSim(0.05); return window.WX.tempT; };
    return { a: at(0.98), b: at(0.0), c: at(0.02) };
  `);
  if (wrap.nohook) pending('climate wraparound (window.__climate hook)');
  else {
    ok(Math.abs(wrap.a - 22) < 1.2 && Math.abs(wrap.b - 20) < 1.2 && Math.abs(wrap.c - 18) < 1.2,
       'wrap segment interpolates across midnight (0.98~22, 0.0~20, 0.02~18)', wrap);
    ok(Math.abs(wrap.a - wrap.b) < 3 && Math.abs(wrap.b - wrap.c) < 3, 'no jump at the wrap', wrap);
  }

  console.log('— cap: no channel persists more than 12 points —');
  // 186 batch 7 extension (disclosed in the batch-7 CALL; readiness gap
  // C4): the cap binds at the serialisation boundary — a 13-point curve
  // assigned straight through the accessor must come back off the map
  // envelope at 12.
  const cap = R(`
    if (typeof window.__climate === 'undefined') return { nohook: true };
    const pts = []; for (let i = 0; i < 13; i++) pts.push([i / 13, 10 + i]);
    window.__climate.points = { temp: pts, humid: pts, wind: pts };
    window.__climate.on = true;
    const m = currentMap('clim-cap');
    const c = m.sky && m.sky.climate;
    return { saved: c ? [c.temp.length, c.humid.length, c.wind.length] : null };
  `);
  if (cap.nohook) pending('climate cap (window.__climate hook)');
  else ok(!!cap.saved && cap.saved.every(n => n <= 12), 'sky.climate channels serialise at <= 12 points', cap);

  console.log('— round-trip: humid + wind points survive exactly —');
  // 186 batch 7 extension (disclosed in the batch-7 CALL; readiness gap
  // C3): the base round-trip compares temp only.
  const rtHW = R(`
    if (typeof window.__climate === 'undefined') return { nohook: true };
    window.__climate.points = { temp: [[0, 10], [1, 10]], humid: [[0, 0.3], [0.5, 0.75], [1, 0.3]], wind: [[0, 0.05], [0.5, 0.4], [1, 0.05]] };
    window.__climate.on = true;
    const m = currentMap('clim-rt-hw');
    window.__climate.on = false; window.__climate.points = null;
    applyMap(m);
    return { back: window.__climate };
  `);
  if (rtHW.nohook) pending('climate humid/wind round-trip (window.__climate hook)');
  else ok(rtHW.back && rtHW.back.on === true &&
          JSON.stringify(rtHW.back.points.humid) === JSON.stringify([[0, 0.3], [0.5, 0.75], [1, 0.3]]) &&
          JSON.stringify(rtHW.back.points.wind) === JSON.stringify([[0, 0.05], [0.5, 0.4], [1, 0.05]]),
          'humid + wind points + on flag survive save/load exactly', rtHW);

  console.log('— disclosure + starter profiles (source / fill-only) —');
  // 186 batch 7 extension (disclosed in the batch-7 CALL; readiness gap
  // C4): the verbatim disclosure line lives in the WX panel strings;
  // starter profiles fill points and never enable the toggle.
  {
    const src = fs.readFileSync(FILE, 'utf8');
    ok(src.includes('Climate curves are driving temperature / humidity / wind — she feels these.'),
       'verbatim climate disclosure present in the panel strings');
  }
  const prof = R(`
    if (typeof climApplyProfile !== 'function' || typeof window.__climate === 'undefined') return { nohook: true };
    window.__climate.on = false; window.__climate.points = null;
    const filled = climApplyProfile('desert');
    return { filled, on: window.__climate.on, hasPoints: !!(window.__climate.points && window.__climate.points.temp.length) };
  `);
  if (prof.nohook) pending('starter profiles (climApplyProfile hook)');
  else ok(prof.filled && prof.on === false && prof.hasPoints,
          'starter profile fills points and does NOT enable the toggle', prof);

  console.log(`\ncheck-186-climate: ${pass} pass, ${fail} fail, ${pend} pending`);
  process.exit(fail ? 1 : 0);
})();
