# Scenic 5-3 implementation and playtest handoff

Date: 2026-10-02. Issue #91. Branch: `feat/91-nz-scenic-stage-5-3-round-door-5-4`.

Playtest follow-up: the [Sky Tower progression repair](evidence/2026-10-02-sky-tower-progression/README.md) fixes apparently stationary travel in the fixed Auckland street and tower compositions, with tower continuation, completion and downstream 5-4 regression checks. The broader [scenic refinement specification](SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_REFINEMENT_SPEC.md) remains separate pending work.

The normal offline campaign now contains **19 story stages and four device labs**. Chapter 5 runs through Glowworm Cavern, Alpine Ascent, **The Colours Along the Way (5-3)**, and **Beyond the Round Door (5-4)**. No campaign progress is pre-cleared. All work is local: no push, pull request or merge.

## Play the implementation

From the repository root, with the documented Flutter 3.47.2 / Dart 3.13.2 toolchain:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh run --profile --target lib/main.dart -d <device-id>
```

Open **Play official levels → Chapter 5 → 5-3** after completing 5-2. For immediate inspection without changing campaign saves:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/flutter-tool.sh run --profile --target lib/scenic_main.dart -d <device-id>
```

That preview has a region selector in Pause and separate native two-slot saves under `swaybound/scenic-production-preview`. Its browser version stores progress only for the current session:

```bash
SWAYBOUND_FLUTTER_SDK=/path/to/flutter bash scripts/scenic/build-preview.sh
python3 -m http.server 8769 --bind 127.0.0.1 --directory apps/mobile/build/scenic-production-web
```

Open `http://127.0.0.1:8769`. The temporary wrapper does not add Web authoring support or change the mobile platform configuration. A browser is useful for inspection, not evidence of iPhone performance or persistent native recovery.

Touch arrows or A/D move; Jump/Space hops on land. Near a landing choose **Board**, then move right to travel, release to coast, or press left to brake and return. Slow near the far landing and choose **Disembark**. **Take a moment** starts an optional performance. **Continue walking** or E shortens that performance without clearing the stage. Pausing or backgrounding freezes travel and the loading curtain. Resume is explicit. The final hill exit is the only completion trigger.

## Implemented route and presentation

| View | Travel and scene behaviour |
| --- | --- |
| Waipoua | Raised boardwalk, giant forest, separate foreground ferns, walking kiwi, seed-garden moments. |
| Te Paki | Boarding, prone sandboard poses, downhill acceleration, bounded speed and braking, foreground dune hiding the sea until the final descent. |
| Abel Tasman | Surfboard travel on a bobbing wave, feathered foam, safe landings, coast and reverse. |
| Rotorua | Safe boardwalk, coloured pools, bubbling and drifting steam; optional clearing moment. |
| Napier | Art Deco dusk, promenade, band and streetlights, evening music. |
| Queenstown | Lake and mountain plate, foreground shore, seated lookout moments. |
| Milford | Seated rowing poses with hull-based waterline anchors, alternating oar frames, quiet fjord, supported landing lookouts. |
| Tekapo | Lake, Church of the Good Shepherd and telescope props, starry sky and slow glints. |
| Auckland street | Approved street composition, Sky Tower fireworks, stone terrace and bystanders retained. |
| Sky Tower | Enclosed observation deck, floor and window structure, formal outfit; gradual painted-hill exit toward 5-4. |

Ten wardrobes have eight poses each. Frames 1–7 use the original Alpine traveller's right-facing head/hood angle; frame 8 alone may turn toward the viewer. Movement flips those side-view poses only when the player deliberately returns left. The three transport atlases follow the same hood rule. Exposed skin follows the accepted R04/R05 reference; actual gloves remain dark. No future magical cloak or brush is carried here.

The 27 formal PNG masters and 123 named sprites are exported unchanged; atlas rectangles and contact anchors are metadata. The [production gallery](../art/nz-scenic-journey/production/index.html) and [provenance record](../art/nz-scenic-journey/production/sources.json) retain prompts, hashes and references. Rejected production prompts/images were removed by an explicit list. The 39 files in the approved/historical concept collection were preserved.

Landscapes, material/prop atlases, actors, water/weather, foreground, loading covers and UI are rendered separately. Kiwi/fern, sand, wave-to-steam, mist, confetti, waterfall, stars and light covers are fully opaque before resource replacement. Outfits change underneath the cover. Reduced motion disables camera zoom and continuous bobbing/twinkling and reduces decorative curtain density.

Ten original synthesized regional loops and four movement cues follow the existing volume/music/effects preferences. The shared audio backend retains its normal four-player pool; scenic crossfades allocate one additional looping player. Pause/disposal invalidates queued audio synchronously, waits for player work to stop, and cannot resume from a late load. Audio failure permits silent play and still saves.

## Runtime and persistence boundaries

- `ScenicStage` verifies ten ordinary bounded V2 maps, hashes, fixed route dimensions, complete safe floors and side walls, and an allow-list of spawn/goal/checkpoint entities. There are no hazard, damage, oxygen or sensor mechanics.
- `ScenicRun` uses `LevelSimulation` and `PlayerMovementController`; optional movement tuning and horizontal force are additive shared hooks. Vehicle state, scene moments and scenic elevation are orchestration around that simulation.
- `ScenicController` owns resource loading, input/lifecycle eligibility, serialized checkpoint writes and audio. It preloads near an exit but commits only when the cover is opaque and the next artwork is ready. Pausing wins over decode completion. Retry retains the old committed region; stale decode results are disposed.
- `ScenicScene` only paints. `ScenicPage` uses the existing touch/keyboard adapters, preferences, thumb controls, HUD and paper menus. No microphone, camera or device sensor is requested.
- Checkpoints reuse the section envelope and local world checkpoint. Region and validated support position determine the outfit and transport; two per-region optional-moment bits persist. A landing restores ashore for deliberate boarding, while an interior transport checkpoint restores aboard at rest. Half a transition or an unfinished performance is never a saved truth.
- Progress schema 3 adds a dedicated legacy round-door access flag. Schema 1/2 Alpine or round-door clears preserve access. Resume-only legacy access is granted only after validating the actual round-door checkpoint. Invalid unrelated saves cannot erase that migration evidence. Fresh schema-3 saves need scenic completion.
- The old round-door ID is still `round-door-journey`, with content hash `06bc3db71ea3d8376f62b0a2f2925996d2d819f104489893ffb124fea2fdc1f0`. Its maps, gifts, art and local checkpoint format were not rewritten. Existing clears remain attached to that identity; no scenic clear is fabricated.

The Web editor, public level contract, API, Chapters 1–4 comic remake and three standalone story CG sequences are outside this implementation. The scenic player is not a fourth physics engine; region orchestration remains specific to this stage.

## Local recovery checkpoints

| Commit | Reviewable milestone |
| --- | --- |
| `e60cd69` | Existing round-door stage displayed as 5-4 with identity preserved. |
| `ed0ba0c` | Corrected formal wardrobes/transport art, approved Auckland compositions, reproducible exports. |
| `04d063d` | Regional ambience, movement cues and cancellable crossfades in the shared audio backend. |
| `b01e282` | Complete scenic route, campaign/save migration, controllers, real painter and page tests. |
| `5ea01d3` | Lookout contact and safe supports, regional curtain details, motion capture support. |

Later contact/presentation and evidence commits remain separate so the user can inspect or recover a meaningful stage. These are local commits on the feature branch.

## Validation and acceptance

The exact command results and screenshots are recorded in [the verification record](evidence/2026-10-02-scenic-journey/README.md). Reproduction commands:

```bash
python3 scripts/scenic/build-art.py --check
python3 scripts/scenic/build-audio.py --check
bash scripts/node-tool.sh node scripts/scenic/build-level.mjs --check
bash scripts/flutter-tool.sh analyze
bash scripts/flutter-tool.sh test
bash scripts/node-tool.sh npm run check
bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test
bash scripts/flutter-tool.sh build ios --profile --no-codesign --target lib/main.dart
```

The art measurement/export command uses Pillow without modifying master pixels. Use `SWAYBOUND_FLUTTER_SDK` and `SWAYBOUND_NODE_BIN` as documented by the repository. Production PNGs and audio are already checked in; playing does not require generating them.

Automated tests cover touch-only traversal of all ten views, no-death idle/reverse/jump boundaries, all three vehicle modes, optional moments, pause, stale loading, failed loading and retry, serialized failed saves, legacy access, invalid resumes, damaged-slot recovery, normal campaign entry, small landscape layout and real asset rendering. A scripted painter motion capture is visual inspection evidence, not a recording of a complete human phone playthrough.

**Remaining acceptance:** the user's complete physical-device playtest; measured device frame times, memory and thermal behaviour; final tuning of route density, camera framing, boarding/landing contact and sound balance. The unsigned iOS build is compilation evidence and needs signing before installation. Optional performance poses currently use short authored sprite sequences; finer body motion and additional scenery beats can be adjusted after the first playtest. These limits do not represent completed device acceptance.
