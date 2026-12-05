# Verification tools

Nothing ships on a feeling. Three layers check every build:

## `gates/` — headless gate suites

Node check suites (`check-186-*.js`) that boot the simulation in the
harness and assert behaviour: camera rules, editor rules, map handling,
rotation, climate, the camera wall, and more. Each suite prints a
pass/fail count; a build must sit at its standing pattern before it can
ship. `INDEX-CANONICAL-GATES.md` names which copies are canonical.

The gates load the sim through `harness/` (`runner.js`, `load-sim.js`,
`scenarios.js`), which extracts and runs the simulation core from a
build file in a VM — the same code the browser runs, driven headlessly.

## `live-checks/` — browser-driven acceptance checks

The camera and Fly Eye acceptance rig. These drive a real Chromium over
CDP and look at what a player would actually see — live feeds, the
reduced-motion Fly Eye, the security panel — because some failures only
exist in a real browser session.

They need two environment variables:

- `BUILD_FILE` — a `file://` URL of a downloaded release build
- `CHROME_PATH` — path to a Chromium headless-shell binary

```
BUILD_FILE=file:///path/to/fly-brain-explorer-7.36.186.html \
CHROME_PATH=/path/to/chrome-headless-shell \
node live-checks/d67-check4-reduced-move.mjs
```

See `live-checks/README.md` for what each check asserts.
