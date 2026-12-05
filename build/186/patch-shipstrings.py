#!/usr/bin/env python3
"""186 SHIP STRING FIX patcher — F2 prose pair only.

Reads the pristine base, applies exactly 2 anchored replacements
(exactly-once each, abort on any deviation), writes the new candidate.
Pairs are dumped to pairs.json alongside for the downstream delta audit.
"""
import hashlib, json, sys

BASE = "ship-scratch/pristine-634ad986.html"
OUT = "ship-scratch/candidate-new.html"
EXPECT_BASE_MD5 = "634ad9868a34f8640bb49daabea4e086"

PAIRS = [
    {
        "site": "button title (defSceneBtn)",
        "old": 'title="Load the default 28-object scene"',
        "new": 'title="Load the default 55-object scene"',
    },
    {
        "site": "doc-sim prose (Reset sentence)",
        "old": "Reset restores the default 28-object layout.",
        "new": "Reset restores the default 55-object layout.",
    },
]

data = open(BASE, "rb").read()
md5 = hashlib.md5(data).hexdigest()
if md5 != EXPECT_BASE_MD5:
    sys.exit(f"ABORT: base MD5 {md5} != expected {EXPECT_BASE_MD5}")
text = data.decode("utf-8")

for p in PAIRS:
    n = text.count(p["old"])
    if n != 1:
        sys.exit(f"ABORT: anchor for {p['site']} occurs {n} times (expected exactly 1): {p['old']!r}")
    text = text.replace(p["old"], p["new"])

out = text.encode("utf-8")
open(OUT, "wb").write(out)
new_md5 = hashlib.md5(out).hexdigest()
with open("ship-scratch/pairs.json", "w") as f:
    json.dump({"base_md5": md5, "new_md5": new_md5, "pairs": PAIRS}, f, indent=2)
print(f"base {md5} ({len(data)} B) -> new {new_md5} ({len(out)} B), delta {len(out)-len(data):+d} B, 2 sites")
