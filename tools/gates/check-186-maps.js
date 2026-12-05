// check-186-maps.js — SCAFFOLD for build 186, Item 186-8 (map templates,
// version history ✦, map diff) + Item 186-5 presets round-trip.
// Written during 186 prep (2026-11-30). Run: node check-186-maps.js
//
// Contract (SPEC-186 §186-8, §186-5):
//  - Round-trip: a scene using every 186 field (hd on solids, zb,
//    seccam fields pitch/camFov/camRange, sky.climate) serialises and
//    re-applies EXACTLY (no field dropped by currentMap/applyMap).
//  - History: saving a named map twice puts the prior version in
//    flybrain.maphistory.v1 (cap 20/map, oldest dropped); restoring a
//    history entry reproduces its object list exactly.
//  - flybrain.maps.v1 format is untouched (older builds still read it).
//  - Diff: added/removed/moved/changed lists are exact on a synthetic
//    pair with known differences.
//  - Presets: flybrain.presets.v1 save/apply round-trips per type; the
//    183 flybrain.blocks.v1 data is not touched.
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
function pending(name) { pend++; console.log('  PEND ' + name + ' (needs a 186 hook — see SPEC-186 §186-8)'); }

(async () => {
  if (!fs.existsSync(FILE)) { console.log('PENDING: 186 candidate not present yet:', FILE); process.exit(0); }
  const { run } = await boot(FILE);
  const R = (code) => JSON.parse(run(`JSON.stringify((()=>{ ${code} })())`));

  console.log('— round-trip with every 186 field —');
  const rt = R(`
    OBJS.length = 0;
    const w = mkObj('wall', 500, 500); w.hd = 0.646; w.zb = 40; OBJS.push(w);
    const c = mkObj('seccam', 300, 300); c.zb = 58; c.hd = 1.1; c.pitch = -0.3; c.camFov = 62; c.camRange = 900; c.name = 'Porch'; OBJS.push(c);
    const h = mkObj('flyhouse', 200, 560); h.hd = 0; OBJS.push(h);
    const m1 = currentMap('rt186');
    const s1 = JSON.stringify(m1.objects);
    OBJS.length = 0; applyMap(m1);
    const m2 = currentMap('rt186');
    return { same: s1 === JSON.stringify(m2.objects), m1, m2 };
  `);
  ok(rt.same, 'serialise -> apply -> serialise is a fixed point (no field dropped)', rt.same ? '' : { a: rt.m1.objects, b: rt.m2.objects });

  console.log('— diff exactness on a synthetic pair —');
  const df = R(`
    if (typeof mapDiff !== 'function') return { nohook: true };
    const A = { objects: [ {type:'wall', x:100, y:100}, {type:'lamp', x:200, y:200}, {type:'tree', x:300, y:300} ] };
    const B = { objects: [ {type:'wall', x:100, y:100}, {type:'lamp', x:260, y:200}, {type:'bush', x:400, y:400} ] };
    return mapDiff(A, B);
  `);
  if (df.nohook) pending('mapDiff(a, b) pure function');
  else {
    ok(df.added.length === 1 && df.added[0].type === 'bush', 'diff: added = [bush]', df);
    ok(df.removed.length === 1 && df.removed[0].type === 'tree', 'diff: removed = [tree]', df);
    ok(df.moved.length === 1 && df.moved[0].type === 'lamp', 'diff: moved = [lamp +60x]', df);
  }

  console.log('— diff: changed fields + plain-word summary (G5, batch 6) —');
  const chg = R(`
    if (typeof mapDiff !== 'function' || typeof mapDiffSummary !== 'function') return { nohook: true };
    const A = { objects: [ {type:'flyhouse', x:200, y:560, roofMode:'solid'}, {type:'wall', x:100, y:100, ht:60} ] };
    const B = { objects: [ {type:'flyhouse', x:200, y:560, roofMode:'glass'}, {type:'wall', x:100, y:100, ht:90} ] };
    const d = mapDiff(A, B);
    return { d, summary: mapDiffSummary(d) };
  `);
  if (chg.nohook) pending('mapDiff changed list + mapDiffSummary plain words');
  else {
    ok(chg.d.changed.length === 2, 'diff: changed = [flyhouse, wall] on a field-only pair', chg.d);
    const flds = chg.d.changed.map(c => (c.fields || []).join(',')).join(',');
    ok(flds.includes('roofMode') && flds.includes('ht'), 'diff: changed carries the field lists (roofMode, ht)', chg.d.changed);
    ok(chg.summary.includes('roof mode') && !chg.summary.includes('roofMode'), 'diff summary renders field names in plain words (roof mode, never roofMode)', chg.summary);
  }

  console.log('— version history —');
  // History lives in localStorage; the headless boot may stub it. If the
  // build exposes the history store as a function over an injectable
  // backing (preferred), probe that; else PENDING and verify live.
  const hist = R(`
    const api = (typeof mapHistorySave === 'function' && typeof mapHistoryList === 'function');
    if (!api) return { nohook: true };
    OBJS.length = 0; OBJS.push(mkObj('wall', 100, 100));
    mapHistorySave('hist-test', currentMap('hist-test'));
    OBJS.length = 0; OBJS.push(mkObj('wall', 100, 100), mkObj('lamp', 200, 200));
    mapHistorySave('hist-test', currentMap('hist-test'));
    const list = mapHistoryList('hist-test');
    return { n: list.length, firstCount: list.length && list[0].map.objects.length };
  `);
  if (hist.nohook) pending('mapHistorySave/List over flybrain.maphistory.v1');
  else {
    ok(hist.n >= 1, 'history holds the prior version after a second save', hist);
    ok(hist.firstCount === 1, 'history entry reproduces the prior object list (1 object)', hist);
  }
  console.log('— history cap: 21 saves -> 20 entries, oldest dropped (G3, batch 6) —');
  const cap = R(`
    if (typeof mapHistorySave !== 'function' || typeof mapHistoryList !== 'function') return { nohook: true };
    for (let i = 1; i <= 21; i++) mapHistorySave('cap-test', { format: 2, name: 'cap-test', objects: Array.from({length: i}, () => ({type: 'wall', x: 1, y: 1})) });
    const list = mapHistoryList('cap-test');
    return { n: list.length, first: list.length && list[0].map.objects.length, last: list.length && list[list.length - 1].map.objects.length };
  `);
  if (cap.nohook) pending('history cap probe (21 saves -> 20 entries)');
  else {
    ok(cap.n === 20, 'history cap: exactly 20 entries after 21 saves', cap);
    ok(cap.first === 2 && cap.last === 21, 'history cap: oldest dropped (first entry is save #2, last is #21)', cap);
  }

  console.log('— history restore reproduces the object list exactly (G4, batch 6) —');
  const rst = R(`
    if (typeof mapHistorySave !== 'function' || typeof mapHistoryList !== 'function') return { nohook: true };
    OBJS.length = 0;
    const w = mkObj('wall', 500, 500); w.hd = 0.646; w.zb = 40; OBJS.push(w);
    const c = mkObj('seccam', 300, 300); c.zb = 58; c.hd = 1.1; c.pitch = -0.3; c.camFov = 62; c.camRange = 900; c.name = 'Porch'; OBJS.push(c);
    const entry = currentMap('rst186');
    mapHistorySave('rst186', entry);
    const list = mapHistoryList('rst186');
    OBJS.length = 0; applyMap(list[list.length - 1].map);
    const back = currentMap('rst186');
    return { same: JSON.stringify(back.objects) === JSON.stringify(entry.objects), a: entry.objects, b: back.objects };
  `);
  if (rst.nohook) pending('history restore via applyMap reproduces the object list');
  else ok(rst.same, 'restore (applyMap of a history entry) reproduces the serialised object list exactly (incl. hd, zb, camera fields)', rst.same ? '' : rst);

  console.log('— presets round-trip + blocks untouched —');
  const pr = R(`
    const has = typeof presetSave === 'function' && typeof presetApply === 'function';
    if (!has) return { nohook: true };
    OBJS.length = 0; const o = mkObj('wall', 500, 500); OBJS.push(o);
    o.w = 220; o.ht = 90; o.hd = 0.3;
    presetSave('wall', 'Long fence', o);
    const p = mkObj('wall', 600, 600); OBJS.push(p);
    presetApply('wall', 'Long fence', p);
    return { w: p.w, ht: p.ht, hd: p.hd };
  `);
  if (pr.nohook) pending('presetSave/presetApply over flybrain.presets.v1');
  else ok(pr.w === 220 && pr.ht === 90 && Math.abs(pr.hd - 0.3) < 1e-9, 'preset applies stored fields exactly', pr);
  console.log('— templates row + default scene count (G2, batch 6) —');
  const tpl = R(`
    if (typeof mapTemplates !== 'function' || typeof garden183Scene !== 'function') return { nohook: true };
    const t = mapTemplates();
    const def = defaultScene();
    return { names: t.map(x => x.name), defCount: def.length,
             defCams: def.filter(o => o.type === 'seccam').map(o => [o.name, o.x, o.y, o.zb]),
             g183: garden183Scene().length };
  `);
  if (tpl.nohook) pending('mapTemplates() + garden183Scene() (templates row)');
  else {
    ok(tpl.names.includes('Coherent Garden') && tpl.names.includes('Garden (183)') && tpl.names.includes('City') && tpl.names.includes('Empty'), 'templates row: Coherent Garden / Garden (183) / City / Empty', tpl.names);
    ok(tpl.defCount === 55, 'default scene object count = 55 (coherence redesign placed)', tpl.defCount);
    ok(tpl.g183 === 28, 'Garden (183) preserves the 183 layout (28 objects)', tpl.g183);
    ok(tpl.defCams.length === 3 && tpl.defCams.map(c => c[0]).join(',') === 'Interior,Door,Yard', 'default scene carries the 3 placed cameras (Interior/Door/Yard)', tpl.defCams);
  }
  const star = R(`
    if (typeof mapSetStar !== 'function') return { nohook: true };
    const maps = savedMaps(); maps['star-test'] = currentMap('star-test'); storeMaps(maps);
    mapSetStar('star-test', true);
    const m2 = savedMaps();
    return { listed: mapTemplates().some(x => x.name === 'star-test' && x.starred), flag: !!(m2['star-test'] && m2['star-test'].star === true), format: m2['star-test'].format };
  `);
  if (star.nohook) pending('mapSetStar(name, on) — star = template flag inside the maps.v1 entry');
  else {
    ok(star.flag && star.format === 2, 'star rides inside the maps.v1 entry (format still 2, no new key)', star);
    ok(star.listed, 'starred saved map appears in the templates row', star);
  }

  console.log('— rehaul battery: hd materialisation + confinement (G1a, batch 6) —');
  const rh = R(`
    OBJS.length = 0;
    const fl = mkObj('flower', 300, 300); fl.h = 1.1; OBJS.push(fl);
    const rk = mkObj('rock', 400, 400); OBJS.push(rk);
    const hs = mkObj('flyhouse', 200, 560); OBJS.push(hs);
    const m = currentMap('rh186');
    const byType = {}; m.objects.forEach(o => { byType[o.type] = o; });
    return { flowerHd: byType.flower && byType.flower.hd, rockHd: byType.rock && ('hd' in byType.rock), houseHd: byType.flyhouse && byType.flyhouse.hd };
  `);
  ok(Math.abs(rh.flowerHd - 1.1) < 1e-9, 'rehaul: a legacy heading materialises into hd in the serialised form (flower h -> hd)', rh);
  ok(rh.rockHd === false, 'rehaul confinement: a type with no facing gains no hd (rock)', rh);
  ok(rh.houseHd === 0, 'rehaul: flyhouse carries hd in the serialised form (house frame)', rh);

  console.log('— rehaul battery: supersession — no cameras from the load path (G1c, batch 6) —');
  const sup = R(`
    OBJS.length = 0;
    applyMap({ format: 2, name: 'legacy-house', objects: [ {type:'flyhouse', x:200, y:560}, {type:'flower', x:300, y:300, h:0.5} ] });
    return { n: OBJS.length, cams: OBJS.filter(o => o.type === 'seccam').length };
  `);
  ok(sup.cams === 0 && sup.n === 2, 'supersession: a house-only legacy map gains NO cameras through the load path (conversion does not exist at runtime)', sup);

  console.log('— rehaul battery: reproduced camera views, F-RAY form (G1b, batch 6) —');
  const cam = R(`
    if (typeof secDefs !== 'function') return { nohook: true };
    const H = { x: 200, y: 560 };
    const OLD = [ {name:'Interior', dx:62, dy:-52, dz:50, tx:-30, ty:24, tz:4, fov:58, range:320},
                  {name:'Door', dx:4, dy:132, dz:84, tx:4, ty:99, tz:6, fov:55, range:480},
                  {name:'Yard', dx:305, dy:335, dz:250, tx:0, ty:0, tz:12, fov:50, range:1800} ];
    const placed = OLD.map(v => { const D = [v.tx - v.dx, v.ty - v.dy, v.tz - v.dz];
      return { type:'seccam', x:H.x + v.dx, y:H.y + v.dy, zb:v.dz - 26, name:v.name,
               hd:Math.atan2(D[1], D[0]), pitch:Math.atan2(D[2], Math.hypot(D[0], D[1])), camFov:v.fov, camRange:v.range }; });
    OBJS.length = 0; applyMap({ format: 2, name: 'rehaul-views', objects: [{type:'flyhouse', x:H.x, y:H.y}].concat(placed) });
    const defs = secDefs() || [];
    const byName = {}; defs.forEach(d => { byName[d.name] = d; });
    const out = OLD.map(v => { const d = byName[v.name]; if (!d) return { name: v.name, missing: true };
      const hd = Math.atan2(v.ty - v.dy, v.tx - v.dx), pt = Math.atan2(v.tz - v.dz, Math.hypot(v.tx - v.dx, v.ty - v.dy));
      const o = OBJS.find(q => q.type === 'seccam' && q.name === v.name);
      return { name: v.name, eye: [d.x, d.y, d.z], wantEye: [H.x + v.dx, H.y + v.dy, v.dz],
               hdErr: Math.abs((o ? o.hd : 9) - hd), pitchStored: o ? o.pitch : null, pitchDerived: pt,
               dirErr: Math.hypot(d.tx - (d.x + Math.cos(o.hd) * Math.cos(o.pitch) * 240), d.ty - (d.y + Math.sin(o.hd) * Math.cos(o.pitch) * 240), d.tz - Math.max(2, d.z + Math.sin(o.pitch) * 240)),
               fov: d.fov, range: d.range, wantFov: v.fov, wantRange: v.range }; });
    return { out };
  `);
  if (cam.nohook) pending('secDefs reproduced-view battery');
  else {
    for (const v of cam.out) {
      ok(v.eye && v.eye.join(',') === v.wantEye.join(','), 'rehaul view ' + v.name + ': eye position reproduces the 185-era view exactly', v);
      ok(v.hdErr < 1e-9 && v.dirErr < 1e-6, 'rehaul view ' + v.name + ': direction reproduces (F-RAY form: eye + direction + fov/range, not target points)', v);
      ok(v.fov === v.wantFov && v.range === v.wantRange, 'rehaul view ' + v.name + ': fov/range reproduce', v);
    }
    const door = cam.out.find(v => v.name === 'Door');
    ok(door && Math.abs(door.pitchStored - (-1.0)) < 1e-12 && Math.abs(door.pitchDerived - (-1.1706)) < 1e-3, 'F-DOOR named: Door pitch derives to -1.1706 and is placed at the -1.0 clamp floor (clamp NOT widened)', door);
  }

  console.log('— migration notes present for every shipped-library entry (G8, batch 6) —');
  const nt = R(`
    if (typeof REHAUL_NOTES === 'undefined') return { nohook: true };
    const ids = ['Coherent Garden', 'Garden (183)', 'City', 'Empty'].concat(Object.keys(ASSAYS));
    const missing = ids.filter(id => !REHAUL_NOTES[id]);
    return { n: ids.length - missing.length, want: ids.length, missing,
             cg: REHAUL_NOTES['Coherent Garden'] || '', g183: REHAUL_NOTES['Garden (183)'] || '' };
  `);
  if (nt.nohook) pending('REHAUL_NOTES — one migration note per shipped-library entry');
  else {
    ok(nt.n === nt.want, 'migration note present for every shipped-library entry (' + nt.want + ')', nt.missing);
    ok(nt.cg.includes('cameras placed where the house cameras were; nothing else moved.'), 'Coherent Garden note carries the §186-9 line verbatim', nt.cg);
    ok(nt.g183.includes('Nothing moved.'), 'Garden (183) note: the preserved layout, nothing moved', nt.g183);
  }

  console.log('— key inventory: memory.v1 sentinel (batch 6 form of the scaffold pend) —');
  // The headless localStorage stub exposes no key enumeration, so the
  // inventory assert runs in the form the stub supports: a sentinel in
  // flybrain.memory.v1 must survive a save+history cycle byte-identical,
  // and the new history key must exist and round-trip. The source-level
  // key inventory (only presets.v1 + maphistory.v1 new vs shipped 185)
  // is audited in the batch-6 patch report.
  const ki = R(`
    localStorage.setItem('flybrain.memory.v1', 'SENTINEL-186');
    const maps = savedMaps(); const prev = maps['ki-test']; maps['ki-test'] = currentMap('ki-test'); storeMaps(maps);
    if (prev && typeof mapHistorySave === 'function') mapHistorySave('ki-test', prev);
    const maps2 = savedMaps(); maps2['ki-test'] = currentMap('ki-test'); storeMaps(maps2);
    if (typeof mapHistorySave === 'function') mapHistorySave('ki-test', maps['ki-test']);
    return { mem: localStorage.getItem('flybrain.memory.v1'),
             histKey: localStorage.getItem('flybrain.maphistory.v1') !== null,
             histN: typeof mapHistoryList === 'function' ? mapHistoryList('ki-test').length : -1 };
  `);
  ok(ki.mem === 'SENTINEL-186', 'flybrain.memory.v1 byte-identical after a save+history cycle (sentinel)', ki);
  ok(ki.histKey && ki.histN >= 1, 'flybrain.maphistory.v1 exists and holds the saved versions', ki);

  console.log(`\ncheck-186-maps: ${pass} pass, ${fail} fail, ${pend} pending`);
  process.exit(fail ? 1 : 0);
})();
