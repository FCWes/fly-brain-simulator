# CANONICAL GATE SET — build 186 (prep-186/gates/)

Placed 2026-12-04 by the Library fix pass (LF-C2, resolving finding
LA-C3 of build-186/LIBRARY-AUDIT-CODE.md).

**The eight check-186-*.js files in THIS folder are the canonical 186
gate instruments** — the exact bytes the final 186 verifications ran
(audit LA-C12, verified). Any copy of a check-186 gate found anywhere
else (build-186/*scratch*/, prep-186/staged-stickypad/, PC-lane
mirrors) is a working copy, NOT canonical: scratch copies under
build-186/ now carry a STALE-NOT-CANONICAL banner line; if a copy has
no banner and is not in this folder, treat it as unverified until its
MD5 matches the table below.

| Instrument | Asserts | MD5 (full) | mtime (EST) |
|---|---|---|---|
| check-186-axes.js | §186-2 editor axes + §186-5 clamp-table/setter parity | e98f164f33e286a3e134ff5a589aa501 | 2026-12-03 21:54 |
| check-186-cameras.js | §186-1 placeable seccams + §FINAL sense-exclusion | 63742a9c87e8404b473d51c4462071ed | 2026-12-04 00:21 |
| check-186-climate.js | §186-7 climate curves (default-off) | 95585501959fb8c18db9ed62bd62bb44 | 2026-12-04 04:54 |
| check-186-editor.js | §186-4 editor expansion + B-8/B-10 | 21d4c52a7ec0e9bd70ca1e07cd16f5 | 2026-12-02 22:25 |
| check-186-maps.js | §186-8 maps/templates/history/diff + §186-5 presets + §186-9 rehaul battery | 9d9caeedc5c74e7a00a233b3d4bd2448 | 2026-12-04 03:58 |
| check-186-rotation.js | §186-3 heading rotation, every object type | 2da0a531472ffdcf647b32615760176e | 2026-12-03 23:13 |
| check-186-stickypad.js | stickypad disc port | c2a47e413b05cdee2d8aebbe3117e11c | 2026-12-03 23:41 |
| check-186-wall.js | §186-6 camera wall (round-robin, zones, clips) | 362a82a532f38dff0cf09c403e42ec2f | 2026-12-04 06:29 |

Baselines in this folder: baseline-trace-185.json (rotation sense
digest) · baseline-wx-185.json (48 pts, climate) — produced by
build-186/produce-stage0-baselines.js from shipped 185 bytes.

The candidate copy in this folder (fly-brain-explorer-7.36.186.html)
is the SHIPPED 186 bytes, MD5 1444585ecce087bfc07b7bf9afd6f94b —
the gates resolve their target as the sibling file of this name.
