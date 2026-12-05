# SPEC-186 — Placement, Editor, Expansions Batch 2 (PREP — not a build)

**SPEC COMPLETION APPLIED 2026-12-01 (START-ORDER-186 step 2, at the
185 ship):** PREP-186-REVERIFIED §B is applied — B-0's count line in
§186-1, §186-2A added (B-8…B-12), §186-9 added (B-1…B-7). **The spec
is frozen for the build from this line.** B-13/B-14 gate scaffolds are
encoded by the gate team as the step-2 gate work (see §186-9 tail).

Prepared 2026-11-30 under the author's scope-expansion order (prep lanes run in
parallel with 184; builds still ship one at a time through full gates).
Nothing in this pack touches the 184 candidate or any shipped file.

**Scope source:** COLLAB-184.md §FINAL "Build 186" + §13 amendments
(AM items on editor/inspector/cameras/climate) + the author's object-editor +
cameras rulings (2026-11-30, Claude 183 analysis chat; recorded in
MEMORY.md):

1. Security cameras come OFF the house — placeable objects you spawn and
   position like anything else.
2. Right-click move axes are wrong: ground movement should be X and Z,
   and Y should be up/down (height) — currently the menu moves X/Y on
   the ground with no Y-height control.
3. Heading rotation is inconsistent — it rotates some objects but not
   others; every object type must rotate with heading.

**All line anchors are against shipped 7.35.183**
(`drive-ship-183-player/fly-brain-explorer-7.35.183.html`, MD5
`92cc8a5e487c7b11a0aece5dddde442a`, 21,168 lines). Anchors will drift by
184/185 deltas; the 186 builder re-anchors by symbol, not by number.

**Standing gates that apply to every item below** (inherited, not
repeated per item): node --check 5/5 · drift 35/35 · verify inverse-delta
byte-exact · smoke 120/120 · harness 163/163 · organs 22/22 · check-181
adapted 39/39 · check-182 24/24 · check-183 58/58 · check-184 full ·
check-185 full · new check-186 (scaffolds in `gates/`) · sampler parity
identical · bench before/after · 0 bodies at rest. Sense-touching items
additionally need the sense-trace diff with an identical zero-toggle
control first. **Acceptance for the build as a whole: the author's live look
+ the visual-coherence read-back** (see DEFAULT-SCENE-COHERENCE.md).

**Amendment 2026-11-30 ~17:44 (rulings batch 2 — all four 186 open
questions RULED by the author; applied by the design team):** Q1 — the coherence
redesign IS the shipped default (§186-8). Q2 — house rotation is
REQUIRED; the refusal fallback is struck (§186-3; evidence:
HOUSE-ROTATION-FINDING.md). Q3 — SUPERSEDED: no load-time camera
auto-convert; the saved-map rehaul absorbs it (new Item 186-9).
Q4 — axis language EVERYWHERE (§186-2); the copy audit's audit is
executable with scope = everywhere. Full record:
OPEN-QUESTIONS.md resolutions + PREP-186-REVERIFIED §D.

---

## Item 186-1 — Security cameras as placeable objects (Ruling 1)

### Where it stands in 183

There is no camera object. The three cameras are a constant table
`SEC_SRC` (L15931–15934) of house-relative offsets, re-derived by
`secDefs()` (L15937–15942) from the **first** `flyhouse` in `OBJS`
(`secHouse()`, L15936). Position scales with the house (`o.x+dx·s`);
height/target-height do not scale and are not house-offset (`dz`/`tz`
absolute). The 3D props are one `THREE.Group` (`secCams`, built by
`secEnsureProps`, L7582–7598) re-placed from the defs on every W3D
`sync()` (L6722) — move or delete the house and the cameras follow or
vanish. Cameras are **not in `OBJS`**, which is precisely why they are
sense-clean today: they cannot enter `collideSolids`/`floorAt`/
`solidBoxes` (iterate `OBJS` ∩ `SOLID_TYPES`), `senseNow` (L16089+,
iterates `OBJS`), or the sampler scene encoding (`encodeScene`, L20612,
built from `OBJS`/`TYPES`/`SOLID_DEF`). The one sense-adjacent leak is
plugged by hand: the WebGL eye renders (`renderEye` L7319/7332,
`eyeSample` L7428/7464) hide the prop group via `secHideProps()` (L7608)
because they draw the whole THREE scene. System rule, stated at
L15916–15929: cameras are "the USER's eyes only: not senses, never in
senseNow or a sampler, and the fly does not react to them." **That rule
does not change.** Feed pipeline (keep untouched): one reused render
target, 384×216, ≤15 Hz, one feed at a time, zero cost when the panel is
closed (`secFrameHook` L15984), fullscreen replaces the main render
(L15985), frustum/range culling `secCull` (L7625), no shadow pass for
feeds (L7640), feeds always see a solid roof (L6787/7656/7667).

### Design

- **New object type `seccam`** in `TYPES` (L8308–8398 registry), spawn
  tab "World" (and its own row in the Cameras section of the spawn
  grid). Created **only** through the one factory (`mkObj` L8401 /
  `addObj` L8948) so 184's malformed-object guard covers it. NOT in
  `SOLID_TYPES` (L8399), NOT in `SOLID_DEF` (L12660) — non-solid, no
  collision, no landing, exactly as today.
- **Per-camera state on the object:** `x, y` (ground), `zb` (mount
  height — camera eye at `zb + 26`, the prop body centre), `hd`
  (heading/yaw, radians — Item 186-3's canonical field), `pitch`
  (new field, −1.0…+0.5 rad, default −0.12), `name` (existing field,
  default "CAM n"). Feed def derived per frame-of-use:
  `pos=(x, y, zb+26)`, `target = pos + dir(hd,pitch)·240` with
  `tz` clamped ≥2, `fov 55`, `range 1200` (defaults matching the 181
  feel; per-camera `fov`/`range` are inspector fields under Advanced,
  stored as `camFov`/`camRange`, clamped 30–90 / 200–2500).
- **`secDefs()` rewritten** to derive from `OBJS.filter(type==='seccam')`
  sorted by `id`; `SEC_SRC` and `secHouse()` deleted. Defs cache key
  becomes a hash of the camera objects' `(id,x,y,zb,hd,pitch,name)`.
  `secEnsureProps`/`secPlaceProps` build/rebuild one prop group **per
  camera object** (keyed by object id) instead of the fixed 3-group
  group; rebuild on defs-key change only (no per-frame allocation).
- **Feed UI:** camera buttons generated from the defs list (labels from
  object names), `SEC.cam` index clamped on every defs refresh; panel
  with zero cameras shows "No cameras placed — spawn one from the
  World tab" instead of dead buttons. Fullscreen behaviour unchanged.
- **Default scene** ships three `seccam` objects placed to reproduce
  the 181 views (Interior / Door / Yard — positions in
  DEFAULT-SCENE-COHERENCE.md), so the out-of-box experience is
  unchanged. The default scene is **55 objects** (zones A–F of
  DEFAULT-SCENE-COHERENCE.md) — B-0(d), applied at spec completion so
  the count is greppable and any drift between doc, sketch, and spec
  is a findable mismatch.
- **Legacy maps (saved under ≤185, cameras implicit):**
  ~~on `applyMap` (L11345), if the loaded map contains a `flyhouse`
  and **no** `seccam`, place the three default cameras relative to
  that house and note it in the map-load report line.~~
  **SUPERSEDED 2026-11-30 ~17:44 (the author, rulings batch 2, Q3):**
  there is **no load-time auto-convert** — no conversion code ships
  in the load path at all. Cameras are item-menu placeables, full
  stop. What an old map *meant* by its implicit house cameras is
  preserved by the **saved-map rehaul (Item 186-9)**, which rewrites
  the saved library once, as authored content — the three views
  become placed `seccam` objects in the re-saved map itself. The
  load path stays a pure validating load: it converts nothing,
  invents nothing, and reports nothing about cameras.
- **Sense exclusion — built, then tested (per §FINAL: "built and
  tested, not assumed"):**
  1. By construction: `seccam` absent from `SOLID_TYPES`,
     `SOLID_DEF`, and the sampler's type filter in `encodeScene`
     (L20612) — verified by grep-level assertion in the gate.
  2. `senseNow` and every `OBJS` consumer that feeds a sense
     (odour/photo/humidity lists) skip `seccam` explicitly — one
     shared predicate `isSenseProp(o)` so the exclusion has a single
     home.
  3. WebGL eye paths keep the hide-props bracket, generalised:
     `secHideProps` hides all camera prop groups for `renderEye` /
     `eyeSample` exactly as today.
  4. Gate (scaffold `gates/check-186-cameras.js`): sense-trace +
     PHOTO-hash identical across 0 / 3 / 8 placed cameras, including
     cameras placed inside the house, on the doorway, and in the
     forage garden; sampler parity identical; feed def follows the
     object when it is moved/rotated/raised.

### Interaction model

Spawn from the prop grid like any object → lands selected at the aim
point. Right-click menu: X / Z (ground) / Y (height) rows (Item 186-2),
Heading row, **Aim at fly** and **Aim at house door** one-click rows
(set `hd`/`pitch` from current geometry — editor convenience, display
only), Delete, Duplicate. Inspector: Name, Mount height (Y), Heading°,
Pitch°, FOV° and Range u (both under Advanced, per above). Gizmo works
on cameras like any object (Item
186-4); the feed panel updates live while dragging (defs refresh is
already per-frame in `secFrameHook`).

### Risk

- **Medium.** The derivation rewrite touches a shipped, working system;
  the mitigation is that the feed pipeline below `secDefs()` is
  untouched and the default scene reproduces today's three views
  pixel-for-pixel in intent. Main failure mode: defs-key staleness
  (camera moved, feed stale) — covered by the follow-the-object gate.
- Sense risk is **low by construction** but the gate is mandatory
  anyway: §FINAL is explicit that exclusion is tested, not assumed.

### Acceptance (headless + live)

`gates/check-186-cameras.js` green (placeability, house-independence:
delete/move the house → cameras unmoved; derivation; exclusion traces).
Live: the author spawns a camera somewhere odd (a tree, the beach), aims it,
watches the feed; deletes the house and confirms the cameras stay.

---

## Item 186-2 — Editor axes: X / Z ground, Y height (Ruling 2)

### Where it stands in 183

The context menu (L10982–10984) offers exactly two move rows: **X**
(`o.x`) and **Y** (`o.y`) — both are ground-plane coordinates (the sim's
ground plane is x/y everywhere: physics, sampler, map format). There is
**no height row in the menu at all**. The only vertical control in the
product is Inspector **Base** (`o.zb`, solids only, L1303–1312). Drag
move likewise sets only `dragObj.x/.y` (L10877–10887). Meanwhile the 3D
view already lives in the ruled convention: `ex2th=(x,y,z)=>Vector3(x,
z, y)` (L10078) maps sim (x, ground-y, height-z) → Three (x, **height
Y**, **ground Z**). In the view the author looks at, up is already Y and
ground-south is already Z; only the editor labels disagree.

### Design

**Presentation-layer axis convention; zero sim change.** The editor
(inspector, context menu, gizmo, outliner) labels and organises the
three editable coordinates as:

| Editor axis | Sim field | Meaning | Clamp (shared table, Item 186-5) |
|---|---|---|---|
| **X** | `o.x` | ground, east | 0 … WORLD.w |
| **Z** | `o.y` | ground, south | 0 … WORLD.h |
| **Y** | `o.zb` | height (base elevation) | 0 … 300 |

No stored field is renamed and no map file changes meaning — `o.y`
stays ground-south in every file and system; the *editor* calls it Z,
matching the 3D view's axes (and Blender/Unity/Unreal, the §13-named
references). This is stated plainly here so nobody later mistakes it
for a coordinate migration: **the ruling is satisfied at the surface
the author touches — every move control he sees offers X and Z on the
ground and Y for height, and the height control that was missing now
exists in the menu, not only in the inspector.**

**Reach — RULED 2026-11-30 ~17:44 (the author, rulings batch 2, Q4:
option (b), EVERYWHERE).** The relabel is not editor-only. One axis
language — **X (ground east) / Z (ground south) / Y (height)** — is
spoken on **every surface that displays coordinates**: the editor
(context menu, inspector, gizmo, outliner), the fly readouts, the
sense panels, the log explorer, the help legend, and the map /
history panel's field names. His words: "all sims have a X, Y, and
Z axis like Minecraft." The sweep is **display-only** everywhere it
extends: no stored field is renamed (`o.y` stays ground-south in
every file, gate, and internal name), no sense tooling changes
behaviour — only the letters a human reads. **the copy audit's S2-7 axis-copy
audit is executable on this ruling, with scope = everywhere** (it
was blocked awaiting this answer; its ship-gate deadline now binds):
every coordinate-displaying surface listed above is grepped for
axis letters and read against this convention, and the audit is a
named ship-report contents item (PREP-186-REVERIFIED §B-3, whose
"(a) editor-only" branch is now void — the two-dialect note is NOT
carried; there is one dialect).

- Context menu gains the **Y (height)** row for every type where `zb`
  is meaningful: all solids + `seccam`. For ground-clamped non-solids
  (food, water, hunters) the row is shown disabled with the note
  "ground object — height does not apply" — visible, so the axis model is consistent, rather
  than silently absent.
- Menu row labels become `X`, `Z`, `Y ↑` with unit suffixes (Item
  186-5). Inspector Base field is relabelled **Y — height (base)**.
- Drag: plain drag = ground plane (X/Z, existing 10u snap for solids);
  **Alt+drag = height** (vertical mouse movement → `zb`, 1u per px,
  Shift = fine 0.2u). Gizmo Y-arrow is the primary height drag (Item
  186-4).
- All writes go through the one setter path (`ctxMenuSet`, L10930,
  extended) so menu, inspector, drag, and gizmo share clamps.

### Risk

**Low.** No sim field, physics, or sense path changes. The only risk
is user confusion during transition (old "Y" muscle memory) — accepted,
it's the change the author ordered; the Z row keeps its screen direction
(south) so a moved object goes where it went before, under a new name.

### Acceptance

`gates/check-186-axes.js`: menu Z row writes `o.y` and nothing else;
Y row writes `o.zb` within clamp; X row unchanged; setter parity —
menu, inspector, and gizmo setters produce identical results for
identical inputs incl. clamps. **Plus the Q4-everywhere sweep:**
the gate's surface list (editor · fly readouts · sense panels ·
log explorer · help legend · map/history panel) is string-audited
for axis letters against the one convention — a surface still
labelling ground-south "Y" fails. the copy audit's axis-copy audit runs
on the candidate at the ship gate with the same list. Live: the author right-clicks a lamp, raises
it with the Y row, sees it rise in the 3D view.

---

## §186-2A — Context-menu parity completions (B-8…B-12, applied at spec completion)

*From PREP-186-REVERIFIED §B. One hunk group each, its own gate,
separable rollback — the spec's existing discipline. All items write
through the shared setter path (§186-2 / §186-5 clamp table): one
variable, two surfaces, no copies (the PARITY §0 condition).*

**B-8 · Roof context row (item 18).** The flyhouse context menu gains
a **Roof mode** row (Auto / Transparent / Solid) writing the same
`roofMode` state the inspector select writes. This closes the
Lens-verdict gap: the row missing from live play since the 181 era.
Gate: parity-extract on the candidate shows Roof on both surfaces;
a rendered-state assert in check-186-editor (B-13): setting Roof via
the ctx row changes the rendered `houseCutEase` target exactly as
the inspector select does (roof-repro pattern — post-draw, not
computed).

**B-9 · Lamp on/off on the inspector (item 19).** The inspector sheet
gains the lamp family's on/off control reading/writing the same
`lampOff` state the ctx select writes, for lamp, uvlamp, greenlamp,
redlamp, streetlight, streetlight2, trafficlight. Reverse gaps close
in the direction of *both surfaces complete*, not by removing the ctx
control. Gate: parity-extract shows the control on both surfaces for
all 7 types; setter-parity probe (same input via either surface →
identical `lampOff`).

**B-10 · Repair house on the ctx menu (item 20).** The flyhouse
context menu gains the **Repair house** action, invoking the
identical repair path the inspector button invokes (same function,
same cost/condition rules — no new asymmetry; the action is shared,
not duplicated). Gate: parity-extract row present; behavioural
probe — repair via ctx and via inspector produce identical
house-state deltas on a damaged house fixture.

**B-11 · W/H/Ht/Shape ctx rows for solids (item 21).** Completing
§186-2's Y row: the context menu for solids gains **W, H, Ht**
numeric rows and a **Shape** row, all through the shared setter and
the §186-5 clamp table (the menu stops being position-only for the
surface body mode actually reaches). Gate: check-186-axes extension
— each new row writes exactly its field within clamp, setter parity
vs inspector for identical inputs incl. out-of-range.

**B-12 · Palm Variant parity + Shape disposition (item 22).** The
inspector gains the palm **Variant** select (`palmV` A/B/C, same
state the ctx select writes). The suspected-inert inspector palm
**Shape** select is dispositioned at build time by a verify-first
read: if it drives a real consumer, name it in the ship report; if
inert, it is removed from the palm sheet in this build (a dead
control on a parity surface is a defect, per the copy audit's sweep) — either
outcome stated. Gate: parity-extract shows Variant on both surfaces;
source audit shows the palm Shape select either wired or absent.

---

## Item 186-3 — Heading rotation for EVERY object type (Ruling 3)

### Where it stands in 183 (the inconsistency, evidenced)

- Canonical reader `objHeading(o)` (L11319–11327): returns `o.hd` if
  set, else **0 for every solid type**, else legacy `o.h`. Its own
  comment admits `o.h` is overloaded: *depth* for solids, heading for
  the rest.
- Writers disagree: the inspector writes `o.hd` but the field is
  **disabled for solids** (L9239); the context menu writes **`o.h`
  directly for every type** (L10933) — for a solid, that silently
  edits its *depth*; the Rotate button swaps `o.w`/`o.h` for solids
  (no heading stored) and does `hd += 90°` for non-solids.
- Readers: W3D GLB sync applies `grp.rotation.y = -objHeading(o)`
  (L6760) — generic, but no-ops for solids since `objHeading` zeroes
  them. `solidBox`/`solidBoxes` (L12671–12710) are axis-aligned and
  never rotate — **all collision, `floorAt`, and both eye casters (JS
  + WASM `encodeScene` L20612) ignore heading for solids**. The plain-
  box fallback meshes (wall/shelter/block/platform/vent, L6903–6929)
  don't even rotate visually. `fanDir(o)` reads `o.h` directly,
  ignoring `hd` entirely.
- Per-type traps: **palm** — menu calls `o.h` "Lean dir.", spawn rolls
  it randomly (L8415), and *no consumer exists* (objHeading zeroes it;
  nothing else reads palm `o.h`). **perch** — `o.h` is its **height**
  (`perchH`, L13397), not a heading. **spider/jumper/wasp** — `o.h` is
  the AI's live movement heading, overwritten by behaviour.
  **player** — `o.h` is body yaw (own system, L20575). **banana** —
  parts geometry in `SOLID_DEF` but not in `SOLID_TYPES`.

### Design

**One canonical field: `o.hd` (radians) is THE heading for every
editor-placeable type.** `o.h` keeps its legacy per-type meanings
(solid depth, perch height, hunter AI heading, player yaw) and the
editor never writes it as a heading again.

1. `objHeading(o)` returns `o.hd || 0` for **all** types (the
   solid-zeroing branch is deleted). Legacy fallback to `o.h` retained
   only for the non-solid types that historically stored heading
   there (fan, palm, food/drink, web, stickypad), read-once: on first
   editor touch or map load, `hd` is initialised from the legacy
   value so old maps don't change facing.
2. **Writers unified:** context-menu Heading row, inspector Heading
   field (enabled for solids), Rotate button, and gizmo ring all
   write `o.hd` through the shared setter. The w/h swap is retired
   (it was a workaround for un-storable heading). Menu Heading row
   for palm is labelled "Lean dir." still, but writes `hd` (see 5 —
   if §5's verify-first finds no lean consumer, §5's relabel to
   "Heading" governs and this label does not ship).
3. **Draw:** W3D GLB sync already consumes `objHeading` (L6760) — it
   starts working for solids unchanged. The plain-box fallback
   (L6903–6929) gains `rotation.y = -objHeading(o)`. The 2D canvas
   draw rotates type glyphs that have a facing (lamps, fan, cameras,
   signs) — types drawn as symmetric blobs are unchanged in 2D.
4. **Collision & senses (the real work):** `solidBox` returns a
   rotated box (centre, w, h, hd); `solidBoxes`, `collideSolids`,
   `floorAt` test in the box's local frame (translate → rotate by
   −hd → axis test). The JS eye caster and WASM `encodeScene`
   (L20612) gain the same per-box rotation (prim layout gains one
   float per box; sampler version bump + seeded-ray parity re-run).
   **This intentionally changes what she sees and stands on for
   rotated solids** — it is a sense-touching item: ships only with
   the sense-trace diff (rotated vs unrotated scenes) accounted item
   by item, and the zero-toggle control (all headings 0) must be
   **trace-identical to 185**. Per the author's 2026-11-28 law, collision
   follows the model's actual shape — a rotated wall she can walk
   through or see through is a defect, not a simplification.
5. **Special cases (each gets its own test, per §FINAL):**
   - *fan:* `fanDir` migrates to `objHeading` — menu, inspector, and
     gizmo headings finally agree, and the wind zone follows.
   - *palm:* lean direction migrates from `o.h` to `hd`; build-time
     verify-first: find or build the lean render consumer (in 183
     there is none — the lean is currently display-only in the menu).
     If no consumer exists, the honest 186 behaviour is: palm heading
     rotates the GLB like every other solid, and "Lean dir." is
     relabelled "Heading" until a lean consumer is built. Recorded
     in the ship report either way.
   - *perch:* `o.h` stays its height (`perchH` untouched); heading
     rotates the perch around its post via `hd` like any non-solid.
   - *spider/jumper/wasp:* editor heading is **spawn heading** — the
     menu/inspector label reads "Spawn heading"; behaviour overwrites `o.h` at
     runtime and never reads `hd` after spawn. Rotating a live hunter
     in the editor sets its spawn/reset heading only.
   - *player:* excluded from editor heading (own body system); the
     outliner shows the player row without a heading control.
   - *flyhouse:* heading rotates the whole house **including** its
     derived geometry — doorway gap, flap plane (L15882–15914),
     stations (bed/perch/feeder/doorstep, L15755–15758), roof slab,
     and the sampler's house boxes all derive from house centre +
     size today with fixed orientation. **This is the single hardest
     sub-item in 186.** Design: a house-local frame helper
     `houseFrame(o)` returning the rotation transform; every derived
     point (stations, flap plane, door gap, puddle anchor) passes
     through it. The house-slice sense path and containment sweep
     (check-183's house tests) re-run at hd ∈ {0°, 90°, 37°}.
     **RULED 2026-11-30 ~17:44 (the author, rulings batch 2, Q2): house
     rotation is REQUIRED in 186. The setter-refusal fallback that
     stood in this bullet is STRUCK — not a branch, not a default,
     not a 187 item. If the frame rework is the cost, it is in
     186's path.** The full consumer list the frame must cover,
     from the investigation the author ordered
     (prep-186/HOUSE-ROTATION-FINDING.md, shipped-184 line refs):
     the nine SOLID_DEF collision parts · `flyHouseAt` inside-test
     · bed/perch/feeder stations · doorstep + puddle anchor · the
     flap plane (`houseTickAll`) · `houseRoadTarget` doorstep +
     corner waypoints and `houseLegCrosses` · `houseSplashAt`
     strip · `sampleWorld` shade-depth · the eye caster's house
     parts (shared with collision — one shape table) · the 2D
     bespoke draw · the W3D house group (position/scale are set
     today; rotation never is). The security-camera defs are
     **not** on the list: §186-1 deletes them. The gate asserts
     rotation *works* at the three headings — there is no refusal
     outcome left to assert.
   - *Radially symmetric types* (waterdrop, cold, sugar, bitter,
     yeast, vinegar, flower): heading stores and round-trips; visual
     effect is nil by geometry; test asserts field + no-crash + sense
     parity (rotation of a symmetric sense source must be a no-op in
     the trace).

### Interaction model

Heading editable everywhere an object's numbers are: menu row
(degrees, 0–359 wrap), inspector field (enabled for all types),
Rotate button (+90°), gizmo ring (15° snap, Shift = 1°). All through
the shared setter; all serialise (map format already carries `hd`,
L11336 — it was written for non-solids; now written for all).

### Risk

**High — the build's critical path.** The WASM sampler prim change and
the house-frame conversion are the two places this can blow up.
Mitigations: zero-toggle control must be identical before any rotated
case is even run; per-type test matrix (gate scaffold enumerates all
92 `TYPES` keys mechanically, so no type is forgotten). **(Amended
2026-11-30 ~17:44: the earlier mitigation "the house fallback is
pre-decided" is void — Q2 ruled the fallback rejected. A bad week
on the house frame is a build problem to solve inside 186, not a
degradation path; the frame's site list is enumerated in the
flyhouse bullet above and in HOUSE-ROTATION-FINDING.md, so the
work is bounded and known before the build starts.)**

### Acceptance

`gates/check-186-rotation.js`: for **every** type in `TYPES` —
spawn → set heading 37° via the setter → `objHeading` returns it →
serialise/applyMap round-trip preserves it → (solids) rotated
`solidBox` corner probe: a point inside the rotated footprint and
outside the unrotated one collides, and vice versa → (fan) `fanDir`
agrees → (house) containment + flap + stations at 3 headings —
rotation working is the only passing outcome (Q2 ruling, 2026-11-30;
the scaffold's refusal branch is re-encoded as a FAIL). Sampler seeded-ray parity + sense diffs as
above. Live: the author rotates a bench, a wall, a lamp, a banana and a
sign and watches each one actually turn — in 2D, in 3D, and (wall)
in her eye via the sampler proof.

---

## Item 186-4 — Editor expansion: outliner, multi-select, gizmo

(§13 ref: Blender outliner / Unity hierarchy / Unreal gizmo.)

### Where it stands in 183

Selection is a single scalar `selId` (L8569); click selects, Del
deletes the one selection (L11025–11027). **No multi-select, no
selection set, no outliner, no gizmo code exists anywhere.** The only
lists in the editor are the spawn-prop tree, map tiles, and the
saved-blocks list.

### Design

- **Selection set:** `selSet` (Set of ids) + primary `selId` (last
  clicked; inspector and menu edit the primary). Plain click replaces
  the set; **Shift+click** toggles membership (canvas and outliner);
  **Ctrl+A** selects all (editor focus only); Esc clears. Del deletes
  the whole set. Selection rings drawn per member (2D) / outline
  emissive per member (3D).
- **Outliner panel** (left panel section, collapsible): one row per
  object — type icon, name (or type label), X/Z readout (in u, per
  Item 186-5's units) — grouped by
  the existing `PROP_TABS` categories (L8993–8999) plus a Cameras
  group; filter text box; click = select, Shift+click = extend;
  double-click = focus camera on it (existing focus behaviour);
  count header ("28 objects · 3 selected"). Rows virtualise past 200
  objects (perf guardrail: panels are slow-path, but a 500-object map
  must not jank the panel).
- **Gizmo (3D view):** translate arrows in the editor axis convention
  — X red (east), Z blue (ground-south), Y green (up) — a rotate ring
  around Y, and a centre ball for free ground-plane drag. Drag planes
  raycast via the existing `W3D.groundPointAt` family; snapping 10u
  ground / 1u height / 15° rotate, Shift disables snap (fine 1u/1°).
  Gizmo drags write through the shared setter per frame-of-drag with
  a single commit on release (so the undo stack and map-dirty flag
  see one op). Multi-select drag moves the set by the primary's delta.
- **Editor undo:** Ctrl+Z / Ctrl+Shift+Z over an editor-only op stack
  (add, delete, move, rotate, scale, rename — snapshots of the
  affected objects' serialised fields, capped at 100 ops). Undo never
  touches fly state, memory, or senses; it restores objects only.
  (Every named reference editor has this; its absence is why a
  misclick delete is currently unrecoverable.)
- All creation still flows through `addObj`/`mkObj` only (§13: "the
  184 malformed-object guard covers them" — no new factory).

### Risk

**Medium.** Gizmo raycast math in the mirrored WebGL view is the
fiddly part (the view is mirrored vs the 2D basis — drag directions
must be tested in the actual view, not assumed). Multi-select touches
every existing selection consumer (`selId` readers) — the migration
keeps `selId` as primary so single-select behaviour is a strict
subset. Perf: gizmo/outliner are display-side; the rest invariant
(0 bodies, 0 pair checks) must still hold with the editor open.

### Acceptance

Headless: selection-set ops, group move delta parity, undo/redo
round-trips (serialised scene identical after undo of each op type),
outliner filter/group counts vs `OBJS`. Live (part of the build's
live look): the author shift-clicks three objects, drags them together
with the gizmo, rotates the group primary, undoes it.

---

## Item 186-5 — Inspector presets + units (IDE property sheets)

### Where it stands in 183

Two mirrored inspector sheets (sidebar `ins*` L1300–1315, Q-menu `q*`
L2140–2155) over one model (`syncInsSheet` L9219 / `applyIns`
L9271–9301). **No units on any field** except the ° in "Heading°".
Clamps are applied silently in `applyIns`; the two editing surfaces
**disagree** — context-menu scale clamps 0.1–3 (L10934), inspector
0.2–4 (L9291). Saved-block presets exist for `block` only
(`flybrain.blocks.v1`, L9318; `spawnBlock` L9335).

### Design

- **One clamp table** (`FIELD_CLAMPS`) consumed by `applyIns`,
  `ctxMenuSet`, the gizmo setters, and `applyMap`. The scale
  discrepancy resolves to 0.2–4 (the inspector's wider, shipped
  range); the change is noted in the ship report.
- **Units everywhere:** X/Z/Y/W/D/H fields carry the suffix `u`;
  heading `°`; scale `×`; camera FOV `°`, range `u`. A units line
  under the sheet reads, exactly: "Units: u — 1 u = 23.9 mm at
  **world scale**" (per MASS-AND-INTERNALS-SPEC's world ruler; her
  body ruler is a different scale and is never mixed into this line)
  — display text
  only, no conversion math in fields (fields stay in sim units so
  gates and maps stay unambiguous).
- **Validation made visible:** out-of-range input is clamped *and*
  the field flashes its clamp (title text shows "8…1600 u") instead
  of silently swallowing — the 184 clamp table gains a UI voice.
- **Presets for every type:** inspector gains a preset row — a
  dropdown of named presets for the selected object's type + "Save
  current as preset". A preset stores the type's editable field set
  (`w,h,ht,zb,shape,s,hd,name` + type-specifics like `camFov`). New
  storage key **`flybrain.presets.v1`** (additive-only, per the
  standing key discipline). Applying a preset writes through the
  shared setter. The block-only `flybrain.blocks.v1` system is left
  exactly as is (no migration; blocks keep their spawn-menu path).

### Risk

**Low.** Pure editor surface + one additive storage key. The clamp
unification is the only behavioural edge — covered by the axes gate's
setter-parity tests.

### Acceptance

Setter-parity tests (Item 186-2 gate) extended over every clamped
field × every surface; preset save/apply round-trip per type class;
old `flybrain.blocks.v1` data untouched (key inventory diff).

---

## Item 186-6 — Camera wall (Frigate / Blue Iris) ✦ TRIAL

### Design

Extends Item 186-1's placed cameras; the 181 single-feed monitor is
untouched and remains the default view.

- **Wall mode** in the security panel: grid layouts 1 / 2×2 / 3×3 over
  the placed cameras (ordered by id). Tiles render **round-robin**
  through the existing single render target: the 15 Hz feed budget is
  shared, so a 3×3 wall refreshes each tile at ~1.7 Hz — stated on
  the panel, not hidden; the panel line reads, exactly: "Wall tiles
  share one feed — each tile refreshes at ~1.7 Hz in 3×3."
  Clicking a tile promotes it to the main
  monitor / fullscreen (existing paths).
- **Motion zones ✦:** per camera, one rectangular zone defined in the
  camera's *ground footprint* (the ground rectangle the camera is
  aimed at — defined in world space via the inspector: "Zone:
  set from current aim" + X/Z/W/D nudges). Zone/event copy states,
  exactly: "Zones are your surveillance only — detection is
  read-only and she does not react to it." Detection is **read-only**:
  on the staggered materials-clock pattern (cf. `houseSlowSweep`
  L15880, ~18 s stagger per camera, offset by id), test whether any
  fly or hunter is inside the zone rectangle; a hit logs an **event**
  (time, camera name, who) to the wall's event list. Detection reads
  sim state and writes nothing — no sense path is touched (zones are
  the user's surveillance, like the cameras themselves).
- **Event clips ✦:** on a zone event, capture 6 s of that camera's
  feed frames (the tile render path, 4 fps canvas snapshots) into a
  **RAM-only** ring (max 12 clips, oldest dropped, disclosed on the
  panel with the line: "Clips are held in memory only — max 12,
  oldest dropped, nothing saved"; nothing persisted, nothing
  written to Drive/localStorage).
  Clicking an event opens its clip as an animated canvas playback.
- Perf gate: wall open at 3×3 during the standard bench — frame cost
  reported before/after; the zero-cost-when-closed invariant
  (`secFrameHook` early return) must survive: wall closed = monitor
  closed = 0 feed cost.

### Risk

**Medium.** The round-robin scheduler must not starve the main
monitor's feed when both are open (wall and monitor are the same
panel modes — mutually exclusive by design, which removes the
contention). Clip ring is RAM-only by the 185 replay precedent.

### Acceptance

Headless: zone-hit detection on synthetic placements (fly in zone →
event; fly outside → none; hunter counts; stagger schedule respected
— no per-frame scans). Bench numbers in the ship report. Live:
the author arms a zone over the garden path and watches the fly trip it.

---

## Item 186-7 — Terrarium climate curves ✦ TRIAL (default-off)

### Where it stands in 183

**No climate curve or schedule exists.** `WX` (L8538) holds constants
per preset (`WX_PRESETS` L8540–8546); `stepSim` lerps actuals toward
targets with a ~2.5 s tau (L15383–15385). The only diurnal curves in
the product are light (`sunH`/`dayLight`, L8562–8568) and the house's
internal thermal model (`houseSlowTick` L15832–15846). UI sliders
exist for rain/wind/temp only (L10394–10403); humid/fog are
preset/map-load only. Maps carry `sky.day` + `sky.weather` (L11338–
11340). Consumers that make this sense-touching when enabled:
desiccation scaling (L15402–15404, L8693–8695) and the siesta window's
`temp ≥ 30` condition (L11913, L12336).

### Design

- **Data:** map envelope gains `sky.climate` (additive; absent =
  off): `{on:false, temp:[[t,v],…], humid:[…], wind:[…]}` — control
  points over `DAY.t` ∈ [0,1), per channel, ≤12 points each, linear
  interpolation with wraparound. Rain and fog stay preset-driven
  (events, not climate); the curve owns temp/humid/wind only.
- **Evaluation:** in `stepSim` beside the existing WX lerp (L15383):
  when `climate.on`, the three targets (`tempT/humidT/windT`) are set
  from the curves each tick *before* the lerp — the lerp, tau, and
  all consumers are untouched. When off (or absent), the code path is
  the 183 path **exactly** — this is the zero-toggle control.
- **UI:** a compact curve editor in the WX panel (one canvas per
  channel or one canvas with channel tabs; drag points, double-click
  adds, right-click removes), an on/off toggle defaulting **off**,
  and three sensible starter profiles as buttons ("Desert day",
  "Coastal", "Greenhouse") that only fill points — they do not enable
  the toggle. Curves save/load inside the map's `sky` block (no new
  storage key).
- **Disclosure:** the WX panel states, when on, "Climate curves are
  driving temperature / humidity / wind — she feels these." Enabling
  is a sense-affecting act and is labelled as one.

### Risk

**Low when off (zero-toggle gate), medium when on** — on-state
changes her desiccation and siesta behaviour by design; the diff is
accounted, not accidental. Curve evaluation is O(points) per tick —
negligible; it must use the sim clock only (184's determinism rules:
no wall time in sensed paths).

### Acceptance

`gates/check-186-climate.js`: off ⇒ WX target trace over a full day
identical to the 183 baseline (zero-toggle); on ⇒ targets track the
curve at sampled times within the lerp tau; save/load round-trips
points exactly; a map without `sky.climate` loads byte-identical
weather behaviour. Live: the author drags a desert-day curve and watches
the noon heat arrive — and her siesta with it.

---

## Item 186-8 — Map templates, version history ✦, map diff

### Where it stands in 183

Maps live under `flybrain.maps.v1` (L11318) as name → map (format 2,
`currentMap` L11332–11341: per object `type,x,y` + conditional
`s,w,h,ht,shape,name,hd,zb,hs,roofMode,owner`). `applyMap` (L11345)
is the only validating load path. Built-in "templates" are really
just scene functions (`cityScene` L8420, `defaultScene` L8496) plus
16 captured scenario setups (L11488–11498). No history, no diff.

### Design

- **Templates:** the Maps menu gains a Templates row: **Coherent
  Garden** (the DEFAULT-SCENE-COHERENCE.md layout — **the shipped
  default**, see the Q1 ruling below), **Garden (183)** (the 183
  default, preserved as a template), **City**, **Empty**, plus any
  saved map the user stars (star = template flag inside its maps.v1
  entry; no new key). Applying a template is just `applyMap` — same
  validation, same report line.
  **Q1 RULED 2026-11-30 ~17:44 (the author, rulings batch 2): YES — the
  coherence redesign IS the shipped default scene.** The bind point
  (before 186's default-scene stage) is satisfied by this ruling;
  the build does not wait for a further answer and does not ship
  the redesign as template-only. The 183 layout is preserved as
  the "Garden (183)" template, as the proposal always carried.
  the author's live look remains 186's acceptance gate for the scene's
  coherence (COHERENCE-186-CHECKS, REVERIFIED §B-1) — the ruling
  settles *which* scene is default, not whether it reads well.
- **Version history ✦:** §FINAL leaves the history key decision to
  this build. **Decision proposed: new key `flybrain.maphistory.v1`**
  (additive-only; `flybrain.maps.v1` format untouched so every older
  build still reads current maps). On every save of a named map, the
  previous stored version is appended to that name's history as
  `{saved_at, note (auto: object count + diff summary), map}`.
  Cap: **20 entries per map**, oldest dropped, cap disclosed in the
  UI with the line: "History keeps the last 20 versions per map —
  oldest dropped." History panel per map: list → Restore (goes through
  `applyMap`), Diff vs current (below), Delete entry.
- **Map diff:** pure function over two serialised maps → added /
  removed / moved (same type+name, Δx/Δz > 1u) / changed (field list)
  — rendered as a short text list in the history panel, counts first
  ("+3 objects, −1, 2 moved, 1 changed: flyhouse roof mode" — field
  names render in plain words on this surface, never as raw field
  identifiers). Read-only
  computation; used by history auto-notes and the manual Diff view.
- New serialised fields from this build (`seccam` objects are ordinary
  objects in the array; `hd` now written for all types; `pitch`,
  `camFov`, `camRange`, `sky.climate`) all ride the existing
  conditional-field mechanism — format stays 2 with additive fields;
  the round-trip gate proves nothing is dropped.

### Risk

**Low.** Storage growth is the only real risk — the 20-entry cap and
maps' ~30 KB size bound it (~600 KB worst case per map name);
localStorage pressure is reported in the ship report if the cap is
ever hit in testing.

### Acceptance

`gates/check-186-maps.js`: save → modify → save → history holds the
prior version; restore reproduces the serialised object list exactly
(incl. `hd`, `zb`, camera fields, climate); diff on a synthetic pair
returns the exact expected change list; maps.v1 written by 186 loads
in the 185 file (forward-compat spot check on the envelope).

---

## Item 186-9 — Saved-map rehaul (absorbs the legacy-camera question)

**Origin: Q3, RULED SUPERSEDED 2026-11-30 ~17:44 (the author, rulings
batch 2).** His framing: cameras are part of the item menu —
placeable, movable, removable, not part of the house by default —
and **saved maps are going to be rehauled anyway to make more
sense**, so no legacy auto-convert logic is built; the rehaul
absorbs the question. This item is that rehaul, scoped.

### What it covers

- **Format.** The saved library (built-in defaults + the shipped
  template set) is rewritten **once, as authored content**, into
  the post-186 conventions: `hd` present for every object that has
  a facing; `seccam` objects as ordinary entries in the objects
  array; the axis-era field hygiene of §186-2/§186-3 applied to
  the stored form. The map *format* decision is made once, here:
  stay **format 2 with additive fields** (the §186-8 position —
  every older build still reads a rehauled map's envelope) unless
  the rehaul itself finds a field that cannot be expressed
  additively, in which case the bump to format 3 is proposed in
  the build log with its reason before it is taken. No silent
  format change.
- **Migration of intent.** A rehauled map must *mean* what the old
  map meant. Concretely: a pre-186 map whose house carried the
  three implicit cameras is re-saved with three placed `seccam`
  objects reproducing those views (positions/targets derived from
  the old `SEC_SRC` offsets against that map's house, solved once
  at rehaul time and stored as ordinary camera objects — the same
  numbers §186-1's struck auto-convert would have computed, but
  computed **offline, into the file**, never at load). Nothing
  else moves: object positions, terrain edits, sky state, and fly
  start carry over field-for-field. Each rehauled map ships with
  a one-line migration note (in the map's history entry, §186-8)
  stating what changed — for most maps: "cameras placed where the
  house cameras were; nothing else moved."
- **Coherence defaults.** Rehauled maps open under the new
  defaults: the coherence redesign is the shipped default scene
  (Q1), "Garden (183)" is the preserved template, and a rehauled
  user map keeps its own layout untouched — the rehaul does **not**
  re-lay-out anyone's saved world to the coherence design; it only
  brings the file's *conventions* current. (Re-layout is the
  per-model/per-map work the author does by hand, per the standing
  per-model rule — not a batch pass.)
- **What it is not.** Not a load-path feature: `applyMap` gains
  **no** conversion branch (see §186-1, superseded bullet). Not a
  promise about maps saved on a user's machine outside the shipped
  library — those load as-is under §186-8's validating load; if
  such a map has a house and no cameras, it simply has no cameras
  until the user places some, which is the ruled behaviour
  (cameras are placed, never conjured).

### Risk

**Low–medium.** The risk is a migration that quietly changes a
map's meaning — mitigated by the field-for-field carry-over rule
and the round-trip gate: serialise → rehaul → serialise must diff
*only* in the enumerated fields (added `seccam` objects, added
`hd`, the migration note). Any other diff is a build stop.

### Acceptance

`gates/check-186-maps.js` gains the rehaul battery: for each
shipped-library map — pre/post serialised diff confined to the
enumerated fields; the three reproduced camera views match the
181 views' positions/targets within rounding; a house-only legacy
map loaded by the *unmodified load path* gains **no** cameras
(the supersession assert: conversion does not exist at runtime).

---

## Build order inside 186 (recommended)

1. **186-5 clamp table + units first** (tiny, everything else writes
   through it).
2. **186-2 axes** (setter-level; unblocks menu work).
3. **186-3 heading** (critical path — sampler prim change + house
   frame; start early, gate hard).
4. **186-1 cameras** (independent of 3 except `hd` on cameras, which
   the shared setter gives it for free if 3 lands first).
5. **186-4 outliner/multi-select/gizmo** (consumes 2+3's setters).
6. **186-8 maps/history + 186-9 saved-map rehaul** (needs 1+3's
   serialised fields final; the rehaul runs on the final field
   set, after history exists to hold its migration notes).
7. **186-6 camera wall**, **186-7 climate** (independent expansions;
   either can slip to a ✦ rollback without blocking the build's core,
   per AM-8 trial discipline).

## What 186 deliberately does NOT do

- No sense-model changes beyond the accounted rotation diff (186-3)
  and the opt-in climate diff (186-7). NPC parity, hot paths, and the
  sampler hoist are 185's; the True Body is 187+.
- No new storage keys beyond `flybrain.presets.v1` and
  `flybrain.maphistory.v1` (both additive). `flybrain.memory.v1` is
  never touched by anything in this build.
- The default-scene redesign (DEFAULT-SCENE-COHERENCE.md) is
  **adopted as the shipped default** (Q1, RULED 2026-11-30 ~17:44);
  it is no longer a proposal awaiting a call. the author's live look
  still gates its coherence acceptance (§186-8 / §B-1).

---

## §186-9 — Copy audits and acceptance instruments (B-1…B-7, applied at spec completion)

*From PREP-186-REVERIFIED §B. These are ship-report contents and
audit lines, checked at verdict assembly — named here so none of them
can be silently dropped.*

**B-1 · Pia's checks named as the acceptance instrument (item 11).**
The default scene's coherence acceptance runs
**ui-team/COHERENCE-186-CHECKS.md** as written: cold read recorded
before the reader sees the target read-back; three views separately
(2D · 3D · her eye); the commute test house → gate → garden → picnic
→ playground → cover → scrub → beach; the §1.4 screenshot set;
per-zone READS / READS WITH ONE DEFECT / DOESN'T READ scoring with
walked counts, quoted in the ship report beside the cold-read
narration. (Q1 resolved YES — the redesign ships as the default, so
no template-branch read-back is owed.) Gate: none headless — this is
a live-look instrument; its output lines are named ship-report
contents. This line is the header acceptance line's instrument:
"the author's live look + the visual-coherence read-back" means this
check set, run as written.

**B-2 · Heading-copy audit (the copy audit) (item 12).** The 186 ship
report names the **heading-copy audit**: every user-facing sentence
claiming heading rotates objects (help text, README, editor intro,
spawn/inspector prose) grepped for the unqualified "every object"
form. Full house rotation is RULED (Q2) — the audit runs and reports
zero exceptions needed; the refusal-branch wording is struck with
the fallback. Gate: source audit at candidate stage (sweep-3
pattern) — phrase-list entry "every object" near heading.

**B-3 · Axis-copy audit (the copy audit S2-7) (item 13).** Q4 is RULED
(2026-11-30, option b — axis language EVERYWHERE). The 186 ship
report names the **axis-copy audit**: every surface displaying
coordinates (editor, inspector, fly readouts, sense panels, log
explorer, help legend) grepped for axis letters and read against the
Q4 answer; the sweep is display-only and the sense tooling's
internal names are untouched. Gate: source audit at candidate stage;
the audit line is a named ship-report contents item.

**B-4 · Palm label gate (the copy audit S2-8) (item 14).** check-186-rotation
carries a label assert: after the palm verify-first decides the
branch, the ctx row's rendered label is read from the built menu —
"Heading" if no lean consumer shipped, the lean label only if a
consumer exists and reads `hd`. The 186 report states which branch
shipped (already in §186-3) **and** the label the gate read. A field
migration that keeps the old label by default fails this assert by
construction.

**B-5 · Motion-zone copy (the copy audit S2-9a) (item 15).** §186-6 carries:
zone and event copy states the standing camera rule in user words —
the panel states that detection is the user's surveillance —
read-only, and **she does not react to it** — beside the zone
controls and at the head of the event list. No event line may be
worded as her noticing anything. Gate: source audit — the prescribed
sentence is present in the wall panel's strings; event-line
templates contain no fly-perception verbs (checked against the
candidate's event formatter).

**B-6 · Conversion line words (the copy audit S2-10) (item 16).** Q3 is RULED
SUPERSEDED (2026-11-30 ~17:44): no load-time camera conversion
exists in 186, so the (a)-branch conversion line is struck with it.
Where the 186-9 saved-map rehaul reports on a pre-186 map, its line
reads in substance: "this map predates placed cameras — none were
added." Gate: the check-186-maps rehaul battery asserts the line's
presence in the rehaul report for a pre-186 map.

**B-7 · UI-STANDARDS §8 disposition (item 17).** UI-STANDARDS §8
binds this build. §8.2/§8.3 are discharged by §186-2/3/4 as written.
§8.1 is discharged in its refusal half (§186-5 clamp flash, §186-3
refused edits refused in place with the reason on the row); its
generated-on-object surface is NOT adopted in 186 — the inspector
sheets and ctx menu remain the property surfaces, and that is a
stated exception, recorded here, not a silent shortfall. §8.4: every
186 tool surface that takes parameters (gizmo snap, camera FOV/range,
climate points, zone rect) exposes typed numeric entry for those
parameters before/while it acts — no drag-only parameter exists in
the shipped editor. Gate: the parity review's parity sign-off walks §8.4's four
named surfaces (START-ORDER step 6).

**Step-2 gate work (B-0 / B-13 / B-14 — the gate team, encoded at build
start, before any patch):** the five existing scaffolds' PENDING
holes are encoded per PREP-186-REVERIFIED B-0 — (a) check-186-cameras:
sampler-prim assert via the `api._encodeScene` export (the
legacy-conversion battery is SUPERSEDED with Q3; the rehaul battery
lives in check-186-maps, batch 6); (b) check-186-axes:
applyIns/gizmo setter-parity probes over the same out-of-range inputs
as the setter probes; (c) check-186-rotation: point-in-rotated-box
probes wired to the same probe `collideSolids` uses, house
stations/flap asserts at hd ∈ {0°, 90°, 37°} (rotation is RULED
required — no refusal branch), and the zero-toggle sense trace diffed
against the 185 baseline trace produced at START-ORDER step 1;
(d) the B-0 count line (applied in §186-1 above). Plus the two NEW
scaffolds: **B-13 check-186-editor.js** (§186-4's acceptance:
selection-set ops, group move, undo/redo round-trips, undo never
touches fly state, outliner counts, rest invariant with editor open,
plus B-8/B-10's rendered-state asserts) and **B-14
check-186-wall.js** (§186-6's acceptance: zone detection on synthetic
placements, stagger-only detection, clip ring cap 12 RAM-only, wall
closed ⇒ zero-cost invariant, round-robin 15 Hz budget). Every
encoded assert must show red (or PENDING→red) on the unmodified 185
base before its fix lands — the shift-left proof.
