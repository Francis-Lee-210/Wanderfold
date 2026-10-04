# Swaybound Chapters 1–4 Campus Comic Art Remake Guide

Written: 2026-10-01. Status: **Production assets, art integration for 14 stages and retirement of camera colour/brightness mechanisms are implemented. See linked records for automated/platform evidence; device and user visual acceptance remained pending in this record.**

Historical decisions and authorisations below apply to their recorded delivery, not to later documentation work. Current player instructions are in the [walkthrough](MOBILE_WALKTHROUGH.md).

**2026-10-02 current scope (supersedes the earlier colour-only pass):**
Chapters 1–4 contain fourteen tutorial stages (4 + 3 + 3 + 4). Both camera
colour and camera brightness gameplay are retired. The camera-only former 3-3
`colour-garden` is removed. Former 3-4 keeps its stable ID `shadow-theatre` and
becomes **3-3 · Rhythm Theatre**: retain rhythm and traversal, remove both camera
shutters and their gates/links. 4-1 retains its elevator; 4-4 retains elevator,
prism and rhythm. Other terrain, entities, thresholds and tracks remain unchanged.
QR camera capture/decoding for workshop playtests remains available. See the
[current verification record](evidence/2026-10-02-campus-comic-review/README.md).

**2026-10-02 visual review correction:** Remaining ferry hull/tiller, lift frame,
bridge decks/folding bodies and ClockTower rim/hand/hub now use dedicated comic
art. Bright mechanism instructions, activation areas, progress and lock feedback
remain state-driven. The additional cream character outline has been removed;
source CMYK misregistration and halftone edges remain. See the
[review correction evidence](evidence/2026-10-02-campus-comic-review/README.md).

**2026-10-02 user-directed selective rollback:** The user rejected the subsequent
readability pass as too deliberate. Only Courtyard v2's corrected Māori sign
remains; materials, mechanism sheets and character rendering are restored to
the version before `e3bf64f`. Courtyard's single Māori line follows Hiwa v2's
original facade-band placement. The separate known-v3 save compatibility fix
remains. See [rollback verification](evidence/2026-10-02-campus-art-rollback/README.md)
and [save compatibility](evidence/2026-10-02-campus-save-compatibility/README.md).

**2026-10-02 approved background colour-hold direction, pending inspection:**
The user approved the courtyard sample and requested replacement of campus
backgrounds, retaining the existing terrain, mechanisms, character and state
indicators. Bright facades and bilingual signs remain; background inks shift
toward slate blue, repeated leaves/windows become quieter colour groups, and
CMYK/Ben-Day texture is controlled by region. Eight complete phone panoramas now
replace the previous backgrounds, including separate full-room workshop,
library and theatre art. Proportional fitting inside the display safe area
preserves the complete original composition. Following the user's further
correction, illustrated scene extensions replace the rejected solid side
mattes, and cyan/magenta registration is more visible. The central 80% is kept
in the safe frame; the outer painted scenery absorbs phone ratio differences
without stretching or mirroring. Normal foreground/HUD occlusion remains.
No map, save or gameplay changes are included in that background pass. Its
original instruction was **do not commit before user inspection**; the subsequent
official-integration delivery authorization below supersedes that Git restriction. See
[the review evidence](evidence/2026-10-02-campus-background-color-holds/README.md).

**2026-10-02 official integration and delivery:** The user now authorizes commit,
feature-branch push and a pull request. PR merging and direct pushes to main
remain excluded. The normal Home → Play official levels flow contains fourteen
campus tutorials followed by main's four Chapter 5 stages. All chapters reuse
the shared HUD, paper menus, controls, settings and completion actions; remove
the campus-only title/Attempt background fill. Integrate main's schema-v3 save
reader and scenic 5-3/round-door 5-4 without changing those stage identities or
artwork. See [current integration evidence](evidence/2026-10-02-campus-official-integration/README.md).

**2026-10-02 story planning addition:** The [English story CG guide](SWAYBOUND_STORY_CG_GUIDE.md)
now defines six future comic/picture-book sequences, including the campus
introduction, bookshop transformation, colour memories and return to the desk.
This supersedes the earlier three-CG exclusion for **planning only**. Samples
and user selection precede production/functionality, followed by physical-phone
review. Preserve the scenic order **Sky Tower → CG05 → 5-3 orchard closing →
5-4**. No CG assets or runtime are implemented in this documentation addition.

The [P0 baseline](evidence/2026-10-02-campus-comic-baseline/README.md) preserves
the current maps, hashes, teaching text, renderer images and synthetic save
fixtures. The user waived real-phone save backup on 2026-10-02; it is not a P0
requirement or blocker. Physical-device acceptance remains a later stage. The
[P1 concept batch](../art/campus-comic/p1/README.md) records the completed selection.
The approved production direction is **C01-A v4** (v2 face/hair and v3 slim,
unbranded high-top shoes), **K05 v2 character scale**, and **K03 v1 halftone
silhouette shadow**. The ClockTower bridge receives a clock face with the hand
pointing to **12 (north)**; compass input, tolerances and locking remain unchanged.
The [selection record](../art/campus-comic/p1/selections/2026-10-02-production-direction.md)
is authoritative for this batch. The user approved an asset-led implementation
with limited presentation adaptation and reuse of existing gameplay code,
inspired by the urban universe of *Spider-Man: Across the Spider-Verse*.

Retired stage clears remain in local progress history, but no longer gate the
active journey. The changed `shadow-theatre`, `wind-and-colour` and
`homeward-light` hashes invalidate only their incompatible resumable checkpoints;
a removed-stage resume is discarded with the existing warning. Other stages'
resumes survive. Historical camera wire identities remain parseable; gameplay,
playtest and publication boundaries reject them instead of starting capture.
The separate [scenic guide](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md),
Chapter 5 renumbering, and all three standalone CG sequences remain outside this delivery.

The user authorises local commits at completed, validated and independently
reversible milestones as needed, with no fixed two-commit limit. No push, PR or
merge is authorised. Automated and platform results are recorded separately from physical-device
acceptance; no real-phone acceptance is claimed.

This guide recasts the first four tutorial chapters as a contemporary American
comic world around a University of Auckland student, campus and Auckland City.
It covers playable-stage art, character motion, environments and necessary
integration. Chapter 5 retains gouache picture-book art; its new scenic stage
and numbering are covered by the [5-3 guide](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md).

## 1. Decisions and scope

| Status | Content |
| --- | --- |
| User confirmed | Remake Chapters 1–4 tutorial art in an American comic style; UoA student identity, campus/school/city scenes and recognisable Hiwa, white ClockTower, skyline and Sky Tower. |
| Proposed here | Campus-to-stage mapping, chapter names, palette, character A/B concepts, asset batches and sequence. These could change during selection and must not be described as already selected. |
| Preserved | Stable IDs of 14 stages, Movement Intent, Ground Jump, non-camera sensor meaning/thresholds, terrain, retry and save rules. Only former 3-4 moves to 3-3; remove colour/brightness mechanisms and dependencies. |
| Architecture references | User photographs for ClockTower/courtyard; verified facade-supplier project photographs for Hiwa, with source/hash records. Interiors are game designs, not factual building tours. |
| Excluded expansion | No new teaching mechanisms, button-system redesign, Web editor asset pack or public-stage capability; no new dedicated art for the four historical device labs. |

This was an explicitly authorised later official-content expansion. Placeholder
art in the historical [MVP](FIRST_RELEASE_MVP.md) and
[implementation guide](FIRST_RELEASE_IMPLEMENTATION_GUIDE.md) did not prohibit
production art. Shared simulation, offline use and data boundaries still applied.

**An art remake is not a difficulty remake.** The new scenic 5-3's no-trap rule
does not apply to tutorials. Preserve jumping, gaps, hazard recognition and
short retries. Do not turn harmful spikes into innocent-looking grass or change
collision heights to fit prettier stairs.

## 2. Source baseline and stage list

The frozen baseline was `adc2eac` on
`feat/66-hobbiton-mordor-journey-stage-5-3`, checked against
[campaign.json](../apps/mobile/assets/levels/campaign.json),
[CampaignLibrary](../apps/mobile/lib/campaign/campaign_library.dart),
[Mobile README](../apps/mobile/README.md) and the
[campaign guide](SWAYBOUND_CAMPAIGN.md). Recheck source before implementation.

The baseline contained **15 story stages**; removing the camera-only stage left
**14: 4 + 3 + 3 + 4**. `uncover-lab`, `ambient-lab`, `pressure-lab` and `region-lab`
were separately listed device experiments, not Chapter 4 or a sixteenth tutorial.
They have since been retired from the current journey.

Historical asset titles for `prism-observatory` and `chime-relay` contain 2-3 and
2-4, while registered numbers are 2 and 3. `OfficialLevel.title` rewrites their
prefixes. This guide uses **runtime 2-2 and 2-3**, with stable IDs to disambiguate;
an art task must not clean up old map titles and thereby change hashes.

### 2.1 Proposed chapter atmosphere

| Chapter | Working visual theme | Atmosphere / palette | Landmarks |
| --- | --- | --- | --- |
| 1 | Finding My Way | Clear blue, cream, brick red; legible daylight paths | Lawn courtyard, teaching corridors, Hiwa exterior and walkways |
| 2 | A Campus of Signals | White stone, teal, honey yellow; architectural/light variation | ClockTower, courtyard, glass teaching building, sound workshop |
| 3 | Listening to the City | Blue-green, coral, violet accents; exhibitions/student life | Rehearsal room, library, art workshop, theatre |
| 4 | Across Auckland | Warm afternoon to blue-violet dusk; wider skyline | Hiwa looking back, city paths, waterfront, Sky Tower silhouette |

These organise art only; initial integration need not rename stages, menu text
or identities. The campus route is a game composition, not a real interior tour.

### 2.2 Stage mapping and preserved teaching

| Runtime position / stable ID | Existing teaching | Proposed presentation | Integration checks |
| --- | --- | --- | --- |
| 1-1 `firstlight-quay` | Movement, short/held Ground Jump, one-way platforms, checkpoints, hazards/gaps | Lawn courtyard, entry steps, campus paths; planters, low walls, open platforms | Distinguish pass-through ledges from solid ground; decorative long tables are not footholds. |
| 1-2 `sway-channel` | Board ferry, calibrate, left/right tilt, dock | Auckland waterfront teaching area with a small ferry and clear berths | Control area moves with the ferry; only onboard players drive it. |
| 1-3 `windridge-walk` | `tiltElevator`, forward/back tilt, high jumps | Hiwa exterior with fictional outside lift/walkway | Ground supports/tracks; do not claim the lift is a real Hiwa facility; show deck and pit edges. |
| 1-4 `prism-crossing` | Lower, hold and lock `foldingBridge` | Hinged campus waterside bridge in comic timber/metal | Unlocked bridge is not support; locked bridge is level; show pivot, clasp and far-bank contact. |
| 2-1 `north-garden` | North alignment / `compassBridge` hold | ClockTower courtyard directional mechanism | User-selected 12/3/6/9 face, 12 = north; retain target arc, progress and actual heading input. |
| 2-2 `prism-observatory` | Relative rotation, mirror aim, `prismBridge` | Glass-building optics gallery | Clear source → mirror → receiver; not a compass; no false solid light bridge before formation. |
| 2-3 `chime-relay` | `echoBellows`, microphone calibration, sustained sound | Student acoustic workshop | Follow the briefing's soft sustained voice, not the old summary's misleading brief-sound wording. |
| 3-1 `echo-workshop` | Two `rhythmLock` stations | Rehearsal room with two independent beat displays | Make two-/three-beat order visible; ambience is not player input. |
| 3-2 `quiet-gallery` | Voice versus quiet: `echoBellows` / `quietCrystal` | Library corridor and quiet reading courtyard | Distinct sound/quiet areas; preserve calibration, lock and retry rules. |
| 3-3 `shadow-theatre` | Rhythm Theatre: rhythm, traversal, checkpoints | Black-box theatre and student silhouettes | Two brightness mechanisms/gates removed; rhythm, goal gate, terrain and checkpoints retained. |
| 4-1 `wind-and-colour` | Campus Lift: elevator and high jumps | Hiwa walkways toward the city | Colour gating removed; elevator available initially but still onboard-controlled, with unchanged rail/speed. |
| 4-2 `needle-walk` | `stabilityBridge` and `prismBridge` | Elevated city path and distant Sky Tower | Separate steadiness/rotation parts; background roads must not look like support. |
| 4-3 `resonant-isles` | Rhythm unlocks ferry, then tilt drives it | Waterfront paths, islands and docks | Clear rhythm-before-boarding dependency; no hull/feet/waterline drift. |
| 4-4 `homeward-light` | Elevator, prism and rhythm combination | Dusk campus/city panorama; Sky Tower orientation | Colour device/gate removed; preserve the other mechanisms and existing goal, not landmark-based early completion. |

These are art mappings. If a real building cannot fit the current map, place it
in the background and use coherent fictional foreground geometry. A necessary
map change needs a separate gameplay delta, route review and hash audit; do not
hide it inside a visual-only commit.

## 3. Received photographic references

User photographs are archived byte-for-byte, unedited, for composition and
architecture references rather than direct runtime textures.

| Reference | Extract | Do not infer |
| --- | --- | --- |
| [UoA courtyard](assets/future-chapters-references/uoa-campus-courtyard.jpg) | Lawn, picnic tables, canopy, pale glass facade, vertical glass circulation, contrasting buildings, open sky | The user did not identify the building as Hiwa. Passers-by are not character portraits. |
| [ClockTower frontage](assets/future-chapters-references/uoa-clocktower.jpeg) | Pale stone, narrow central tower/clock, pointed windows, vertical ornament, doorway and entry steps | Do not turn photographic perspective into sloped playable surfaces or claim unseen sides/interiors are photographically reconstructed. |

Give ClockTower both a complete distant silhouette and a playable entrance
foreground. Preserve spire/proportions in the first, doorway/steps/railings in
the second. Redraw a landscape composition rather than cropping off the tower
or stretching architecture; extend the sky when necessary.

Hiwa needs a separate reference board. The university identifies it as a
recreation centre with sport/leisure facilities; use verified exterior imagery,
not an arbitrary glass tower.
[UoA Hiwa](https://www.auckland.ac.nz/en/news/2024/12/02/hiwa-recreation-centre-opens.html).
[UoA ClockTower](https://www.auckland.ac.nz/en/on-campus/our-campuses/landmarks-facilities/the-clocktower.html)
supports the landmark identity. Prioritise the user's visual references without
putting architectural history into gameplay hints.

Reference SHA-256 values:

```text
uoa-campus-courtyard.jpg
1fab3cc095277bb7b0ba63be0138c1f2f055c0ed8b45a2cbc94f527db6ebb308
uoa-clocktower.jpeg
9eeea7a0daaa3edc952ec56b505432847d702da90b9619d938b33075436390a6
```

## 4. American comic style

### 4.1 Difference from Chapter 5

| Aspect | Campus comic, Chapters 1–4 | Existing Chapter 5 gouache |
| --- | --- | --- |
| Contours | Confident variable-width ink, selective hatching | Value/local-colour boundaries rather than uniform heavy black outlines |
| Colour | Flat blocks, two/three clear shadow levels, selective halftone | Opaque gouache masses, soft hand-painted edges, fine paper grain |
| Space | Urban comic composition, background architectural perspective | Picture-book parallax and depth layers; both retain strict side-view play planes |
| Motion | Simple squash/stretch, accents and brief speed lines | Continuous body motion and restrained environmental particles |
| Decoration | Limited panel edges, chapter cards, environmental sound graphics | Painted atmosphere, light/colour and natural silhouettes |

Keywords: **contemporary American campus comic, confident variable-weight ink
lines, flat colour blocks, selective halftone, clear cel shadows, expressive but
grounded student proportions**. Do not specify a living artist or existing comic
character. American comic does not mean superhero armour, realistic muscles or
full-screen explosion lettering.

Panel borders belong in brief introductions or local decoration, never multiple
simultaneous play panels. Keep feet, goals, sensor hints and controls clear.
Real UI renders all buttons/tutorial text; generated lettering is not formal text.

### 4.2 Phone framing and layers

1. Far background: sky, skyline and landmarks with lighter ink/lower contrast.
2. Midground: buildings, windows, trees and walls; do not tile landmarks.
3. Play plane: paths/platforms/mechanisms with the clearest contact edges.
4. Characters: student and a few environmental people, not random obstacles.
5. Foreground: leaves, railings, columns and pots, without hiding mechanisms.
6. UI: reuse actual SafeArea/input components; signs must not resemble buttons.

Validate concepts at the existing landscape viewport and projected character
size. Buildings can be tall while the traveller stays small; supply separate
character close-ups. Keep door height, floor rhythm, lighting and stroke scale
consistent from concept to production.

## 5. Character and animation

Selected character: **C01-A v4**, combining v2 face/hair and v3 slim, unbranded
high-top shoes. A/B concepts below are selection history, not open decisions.

| Concept | Exploration | Shared requirements |
| --- | --- | --- |
| C01-A | Cream hoodie plus teal jacket/backpack, echoing Chapter 5 through hood/colour | Everyday student clothing, light shoes/bag, friendly and readable at small scale |
| C01-B | Hood-down light jacket plus shoulder bag/backpack, expressing student identity through hair/collar/objects | Same style, proportions, light and pose; differences in silhouette/clothing, not only recolouring |

Add a campus-student ↔ Chapter-5-traveller identity sheet showing shared shape,
colour, expression or clothing. The user selects the relationship; do not
silently alter approved 5-1/5-2/future-5-4 characters.

Minimum animation coverage: idle, both walking/running directions, take-off,
airborne, fall, landing, brief setback/recovery, boarding, stable standing,
disembarking, mechanism operation and completion. Audit actual logical states;
missing frames cannot be replaced with arbitrary whole-image scaling.

- Walk in side view, facing real movement; frontal expressions belong only in
  explicit idle or short performances.
- Define feet, hands, straps and carried-object anchors; keep proportions stable.
- Do not constantly obscure the face with a phone/book. The player operates
  sensors; a fictional character gesture is not evidence of real input.
- Brief sighs or looking down/up can suggest fatigue, without slowing controls
  or forcing the player to stop.

## 6. Terrain, mechanisms, checkpoints and exits

Every mechanism needs **inactive, available, running and locked/completed**
state sheets. UI text alone cannot replace missing state art. Reuse a behaviour
model with different materials, not fourteen independent mechanism runtimes.

| Object | Art requirements |
| --- | --- |
| Ground / ledges | Supported paving/earth/architecture; thin/open-bottom one-way platforms rather than solid walls contradicting pass-through rules |
| Bridges / lifts | Legible pivots, rails, cables, clasps and shore contacts; decoration follows real mechanism state |
| Sensor regions | Fixed campus device/ground mark with concise hint; shape and spatial ownership as well as colour |
| Hazards | Preserve collision and visibly unsafe shapes; select coherent comic teeth/barriers, never harmless crowds/animals as damage sources |
| Checkpoints | Grounded path lights, information pillars or rest markers with chapter variants and visible activation, not floating light columns |
| Exits | Door/arch/exit aligned with the actual goal contact range; decoration cannot complete early |
| Water | Fine wave edge, slow horizontal flow, shore masks; no water through banks or texture swimming during camera motion |

Furniture, lights and signs need supports; feet meet ground and seated bodies
meet chairs. Wide tables/railings/eaves need proportionate individual assets or
explicit assembly rules, not a stretched image.

## 7. Concept and production delivery

### 7.1 First selection batch

| ID | Content | Review focus |
| --- | --- | --- |
| C01-A/B | Front/side/back, matching small poses and cross-style identity sheet | Student identity, friendliness, Chapter 5 continuity |
| K01 | 1-1 playable courtyard keyframe from the supplied photo | Place recognition, platform/character scale |
| K02 | Hiwa exterior and lift walkway | Accurate verified facade reference; Hiwa v2 includes two university-name lines |
| K03 | Full ClockTower background and playable entrance | Tower silhouette; photo perspective does not distort play geometry |
| K04 | Library/workshop/theatre triptych | Interior distinction and sound/rhythm readability |
| K05 | Auckland dusk and Sky Tower | Separation from ground, urban character without competing with controls |
| T01/M01 | Terrain, bridges, lifts, audio/rhythm devices, checkpoint states | Visual cues match actual function |

Deliver C01, K01, K03 and K05 for selection before the rest. Label every image
candidate / selected / superseded and record exact ID/version. No full-chapter
batch before selection. The [P1 batch](../art/campus-comic/p1/README.md) records
C01-A v2 face/hair plus v3 shoes combined into selected v4, K05 v2 proportions
and K03 v1 edge halftone.

### 7.2 Production pack

`art/campus-comic/p1/` holds candidates, exact prompts, sources and gallery;
received photos remain in `docs/assets/future-chapters-references/`.
`production/` holds masters, prompts, measurements and integration checks.
Do not mix source images into build output.

- One character master/full atlas, with limited weather variants sharing anchors.
- Four chapters' far/mid/foreground sets, with separate Hiwa/ClockTower/Sky Tower
  landmarks instead of repeated background tiles.
- Shared pavement/wall/grass/soil/water materials and edges, declaring tileable
  and non-stretchable areas.
- Comic appearances/state frames for reused mechanism families and chapter
  variants of checkpoints/exits.
- Source, exact prompt, reference role, SHA-256, original size, crop, transparent
  margins, feet/hand anchors, draw order, placement and review status.

Preserve generated originals byte-for-byte as in 5-3. Use image tools for pixel
creation/correction; code performs declared manifest/export/measurement/runtime
crop/transform work. Reject atlas cells containing another character's hand or
cloak fragment. Inspect alpha on light/dark backgrounds, at 4× and phone scale
before animation integration.

## 8. Reuse and compatibility

Follow [ADR 0001](adr/0001-use-deterministic-kinematic-player-movement.md) and
[ADR 0004](adr/0004-alpine-ascent-and-reusable-themes.md). Art is presentation;
Theme does not create mechanisms or change collisions.

| Layer | Current entry under `apps/mobile/lib/` | Integration approach |
| --- | --- | --- |
| Physics/mechanics | `gameplay/world/level_simulation.dart`, `gameplay/movement/`, `world/mechanism_simulation.dart` | Reuse; do not clone controllers. |
| Standard stage page | `gameplay/level_screen.dart`, `gameplay/flame/level_game.dart` | Preserve input, menus, pause and lifecycle. |
| Paper presentation | `gameplay/flame/level_paper_scene.dart`, `paper_terrain.dart`, `paper_*` | Select comic art/renderer at an explicit official-stage appearance boundary; extract only genuinely shared drawing contracts. |
| Sensors | `gameplay/input/gameplay_sensor_input.dart`, `sensors/` | Preserve permission, calibration, activation regions, denial feedback and capture stop. |
| Progress/settings/audio | `campaign/`, `preferences/`, `gameplay/audio/` | Reuse; material changes do not require a new save format. |

The [Chapter 5 reuse audit](SWAYBOUND_CHAPTER_5_REUSE_REPORT.md) identifies shared
foundations and mainly chapter-orchestration duplication. Four new stage
runtimes, whole-app architecture migration or state-management dependencies are
unnecessary for an art remake.

Prefer local presentation selection by official stage ID, preserving map
`themeId` and content hash; Web/public stages retain existing presentation. If a
contract change is unavoidable, explain hash/resume impact first and run
cross-platform checks. Never turn art work into an undeclared schema refactor.

Material loading must not repeatedly restart sensors; hint changes must not
reconfigure input. Saving and small performances must not open `Take a breath`.
This plan excludes button redesign; art must respect the actual SafeArea.

## 9. Lessons from earlier Chapter 5 production

| Previous problem | Prevention | Evidence |
| --- | --- | --- |
| Attractive perspective unusable in side-view play | Establish footpath and actual character scale before architectural depth | Keyframe plus collision overlay |
| Crop fragments / frontal walking frames | Gutters and per-frame silhouette inspection | Light/dark contact sheets and bidirectional runtime recording |
| Floating furniture/actors/lights, stretched tables | Define foot/seat/hanging anchors and proportions | Gameplay camera and close-up checks |
| Foreground hides mechanisms/landings | Layer/anchor placement with clear path | Entire route and full mechanism animation |
| Repeated hints cause stutter | Separate display from capture lifecycle | Session counts and Profile frame timings |
| Automatic nodes open pause menu | Separate saving from explicit Pause | Two consecutive nodes without interruption; manual/background pause still works |
| Generation/install mistaken for experience | Record screenshots, tests, install and physical play separately | Revision, steps, result and unverified scope for each record |

Sources: [5-1 guide](SWAYBOUND_CHAPTER_5_LEVEL_1_GUIDE.md),
[5-2 guide](SWAYBOUND_CHAPTER_5_LEVEL_2_GUIDE.md),
[historical 5-3 guide](SWAYBOUND_CHAPTER_5_LEVEL_3_GUIDE.md) and
[revision log](SWAYBOUND_CHAPTER_5_LEVEL_3_REVISION_LOG.md). Old-stage tests do not
prove the new art passes.

## 10. Phases and rollback points

1. **P0 baseline:** record the original 15 IDs, runtime titles, hashes, maps and
   sensor behaviour; capture comparison images and progress fixtures.
2. **P1 concepts:** references, C01/K01–K05/T01/M01, then user selection,
   STYLE_BIBLE and SELECTION.
3. **P2 representative slice:** 1-1, a moving-platform stage, a sound/rhythm
   stage and ClockTower; inspect stroke scale, performance, input and saves.
4. **P3 chapter batches:** Chapter 1, Chapters 2–3, then Chapter 4, each with
   before/after evidence and an asset list rather than one unchecked replacement.
5. **P4 regression:** fourteen routes, mechanisms/recovery and the historical
   four-lab compatibility; reject retired camera mechanisms, retain QR scanning
   and keep Chapter 5 unaffected by global appearance switches.
6. **P5 device acceptance:** complete iPhone landscape play, Android build/launch
   and available physical tests, followed by local revisions from feedback.

Each independently reversible, validated milestone could receive a local commit;
no fixed count or one-commit-per-file rule. Separate generated sources,
integration and patches. The latest recorded delivery authority included
feature-branch commit/push/PR, excluding merge and direct main push.

## 11. Verification and acceptance

Confirm completion only from actual commands/output and art review. Follow
[Mobile README](../apps/mobile/README.md) and root checks with a matching SDK:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh analyze
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh test --no-pub test/campaign test/gameplay
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh test --no-pub
git diff --check
```

New export scripts require `--check` and their real command; do not claim a
nonexistent `check:campus`. Shared contracts/renderers/build assets also require
`npm run check` and `bash scripts/build-desktop-playtest.sh --test` for
compatibility, not editor feature expansion. Formal delivery needs actual
platform build/launch evidence; screenshots alone are insufficient.

- [x] Character/four-chapter direction selected; Hiwa/ClockTower/Sky Tower references established.
- [x] Fourteen retained story tutorials integrated; historical four-lab entry/logic covered by regression at that revision.
- [ ] Consistent campus ink/flat colour/halftone, distinct from Chapter 5 gouache.
- [ ] Retained teaching, hazard recognition, calibration and locks understandable in user/device review; colour/brightness teaching explicitly removed.
- [ ] No unsupported props, crop fragments, detached objects, stretching, frontal walking or foot sliding.
- [ ] Clear path, controls, safe areas and input hints; small text readable.
- [x] Completed records preserved by ID; removed/three changed-map resumes invalidated, other resumes preserved.
- [ ] Pause, background, checkpoint return, full restart and cold-start resume follow original rules.
- [ ] New appearance does not leak into Chapter 5/public maps; shared regression passes.
- [ ] Exact commands, frame/loading measurements, device tests and pending user acceptance recorded.

## 12. Implementation and remaining acceptance

[Production](../art/campus-comic/production/README.md) retains original art,
exact prompts, references and measurements. Fourteen stages select comic art
through the official entry; character animation reuses existing states and
shared simulation still drives mechanisms. Art, integration and camera
retirement were separately reversible local commits.

The [preview](../art/campus-comic/production/review/index.html) contains runtime
screenshots and character animation. Final user visual review, physical sensor
experience and device performance remained pending in this record. Automated
tests do not replace them. Later adjustments retain prior versions and reasons.
