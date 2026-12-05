# DEFAULT SCENE — COHERENCE REDESIGN PROPOSAL (186 prep)

the author's standard (2026-11-30): everything visual must MAKE SENSE —
placement with visible logic (grouping, paths, ecology that reads at a
glance). His verdict on the current default map: it "looks
random/scattered." This proposal is the 186 answer: a redesign of the
**default scene only**, specified here with a drawn map
(`default-scene-sketch.svg`, generated from the same table by
`scene-sketch-gen.py`). **Adopting it as the shipped default was
the author's call — RULED YES 2026-11-30 ~17:44 (Q1): this redesign IS
the shipped default scene in 186**; the 183 layout is preserved
as the "Garden (183)" template. His live look at 186 still gates
whether the scene *reads* (COHERENCE-186-CHECKS) — the ruling
settles which scene is default, not whether it passes.

## What is actually wrong with the 183 default (evidenced)

From `defaultScene()` (L8496–8525) and `map-183-data.json`:

- The forage garden floats in open park: three flowers hover near —
  not on — a single flowerbed; the banana's sense radius is 305 and
  the yeast's 380, so "the garden" is three overlapping smell fields
  with no visible structure.
- The playground is a parts list scattered over ~350×200u (sandbox,
  swingset, slide, seesaw, fountain, speaker) with no hub and no
  arrangement a child — or a fly — would read as one place.
- The NE beach is **550×450u of world with zero objects**, and the
  entire east strip (x>1310) is empty. A third of the map is dead.
- The streets exist as painted ground zones but nothing respects
  them: the watertower stands in the middle of the north street, the
  lone lamp at (820,880) sits in the playground's south edge, and no
  object marks any crossing, entrance, or path.
- The hazard corner is three unrelated dots (web, spider, stickypad)
  with no cover, no anchor, and no warning — danger you can't read
  until you're in it.
- A drinkable cold puddle sits alone at (660,350) in the NE park edge
  with no story: nothing is cold there, nothing melted, nothing made it.
- The fly spawns at the "park west gate" (370,520) — but there is no
  gate, no path, and nothing to fly *along* to the garden.

## The organising idea

**The streets are the skeleton; every cluster hangs off a street,
a hub, or a resource — and resources chain: home → gate → garden →
picnic → playground → (cover) → hunter scrub, with the beach as the
far shore.** A fly commuting from the house crosses readable places
in a readable order, and danger looks like danger before it is danger.

World facts held fixed: world 1700×1050 (`WORLD`, L8307); ground
zones as shipped (beach NE, park centre-south, four street strips,
`GROUND` L12739–12748); house anchor (200,560) and fly spawn
(370,520) unchanged — the house's derived geometry (doorway, flap,
stations) and the 183 containment gates all hang off that anchor.
Deliberate exclusions of the 183 default are kept (no
wasp/jumper/hotplate/bitter-patch/vinegar/fan/vent in the default —
L8491–8494); bitter appears once, as a single taste lesson under the
picnic bush, which is a food-ecology placement, not a hazard.

## The layout — every placement, one-line WHY

Coordinates are (x, y) ground; y grows south. `hd` given where facing
carries meaning (post-186-3, headings actually apply).

### Zone A — HOME (west end of the street)

| Object | Pos | WHY |
|---|---|---|
| flyhouse | 200,560 | The house at the street's west terminus — end of the road, nowhere further to go; unchanged anchor. |
| flowerbed | 325,600 | A kitchen garden against the house's east wall — tended ground belongs next to the house. |
| flower | 325,600 | Growing **in** the bed, not hovering near one. |
| seccam "Interior" | 262,508 · zb 24 | Replicates the 181 interior view; inside the house because it watches the house. |
| seccam "Door" | 204,692 · zb 58 | South of the doorway, looking north at it — a door camera faces the door. |
| seccam "Yard" | 330,470 · zb 90 | On a post at the plot's NE corner, looking SE over the gate path and garden — the yard view has a yard. (Repositions 181's yard cam, which floated over the playground with no mount story.) |

### Zone B — THE GATE + FORAGE GARDEN (park centre)

| Object | Pos | WHY |
|---|---|---|
| tree | 375,455 | North gatepost tree — paired trees frame the entrance you arrive through. |
| tree | 375,600 | South gatepost tree — the pair makes the "park west gate" the fly spawns at a real gate. |
| streetsign | 395,520 | A sign at the gate, where signs go; it names the place you just entered. |
| lamp | 430,470 | Entrance lamp on the street edge — light marks the way in. |
| flowerbed | 470,520 | Garden beds in an arc — beds are planted in rows/arcs, not scattered. |
| flowerbed | 520,500 | Middle bed of the arc, closest to the path. |
| flowerbed | 570,520 | East bed of the arc, completing the curve. |
| flower | 470,520 | In the west bed. |
| flower | 520,500 | In the middle bed — the tallest, on the path. |
| flower | 570,520 | In the east bed. |
| tree | 615,465 | The garden's shade tree at its east edge — one tree, deliberately placed, not a landmark dot. |
| banana | 600,505 | Fallen fruit **under the tree** — fruit on the ground comes from a tree. |
| yeast | 645,530 | Fermenting fallen fruit at the tree's drip line, downwind of the banana — rot spreads from fruit. |
| sugar | 480,575 | Sugar crystals spilled at the beds' south edge, on the picnic side — sweetness leaks from the picnic toward the garden. |
| waterdrop | 545,585 | A dew dish between beds and picnic — collected water sits low, central, and near what it waters. |

### Zone C — PICNIC + PLAYGROUND (south park)

| Object | Pos | WHY |
|---|---|---|
| picnictable | 520,700 | The hub of the south park — everything in this zone relates to the table. |
| bench | 452,695 | West bench facing the table — seating faces what it's for. |
| bench | 588,695 | East bench facing the table — the pair completes the seating. |
| speaker | 548,730 | Beside the table on the ground — music lives at the picnic, audible over the playground. |
| bush | 420,725 | Cover at the zone's west edge — a screen between picnic and open grass. |
| bitter | 435,738 | Unripe berries **under the bush** — the one taste lesson, growing where berries grow. |
| fountain | 520,775 | Centrepiece on the table→playground axis — you pass the fountain to reach the equipment. |
| sandbox | 430,850 | Playground equipment in an arc around the sandbox hub, SW point. |
| swingset | 520,838 | Arc centre — swings need the longest clear run, so they take the middle. |
| slide | 612,850 | Arc SE point, balancing the sandbox. |
| seesaw | 678,795 | Arc east point, smallest footprint at the arc's end. |
| rock | 745,760 | Cover boulder at the zone's east edge — the last cover before the scrub; the cover chain toward danger starts here. |

### Zone D — HUNTER SCRUB (south-east)

| Object | Pos | WHY |
|---|---|---|
| streetsign | 950,795 | A warning sign at the scrub's edge — danger is signposted before it is met. |
| bush | 980,862 | Scrub bush one — webs are strung between things; this is the west anchor. |
| bush | 1045,818 | Scrub bush two — the east anchor, offset so the web angles across the approach. |
| web | 1008,842 | Strung **between the two bushes** across the natural line of approach. |
| spider | 1032,882 | Behind/under the web's south edge — the hunter waits at its own web, not 50u away in the open. |
| dumpster | 1125,878 | Against the south street — dumpsters live on streets, and they explain the trap. |
| stickypad | 1092,905 | Spilled glue trap **by the dumpster** — a human hazard with a human cause, at the territory's far edge. |

Distance check: forage (banana 600,505) → web (1008,842) ≈ 530u —
the 183 design intent (~550u from food, L8520–8521) is preserved.

### Zone E — THE BEACH (north-east shore)

| Object | Pos | WHY |
|---|---|---|
| streetlight | 1250,300 | Beach-entrance light where the NS street meets the sand — entrances get lights. |
| cooler | 1300,215 | The beach camp's anchor — everything else in this cluster belongs to whoever owns the cooler. |
| cold | 1318,233 | Meltwater puddle **beside the cooler** — the 183 orphan puddle finally has a cause, and it's still drinkable. |
| umbrella | 1332,242 | Shade planted next to the camp, between cooler and towel. |
| beachtowel | 1362,268 | The towel lies in the umbrella's shade, by the cooler — a person's spot, readable at a glance. |
| beachball | 1422,300 | Down-slope toward the water/play side — balls roll away from camp. |
| lifeguard | 1450,180 | The chair overlooks the whole beach from its centre-north — surveillance sits high and central. |
| surfboard | 1522,230 | Stuck in the sand at the camp's east edge — boards stand where their owners left them. |
| watertower | 1620,120 | The far NE skyline landmark — on the horizon corner, not standing in a street. |

### Zone F — STREET FURNITURE (the skeleton made visible)

| Object | Pos | WHY |
|---|---|---|
| lamp | 820,505 | Mid-street lamp on the EW street's north edge — lamps line streets at intervals. |
| lamp | 1250,505 | Crossing lamp where the NS street meets the EW street — crossings get the light. |
| mailbox | 760,600 | On the EW street's south edge, facing it — mailboxes stand at the kerb. |
| busstop | 1335,600 | On the NS street's east kerb, south of the crossing — a stop belongs on a street, past the junction. |
| lamp | 700,905 | South-street lamp — the southern street is lit too, at the playground's latitude. |
| hydrant | 330,655 | Kerbside south of the house, on the street's west reach — street furniture clusters near the street's end. |

## The stranger read-back (the acceptance test, pre-written)

> "There's a house at the end of the road with a little garden and
> cameras. Through the gate between the trees is a flower garden
> with a fruit tree — dropped bananas going off under it. Past that,
> a picnic area with benches round a table, then a playground in an
> arc round a sandbox. The bushes at the far end have a web strung
> between them and there's a warning sign — that's the spider's
> corner, and the sticky trap by the dumpster. Up north-east is the
> beach — someone's cooler and towel under an umbrella, meltwater
> puddle next to the cooler, lifeguard chair watching over it, and
> the water tower on the horizon. Lamps and signs run along the
> streets the whole way."

If the author's live read of the shipped 186 default differs from this in
substance, the layout — not the reader — is wrong, and it iterates.

## What did NOT move, and why

- **House anchor (200,560), fly spawn (370,520), doorstep/bed/perch/
  feeder** (derived): the 183 containment gates, house-entry tests,
  and the flap/station geometry all key off them; the redesign earns
  its coherence around them, not by breaking them.
- **Hazard distance from food (~530–550u)**: a ruled design intent
  of the 183 scene, preserved.
- **Ground zones / streets**: shipped terrain; the redesign *uses*
  them instead of repainting them. (Repainting terrain is a different
  build's conversation.)

## Migration

Adopting this layout changes `defaultScene()` only. Saved user maps
are untouched. The 183 default is preserved as the "Garden (183)"
template under Item 186-8, so the old scene remains one click away
and the change is reversible by template, not by rebuild.
