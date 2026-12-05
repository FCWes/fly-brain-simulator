# Changelog

All notable changes to Fly Brain Explorer, newest first. Builds are
single-file releases — see the Releases page for downloads and
checksums.

## 7.36.186 — December 4, 2026

The garden update. Your world gets a garden that makes sense, cameras you place yourself, a proper camera wall, weather you can shape — and an editor that finally lets you build with more than one object at a time.

---

### Highlights

- **A garden with a logic to it.** The default world is now the Coherent Garden — 55 objects placed in zones that read at a glance: house, garden, water, and wild edges where they belong.
- **Cameras are yours now.** Security cameras are no longer bolted to the house. Place one anywhere, aim it, give it the view you want — it behaves like any other object in the world.
- **The camera wall.** Watch up to nine feeds at once on one wall, with motion zones that notice movement for you and keep short clips of what happened.
- **Weather, shaped by hand.** Draw the day's temperature, humidity and wind as curves and the world follows them. Off by default — the classic weather is untouched until you say so.

### New

- **Camera wall** — 1, 4 or 9 tiles sharing one feed, motion zones with an event list, and event clips (kept in memory only, up to 12 — the panel tells you plainly).
- **Climate curves** — a small editor for the day's weather, with starter profiles you can fill in and adjust.
- **Map history** — every save keeps the previous version, up to 20 per map. Restore an older version, or diff it against the current one and see what changed, in plain words.
- **Templates row** — start from the Coherent Garden, the classic 183 garden, the City, an empty world, or your own starred maps.
- **Outliner** — a list of everything in the scene, grouped and filterable, with a live count.
- **Multi-select editing** — click, Shift-click, Ctrl+A, Esc. Move, rotate and scale whole groups at once, with a proper gizmo.
- **Editor undo** — Ctrl+Z / Ctrl+Shift+Z for your edits, up to 100 deep. It only ever touches the editor — never her state or her memory.

### Fly and world changes

- **Every object can turn.** Heading rotation now works for every object type, not just some.
- **Right-click moving follows the ground properly** — X and Z across the ground, Y for height.
- **The stickypad is a disc.** It used to sense like a box; it now senses like the round pad it looks like.
- **Shade is honest.** Inside the house now reads darker than the doorway, and the doorway darker than open sky, at every hour.

### Fly Eye and cameras

- **The Fly Eye stays live under reduced motion.** It refreshes gently, about once a second — the same information, presented still-safe.
- **Dead feeds say so.** A camera with no picture shows a labelled NO SIGNAL instead of a silent black rectangle.
- **Camera views remember their aim.** Placed cameras keep their heading, tilt and zoom settings as real properties you can edit.

### Small things

- Map saves note what changed ("3 objects — 2 added") so history reads like a diary, not a dump.
- The version label finally says 7.36.186 everywhere you can see it.
- Old saved maps from previous updates load fine — cameras from newer versions are simply skipped by older builds, no crashes.

### Bug fixes

- Fixed a crash when a camera's drawing batch came back empty.
- Fixed the Fly Eye freezing on its first frame for reduced-motion viewers on slow or backgrounded tabs.

### Known issues

- **She's a touch heavier to run.** This update costs roughly 3–5% more per step than 185 — the cameras, wall and climate checks are real work. Being watched; optimisation lands in a later build.
- **The Door view sits a little high.** One classic camera view is placed at the steepest allowed tilt rather than its exact original angle — the difference is small and bounded, and the exact angle is a 187 item.
- **Garden dressing overlaps in places.** A few garden objects sit into each other slightly where the garden design places them against walls and edges. Cosmetic; a placement pass is a 187 item.
- **Selection rings, not glow.** In the 3D view, selected objects are ringed rather than glowing — the glow needs per-object materials, which is a 187 item.
- **A fast-struggling fly still can't drown.** A fly pinned at full commanded speed in water stays alive, as before — the full air model is ruled for 191, not this build.

### On the horizon

Nothing here is promised — the next build's scope is set when this one ships.

---

## 7.36.185 — December 1, 2026

The safe house becomes truly safe, every fly in the world gets Fly 1's full senses, and the Fly Eye gets gentler on yours. Plus a stack of new lab panels, a solid speed boost, and a long tail of small fixes.

---

### Highlights

- **The safe house is safe now.** She cannot die of thirst at her own feeder anymore — food and water credit is guaranteed on every visit.
- **Every fly senses like Fly 1.** NPC flies now get her full sense set — rustle, smell in stereo, humidity, rain, wind, warmth — no more second-class flies.
- **Faster.** Steps run about 14% quicker in a quiet scene and about 35% quicker under load, versus the same test on 183.
- **One sampler, the fast one.** The Rust/WASM vision sampler is now the only sampler. The old JavaScript path is gone, not kept as a backup.

### New

- **Brain Lab notes** — jot and keep notes alongside the lab.
- **Cockpit annunciator** — a proper warning-light panel for her state.
- **House-condition panel** — the house's food, water and weather at a glance.
- **Session replay timeline** — scrub back through a session.
- **Hunter-mind overlay** — see the spider's hunt the way it tracks her.
- **Readout training dashboard** — watch the brain readout learn.
- **Speech and log explorer** — dig through what she "said" and did.
- **Eye channel traces** — her visual channels, drawn as signals.
- **Anatomy IDs** — body parts carry their proper anatomical names.

### Fly and world changes

- **Hand-feeding got honest.** Offer-food now refuses food she finds innately bitter, Offer-drink refuses when she's full, and force-feeding credits the food's real digestion quality instead of a flat value.
- **A thirsty fly in crisis goes home.** When sleep or stress runs high, the old water gate no longer strands her away from the house.
- **Wing-song behaves.** Dead and grounded flies no longer sing, and song now fades with distance.
- **The spider's signal is named right.** What she senses is the loom — labelled "proximity — spider" for now — and her own movement no longer scares her.
- **The spider's eye matches her senses.** Its detection sphere now spans the same range she can sense it at.
- **Two houses are equal.** Smell, feeders, the scent road and the water droplet all work in the second house too, not just the first.

### Fly Eye and cameras

- **Flash comfort.** At every eye-speed setting, flashes are softened to at most 3 in a row and 3 per second — presentation only; what she senses is unchanged.
- **Pause eye.** A new control pauses the Fly Eye view.
- **Reduced motion is respected.** If your system asks for reduced motion, the eye view holds a still frame instead of strobing.
- **Body-cam stays put.** The free camera no longer drags the body-cam's eye toward the fly — the view sits exactly where her head is.

### Small things

- The Keys legend now shows the **R/F altitude** row.
- The pain legend and Health row only list what's actually in the scene — no phantom pains.
- A certain mood now honestly reads as **boldness**.
- The encyclopedia's droplet entry explains the safe-house ruling.
- "Health returns when she is fed and watered" — the Health row says it plainly.
- The camera panel names its first house properly, and replays are labelled **REPLAY — not live**.

### Bug fixes

- Drowning deaths are now recorded as **drowned**, not starvation.
- Being fed no longer cancels out drowning — repair doesn't erase the drain.
- Fixed a terrain-brush crash (the L8898 TypeError).
- The eye's sample cache no longer confuses itself when its timer resets.
- Removed five dead test hooks and other leftover wiring under the floorboards.

### Known issues

- **Security cameras can show black in this build.** Found on the live look; the camera overhaul is in 186.
- **Fly Eye can stay black under reduced motion.** Cause found December 2: the held frame can be a dark one. A fix is bound for 186.
- **House shade reads backwards** — inside the flyhouse measures brighter than open ground. Ruled a defect; the fix headlines 186.
- **She may walk past the droplet.** Under the brain readout she doesn't yet treat the droplet as a drink action. Under investigation — the safe-house guarantee above covers her at home in the meantime.
- **Body-cam feel is still rough.** Seeing through her head at some angles and a clunky ride are known; the full body pass comes after build 195.
- **Drowning still runs fast.** The in-sim drowning clock is far shorter than a real fly's roughly 12-hour submerged survival. Interim labels are correct; the full air model lands in 191.

---

---

## 7.36.184 — November 30, 2026

The correctness update — and the first build of the overhaul programme. Her world becomes deterministic, her memory becomes something that keeps, and the Brain Lab is sealed off from the living fly for good.

## Highlights

- **Deterministic at last.** One seeded stream drives every random draw her senses touch, and sim time runs on a fixed grid — a slow tab or a fast machine can no longer stretch, stall or rewind what she experiences.
- **Memory that keeps.** Removing a fly no longer erases her: her memory is archived, and bringing her back restores who she was. Every memory operation is logged — nothing silent.
- **The Brain Lab is sealed.** The Lab studies copies. Every path that let the Lab reach into the living fly and change her has been cut, and the Lab says so on its own panel.
- **Hand-feeding, honestly.** Food and drink now carry **Offer food** / **Offer drink** — she can refuse, and her decision stands. Forcing is a separate, clearly named choice.

## Fly and world changes

- **The spider cannot come in.** The house footprint plus a margin is a hard exclusion for the spider — in its movement, its planning and its web-laying — and no bite lands through the doorway.
- **Her eye runs on her clock.** The eye casts on the biological 120 Hz grid inside each step; the speed picker only changes how often the result is *presented*, never what she senses.
- **Sampler guards.** The vision sampler pool can only ever start once, and a failed frame join is logged instead of papered over.
- **Unknown objects degrade gracefully** — a drawn block and one log line, never a halted world.
- **Labels tell the truth.** Panels name what is actually in the scene, and the status strip says BRAIN LAB when that is where you are.

---

## Earlier versions

Fly Brain Explorer grew through the 7.30–7.35 lines during 2026 — the
terrarium, the brain readout, the Fly Eye, the spider, the house —
distributed as direct file drops before this repository existed. The
overhaul programme begins at 7.36.184 above; per-build notes for the
earlier lines live with the project archive and are not reproduced
here.
