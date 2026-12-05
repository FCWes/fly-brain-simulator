#!/usr/bin/env python3
"""186 FIX BATCH patcher — the author's order "fix it" (2026-12-04 20:27 EST).
Exactly two fixes on the final 186 candidate (source MD5 pinned below):

  FIX 1 — reduced-motion Fly Eye frozen after one frame. Mechanism (proven
  by presented-frame probes, fix-scratch/diag-eye*.mjs): the batch-4
  re-seed gate reads SIMNOW only, so whenever sim time crawls relative to
  the viewer's clock (throttled/backgrounded tab, loaded machine — rAF
  frames clamp dt at 0.05, so a few-fps tab runs sim time at a fraction
  of wall speed) the held frame can stick for an unbounded WALL-clock
  stretch while she keeps moving; Full motion has no time gate (the
  integrator blends every paint), which is why only Reduced froze.
  The fix adds a presentation-only wall stamp (seedW): re-seed when
  1 s of SIM time OR 1 s of WALL time has passed since the last seed,
  whichever comes first. Her senses never read the wall stamp (the M4
  rule protects sensed time; this is presentation state only, like the
  pulses' performance.now stamps). Cadence stays a slow ~1 Hz refresh,
  never an alternation; eyePaused still returns before the branch.

  FIX 2 — version labels. The five bare 7.36.185 build stamps become
  7.36.186: fsStrip fs-ver span · Documentation header · footer ·
  experiment export version · __SIMRULES version. The 66 historical
  occurrences (63 "v7.36.185" provenance comments + 3 comment-history
  references) are NOT touched — they attribute past work to the 185
  build and none presents itself as the running build's label.

ONE source of truth (batches 5-7 pattern): every anchor must occur
EXACTLY once; abort unwritten on any miss; pairs.json (base64 old/new)
dumped for the PC-side PowerShell applier; raw byte write, newline=''.
"""
import base64, hashlib, json, sys

SRC = sys.argv[1]
OUT = sys.argv[2]
PAIRS = sys.argv[3]
EXPECT_SRC_MD5 = '15a86963bee64741e028d6e0ce6cbda8'

with open(SRC, 'r', encoding='utf-8', newline='') as f:
    src = f.read()
orig_md5 = hashlib.md5(src.encode('utf-8')).hexdigest()
print('source md5:', orig_md5, 'size:', len(src.encode('utf-8')))
if orig_md5 != EXPECT_SRC_MD5:
    print('ABORT: source MD5 != pinned base', EXPECT_SRC_MD5)
    sys.exit(1)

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

# ---------------------------------------------------------------- FIX 1
edit('F1a-eye-soft-seedw-field',
"const EYE_SOFT={init:false,l:null,r:null,seedT:-9,seeded:false};",
"const EYE_SOFT={init:false,l:null,r:null,seedT:-9,seedW:-9,seeded:false};")

edit('F1b-eye-soft-init-wallstamp',
"  if(!EYE_SOFT.init){ EYE_SOFT.l.set(P.dispL); EYE_SOFT.r.set(P.dispR); EYE_SOFT.init=true; EYE_SOFT.seedT=(typeof SIMNOW==='number')?SIMNOW:0; EYE_SOFT.seeded=eyeFrameAny(P); return EYE_SOFT; }",
"  if(!EYE_SOFT.init){ EYE_SOFT.l.set(P.dispL); EYE_SOFT.r.set(P.dispR); EYE_SOFT.init=true; EYE_SOFT.seedT=(typeof SIMNOW==='number')?SIMNOW:0; EYE_SOFT.seedW=performance.now()/1000; EYE_SOFT.seeded=eyeFrameAny(P); return EYE_SOFT; }")

edit('F1c-eye-soft-comment',
"(1 s of sim time) — a slow refresh, not an alternation, so the",
"(1 s of sim time, or 1 s of wall time, whichever comes first —\n"
"       186 fix batch: the sim-time gate alone starved whenever sim time\n"
"       crawled relative to the viewer's clock (a throttled or loaded tab\n"
"       runs SIMNOW at a fraction of wall speed, so one frame could stick\n"
"       for an unbounded wall-clock stretch while she kept moving; the\n"
"       wall stamp is presentation-only and her senses never read it) —\n"
"       a slow refresh, not an alternation, so the")

edit('F1d-eye-soft-dual-clock-gate',
"    const now=(typeof SIMNOW==='number')?SIMNOW:0;\n"
"    if(!EYE_SOFT.seeded||now-EYE_SOFT.seedT>=1){ EYE_SOFT.l.set(P.dispL); EYE_SOFT.r.set(P.dispR); EYE_SOFT.seedT=now; if(eyeFrameAny(P)) EYE_SOFT.seeded=true; }",
"    const now=(typeof SIMNOW==='number')?SIMNOW:0, nowW=performance.now()/1000;\n"
"    if(!EYE_SOFT.seeded||now-EYE_SOFT.seedT>=1||nowW-EYE_SOFT.seedW>=1){ EYE_SOFT.l.set(P.dispL); EYE_SOFT.r.set(P.dispR); EYE_SOFT.seedT=now; EYE_SOFT.seedW=nowW; if(eyeFrameAny(P)) EYE_SOFT.seeded=true; }")

# ---------------------------------------------------------------- FIX 2
edit('F2a-fsstrip-version',
'<span class="fs-ver">7.36.185</span>',
'<span class="fs-ver">7.36.186</span>')

edit('F2b-docs-header-version',
'<p>Version 7.36.185 · One self-contained HTML file:',
'<p>Version 7.36.186 · One self-contained HTML file:')

edit('F2c-footer-version',
'Fly Brain Explorer 7.36.185 · Data: FlyWire FAFB v783',
'Fly Brain Explorer 7.36.186 · Data: FlyWire FAFB v783')

edit('F2d-export-version',
"return {app:'Fly Brain Explorer', version:'7.36.185', exported_at:",
"return {app:'Fly Brain Explorer', version:'7.36.186', exported_at:")

edit('F2e-simrules-version',
"stats:srStats, version:'7.36.185'};",
"stats:srStats, version:'7.36.186'};")

# ---------------------------------------------------------------- write
out_bytes = src.encode('utf-8')
with open(OUT, 'w', encoding='utf-8', newline='') as f:
    f.write(src)
print('produced md5:', hashlib.md5(out_bytes).hexdigest(), 'size:', len(out_bytes))
with open(PAIRS, 'w', encoding='utf-8') as f:
    json.dump({'source_md5': orig_md5, 'pairs': pairs}, f)
print('pairs dumped:', len(pairs))
