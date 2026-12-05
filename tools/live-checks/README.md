# checks-mine — Muse's personal D67 acceptance rig

README placed 2026-12-04 by the Library fix pass (LF-C7, resolving
finding LA-C7 of build-186/LIBRARY-AUDIT-CODE.md). Before this file,
the rig that carries the author's acceptance standard had no shelf card.

## What this is

A CDP-driven headless-Chromium rig (Node, global WebSocket, no
Playwright dependency at runtime beyond the cached chromium shell)
that boots the real build file and measures what a viewer actually
sees: camera feed pixels and Fly Eye presented pixels (#eyecv),
including under Reduced motion. This is the **D67 acceptance**
instrument — the personal re-check layer that sits above the headless
gate suites, because the author's live verdict outranks headless proof.

## Files

| File | Role |
|---|---|
| `cdp-lib.mjs` | The driver library: launches the cached chromium headless shell on port 9333, exposes `launch(url)` / session `evaluate` / `sleep`. Every check imports it. |
| `boot-test.mjs` | Boot smoke: polls for canvases + rendered size, reports boot state. First thing to run when a build won't load. |
| `d67-check.mjs` | The original full D67 check (v1): boots, waits for ≥8 canvases, samples camera feeds + Fly Eye at Full motion. |
| `d67-check2.mjs` | v2 iteration of the full check (UI-click helpers reworked). Superseded by v3/v4 for reduced-motion work; kept for provenance. |
| `d67-check3-reduced.mjs` | Reduced-motion stills: sets motion to Reduced, captures the eye at t0/t30 (see reduced-eye-t0/t30.png, reduced-run.log). Proved the frame was *live* but could not prove it *updated*. |
| **`d67-check4-reduced-move.mjs`** | **CANONICAL for the reduced-motion acceptance.** Sets Reduced, verifies the fly actually moves, and compares presented eye pixels across the movement window. This is the variant whose FAIL (Dec 4 daytime: eye pixel-identical across 45 s of verified movement) drove the 186 fix batch, and whose PASS on the fixed bytes (eye hash changed across 45 s, lit frame) the fix-batch re-check and the ship spot re-check (Dec 4 ~23:26 EST) rest on. |

Canonical determination (fix-pass evidence): v4 is the only variant
that drives movement under Reduced and hash-compares the presented
frame across it — the exact form of both the FAIL measurement and the
ship-deciding PASS. The other variants are earlier iterations of the
same check, kept, not deleted (retrievability rule).

## Running it (per build)

Every variant hard-points `FILE` at
`build-186/fly-brain-explorer-7.36.186.html` (line 3). **Re-aim that
line at the new build's candidate before running against any other
build** — an un-re-aimed run measures 186 forever. Then:

```
node boot-test.mjs            # boot smoke
node d67-check.mjs            # full check, Full motion
node d67-check4-reduced-move.mjs   # reduced-motion acceptance (canonical)
```

Outputs (screenshots, logs) land in this folder by default
(cdp-lib's OUT = this directory, or argv[2]).

## Standing

For any build touching the eye path, the presented-frame standard
also applies headlessly: build-186/PROBE-FIXBATCH-PRESENTED-FRAME.mjs
is filed as a standing gate instrument in queues/GATES-PROOF.md
(Library fix pass, 2026-12-04). This rig is its live-browser sibling:
same claim (presented pixels), real Chromium.
