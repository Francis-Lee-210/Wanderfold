# Campaign story cinematics implementation

Final status: the user completed iPhone testing and reported no issues on
3 October 2026. See [final acceptance and validation](FINAL_ACCEPTANCE.md) for the
accepted timings, restored normal saves and publication checks. The
[review history](REVIEW_FIXES.md) records the targeted art/player corrections.
The older build records below identify their own historical checkpoints.

Issue: [#104](https://github.com/UOA-CS734-S2-2026/project-implementation-journalocracy/issues/104).
Planning baseline: `383b963862bfc8e40539b2b5d96cbefcb1ce6d85`; implementation
base: `a49b8d2a9fb37037b7e9aa5de61d008a2a3d1475`. The user authorised committing,
pushing and opening a pull request from `feat/104-campaign-story-cinematics`
after acceptance. Merging remains outside this delivery.

## Delivered behaviour

The normal `lib/main.dart` Home action opens the first eligible story automatically.
Each page appears complete before its guided focus dissolves into a separately
illustrated landscape shot. Manual reading and reduced motion use direct cuts.
Pause, previous/next, transcript, explicit skip and return/bookmark are available.
The last panel holds for an explicit finish; replay never starts a level or writes
campaign/story progress. Backgrounding/focus loss pauses timing and audio; returning
requires Continue. A paused player also stops its frame ticker.

| Story | Boundary | Destination |
| --- | --- | --- |
| CG01 | First official Home entry on a fresh profile | Journey; no attempt recorded |
| CG02 | First eligible official 5-1 entry, including Next | 5-1 entrance; stage artwork prepared before the story when loading succeeds |
| CG03 | Genuine 5-1 completion | Normal results, then optional Next to 5-2 |
| CG04 | Genuine 5-2 completion | Normal results, then optional Next to 5-3 |
| CG05 | Genuine Sky Tower departure after panorama | Covered transfer to the playable orchard in the same 5-3 run |
| CG06 | Genuine final-door completion of 5-4 | Official-journey completion actions and return |

Journey controls label their adjacent stage boundaries. CG02 is available from
Chapter 4 only; CG05 is attached to 5-3. Locked controls cannot open a story and
load no thumbnail. Unlocked thumbnails reuse the first shot with a small decode.

Story progress lives in a schema-1 sidecar with two checksummed copies and a
serialized writer. Campaign schema 3, stage IDs, content hashes, clears, timing and
checkpoint formats are preserved. Outcomes distinguish watched, skipped and legacy
handled; bookmarks and pending handoffs survive interruption. Existing profiles
receive eligible replays without an introductory autoplay backlog. Legacy 5-4
access alone does not prove CG05. A valid orchard checkpoint or 5-3 clear does.
Corrupt/future saves are protected; failures expose retry/session-only behaviour.
A durable reset intent coordinates explicit journey resets. Retrying a failed read
retains actual outcomes earned during that session.

CG05 saves the tower boundary, suspends input/audio/time, records the outcome,
commits the covered orchard transfer, saves its checkpoint and only then clears
the intent. Recovery after the outcome re-arms a validated tower checkpoint once.
A removed/invalid checkpoint cannot authorize an orchard jump. The orchard exit
is still required to clear 5-3 and unlock 5-4.

## Art and visual evidence

[Production gallery](../../../art/story-cg/production/review/index.html) contains
8 overview pages, 30 independent shots and 32 actual Flutter player captures.
[Continuity](../../../art/story-cg/production/continuity.md) maps the accepted
condensed sequence to every narrative beat; the guide's 14 pages / 54 panels were
proposed counts, not a claim that those individual assets exist.
[Style/export contract](../../../art/story-cg/production/style-bible.md) and
[export hashes](../../../art/story-cg/production/export-manifest.json) identify the
exact runtime set. Four target ratios are 16:9, 19.5:9, 20:9 and 21:9.

The corrected classroom contains no teacher/lectern behind the student. The book
uses a thin hinged leaf and reader-facing printed scenery. CG03/04 main palette
trays use twelve wells; CG06 reveals the blank spread with the brush beside it.
Generated tiny distant props remain simplified. The rejected ten-well cyan edit
is preserved as source history but is not a runtime asset.

All thirty shot crops mathematically contain their authored essential bounds at
all four ratios. Captures exercise eight representative frames at each ratio with safe
insets and larger text. Book opening, classroom, full palette and final two-page
composition were visually inspected in the captured player. Previously accepted
art remains the reference for the other shots. These checks are distinct from
manual review of every transition and physical-device acceptance.

The 38 runtime PNGs total approximately 104 MiB on disk. Source width is about
1846–1916 pixels; no 3840-pixel master is claimed. The player owns/disposes bounded
page/shot images, with at most outgoing and incoming pairs during loading, decoded
at no more than 1920 pixels wide. The 48 MiB story investigation target is not a
measured whole-app/device memory guarantee. Music reuses the existing local
ambient track and settings; no new voiceover or separately animated effect layers
are part of this accepted still-and-camera presentation.

## Verification

Use Flutter 3.47.2 / Dart 3.13.2. Commands run from repository root:

```bash
python3 scripts/story-cg/build-art.py --check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --concurrency=4
STORY_CAPTURE_DIR="$PWD/art/story-cg/production/review" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub test/story/story_widget_test.dart --plain-name 'production artwork and controls'
git diff --check
```

Focused coverage includes catalogue validation, fresh/legacy eligibility, post-clear
recovery, corrupt/future sidecars, session retry merging, serialized writes, reset
recovery, input/lifecycle pause, image-load retry, bounded image ownership, Home
first play and replay byte invariance. The scenic test drives the actual panorama
and departure, interrupts after a durable story outcome, restores the tower and
verifies exactly one orchard commit and real orchard completion. Existing campaign
widget fixtures use explicitly handled stories so they continue to test the
original gameplay flows; new story tests exercise autoplay separately.

Initial command results and the normal-app build/install record are appended
below. Final user-reported acceptance is recorded separately in
`FINAL_ACCEPTANCE.md`; automated screenshots do not establish measured native
performance, and no such performance measurements are claimed.

## Initial automated results — 3 October 2026

Code checkpoint: `935e440`.

| Check | Result |
| --- | --- |
| Asset exporter `--check` | Passed: six stories, 38 byte-identical PNG exports, 30 independent shots |
| Full mobile `analyze --no-pub` | Passed, no issues |
| Full mobile `test --no-pub --concurrency=4` | Passed: 1001 tests, 3 existing platform/opt-in tests skipped |
| Focused story/campaign integration (before the final initial-page bookmark regression) | Passed: 39 tests |
| Four-ratio production capture command above | Passed: 28 screenshots from the actual Flutter painter and controls |
| `git diff --check` | Passed |
| Gallery local resource/link validation | Passed |

The skips are one Web-only mechanism test, the opt-in campus baseline capture,
and local private diagnostic evidence; no cinematic test was skipped. The final full run includes the added initial-page
bookmark regression: exiting before the first panel still resumes paused.

## Local rollback checkpoints

| Commit | Scope |
| --- | --- |
| `d6221b4` | Accepted direction and source-art baseline |
| `194f46f` | Corrected production sources, reproducible runtime export and asset registration |
| `fe6cbf2` | Guided player, sidecar storage and player/persistence tests |
| `935e440` | Official trigger/replay integration, prepared 5-1 artwork, orchard recovery and initial-page resume |

These checkpoints preceded the final user-approved refinements and publication.

## Normal iPhone build

Built from code checkpoint `935e440` with the regular entry:

```bash
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
```

Result: signed `build/ios/iphoneos/Runner.app`, 719.0 MB, version 1.0.0 (1),
bundle `nz.ac.auckland.cs734.swaybound`. All 38 CG images inside the built
`App.framework/flutter_assets` were compared against the export SHA-256 values
and matched. This is the normal Home/journey application, not a scene preview.

Installed successfully on the paired iPhone 16 Pro using `xcrun devicectl device
install app --device <paired-device> apps/mobile/build/ios/iphoneos/Runner.app`.
Then `xcrun devicectl device process launch --device <paired-device>
nz.ac.auckland.cs734.swaybound` reported successful launch. No uninstall, save
replacement or journey reset was performed. This confirms installation/launch,
not physical gameplay, sensor, frame-time, memory or complete-flow acceptance.
Existing progress exposes eligible stories through the journey replay controls.

User review should check full-page-to-shot pacing, the corrected book binding and
reader orientation, classroom background, palette continuity, final two-page
composition, interruptions and each real gameplay handoff. Record any problem by
CG title and displayed step number; the local commits above separate source art,
player/storage and campaign integration for targeted recovery.
