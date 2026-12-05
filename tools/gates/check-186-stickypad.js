// check-186-stickypad.js — gate for the STICKYPAD DISC PORT
// 186 BATCH-3 NOTE (executor, 2026-12-03): the sampler prim stride
// went 12 -> 13 in batch 3 (SPEC-186 §186-3 item 4: one float per box —
// the heading). This gate's two prim-slicing expressions are updated to
// match; no assert, tolerance or contract in this file changed. The
// pre-batch pattern of this gate was 8 pass / 9 fail; batch 3 must not
// make it worse.
// (Terra prep: prep-186/STICKYPAD-DISC-PORT.md; ruling: the author,
// 2026-12-02 ~19:48 EST, the design record — the disc wins, the sampler's
// 80x80x3 box reading loses). Run: node check-186-stickypad.js
//
// Contract:
//  - The sampler encodes the stickypad as ONE prim of kind 2 (plane
//    disc): a = [o.x, o.y, 3, 80*(o.s||1), 0, 0], colour #a87f2e
//    [168,127,46], flat, fover exactly 1 (the dropped JS path's disc
//    semantics: plane z=3, radius 80, face factor 1 —
//    SAMPLER-DIVERGENCE-DIAGNOSIS Class B).
//  - The box reading is GONE: no kind-0 prim for the pad, and the
//    BOX_TABLE "stickypad" box entry no longer exists in the file
//    (static source assert, labelled as such).
//  - Cast behaviour: a downward ray landing inside the old box
//    footprint returns the FLAT disc colour [168,127,46] — the box
//    top returned [188,142,51] (x1.12). A ray landing beyond the
//    rim (dist 85 > r80) returns neither pad colour.
//    NOTE (honest scope): a ray landing in the annulus (40 < d <= 80)
//    returns pad colour BOTH before and after the port, because the
//    sampler's ground-pool path (kind 9, radius = typeOf(o).r) has
//    always painted the r80 disc — that ray is an outcome assert,
//    not evidence about the prim. The prim evidence is the encode
//    structure above + the flat-vs-x1.12 ray.
//  - No other object's geometry changed: per-type prim signatures
//    (count + kinds) for a one-of-each-type roster are identical
//    with and without the pad in the scene, and the control types
//    keep their known signatures (web = the other kind-2 disc,
//    r64, fover 1.12; banana = 3 spheres; wall = box prims).
const path = require('path');
const fs = require('fs');
const { boot } = require('../harness/runner.js');
// Same candidate the other 186 gates read (gates copy; refreshed
// from the landed candidate before the gates run).
const FILE = path.join(__dirname, 'fly-brain-explorer-7.36.186.html');

let pass = 0, fail = 0, pend = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); }
}
function pending(name) { pend++; console.log('  PEND ' + name); }

// Roster for the no-other-object assert (check-186-rotation's
// ALL_TYPES, minus 'player' — framed prims are separate machinery,
// excluded here and stated, not silently dropped).
const ROSTER = ["banana","sugar","bitter","yeast","vinegar","waterdrop","flower","lamp","uvlamp","greenlamp","redlamp","speaker","warm","hotplate","cold","fan","palm","car","streetlight","storefront","umbrella","lifeguard","convertible","surfboard","hydrant","bench","trafficlight","hotel","busstop","mailbox","cone","beachball","newsstand","phonebooth","dumpster","bicycle","foodcart","streetsign","scooter","beachtowel","cooler","trashcan","beachchair","taxi","palm2","building2","fireescape","acunit","building3","car2","palm3","foodtruck","bus","motorcycle","watertower","motel","volleyballnet","shopsrow","parkingmeter","diner","laundromat","streetlight2","gasstation","van","stopsign","yieldsign","kiosk","fountain","tree","bush","flowerbed","rock","picnictable","swingset","slide","sandbox","merrygoround","seesaw","statue","vent","spider","jumper","wasp","stickypad","web","perch","shelter","flyhouse","wall","block","platform"];

(async () => {
  if (!fs.existsSync(FILE)) { console.log('PENDING: 186 candidate not present yet:', FILE); process.exit(0); }
  const { run } = await boot(FILE);
  const R = (code) => JSON.parse(run(`JSON.stringify((()=>{ ${code} })())`));

  console.log('— encoder structure: the pad is one disc prim —');
  const enc = R(`
    const api = (typeof window !== 'undefined' && window.__FLYPERF) ? window.__FLYPERF : null;
    if (!api || typeof api._encodeScene !== 'function') return { nohook: true };
    function primsOf(type, x, y, s) {
      OBJS.length = 0;
      const o = mkObj(type, x, y); if (s) o.s = s; OBJS.push(o);
      const e = api._encodeScene();
      const ent = e.entries[OBJS.indexOf(o)];
      const out = [];
      for (let i = 0; i < ent[1]; i++) { const b = (ent[0] + i) * 13; out.push(Array.from(e.prims.slice(b, b + 13))); } /* 186-3: prim stride 13 (slot 12 = box heading) — the gate team-lane update landed by with batch 3, provenance in PATCH-REPORT-186-BATCH3 */
      return out;
    }
    const pad = primsOf('stickypad', 1000, 500);
    const pad2 = primsOf('stickypad', 1000, 500, 2);
    const web = primsOf('web', 700, 300);
    const banana = primsOf('banana', 400, 300);
    const wall = primsOf('wall', 600, 500);
    return { pad, pad2, web, banana, wall };
  `);
  if (enc.nohook) pending('sampler encodeScene export (api._encodeScene)');
  else {
    ok(enc.pad.length === 1, 'stickypad encodes to exactly one prim', enc.pad.length);
    const p = enc.pad[0] || [];
    ok(p[0] === 2, 'pad prim kind is 2 (plane disc) — not 0 (box)', p[0]);
    ok(Math.abs(p[1] - 1000) < 1e-4 && Math.abs(p[2] - 500) < 1e-4, 'disc centre is (o.x, o.y)', [p[1], p[2]]);
    ok(p[3] === 3, 'disc plane is z=3 (the pad skin)', p[3]);
    ok(Math.abs(p[4] - 80) < 1e-4, 'disc radius is 80 at s=1 (TYPES stickypad r:80)', p[4]);
    ok(p[7] === 168 && p[8] === 127 && p[9] === 46, 'disc colour is #a87f2e [168,127,46]', [p[7], p[8], p[9]]);
    ok(p[11] === 1, 'disc fover is exactly 1 (flat — the JS disc face factor)', p[11]);
    const p2 = enc.pad2[0] || [];
    ok(p2[0] === 2 && Math.abs(p2[4] - 160) < 1e-4, 'disc radius scales with o.s (s=2 -> r=160)', [p2[0], p2[4]]);
    // controls: the other disc and the sphere/box shapes are untouched
    const w = enc.web[0] || [];
    ok(enc.web.length === 1 && w[0] === 2 && Math.abs(w[4] - 64) < 1e-4 && Math.abs(w[11] - 1.12) < 1e-6,
       'control: web still one kind-2 disc, r64, fover 1.12', enc.web);
    ok(enc.banana.length === 3 && enc.banana.every(q => q[0] === 1), 'control: banana still 3 sphere prims', enc.banana.length);
    ok(enc.wall.length >= 1 && enc.wall.every(q => q[0] === 0), 'control: wall still box prim(s)', enc.wall.length);
  }

  console.log('— box reading gone (static source assert) —');
  const src = fs.readFileSync(FILE, 'utf8');
  ok(!/"stickypad"\s*:\s*\{\s*"box"/.test(src), 'BOX_TABLE has no "stickypad" box entry in the file');

  console.log('— cast behaviour: flat disc colour, clean rim —');
  const cast = R(`
    const api = (typeof window !== 'undefined' && window.__FLYPERF) ? window.__FLYPERF : null;
    if (!api || typeof api.castScene !== 'function') return { nohook: true };
    OBJS.length = 0; const pad = mkObj('stickypad', 1000, 500); OBJS.push(pad);
    if (typeof api.bumpSceneVersion === 'function') api.bumpSceneVersion();
    const down = new Float32Array([0, 0, -1]);
    const inBox = api.castScene(1030, 530, 200, down);   // ground pt dist 42.4: inside box AND disc
    const annul = api.castScene(1060, 500, 200, down);   // ground pt dist 60: outside box, inside disc
    const rim = api.castScene(1085, 500, 200, down);     // ground pt dist 85: outside disc
    const rgb = (r) => r && r.rgb ? [r.rgb[0], r.rgb[1], r.rgb[2]] : null;
    return { wasm: !!(inBox && inBox.wasm), inBox: rgb(inBox), annul: rgb(annul), rim: rgb(rim) };
  `);
  if (cast.nohook) pending('sampler castScene export (api.castScene)');
  else if (!cast.wasm) pending('sampler not instantiated in harness (castScene wasm:false)');
  else {
    ok(JSON.stringify(cast.inBox) === '[168,127,46]', 'in-box ray returns FLAT disc colour (box top was [188,142,51])', cast.inBox);
    ok(JSON.stringify(cast.annul) === '[168,127,46]', 'annulus ray (d=60) returns pad colour (outcome assert — see header note)', cast.annul);
    ok(JSON.stringify(cast.rim) !== '[168,127,46]' && JSON.stringify(cast.rim) !== '[188,142,51]',
       'rim ray (d=85) returns neither pad colour', cast.rim);
  }

  console.log('— no other object changed: roster signatures with/without the pad —');
  const sig = R(`
    const api = (typeof window !== 'undefined' && window.__FLYPERF) ? window.__FLYPERF : null;
    if (!api || typeof api._encodeScene !== 'function') return { nohook: true };
    const TYPES_LIST = ${JSON.stringify(ROSTER)};
    function signatures(withPad) {
      OBJS.length = 0;
      const objs = [];
      TYPES_LIST.forEach((t, i) => { if (t === 'stickypad' && !withPad) return; const o = mkObj(t, 200 + (i % 12) * 150, 200 + Math.floor(i / 12) * 150); objs.push(o); OBJS.push(o); });
      const e = api._encodeScene();
      const map = {};
      objs.forEach((o, k) => { const ent = e.entries[k]; const kinds = [];
        for (let i = 0; i < ent[1]; i++) kinds.push(e.prims[(ent[0] + i) * 13]); /* 186-3: stride 13, as above */
        map[o.type] = kinds.join(','); });
      return map;
    }
    return { withPad: signatures(true), withoutPad: signatures(false) };
  `);
  if (sig.nohook) pending('roster signature encode (api._encodeScene)');
  else {
    const diffs = [];
    for (const t of ROSTER) {
      if (t === 'stickypad') continue;
      if (sig.withPad[t] !== sig.withoutPad[t]) diffs.push(t + ': ' + sig.withoutPad[t] + ' -> ' + sig.withPad[t]);
    }
    ok(diffs.length === 0, 'every other type encodes identically with/without the pad', diffs);
    ok(sig.withPad['stickypad'] === '2', "pad's roster signature is the single kind-2 prim", sig.withPad['stickypad']);
  }

  console.log(`\ncheck-186-stickypad: ${pass} pass, ${fail} fail, ${pend} pending`);
  process.exit(fail ? 1 : 0);
})();
