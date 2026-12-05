# Build system — patch records

Each build is assembled from its predecessor by anchored edit pairs
(exact before/after fragments). This folder is the patch record for the
7.36 build line.

## 7.36.185

- `apply-patches.py` — the applier: reads a patch set, applies every
  pair exactly once, and aborts rather than guessing if an anchor does
  not match.
- `patches-185.json` — the complete 185 patch set (148 hunks) over
  shipped 184.

## 7.36.186

Per-batch patchers and pair sets under `186/`:

- `patch-batch5.py` + `pairs-batch5.json`
- `patch-batch5s.py` + `pairs-batch5s.json` (a one-disc fix, landed as
  its own mini-batch)
- `patch-batch6.py` + `pairs-batch6.json`
- `patch-batch7.py` + `pairs-batch7.json`
- `patch-fixbatch.py` + `pairs-fixbatch.json`
- `patch-shipstrings.py` + `pairs-shipstrings.json`
- `patches-186-partial.json` — an archive of the surviving pair sets,
  embedded verbatim.

One honest gap: the 186 shade batch and batches 1–4 were assembled
before the archive rule existed, and their patchers do not survive.
Those batches are documented by their patch reports and verification
results, not by replayable pairs. From 187 on, the landing rule is that
no batch counts as landed without its patcher, its pairs and a pristine
base archived at landing time.
