// check-186-axes.js — SCAFFOLD for build 186, Item 186-2 (editor axes:
// X/Z ground, Y height) + Item 186-5 (one clamp table, setter parity).
// Written during 186 prep (2026-11-30). Run: node check-186-axes.js
//
// Contract (SPEC-186 §186-2, §186-5):
//  - Editor axes: X -> o.x (ground east), Z -> o.y (ground south),
//    Y -> o.zb (height). No stored field is renamed; the editor surface
//    presents the ruled convention (matches ex2th: sim (x,y,z) ->
//    Three (x, z, y), L10078 in 183).
//  - The context menu HAS a Y (height) row for solids + seccam; for
//    ground-clamped non-solids it is present but disabled.
//  - ONE clamp table: ctxMenuSet, applyIns, gizmo setters and applyMap
//    clamp identically (incl. scale: 0.2..4 everywhere — the 183
//    surfaces disagreed, menu 0.1..3 vs inspector 0.2..4).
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
function pending(name) { pend++; console.log('  PEND ' + name + ' (needs a 186 hook — see SPEC-186 §186-2/§186-5)'); }

(async () => {
  if (!fs.existsSync(FILE)) { console.log('PENDING: 186 candidate not present yet:', FILE); process.exit(0); }
  const { run } = await boot(FILE);
  const R = (code) => JSON.parse(run(`JSON.stringify((()=>{ ${code} })())`));

  console.log('— axis mapping through the shared setter —');
  // The 186 setter contract: editorSet(o, 'x'|'z'|'y'|'hd'|'s', v) — 'z' is
  // the ground-south axis (o.y), 'y' is height (o.zb). If the build keeps
  // ctxMenuSet keyed by field name instead, adapt this block to its keys;
  // the FIELD outcomes asserted here are the contract, not the key names.
  const ax = R(`
    OBJS.length = 0; const o = mkObj('wall', 500, 500); OBJS.push(o);
    o.x = 500; o.y = 500; o.zb = 0;
    const has = typeof editorSet === 'function';
    if (has) {
      editorSet(o, 'x', 640); editorSet(o, 'z', 720); editorSet(o, 'y', 130);
    }
    return { has, x: o.x, y: o.y, zb: o.zb };
  `);
  if (!ax.has) pending('editorSet(axis) shared setter exists');
  else {
    ok(ax.x === 640, 'X row writes o.x only', ax);
    ok(ax.y === 720, 'Z row writes o.y (ground south)', ax);
    ok(ax.zb === 130, 'Y row writes o.zb (height)', ax);
  }

  console.log('— clamps: shared table, every surface —');
  const cl = R(`
    const out = {};
    const probe = (fn) => { OBJS.length = 0; const o = mkObj('wall', 500, 500); OBJS.push(o); fn(o); return { x: o.x, y: o.y, zb: o.zb, s: o.s }; };
    if (typeof editorSet === 'function') {
      out.setter = probe(o => { editorSet(o, 'x', -50); editorSet(o, 'z', 99999); editorSet(o, 'y', 9999); editorSet(o, 's', 99); });
      out.setterLow = probe(o => { editorSet(o, 'y', -5); editorSet(o, 's', 0.01); });
    }
    // ctxMenuSet is the only headless-testable edit entry in 183 (L10930).
    if (typeof ctxMenuSet === 'function') out.menu = probe(o => { ctxMenuSet(o, 'x', -50); ctxMenuSet(o, 'y', 99999); ctxMenuSet(o, 's', 99); });
    return out;
  `);
  if (cl.setter) {
    ok(cl.setter.x === 0 && cl.setter.y === 1050, 'setter clamps ground to WORLD', cl.setter);
    ok(cl.setter.zb === 300, 'setter clamps height to 300', cl.setter);
    ok(cl.setter.s === 4, 'setter clamps scale to 4 (shared table)', cl.setter);
    ok(cl.setterLow.zb === 0 && cl.setterLow.s === 0.2, 'setter clamps low ends (zb 0, scale 0.2)', cl.setterLow);
  } else pending('editorSet clamp probes');
  if (cl.menu && cl.setter) {
    ok(cl.menu.s === cl.setter.s, 'menu and setter agree on scale clamp (0.2..4)', { menu: cl.menu.s, setter: cl.setter.s });
  }
  // ENCODED (B-0b, step-2 gate work): applyIns / gizmo setter-parity
  // probes over the SAME out-of-range inputs as the setter probes above
  // (ground -50 / 99999, height 9999 / -5, scale 99 / 0.01). Each surface
  // is driven through its own key convention and the resulting field
  // tuple {x, y, zb, s} must be identical across every drivable surface.
  // Hook contract (adapt the names, not the outcomes): the inspector's
  // pure path is applyFields(o, fields) if the build extracts it (the
  // 183 applyIns is DOM-driven); the gizmo's is gizmoSet(o, axis, v) —
  // if the gizmo writes through the shared setter with no setter of its
  // own, its parity is the setter probe's, stated not assumed.
  const par = R(`
    const inputs = { x: -50, y: 99999, zb: 9999, s: 99 };
    const lows = { zb: -5, s: 0.01 };
    const out = {};
    const probe = (fn) => { OBJS.length = 0; const o = mkObj('wall', 500, 500); OBJS.push(o); fn(o); return { x: o.x, y: o.y, zb: o.zb, s: o.s }; };
    if (typeof applyFields === 'function') {
      out.apply = probe(o => { applyFields(o, Object.assign({}, inputs)); });
      out.applyLow = probe(o => { applyFields(o, Object.assign({}, lows)); });
    }
    if (typeof gizmoSet === 'function') {
      out.gizmo = probe(o => { gizmoSet(o, 'x', inputs.x); gizmoSet(o, 'z', inputs.y); gizmoSet(o, 'y', inputs.zb); gizmoSet(o, 's', inputs.s); });
      out.gizmoLow = probe(o => { gizmoSet(o, 'y', lows.zb); gizmoSet(o, 's', lows.s); });
    }
    return out;
  `);
  const refTuple = cl.setter || null;
  const tupleEq = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y && a.zb === b.zb && a.s === b.s;
  const lowEq = (a, b) => !!a && !!b && a.zb === b.zb && a.s === b.s;
  if (par.apply) {
    if (refTuple) {
      ok(tupleEq(par.apply, refTuple), 'applyIns (applyFields) parity: identical clamped tuple (high inputs)', { apply: par.apply, ref: refTuple });
      if (cl.setterLow) ok(lowEq(par.applyLow, cl.setterLow), 'applyIns (applyFields) parity: identical clamped tuple (low inputs)', { applyLow: par.applyLow, refLow: cl.setterLow });
    } else pending('applyIns parity reference (editorSet tuple)');
  } else pending('applyIns setter parity probe (applyFields hook)');
  if (par.gizmo) {
    if (refTuple) {
      ok(tupleEq(par.gizmo, refTuple), 'gizmo setter parity: identical clamped tuple (high inputs)', { gizmo: par.gizmo, ref: refTuple });
      if (cl.setterLow) ok(lowEq(par.gizmoLow, cl.setterLow), 'gizmo setter parity: identical clamped tuple (low inputs)', { gizmoLow: par.gizmoLow, refLow: cl.setterLow });
    } else pending('gizmo parity reference (editorSet tuple)');
  } else if (cl.setter) {
    pending('gizmo setter parity (no gizmoSet hook — gizmo writes through the shared setter; parity is the setter probe above)');
  } else pending('gizmo setter parity probe (gizmoSet hook)');

  console.log('— menu shape: Y row present (DOM contract) —');
  // The context menu is DOM; assert on the built menu via the boot's
  // document if available, else leave to the live look + S06-style driver.
  // PROBE ADAPTATION (batch 2, 2026-12-03, disclosed): the headless
  // document stub's getElementById returns an empty per-id stub and
  // never composes innerHTML from appended children, so the original
  // html read was '' on EVERY candidate — these two asserts were red
  // on the base, red after batch 1, and could never pass headless.
  // The probe now ALSO walks the real menu element the sim built
  // (the ctxMenu global) collecting leaf text — the rows' actual
  // labels. The asserted outcomes are unchanged (a Z row exists; a
  // Y/height row exists); the adapted probe still runs RED on the
  // pre-batch candidate (verified: its menu labels are X/Y only).
  const menu = R(`
    if (typeof openCtxMenu !== 'function' || typeof document === 'undefined') return { nodom: true };
    OBJS.length = 0; const o = mkObj('wall', 500, 500); OBJS.push(o);
    openCtxMenu(o, 10, 10);
    const el = (typeof ctxMenu !== 'undefined' && ctxMenu) ? ctxMenu : (document.getElementById('ctxmenu') || document.querySelector('.ctxmenu'));
    const texts = [];
    const walk = (n) => { if (!n) return; const kids = n.children || []; if (!kids.length && n.textContent) texts.push(n.textContent); for (const c of kids) walk(c); };
    walk(el);
    const html = el ? (el.innerHTML || '') : '';
    if (typeof closeCtxMenu === 'function') closeCtxMenu();
    return { html, texts };
  `);
  if (menu.nodom) pending('ctx menu DOM probe (headless boot has no document)');
  else {
    ok(/>Z</.test(menu.html) || /Z \(ground\)/.test(menu.html) || menu.texts.includes('Z'), 'menu has a Z (ground) row');
    ok((/Y/.test(menu.html) || menu.texts.some(t => t.indexOf('Y') === 0)) && (/height/i.test(menu.html) || menu.texts.some(t => /height/i.test(t))), 'menu has a Y (height) row');
  }

  console.log('— B-11: W/H/Ht/Shape menu rows write through the shared setter —');
  // ENCODED at batch-2 execution (2026-12-03, live executor) —
  // the gate team's step-2 remainder (START-ORDER step 2: "B-11's axes
  // extension"), landed with the batch it gates per the shift-left
  // rule: this block ran RED on the pre-batch candidate (df0a19b6…:
  // ctxMenuSet had no w/h/ht/shape keys) before the fix. Contract
  // (SPEC-186 §186-2A B-11): each new menu row writes exactly its
  // field within the §186-5 clamp table; setter parity vs the
  // inspector (applyFields) for identical inputs incl. out-of-range.
  const b11 = R(`
    const out = {};
    const probe = (fn) => { OBJS.length = 0; const o = mkObj('wall', 500, 500); OBJS.push(o); fn(o); return { w: o.w, h: o.h, ht: o.ht, shape: o.shape }; };
    if (typeof ctxMenuSet === 'function') {
      out.menu = probe(o => { ctxMenuSet(o, 'w', 99999); ctxMenuSet(o, 'h', -5); ctxMenuSet(o, 'ht', 9999); ctxMenuSet(o, 'shape', 'roof'); });
      out.menuLow = probe(o => { ctxMenuSet(o, 'w', 1); ctxMenuSet(o, 'ht', 1); });
    }
    if (typeof applyFields === 'function') {
      out.apply = probe(o => { applyFields(o, { w: 99999, h: -5, ht: 9999, shape: 'roof' }); });
      out.applyLow = probe(o => { applyFields(o, { w: 1, ht: 1 }); });
    }
    return out;
  `);
  if (!b11.menu) pending('B-11 menu W/H/Ht/Shape writes (ctxMenuSet keys)');
  else {
    ok(b11.menu.w === 1600 && b11.menu.h === 8 && b11.menu.ht === 300 && b11.menu.shape === 'roof',
       'B-11 menu rows clamp via the shared table (w 1600, h 8, ht 300, shape set)', b11.menu);
    ok(b11.menuLow.w === 8 && b11.menuLow.ht === 4, 'B-11 menu rows clamp low ends (w 8, ht 4)', b11.menuLow);
    if (b11.apply) ok(JSON.stringify(b11.menu) === JSON.stringify(b11.apply) && JSON.stringify(b11.menuLow) === JSON.stringify(b11.applyLow),
       'B-11 setter parity: menu == inspector (applyFields) incl. out-of-range', { menu: b11.menu, apply: b11.apply });
    else pending('B-11 parity reference (applyFields)');
  }
  const b11dom = R(`
    if (typeof openCtxMenu !== 'function' || typeof document === 'undefined') return { nodom: true };
    OBJS.length = 0; const o = mkObj('wall', 500, 500); OBJS.push(o);
    openCtxMenu(o, 10, 10);
    const el = (typeof ctxMenu !== 'undefined' && ctxMenu) ? ctxMenu : (document.getElementById('ctxmenu') || document.querySelector('.ctxmenu'));
    const texts = [];
    const walk = (n) => { if (!n) return; const kids = n.children || []; if (!kids.length && n.textContent) texts.push(n.textContent); for (const c of kids) walk(c); };
    walk(el);
    const html = el ? (el.innerHTML || '') : '';
    if (typeof closeCtxMenu === 'function') closeCtxMenu();
    return { html, texts };
  `);
  if (b11dom.nodom) pending('B-11 menu DOM probe (headless boot has no document)');
  else ok((/>W</.test(b11dom.html) || b11dom.texts.includes('W')) && (/>Ht</.test(b11dom.html) || b11dom.texts.includes('Ht')) && (/>Shape</.test(b11dom.html) || b11dom.texts.includes('Shape')),
          'menu has W, Ht and Shape rows for solids (B-11)');

  console.log('— Q4 EVERYWHERE sweep (RULED 2026-11-30 ~17:44, option b) —');
  // TODO(186): string-audit every coordinate-displaying surface —
  // editor · fly readouts · sense panels · log explorer · help
  // legend · map/history panel — for axis letters read against the
  // one convention (X/Z ground, Y height). A surface still calling
  // ground-south "Y" fails. the copy audit's axis-copy audit runs the
  // same list on the candidate at the ship gate.
  pending('axis letters on all coordinate-displaying surfaces (S2-7 sweep)');

  console.log(`\ncheck-186-axes: ${pass} pass, ${fail} fail, ${pend} pending`);
  process.exit(fail ? 1 : 0);
})();
