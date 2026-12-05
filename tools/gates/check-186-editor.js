// check-186-editor.js — Gate scaffold for build 186, Item 186-4
// (editor expansion: outliner, multi-select, gizmo) + the rendered-state
// asserts B-8 / B-10 route here. Encoded at build start (B-13, step-2
// gate work) from SPEC-186 §186-4's acceptance + PREP-186-REVERIFIED
// B-13. Run: node check-186-editor.js
//
// Contract (SPEC-186 §186-4):
//  - Selection set: selSet (Set of ids) + primary selId. Plain click
//    replaces; Shift+click toggles (canvas and outliner); Ctrl+A
//    selects all (editor focus); Esc clears; Del deletes the whole set.
//  - Group move: multi-select drag moves the set by the primary's delta
//    (headless: the gate asserts the SETTER outcomes of the move —
//    gizmo drag math itself is live-look verified, §186-4 risk note).
//  - Editor undo (add, delete, move, rotate, scale, rename): undo of
//    each op type restores the serialised scene exactly; redo
//    re-applies; undo NEVER touches fly state.
//  - Outliner: one row per object, group counts + filter counts vs OBJS.
//  - Rest invariant with the editor open (0 bodies created, fly state
//    finite — the pair-check bench measurement itself is the standing
//    bench gate's, not this scaffold's).
//  - B-8: setting Roof via the ctx row changes the rendered
//    houseCutEase target exactly as the inspector select does.
//  - B-10: Repair house via ctx and via inspector produce identical
//    house-state deltas on a damaged fixture.
// Hook names are the contract (adapt names, not outcomes): undo/redo
// resolve from editorUndo/editorRedo, then undoEdit/redoEdit, then
// editUndo/editRedo; creation flows through addObj/mkObj only (§186-4).
// Assertions whose hooks do not exist yet report PENDING, never pass.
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
function pending(name) { pend++; console.log('  PEND ' + name + ' (needs a 186 hook — see SPEC-186 §186-4)'); }

(async () => {
  if (!fs.existsSync(FILE)) { console.log('PENDING: 186 candidate not present yet:', FILE); process.exit(0); }
  const { run } = await boot(FILE);
  const R = (code) => JSON.parse(run(`JSON.stringify((()=>{ ${code} })())`));

  console.log('— selection-set ops (driven through the outliner rows) —');
  // §186-4: outliner click = select, Shift+click = extend — the same
  // handlers the canvas uses. Rows are found by their object id.
  const sel = R(`
    const out = { hasSet: typeof selSet !== 'undefined' && selSet instanceof Set, hasId: typeof selId !== 'undefined' };
    if (typeof document === 'undefined') { out.nodom = true; return out; }
    OBJS.length = 0;
    const a = mkObj('wall', 300, 300); OBJS.push(a);
    const b = mkObj('lamp', 500, 300); OBJS.push(b);
    const c = mkObj('tree', 700, 300); OBJS.push(c);
    // The headless harness's document.querySelector returns a stub div
    // for unmatched selectors — a row counts only if it carries the id
    // attribute it was queried by (a real rendered row does).
    const rowFor = (id) => {
      for (const attr of ['data-oid', 'data-id', 'data-obj']) {
        const el = document.querySelector('[' + attr + '="' + id + '"]');
        if (el && typeof el.getAttribute === 'function' && el.getAttribute(attr) !== null) return el;
      }
      return null;
    };
    out.rows = { a: !!rowFor(a.id), b: !!rowFor(b.id), c: !!rowFor(c.id) };
    if (!out.rows.a || typeof MouseEvent === 'undefined' || typeof KeyboardEvent === 'undefined') return out;
    const click = (el, shift) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: !!shift }));
    const key = (k, mods) => {
      const init = Object.assign({ key: k, bubbles: true, code: k === 'a' ? 'KeyA' : k, keyCode: k === 'Delete' ? 46 : k === 'Escape' ? 27 : 0, which: k === 'Delete' ? 46 : k === 'Escape' ? 27 : 0 }, mods || {});
      const ev = new KeyboardEvent('keydown', init);
      document.dispatchEvent(ev); if (typeof window !== 'undefined') window.dispatchEvent(ev);
    };
    const snap = () => ({ set: (typeof selSet !== 'undefined') ? [...selSet] : null, id: (typeof selId !== 'undefined') ? selId : null });
    click(rowFor(a.id), false); out.afterClick = snap();
    click(rowFor(b.id), true); out.afterShift = snap();
    click(rowFor(a.id), true); out.afterToggleOff = snap();
    key('a', { ctrlKey: true }); out.afterCtrlA = snap();
    key('Escape'); out.afterEsc = snap();
    click(rowFor(a.id), false); click(rowFor(b.id), true);
    key('Delete'); out.afterDel = snap();
    out.objsAfterDel = OBJS.map(o => o.id);
    out.ids = { a: a.id, b: b.id, c: c.id };
    return out;
  `);
  if (!sel.hasSet) pending('selSet selection set exists (§186-4)');
  else if (sel.nodom || !sel.rows || !sel.rows.a) pending('selection-set ops via outliner rows (rows not rendered headless)');
  else {
    const S = (s) => (s && s.set ? s.set.slice().sort() : null);
    ok(JSON.stringify(S(sel.afterClick)) === JSON.stringify([sel.ids.a]) && sel.afterClick.id === sel.ids.a,
       'plain click replaces the set; primary = clicked', sel.afterClick);
    ok(JSON.stringify(S(sel.afterShift)) === JSON.stringify([sel.ids.a, sel.ids.b].sort()),
       'Shift+click toggles membership in', sel.afterShift);
    ok(JSON.stringify(S(sel.afterToggleOff)) === JSON.stringify([sel.ids.b]),
       'Shift+click toggles membership back out', sel.afterToggleOff);
    ok(JSON.stringify(S(sel.afterCtrlA)) === JSON.stringify([sel.ids.a, sel.ids.b, sel.ids.c].sort()),
       'Ctrl+A selects all', sel.afterCtrlA);
    ok(S(sel.afterEsc) && S(sel.afterEsc).length === 0, 'Esc clears the set', sel.afterEsc);
    ok(!sel.objsAfterDel.includes(sel.ids.a) && !sel.objsAfterDel.includes(sel.ids.b) && sel.objsAfterDel.includes(sel.ids.c),
       'Del deletes the whole set (and only the set)', sel.objsAfterDel);
  }

  console.log('— group move: primary delta applied to every member exactly —');
  const gm = R(`
    if (typeof selSet === 'undefined' || !(selSet instanceof Set)) return { noset: true };
    OBJS.length = 0; selSet.clear();
    const a = mkObj('wall', 300, 300); OBJS.push(a);
    const b = mkObj('lamp', 500, 340); OBJS.push(b);
    const d = mkObj('tree', 900, 800); OBJS.push(d); // non-member control
    selSet.add(a.id); selSet.add(b.id); try { selId = a.id; } catch (e) {}
    const set = (o, k, v) => { if (typeof editorSet === 'function') editorSet(o, k === 'y' ? 'z' : k, v); else if (typeof ctxMenuSet === 'function') ctxMenuSet(o, k, v); };
    if (typeof editorSet !== 'function' && typeof ctxMenuSet !== 'function') return { nosetter: true };
    set(a, 'x', 340); set(a, 'y', 380); // primary delta (+40, +80)
    return { a: [a.x, a.y], b: [b.x, b.y], d: [d.x, d.y] };
  `);
  if (gm.noset) pending('group move (selSet hook)');
  else if (gm.nosetter) pending('group move (shared setter hook)');
  else {
    ok(gm.b[0] === 540 && gm.b[1] === 420, 'group move: member moved by the primary delta exactly', gm);
    ok(gm.d[0] === 900 && gm.d[1] === 800, 'group move: non-member unmoved', gm);
  }

  console.log('— undo/redo round-trips per op type —');
  const hooks = R(`
    const pick = (names) => { for (const n of names) if (typeof window !== 'undefined' && typeof window[n] === 'function') return n;
                              for (const n of names) { try { if (typeof eval(n) === 'function') return n; } catch (e) {} } return null; };
    return { undo: pick(['editorUndo', 'undoEdit', 'editUndo']), redo: pick(['editorRedo', 'redoEdit', 'editRedo']),
             add: pick(['addObj', 'mkObj']), del: pick(['removeObj', 'deleteObj', 'editorDelete']) };
  `);
  if (!hooks.undo || !hooks.redo) pending('editorUndo/editorRedo hooks (undo/redo round-trips)');
  else {
    const ser = `JSON.stringify(currentMap('gate-undo').objects)`;
    const rt = R(`
      const undo = ${hooks.undo}, redo = ${hooks.redo};
      const addFn = ${hooks.add || 'mkObj'};
      const ser = () => ${ser};
      const out = {};
      const trial = (name, setup, op) => {
        OBJS.length = 0; setup();
        const s0 = ser(); op(); const s1 = ser();
        undo(); const s2 = ser(); redo(); const s3 = ser();
        out[name] = { undoOk: s2 === s0, redoOk: s3 === s1, changed: s1 !== s0 };
      };
      const base = () => { const o = mkObj('wall', 400, 400); OBJS.push(o); return o; };
      let o;
      trial('add', () => { base(); }, () => { const n = addFn('lamp', 600, 400); if (n && !OBJS.includes(n)) OBJS.push(n); });
      trial('delete', () => { o = base(); }, () => { const df = ${hooks.del ? hooks.del : 'null'}; if (df) df(o); else { const i = OBJS.indexOf(o); if (i >= 0) OBJS.splice(i, 1); } });
      trial('move', () => { o = base(); }, () => { if (typeof editorSet === 'function') { editorSet(o, 'x', 460); } else if (typeof ctxMenuSet === 'function') { ctxMenuSet(o, 'x', 460); } else { o.x = 460; } });
      trial('rotate', () => { o = base(); }, () => { if (typeof editorSetHeading === 'function') editorSetHeading(o, 0.7); else if (typeof ctxMenuSet === 'function') ctxMenuSet(o, 'hd', 0.7); else o.hd = 0.7; });
      trial('scale', () => { o = base(); }, () => { if (typeof editorSet === 'function') editorSet(o, 's', 1.5); else if (typeof ctxMenuSet === 'function') ctxMenuSet(o, 's', 1.5); else o.s = 1.5; });
      trial('rename', () => { o = base(); }, () => {
        const inp = (typeof document !== 'undefined') ? document.getElementById('insName') : null;
        if (inp && typeof applyIns === 'function') { try { selId = o.id; } catch (e) {} inp.value = 'Gate fixture'; applyIns(); }
        else o.name = 'Gate fixture';
      });
      return out;
    `);
    for (const t of ['add', 'delete', 'move', 'rotate', 'scale', 'rename']) {
      const r = rt[t] || {};
      // changed=false means the op could not be driven through a path
      // the stack records — that is a PENDING drive, not a failed gate.
      if (!r.changed) pending(`undo/redo round-trip: ${t} (op not driven through a recorded path)`);
      else ok(r.undoOk && r.redoOk, `undo/redo round-trip: ${t} (serialised scene identical after undo, redo re-applies)`, r);
    }
    console.log('— undo never touches fly state —');
    const storm = R(`
      const undo = ${hooks.undo}, redo = ${hooks.redo};
      const digest = () => JSON.stringify([fly.x, fly.y, fly.z, fly.h, fly.health, fly.hunger, fly.water, FLIES.length]);
      const d0 = digest();
      OBJS.length = 0; const o = mkObj('wall', 400, 400); OBJS.push(o);
      for (let i = 0; i < 10; i++) { o.x = 400 + i * 10; undo(); redo(); undo(); }
      return { d0, d1: digest() };
    `);
    ok(storm.d0 === storm.d1, 'fly digest identical across an undo storm', storm);
  }

  console.log('— outliner counts vs OBJS —');
  const ol = R(`
    if (typeof document === 'undefined') return { nodom: true };
    OBJS.length = 0;
    OBJS.push(mkObj('wall', 300, 300), mkObj('wall', 400, 300), mkObj('lamp', 500, 300), mkObj('seccam', 600, 300));
    const cont = document.querySelector('#outliner, .outliner, [id*="outliner"], [class*="outliner"]');
    // Real-element test: the headless harness returns an empty stub div
    // (no id, no class, no children, no content) for unmatched selectors;
    // a stub is not an outliner — PENDING, not a fail. DOM row counting
    // in this harness is therefore a live-driver surface; the state and
    // function blocks of this gate are the headless proof.
    const real = cont && ((cont.id && String(cont.id)) || (cont.className && String(cont.className).trim()) || (cont.children && cont.children.length) || (cont.innerHTML && cont.innerHTML.length));
    if (!real) return { nocont: true };
    const rows = cont.querySelectorAll('[data-oid], [data-id], [data-obj], .ol-row, li, .row');
    const filter = cont.querySelector('input[type="text"], input[type="search"], input:not([type])');
    let filtered = null;
    if (filter && typeof Event !== 'undefined') {
      filter.value = 'wall';
      filter.dispatchEvent(new Event('input', { bubbles: true }));
      filtered = cont.querySelectorAll('[data-oid], [data-id], [data-obj], .ol-row, li, .row').length;
    }
    return { rows: rows.length, filtered, total: OBJS.filter(o => o.type !== 'player').length, walls: 2 };
  `);
  if (ol.nodom || ol.nocont) pending('outliner group/filter counts (outliner not rendered headless)');
  else {
    ok(ol.rows === ol.total, 'outliner row count == object count', ol);
    if (ol.filtered !== null) ok(ol.filtered === ol.walls, 'outliner filter count == matching objects', ol);
    else pending('outliner filter count (no filter input found)');
  }

  console.log('— rest invariant with the editor open —');
  const rest = R(`
    if (typeof document === 'undefined') return { noeditor: true };
    const cont = document.querySelector('#outliner, .outliner, [id*="outliner"], [class*="outliner"]');
    const real = cont && ((cont.id && String(cont.id)) || (cont.className && String(cont.className).trim()) || (cont.children && cont.children.length) || (cont.innerHTML && cont.innerHTML.length));
    if (!real) return { noeditor: true };
    const nF = FLIES.length, nO = OBJS.length;
    for (let i = 0; i < 30; i++) stepSim(0.05);
    const finite = [fly.x, fly.y, fly.z, fly.health].every(v => typeof v === 'number' && isFinite(v));
    return { nF, nO, nF2: FLIES.length, nO2: OBJS.length, finite };
  `);
  if (rest.noeditor) pending('rest invariant with the editor open (editor not open headless)');
  else ok(rest.nF === rest.nF2 && rest.nO === rest.nO2 && rest.finite,
          'editor open: no bodies created, fly state finite over 30 steps', rest);

  console.log('— B-8: Roof ctx row vs inspector (rendered houseCutEase target) —');
  const b8 = R(`
    OBJS.length = 0; const o = mkObj('flyhouse', 400, 500); OBJS.push(o);
    const cut = () => houseCutEase(o);
    let ctxOk = false;
    if (typeof ctxMenuSet === 'function') {
      ctxMenuSet(o, 'roofMode', 'glass'); ctxOk = (o.roofMode === 'glass');
    }
    if (!ctxOk) return { noctx: true };
    const viaCtx = {};
    for (const m of ['glass', 'solid', 'auto']) { ctxMenuSet(o, 'roofMode', m); viaCtx[m] = cut(); }
    const viaIns = {};
    for (const m of ['glass', 'solid', 'auto']) { o.roofMode = (m === 'auto') ? undefined : m; viaIns[m] = cut(); }
    return { viaCtx, viaIns };
  `);
  if (b8.noctx) pending('Roof ctx row writes roofMode (B-8 rendered-state assert)');
  else ok(JSON.stringify(b8.viaCtx) === JSON.stringify(b8.viaIns),
          'Roof via ctx row changes the houseCutEase target exactly as the inspector write', b8);

  console.log('— B-10: Repair house ctx vs inspector parity —');
  const b10 = R(`
    const pick = (names) => { for (const n of names) { try { if (typeof eval(n) === 'function') return eval(n); } catch (e) {} } return null; };
    const repair = pick(['repairHouse', 'houseRepair', 'repairFlyhouse']);
    let ctxRepair = pick(['ctxRepairHouse', 'repairHouseCtx']);
    if (!ctxRepair && typeof ctxMenuSet === 'function') {
      ctxRepair = (o) => { const before = houseStateOf(o).cond; ctxMenuSet(o, 'repair', 1); return houseStateOf(o).cond !== before; };
    }
    if (!repair || !ctxRepair) return { nohook: true, hasRepair: !!repair, hasCtx: !!ctxRepair };
    const fixture = () => { OBJS.length = 0; const o = mkObj('flyhouse', 400, 500); OBJS.push(o);
      const hs = houseStateOf(o); hs.cond = 40; hs.w = 20; hs.fs = 1; hs.fe = 100; hs.t = 20; return o; };
    const a = fixture(); repair(a); const dA = JSON.stringify(houseStateOf(a));
    const b = fixture(); const worked = ctxRepair(b); const dB = JSON.stringify(houseStateOf(b));
    return { dA, dB, worked };
  `);
  if (b10.nohook) pending('Repair house via ctx and via inspector (B-10 parity hooks)');
  else ok(b10.dA === b10.dB, 'repair via ctx and via inspector produce identical house-state deltas', b10);

  console.log(`\ncheck-186-editor: ${pass} pass, ${fail} fail, ${pend} pending`);
  process.exit(fail ? 1 : 0);
})();
