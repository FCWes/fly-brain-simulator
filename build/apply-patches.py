#!/usr/bin/env python3
"""apply-patches.py — build 185 patch machinery (all batches).

Reads build-185/base-184-pristine.html + build-185/patches-185.json,
asserts each hunk's `find` occurs exactly `find_count` times in the
current text (in order), applies replacements in order, and writes
build-185/fly-brain-explorer-7.36.185.html.

The candidate is ONLY ever produced by this script — never hand-edited —
so replay-from-pristine is structural. The pristine file is never written.
"""
import json, sys, pathlib

HERE = pathlib.Path(__file__).resolve().parent
PRISTINE = HERE / "base-184-pristine.html"
PATCHES = HERE / "patches-185.json"
CANDIDATE = HERE / "fly-brain-explorer-7.36.185.html"


def main():
    text = PRISTINE.read_text(encoding="utf-8")
    hunks = json.loads(PATCHES.read_text(encoding="utf-8"))
    for h in hunks:
        n = text.count(h["find"])
        assert n == h["find_count"], (
            f"hunk {h['id']}: find occurs {n} times, expected {h['find_count']}"
        )
        text = text.replace(h["find"], h["replace"])
        print(f"applied {h['id']} (batch {h['batch']}): find_count={n}")
    CANDIDATE.write_text(text, encoding="utf-8")
    print(f"wrote {CANDIDATE} ({len(text)} chars)")


if __name__ == "__main__":
    sys.exit(main())
