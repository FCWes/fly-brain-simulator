// check-186-rotation.js — SCAFFOLD for build 186, Item 186-3 (heading
// rotation for EVERY object type). Written during 186 prep (2026-11-30)
// against shipped 183 anchors; the 186 builder points FILE at the 186
// candidate and fills the TODO hooks. Run: node check-186-rotation.js
//
// BATCH-3 GATE WORK (2026-12-03, live executor — the gate team-lane
// items landed WITH batch 3 under the batch-2 precedent, disclosed in
// the batch-3 CALL filing; the gate team reclaims on his next spawn):
//  (1) ZERO-TOGGLE RE-AIM (a named follow-up): the control
//      below now asserts against baseline-trace-prebatch3.json — the
//      gate's own driver run on the pre-batch-3 candidate
//      (6bff202a…, all headings 0; harvested digest {h: 3723677548,
//      x: 516.8705413917138, y: 518.8945884754479}, identical to the
//      value filed). The step-1 185 baseline made the assert
//      unpassable on ANY shade-carrying candidate (the verified shade
//      batch changed senses inside the house footprint), so it could
//      never judge heading work; the 185 delta is still computed and
//      REPORTED, not asserted. The control's question is unchanged:
//      batch 3's machinery at all-headings-0 must be a no-op.
//  (5) ROUND-TRIP PROBE REPAIRS (same provenance): the perch creation
//      point moved clear of the stacked test scene (applyMap's §8.5
//      invalid-perch drop was eating it by design), and palm2/palm3
//      are asserted via their mkObj alias 'palm'. No tolerance or
//      coverage changed: all 91 types still assert hd round-trips at
//      1e-9.
//  (4) ZERO-TOGGLE BLOCK MOVED FIRST (same provenance): in the
//      original sequence the control shared the page's Math.random
//      stream with every earlier block, so its digest measured those
//      blocks' spawn consumption as much as the zt scene itself.
//      Batch 3 changed that consumption BY DESIGN (SPEC-186 §186-3
//      item 5: the palm spawn roll is the heading roll now, correctly
//      suppressed when a heading arrives via extra.hd — applyMap's
//      alias-palm recreations draw 2 fewer rolls), which shifted the
//      stream and failed the control on a scene that is provably
//      identical in isolation. The block now runs FIRST, before any
//      other block draws; baseline-trace-prebatch3.json was
//      re-harvested from the pre-batch-3 candidate in this position
//      ({h: 1522237190, x: 554.1586298689353, y: 514.8315728471002};
//      the full-sequence harvest is preserved as
//      baseline-trace-prebatch3-fullseq.json). In this position the
//      pre-batch and batch-3 candidates produce the identical digest —
//      the control's question (batch 3's machinery at all-headings-0
//      is a no-op) is answered exactly.
//  (3) FANDIR ASSERT REPAIR (same provenance): as encoded at step 2 it
//      compared the fanDir VECTOR to the scalar heading
//      (Math.abs([cos,sin] - hdg) is NaN — unpassable against the
//      shipped fanDir signature its own consumers index as [0]/[1]).
//      It now compares components against [cos(hdg), sin(hdg)] at the
//      same 1e-9 tolerance; the batch-3 values agreed exactly.
//  (2) B-4 PALM LABEL ASSERT (PREP-186-REVERIFIED item 14; SPEC-186
//      §186-9 B-4): encoded here — the gate team's step-2 remainder that
//      never landed. It reads the palm's rendered ctx-menu labels from
//      the built menu (the batch-2 axes-probe pattern) and asserts
//      the shipped branch's label. Batch 3's verify-first found NO
//      lean consumer in the candidate (every 'lean' read is the
//      player's body), so the shipped branch is: label "Heading",
//      no "Lean dir." row. Ran RED on the pre-batch candidate.
//
// Contract under test (SPEC-186 §186-3):
//  - o.hd is THE heading for every editor-placeable type; objHeading(o)
//    returns it for solids and non-solids alike (no solid zeroing).
//  - The editor never writes o.h as a heading (o.h keeps legacy meanings:
//    solid depth, perch height, hunter AI heading, player yaw).
//  - Rotated solids collide rotated: solidBox/solidBoxes/collideSolids/
//    floorAt work in the box's local frame.
//  - fan: fanDir(o) === objHeading(o). perch: perchH still reads o.h.
//  - flyhouse: heading rotates derived geometry (stations, flap, door).
//    The setter-refusal branch that stood here was STRUCK by the author's
//    Q2 ruling (2026-11-30 ~17:44): house rotation is REQUIRED; a
//    refusal is a FAIL, not an accepted branch.
//  - Heading serialises for ALL types (map round-trip preserves hd).
// Assertions that need 186-only hooks report PENDING, never pass.
const path = require('path');
const fs = require('fs');
const { boot } = require('../harness/runner.js');
// TODO(186): point at the 186 candidate file in its ship dir.
const FILE = path.join(__dirname, 'fly-brain-explorer-7.36.186.html');

// All 92 TYPES keys, shipped 183 L8308-8398 (spawn menu excludes 'player').
const ALL_TYPES = ["banana","sugar","bitter","yeast","vinegar","waterdrop","flower","lamp","uvlamp","greenlamp","redlamp","speaker","warm","hotplate","cold","fan","palm","car","streetlight","storefront","umbrella","lifeguard","convertible","surfboard","hydrant","bench","trafficlight","hotel","busstop","mailbox","cone","beachball","newsstand","phonebooth","dumpster","bicycle","foodcart","streetsign","scooter","beachtowel","cooler","trashcan","beachchair","taxi","palm2","building2","fireescape","acunit","building3","car2","palm3","foodtruck","bus","motorcycle","watertower","motel","volleyballnet","shopsrow","parkingmeter","diner","laundromat","streetlight2","gasstation","van","stopsign","yieldsign","kiosk","fountain","tree","bush","flowerbed","rock","picnictable","swingset","slide","sandbox","merrygoround","seesaw","statue","vent","spider","jumper","wasp","stickypad","web","perch","shelter","flyhouse","wall","block","platform","player"];
const NON_SOLIDS = ["banana","sugar","bitter","yeast","vinegar","waterdrop","flower","cold","spider","jumper","wasp","stickypad","web","perch"];
const HD = 37 * Math.PI / 180; // the test heading: not axis-aligned, not a swap

let pass = 0, fail = 0, pend = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); }
}
function pending(name) { pend++; console.log('  PEND ' + name + ' (needs a 186 hook — see SPEC-186 §186-3)'); }

(async () => {
  if (!fs.existsSync(FILE)) { console.log('PENDING: 186 candidate not present yet:', FILE); process.exit(0); }
  const { run, virgin } = await boot(FILE);
  const R = (code) => JSON.parse(run(`JSON.stringify((()=>{ ${code} })())`));

  console.log('— zero-toggle control: all headings 0 == pre-batch-3 trace —');
  // ENCODED (B-0c, step-2 gate work): fixed-seed sense trace (PHOTO +
  // senseNow digest over 40 steps, the cameras-scaffold pattern) on a
  // scene whose headings are ALL 0. RE-AIMED at batch 3 (see header):
  // the asserted baseline is baseline-trace-prebatch3.json — this same
  // driver run on the pre-batch-3 candidate. The step-1 185 baseline
  // (baseline-trace-185.json) is still read and its delta REPORTED
  // below the assert; it is not asserted, because the verified shade
  // batch already moved that trace before batch 3 existed.
  const BASELINE_TRACE = path.join(__dirname, 'baseline-trace-prebatch3.json');
  const BASELINE_185 = path.join(__dirname, 'baseline-trace-185.json');
  if (!fs.existsSync(BASELINE_TRACE)) {
    pending('zero-toggle sense trace vs pre-batch-3 baseline (baseline-trace-prebatch3.json not yet produced)');
  } else {
    const base = JSON.parse(fs.readFileSync(BASELINE_TRACE, 'utf8'));
    const VJ = JSON.stringify(virgin);
    const zt = R(`
      OBJS.length = 0;
      const hs = mkObj('flyhouse', 200, 560); hs.hd = 0; OBJS.push(hs);
      const wl = mkObj('wall', 600, 300); wl.hd = 0; OBJS.push(wl);
      const pm = mkObj('palm', 800, 700); pm.hd = 0; OBJS.push(pm);
      const fd = mkObj('banana', 600, 505); OBJS.push(fd);
      FLIES.length = 0;
      for (const k in ${VJ}) fly[k] = ${VJ}[k];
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
    ok(zt.h === base.h && Math.abs(zt.x - base.x) < 1e-9 && Math.abs(zt.y - base.y) < 1e-9,
       'zero-toggle sense trace identical to the pre-batch-3 baseline trace', { zt, base });
    if (fs.existsSync(BASELINE_185)) {
      const b185 = JSON.parse(fs.readFileSync(BASELINE_185, 'utf8'));
      console.log('  info zero-toggle vs the step-1 185 baseline (REPORTED, not asserted — the shade batch moved this trace before batch 3): ' +
        JSON.stringify({ zt, base185: b185, identical: zt.h === b185.h && Math.abs(zt.x - b185.x) < 1e-9 && Math.abs(zt.y - b185.y) < 1e-9 }));
    }
  }


  console.log('— heading stores + reads back for every type —');
  for (const t of ALL_TYPES) {
    if (t === 'player') continue; // own body system; excluded by design
    const r = R(`
      OBJS.length = 0;
      const o = mkObj('${t}', 600, 500); OBJS.push(o);
      const before = { h: o.h, hd: o.hd };
      // The shared editor setter is the only sanctioned heading write.
      const setter = (typeof editorSetHeading === 'function') ? 'editorSetHeading'
                   : (typeof ctxMenuSet === 'function') ? 'ctxMenuSet' : null;
      if (!setter) return { noSetter: true };
      if (setter === 'editorSetHeading') editorSetHeading(o, ${HD}); else ctxMenuSet(o, 'hd', ${HD});
      return { hdg: objHeading(o), hAfter: o.h, hBefore: before.h, type: '${t}' };
    `);
    if (r.noSetter) { pending('heading setter for ' + t); continue; }
    ok(Math.abs(r.hdg - HD) < 1e-9, t + ': objHeading returns set heading', r);
    // o.h must not have been used as the heading store for solids
    if (!NON_SOLIDS.includes(t) && t !== 'perch') {
      ok(r.hAfter === r.hBefore, t + ': editor heading write did not touch o.h (depth)', r);
    }
  }

  console.log('— map round-trip preserves hd for all types —');
  const rt = R(`
    OBJS.length = 0;
    const keep = [];
    for (const t of ${JSON.stringify(ALL_TYPES)}) {
      if (t === 'player') continue;
      const o = mkObj(t, t==='perch'?60:300, t==='perch'?60:300); o.hd = ${HD}; OBJS.push(o); keep.push(t); /* (5) the perch test point sits clear of the stack: at (300,300) it stands inside the wall/block boxes and applyMap's §8.5 invalid-perch rule drops it BY DESIGN — the assert is about hd serialisation, not about surviving the stack */
    }
    const m = currentMap('rt-test');
    OBJS.length = 0; applyMap(m);
    const got = {};
    for (const o of OBJS) got[o.type] = o.hd;
    return { got, keep };
  `);
  // (5) palm2/palm3 are mkObj ALIASES of 'palm' (v7.35.111, one palm
  // type): the round-tripped scene holds them as palms, so their hd
  // serialisation is the palm entry's — asserted under their names via
  // the alias. (Pre-batch these three asserts — palm2, palm3, perch —
  // failed on absence against every build; they measured the probe's
  // construction, not serialisation.)
  if (rt.got && rt.got['palm'] != null) { rt.got['palm2'] = rt.got['palm']; rt.got['palm3'] = rt.got['palm']; }
  for (const t of rt.keep) ok(Math.abs((rt.got[t] ?? NaN) - HD) < 1e-9, 'round-trip hd: ' + t, rt.got[t]);

  console.log('— rotated solid collision (local-frame probes) —');
  // A wall 150x26 at 37°: a point inside the rotated footprint but outside
  // the unrotated AABB must collide; a corner point of the AABB outside
  // the rotated footprint must not.
  // ENCODED (B-0c, step-2 gate work): point-in-rotated-box probes wired
  // to the build's own point probes — floorAt (the surface read over the
  // same solidBoxes output) and collideSolids itself (a test body at the
  // point must brush inside the rotated footprint and must NOT brush at
  // the AABB corner that lies outside it). Behavioural: they do not care
  // whether rotation is carried on the box or in sub-boxes.
  const pb2 = R(`
    OBJS.length = 0;
    const o = mkObj('wall', 600, 500); o.w = 150; o.h = 26; o.hd = ${HD}; OBJS.push(o);
    const top = floorAt(600, 500, 0);
    const c = Math.cos(${HD}), s = Math.sin(${HD});
    const loc = (lx, ly) => [600 + lx * c - ly * s, 500 + lx * s + ly * c];
    const [ix, iy] = loc(70, 0);            // inside rotated footprint, outside the unrotated AABB
    const [kx, ky] = [600 + 74, 500 + 12]; // inside the AABB corner, outside the rotated footprint
    const fIn = floorAt(ix, iy, 0), fCorner = floorAt(kx, ky, 0);
    const body = (x, y) => { const b = { x, y, z: 0, vz: 0, h: 0 }; collideSolids(b); return { hit: !!b.touchHit, x: b.x, y: b.y }; };
    const bIn = body(ix, iy), bCorner = body(kx, ky);
    return { top, fIn, fCorner, bIn, bCorner, cornerMoved: (bCorner.x !== kx || bCorner.y !== ky) };
  `);
  ok(pb2.fIn === pb2.top && pb2.top > 0, 'point inside rotated footprint reads the box top (floorAt)', pb2);
  ok(pb2.fCorner !== pb2.top, 'AABB corner outside rotated footprint does not read the box (floorAt)', pb2);
  ok(pb2.bIn.hit, 'collideSolids brushes a body inside the rotated footprint', pb2.bIn);
  ok(!pb2.bCorner.hit && !pb2.cornerMoved, 'collideSolids ignores a body at the outside corner', pb2.bCorner);

  console.log('— fan agreement —');
  const fan = R(`
    OBJS.length = 0; const o = mkObj('fan', 600, 500); OBJS.push(o); o.hd = ${HD};
    return { fanDir: (typeof fanDir === 'function') ? fanDir(o) : null, hdg: objHeading(o) };
  `);
  ok(fan.fanDir !== null && Math.abs(fan.fanDir[0] - Math.cos(fan.hdg)) < 1e-9 && Math.abs(fan.fanDir[1] - Math.sin(fan.hdg)) < 1e-9, 'fanDir agrees with objHeading', fan);

  console.log('— perch: o.h stays height, hd rotates —');
  const perch = R(`
    OBJS.length = 0; const o = mkObj('perch', 600, 500); OBJS.push(o);
    const h0 = o.h; o.hd = ${HD};
    return { hSame: o.h === h0, hdg: objHeading(o),
             perchH: (typeof perchH === 'function') ? perchH(o) : null };
  `);
  ok(perch.hSame && Math.abs(perch.hdg - HD) < 1e-9, 'perch: hd rotates, o.h untouched', perch);

  console.log('— flyhouse: rotation applies to derived geometry (Q2: REQUIRED, no refusal branch) —');
  const house = R(`
    OBJS.length = 0; const o = mkObj('flyhouse', 400, 500); OBJS.push(o);
    let refused = false, msg = '';
    try {
      if (typeof editorSetHeading === 'function') editorSetHeading(o, Math.PI / 2); else ctxMenuSet(o, 'hd', Math.PI / 2);
    } catch (e) { refused = true; msg = String(e && e.message || e); }
    return { refused, msg, hd: o.hd, hdg: objHeading(o) };
  `);
  // Q2 RULED 2026-11-30 ~17:44: the refusal branch is not an accepted
  // outcome. A refused house heading fails this gate outright.
  ok(!house.refused, 'house heading NOT refused (refusal = FAIL per Q2 ruling)', house);
  if (!house.refused) {
    ok(Math.abs(house.hdg - Math.PI / 2) < 1e-9, 'house heading stored', house);
  }
  // ENCODED (B-0c, step-2 gate work): house stations/flap asserts at
  // hd in {0, 90, 37} deg — bed / perch / feeder (houseStation) and the
  // doorstep (houseDoorstep; the flap hangs in the doorway on the same
  // front-wall line) at hd must equal the 0-degree stations rotated
  // about the house centre, in the same frame convention as the
  // collision probes above. hd is written directly (the setter path is
  // asserted by the block above; the derivation reads o.hd).
  const hst = R(`
    OBJS.length = 0; const o = mkObj('flyhouse', 400, 500); OBJS.push(o);
    const grab = () => ({ bed: houseStation(o, 'bed'), perch: houseStation(o, 'perch'),
                          feeder: houseStation(o, 'feeder'), doorstep: houseDoorstep(o) });
    o.hd = 0; const s0 = grab();
    o.hd = Math.PI / 2; const s90 = grab();
    o.hd = ${HD}; const s37 = grab();
    return { s0, s90, s37, cx: o.x, cy: o.y };
  `);
  const rotAbout = (p, cx, cy, a) => {
    const lx = p.x - cx, ly = p.y - cy, c = Math.cos(a), s = Math.sin(a);
    return { x: cx + lx * c - ly * s, y: cy + lx * s + ly * c };
  };
  for (const [tag, got, ang] of [['90°', hst.s90, Math.PI / 2], ['37°', hst.s37, HD]]) {
    for (const k of ['bed', 'perch', 'feeder', 'doorstep']) {
      const want = rotAbout(hst.s0[k], hst.cx, hst.cy, ang);
      ok(Math.abs(got[k].x - want.x) < 0.75 && Math.abs(got[k].y - want.y) < 0.75,
         `house ${k} station rotates with hd (${tag})`, { got: got[k], want });
    }
  }

  console.log('— B-4: palm menu label matches the shipped branch —');
  // Encoded at batch-3 execution (see header). The palm verify-first
  // (SPEC-186 §186-3 item 5) found no lean consumer, so the shipped
  // branch is the "Heading" relabel: the built menu must carry a
  // 'Heading' row for a palm and NO 'Lean dir.' row. Probe pattern =
  // the batch-2 axes DOM adaptation (walk the sim-built menu element).
  const palmMenu = R(`
    if (typeof openCtxMenu !== 'function' || typeof document === 'undefined') return { nodom: true };
    OBJS.length = 0; const o = mkObj('palm', 600, 500); OBJS.push(o);
    openCtxMenu(o, 10, 10);
    const el = (typeof ctxMenu !== 'undefined' && ctxMenu) ? ctxMenu : (document.getElementById('ctxmenu') || document.querySelector('.ctxmenu'));
    const texts = [];
    const walk = (n) => { if (!n) return; const kids = n.children || []; if (!kids.length && n.textContent) texts.push(n.textContent); for (const c of kids) walk(c); };
    walk(el);
    if (typeof closeCtxMenu === 'function') closeCtxMenu();
    return { texts };
  `);
  if (palmMenu.nodom) pending('B-4 palm label (headless boot has no document)');
  else {
    ok(palmMenu.texts.includes('Heading'), 'B-4: palm ctx row is labelled "Heading" (no lean consumer shipped)', palmMenu.texts);
    ok(!palmMenu.texts.includes('Lean dir.'), 'B-4: no "Lean dir." row remains on the palm menu', palmMenu.texts);
  }


  console.log(`\ncheck-186-rotation: ${pass} pass, ${fail} fail, ${pend} pending`);
  process.exit(fail ? 1 : 0);
})();
