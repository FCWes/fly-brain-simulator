#!/usr/bin/env python3
# 186 batch 5 patcher — SPEC-186 §186-4 editor expansion.
# Anchor-checked: every edit must match EXACTLY once or the patch aborts unwritten.
# Usage: patch-batch5.py <target.html>
import sys
path = sys.argv[1]
src = open(path, encoding='utf-8').read()
edits = []
def E(name, old, new): edits.append((name, old, new))

# ---------- E1: outliner markup (after placedinfo, before the Inspector) ----------
E('E1-outliner-markup',
"""        <div id="placedinfo" class="hint"></div>""",
"""        <div id="placedinfo" class="hint"></div>
        <div id="outliner" class="outliner">
          <div class="sec" id="olHead" style="margin-top:14px;cursor:pointer" title="Show or hide the object list">Outliner <span id="olCount" class="hint"></span></div>
          <div class="gsearch"><input type="search" id="olFilter" placeholder="Filter objects…" aria-label="Filter objects"></div>
          <div id="olRows" style="max-height:300px;overflow-y:auto"></div>
        </div>
        <style>.olrow{display:flex;justify-content:space-between;gap:8px;padding:3px 6px;cursor:pointer;border-radius:3px}.olrow:hover{background:rgba(127,140,160,.15)}.olrow.sel{background:rgba(36,86,214,.25)}.olrow.prim{outline:1px solid #2456d6}.olgh{font-weight:600;margin:7px 0 2px;font-size:12px;opacity:.75}.olxy{opacity:.6;font-size:11px;white-space:nowrap}</style>""")

# ---------- E2: core block — selSet, selection helpers, editor undo, outliner, editor keys ----------
CORE = r"""let selId=0;
/* ---------- §186-4 (186 batch 5): multi-selection + editor undo ----------
   selId stays the PRIMARY selection — every existing single-object surface
   (inspector, ctx menu, Delete) reads it unchanged. selSet carries the full
   selection. Invariants: a non-player primary is always a member of selSet;
   the player is never a set member (prep R10 — group move, undo and the
   outliner all exclude it). Editor undo is an editor-only op stack (cap
   100): an op is two id->snapshot maps (before/after) over exactly the
   fields currentMap() serialises, so undo restores the serialised world
   byte-for-byte. It never touches fly state, memory or senses. */
let selSet=new Set();
const EDIT_SNAP_KEYS=['s','w','h','ht','shape','name','hd','palmV','zb','hs','roofMode','pitch','camFov','camRange'];
function editSnap(o){ const m={type:o.type,x:Math.round(o.x),y:Math.round(o.y)}; m._idx=OBJS.indexOf(o); /* internal: undo resurrects at the original OBJS slot, so the serialised order round-trips too */
  if(o.s&&o.s!==1)m.s=o.s; if(o.w)m.w=Math.round(o.w); if(o.h)m.h=Math.round(o.h); if(o.ht)m.ht=Math.round(o.ht);
  if(o.shape)m.shape=o.shape; if(o.name)m.name=o.name; if(o.hd!=null)m.hd=o.hd; if(o.palmV)m.palmV=o.palmV;
  if(o.zb)m.zb=Math.round(o.zb); if(o.hs)m.hs=JSON.parse(JSON.stringify(o.hs)); if(o.roofMode)m.roofMode=o.roofMode;
  if(o.pitch!=null)m.pitch=+o.pitch.toFixed(4); if(o.camFov!=null)m.camFov=Math.round(o.camFov); if(o.camRange!=null)m.camRange=Math.round(o.camRange);
  return m; }
function editApplySnap(o,m){ o.x=m.x; o.y=m.y;
  for(const k of EDIT_SNAP_KEYS){ if(k in m){ o[k]=(k==='hs')?JSON.parse(JSON.stringify(m.hs)):m[k]; } else if(k==='s'){ o.s=1; } else { delete o[k]; } } }
let editUndoStack=[], editRedoStack=[], editDepth=0, editPending=null, editMute=0;
function editPush(before,after){ let same=before.size===after.size;
  if(same){ for(const [id,b] of before){ if(JSON.stringify(b)!==JSON.stringify(after.get(id))){ same=false; break; } } }
  if(same) return; editUndoStack.push({before,after}); if(editUndoStack.length>100) editUndoStack.shift(); editRedoStack.length=0; }
function editEnter(objs){ if(editMute) return;
  if(editDepth===0){ editPending=new Map(); for(const o of (objs||[])){ if(o&&!editPending.has(o.id)) editPending.set(o.id, editSnap(o)); } }
  editDepth++; }
function editLeave(){ if(editMute) return; if(editDepth>0) editDepth--;
  if(editDepth===0&&editPending){ const before=editPending; editPending=null; const after=new Map();
    for(const id of before.keys()){ const o=objById(id); after.set(id, o?editSnap(o):null); }
    editPush(before,after); } }
/* the objects an edit through the shared setter touches: ground/height moves
   of the PRIMARY in a multi-selection propagate to the whole set (the delta
   itself is applied inside editorSet); everything else is primary-only */
function editAffected(o,axis){ if(o&&selSet.size>1&&selId===o.id&&(axis==='x'||axis==='z'||axis==='y')){
    const list=[o]; for(const id of selSet){ const q=objById(id); if(q&&q!==o&&q.type!=='player') list.push(q); } return list; }
  return o?[o]:[]; }
function editRecordAdd(o){ if(!o||editMute) return; editPush(new Map([[o.id,null]]), new Map([[o.id,editSnap(o)]])); }
function editApplyState(state){ const resurrect=[];
  for(const [id,m] of state){
    if(m===null){ if(objById(id)) OBJS=OBJS.filter(q=>q.id!==id); selSet.delete(id); if(selId===id) selId=0; }
    else { const o=objById(id); if(o){ editApplySnap(o,m); } else resurrect.push([id,m]); } }
  resurrect.sort((p,q)=>(p[1]._idx||0)-(q[1]._idx||0));
  for(const [id,m] of resurrect){ const n=mkObj(m.type,m.x,m.y,{}); editApplySnap(n,m); n.id=id; if(id>oidSeq) oidSeq=id;
    const at=(m._idx!=null&&m._idx>=0)?Math.min(m._idx,OBJS.length):OBJS.length; OBJS.splice(at,0,n); }
  for(const id of [...selSet]){ if(!objById(id)) selSet.delete(id); }
  if(selId&&!objById(selId)){ const rest=[...selSet]; selId=rest.length?rest[rest.length-1]:0; } }
function editorUndo(){ const op=editUndoStack.pop(); if(!op) return false; editMute++; editApplyState(op.before); editMute--; editRedoStack.push(op); refreshSelUI(); return true; }
function editorRedo(){ const op=editRedoStack.pop(); if(!op) return false; editMute++; editApplyState(op.after); editMute--; editUndoStack.push(op); refreshSelUI(); return true; }
function selectOnly(o){ if(!o) return; selSet.clear(); if(o.type!=='player') selSet.add(o.id); selId=o.id; refreshSelUI(); }
function selectClear(){ selSet.clear(); selId=0; refreshSelUI(); }
function selectToggle(o){ if(!o||o.type==='player') return;
  if(selSet.has(o.id)){ selSet.delete(o.id); if(selId===o.id){ const rest=[...selSet]; selId=rest.length?rest[rest.length-1]:0; } }
  else { selSet.add(o.id); selId=o.id; }
  refreshSelUI(); }
function selectAll(){ selSet.clear(); for(const o of OBJS){ if(o.type!=='player') selSet.add(o.id); }
  if(!selSet.has(selId)){ const rest=[...selSet]; selId=rest.length?rest[rest.length-1]:0; } refreshSelUI(); }
function deleteSelection(){ const ids=selSet.size?[...selSet]:(selId?[selId]:[]); const before=new Map();
  for(const id of ids){ const o=objById(id); if(o&&o.type!=='player') before.set(id, editSnap(o)); }
  if(!before.size) return false;
  editMute++; for(const id of before.keys()) removeObj(id); editMute--;
  const after=new Map(); for(const id of before.keys()) after.set(id,null);
  editPush(before,after); selectClear(); return true; }
/* editor keys: Ctrl+Z / Ctrl+Shift+Z (editor ops — in Select mode the editor
   owns them; a terrain tool keeps its own stroke undo), Ctrl+A select-all
   (editor focus = sim mode + Select tool + not typing), Esc clears the
   selection (the ctx menu's own Esc handler still closes an open menu
   first — this one steps aside while a menu is open). */
document.addEventListener('keydown',e=>{
  if(typingNow()) return;
  const mod=(e.ctrlKey||e.metaKey)&&!e.altKey, k=e.key.toLowerCase();
  if(mod&&k==='z'&&!e.shiftKey){ if(simMode&&terrTool==='select'&&editorUndo()){ e.preventDefault(); e.stopImmediatePropagation(); } return; }
  if(mod&&k==='z'&&e.shiftKey){ if(simMode&&terrTool==='select'&&editorRedo()){ e.preventDefault(); e.stopImmediatePropagation(); } return; }
  if(mod&&k==='a'){ if(simMode&&terrTool==='select'){ selectAll(); e.preventDefault(); } return; }
  if(e.key==='Escape'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){ if(simMode&&terrTool==='select'&&!ctxMenu&&selSet.size) selectClear(); }
});
/* ---------- §186-4: the outliner — one row per object, grouped by the
   PROP_TABS groups (single home: a type lives in the first group that
   claims it, except Cameras, which wins its own type back from World) --- */
let olFilterText='', olBound=false;
function olHome(o){ let first=null; for(const t of PROP_TABS){ if(t.id==='all'||!t.types) continue;
    if(t.types.indexOf(o.type)>=0){ if(t.id==='cameras') return t; if(!first) first=t; } } return first; }
function refreshOutliner(){ const rows=document.getElementById('olRows'); if(!rows) return;
  const cnt=document.getElementById('olCount'); const objs=OBJS.filter(o=>o.type!=='player');
  if(cnt) cnt.textContent='\u2014 '+objs.length+' objects \u00b7 '+selSet.size+' selected';
  if(!olBound){ olBound=true;
    const f=document.getElementById('olFilter'); if(f) f.addEventListener('input',()=>{ olFilterText=f.value.toLowerCase(); refreshOutliner(); });
    const rowOf=ev=>{ const el=ev.target&&ev.target.closest?ev.target.closest('[data-oid]'):null; return el?objById(+el.getAttribute('data-oid')):null; };
    rows.addEventListener('click',ev=>{ const o=rowOf(ev); if(!o) return; if(ev.shiftKey) selectToggle(o); else selectOnly(o); });
    rows.addEventListener('dblclick',ev=>{ const o=rowOf(ev); if(!o) return; selectOnly(o); cam.tx=o.x; cam.ty=o.y; });
    const hd=document.getElementById('olHead'); if(hd) hd.addEventListener('click',()=>{ rows.style.display=rows.style.display==='none'?'':'none'; }); }
  const q=olFilterText, groups=new Map();
  for(const o of objs){ const label=(typeOf(o).label+(o.name?' '+o.name:'')).toLowerCase(); if(q&&label.indexOf(q)<0) continue;
    const home=olHome(o), gname=home?home.label:'Other'; if(!groups.has(gname)) groups.set(gname,[]); groups.get(gname).push(o); }
  const order=[]; for(const t of PROP_TABS){ if(t.id!=='all') order.push(t.label); } order.push('Other');
  let html='';
  for(const gname of order){ const list=groups.get(gname); if(!list||!list.length) continue;
    html+='<div class="olgh">'+gname+'</div>';
    for(const o of list){ const sel=selSet.has(o.id), prim=o.id===selId;
      const nm=(o.name||'').replace(/&/g,'&amp;').replace(/</g,'&lt;');
      html+='<div class="olrow'+(sel?' sel':'')+(prim?' prim':'')+'" data-oid="'+o.id+'" role="option" aria-selected="'+(sel?'true':'false')+'"><span>'+typeOf(o).label+(nm?' \u2014 '+nm:'')+'</span><span class="olxy">'+Math.round(o.x)+' \u00b7 '+Math.round(o.y)+'</span></div>'; } }
  rows.innerHTML=html||'<div class="hint">No objects match.</div>'; }
"""
E('E2-core', "let selId=0;\n", CORE)

# ---------- E3: removeObj — object-or-id hardening (H7) + recording + set maintenance ----------
E('E3-removeObj',
"""  const o=objById(id); if(!o)return;
  OBJS=OBJS.filter(q=>q.id!==id); if(selId===id)selId=0; refreshSelUI();""",
"""  if(id&&typeof id==='object') id=id.id; /* §186-4 H7: accept the object itself, not only its id */
  const o=objById(id); if(!o)return;
  const _snap=editMute?null:editSnap(o);
  OBJS=OBJS.filter(q=>q.id!==id); selSet.delete(id);
  if(selId===id){ const rest=[...selSet]; selId=rest.length?rest[rest.length-1]:0; }
  if(_snap) editPush(new Map([[id,_snap]]), new Map([[id,null]]));
  refreshSelUI();""")

# ---------- E4: removeSelected is set-aware ----------
E('E4-removeSelected',
"""function removeSelected(){ if(selId) removeObj(selId); }""",
"""function removeSelected(){ deleteSelection(); } /* §186-4: Remove takes the whole set, as one undo op */""")

# ---------- E5: addObj — both branches select via the helper + record the creation ----------
E('E5a-addObj-perch',
"""const o=mkObj('perch',x,y,{h:PERCH.H}); OBJS.push(o); selId=o.id; refreshSelUI();""",
"""const o=mkObj('perch',x,y,{h:PERCH.H}); OBJS.push(o); selectOnly(o); editRecordAdd(o);""")
E('E5b-addObj-general',
"""const o=mkObj(type,x,y,extra); OBJS.push(o); selId=o.id; refreshSelUI();""",
"""const o=mkObj(type,x,y,extra); OBJS.push(o); selectOnly(o); editRecordAdd(o);""")

# ---------- E6/E7: world resets clear the set + the editor stacks ----------
E('E6-clearWorld',
"""closeCtxMenu(true); OBJS=[]; selId=0; refreshSelUI();""",
"""closeCtxMenu(true); OBJS=[]; selId=0; selSet.clear(); editUndoStack.length=0; editRedoStack.length=0; refreshSelUI();""")
E('E7-resetScene',
"""OBJS=defaultScene(); selId=0; refreshSelUI();""",
"""OBJS=defaultScene(); selId=0; selSet.clear(); editUndoStack.length=0; editRedoStack.length=0; refreshSelUI();""")

# ---------- E8/E9/E18: duplicate + saved-block spawns ----------
E('E8-inspector-dup',
"""OBJS.push(c); selId=c.id; refreshSelUI(); slog('⧉ Duplicated""",
"""OBJS.push(c); selectOnly(c); editRecordAdd(c); slog('⧉ Duplicated""")
E('E9-spawnBlock',
"""OBJS.push(o); selId=o.id; refreshSelUI(); slog('Placed""",
"""OBJS.push(o); selectOnly(o); editRecordAdd(o); slog('Placed""")
E('E18-seccam-dup',
"""OBJS.push(c); selId=c.id; refreshSelUI(); slog('Duplicated the security camera.""",
"""OBJS.push(c); selectOnly(c); editRecordAdd(c); slog('Duplicated the security camera.""")

# ---------- E10/E11/E12: remaining selId writes route through the helpers ----------
E('E10-body-mousedown',
"""  selId=o.id; refreshSelUI();
  openCtxMenu(o, r.left+r.width/2, r.top+r.height/2);""",
"""  selectOnly(o);
  openCtxMenu(o, r.left+r.width/2, r.top+r.height/2);""")
E('E11-player-spawn',
"""  OBJS.push(o); selId=o.id;
""",
"""  OBJS.push(o); selectOnly(o); /* §186-4 R7: the spawn now refreshes the selection UI like every other spawn (the old line skipped it) */
""")
E('E12-leaveBody',
"""if(selId===ex.id)selId=0; }""",
"""if(selId===ex.id)selId=0; selSet.delete(ex.id); }""")

# ---------- wrappers: recording entry points (rename + thin wrapper) ----------
E('W1-editorSetHeading',
"""function editorSetHeading(o,rad){""",
"""function editorSetHeading(o,rad){ editEnter([o]); const r=editorSetHeadingRaw(o,rad); editLeave(); return r; }
function editorSetHeadingRaw(o,rad){""")
E('W2-editorSet',
"""function editorSet(o,axis,value){
  if(!o||!isFinite(+value)) return false;
  const v=+value;""",
"""function editorSet(o,axis,value){ editEnter(editAffected(o,axis)); const r=editorSetRaw(o,axis,value); editLeave(); return r; }
function editorSetRaw(o,axis,value){
  if(!o||!isFinite(+value)) return false;
  const v=+value;
  const _grp=(selSet.size>1&&selId===o.id&&(axis==='x'||axis==='z'||axis==='y'))?editAffected(o,axis).slice(1):null;
  const _gx=o.x, _gy=o.y, _gz0=o.zb||0;""")
E('W2b-editorSet-groupdelta',
"""  else if(axis==='hd'){ if(!editorSetHeading(o,((v*Math.PI/180)%(Math.PI*2)+Math.PI*2)%(Math.PI*2))) return false; } /* 186-3: through the canonical heading setter */
  else return false;
  return true;
}""",
"""  else if(axis==='hd'){ if(!editorSetHeading(o,((v*Math.PI/180)%(Math.PI*2)+Math.PI*2)%(Math.PI*2))) return false; } /* 186-3: through the canonical heading setter */
  else return false;
  /* §186-4: group-delta propagation lives INSIDE the shared setter — a
     ground/height move of the primary carries every set member by the
     primary's exact clamped delta, each member clamped on its own */
  if(_grp){ const dx=o.x-_gx, dy=o.y-_gy, dz=(o.zb||0)-_gz0;
    if(dx||dy||dz){ for(const q of _grp){ if(axis==='x'||axis==='z'){ q.x=clampField('x',q.x+dx); q.y=clampField('y',q.y+dy); }
      else { q.zb=Math.round(clampField('zb',(q.zb||0)+dz)); } } } }
  return true;
}""")
E('W3-ctxMenuSet',
"""function ctxMenuSet(o,key,value){ migrateHd(o);""",
"""function ctxMenuSet(o,key,value){ editEnter([o]); const r=ctxMenuSetRaw(o,key,value); editLeave(); return r; }
function ctxMenuSetRaw(o,key,value){ migrateHd(o);""")
E('W4-applyFields',
"""function applyFields(o,fields){""",
"""function applyFields(o,fields){ editEnter([o]); const r=applyFieldsRaw(o,fields); editLeave(); return r; }
function applyFieldsRaw(o,fields){""")
E('W5-applyIns',
"""function applyIns(pfx){""",
"""function applyIns(pfx){ const _o=objById(selId); editEnter(_o?[_o]:[]); const r=applyInsRaw(pfx); editLeave(); return r; }
function applyInsRaw(pfx){""")

# ---------- E24: refreshSelUI — multi-selection line + outliner refresh ----------
E('E24a-selinfo-multi',
"""  const line=o
    ? 'Selected: <b><span class="chdot\"""",
"""  let line=o
    ? 'Selected: <b><span class="chdot\"""")
E('E24a2-selinfo-multi-line',
"""snap to a 10 px grid while you drag, so they line up edge to edge.';""",
"""snap to a 10 px grid while you drag, so they line up edge to edge.';
  if(o&&selSet.size>1) line='<b>'+selSet.size+' selected</b> \\u2014 primary: <b>'+(o.name||typeOf(o).label)+'</b> \\u2014 drag moves them together, Del removes them, Esc clears.';""")
E('E24b-outliner-hook',
"""  const qr=document.getElementById('qRemove'); if(qr) qr.disabled=!o;
  syncInspectors(o);""",
"""  const qr=document.getElementById('qRemove'); if(qr) qr.disabled=!o;
  syncInspectors(o);
  refreshOutliner(); /* §186-4: the outliner follows every selection/world change */""")

# ---------- E23: applyMap clears the set + editor stacks on a world load ----------
E('E23a-applyMap-sel',
"""/* 186-3: read-once legacy headings materialise into o.hd on load */ selId=0; refreshSelUI();""",
"""/* 186-3: read-once legacy headings materialise into o.hd on load */ selId=0; selSet.clear(); refreshSelUI();""")
E('E23b-applyMap-stacks',
"""  terrUndoStack.length=0; terrRedoStack.length=0;""",
"""  terrUndoStack.length=0; terrRedoStack.length=0;
  editUndoStack.length=0; editRedoStack.length=0; /* §186-4: a world load invalidates object ops */""")

# ---------- E27: gizmo drag helpers (main-script side; the mesh lives in W3D) ----------
GZ = r"""/* §186-4 gizmo drag state — the gizmo mesh lives inside W3D; these helpers
   drive it through the shared setter, one undo commit on release */
let gzDrag=null, dragTxn=false;
function gzSnapGround(v,fine){ return fine?Math.round(v):Math.round(v/10)*10; }
function gzStart(part,p){ const o=objById(selId); if(!o) return; const g=W3D.groundPointAt(p.x,p.y);
  editEnter(part==='ring'?[o]:editAffected(o,'x'));
  gzDrag={part:part,o:o,gx:g?g.x:o.x,gy:g?g.y:o.y,sx:o.x,sy:o.y,shd:objHeading(o)}; }
function gzMove(p,e){ if(!gzDrag) return; const o=gzDrag.o; if(!objById(o.id)){ gzDrag=null; return; } const fine=!!e.shiftKey;
  if(gzDrag.part==='ring'){ const g=W3D.groundPointAt(p.x,p.y); if(!g) return;
    const a0=Math.atan2(gzDrag.gy-gzDrag.sy,gzDrag.gx-gzDrag.sx), a1=Math.atan2(g.y-o.y,g.x-o.x);
    let deg=(gzDrag.shd+(a1-a0))*180/Math.PI; deg=fine?Math.round(deg):Math.round(deg/15)*15;
    editorSetHeading(o,deg*Math.PI/180); return; }
  if(gzDrag.part==='y'){ const yv=W3D.gizmoYAt?W3D.gizmoYAt(p.x,p.y):null; if(yv==null) return;
    editorSet(o,'y',fine?Math.round(yv*10)/10:Math.round(yv)); return; }
  const g=W3D.groundPointAt(p.x,p.y); if(!g) return;
  if(gzDrag.part==='x'||gzDrag.part==='ball') editorSet(o,'x',gzSnapGround(gzDrag.sx+(g.x-gzDrag.gx),fine));
  if(gzDrag.part==='z'||gzDrag.part==='ball') editorSet(o,'z',gzSnapGround(gzDrag.sy+(g.y-gzDrag.gy),fine)); }
function gzEnd(){ if(gzDrag){ gzDrag=null; editLeave(); } }
simcv.addEventListener('pointerdown',e=>{"""
E('E27-gizmo-helpers',
"""simcv.addEventListener('pointerdown',e=>{
  if(!simMode) return;""",
GZ + """
  if(!simMode) return;""")

# ---------- E13: pointerdown — gizmo first, then Shift-toggle / plain select + drag txn ----------
E('E13a-pointerdown-gizmo',
"""  if(terrTool!=='select'){ try{ simcv.setPointerCapture(e.pointerId); }catch(err){} terrStrokeStart(p.x,p.y); return; }
  const hit=pickObj(p.x,p.y);""",
"""  if(terrTool!=='select'){ try{ simcv.setPointerCapture(e.pointerId); }catch(err){} terrStrokeStart(p.x,p.y); return; }
  if(dragTxn){ editLeave(); dragTxn=false; dragObj=null; } gzEnd();
  if(!e.shiftKey&&e.button!==2&&selId&&typeof W3D!=='undefined'&&W3D.ready&&W3D.gizmoPickAt){ const gp=W3D.gizmoPickAt(p.x,p.y); if(gp){ gzStart(gp,p); return; } }
  const hit=pickObj(p.x,p.y);""")
E('E13b-pointerdown-select',
"""  if(hit){ selId=hit.id; if(e.button!==2) dragObj=hit; /* v7.35.111: right-click selects but never drags — the context menu opens instead */ if(hit.type==='spider'||hit.type==='jumper'||hit.type==='wasp') focusSpider=hit; /* clicking a spider in the world focuses it in Spider Minds */ } else { selId=0; orbiting=true; }""",
"""  if(e.shiftKey){ if(hit) selectToggle(hit); }
  else if(hit){ selectOnly(hit); if(e.button!==2){ dragObj=hit; editEnter(editAffected(hit,'x')); dragTxn=true; } /* v7.35.111: right-click selects but never drags — the context menu opens instead */ if(hit.type==='spider'||hit.type==='jumper'||hit.type==='wasp') focusSpider=hit; /* clicking a spider in the world focuses it in Spider Minds */ } else { selectClear(); orbiting=true; }""")

# ---------- E14/E15: pointermove gizmo + group drag through the setter; pointerup commits ----------
E('E14a-pointermove-gizmo',
"""  if(terrTool!=='select'){ terrStrokeMove(p.x,p.y); return; }
  if(dragObj){""",
"""  if(terrTool!=='select'){ terrStrokeMove(p.x,p.y); return; }
  if(gzDrag){ gzMove(p,e); return; }
  if(dragObj){""")
E('E14b-drag-through-setter',
"""      dragObj.x=nx; dragObj.y=ny; if(typeof window!=='undefined'&&window.__FLYPERF&&window.__FLYPERF.bumpSceneVersion)window.__FLYPERF.bumpSceneVersion(); }""",
"""      editorSet(dragObj,'x',nx); editorSet(dragObj,'z',ny); /* §186-4: the drag writes through the shared setter — set members follow by delta inside it */ if(typeof window!=='undefined'&&window.__FLYPERF&&window.__FLYPERF.bumpSceneVersion)window.__FLYPERF.bumpSceneVersion(); }""")
E('E15-pointerup-commit',
"""simcv.addEventListener('pointerup',e=>{ dragObj=null; orbiting=false;""",
"""simcv.addEventListener('pointerup',e=>{ gzEnd(); if(dragTxn){ editLeave(); dragTxn=false; } dragObj=null; orbiting=false;""")

# ---------- E16/E17: context menu selects via the helper; Delete takes the set ----------
E('E16-contextmenu',
"""  if(hit){ selId=hit.id; refreshSelUI(); openCtxMenu(hit,e.clientX,e.clientY); }""",
"""  if(hit){ selectOnly(hit); openCtxMenu(hit,e.clientX,e.clientY); }""")
E('E17-delete-set',
"""  if(simMode&&(e.key==='Delete'||e.key==='Backspace')&&selId){
    const tag=(document.activeElement&&document.activeElement.tagName)||'';
    if(tag!=='INPUT'&&tag!=='TEXTAREA'){ removeObj(selId); e.preventDefault(); }
  }""",
"""  if(simMode&&(e.key==='Delete'||e.key==='Backspace')&&(selId||selSet.size)){
    const tag=(document.activeElement&&document.activeElement.tagName)||'';
    if(tag!=='INPUT'&&tag!=='TEXTAREA'){ deleteSelection(); e.preventDefault(); }
  }""")

# ---------- E25: 2D member rings ----------
E('E25-ring2d',
"""  if(o.id===selId){
    const rr=SOLID_TYPES.has(ty)?Math.max(o.w||SOLID_DEF[ty].w,o.h||SOLID_DEF[ty].h)/2+12:44*s;
    ringNow(o.x,o.y,2,rr,'#2456d6',false,2.4,B);
  }
}""",
"""  if(o.id===selId){
    const rr=SOLID_TYPES.has(ty)?Math.max(o.w||SOLID_DEF[ty].w,o.h||SOLID_DEF[ty].h)/2+12:44*s;
    ringNow(o.x,o.y,2,rr,'#2456d6',false,2.4,B);
  }
  else if(selSet.has(o.id)){ /* §186-4: every set member rings; the primary keeps the heavier ring above */
    const rr=SOLID_TYPES.has(ty)?Math.max(o.w||SOLID_DEF[ty].w,o.h||SOLID_DEF[ty].h)/2+12:44*s;
    ringNow(o.x,o.y,2,rr,'rgba(36,86,214,0.55)',false,1.4,B);
  }
}""")

# ---------- E26: W3D — selection rings, gizmo, exports ----------
E('E26a-sync-hook',
"""  function sync(){
    if(!ready) return;
    secPlaceProps();""",
"""  function sync(){
    if(!ready) return;
    secPlaceProps();
    syncSelMarkers(); /* §186-4 — selection rings + gizmo ride the primary */""")
GZ3D = r"""  /* §186-4: 3D selection markers + gizmo. Template materials are SHARED
     across instances, so per-object emissive is unsafe here — the highlight
     is a ground ring per selected member (prep H8 fallback, disclosed in
     the batch-5 patch report). The gizmo rides the primary: X arrow red
     (Explorer +x), Z arrow blue (Explorer ground-south), Y arrow green
     (height), gold rotate ring, white centre ball. */
  const selRingMeshes=new Map(); let gizmoGroup=null;
  function buildGizmo(){ gizmoGroup=new THREE.Group();
    const mat=c=>new THREE.MeshBasicMaterial({color:c});
    const arrow=(dir,color,part)=>{ const g=new THREE.Group();
      const cyl=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,44,10),mat(color)); cyl.position.y=22;
      const cone=new THREE.Mesh(new THREE.ConeGeometry(8,20,14),mat(color)); cone.position.y=54;
      g.add(cyl); g.add(cone); g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
      g.traverse(m=>{ m.userData.gzPart=part; }); gizmoGroup.add(g); };
    arrow(new THREE.Vector3(1,0,0),0xe5484d,'x');
    arrow(new THREE.Vector3(0,0,1),0x3b82f6,'z');
    arrow(new THREE.Vector3(0,1,0),0x3fb950,'y');
    const ring=new THREE.Mesh(new THREE.TorusGeometry(46,2.4,8,56),mat(0xffd166)); ring.rotation.x=Math.PI/2; ring.userData.gzPart='ring'; gizmoGroup.add(ring);
    const ball=new THREE.Mesh(new THREE.SphereGeometry(7,16,12),mat(0xffffff)); ball.userData.gzPart='ball'; gizmoGroup.add(ball);
    gizmoGroup.visible=false; scene.add(gizmoGroup); }
  function syncSelMarkers(){ if(!ready) return; if(!gizmoGroup) buildGizmo();
    const want=new Set();
    if(simMode){ for(const id of selSet){ const o=objById(id); if(o&&o.type!=='player') want.add(id); }
      const prim=objById(selId); if(prim&&prim.type!=='player') want.add(prim.id); }
    for(const [id,m] of [...selRingMeshes]){ if(!want.has(id)){ scene.remove(m); selRingMeshes.delete(id); } }
    for(const id of want){ const o=objById(id); let m=selRingMeshes.get(id);
      if(!m){ m=new THREE.Mesh(new THREE.RingGeometry(0.86,1,44),new THREE.MeshBasicMaterial({color:0x2456d6,transparent:true,opacity:0.6,side:THREE.DoubleSide,depthWrite:false})); m.rotation.x=-Math.PI/2; scene.add(m); selRingMeshes.set(id,m); }
      const rr=SOLID_TYPES.has(o.type)?Math.max(o.w||SOLID_DEF[o.type].w,o.h||SOLID_DEF[o.type].h)/2+12:44*(o.s||1);
      m.position.copy(ex2th(o.x,o.y,(o.zb||0)+2)); m.scale.set(rr,rr,1);
      const prim=id===selId; m.material.color.setHex(prim?0x7ee787:0x2456d6); m.material.opacity=prim?0.95:0.55; }
    const prim=objById(selId);
    if(gizmoGroup){ if(simMode&&prim&&prim.type!=='player'){ gizmoGroup.visible=true; gizmoGroup.position.copy(ex2th(prim.x,prim.y,prim.zb||0)); } else gizmoGroup.visible=false; } }
  function gizmoPickAt(sx,sy){ if(!gizmoGroup||!gizmoGroup.visible) return null; const ray=screenRay(sx,sy); if(!ray) return null;
    const hits=ray.intersectObjects(gizmoGroup.children,true);
    for(const h of hits){ if(h.object.userData&&h.object.userData.gzPart) return h.object.userData.gzPart; } return null; }
  function gizmoYAt(sx,sy){ if(!gizmoGroup) return null; const ray=screenRay(sx,sy); if(!ray) return null;
    const nrm=new THREE.Vector3(); camera.getWorldDirection(nrm); nrm.y=0;
    if(nrm.lengthSq()<1e-6) nrm.set(0,0,1); nrm.normalize();
    const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(nrm,gizmoGroup.position); const pt=new THREE.Vector3();
    return ray.intersectPlane(pl,pt)?pt.y:null; }
  function feedStats(){ return {feed:secStats, main:secMainStats}; }"""
E('E26b-gizmo3d',
"""  function feedStats(){ return {feed:secStats, main:secMainStats}; }""",
GZ3D)
E('E26c-exports',
"""pickAt, groundPointAt, rebuildGround,""",
"""pickAt, groundPointAt, gizmoPickAt, gizmoYAt, rebuildGround,""")

if len(sys.argv) > 3 and sys.argv[2] == '--dump':
    # Emit the edit list as base64 pairs (for the PC-side PowerShell applier —
    # same pairs, same exactly-once contract, byte-level write, no CRLF risk).
    import json, base64
    out = [{'name': n,
            'old': base64.b64encode(o.encode('utf-8')).decode(),
            'new': base64.b64encode(w.encode('utf-8')).decode()} for n, o, w in edits]
    open(sys.argv[3], 'w', encoding='utf-8').write(json.dumps(out))
    print('dumped', len(out), 'edits'); sys.exit(0)

for name, old, new in edits:
    n = src.count(old)
    if n != 1:
        print('ABORT: edit %s matched %d times (need exactly 1)' % (name, n)); sys.exit(1)
    src = src.replace(old, new, 1)
    print('ok', name)
open(path, 'w', encoding='utf-8', newline='').write(src)
print('PATCH PART 1 APPLIED —', len(edits), 'edits')
