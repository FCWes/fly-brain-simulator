# The build

Fly Brain Explorer ships as **one self-contained HTML file** — the whole
simulation (world, brain, senses, UI) in a single file with no external
assets. That file is a release artefact: it is published on the
[Releases](https://github.com/FCWes/fly-brain-simulator/releases) page
with its MD5 checksum, and it is deliberately **not** stored in git
history (see `.gitignore`).

## How it is assembled

A build is never written from scratch. Each version is the previous
shipped file plus a set of anchored edit pairs — exact before/after text
fragments — applied by a small patcher script:

```
shipped N-1  +  patches for N  →  shipped N
```

The patchers and pair sets for the current build line live in
[`../build/`](../build/). Because every change is a named pair, a
build's entire difference from its predecessor can be reviewed pair by
pair, and any pair can be reversed to prove the delta is exactly what
was intended — nothing more.

## Verifying a download

Each release publishes the build's MD5 next to the asset. After
downloading, compare:

```
md5sum fly-brain-explorer-7.36.186.html
```

against the checksum in the release notes.
