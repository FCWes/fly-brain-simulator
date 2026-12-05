// check-186-wall.js — Gate scaffold for build 186, Item 186-6 (camera
// wall: round-robin tiles, motion zones, event clips). Encoded at build
// start (B-14, step-2 gate work) from SPEC-186 §186-6's acceptance +
// PREP-186-REVERIFIED B-14. Run: node check-186-wall.js
//
// Contract (SPEC-186 §186-6):
//  - Motion zones: per camera, one rectangular zone in the camera's
//    ground footprint (world space). Detection is READ-ONLY and runs on
//    the staggered materials-clock pattern (~18 s stagger per camera,
//    offset by id) — no per-frame scans, no sense path touched. A hit
//    logs an event (time, camera name, who) to the wall's event list.
//  - Event clips: 6 s of feed frames into a RAM-only ring, max 12,
//    oldest dropped; nothing persisted (no storage key changes across
//    a clip capture).
//  - Round-robin: wall tiles share the one 15 Hz feed budget — over a
//    simulated minute at 3x3 every tile refreshes and the shared
//    budget is not exceeded.
//  - Zero-cost invariant: wall closed => secFrameHook early-return cost
//    identical to 185 (no feed work at all while closed).
// Hook contract (adapt names, not outcomes): the event list resolves
// from SEC.events, then secWallEvents(); a zone is armed via
// secZoneSet(cam, rect), else SEC.zones, else the camera's stored
// o.zone field (the inspector's stored form); detection is driven by
// stepping sim time, as the stagger rides the sim clock. Assertions
// whose hooks do not exist yet report PENDING, never pass.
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
function pending(name) { pend++; console.log('  PEND ' + name + ' (needs a 186 hook — see SPEC-186 §186-6)'); }

(async () => {
  if (!fs.existsSync(FILE)) { console.log('PENDING: 186 candidate not present yet:', FILE); process.exit(0); }
  const { run, virgin } = await boot(FILE);
  const R = (code) => JSON.parse(run(`JSON.stringify((()=>{ ${code} })())`));
  const VJ = JSON.stringify(virgin);

  console.log('— zone detection on synthetic placements —');
  // The fly is re-pinned to her fixture point before every step (gate
  // fixture technique: the autopilot must not wander her out of the
  // zone mid-drive; detection reads positions on its own stagger tick).
  const zone = R(`
    const evList = () => (typeof SEC !== 'undefined' && Array.isArray(SEC.events)) ? SEC.events
      : (typeof secWallEvents === 'function') ? secWallEvents() : null;
    if (!evList()) return { noevents: true };
    if (typeof TYPES === 'undefined' || !TYPES['seccam']) return { nocam: true };
    OBJS.length = 0;
    const cam = mkObj('seccam', 300, 300); cam.name = 'Gate cam'; OBJS.push(cam);
    const rect = { x: 200, y: 200, w: 200, d: 200 };
    let armed = false;
    if (typeof secZoneSet === 'function') { secZoneSet(cam, rect); armed = true; }
    else if (typeof SEC !== 'undefined' && Array.isArray(SEC.zones)) { SEC.zones.push(Object.assign({ cam: cam.id }, rect)); armed = true; }
    else { cam.zone = rect; armed = !!cam.zone; }
    const zoneVisible = armed && ((typeof SEC !== 'undefined' && Array.isArray(SEC.zones) && SEC.zones.length > 0) || !!cam.zone || typeof secZoneSet === 'function');
    if (!zoneVisible) return { noarm: true };
    try { if (typeof secSetOpen === 'function') secSetOpen(true); else if (typeof SEC !== 'undefined') SEC.open = true; } catch (e) {}
    FLIES.length = 0;
    for (const k in ${VJ}) fly[k] = ${VJ}[k];
    FLIES.push(fly); fly.dead = false;
    const ev0 = evList().length;
    const drive = (fx, fy, maxSteps) => {
      // 186 batch 7 FIXTURE FIX (disclosed in the batch-7 filings): the
      // scaffold compared every phase against the pre-phase-1 ev0, so
      // once the fly-in event existed, phases 2 and 3 "detected" at
      // step 0 and broke after 6 steps — the outside phase never
      // actually ran its stagger cycle and the hunter phase never
      // reached a detection tick. Each phase now baselines at its own
      // start. No assert, tolerance or expected value changed; phases
      // 2 and 3 became STRICTER (their full drives now run).
      const base = evList().length;
      let firstAt = -1;
      for (let i = 0; i < maxSteps; i++) {
        fly.x = fx; fly.y = fy; fly.dead = false;
        stepSim(0.05);
        if (firstAt < 0 && evList().length > base) firstAt = i;
        if (firstAt >= 0 && i > firstAt + 5) break;
      }
      return firstAt;
    };
    // fly inside the zone -> exactly one event naming camera + who
    const atIn = drive(300, 300, 700);
    const evIn = evList().slice(ev0);
    // fly outside -> no new event over a full stagger cycle
    const evMid = evList().length;
    drive(950, 950, 500);
    const evOut = evList().slice(evMid);
    // hunter inside -> an event naming the hunter
    const sp = mkObj('spider', 300, 300); OBJS.push(sp);
    const evMid2 = evList().length;
    const atHunter = drive(950, 950, 700);
    const evHunter = evList().slice(evMid2);
    return { atIn, evIn, evOut, atHunter, evHunter, camId: cam.id, camName: cam.name };
  `);
  if (zone.noevents) pending('zone detection (wall event list hook: SEC.events / secWallEvents)');
  else if (zone.nocam) pending('zone detection (seccam type — Item 186-1 hook)');
  else if (zone.noarm) pending('zone detection (zone could not be armed through a resolved surface)');
  else {
    ok(zone.atIn >= 0 && zone.evIn.length === 1, 'fly in zone -> exactly one event', zone);
    if (zone.evIn.length === 1) {
      const e = JSON.stringify(zone.evIn[0]);
      ok(e.includes(String(zone.camName)) || e.includes(String(zone.camId)), 'event names the camera', zone.evIn[0]);
      ok(/fly/i.test(e), 'event names who (the fly)', zone.evIn[0]);
    }
    ok(zone.evOut.length === 0, 'fly outside zone -> no event over a stagger cycle', zone.evOut);
    ok(zone.atHunter >= 0 && zone.evHunter.length >= 1 && /spider|hunter/i.test(JSON.stringify(zone.evHunter[0])),
       'hunter in zone -> event naming the hunter', zone.evHunter);
  }

  console.log('— stagger discipline: offset by id, no per-frame scans —');
  const stag = R(`
    const evList = () => (typeof SEC !== 'undefined' && Array.isArray(SEC.events)) ? SEC.events
      : (typeof secWallEvents === 'function') ? secWallEvents() : null;
    if (!evList() || typeof TYPES === 'undefined' || !TYPES['seccam']) return { nohook: true };
    OBJS.length = 0;
    const mk = (x) => { const c = mkObj('seccam', x, 300); OBJS.push(c);
      const rect = { x: 200, y: 200, w: 200, d: 200 };
      if (typeof secZoneSet === 'function') secZoneSet(c, rect);
      else if (typeof SEC !== 'undefined' && Array.isArray(SEC.zones)) SEC.zones.push(Object.assign({ cam: c.id }, rect));
      else c.zone = rect; return c; };
    const cA = mk(280), cB = mk(320);
    try { if (typeof secSetOpen === 'function') secSetOpen(true); else if (typeof SEC !== 'undefined') SEC.open = true; } catch (e) {}
    FLIES.length = 0;
    for (const k in ${VJ}) fly[k] = ${VJ}[k];
    FLIES.push(fly); fly.dead = false;
    const ev0 = evList().length;
    const firstAt = {};
    for (let i = 0; i < 900; i++) {
      fly.x = 300; fly.y = 300; fly.dead = false;
      stepSim(0.05);
      const evs = evList().slice(ev0);
      for (const e of evs) {
        const s = JSON.stringify(e);
        if (firstAt.A === undefined && (s.includes(String(cA.id)) || s.includes('Gate cam'))) firstAt.A = i;
        if (firstAt.B === undefined && s.includes(String(cB.id))) firstAt.B = i;
      }
      if (firstAt.A !== undefined && firstAt.B !== undefined) break;
    }
    // no per-frame scans: well inside one stagger interval, nothing new
    const n0 = evList().length;
    for (let i = 0; i < 100; i++) { fly.x = 300; fly.y = 300; stepSim(0.05); }
    return { firstAt, extra: evList().length - n0, idA: cA.id, idB: cB.id };
  `);
  if (stag.nohook) pending('stagger discipline (wall event list / seccam hooks)');
  else {
    ok(stag.firstAt.A !== undefined && stag.firstAt.B !== undefined && stag.firstAt.A !== stag.firstAt.B,
       'two cameras’ staggers are offset by id', stag);
    ok(stag.extra === 0, 'no per-frame scans: no new detection inside one stagger interval', stag);
  }

  console.log('— clip ring: cap 12, oldest dropped, RAM-only —');
  const keys0 = R(`
    try { return { keys: Object.keys(localStorage).sort() }; } catch (e) { return { nokeys: true }; }
  `);
  const clips = R(`
    const clips = (typeof SEC !== 'undefined' && Array.isArray(SEC.clips)) ? SEC.clips
      : (typeof secWallClips === 'function') ? secWallClips() : null;
    if (!clips) return { noclips: true };
    return { n: clips.length, cap: clips.length <= 12 };
  `);
  const keys1 = R(`
    try { return { keys: Object.keys(localStorage).sort() }; } catch (e) { return { nokeys: true }; }
  `);
  if (clips.noclips) pending('clip ring (SEC.clips / secWallClips hook)');
  else {
    ok(clips.cap, 'clip ring never exceeds the cap of 12', clips);
    if (!keys0.nokeys && !keys1.nokeys) {
      ok(JSON.stringify(keys0.keys) === JSON.stringify(keys1.keys),
         'clip capture changes no storage keys (RAM-only)', { before: keys0.keys, after: keys1.keys });
    } else pending('clip RAM-only key-inventory diff (localStorage not readable headless)');
    // The full 13-event drive (force 13 captures, assert the oldest was
    // dropped) needs a direct capture/detect hook; without one it is
    // verified live at the wall, not asserted here.
    pending('clip ring oldest-dropped drive (needs a direct capture hook; cap + RAM-only asserted above)');
  }

  console.log('— clip ring oldest-dropped: real zone events through the detection path —');
  // 186 batch 7 extension (disclosed in the batch-7 CALL): the base gate
  // PENDs this drive for want of a capture hook. The landing's hook IS
  // the real path — arm a zone, pin the fly inside, step sim time and
  // let the staggered detection fire events, each starting a clip.
  // 14 events must leave a ring of exactly 12 with the drive's first
  // event's clip evicted.
  const drop = R(`
    const clips = (typeof SEC !== 'undefined' && Array.isArray(SEC.clips)) ? SEC.clips : null;
    if (!clips || typeof secZoneSet !== 'function') return { nohook: true };
    OBJS.length = 0;
    const cam = mkObj('seccam', 300, 300); cam.name = 'Drop cam'; OBJS.push(cam);
    secZoneSet(cam, { x: 200, y: 200, w: 200, d: 200 });
    try { if (typeof secSetOpen === 'function') secSetOpen(true); else if (typeof SEC !== 'undefined') SEC.open = true; } catch (e) {}
    FLIES.length = 0;
    for (const k in ${VJ}) fly[k] = ${VJ}[k];
    FLIES.push(fly); fly.dead = false;
    const evBase = SEC.events.length;
    let steps = 0;
    while (SEC.events.length - evBase < 14 && steps < 30000) {
      fly.x = 300; fly.y = 300; fly.dead = false;
      // Fixture vitals (disclosed): a pinned fly cannot reach food or
      // water and dies on her virgin reserves in ~190 sim-seconds —
      // before the ~250 s of stagger ticks 14 events need (measured:
      // 8 events, then death at ~step 2900, probe-drop2). The gate's
      // own fixture technique is pinning; the vitals are pinned too.
      fly.hunger = 100; fly.water = 100; fly.health = 100;
      stepSim(0.05); steps++;
    }
    const evs = SEC.events.slice(evBase);
    return { steps, evCount: evs.length, firstEvT: evs.length ? evs[0].t : null,
             ringN: clips.length, ringTs: clips.map(c => c.t) };
  `);
  if (drop.nohook) pending('clip oldest-dropped drive (secZoneSet / SEC.clips hooks)');
  else {
    ok(drop.evCount >= 14, 'drop drive produced 14 real detection events', drop);
    ok(drop.ringN === 12, 'clip ring holds exactly 12 after 14+ captures', drop);
    ok(drop.firstEvT !== null && !drop.ringTs.includes(drop.firstEvT),
       'the evicted clip is the oldest (the drive’s first event clip is gone)', drop);
  }

  console.log('— verbatim panel copy (source) —');
  // 186 batch 7 extension (disclosed in the batch-7 CALL; readiness gap
  // W1 + B-5): the three prescribed lines live in the panel's strings —
  // asserted against the candidate source, and the event-line template
  // must carry no fly-perception verbs (she does not perceive the wall).
  {
    const src = fs.readFileSync(FILE, 'utf8');
    ok(src.includes('Wall tiles share one feed — each tile refreshes at ~1.7 Hz in 3×3.'),
       'verbatim wall line present in the panel strings');
    ok(src.includes('Clips are held in memory only — max 12, oldest dropped, nothing saved'),
       'verbatim clips disclosure present in the panel strings');
    ok(src.includes('Zones are your surveillance only — detection is read-only and she does not react to it.'),
       'verbatim zone copy present in the panel strings (B-5)');
    const m = src.match(/function secEventText\(e\)\{[^}]*\}/);
    ok(!!m && !/sees|notices|hears|feels|spots|watches/i.test(m[0]),
       'event-line template contains no fly-perception verbs (B-5)', m && m[0]);
  }

  console.log('— zero-cost invariant: wall closed => no feed work —');
  const zc = R(`
    if (typeof secFrameHook !== 'function' || typeof SEC === 'undefined') return { nohook: true };
    try { if (typeof secSetOpen === 'function') secSetOpen(false); } catch (e) {}
    SEC.open = false; if ('wallOpen' in SEC) SEC.wallOpen = false;
    const lf = SEC.lastFeed;
    const evN = Array.isArray(SEC.events) ? SEC.events.length : 0;
    for (let i = 0; i < 600; i++) secFrameHook(i);
    return { lf, lf2: SEC.lastFeed, evN, evN2: Array.isArray(SEC.events) ? SEC.events.length : 0 };
  `);
  if (zc.nohook) pending('zero-cost invariant (secFrameHook / SEC hooks)');
  else ok(zc.lf === zc.lf2 && zc.evN === zc.evN2,
          'wall closed: 600 frame hooks perform no feed work (lastFeed and events untouched)', zc);

  console.log('— round-robin: simulated minute at 3x3 within the shared 15 Hz budget —');
  const rr = R(`
    // 186 batch 7 extension (disclosed in the batch-7 CALL; readiness
    // gap W3): the wall is a panel MODE — open it through the product's
    // own setter at the 3x3 grid before reading the tiles hook.
    if (typeof secWallSetOpen === 'function') secWallSetOpen(true);
    if (typeof secWallSetGrid === 'function') secWallSetGrid(9);
    const tiles = (typeof SEC !== 'undefined' && (SEC.tiles || SEC.wallTiles)) || null;
    if (!tiles) return { notiles: true };
    try { if (typeof secSetOpen === 'function') secSetOpen(true); else if (typeof SEC !== 'undefined') SEC.open = true; } catch (e) {}
    const stampOf = (t) => (t && (t.lastRefresh !== undefined ? t.lastRefresh : t.stamp !== undefined ? t.stamp : t.last)) ;
    const before = tiles.map(stampOf);
    let renders = 0; const seen = tiles.map(() => 0);
    let prev = before.slice();
    // 186 batch 7 fixture note (disclosed): the scaffold drove
    // i <= 1800 — 1801 frames at 30 fps = 60.03 s, which legitimately
    // contains 901 slots at 15 Hz (both endpoints serve). The product
    // served exactly at rate (901, never faster); the budget assert
    // (<= 15*60) is a statement about a 60 s interval, so the drive
    // now spans exactly [0, 60): i < 1800. No assert changed.
    for (let i = 0; i < 1800; i++) {
      const t = i / 30;
      if (typeof secFrameHook === 'function') secFrameHook(t);
      if (typeof secTick2D === 'function') secTick2D(t, null);
      const now = tiles.map(stampOf);
      for (let k = 0; k < tiles.length; k++) if (now[k] !== prev[k]) { renders++; seen[k]++; }
      prev = now;
    }
    return { nTiles: tiles.length, seen, renders, budget: 15 * 60 };
  `);
  if (rr.notiles) pending('round-robin schedule (wall tile refresh stamps: SEC.tiles / SEC.wallTiles)');
  else {
    ok(rr.seen.every(n => n >= 1), 'round-robin: every tile refreshes within a simulated minute', rr);
    ok(rr.renders <= rr.budget, 'round-robin: shared 15 Hz budget not exceeded', rr);
  }

  console.log('— grid layouts: tile count follows the selected grid —');
  // 186 batch 7 extension (disclosed in the batch-7 CALL; readiness gap
  // W3): layouts 1 / 2x2 / 3x3 asserted through the product's own grid
  // setter — tiles = min(grid, placed cameras). Tile click → promote
  // stays a live-look item (named in the readiness, §5 W-12).
  const grids = R(`
    if (typeof secWallSetGrid !== 'function' || typeof secWallSetOpen !== 'function') return { nohook: true };
    secWallSetOpen(true);
    const defs = (typeof secDefs === 'function') ? secDefs() : null;
    const nCam = defs ? defs.length : 0;
    const counts = {};
    for (const g of [1, 4, 9]) { secWallSetGrid(g); counts[g] = (SEC.tiles || []).length; }
    secWallSetGrid(9);
    return { nCam, counts };
  `);
  if (grids.nohook) pending('grid layouts (secWallSetGrid / secWallSetOpen hooks)');
  else {
    ok(grids.nCam >= 1 && grids.counts[1] === Math.min(1, grids.nCam) &&
       grids.counts[4] === Math.min(4, grids.nCam) && grids.counts[9] === Math.min(9, grids.nCam),
       'tiles = min(grid, cameras) for 1 / 2x2 / 3x3', grids);
  }

  console.log(`\ncheck-186-wall: ${pass} pass, ${fail} fail, ${pend} pending`);
  process.exit(fail ? 1 : 0);
})();
