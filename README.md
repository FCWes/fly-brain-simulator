# fly-brain-simulator

Terrarium designed to study neural pathways and how they react to different environments.

**Fly Brain Explorer** is a living simulation of a fruit fly — her brain,
her senses, her body and her world — in a single self-contained HTML file
that runs in a browser. No server, no build step, no dependencies: open
the file and she is alive in her terrarium.

## The idea

She is not puppeteered. Her behaviour is driven by a model of her own
nervous system — a brain readout that reads her actual simulated neural
activity — together with her senses, her body state and her memory. She
sees through her own eyes (the Fly Eye view shows her visual stream,
sampled the way her eye samples it), smells in stereo, feels hunger,
thirst, pain and fatigue, learns from what happens to her, and remembers
it across sessions. The world around her — weather, food, water, a
hunting spider, a house that keeps her safe — reacts and is reacted to.

The point of the terrarium is to study that: how the pathways respond
when the environment changes, and what behaviour emerges when nothing is
scripting it.

## Run it

1. Download the latest build from
   [Releases](https://github.com/FCWes/fly-brain-simulator/releases) —
   one `.html` file.
2. Open it in a modern browser.

That's all. Your maps and her memory save in the browser, with the file.

Current release: **7.36.186** (see [CHANGELOG.md](CHANGELOG.md)).
Checksums for every release are published with the release assets, so a
download can be verified byte-for-byte.

## Repository layout

| Path | What it holds |
|---|---|
| `src/` | How the single-file build is put together (the build itself ships via Releases, never in git) |
| `build/` | The patch-based build system: patcher scripts and the anchored edit pairs each build is assembled from |
| `tools/` | The verification toolkit — headless gate suites (`tools/gates/`), the sim harness they run on (`tools/harness/`), and browser-driven live checks (`tools/live-checks/`) |
| `docs/` | Design documents for the current build line |

## How a build is made

Every build is the previous build plus a set of anchored text patches —
small, reviewable edit pairs applied by a patcher script, never a
rewrite. The full patch record for a build lives in `build/`, so any
shipped build can be reproduced from its predecessor and its patches,
and every change in it can be read as a diff-sized step. Builds are
verified by the gate suites in `tools/` before they ship.

## License

Apache-2.0 — see [LICENSE](LICENSE).
