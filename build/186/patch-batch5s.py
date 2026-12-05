#!/usr/bin/env python3
# 186 mini-batch 5S patcher — Terra's stickypad disc hunk
# (prep-186/STICKYPAD-DISC-LANDING-STAGED.md; ruling the design record).
# Anchor-checked: every edit must match EXACTLY once or the patch aborts
# unwritten. Usage: patch-batch5s.py <source.html> <output.html> <pairs.json>
# Writes with newline='' (byte-neutral; the batch-5 CRLF lesson).
import sys, json, base64

src_path, out_path, pairs_path = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(src_path, encoding='utf-8', newline='').read()
edits = []
def E(name, old, new): edits.append((name, old, new))

# ---------- E-a: DELETE the "stickypad" entry from BOX_TABLE ----------
# The previous entry's closing ` },` becomes the final ` }` (staging doc,
# net effect). Old text extracted from the candidate bytes and verified
# against the staged copy's result region before this patcher was run.
E('Ea-boxtable-stickypad-out',
""" },
 "stickypad": {
  "box": [
   "o.x-40*s",
   "o.y-40*s",
   "0",
   "o.x+40*s",
   "o.y+40*s",
   "3"
  ],
  "color": "#a87f2e"
 }""",
""" }""")

# ---------- E-b: ADD the disc branch after the web branch ----------
WEB = """    else if(o.type==='web'){ addPrim(2,[o.x,o.y,WEB.Z,(typeOf(o).r||64)*(o.s||1),0,0],'#cbd5e1',true,1.12); }"""
E('Eb-encodeobjinto-stickypad-disc',
WEB,
WEB + """
    else if(o.type==='stickypad'){ addPrim(2,[o.x,o.y,3,(typeOf(o).r||80)*(o.s||1),0,0],'#a87f2e',true,1); }""")

out = src
for name, old, new in edits:
    n = out.count(old)
    if n != 1:
        print(f'ABORT {name}: anchor matched {n} times (expected exactly 1); nothing written')
        sys.exit(1)
    out = out.replace(old, new)
    print(f'ok {name}')

with open(out_path, 'w', encoding='utf-8', newline='') as f:
    f.write(out)

pairs = [{'name': name,
          'old': base64.b64encode(old.encode('utf-8')).decode('ascii'),
          'new': base64.b64encode(new.encode('utf-8')).decode('ascii')}
         for name, old, new in edits]
with open(pairs_path, 'w', encoding='utf-8') as f:
    json.dump(pairs, f, indent=1)
print(f'APPLIED {len(edits)} edits -> {out_path}; pairs -> {pairs_path}')
