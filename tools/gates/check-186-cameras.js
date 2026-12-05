// check-186-cameras.js — SCAFFOLD for build 186, Item 186-1 (security
// cameras as placeable objects) + the §FINAL sense-exclusion gate.
// Written during 186 prep (2026-11-30). Run: node check-186-cameras.js
//
// Contract (SPEC-186 §186-1):
//  - 'seccam' is a normal object type: spawnable via the one factory
//    (addObj/mkObj), selectable, movable, deletable, serialised in maps.
//  - secDefs() derives ONLY from seccam objects — no house coupling:
//    delete/move the house and the cameras neither move nor vanish.
//  - Moving/rotating/raising a camera object moves its feed def.
//  - SENSE EXCLUSION, tested not assumed: sense traces + PHOTO identical
//    with 0 / 3 / 8 cameras placed (incl. inside the house, on the
//    doorway, in the forage garden); seccam absent from SOLID_TYPES,
//    SOLID_DEF, and the sampler scene encoding.
//  - Legacy maps: a <=185 map with a flyhouse and no seccam gains the 3
//    default placed cameras on load, noted in the load report.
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
function pending(name) { pend++; console.log('  PEND ' + name + ' (needs a 186 hook — see SPEC-186 §186-1)'); }

(async () => {
  if (!fs.existsSync(FILE)) { console.log('PENDING: 186 candidate not present yet:', FILE); process.exit(0); }
  const { run, virgin } = await boot(FILE);
  const R = (code) => JSON.parse(run(`JSON.stringify((()=>{ ${code} })())`));
  const VJ = JSON.stringify(virgin);

  console.log('— seccam is a real object type —');
  const reg = R(`
    return {
      inTypes: typeof TYPES !== 'undefined' && !!TYPES['seccam'],
      inSolids: typeof SOLID_TYPES !== 'undefined' && SOLID_TYPES.has && SOLID_TYPES.has('seccam'),
      inSolidDef: typeof SOLID_DEF !== 'undefined' && !!SOLID_DEF['seccam'],
      srcGone: typeof SEC_SRC === 'undefined'
    };
  `);
  ok(reg.inTypes, "TYPES has 'seccam'", reg);
  ok(reg.inSolids === false, 'seccam NOT in SOLID_TYPES', reg);
  ok(reg.inSolidDef === false, 'seccam NOT in SOLID_DEF', reg);
  if (!reg.srcGone) pending('SEC_SRC house table removed (secDefs derives from objects)');

  console.log('— derivation follows objects, not the house —');
  const der = R(`
    OBJS.length = 0;
    const hs = mkObj('flyhouse', 200, 560); OBJS.push(hs);
    const c1 = mkObj('seccam', 262, 508); c1.zb = 24; c1.hd = 0.5; OBJS.push(c1);
    const c2 = mkObj('seccam', 900, 300); c2.zb = 60; OBJS.push(c2);
    if (typeof SEC !== 'undefined') SEC.defsKey = null; // bust the defs cache
    const defs1 = (typeof secDefs === 'function') ? secDefs() : null;
    // move the house far away; cameras must not follow
    hs.x = 1200; hs.y = 200; if (typeof SEC !== 'undefined') SEC.defsKey = null;
    const defs2 = secDefs();
    // delete the house entirely; cameras must persist
    OBJS.splice(OBJS.indexOf(hs), 1); if (typeof SEC !== 'undefined') SEC.defsKey = null;
    const defs3 = secDefs();
    // move a camera; its def must follow
    c2.x = 950; if (typeof SEC !== 'undefined') SEC.defsKey = null;
    const defs4 = secDefs();
    return { n1: defs1 && defs1.length, d1: defs1, d2: defs2, d3: defs3, d4: defs4 };
  `);
  ok(der.n1 === 2, 'secDefs returns one def per seccam object', der.n1);
  if (der.d1 && der.d2) ok(JSON.stringify(der.d1) === JSON.stringify(der.d2), 'house move does not move camera defs');
  if (der.d3) ok(der.d3.length === 2, 'house delete does not remove camera defs', der.d3.length);
  if (der.d4) ok(der.d4.some(d => Math.abs(d.x - 950) < 1e-6), 'camera move moves its feed def', der.d4.map(d => d.x));

  console.log('— sense exclusion: traces identical for 0 / 3 / 8 cameras —');
  // Fixed scene + fixed seed; digest = PHOTO hash + senseNow digest over
  // stepped ticks. The COMPARISON is the contract (the scaffold's TODO).
  // ALIGNED at batch 4 (2026-12-03, disclosed in PATCH-REPORT-186-BATCH4):
  // the scaffold ran the three arms sequentially in ONE boot, and the
  // digest is order-dependent — proven on the pre-batch candidate: three
  // IDENTICAL zero-camera arms in one boot produced three different
  // digests (295970555 / 3048653555 / 4274722100 — exactly the values
  // this gate reported as its "0 vs 3 vs 8" red), because the trace
  // reset restores only the fly while global sim state advances between
  // arms. Each arm now runs in a FRESH boot — the same conditions under
  // which the harness baseline traces are produced — so the comparison
  // measures the cameras, not the arm order. The trace body is unchanged.
  const traceArm = async (camSetup) => {
    const b = await boot(FILE);
    const Rb = (code) => JSON.parse(b.run(`JSON.stringify((()=>{ ${code} })())`));
    const VJb = JSON.stringify(b.virgin);
    return Rb(`
    OBJS.length = 0;
    const hs = mkObj('flyhouse', 200, 560); OBJS.push(hs);
    const fd = mkObj('banana', 600, 505); OBJS.push(fd);
    ${camSetup}
    FLIES.length = 0;
    for (const k in ${VJb}) fly[k] = ${VJb}[k];
    FLIES.push(fly); fly.x = 370; fly.y = 520; fly.dead = false;
    let h = 0; const mix = (n) => { h = (h * 31 + (n * 1e6 | 0)) >>> 0; };
    for (let i = 0; i < 40; i++) {
      stepSim(0.05);
      senseNow(fly);
      const sn = fly.lastS || [];
      for (let j = 0; j < sn.length; j++) { const e = sn[j]; mix(e.strength || 0); const lb = e.label || ''; for (let c = 0; c < lb.length; c++) mix(lb.charCodeAt(c)); }
      mix(fly.x); mix(fly.y);
      if (typeof PHOTO !== 'undefined' && PHOTO.act) for (let j = 0; j < PHOTO.act.length; j += 37) mix(PHOTO.act[j]);
    }
    return { h, x: fly.x, y: fly.y };
  `);
  };
  const t0 = await traceArm('');
  const t3 = await traceArm(`
    const a = mkObj('seccam', 262, 508); a.zb = 24; OBJS.push(a);       // inside the house
    const b = mkObj('seccam', 204, 633); b.zb = 58; OBJS.push(b);       // on the doorway
    const c = mkObj('seccam', 545, 585); c.zb = 40; OBJS.push(c);       // in the forage garden
  `);
  const t8 = await traceArm(`
    for (let i = 0; i < 8; i++) { const c = mkObj('seccam', 300 + i * 120, 200 + (i % 3) * 250); c.zb = 10 + i * 15; c.hd = i; OBJS.push(c); }
  `);
  ok(t0.h === t3.h && t0.x === t3.x && t0.y === t3.y, 'trace identical: 0 vs 3 cameras', { t0, t3 });
  ok(t0.h === t8.h && t0.x === t8.x && t0.y === t8.y, 'trace identical: 0 vs 8 cameras', { t0, t8 });
  // Sampler encoding must not contain seccam prims. ENCODED (B-0a,
  // step-2 gate work): assert via the sampler's scene export
  // (api._encodeScene, window.__FLYPERF) — a scene holding ONLY a
  // seccam must encode to exactly the empty scene's prim count, with a
  // zero-count entry for the object; a wall is the live-encoder control.
  const enc = R(`
    const api = (typeof window !== 'undefined' && window.__FLYPERF) ? window.__FLYPERF : null;
    if (!api || typeof api._encodeScene !== 'function') return { nohook: true };
    OBJS.length = 0; const empty = api._encodeScene();
    OBJS.length = 0; const w = mkObj('wall', 600, 500); OBJS.push(w); const wallE = api._encodeScene();
    OBJS.length = 0; const c = mkObj('seccam', 500, 500); OBJS.push(c); const camE = api._encodeScene();
    return { emptyPrims: empty.prims.length, wallPrims: wallE.prims.length,
             camPrims: camE.prims.length, camEntries: camE.entries, camType: c && c.type };
  `);
  if (enc.nohook) pending('sampler encodeScene carries no seccam prim (api._encodeScene export)');
  else {
    ok(enc.wallPrims > enc.emptyPrims, 'encodeScene is live (a wall adds prims)', enc);
    ok(enc.camPrims === enc.emptyPrims && enc.camEntries.every(e => e[1] === 0),
       'sampler encodeScene carries no seccam prim', enc);
  }

  console.log('— legacy maps: NO load-time conversion (Q3 superseded) —');
  // SUPERSEDED 2026-11-30 ~17:44 (the author, rulings batch 2, Q3): the
  // auto-convert battery that stood here is void. Cameras are placed
  // objects; the load path converts nothing. The legacy question is
  // absorbed by the saved-map rehaul (SPEC-186 Item 186-9), whose
  // battery lives in check-186-maps.js.
  // ENCODED at batch 4 (2026-12-03, disclosed in
  // PATCH-REPORT-186-BATCH4): the TODO above, built — a <=185-format map
  // literal (flyhouse, no seccam) is applied and must yield ZERO seccam
  // objects (conversion must not exist at runtime); and a map carrying
  // a seccam entry must load it with its §186-1 fields intact (the
  // discriminating half: red on the pre-batch candidate, where the type
  // does not exist). The 181 SEC_SRC table's absence is source-checked
  // in the registry section above.
  const leg = R(`
    OBJS.length = 0;
    applyMap({ format: 2, objects: [{ type: 'flyhouse', x: 200, y: 560 }], fly_start: { x: 370, y: 520, h: 0 } });
    const legacyCams = OBJS.filter(o => o.type === 'seccam').length;
    const legacyTotal = OBJS.length;
    OBJS.length = 0;
    applyMap({ format: 2, objects: [{ type: 'flyhouse', x: 200, y: 560 }, { type: 'seccam', x: 300, y: 400, zb: 33, hd: 0.25, pitch: -0.3, camFov: 70, camRange: 900 }], fly_start: { x: 370, y: 520, h: 0 } });
    const cams = OBJS.filter(o => o.type === 'seccam');
    const c0 = cams[0] || null;
    return { legacyCams, legacyTotal, n: cams.length,
             zb: c0 ? c0.zb : null, pitch: c0 ? c0.pitch : null,
             camFov: c0 ? c0.camFov : null, camRange: c0 ? c0.camRange : null };
  `);
  ok(leg.legacyCams === 0, 'legacy map: load path adds NO cameras (supersession)', leg);
  ok(leg.n === 1 && leg.zb === 33 && Math.abs(leg.pitch - (-0.3)) < 1e-9 && leg.camFov === 70 && leg.camRange === 900,
     'map-carried seccam loads with zb/pitch/camFov/camRange intact', leg);

  console.log(`\ncheck-186-cameras: ${pass} pass, ${fail} fail, ${pend} pending`);
  process.exit(fail ? 1 : 0);
})();
