#!/usr/bin/env python3
"""186 batch 6 patcher — §186-8 maps/history/templates + default scene +
§186-9 rehaul. ONE source of truth for the batch's edits (the batches
5/5S pattern): validates every anchor occurs EXACTLY once against the
source (aborts unwritten otherwise), writes the assembled copy, and
dumps pairs.json (base64 old/new) for the PC-side PowerShell applier.

Edits:
  E1  defaultScene() -> the 55-object Coherent Garden; the old body is
      preserved verbatim as garden183Scene().
  E2a currentMap: hd materialised for FACING_TYPES (the §186-9 rehaul
      at the serialiser).
  E2b captureLevelObjects: the same materialisation rule (assay
      captures are the shipped library's other serialised form).
  E3  the 186-8 block after storeMaps: MAPHIST_KEY + history API +
      mapDiff/mapDiffSummary (plain-word fields) + FACING_TYPES +
      REHAUL_NOTES + mapTemplates/mapSetStar/applyTemplate +
      renderMapHistory (cap line verbatim).
  E4  save handler: the previous stored version is appended to history
      before the overwrite.
  E5  renderMapMenu: Templates section at the head of #mapBuiltins.
  E6  saved rows: star toggle + History button + history panel.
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
    n = src.count(old)
    if n != 1:
        print(f'ABORT: edit {name}: anchor occurs {n} times (need exactly 1)')
        sys.exit(1)
    pairs.append({'name': name,
                  'old_b64': base64.b64encode(old.encode('utf-8')).decode(),
                  'new_b64': base64.b64encode(new.encode('utf-8')).decode()})
    print(f'edit {name}: anchor ok ({len(old)} -> {len(new)} chars)')
    return src.replace(old, new, 1)

# ---------------------------------------------------------------- E1
start_anchor = 'function defaultScene(){ return ['
end_anchor = "\n];}"
i = src.index(start_anchor)
j = src.index(end_anchor, i) + len(end_anchor)
old_scene = src[i:j]
assert "mkObj('flyhouse',200,560)" in old_scene and "mkObj('stickypad',1085,905)" in old_scene
garden183 = old_scene.replace('function defaultScene()',
    '/* 186-8: GARDEN (183) — the pre-186 shipped default, preserved\n'
    '   verbatim as a template (SPEC-186 §186-8). Nothing moved. */\n'
    'function garden183Scene()', 1)
new_scene = '''function defaultScene(){ return [
  /* 186-8: THE COHERENT GARDEN — the shipped default (Q1 RULED YES
     2026-11-30; layout table: prep-186/DEFAULT-SCENE-COHERENCE.md).
     Six zones by purpose; the house anchor (200,560) and the fly
     spawn (370,520) are unchanged from 183. The 183 layout itself is
     preserved verbatim as garden183Scene() below. */
  /* ZONE A — HOME: the house, its doorstep bed, and the three placed
     cameras where the house cameras were (§186-9). Interior and Door
     sit at the 185-era derived placements; Yard is repositioned per
     the coherence table (330,470, base height 90), aimed SE at the
     garden centre (520,520) — heading 0.2576, tilt -0.5335. The Door
     tilt sits at the editor's -1.0 clamp floor (F-DOOR: the derived
     -1.1706 is below FIELD_CLAMPS and the clamp is not widened). */
  mkObj('flyhouse',200,560),
  mkObj('flowerbed',325,600), mkObj('flower',325,600),
  mkObj('seccam',262,508,{zb:24,name:'Interior',hd:2.4511,pitch:-0.3679,camFov:58,camRange:320}),
  mkObj('seccam',204,692,{zb:58,name:'Door',hd:-1.5708,pitch:-1.0,camFov:55,camRange:480}),
  mkObj('seccam',330,470,{zb:90,name:'Yard',hd:0.2576,pitch:-0.5335,camFov:50,camRange:1800}),
  /* ZONE B — GATE + GARDEN: the gate on the house-garden axis, three
     beds in an arc with a flower on each, the foods at the beds */
  mkObj('tree',375,455), mkObj('tree',375,600),
  mkObj('streetsign',395,520),
  mkObj('lamp',430,470),
  mkObj('flowerbed',470,520), mkObj('flowerbed',520,500), mkObj('flowerbed',570,520),
  mkObj('flower',470,520), mkObj('flower',520,500), mkObj('flower',570,520),
  mkObj('tree',615,465),
  mkObj('banana',600,505), mkObj('yeast',645,530),
  mkObj('sugar',480,575), mkObj('waterdrop',545,585),
  /* ZONE C — PICNIC + PLAYGROUND: table centred on the fountain axis,
     benches flanking, the speaker at the table, the one bitter under
     the picnic bush (the 183 scene exclusions kept by design) */
  mkObj('picnictable',520,700), mkObj('bench',452,695), mkObj('bench',588,695),
  mkObj('speaker',548,730),
  mkObj('bush',420,725), mkObj('bitter',435,738),
  mkObj('fountain',520,775),
  mkObj('sandbox',430,850), mkObj('swingset',520,838), mkObj('slide',612,850),
  mkObj('seesaw',678,795), mkObj('rock',745,760),
  /* ZONE D — HUNTER SCRUB: the hazard reads before it is reached —
     sign at the approach, web and spider deep inside, the pad at the
     web's SE lip */
  mkObj('streetsign',950,795),
  mkObj('bush',980,862), mkObj('bush',1045,818),
  mkObj('web',1008,842), mkObj('spider',1032,882),
  mkObj('dumpster',1125,878), mkObj('stickypad',1092,905),
  /* ZONE E — BEACH: the cold plate IN the beach cluster (cooler,
     umbrella, towel), the tower watching over it */
  mkObj('streetlight',1250,300),
  mkObj('cooler',1300,215), mkObj('cold',1318,233),
  mkObj('umbrella',1332,242), mkObj('beachtowel',1362,268), mkObj('beachball',1422,300),
  mkObj('lifeguard',1450,180), mkObj('surfboard',1522,230),
  mkObj('watertower',1620,120),
  /* ZONE F — STREET FURNITURE: lamps on the street lines, the hydrant
     on the house's south street near home */
  mkObj('lamp',820,505), mkObj('lamp',1250,505),
  mkObj('mailbox',760,600), mkObj('busstop',1335,600),
  mkObj('lamp',700,905), mkObj('hydrant',330,655)
];}'''
src = edit('E1-default-scene', old_scene, new_scene + '\n' + garden183)

# ---------------------------------------------------------------- E2a
src = edit('E2a-currentMap-hd',
  "if(o.hd!=null)m.hd=o.hd; /* 186-3: full precision",
  "if(o.hd!=null)m.hd=o.hd; else if(FACING_TYPES.has(o.type))m.hd=objHeading(o); /* 186-9 rehaul: a facing type (FACING_TYPES, named in the batch-6 CALL) carries hd in the saved form even when the live object has not materialised one — a legacy h via objHeading; 186-3: full precision")

# ---------------------------------------------------------------- E2b
src = edit('E2b-capture-hd',
  "if(o.shape)m.shape=o.shape; if(o.name)m.name=o.name; if(o.hd!=null)m.hd=o.hd; if(o.palmV)m.palmV=o.palmV;",
  "if(o.shape)m.shape=o.shape; if(o.name)m.name=o.name; if(o.hd!=null)m.hd=o.hd; else if(FACING_TYPES.has(o.type))m.hd=objHeading(o); if(o.palmV)m.palmV=o.palmV;")

# ---------------------------------------------------------------- E3
BLOCK = r'''
/* ============ 186-8: version history, diff, templates, rehaul notes ============ */
const MAPHIST_KEY='flybrain.maphistory.v1';
const MAP_HISTORY_CAP=20; /* SPEC-186 §186-8: the last 20 versions per map */
const FACING_TYPES=new Set([...LEGACY_HD_TYPES,'seccam','flyhouse']); /* 186-9: the types whose serialised form carries hd (named in the batch-6 CALL) */
function mapHistoryAll(){ try{ const h=JSON.parse(localStorage.getItem(MAPHIST_KEY)||'{}'); return (h&&typeof h==='object')?h:{}; }catch(e){ return {}; } }
function storeMapHistory(h){ try{ localStorage.setItem(MAPHIST_KEY, JSON.stringify(h)); }catch(e){} }
function mapHistoryList(name){ const h=mapHistoryAll(); return Array.isArray(h[name])?h[name]:[]; }
function mapAutoNote(prevEntry, map){ const n=(map&&map.objects)?map.objects.length:0; if(!prevEntry) return n+' objects — first saved version';
  const d=mapDiff(prevEntry.map, map); const parts=[];
  if(d.added.length)parts.push(d.added.length+' added'); if(d.removed.length)parts.push(d.removed.length+' removed');
  if(d.moved.length)parts.push(d.moved.length+' moved'); if(d.changed.length)parts.push(d.changed.length+' changed');
  return n+' objects — '+(parts.length?parts.join(', '):'no changes'); }
function mapHistorySave(name, map, note){ const h=mapHistoryAll(); const list=Array.isArray(h[name])?h[name]:[];
  list.push({saved_at:Date.now(), note:(note!=null?String(note):mapAutoNote(list.length?list[list.length-1]:null, map)), map});
  while(list.length>MAP_HISTORY_CAP) list.shift(); h[name]=list; storeMapHistory(h); return list; }
function mapHistoryDelete(name, idx){ const h=mapHistoryAll(); const list=Array.isArray(h[name])?h[name]:[]; list.splice(idx,1); h[name]=list; storeMapHistory(h); }
const DIFF_FIELD_WORDS={x:'position x',y:'position y',zb:'base height',w:'width',h:'height',ht:'height',s:'size',hd:'heading',pitch:'tilt',camFov:'field of view',camRange:'range',roofMode:'roof mode',roofColor:'roof colour',wallColor:'wall colour',shape:'shape',name:'name',mat:'material',palmV:'palm variant',hs:'house style'};
function diffFieldWord(f){ return DIFF_FIELD_WORDS[f]||f.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase(); }
function mapDiff(a, b){ const A=(a&&a.objects)||[], B=(b&&b.objects)||[];
  const key=o=>o.type+'|'+(o.name||'');
  const pool=new Map(); A.forEach((o,i)=>{ const k=key(o); if(!pool.has(k))pool.set(k,[]); pool.get(k).push(i); });
  const used=new Set(), added=[], moved=[], changed=[];
  for(const o of B){ const q=pool.get(key(o)); let ai=-1; if(q){ while(q.length&&used.has(q[0]))q.shift(); if(q.length)ai=q[0]; }
    if(ai<0){ added.push(o); continue; } used.add(ai); const p=A[ai];
    const dx=(o.x||0)-(p.x||0), dy=(o.y||0)-(p.y||0);
    if(Math.hypot(dx,dy)>1){ moved.push({type:o.type,name:o.name||'',dx,dy}); continue; }
    const fields=[]; const keys=new Set([...Object.keys(p),...Object.keys(o)]);
    for(const f of keys){ if(f==='type'||f==='name'||f==='x'||f==='y')continue; if(JSON.stringify(p[f])!==JSON.stringify(o[f]))fields.push(f); }
    if(fields.length)changed.push({type:o.type,name:o.name||'',fields}); }
  const removed=A.filter((o,i)=>!used.has(i));
  return {added, removed, moved, changed}; }
function mapDiffSummary(d){ const parts=[];
  if(d.added.length)parts.push(d.added.length+' added'); if(d.removed.length)parts.push(d.removed.length+' removed');
  if(d.moved.length)parts.push(d.moved.length+' moved');
  for(const c of d.changed)parts.push((c.name?c.name+' ':'')+c.type+' changed: '+c.fields.map(diffFieldWord).join(', '));
  return parts.length?parts.join(' · '):'no changes'; }
/* §186-9 migration notes — one per shipped-library entry. The Coherent
   Garden line is §186-9's own sentence; the F-DOOR sentence and the
   F-181 parenthetical ride with it per the batch-6 CALL dispositions. */
const REHAUL_NOTES={
 'Coherent Garden':'cameras placed where the house cameras were; nothing else moved. The Door camera\u2019s tilt sits at the editor\u2019s limit; its view is the closest the placed camera can hold. (The 181-era Door camera sat lower \u2014 base height 76, aim 86 \u2014 than the 185-era values this library carries: base height 84, aim 99.)',
 'Garden (183)':'This is the pre-186 default garden, preserved as a template; the shipped default is now the Coherent Garden. Nothing moved.',
 'City':'headings written in the new field; nothing else moved.',
 'Empty':'headings written in the new field; nothing else moved.'};
Object.keys(ASSAYS).forEach(id=>{ REHAUL_NOTES[id]='headings written in the new field; nothing else moved.'; });
function mapTemplates(){ const out=[{name:'Coherent Garden',builtin:'default'},{name:'Garden (183)',builtin:'garden183'},{name:'City',builtin:'city'},{name:'Empty',builtin:'empty'}];
  const maps=savedMaps(); for(const nm of Object.keys(maps)) if(maps[nm]&&maps[nm].star) out.push({name:nm,builtin:null,starred:true});
  return out; }
function mapSetStar(name, on){ const maps=savedMaps(); if(!maps[name])return; if(on)maps[name].star=true; else delete maps[name].star; storeMaps(maps); }
function applyTemplate(t){ if(!t)return;
  if(t.builtin==='default'){ resetScene(); note('Template: Coherent Garden (the shipped default)'); }
  else if(t.builtin==='garden183'){ OBJS=garden183Scene(); afterSceneLoad('Garden (183)'); }
  else if(t.builtin==='city'){ OBJS=cityScene(); afterSceneLoad('City'); }
  else if(t.builtin==='empty'){ OBJS=[]; afterSceneLoad('Empty'); }
  else { const m=savedMaps()[t.name]; if(m)applyMap(m); } }
function renderMapHistory(panel, name){ panel.innerHTML='';
  const cap=document.createElement('div'); cap.className='hint'; cap.textContent='History keeps the last 20 versions per map — oldest dropped.'; panel.appendChild(cap);
  const list=mapHistoryList(name);
  if(!list.length){ const e=document.createElement('div'); e.className='hint'; e.textContent='No earlier versions yet — history starts with the next save over this map.'; panel.appendChild(e); return; }
  list.slice().reverse().forEach((en,ri)=>{ const idx=list.length-1-ri;
    const row=document.createElement('div'); row.className='maprow';
    const tx=document.createElement('span'); tx.className='grow'; tx.textContent=new Date(en.saved_at).toLocaleString()+' — '+(en.note||''); row.appendChild(tx);
    const rb=document.createElement('button'); rb.textContent='Restore'; rb.addEventListener('click',()=>{ applyMap(en.map); }); row.appendChild(rb);
    const dfb=document.createElement('button'); dfb.textContent='Diff vs current'; dfb.addEventListener('click',()=>{ const d=mapDiff(en.map, currentMap(name)); note('Since that version: '+mapDiffSummary(d)); }); row.appendChild(dfb);
    const del=document.createElement('button'); del.textContent='✕'; del.title='Delete this history entry'; del.addEventListener('click',()=>{ mapHistoryDelete(name, idx); renderMapHistory(panel, name); }); row.appendChild(del);
    panel.appendChild(row); }); }
'''
src = edit('E3-186-8-block',
  "function storeMaps(m){ try{ localStorage.setItem(MAPS_KEY, JSON.stringify(m)); }catch(e){} }",
  "function storeMaps(m){ try{ localStorage.setItem(MAPS_KEY, JSON.stringify(m)); }catch(e){} }" + BLOCK)

# ---------------------------------------------------------------- E4
src = edit('E4-save-history',
  "const maps=savedMaps(); maps[nm]=currentMap(nm); storeMaps(maps); inp.value='';",
  "const maps=savedMaps(); const prevStored=maps[nm]; maps[nm]=currentMap(nm); storeMaps(maps); if(prevStored) mapHistorySave(nm, prevStored); inp.value='';")

# ---------------------------------------------------------------- E5
src = edit('E5-templates-section',
  "const bi=document.getElementById('mapBuiltins'); bi.innerHTML='';",
  """const bi=document.getElementById('mapBuiltins'); bi.innerHTML='';
  const tplHead=document.createElement('div'); tplHead.className='secttl'; tplHead.textContent='Templates'; bi.appendChild(tplHead);
  const tgrid=document.createElement('div'); tgrid.className='mapgrid';
  for(const t of mapTemplates()){ const card=document.createElement('button'); card.className='mapcard';
    const cb=document.createElement('b'); cb.textContent=t.name; const cs=document.createElement('span'); cs.textContent=t.starred?'starred map':'built-in template';
    card.appendChild(cb); card.appendChild(cs); card.addEventListener('click',()=>{ applyTemplate(t); renderMapMenu(); }); tgrid.appendChild(card); }
  bi.appendChild(tgrid);""")

# ---------------------------------------------------------------- E6
src = edit('E6-saved-row-star-history',
  "row.appendChild(cv); row.appendChild(mn); row.appendChild(lb); row.appendChild(xb); row.appendChild(db); sv.appendChild(row); });",
  """const stb=document.createElement('button'); stb.textContent=m.star?'\\u2605':'\\u2606'; stb.title='Star as a template (the star rides inside this map entry)';
    stb.addEventListener('click',()=>{ mapSetStar(nm, !(savedMaps()[nm]||{}).star); renderMapMenu(); });
    const hb=document.createElement('button'); hb.textContent='History'; hb.title='Version history for this map';
    const panel=document.createElement('div'); panel.className='histpanel'; panel.style.display='none';
    hb.addEventListener('click',()=>{ if(panel.style.display==='none'){ renderMapHistory(panel,nm); panel.style.display=''; } else panel.style.display='none'; });
    row.appendChild(cv); row.appendChild(mn); row.appendChild(lb); row.appendChild(xb); row.appendChild(stb); row.appendChild(hb); row.appendChild(db); sv.appendChild(row); sv.appendChild(panel); });""")

with open(OUT, 'w', encoding='utf-8', newline='') as f:
    f.write(src)
out_bytes = src.encode('utf-8')
print('assembled md5:', hashlib.md5(out_bytes).hexdigest(), 'size:', len(out_bytes),
      'delta:', len(out_bytes) - len(src.encode('utf-8')) if False else '')
with open(PAIRS, 'w', encoding='utf-8') as f:
    json.dump({'source_md5': orig_md5, 'pairs': pairs}, f, indent=1)
print('pairs dumped:', len(pairs))
