#!/usr/bin/env python3
"""186 batch 7 patcher — §186-6 camera wall ✦ + §186-7 climate ✦.
ONE source of truth for the batch's edits (the batches 5/5S/6 pattern):
validates every anchor occurs EXACTLY once against the source (aborts
unwritten otherwise), writes the assembled copy, and dumps pairs.json
(base64 old/new) for the PC-side PowerShell applier.

Edits:
  W1  SEC object: wall state (wallOpen/grid/tiles/events/clips/jobs).
  W2  secpanel HTML: wall controls + verbatim wall line, tiles grid,
      zone controls + verbatim zone copy, event list + verbatim clips
      disclosure, clip playback canvas.
  W3  the 186-6 JS block before secInit: zones (secZoneSet/Of/FromAim,
      the staggered read-only sweep), clips (ring 12, RAM-only), wall
      tiles + round-robin, event rendering + playback.
  W4  secTickCommon: wall mode replaces the monitor paint; clip jobs
      tick on the presented-frame path.
  W5  secInit: wall/zone/event/clip listeners.
  W6  window.__SEC: wall + zone hooks exposed.
  W7  stepSimRules: secZoneSweep rides the staggered materials clock.
  W8  ctxMenuSetRaw: zoneX/zoneY/zoneW/zoneD write through secZoneSet.
  W9  ctx menu (seccam): Zone X/Z/W/D rows + set-from-aim + clear.
  C1  climate core after setWeatherPreset: window.__climate live state
      {on, points}, climEval (wrap interp), climClean (<=12 cap at the
      boundary), climSky, starter profiles (fill-only), curve editor UI.
  C2  stepSim WX block: curve evaluation before the lerp; off = the
      183 path exactly (zero-toggle).
  C3  currentMap: sky.climate written via climSky (absent when unused).
  C4  applyMap: sky.climate restored; absent = off + points null.
  C5  WX panel HTML: climate editor (toggle default off, channel tabs,
      canvas, starter profiles, verbatim disclosure line).
"""
import base64, hashlib, json, sys

SRC = sys.argv[1]
OUT = sys.argv[2]
PAIRS = sys.argv[3]

with open(SRC, 'r', encoding='utf-8', newline='') as f:
    src = f.read()
orig_md5 = hashlib.md5(src.encode('utf-8')).hexdigest()
print('source md5:', orig_md5, 'size:', len(src.encode('utf-8')))

pairs = []

def edit(name, old, new):
    global src
    n = src.count(old)
    if n != 1:
        print(f'ABORT: edit {name}: anchor occurs {n} times (need exactly 1)')
        sys.exit(1)
    pairs.append({'name': name,
                  'old_b64': base64.b64encode(old.encode('utf-8')).decode(),
                  'new_b64': base64.b64encode(new.encode('utf-8')).decode()})
    src = src.replace(old, new, 1)
    print(f'edit {name}: anchor ok ({len(old)} -> {len(new)} chars)')

# ---------------------------------------------------------------- W1
edit('W1-sec-state',
"const SEC={open:false, cam:0, full:false, lastFeed:-9, defsKey:'', defs:null, off:null, img:null, statTxt:'', mctx:null};",
"const SEC={open:false, cam:0, full:false, lastFeed:-9, defsKey:'', defs:null, off:null, img:null, statTxt:'', mctx:null,\n"
"  /* 186-6 wall state: wallOpen/grid/tiles (round-robin stamps) · events\n"
"     + clips (RAM-only ring) · zones mirror + the stagger clocks */\n"
"  wallOpen:false, grid:9, tiles:null, tilesKey:'', wallLast:-9, rrNext:0,\n"
"  events:[], clips:[], clipJobs:[], zones:[], anyZone:false, zoneNext:{}, clipCv:null};")

# ---------------------------------------------------------------- W2
edit('W2-secpanel-wall-html',
'<div class="hint" style="margin-top:4px">The cameras are your eyes only — the fly cannot sense them and does not react to them.</div>',
'''<div class="hint" style="margin-top:4px">The cameras are your eyes only — the fly cannot sense them and does not react to them.</div>
        <div class="sec" style="margin-top:10px">Camera wall</div>
        <div class="row" style="margin-top:6px"><button id="secWallBtn" type="button">Wall</button><span class="hint">Grid</span><button id="secGrid1" type="button">1</button><button id="secGrid4" type="button">2×2</button><button id="secGrid9" type="button">3×3</button></div>
        <div class="hint" style="margin-top:4px">Wall tiles share one feed — each tile refreshes at ~1.7 Hz in 3×3.</div>
        <div id="secwall" style="display:none;margin-top:6px"></div>
        <div class="sec" style="margin-top:10px">Motion zones</div>
        <div class="hint" style="margin-top:4px">Zones are your surveillance only — detection is read-only and she does not react to it.</div>
        <div class="row" style="margin-top:6px"><button id="secZoneAim" type="button">Zone: set from current aim</button><button id="secZoneClear" type="button">Clear zone</button></div>
        <div class="hint" id="secZoneStat" style="margin-top:4px">No zone on the selected camera.</div>
        <div class="sec" style="margin-top:10px">Events</div>
        <div class="hint" style="margin-top:4px">Zones are your surveillance only — detection is read-only and she does not react to it.</div>
        <div id="secevents" style="margin-top:4px"></div>
        <div class="hint" style="margin-top:6px">Clips are held in memory only — max 12, oldest dropped, nothing saved</div>
        <canvas id="secclipcv" width="384" height="216" style="display:none;margin-top:6px" title="Event clip playback — click to close"></canvas>''')

# ---------------------------------------------------------------- W4
# (placed before W3 in the file's reading order? No — secTickCommon sits
#  above the W3 block; edit order in this patcher is irrelevant, anchors
#  are independent.)
edit('W4-tickcommon-wall',
"function secTickCommon(t,B){ if(t-SEC.lastFeed<1/SEC_HZ-0.001) return; SEC.lastFeed=t; secPaintFeed(B); secBurnMon(t); }",
"function secTickCommon(t,B){ /* 186-6: wall mode REPLACES the monitor paint (the two are panel modes, mutually exclusive by design — the round-robin never starves a monitor that is not showing); clip jobs tick on this presented-frame path in both modes */\n"
"  if(SEC.wallOpen){ secWallTick(t,B); secClipTick(t,B); return; }\n"
"  if(t-SEC.lastFeed<1/SEC_HZ-0.001) return; SEC.lastFeed=t; secPaintFeed(B); secBurnMon(t); secClipTick(t,B); }")

# ---------------------------------------------------------------- W6
edit('W6-sec-exposure',
"window.__SEC={state:SEC, defs:secDefs, setOpen:secSetOpen, setFull:secSetFull, setCam:secSetCam, paintFeed:secPaintFeed, frameHook:secFrameHook, fullTakeover:secFullTakeover};",
"window.__SEC={state:SEC, defs:secDefs, setOpen:secSetOpen, setFull:secSetFull, setCam:secSetCam, paintFeed:secPaintFeed, frameHook:secFrameHook, fullTakeover:secFullTakeover, /* 186-6 */ wallSetOpen:secWallSetOpen, wallSetGrid:secWallSetGrid, zoneSet:secZoneSet, zoneClear:secZoneClear, zoneSweep:secZoneSweep, playClip:secPlayClip};")

# ---------------------------------------------------------------- W7
edit('W7-stepsimrules-sweep',
"if(typeof houseSlowSweep==='function') houseSlowSweep();",
"if(typeof houseSlowSweep==='function') houseSlowSweep();\n"
"  if(typeof secZoneSweep==='function') secZoneSweep(); /* 186-6: motion-zone detection rides the same staggered materials clock — read-only: it reads positions and writes nothing to the sim or any sense path */")

# ---------------------------------------------------------------- W3
W3_BLOCK = r'''/* ===== 186-6 CAMERA WALL — round-robin tiles, motion zones, event clips =====
   Extends the 186-1 placed cameras; the single-feed monitor above is
   untouched and remains the default view. Wall and monitor are MODES of
   the same panel (mutually exclusive), so the round-robin never starves
   the monitor. Tiles render through the ONE existing render target:
   the shared 15 Hz feed budget serves one tile per slot, so a 3x3 wall
   refreshes each tile at ~1.7 Hz — stated on the panel, not hidden.
   Motion zones are the USER's surveillance (like the cameras): detection
   is READ-ONLY, runs on the staggered materials-clock pattern (~18 s
   per camera, offset by id — no per-frame scans), reads sim positions
   and writes nothing; no sense path is touched and she does not react.
   Event clips are RAM-only: a ring of at most 12, oldest dropped,
   nothing persisted — frames are gathered on the presented-frame path
   while the panel is open (the only place a feed render exists), over
   the 6 sim-seconds after the event. */
const SEC_ZONE_PERIOD=18; /* sim-seconds between one camera's detection checks */
function secCamObj(id){ return OBJS.find(o=>o.id===id&&o.type==='seccam')||null; }
function secZoneFromAim(o){ const d=(SEC.defs||[]).find(q=>q.id===o.id); if(!d) return null;
  const dist=Math.hypot(d.tx-o.x,d.ty-o.y)||240, half=Math.max(20,dist*Math.tan((d.fov||55)*Math.PI/360));
  return {x:Math.round(d.tx-half), y:Math.round(d.ty-half), w:Math.round(half*2), d:Math.round(half*2)}; }
function secZoneOf(o){ if(!o) return {x:0,y:0,w:0,d:0}; return o.zone||secZoneFromAim(o)||{x:0,y:0,w:0,d:0}; }
function secSyncZones(){ SEC.zones=OBJS.filter(o=>o.type==='seccam'&&o.zone).map(o=>({cam:o.id, x:o.zone.x, y:o.zone.y, w:o.zone.w, d:o.zone.d})); SEC.anyZone=SEC.zones.length>0; }
function secZoneSet(cam, rect){ if(!cam||cam.type!=='seccam'||!rect) return false;
  cam.zone={x:+rect.x||0, y:+rect.y||0, w:Math.max(1,+rect.w||0), d:Math.max(1,+rect.d||0)};
  if(SEC.zoneNext[cam.id]==null) SEC.zoneNext[cam.id]=SIMNOW+((cam.id*7)%SEC_ZONE_PERIOD);
  secSyncZones(); secZoneStatSync(); return true; }
function secZoneClear(cam){ if(!cam) return; delete cam.zone; delete SEC.zoneNext[cam.id]; secSyncZones(); secZoneStatSync(); }
function secEventText(e){ return e.t+' \u00b7 '+e.cam+' \u00b7 '+e.who; } /* time, camera name, who — nothing she perceives; the wall is the user's (B-5) */
function secZoneSweep(){ if(!SEC.anyZone) return;
  for(const o of OBJS){ if(o.type!=='seccam'||!o.zone) continue;
    let nt=SEC.zoneNext[o.id];
    if(nt==null){ nt=SIMNOW+((o.id*7)%SEC_ZONE_PERIOD); SEC.zoneNext[o.id]=nt; }
    if(SIMNOW<nt) continue;
    while(SEC.zoneNext[o.id]<=SIMNOW) SEC.zoneNext[o.id]+=SEC_ZONE_PERIOD;
    const z=o.zone; let who=null;
    for(const f of FLIES){ if(f&&!f.dead&&f.x>=z.x&&f.x<=z.x+z.w&&f.y>=z.y&&f.y<=z.y+z.d){ who='the fly'; break; } }
    if(!who){ for(const q of OBJS){ if((q.type==='spider'||q.type==='jumper'||q.type==='wasp')&&q.x>=z.x&&q.x<=z.x+z.w&&q.y>=z.y&&q.y<=z.y+z.d){ who='a hunter ('+q.type+')'; break; } } }
    if(who){ const dd=(SEC.defs||[]).find(q=>q.id===o.id);
      const ev={t:secClock(), simT:+SIMNOW.toFixed(1), cam:o.name||(dd?dd.key:'CAM '+(o.id)), camId:o.id, who:who};
      SEC.events.push(ev); secClipStart(o, ev); secRenderEvents(); } } }
function secClipStart(o, ev){ const clip={cam:ev.cam, camId:o.id, t:ev.t, simT:ev.simT, frames:[], nextAt:-1, done:false};
  ev.clip=clip; SEC.clips.push(clip); while(SEC.clips.length>12) SEC.clips.shift(); /* the ring: max 12, oldest dropped */
  SEC.clipJobs.push(clip); secRenderEvents(); }
function secClipFrame(camId, B){ const defs=secDefs(); if(!defs) return null;
  const idx=defs.findIndex(d=>d.id===camId); if(idx<0) return null; const d=defs[idx];
  if(!SEC.clipCv){ SEC.clipCv=document.createElement('canvas'); SEC.clipCv.width=SEC_W; SEC.clipCv.height=SEC_H; }
  const ctx=SEC.clipCv.getContext('2d'); if(!ctx) return null;
  if(typeof W3D!=='undefined'&&W3D.ready&&W3D.renderFeed){ const st=W3D.renderFeed(idx); const buf=st?W3D.feedPixels():null;
    if(st&&buf){ if(!SEC.off){ SEC.off=document.createElement('canvas'); SEC.off.width=SEC_W; SEC.off.height=SEC_H; }
      const octx=SEC.off.getContext('2d'); if(!SEC.img) SEC.img=octx.createImageData(SEC_W,SEC_H);
      SEC.img.data.set(buf); octx.putImageData(SEC.img,0,0);
      ctx.save(); ctx.translate(0,SEC_H); ctx.scale(1,-1); ctx.drawImage(SEC.off,0,0); ctx.restore();
      secBurn(ctx,SEC_W,SEC_H,d,0);
      try{ return SEC.clipCv.toDataURL('image/jpeg',0.7); }catch(e){ return null; } }
    return null; }
  secPaintCrop(ctx,SEC_W,SEC_H,d,B); secBurn(ctx,SEC_W,SEC_H,d,0);
  try{ return SEC.clipCv.toDataURL('image/jpeg',0.7); }catch(e){ return null; } }
function secClipTick(t, B){ if(!SEC.clipJobs.length) return;
  for(const clip of SEC.clipJobs){ if(SIMNOW>clip.simT+6){ clip.done=true; continue; } /* the clip window is 6 SIM-seconds from its event */
    if(clip.nextAt<0) clip.nextAt=t;
    if(t>=clip.nextAt){ clip.nextAt=t+0.25; const url=secClipFrame(clip.camId, B); if(url) clip.frames.push(url); } } /* 4 fps */
  if(SEC.clipJobs.some(c=>c.done)){ SEC.clipJobs=SEC.clipJobs.filter(c=>!c.done); secRenderEvents(); } }
let secClipPlayTimer=null;
function secPlayClip(clip){ const cv=document.getElementById('secclipcv'); if(!cv||!clip||!clip.frames.length) return;
  cv.style.display=''; const ctx=cv.getContext('2d'); if(!ctx) return;
  if(secClipPlayTimer){ clearTimeout(secClipPlayTimer); secClipPlayTimer=null; }
  let i=0; const img=new Image();
  const step=()=>{ if(i>=clip.frames.length){ secClipPlayTimer=null; return; }
    img.onload=()=>{ ctx.drawImage(img,0,0,SEC_W,SEC_H); };
    img.src=clip.frames[i]; i++; secClipPlayTimer=setTimeout(step,250); };
  step(); }
function secRenderEvents(){ const el=document.getElementById('secevents'); if(!el) return;
  const evs=SEC.events.slice(-30).reverse();
  el.innerHTML=evs.length?evs.map((e,i)=>'<div class="hint" data-secev="'+(SEC.events.length-1-i)+'" style="cursor:pointer;margin-top:2px">'+secEventText(e).replace(/</g,'&lt;')+(e.clip?' \u00b7 clip ('+e.clip.frames.length+' frames)':'')+'</div>').join(''):'<div class="hint">No events yet.</div>'; }
function secZoneStatSync(){ const el=document.getElementById('secZoneStat'); if(!el) return;
  const defs=SEC.defs; const o=defs&&defs[SEC.cam]?secCamObj(defs[SEC.cam].id):null;
  if(!o){ el.textContent='No camera selected.'; return; }
  el.textContent=o.zone?('Zone on '+(o.name||'the selected camera')+': X '+Math.round(o.zone.x)+' \u00b7 Z '+Math.round(o.zone.y)+' \u00b7 '+Math.round(o.zone.w)+'\u00d7'+Math.round(o.zone.d)+' u \u2014 nudge it from the camera\u2019s right-click menu.'):'No zone on the selected camera.'; }
function secSyncWallBtns(){ const wb=document.getElementById('secWallBtn'); if(wb) wb.classList.toggle('primary',!!SEC.wallOpen);
  [['secGrid1',1],['secGrid4',4],['secGrid9',9]].forEach(([id,n])=>{ const g=document.getElementById(id); if(g) g.classList.toggle('primary',SEC.grid===n); }); }
function secWallSetOpen(on){ SEC.wallOpen=!!on; SEC.wallLast=-9; SEC.rrNext=0;
  if(SEC.wallOpen) secWallTilesSync();
  else { SEC.tiles=null; SEC.tilesKey=''; const el=document.getElementById('secwall'); if(el) el.style.display='none'; }
  secSyncWallBtns(); }
function secWallSetGrid(n){ SEC.grid=(n===1||n===4||n===9)?n:9; SEC.rrNext=0; if(SEC.wallOpen) secWallTilesSync(); secSyncWallBtns(); }
function secWallTilesSync(){ const defs=secDefs(); const el=document.getElementById('secwall');
  if(!defs||!defs.length){ SEC.tiles=null; SEC.tilesKey=''; if(el) el.innerHTML=''; return; }
  const n=Math.min(SEC.grid, defs.length), key=defs.slice(0,n).map(d=>d.id).join(',')+'|'+SEC.grid;
  if(SEC.tilesKey!==key){ SEC.tilesKey=key; const prev=SEC.tiles||[];
    SEC.tiles=defs.slice(0,n).map((d,i)=>{ const old=prev.find(q=>q.camId===d.id); return {camId:d.id, idx:i, lastRefresh:old?old.lastRefresh:-1, el:null}; });
    if(el){ el.innerHTML=''; el.style.display=SEC.wallOpen?'grid':'none';
      el.style.gridTemplateColumns='repeat('+(SEC.grid===1?1:SEC.grid===4?2:3)+',1fr)'; el.style.gap='4px';
      for(const t of SEC.tiles){ const cv=document.createElement('canvas'); cv.width=192; cv.height=108; cv.style.width='100%';
        cv.title='Open this camera on the monitor';
        cv.addEventListener('click',()=>{ const ix=(SEC.defs||[]).findIndex(d=>d.id===t.camId); secWallSetOpen(false); if(ix>=0) secSetCam(ix); });
        el.appendChild(cv); t.el=cv; } } }
  if(el) el.style.display=SEC.wallOpen?'grid':'none'; }
function secWallTick(t,B){ secWallTilesSync(); const tiles=SEC.tiles; if(!tiles||!tiles.length) return;
  if(t-SEC.wallLast<1/SEC_HZ-0.001) return; SEC.wallLast=t; /* the ONE shared 15 Hz feed budget */
  const tile=tiles[SEC.rrNext%tiles.length]; SEC.rrNext++;
  tile.lastRefresh=t; /* the round-robin served this tile at t — the schedule stamp the wall gate measures */
  secPaintTile(tile,t,B); }
function secPaintTile(tile,t,B){ const defs=SEC.defs; if(!defs||!tile.el) return;
  const idx=defs.findIndex(d=>d.id===tile.camId); if(idx<0) return; const d=defs[idx];
  const ctx=tile.el.getContext?tile.el.getContext('2d'):null; if(!ctx) return;
  const W=tile.el.width, H=tile.el.height;
  if(typeof W3D!=='undefined'&&W3D.ready&&W3D.renderFeed){ const st=W3D.renderFeed(idx); const buf=st?W3D.feedPixels():null;
    if(st&&buf){ if(!SEC.off){ SEC.off=document.createElement('canvas'); SEC.off.width=SEC_W; SEC.off.height=SEC_H; }
      const octx=SEC.off.getContext('2d'); if(!SEC.img) SEC.img=octx.createImageData(SEC_W,SEC_H);
      SEC.img.data.set(buf); octx.putImageData(SEC.img,0,0);
      ctx.save(); ctx.translate(0,H); ctx.scale(1,-1); ctx.drawImage(SEC.off,0,0,W,H); ctx.restore(); }
    else secNoSignal(ctx,W,H,'no picture'); }
  else secPaintCrop(ctx,W,H,d,B);
  ctx.save(); ctx.fillStyle='rgba(0,0,0,0.45)'; ctx.fillRect(0,0,W,15); ctx.fillStyle='#e8f2e8';
  ctx.font='700 10px ui-monospace,Menlo,Consolas,monospace'; ctx.textBaseline='top'; ctx.textAlign='left';
  ctx.fillText(d.key+' \u00b7 '+d.name,4,3); ctx.restore(); }
'''
edit('W3-wall-block',
"(function secInit(){ const b=document.getElementById('secBtn');",
W3_BLOCK + "\n(function secInit(){ const b=document.getElementById('secBtn');")

# ---------------------------------------------------------------- W5
edit('W5-secinit-listeners',
"  secSetCam(0); secDefs();",
"""  const wb=document.getElementById('secWallBtn'); if(wb) wb.addEventListener('click',()=>secWallSetOpen(!SEC.wallOpen));
  [['secGrid1',1],['secGrid4',4],['secGrid9',9]].forEach(([id,n])=>{ const g=document.getElementById(id); if(g) g.addEventListener('click',()=>secWallSetGrid(n)); });
  const selCamObj=()=>{ const defs=SEC.defs; return (defs&&defs[SEC.cam])?secCamObj(defs[SEC.cam].id):null; };
  const za=document.getElementById('secZoneAim'); if(za) za.addEventListener('click',()=>{ const o=selCamObj(); if(o){ const z=secZoneFromAim(o); if(z) secZoneSet(o,z); } });
  const zcl=document.getElementById('secZoneClear'); if(zcl) zcl.addEventListener('click',()=>{ const o=selCamObj(); if(o) secZoneClear(o); });
  const evl=document.getElementById('secevents'); if(evl) evl.addEventListener('click',e=>{ const tg=e.target&&e.target.closest?e.target.closest('[data-secev]'):null; if(tg){ const ev=SEC.events[+tg.getAttribute('data-secev')]; if(ev&&ev.clip) secPlayClip(ev.clip); } });
  const ccv=document.getElementById('secclipcv'); if(ccv) ccv.addEventListener('click',()=>{ ccv.style.display='none'; if(secClipPlayTimer){ clearTimeout(secClipPlayTimer); secClipPlayTimer=null; } });
  secSyncWallBtns(); secRenderEvents(); secZoneStatSync();
  secSetCam(0); secDefs();""")

# ---------------------------------------------------------------- W8
edit('W8-ctxset-zone',
"  else if(key==='camRange'){ o.camRange=clampField('camRange',value); }",
"""  else if(key==='camRange'){ o.camRange=clampField('camRange',value); }
  else if(key==='zoneX'||key==='zoneY'||key==='zoneW'||key==='zoneD'){ const z=Object.assign({},secZoneOf(o)); if(key==='zoneX')z.x=value; else if(key==='zoneY')z.y=value; else if(key==='zoneW')z.w=Math.max(20,value); else z.d=Math.max(20,value); secZoneSet(o,z); } /* 186-6: the zone nudges write through the one zone setter */""")

# ---------------------------------------------------------------- W9
edit('W9-ctxmenu-zone-rows',
"    numRow('Range','camRange',()=>Math.round(o.camRange||1200),10,200,2500);",
"""    numRow('Range','camRange',()=>Math.round(o.camRange||1200),10,200,2500);
    /* 186-6: the motion zone — one ground rectangle per camera, set from
       the current aim or nudged here (X/Z/W/D, the shared axis language) */
    numRow('Zone X','zoneX',()=>Math.round(secZoneOf(o).x),10,0,3000);
    numRow('Zone Z','zoneY',()=>Math.round(secZoneOf(o).y),10,0,3000);
    numRow('Zone W','zoneW',()=>Math.round(secZoneOf(o).w),10,20,2000);
    numRow('Zone D','zoneD',()=>Math.round(secZoneOf(o).d),10,20,2000);
    (function(){ const b=document.createElement('button'); b.textContent='Zone: set from current aim'; Object.assign(b.style,{background:'#2c333a',color:'#d7dde2',border:'none',borderRadius:'2px',padding:'3px 10px',fontSize:'13px',cursor:'pointer'}); b.addEventListener('click',()=>{ const z=secZoneFromAim(o); if(z) secZoneSet(o,z); closeCtxMenu(); }); row('Zone',b); })();
    (function(){ const b=document.createElement('button'); b.textContent='Clear zone'; Object.assign(b.style,{background:'#2c333a',color:'#d7dde2',border:'none',borderRadius:'2px',padding:'3px 10px',fontSize:'13px',cursor:'pointer'}); b.addEventListener('click',()=>{ secZoneClear(o); closeCtxMenu(); }); row('Zone',b); })();""")

# ---------------------------------------------------------------- C1
C1_BLOCK = r'''
/* ===== 186-7 TERRARIUM CLIMATE CURVES (SPEC-186 item 186-7) =====
   Data: the map envelope's sky.climate = {on, temp, humid, wind} —
   control points over DAY.t in [0,1), at most 12 per channel, linear
   interpolation with wraparound. The LIVE state is window.__climate =
   {on, points:{temp,humid,wind}} (the accessor the climate gate
   drives); the flat spec shape is written/read at the map boundary
   only (climSky in currentMap, the restore in applyMap). Evaluation
   happens in stepSim beside the WX lerp, sim clock only; rain and fog
   stay preset-driven. Off or absent = the 183 path exactly. */
window.__climate={on:false, points:null};
function climEval(pts, t){ if(!pts||!pts.length) return null;
  if(pts.length===1) return +pts[0][1];
  const s=pts.slice().sort((a,b)=>a[0]-b[0]), n=s.length;
  for(let i=0;i<n;i++){ const a=s[i], b=s[(i+1)%n];
    const t0=+a[0]; let t1=+b[0]+(i===n-1?1:0), tt=t;
    if(i===n-1&&tt<t0) tt+=1;
    if(tt>=t0&&tt<=t1){ const f=t1>t0?(tt-t0)/(t1-t0):0; return +a[1]+(+b[1]-+a[1])*f; } }
  return +s[0][1]; }
function climClean(pts){ if(!Array.isArray(pts)) return [];
  const out=[];
  for(const p of pts){ if(Array.isArray(p)&&isFinite(+p[0])&&isFinite(+p[1])) out.push([+p[0],+p[1]]); }
  out.sort((a,b)=>a[0]-b[0]);
  return out.slice(0,12); } /* at most 12 points per channel — enforced here, at the serialisation/load boundary */
function climSky(){ const CL=window.__climate; if(!CL) return undefined;
  if(!CL.on&&!CL.points) return undefined; /* absent = off: an untouched world writes no climate key */
  const P=CL.points||{};
  return {on:!!CL.on, temp:climClean(P.temp), humid:climClean(P.humid), wind:climClean(P.wind)}; }
const CLIM_PROFILES={
  desert:{temp:[[0,16],[0.3,24],[0.5,38],[0.7,32],[0.95,18]], humid:[[0,0.25],[0.5,0.08],[1,0.25]], wind:[[0,0.05],[0.5,0.2],[1,0.05]]},
  coastal:{temp:[[0,17],[0.5,23],[1,17]], humid:[[0,0.75],[0.5,0.6],[1,0.75]], wind:[[0,0.3],[0.4,0.5],[1,0.3]]},
  greenhouse:{temp:[[0,24],[0.5,28],[1,24]], humid:[[0,0.8],[1,0.8]], wind:[[0,0.02],[1,0.02]]} };
function climApplyProfile(name){ const p=CLIM_PROFILES[name]; if(!p) return false;
  window.__climate.points={temp:climClean(p.temp), humid:climClean(p.humid), wind:climClean(p.wind)};
  climSyncUI(); return true; } /* fill-only: a starter profile NEVER enables the toggle */
let climCh='temp';
const CLIM_RANGE={temp:[0,45], humid:[0,1], wind:[0,1]};
function climPoints(){ const CL=window.__climate;
  if(!CL.points) CL.points={temp:[], humid:[], wind:[]};
  if(!CL.points[climCh]) CL.points[climCh]=[];
  return CL.points[climCh]; }
function climSyncUI(){ const CL=window.__climate;
  const cb=document.getElementById('climOn'); if(cb) cb.checked=!!(CL&&CL.on);
  const note=document.getElementById('wxClimateNote'); if(note) note.style.display=(CL&&CL.on)?'block':'none';
  climDraw(); }
function climDraw(){ try{
  const cv=document.getElementById('climCv'); if(!cv||!cv.getContext) return;
  const ctx=cv.getContext('2d'); if(!ctx) return;
  const W=cv.width, H=cv.height; ctx.clearRect(0,0,W,H);
  const CL=window.__climate, pts=(CL&&CL.points&&CL.points[climCh])||[];
  const rg=CLIM_RANGE[climCh], lo=rg[0], hi=rg[1];
  const X=t=>t*(W-16)+8, Y=v=>H-8-((v-lo)/(hi-lo))*(H-16);
  ctx.strokeStyle='rgba(140,160,180,.35)'; ctx.beginPath();
  for(let i=0;i<=4;i++){ const x=X(i/4); ctx.moveTo(x,4); ctx.lineTo(x,H-4); }
  ctx.stroke();
  if(pts.length){ const s=pts.slice().sort((a,b)=>a[0]-b[0]);
    ctx.strokeStyle='#7ee787'; ctx.beginPath();
    for(let i=0;i<=40;i++){ const t=i/40, v=climEval(s,t); if(v==null) continue;
      const x=X(t), y=Y(v); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); }
    ctx.stroke();
    ctx.fillStyle='#e8f2e8';
    for(const p of s){ ctx.beginPath(); ctx.arc(X(p[0]),Y(p[1]),3.5,0,7); ctx.fill(); } }
  }catch(e){} }
(function climInit(){ const cv=document.getElementById('climCv'); if(!cv) return;
  const cb=document.getElementById('climOn');
  if(cb) cb.addEventListener('change',()=>{ window.__climate.on=!!cb.checked; climSyncUI(); });
  document.querySelectorAll('[data-climch]').forEach(b=>b.addEventListener('click',()=>{
    climCh=b.getAttribute('data-climch');
    document.querySelectorAll('[data-climch]').forEach(x=>x.classList.toggle('primary',x===b));
    climDraw(); }));
  document.querySelectorAll('[data-climprofile]').forEach(b=>b.addEventListener('click',()=>climApplyProfile(b.getAttribute('data-climprofile'))));
  let drag=-1;
  const pos=e=>{ const r=cv.getBoundingClientRect(); return {x:(e.clientX-r.left)/r.width*cv.width, y:(e.clientY-r.top)/r.height*cv.height}; };
  const toTV=p=>{ const rg=CLIM_RANGE[climCh], lo=rg[0], hi=rg[1];
    return [Math.min(0.999,Math.max(0,(p.x-8)/(cv.width-16))), Math.min(hi,Math.max(lo, lo+(1-(p.y-8)/(cv.height-16))*(hi-lo)))]; };
  const near=p=>{ const pts=climPoints(), rg=CLIM_RANGE[climCh], lo=rg[0], hi=rg[1];
    let bi=-1, bd=1e9;
    pts.forEach((q,i)=>{ const dx=(q[0]*(cv.width-16)+8)-p.x, dy=((cv.height-8)-((q[1]-lo)/(hi-lo))*(cv.height-16))-p.y, d=dx*dx+dy*dy; if(d<bd){ bd=d; bi=i; } });
    return bd<130?bi:-1; };
  cv.addEventListener('pointerdown',e=>{ drag=near(pos(e));
    if(drag>=0){ const tv=toTV(pos(e)); climPoints()[drag]=[+tv[0].toFixed(3),+tv[1].toFixed(3)]; climDraw(); } });
  cv.addEventListener('pointermove',e=>{ if(drag<0) return;
    const tv=toTV(pos(e)); climPoints()[drag]=[+tv[0].toFixed(3),+tv[1].toFixed(3)]; climDraw(); });
  if(typeof window!=='undefined'&&window.addEventListener) window.addEventListener('pointerup',()=>{ drag=-1; });
  cv.addEventListener('dblclick',e=>{ const pts=climPoints(); if(pts.length>=12) return;
    const tv=toTV(pos(e)); pts.push([+tv[0].toFixed(3),+tv[1].toFixed(3)]); pts.sort((a,b)=>a[0]-b[0]); climDraw(); });
  cv.addEventListener('contextmenu',e=>{ e.preventDefault(); const i=near(pos(e));
    if(i>=0){ climPoints().splice(i,1); climDraw(); } });
  climSyncUI(); })();
'''
edit('C1-climate-core',
"""function setWeatherPreset(name){
  const p=WX_PRESETS[name]; if(!p) return;
  window.WX.preset=name;
  window.WX.rainT=p.rain; window.WX.windT=p.wind; window.WX.tempT=p.temp;
  window.WX.humidT=p.humid; window.WX.fogT=p.fog; window.WX.lightning=p.lightning;
}""",
"""function setWeatherPreset(name){
  const p=WX_PRESETS[name]; if(!p) return;
  window.WX.preset=name;
  window.WX.rainT=p.rain; window.WX.windT=p.wind; window.WX.tempT=p.temp;
  window.WX.humidT=p.humid; window.WX.fogT=p.fog; window.WX.lightning=p.lightning;
}""" + C1_BLOCK)

# ---------------------------------------------------------------- C2
edit('C2-stepsim-eval',
"""  { const W=window.WX, k=1-Math.exp(-dt/2.5);
    W.rain+=(W.rainT-W.rain)*k; W.wind+=(W.windT-W.wind)*k; W.temp+=(W.tempT-W.temp)*k;
    W.humid+=(W.humidT-W.humid)*k; W.fog+=(W.fogT-W.fog)*k; }""",
"""  { const W=window.WX, k=1-Math.exp(-dt/2.5);
    /* 186-7: climate curves — when on, the three targets are set from
       the curves BEFORE the lerp; the lerp, the tau and every consumer
       are untouched, and rain/fog stay preset-driven. When off (or the
       data is absent) nothing here runs: the 183 path exactly, the
       zero-toggle control. Sim clock only (DAY.t) — no wall time. */
    const CL=window.__climate;
    if(CL&&CL.on&&CL.points){ const tt=window.DAY.t;
      const ct=climEval(CL.points.temp,tt); if(ct!=null) W.tempT=ct;
      const ch=climEval(CL.points.humid,tt); if(ch!=null) W.humidT=ch;
      const cw=climEval(CL.points.wind,tt); if(cw!=null) W.windT=cw; }
    W.rain+=(W.rainT-W.rain)*k; W.wind+=(W.windT-W.wind)*k; W.temp+=(W.tempT-W.temp)*k;
    W.humid+=(W.humidT-W.humid)*k; W.fog+=(W.fogT-W.fog)*k; }""")

# ---------------------------------------------------------------- C3
edit('C3-currentmap-climate',
"temp:+window.WX.temp.toFixed(1), humid:+window.WX.humid.toFixed(2), fog:+window.WX.fog.toFixed(2)}},",
"temp:+window.WX.temp.toFixed(1), humid:+window.WX.humid.toFixed(2), fog:+window.WX.fog.toFixed(2)}, climate:climSky()}, /* 186-7: sky.climate rides the map (additive; climSky() returns undefined when the world carries no climate data, so an untouched map's sky is byte-identical to before) */")

# ---------------------------------------------------------------- C4
edit('C4-applymap-climate',
"        const wl=document.getElementById('wxLabel'); if(wl) wl.textContent='Weather: '+window.WX.preset.charAt(0).toUpperCase()+window.WX.preset.slice(1);\n      }",
"""        const wl=document.getElementById('wxLabel'); if(wl) wl.textContent='Weather: '+window.WX.preset.charAt(0).toUpperCase()+window.WX.preset.slice(1);
      }
      /* 186-7: sky.climate restores with the sky; a map WITHOUT it
         loads with the climate off and no points — absent = off, the
         weather behaviour identical to a world that never had curves */
      if(m.sky.climate){ const c=m.sky.climate; window.__climate.points={temp:climClean(c.temp), humid:climClean(c.humid), wind:climClean(c.wind)}; window.__climate.on=!!c.on; }
      else { window.__climate.points=null; window.__climate.on=false; }
      climSyncUI();""")

# ---------------------------------------------------------------- C5
edit('C5-wxpanel-climate-html',
'<span id="wxVals" style="display:block;margin-top:5px"></span>',
'''<span id="wxVals" style="display:block;margin-top:5px"></span>
            <span id="wxClimate" style="display:block;margin-top:7px">
              <span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><label style="display:flex;align-items:center;gap:4px"><input type="checkbox" id="climOn"> Climate curves</label><button data-climch="temp" class="primary" style="padding:2px 8px">Temp</button><button data-climch="humid" style="padding:2px 8px">Humid</button><button data-climch="wind" style="padding:2px 8px">Wind</button></span>
              <canvas id="climCv" width="300" height="90" style="display:block;margin-top:5px;background:rgba(10,14,18,.55);border:1px solid var(--line-1);cursor:crosshair" title="Drag points · double-click adds · right-click removes"></canvas>
              <span style="display:flex;gap:4px;margin-top:4px;flex-wrap:wrap"><button data-climprofile="desert" style="padding:2px 8px">Desert day</button><button data-climprofile="coastal" style="padding:2px 8px">Coastal</button><button data-climprofile="greenhouse" style="padding:2px 8px">Greenhouse</button></span>
              <span id="wxClimateNote" style="display:none;margin-top:4px">Climate curves are driving temperature / humidity / wind — she feels these.</span>
            </span>''')

# ---------------------------------------------------------------- W10
# Found by the extended wall gate's round-robin drive (which calls
# secTick2D(t, null) exactly as the scaffold was written): secProps2D
# dereferenced the draw batch unconditionally, so a null batch crashed
# the tick. A props painter with no batch has nothing to paint into —
# the same guard secPaintCrop already carries for its own null case.
edit('W10-secprops2d-null-batch',
"function secProps2D(B){ const defs=secDefs(); if(!defs) return;",
"function secProps2D(B){ if(!B) return; /* 186-7: no draw batch, nothing to paint into (secPaintCrop already guards its own null case) */ const defs=secDefs(); if(!defs) return;")

# ---------------------------------------------------------------- dump
with open(OUT, 'w', encoding='utf-8', newline='') as f:
    f.write(src)
doc = {'source_md5': orig_md5, 'pairs': pairs}
with open(PAIRS, 'w', encoding='utf-8') as f:
    json.dump(doc, f)
out_md5 = hashlib.md5(src.encode('utf-8')).hexdigest()
print('wrote', OUT, 'md5:', out_md5, 'size:', len(src.encode('utf-8')), 'edits:', len(pairs))
