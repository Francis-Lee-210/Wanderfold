# Swaybound scenic 5-3 production guide: The Colours Along the Way

Written: 2026-10-01. Implementation update: **2026-10-02 — approved concepts in
production; new 5-3 and the 5-4 migration implemented locally, pending the user's
complete device playtest.** This is a historical production/design record.
Current player instructions are in the [walkthrough](MOBILE_WALKTHROUGH.md).

**Latest playtest design, 2026-10-02:** the
[scenic refinement specification](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_REFINEMENT_SPEC.md)
supersedes this guide where it changes pacing, jumping, interaction controls,
skipping/repetition, choreography, framing and production requirements. It
records requested work, not automatic implementation. Sky Tower progression
repair and user retest were the first implementation gate.

Implementation, exact commands, local commits and remaining device acceptance
are recorded in the [handoff](SWAYBOUND_SCENIC_IMPLEMENTATION.md). Production uses
accepted wardrobe concepts and the original 5-2 `traveller-alpine-v1.png`
side-profile hood. Frames 1–7 face right; only the eighth may face the viewer.
Rowing, surfing and sandboarding share this rule. The Auckland street master
preserves the approved terrace, people and skyline. Rejected production images/
prompts were removed; the complete concept collection remains.

Working title: **The Colours Along the Way**. After Glowworm Cavern and Alpine
Ascent, the traveller moves right through a gouache New Zealand journey:
sandboarding, surfing, rowing, forests and cities, with time to observe scenery.
Existing **Beyond the Round Door** moves to 5-4 without losing completed content.
The [campus comic guide](SWAYBOUND_CHAPTERS_1_TO_4_COMIC_ART_REMAKE_GUIDE.md) covers
a different visual world; this stage stays within Chapter 5 gouache.

## 1. Confirmed requirements and proposal boundaries

| Status | Content |
| --- | --- |
| User confirmed | Add scenic 5-3 without traps; replace some walking with sandboarding/surfing/rowing; region-specific clothing; freely create foreground/background; no Web editor requirement. |
| Named inspirations | Rotorua/Wai-O-Tapu, Abel Tasman, Waipoua Forest, Te Paki, Napier, Queenstown, Milford Sound, Lake Tekapo and Church of the Good Shepherd night sky. |
| Later addition | Auckland Sky Tower New Year fireworks from the user's street-level photograph, plus an interior observation-deck view. Both required. |
| Transition direction | Region-appropriate animation such as a left-to-right full-screen wave, sand and walking kiwi, replacing black loading screens. |
| Clothing feedback, 2026-10-02 | Separate forest exploration, sand-appropriate, short-sleeve beach shirt/shorts and slightly formal tower-interior outfits; other places likewise adapt. First five scene environments approved. |
| Proposals in this guide | Working title, nine-area order, sub-scenes, duration budget, interactions, structure and numbering migration. Ten outfits, skin-tone revisions and transition concept were accepted and full production authorised; feel/pacing still require play. |
| Source facts at integration | Old 5-3 stable ID `round-door-journey`; four playable Chapter 5 entries display 5-1–5-4; new 5-3 uses `nz-scenic-journey`. Current round-door guide moved to 5-4 with legacy pointer and historical assets/records retained. |

**No traps** includes hazards suggested by references: dangerous steam,
eruption timing, tide stranding, dune pits and precise take-off challenges.
Convert these to safe landscape changes, optional performances and natural
interactions. No drowning, falling damage, burns, chase, countdown pressure or
mandatory sensor test hidden in a “scenic” stage.

This was an authorised later content expansion, not a retrospective change to
the [MVP](FIRST_RELEASE_MVP.md). Offline operation, shared simulation and stable
save identity still apply.

## 2. Experience contract: a traveller and a responsive landscape

The traveller is the same UoA student already adventuring through Chapter 5.
Show increasing ease through posture, pauses and looking back, not repeated
explanatory text.

1. **Travel generally right.** Terrain/camera may rise or widen, but no maze.
   Allow short backtracking within walking areas without reversing whole loaded
   boundaries.
2. **Forgiving control.** Releasing input is safe. Boards/boats slow gently.
   Short automatic sequences have clear ownership, safe final states and the
   skip policy specified by the later refinement document.
3. **No failure state.** No hazard entities, death pits, oxygen/stamina depletion
   or time pressure. Support/float/speed limits keep motion safe; do not disguise
   death-and-teleport recovery as a safe route.
4. **Interaction changes scenery rather than grading players.** A touch may
   light a lamp, open leaves, launch a boat or clear steam, without exact colour,
   rhythm, volume or compass gates.
5. **Playable continuity.** Walking/boards/boat respond to controls, interspersed
   with brief views, instead of a long input-locked moving portrait.
6. **No empty padding.** Each section has arrival, experience, scenic reward and
   departure. Depth, locomotion and sound changes sustain longer views, not a
   repeated background image.

Initial first-play pacing target: **about 12–16 minutes**, unlimited voluntary
stops and quicker familiar traversal. This is a budget, not a wait timer.
Adjust after greybox play rather than compressing everything into ten-second
scene changes.

## 3. Nine areas and emotional route

This is a **picture-book travel montage**, not a real itinerary or one-day route.
Each place has its own weather/time; transitions must not imply that sliding
one dune physically reaches the South Island.

| Area / working title | Route and motion | Palette / scale | Memorable view |
| --- | --- | --- | --- |
| R01 Waipoua — Between the Giants | Forest path, roots, fantasy canopy garden, clearing; walk | Deep/moss green, amber, golden canopy light; huge trees/tiny traveller | Look up; light passes through canopy, a plant unfolds and birds cross. |
| R02 Te Paki — The Sea Beyond the Dunes | Climb ridge, collect board, long descent, rolling dunes, beach; sandboard | Broad gold curves, blue sky, sparse grasses | The sea opens beyond the final ridge. |
| R03 Abel Tasman — Carried by the Tide | Forest descent, golden beach, shallows, bay/floating dock, lighthouse headland; walk/surf | Honey sand, turquoise sea, cream foam, orange-red accents | Side-view wave carries traveller across bay; evening lamps light. |
| R04 Rotorua/Wai-O-Tapu — The Earth Breathes | Wetland, coloured terraces, geyser gorge, thermal garden; boardwalk | Sulphur yellow, orange-red, milk-white, teal; breathing motion | Steam parts to reveal the coloured lake and reflected sky. |
| R05 Napier — A City Unfolding | Seafront, awning walkway, roof/clock view, theatre, evening celebration; walk | Mint, cream, coral, warm lamps | Architecture/stage layers unfold as quiet streets fill with life. |
| R06 Queenstown — An Open Horizon | Lakeside path, dock, safe terrace, mountain panorama; walk | Deep-blue lake, cool-purple mountains, warm slant light; wide horizon | Small traveller low in frame while lake/mountains fill the view. |
| R07 Milford Sound/Piopiotahi — Beneath the Falls | Dock, boat, fiord, distant falls, calm exit; row | Dark-green cliffs, blue-grey water, silver falls/mist | Paddle ripples; immense cliffs and thin falls open around the boat. |
| R08 Lake Tekapo/Takapō — A Lake of Stars | Shore, stones, church exterior, lakeside stars; walk | Milky-blue lake, ochre-grey stone, violet dusk, deep-blue sky | Lake darkens, church/mountains silhouette and Milky Way emerges. |
| R09 Auckland — A Sky Full of Colour | Photographed street viewpoint, fireworks, interior deck, departure; walk/view | Purple night, pink/gold sparks, coloured tower, city lights | Look up at fireworks, then down at a newly noticed familiar city. |

All nine areas belong to the plan. Tekapo lake/church and Auckland street/deck
need distinct views, not a generic distant city. Production may be batched;
removing a region is a separate decision. The current runtime splits Auckland
and adds the orchard closing, producing eleven runtime regions.

## 4. Safe interactions and performances

### R01 · Waipoua: between the giants

Kauri scale, bark, roots and foliage draw on
[DOC Kauri](https://www.doc.govt.nz/nature/native-plants/kauri/).

- Keep a continuously supported path into a fantasy canopy garden; broad leaf/
  branch lifts rise gently without precise jumps to narrow branches.
- Vines sway and leaves open nearby, with equally safe onward movement if the
  player does not stop.
- A clearing may show planting a seed and birds passing as it grows. Use a
  fictional plant/clearing, not real Tāne Mahuta roots as climbing/planting sites.
- Walking kiwi transitions are picture-book exaggeration, not flying birds or
  a claim about real forest behaviour.

### R02 · Te Paki: toward the sea

[DOC Te Paki](https://www.doc.govt.nz/parks-and-recreation/places-to-go/northland/places/te-paki-recreation-reserve/te-paki-sand-dunes/)
supports dune/sandboarding inspiration; slopes are safe fictional compositions.

- Show pick-up, put-down and mounting instead of a prop appearing/disappearing.
- Select a prone/low-centre-of-gravity posture, not a surfing stance or copied
  slide collider.
- Right accelerates, release slows, left gently brakes; terrain supports
  momentum and escape from dips. Optional tilt must never gate completion.
- Continuous slopes, broad undulations and safe automatic landing for any small
  airborne performance; no deep trenches, rock crashes, speed gates or score.
- Hide the complete sea until the final ridge, then reveal it through terrain
  occlusion and camera opening rather than showing it from the start.

### R03 · Abel Tasman: tide and surf

Coast/forest/tides draw on [DOC Abel Tasman](https://www.doc.govt.nz/abeltasmantrack).
The surfing route, floating docks and lighthouse headland are an **artistic
composite**, not a claimed recreation of actual facilities.

- Low tide exposes sand and high tide supports floats; every phase has a safe
  route. Never strand the player waiting for a tide.
- Surf replaces walking across the bay, with separate mount, crouch, balance,
  look and dismount poses on a broad controlled wave.
- Waves affect height, board angle and splash without overturning/drowning or
  beat-timed jumping. Use smooth bounds, not ordinary deep water over an
  invisible floor.
- Give sea/sky room; use slow waves, local flow and reflection. Foam is not a
  glowing hazard edge.
- At evening, lamps light around the bay; keep departure visible and allow a
  stop or onward movement according to the current refinement contract.

### R04 · Rotorua / Wai-O-Tapu: the earth breathes

References: [Wai-O-Tapu](https://www.waiotapu.co.nz/) and
[Tourism New Zealand Rotorua](https://www.newzealand.com/uk/rotorua-central/).
Combine them fictionally without attributing one location's facilities to another.

- Safe boardwalks separate the traveller from mud bubbles/water; eruptions
  provide background rhythm, never heat damage.
- Make rumble → ripple → rise → eruption → clearing readable without punishing
  wrong timing.
- An optional fictional garden display can reorder three steam performances
  with one touch, no voice/tilt hold. Do not depict casual modification of real
  geothermal infrastructure.
- If a steam lift remains, give it guides, complete edges, safe docks and an
  ordinary equivalent path so the player need not guess which steam is safe.
- Part final mist to reveal the coloured lake; avoid thick grey smoke covering
  the traveller or resembling the previously rejected dangerous thermal smoke.

### R05 · Napier: a city unfolding

Facade geometry draws on [Napier City Council Art Deco](https://www.napier.govt.nz/napier/about/art-deco).
Keep gouache material rather than campus comic outlines.

- Add lamps, window light and music in layers, still enjoyable when stopped.
- Awnings, signs and stage pieces perform harmlessly, without crushing/falling
  hazards or precise jump windows. Elevated paths have broad support.
- Scenery yields the path; a wave or one stage-light interaction can start slow
  dancing silhouettes. Crowds provide atmosphere only.
- Continue through the lively street without repeated dismissible dialogue boxes.

### R06 · Queenstown: an open horizon

References: [Lake Wakatipu](https://www.newzealand.com/nz/feature/lake-wakatipu/)
and [Destination Queenstown](https://www.queenstownnz.co.nz/things-to-do/sightseeing/scenic-attractions/).

- Do not repeat 5-2 climbing difficulty; foreground walking gives lake/mountains
  the emphasis.
- A grounded bench or railing supports a seated/viewing pose, with the relevant
  continuation policy from the refinement specification.
- Distant boats/cloud shadows move slowly; reeds/leaves move a little faster,
  without every layer translating at the same speed.
- Ground docks/bench feet and avoid rails hiding the upper body. This open quiet
  passage balances the preceding city.

### R07 · Milford Sound / Piopiotahi: beneath the falls

Cliffs/mist/falls draw on [Tourism New Zealand](https://www.newzealand.com/nz/milford-sound/).
The small-boat route is a safe picture-book design.

- Reuse 5-1 lessons about boarding, mooring, paddles, water contact and viewing,
  but create a single-person rowboat/life jacket instead of copying the ferryman
  and cave lighting.
- The original proposal mapped right to rowing, release to slowing and left to
  braking/short reverse, without repeated taps or voice. Current controls are
  specified in the refinement guide and walkthrough. Paddle entry and propulsion
  must coincide.
- A boat is one transport state: seated player carried by the boat, without
  ordinary walking speed added.
- Falls remain behind/safely beside the player; mist may cross the frame without
  sweeping anyone away. Small boat/low framing establish cliff scale.
- Show moor, stand and disembark, with natural deceleration rather than an
  instant occupied-boat lock or image swap.

### R08 · Lake Tekapo and the Church: a lake of stars

References: [Lake Tekapo](https://www.newzealand.com/uk/lake-tekapo/),
[Church of the Good Shepherd](https://www.churchofthegoodshepherd.org.nz/).

- Establish daylight/dusk lake, stone shore and mountains, then church exterior
  and night sky; not just stars over black with the lake omitted.
- The recognisable small stone church is a viewing anchor, not a magical
  mechanism, required interior or climbable tower.
- Use real looking-up/seated poses, sparse points, broad faint Milky Way and
  slow reveal, without high-frequency flashing.
- The initial proposal allowed leaving without a forced one-minute watch, with
  the reward still visible. The later refinement governs actual performance
  completion/skip behaviour.

### R09 · Sky Tower: street fireworks and interior deck

**Use the user's street composition:** warm pale building lower-left, tower
rising right-of-centre, low city/crowd silhouettes, mostly purple sky and
pink-white/gold bursts near the crown. Extend the portrait reference sideways
for landscape without stretching the tower.

| Reference | Use |
| --- | --- |
| [Street fireworks](assets/future-chapters-references/sky-tower-fireworks-street.jpeg) | Building/tower placement, low skyline, sightlines and open sky |
| [Crown close-up](assets/future-chapters-references/sky-tower-fireworks-close.jpeg) | Coloured tower, ring structure, launch direction, sparks and soft smoke; not a standing platform |

Both photographs look up from outside; **neither documents the interior deck**.
Use [SkyCity's observation-level description](https://skycityauckland.co.nz/sky-tower/admissions/)
and separately validate windows/railings. Do not call a ground view a tower view
or predict future New Year event dates/programmes.

1. **Street → look up → fireworks.** Enter a safe viewpoint facing the tower;
   lift/widen the camera. Show ascent, burst, embers and dissipation, not a white
   flash. Preserve tower silhouette and avoid persistent smoke. Use original
   crowd silhouettes, not photo faces or phone contents.
2. **Interior window → city lights.** A brief elevator-door/reflection wipe
   changes to a ring-shaped observation area. Walk toward the window and show
   city/water depth with a real floor, sill and glass reflections. Never place
   the traveller on an unguarded outside ledge or add glass-break/fall scares.

Fireworks belong to the external view; interior emphasis is city observation,
not explosions immediately outside the window. The New Year fragment does not
mean the whole journey happened overnight.

The original departure proposal used warm light/cloud gouache into a short
green-hill path toward 5-4 without copying its village/gifts/feast. The later
story decision fixes **Sky Tower departure → CG05 → playable orchard → actual
5-3 completion → 5-4**; preserve that current handoff.

Photograph SHA-256 values:

```text
sky-tower-fireworks-street.jpeg
75826a8143d4bd7ad64e827d836987c965951fcaac185e50f5844f89d12e0250
sky-tower-fireworks-close.jpeg
1effef799629fff6cdddcd7b162790ecd58e1fd430596f1f208af3c61662f7f2
```

## 5. Character continuity and regional wardrobe

Retain the chosen Chapter 5 identity: cream folded/diamond hood, small body,
dark face and consistent proportions. Use actual selected 5-2 C01-B alpine
clothing and round-door C01-C as identity references, not as evidence of a new
scenic selection.

**Confirmed 2026-10-02: one character, separate regional outfits.** Earlier
SC-C01-A/B uniform concepts remain identity/proportion/material references,
not a pending either/or choice. Keep hood, face, body and brushwork while
varying clothing silhouette/layers/colour. The user specified exploration,
sand, beach shirt/shorts and slightly formal tower attire; other variants extend
that direction.

SC-C02-01–04 cover nine areas and ten outfits, with street/deck separate and
front/right-side views per outfit. They select clothes, not final animation
or slice-ready sprites. Approved SC-K01, SC-K02, SC-K03 v2, SC-K09 and SC-K09B
environments remain; temporary character clothing in them is replaced separately.

**Later selection:** all ten outfits accepted, with exposed skin matched to
R04 neck/ankles and R05 wrists in
`art/nz-scenic-journey/p1/images/sc-c02-02-geothermal-napier-queenstown-v1.png`.
Dark leather gloves are not the skin reference. Beach limbs and tower bare hands
match the warm pale base; retain dark hood-face shadow and actual glove/sock
colours. SC-C02-01 v3 and SC-C02-04 v3 are the selected skin revisions; R04/R05
and Milford/Tekapo boards remain unchanged. The user accepted these concepts
for subsequent production.

| Region | Outfit / prop | Required motion/contact |
| --- | --- | --- |
| Forest | Olive pocket vest, pale shirt, hiking shoes, small pack | Walk, look up, crouch, place seed; hems keep feet visible |
| Dunes | Light sun-protective sleeves, tapered trousers, sand shoes, no pack/ribbons, sandboard | Pick/place board, prone mount, low ride, slow/dismount, fixed hand grips |
| Beach | Short-sleeve tropical shirt and shorts; teal leaf/coral proposal, barefoot surfing | Carry/mount/crouch/balance/store board; feet track deck; no alpine boots/pack |
| Geothermal | Mist-blue light coat, pale inner layer, closed light shoes | Boardwalk, watch geysers, touch display |
| Napier | Coral short vest, rolled sleeves, neat low shoes, no outdoor pack | Wave, lamps and stage viewing |
| Queenstown | Knitwear, lake-blue quilted vest, light scarf, walking boots | Sit/stand/lean at rail, distinct from mountaineering outfit |
| Milford | Short rain layer, orange-red life jacket, waterproof trousers, grippy shoes | Board/sit/grip/row/look/moor/disembark, clear arm range |
| Tekapo | Dark-plum warm jacket, tucked scarf, gloves/warm shoes | Shore walk and real seated/standing upward gaze, not whole-portrait rotation |
| Auckland street | Dark blue-grey city jacket, warm knit, low shoes | Look up, reflected fireworks, leave viewpoint |
| Tower interior | Fitted navy suit, pale shirt/waistcoat, small burgundy bow tie, leather shoes, no pack | Enter/pause at window; story-only facing allowed, same small traveller |

**Prop order:** no sage magic cloak or magic brush before the 5-4 gifts. Ordinary
coats/rain gear/life jackets need distinct silhouettes; 5-4 gliding is not a
scenic default. Stow cave/alpine gear during covered transitions rather than
carrying torch/headlamp everywhere.

Change outfits under full cover or through explicit packing at a rest point,
including street-to-deck. No visible mid-step costume pop. Packs belong only
where useful, not surfing/rowing/formal scenes. Preserve hand/foot/body scale;
side motion uses side frames, frontal/three-quarter views only stationary
performances.

## 6. Gouache art and motion

Share the medium of [5-1](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md),
[5-2](SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md) and
[round-door](SWAYBOUND_CHAPTER_5_LEVEL_4_GUIDE.md): opaque painted masses,
restrained grain, colour-defined edges, matte surfaces and consistent brush
scale. Do not choose a different renderer style for each area.

Layers include sky/far view, middle distance, playable terrain, props/transport,
actors, local light/water, controlled foreground, transitions and UI. Landmarks
may use perspective but footpaths/vehicle contact retain side-view rules. Use
world-space anchors instead of moving shores/buildings to fit the camera.

| Motion | Direction | Avoid |
| --- | --- | --- |
| Wind/sand/rain | Reuse fine particles/short strokes from `paintWindParticles`, varying direction/density/colour | Rejected broad wind marks, poisonous-looking thermals, full-screen fog |
| Steam | Few translucent slowly gathering layers plus water/vent rhythm | Identical thick smoke patches over the path |
| Sea/lake/fiord | Wave edge, local flow, reflections, bank masks with distinct frequencies | Perfectly flat tops, water above shores, camera-relative texture swimming |
| Sandboard/surf | Centre of gravity, board angle and wake in phase | Walking sprite placed on board; board moving without rider |
| Rowing | Continuous hand–paddle–water relationship and entry ripples | Detached paddle, rider above gunwale, absent contact shadow |
| Stars | Sparse points, slow brightness, broad faint Milky Way | White-point rain, screen flicker, excessive meteors |
| Fireworks | Limited painted particles/heads with programmed trajectories and controlled smoke | White flashes, realistic explosion smoke, hidden UI or decorative particles in collision |

Gouache comes from palette, grain, shapes and light, not necessarily a large
texture for every wind streak. Programmed motion must not become sharp neon
vector graphics.

No Web editor construction granularity is required: wide bespoke backgrounds,
depth occlusion, landmarks and performances are allowed. Still split textures
by region rather than decoding everything or making an unlimited giant image.

## 7. Transitions and loading

### 7.1 Visible transition matrix

| Boundary | Animation / direction | Full-cover responsibility |
| --- | --- | --- |
| New entry after 5-2 → forest | High cloud/mist parts, ferns enter | Connect new entry without altering existing summit scene |
| Forest → dunes | Kiwi walk left-to-right through foreground ferns | Leaf curtain and matching paper colour cover screen; a few birds cannot |
| Dunes → beach | Board throws gold sand rightward, becoming bright beach | Broad low-frequency masses plus fine grains; still reads as sand during loading |
| Beach → geothermal | **Wave sweeps left-to-right**, cream foam becomes steam | Opaque wave covers every corner before resource swap |
| Geothermal → Napier | Milky mist gathers/parts into warm facade | Gently breathing cover can hold for loading |
| Napier → Queenstown | Foreground celebration paper/theatre curtain becomes foliage/lake light | Continuous curtain covers; confetti decorates edges |
| Queenstown → Milford | Reflections and mist form blue-grey curtain | Joint cover without white flash |
| Milford → Tekapo | Foreground waterfall becomes lake highlights | Swap during complete water-curtain cover |
| Tekapo → Auckland | Stars become windows beneath sliding dark-blue paper | Visible grain/light; not a black loading screen |
| Street → observation deck | Brief elevator-door/window-reflection wipe | Switch camera, floor, outfit and pose under cover; no long literal lift ride |
| Exit → pastoral direction | Warm city light becomes clouds/green hills | Safe departure, then normal campaign entry to 5-4 |

Selected **SC-T01-W: The Wave Becomes Steam** is in the
[P1 gallery](../art/nz-scenic-journey/p1/index.html#transitions). Its six panels
show beach landing, wave from left, full cover, foam-to-steam under cover,
left-side reveal and geothermal arrival. The preview geothermal background was
not a replacement for SC-K04. Wave is a visual mask, not a hazard. Clothing
changes under cover. The concept was accepted; independent cover and
resource-ready transition transactions were implemented, with motion/device
evidence in the implementation record.

### 7.2 Loading is not a fixed wait

Proposed explicit states:
`Playing → Preparing → Covering → Covered → Revealing → Playing`.

1. Preload necessary next-region textures/audio near the safe exit while the
   current region remains playable.
2. At departure, neutralise held input then cover; retain current textures until
   covering has begun.
3. Swap map, vehicle, outfit and camera and commit one region marker only when
   **fully covered and required resources ready**.
4. Slow loads loop subtle mask motion, not longer walking, black flashes or
   unfinished next-scene images.
5. On failure, retain safe imagery and offer retry/leave; do not lose saves or
   loop false loading forever.
6. Reveal into the saved movement mode and require neutral input so prior held
   touch/tilt does not propel the new entry.

Pause/background outranks load callbacks: completion must not silently resume
gameplay, microphone or music. Normal save/region changes do not open
`Take a breath`; explicit Pause/background recovery keep their existing rules.

Ordinary visible transitions were budgeted around 1–2 s, adjusted from actual
phone loading/feel, not artificial sleeps. Reduced motion uses slower, sparser
gouache masks/stable camera, still without black frames or abrupt flashes.

## 8. Input, audio and viewing camera

This section preserves the **original proposal**. The later refinement replaces
Jump with Interact and changes performance/rowing details; use that specification
and the walkthrough for current controls. The initial plan reused left/right
and Jump UI without redesigning every button. Touch completion was the default,
with sensors optional rather than turning the scenic route into calibration.

| Original state proposal | Left/right | Jump / interaction | Release / exit |
| --- | --- | --- | --- |
| Walking | Normal Movement Intent | Safe small Ground Jump and viewpoint interaction | Stable standing, continue right |
| Sandboarding | Right propulsion / left brake, bounded speed | Optional small airtime/board pose with wide automatic landing | Slow safely, restart from dips |
| Surfing | Advance/brake on a broad wave | Crouch/small-wave pose, stable without input | Rest or drift without drowning |
| Rowing | Stroke/brake/brief reverse | Look at cliffs/falls, no repeated taps | Slow while seated |
| Viewing | No ordinary movement mixed into owned sequence | Explicit continue/skip under the original policy | Resume at same safe position/facing, no reset teleport |

Optional tilt was limited to board balance and returned neutral when unavailable;
denial/hardware absence must not block progress. No required sound mechanisms:
do not start a microphone for fireworks, geysers or stars. Sound cues must not
occupy the right HUD continuously.

Audio combines footsteps, forest, sand scrape, waves, paddles, geothermal rumble,
street music, wind and distant fireworks, crossfading between regions and
respecting settings. Fireworks are distant/limited; muted players can understand
interactions. Hint changes do not destroy audio players.

Use **in-scene framing** like the alpine camp/round-door gift: grounded actors,
smooth zoom, same-position continuation, not an isolated frontal portrait popup.
Tower/tree/fiord panoramas widen or lift the camera without suggesting the player
fell out of frame.

## 9. State, saves and completion

Provide stable resume nodes at entrances, completed vehicle changes, confirmed
viewing outcomes and before exits. Docks, signs, benches or lamps can mark them;
not the same floating light column everywhere. Autosave remains uninterrupted.

Reuse the section-checkpoint envelope with validated `stageId`, content version/
hash, `regionId`, stable node, movement mode, wardrobe/transport and necessary
viewed-scene flags. Never store raw media. Particles, half-finished fireworks,
transient inputs and half-transitions are not recovery truth.

| Interruption | Recovery policy |
| --- | --- |
| Walking/viewing stop | Latest safe node and confirmed scene state, allowing further observation |
| Mounting board/boat | Stable pre-change or atomically committed post-change state, never walking actor with departed boat |
| Riding/surfing/rowing | Nearest safe transport node at zero/safe speed, retaining region rather than restarting forest |
| Stars/fireworks performance | Committed end state or uncommitted short-sequence start under applicable skip policy; no burst of expired particles |
| Under transition cover | Last fully committed region, rebuilt cover/reveal; never two active regions |
| Save failure | Retry and continue current play; explicit unsaved-exit handling on departure |

Shared resume/attempt accounting remains, but environmental/collision deaths
must be zero; never increment deaths to reposition scenery. Normal traversal
needs no Retry, though deliberate restart/return can remain.

Only crossing the final safe departure trigger completes the stage. Under the
original skip proposal, skipping fireworks/seating/other performances only
commits the corresponding consistent scene outcome and returns control;
**it never clears the whole stage**. Completed-stage replay follows campaign rules.

## 10. Engineering reuse boundaries

The [reuse audit](SWAYBOUND_CHAPTER_5_REUSE_REPORT.md) establishes shared physics,
mechanisms, drawing tools, input, settings and saves; old chapter orchestration
still has duplication. Make small explicit extensions, not a fourth complete
physics/input engine or opportunistic rewrite of finished stages.

| Capability | Reference / reuse | New work |
| --- | --- | --- |
| Ground/slopes/collision | `LevelSimulation`, `PlayerMovementController`, `TerrainLayout` | Safe routes/bounded movement; data-defined terrain, not pixel-derived collision |
| Boat/mooring/paddle/rider | `glowworm/gouache_mooring.dart`, `gouache_paddle.dart`, `sectioned_run.dart`, shared transport | Single-person presentation/control, audit reusable vehicle states |
| Sandboard/surf | Slide state-transition lessons, slopes/input | Board support, bounded speed/braking, wave following; neither sprite swap nor copied slide collider |
| Terrain/assets/fine wind | `GouacheAssets`, `GouacheTerrain`, `paintWindParticles` | Regional manifests/layers/particle parameters |
| Water | Round-door `_water` wave-edge/world-space lessons | Extract a small painter only when actually shared; preserve old defaults |
| Views/camera | Cave river, alpine camp/sunrise, round-door close-ups | Actor anchors, camera targets, short timelines and applicable skip outcomes |
| Input/pause/audio/save | `gameplay/input/`, `preferences/`, `gameplay/audio/`, `campaign/`, `world/level_checkpoint.dart` | New stage adapter/transition transaction; no account/backend/editor expansion |

Paths are under `apps/mobile/lib/gameplay/` unless a full prefix is shown.
[ADR 0001](adr/0001-use-deterministic-kinematic-player-movement.md),
[ADR 0004](adr/0004-alpine-ascent-and-reusable-themes.md) and
[ADR 0005](adr/0005-round-door-shared-runtime.md) keep art separate from physics
and themes separate from enabled mechanics.

Use one official-stage orchestration object separating scene data, deterministic
movement, resource/input lifecycle and read-only painting. Names/paths were
implementation decisions, not grounds for new Provider/DI/serialization
dependencies. A shared stage shell requires old lifecycle coverage and minimal
migration, not rewriting every chapter in the name of deduplication.

No new Web palette/theme export/API allowlist/public format. Internal V2 regions
and an official manifest are sufficient. Prefer ordinary main V2 budgets:
minimum 16×12, at most 16384 cells, canonical UTF-8 document ≤524288 bytes and
all entity limits. If exceeding them, propose a distinct trusted official
boundary/ADR rather than borrowing `officialRoundDoorRegion` or loosening the
public parser. This reflects merged PR #80; width alone no longer requires an
exception.

## 11. Former 5-3 → 5-4 numbering and saves

**Historical integration update, 2026-10-02:** that revision contained 19 story
stages plus four labs. New 5-3 preceded 5-4; the round-door stable ID, hash and
checkpoint format stayed unchanged. Progress schema 3 preserved legacy access
separately; fresh saves completed scenic 5-3 first. **Current main has 18 story
stages and no device labs** after later retirement; do not use the historical
count as today's acceptance target.

### 11.1 Identity survives numbering

| Content | Before | After |
| --- | --- | --- |
| Glowworm Cavern | 5-1 / `glowworm-cavern` | Unchanged |
| Alpine Ascent | 5-2 / `alpine-ascent` | Unchanged |
| Scenic journey | Not registered | 5-3 / distinct `nz-scenic-journey` |
| Round-door journey | 5-3 / `round-door-journey` | 5-4 / **same stable ID** |

`OfficialLevel.title` derives display prefixes from chapter/number; cleared,
resumes and lastStage use stable IDs. Numbering alone must not change maps,
manifest/hash, actors, mechanisms, cloak/brush order or asset directories.
Retain the adopted round-door names/cast; a scenic story description does not
reopen approved character/art decisions.

### 11.2 Unlock compatibility

The existing unlocked rule was “cleared or predecessor cleared”. Previously
cleared round-door saves could replay, but unfinished round-door resumes could
be locked by inserting a new predecessor. Renumbering alone was insufficient.

The proposed and subsequently implemented versioned migration retains existing
round-door access for pre-update players who cleared 5-2, including valid
resumes. Scenic appears playable but uncleared. Use restricted legacy grants /
migration metadata rather than fabricated clear records.

| Save case | Required outcome |
| --- | --- |
| Fresh install | Unlock 5-1 → 5-2 → new 5-3 → 5-4 sequentially |
| Old save cleared only 5-1 | Follow new order |
| Old save cleared 5-2, not entered round-door | Scenic playable; retain prior round-door access without fake scenic completion |
| Round-door in progress, matching hash | Resume original region/props/checkpoint through 5-4, retaining access |
| Round-door complete | 5-4 still complete with original hash/results; scenic remains uncleared/playable |
| Corrupt or mismatched old save | Existing explicit error/restart handling, preserve other clears; never load old data into scenic |

Do not guess completion without evidence. Migration must be idempotent with
dual-slot/interruption tests; grants must not let all fresh installs skip 5-3.
Migration, invalid resumes and dual-slot corruption recovery have automated
coverage in the linked implementation record.

### 11.3 Documentation, entry and tests

- Add unique scenic ID/number and set round-door number 4; check order, Next,
  suggested stage, completion panels and chapter cards.
- Originally stage preview and save namespace preceded campaign integration;
  do not prefill all-clear progress for user testing.
- Update current player-facing numbers while retaining the historical meaning
  of old “5-3” logs with a migration note; no global blind replacement.
- Keep this scenic guide path unique. Current round-door guide is
  `SWAYBOUND_CHAPTER_5_LEVEL_4_GUIDE.md`; old `...LEVEL_3_GUIDE.md` remains a short
  pointer. Historical production/evidence paths remain.
- Do not rename `round-door-journey` assets, preview entry, modules or save
  namespace merely to match display numbering.
- Identity/save fixtures prove old round-door did not become scenic and results
  survived. The original integration count was 19 story stages plus four labs,
  superseded by the current count noted above.

## 12. Concepts, assets and production order

[P1 gallery](../art/nz-scenic-journey/p1/index.html) and
[selection record](../art/nz-scenic-journey/p1/SELECTION.md) record accepted
concepts including SC-T01-W and authorisation for production/playable content.
Ten selected outfits supersede the uniform A/B choice. At that delivery,
three standalone CGs and the campus remake were separate work. Masters, prompts
and provenance are in [production](../art/nz-scenic-journey/production/README.md).

### 12.1 Concept deliverables

| ID | Content | Review |
| --- | --- | --- |
| SC-C01-A/B | Two early outfits against four backgrounds, retained without either/or choice | Identity/proportion/medium only, not a uniform for the stage |
| SC-C02-01–04 | Ten outfits across nine areas, front/right profiles | Accepted clothing/skin revisions; exposed skin matches R04/R05 |
| SC-C02 motion supplements | Walking, vehicles, observation and changing | Continuity, body proportions/contact; static clothes do not prove animation |
| SC-K01–K09 | One playable side-view keyframe per area | Recognition, path/character scale, consistent gouache |
| SC-K08B | Church/lake night-sky outcome | Both remain recognisable, restrained stars |
| SC-K09B | Interior tower deck | Distinct from street view, credible floor/window |
| SC-S01 | Mount sandboard → slope → sea reveal → stop | Sandboarding performance, not recoloured slide |
| SC-S02 | Surf mount → crouch → wave → dismount | Body/board/spray together, no failure |
| SC-S03 | Board → row → falls → moor | Hands/paddle/seat/carry relationships |
| SC-S04 | Street fireworks → transition → interior city view | User photo angle and both spaces |
| SC-T01 | Kiwi/ferns, sand, left-to-right wave boards | SC-T01-W six-panel wave/steam selected; other two not yet drawn at that point; exact full-cover frame at phone ratio |
| SC-T02 | Other transitions, slow-loading loop, reduced motion | Hide real loading without black screens |

Approved concepts remain unchanged. Recorded production supplies **27 masters
and 123 named sprites**: ten eight-pose wardrobes, three transport atlases,
eleven landscape plates and three prop/material atlases. Prompts, hashes,
references and source grids remain. Export checks do not replace user motion/
visual review.

### 12.2 Production breakdown

The proposed `art/nz-scenic-journey/p1/` and `production/` structure exports only
resources needed for the current region through manifests:

- Character identity specification, regional outfits, side-view movement,
  transport and observation; prop/hand contact in one frame or explicit anchors.
- Separate sky/far/mid/playable/foreground layers and landmarks per area, without
  tiled towers/churches/giant trees.
- Boards, boat, paddle and dock states with feet/hands/seat/waterline anchors.
- Leaves, birds, sand trails, foam, steam, lamps, falls, stars, fireworks/masks.
- Supported signs, seats, docks and exits rather than universal light columns.

Retain original generated bytes, full prompts, selected reference roles/hashes,
dimensions, alpha bounds, crops/gutters, anchors and draw order. Image tools make
pixel changes; measurements/manifests do not alter masters. Wind/fireworks may
animate procedurally, but temporary geometric buildings/actors are not completed
production art.

Measure decoded bytes per region, current-plus-next preload peak and GPU/process
memory in a representative slice. Estimate RGBA as width×height×4, not compressed
PNG size. Set budgets from device data before bulk production; validate one
character and three movement samples before producing oversized atlases.

### 12.3 Reversible phases

1. **P0 identity/baseline:** freeze old IDs/hashes/save fixtures, choose new ID,
   record old-stage preservation boundaries.
2. **P1 concepts:** generate/select and freeze STYLE_BIBLE/SELECTION; a guide is
   not a substitute for selection.
3. **P2 slice:** limited assets test three travel modes, applicable skip outcomes
   and three full-screen masks; check contacts/device performance first.
4. **P3 assets:** forest/dunes/beach, then geothermal/city/lake, then fiord/stars/
   tower, with a continuous route per batch.
5. **P4 standalone stage:** nine areas connected without failure, pause/save/
   cold-start/slow-load checks, then user device play.
6. **P5 campaign:** migrate saves/access, integrate new 5-3/existing 5-4 and
   check old routes/menus.
7. **P6 acceptance:** refine density, transitions, audio and framing from play,
   then record delivery.

Validated useful rollback points could receive local commits without an
artificial count limit. Avoid repeatedly committing unusable unchecked asset
fragments. This historical authorisation excluded push, PR and merge.

## 13. Verification and completion

### 13.1 Focus areas

| Area | Cases | Passing meaning |
| --- | --- | --- |
| No traps | Long idle, both directions, originally proposed small jumps, all tides/eruption phases | No damage/death/forced retry/softlock/timing gate; later no-Jump refinement applies |
| Three travel modes | Slow start, release, reverse, mount/dismount, held input before transition | Synchronous support/props, smooth bounds, neutral arrival |
| Transition | Normal, delayed/failed resources, pause/background, process loss before/after cover | No black/unfinished frames or duplicate commit; one stable restored scene |
| Performance | Full playback, applicable early leave/skip, final pause, viewed-state resume | No backwards walking/teleport/early stage clear |
| Images | Light/dark sprite backgrounds, changing water, foreground, ratios, reduced motion | No fragments/stretch/float; smoke/fireworks preserve silhouettes |
| Audio | Mute/low volume/background/repeated transition/denied optional tilt | No stutter/repeated prompts; no required microphone |
| Numbering/saves | Fresh and all section-11 legacy cases, interrupted dual-slot write | Correct IDs and preserved completion/resume/access |
| Old stages | Cave boats, alpine wind/climb, round-door water/cloak/saves | Shared extraction preserves accepted defaults/appearance |

Meaningful unit/widget tests cover no-failure invariants, transport, transition
transactions and migration, not brittle mirrors of every art colour. Add actual
painter captures/recordings; record full iPhone acceptance separately.

### 13.2 Implementation commands

These were future verification entry points, not commands run by the original
guide-writing task. From the root, using the required SDK:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh analyze
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh test --no-pub test/campaign
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh test --no-pub
git diff --check
```

Record actual scenic test paths, asset/manifest checks and Profile entry once
created; never mark nonexistent commands passed. Shared Dart/build/contracts
also require `npm run check` and `bash scripts/build-desktop-playtest.sh --test`.
No new Web authoring feature is required. Device Profile/Release evidence records
model/version, first entry and consecutive-transition frames, peak memory, full
route and save recovery. Automated checks, installation/launch and user
experience are different evidence categories.

### 13.3 Historical stage acceptance checklist

Later refinement can supersede the original skip/jump details below; checked
items reflect the recorded implementation, not an all-device acceptance claim.

- [x] Nine areas playable, with distinct Tekapo lake/church stars and both tower views.
- [ ] Consistent Chapter 5 gouache, identity and justified wardrobe changes.
- [ ] Sandboarding/surfing/rowing replace walking with complete boarding/prop motion.
- [x] No hazards, fall/drowning/heat damage, chase, precise beats, forced time wait or hard sensor gate.
- [x] No premature magic cloak/brush or disrupted 5-4 gift order.
- [ ] Wave/sand/kiwi/leaf and other masks actually hide loading without black flash/stutter.
- [ ] Ground/seat/boat/board/hand/paddle contact credible, without fragments/stretch/floating props.
- [ ] User-selected street fireworks angle and credible interior floor/window view.
- [x] Original implementation offered skip/leave without stage clear; automatic nodes did not open pause.
- [x] Distinct scenic ID; renumbered round-door preserves content/hash/progress ownership.
- [x] Old unfinished round-door resumes retain access without fake scenic clear.
- [x] Shared reuse/extensions documented, no fourth base engine.
- [ ] Complete physical play/retest recorded, with unfinished items explicit.

## 14. Lessons and evidence sources

| Source | Lesson |
| --- | --- |
| [5-1](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md) | Select concepts first; strict side view; boat/paddle/shore contact; regional/viewing resumes; concepts are not slice-ready assets. |
| [5-2](SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md) | Compare same-character outfits; in-scene close-ups; prop/body motion; sunrise outcomes/recovery. |
| [Round-door guide](SWAYBOUND_CHAPTER_5_LEVEL_4_GUIDE.md) | Prop order, side locomotion, scene art, stable input sessions and final-exit-only completion. |
| [Feedback](SWAYBOUND_CHAPTER_5_LEVEL_3_PLAYTEST_FEEDBACK.md) / [revision log](SWAYBOUND_CHAPTER_5_LEVEL_3_REVISION_LOG.md) | Test floating supports, crop fragments, prop drift, stretched tables, NPC teleporting, smoke-like wind, hint stutter and flat water in representative slices. |
| [Reuse report](SWAYBOUND_CHAPTER_5_REUSE_REPORT.md) | Reuse foundations/art tools and distinguish genuinely shared systems from duplicated orchestration. |
| [Library](../apps/mobile/lib/campaign/campaign_library.dart) / [Progress](../apps/mobile/lib/campaign/campaign_progress.dart) | Display numbering differs from stable identity, hash, unlock and resume access. |

Official links support landscape characteristics, not the proposed game route,
palette, clothes, interactions, transitions or timing. User photographs are
explicitly supplied visual references; unselected drafts are not production
assets. Pacing, contacts and parameters remain subject to play, but confirmed
no-trap scope and added destinations must not silently become optional again.
