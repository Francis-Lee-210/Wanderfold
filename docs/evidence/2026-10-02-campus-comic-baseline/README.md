# Chapters 1–4 campus comic remake: P0 baseline

Captured on **2026-10-02, Pacific/Auckland** from
`f9633a8e37c7782a4d1088ea09a8ef485c78dcdd`, on
`feat/90-remake-chapters-1-4-campus-comic-artwork`, for [Issue #90](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/90).

The baseline preserves the **existing** fifteen tutorial stages before any
artwork or camera-colour gameplay change. Runtime code, maps, campaign order,
assets, dependency locks and user save files were not modified. Only evidence,
documentation and an opt-in capture/check tool were added.

## Latest scope decision

The user's 2 October instruction supersedes the earlier requirement to retain
all teaching mechanisms in the [art guide](../../SWAYBOUND_CHAPTERS_1_TO_4_COMIC_ART_REMAKE_GUIDE.md)
and Issue #90: **remove camera colour-matching teaching from Chapters 1–4**;
these chapters teach the foundations, while theme-specific Chapter 5 mechanisms
do not require their own earlier tutorials. This is a gameplay change in
addition to the comic artwork. P0 records its pre-change state, not permission
to silently choose a replacement route.

The exact stage retirement/replacement, remaining-stage numbering, geometry,
content hashes and continuation handling still need an explicit change design.
The current count of fifteen is the frozen baseline, not a decision that the
final campaign must still contain fifteen tutorials. No colour lesson is removed
by this baseline. The remote Issue has not been edited to reflect the new scope.

| Affected stage | Current colour dependency | Later change must address |
| --- | --- | --- |
| 3-3 `colour-garden` | `red-lens` → red gate and green-lens enablement; `green-lens` → green gate | Whether to retire or repurpose the complete stage; old clears, last-stage selection and resumes. |
| 4-1 `wind-and-colour` | `colour-lock` gates access before the tilt elevator | Colour removal must leave an intentional, traversable route and truthful briefing. |
| 4-4 `homeward-light` | `home-colour` → final colour gate after elevator, prism and rhythm | Preserve the intended finish/unlock boundary and review old checkpoints. |

`shadow-theatre` uses **camera luminance** and `shadowGate`, not colour hue.
Removing colour teaching does not implicitly retire that stage, the shared
camera subsystem, QR scanning, laboratories, imported maps or public contracts.
All currently bundled Chapter 5 region maps contain no `colourLens` or
`cameraHue` channel. This was checked against source, not inferred from titles.

The wider narrative, scenic 5-3, renumbering the current Round Door stage to
5-4, NZ travel scenes and transitions are deferred to the existing
[scenic guide](../../SWAYBOUND_CHAPTER_5_LEVEL_3_SCENIC_JOURNEY_GUIDE.md).
The three standalone storyboard CG sequences remain excluded. No Web editor
artwork, new teaching mechanism or architecture migration is included here.
The no-trap rule belongs to the future scenic stage; existing tutorial hazards
remain present in this pre-change baseline.

## Retained artifacts

- [Stage table](stage-table.md): all fifteen stable IDs, runtime titles, stored
  titles, input channels, hash prefixes and individual picture links.
- [Stage baseline](stage-baseline.json): full canonical content hashes and file
  byte hashes; exact summaries/briefings, dimensions, terrain counts, entities,
  component versions/parameters, activation bounds, transport tracks and links.
  It also freezes the four lab and three Chapter 5 manifest entries and 405
  tracked source/resource hashes, including the original reference photographs.
- [Map snapshots](maps/): original bytes for fifteen V2 maps plus the entire
  campaign manifest. The source commit retains all other runtime resources.
- [Before-art gallery](gallery.html): fifteen 844 × 390 gameplay entry pictures
  and fifteen complete-map pictures. Click a full map to inspect its native size.
- [Capture index](capture/capture-index.json): byte counts, SHA-256 values,
  viewport conditions and evidence provenance for the generated artifacts.
- [Route results](capture/route-results.json): eight existing directed routes
  complete through the real simulation, with zero deaths. Their derived input
  origin is `equivalent`; this does not demonstrate native sensor acquisition.
- [Save samples](capture/saves/): eleven explicitly **synthetic** fixtures:
  fresh v2, all fifteen stages cleared in v2, legacy v1 with the retired Garden
  Steps record, and eight route-derived checkpoint saves. The legacy checksum
  is generated with the real codec's canonicalisation. All samples are decoded
  and each checkpoint is restored by the production runtime during capture.

The full maps use `LevelPaperScene` at 32 pixels per tile after 120 idle ticks,
with initial mechanism states. Gameplay pictures use the actual `LevelScreen`,
production paper theme and Flame scene; only native devices and audio are test
substitutes (`FakeDevice` without readings and `AudioProbe`). Screens use DPR 1,
844 × 390 and safe insets 47/0/47/21. They are current renderer evidence, not
concept art, collision overlays, videos, Home-to-stage interaction recordings
or proof of completing all fifteen routes on a phone.

## Behaviour to compare before and after

The exact authored thresholds and positions are retained per entity in the JSON,
and the relevant source bytes are identified in `sourceFiles`. Read these
together with [campaign behaviour](../../SWAYBOUND_CAMPAIGN.md) and
[sensor interaction](../../SWAYBOUND_SENSOR_INTERACTION.md).

| Boundary | Current behaviour |
| --- | --- |
| Identity and order | 4 + 3 + 4 + 4 tutorials; four independent labs; three Chapter 5 stages. Display numbering is independent of map title/hash. Prism Observatory still stores `2-3`; Chime Relay still stores `2-4`. |
| Movement | Fixed step 1/120 s; speed 192; gravity 1536; jump velocity −544; jump cut 0.45; Coyote Time 0.1 s; Jump Buffer 0.12 s; player half-size 10 × 14. Full defaults remain in `gameplay/movement/game_tuning.dart`. |
| Support and hazards | Solid Platform and one-way support remain distinct; existing spikes and out-of-bounds death remain real hazards. Completion occurs through runtime goal/landing rules. |
| Ferry/elevator | Board before driving; fresh neutral input ≤120 for 180 ms arms motion; deliberate input ≥220 starts travel. Positive tilt X moves right; positive tilt Y moves up. Leaving/missing input stops transport. Ferry return needs disembark/reboard; elevator rearming can occur onboard. |
| Bridges | Folding and compass/prism bridges lock; the stability bridge is timed. North Garden uses compass definition 2 (absolute heading, ±30°, 1 s). Observatory uses prism definition 2; Needle Walk/Homeward retain definition 1. |
| Sound | Two seconds of quiet calibration; sustained sound, discrete rhythm and quiet are distinct. Game audio is stopped while microphone capture is owned. Noise/unavailable readings are not success. |
| Colour | Explicit Start aiming / Stop aiming, central rear-camera sampling and circular preview; completion, leaving the mark, pause and backgrounding close capture. Four lenses across three maps use the thresholds preserved in JSON. |
| Shade | Lit-reference calibration precedes covering the camera; `cameraLuminance` is distinct from hue and native ambient light. |
| Capture lifetime | One selected eligible mechanism owns input; stale/held samples are cleared on interruptions. Hint text changes and automatic checkpoint saves must not restart acquisition or open Pause. |
| Existing clears | Stable IDs preserve unlocks. Best statistics belong to a map hash; a newly completed changed map starts new hash-specific bests. Retired records are not deleted on load. |
| Checkpoint recovery | v2 progress stores per-stage continuations; v1 progress still decodes. Same map/rules restore paused, add one attempt and no death, retain elapsed ticks/provenance and roll back to checkpoint mechanism state. Capture handles/held inputs are not saved. |
| Writes/restart | Two checksummed rotating files under Application Support `swaybound/campaign-v1/`. Save and leave awaits persistence; failure offers retry. Full restart/completion clear that stage's resume. A changed map/rules continuation cannot be promised to remain valid. |
| Regression boundary | Existing chapter-five IDs/content, labs, settings, menus, audio, sensors, QR/public/workshop behaviour and reference-photo bytes remain unchanged. |

The Mobile README's sentence that Chapter 2 "skips 2-2" is stale; the current
manifest and `OfficialLevel.title` produce 2-1, 2-2, 2-3. This freeze records
actual data without changing the historical map titles. Chime Relay's sustained
sound semantics come from its briefing and runtime, not the older short-sound
summary wording.

## Validation and reproduction

The pinned installed environment is Flutter 3.47.2, Dart 3.13.2. Preparation used
`SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh pub get --enforce-lockfile`;
the tracked lockfile did not change. Newer package notices were not upgrades.
Commands below run from the repository root, with that SDK exported:

```sh
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
python3 scripts/campus-comic/freeze-baseline.py --check
SWAYBOUND_CAMPUS_CAPTURE=/tmp/swaybound-campus-p0-new \
  bash scripts/flutter-tool.sh test --no-pub \
  test/campaign/campus_baseline_capture_test.dart --reporter expanded
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub test/campaign test/gameplay --reporter expanded
bash scripts/flutter-tool.sh test --no-pub --reporter expanded
git diff --check
```

Use a **new** capture output directory; the exporter refuses to overwrite files.
It is opt-in and is skipped by ordinary test runs. The Python snapshot command
without `--check` also refuses to overwrite the retained baseline. `--check`
compares the frozen snapshots and source hashes with the current checkout; a
later intentional gameplay or art change should be reported as a delta, not
fixed by replacing the old baseline. Documentation-only commits can change HEAD
without invalidating unchanged runtime bytes.

| Command | Result in this run |
| --- | --- |
| `python3 scripts/campus-comic/freeze-baseline.py` | PASS: original-byte snapshot captured at the source commit above. |
| `python3 scripts/campus-comic/freeze-baseline.py --check` | PASS: fifteen stages, sixteen snapshots and 405 source/resource hashes unchanged. |
| `SWAYBOUND_CAMPUS_CAPTURE=/tmp/swaybound-campus-p0-capture-2 bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_baseline_capture_test.dart --reporter expanded` | PASS: 3 checks; all fifteen canonical hashes checked by the production parser, 30 PNGs, eleven save fixtures and eight route results. [Log](logs/capture.log). |
| `bash scripts/flutter-tool.sh analyze --no-pub` | PASS: no issues. [Log](logs/analyze.log). |
| `bash scripts/flutter-tool.sh test --no-pub test/campaign test/gameplay --reporter expanded` | PASS: 507 tests, 2 skipped. [Log](logs/focused.log). |
| `bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | PASS: 947 tests, 2 skipped. [Log](logs/full.log). |
| `git diff --check` | PASS. |

Both suite skips are explicit: the existing Web-only station test and the new
opt-in evidence exporter (which passed separately above). The first exporter
development attempt failed to compile because a nullable `GameWidget.game`
accessor lacked an assertion; only the corrected export is retained here.
The application itself needed no fix. [Exit-code record](logs/results.json).
Stored logs omit trailing CLI whitespace; command results are unchanged.

All fifteen entry images were visually inspected; a complete Homeward Light
map was also inspected at full-map scale. An independent byte/hash pass verified
all 42 entries in `capture-index.json`. A temporary copy with one extra byte in
the Firstlight map was rejected by `freeze-baseline.py --check`; attempting to
recapture into an existing snapshot directory was also rejected. Neither check
changed runtime files or this retained snapshot. [SHA256SUMS](SHA256SUMS) protects
the evidence bundle itself and can be checked from this directory with
`shasum -a 256 -c SHA256SUMS`.

No Node/shared-contract or Web source changed, so the JS/TS, desktop-playtest,
iOS build and Android build suites were not run for this evidence-only change.

## Save-backup decision and later device evidence

**No real user campaign save was available for backup in this run.** The
read-only simulator query found no booted device; no `progress-0.json` or
`progress-1.json` was found in the installed simulator application support
paths examined. No phone container was exported, and no user progress was
altered. Synthetic fixtures preserve reproducible codec/runtime cases, but
do not substitute for the user's existing phone save. On 2026-10-02, the user
explicitly confirmed that real-phone save backup is not needed. It is therefore
not a P0 requirement, blocker or pending action. The existing save-compatibility
rules and automated regression fixtures still apply to subsequent changes.

This baseline includes source, current rendered images and automated results.
It does not claim fresh iPhone/Android build, install or launch acceptance,
physical sensor play, dynamic traversal video, mirrored-control/device-aspect
acceptance or Profile frame/memory measurements. Older dated evidence remains
historical. These are later implementation/acceptance checks, not missing work
required to close this source/render P0 baseline.

No bulk artwork production, gameplay removal or chapter renumbering was
performed as part of this freeze. The user authorized a local commit on
2026-10-02; push, Issue update, PR creation and merge remain outside this action.
