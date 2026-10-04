# Mobile scene loading and campaign entry polish — Issue #130

Baseline: `44d3d2cf3246f15b941a03441b3b69964577dc47` (`origin/main` fetched before creating `fix/130-mobile-scene-polish`). The previously merged #127 branch was not reused.

## Changes and reproduced failure

Friends Crossing contains three crumbling ledges (`chase-crumble-0`, `chase-crumble-1`, and `chase-crumble-2`). Its production scene loader previously included their `basalt-crumble-v2` animation sheet only in Lava Crossing. A sweep with the actual selectively loaded atlas reproduced a null-image exception in the Friends Crossing painter at world x = 1824. The painter could fail before drawing the traveller and restoring its canvas. The old scenic captures did not sample this middle section of the long route.

The loader now selects that sheet whenever the current map contains a crumbling ledge. Selective loading stays in place. The same full-route sweep passes after the fix; a real page test at the failing viewport checks joystick movement, action-button visibility, pause/resume and exception-free painting. Maps, physics, checkpoints and content hashes are unchanged.

Every 5-4 scene uses flat white title, Attempt and death-notice text. Home → **Play Official Levels** now opens a black screen with a white headphones icon to the left of “Turn on sound or wear headphones for the best experience.” It stays visible for two foreground seconds before the existing story/campaign flow continues. Repeated taps are guarded, background time does not consume the reading interval, reduced motion keeps the reading time, and cancelling does not subsequently open the journey. Each new Home entry shows the advice again.

## Expanded artwork audit

New tests use production controllers and their selected atlases, rather than loading every available sheet:

- Chapters 1–4: all 14 campus maps render with each stage's selected atlas over the full map bounds.
- 5-1: supported route samples in all four regions.
- 5-2: camera samples over the full height of all six regions with their deferred landscape cache.
- 5-3: route samples in all eleven regions, including transport where available.
- 5-4: supported route samples in all seven regions, including the formerly missed chase ledges.

Together these cover 42 maps/regions. Existing pose/scene captures, shared map themes, mechanism, transition, checkpoint and route tests complement the new route sweeps. No other missing selected sheet was found in these checked views and states. These samples are not a claim to exhaust every possible camera/input sequence.

## Retirement audit

Latest main already removed **Device experiments** and **Built-in workshop sample** from Mobile navigation, their obsolete runtime entry paths and their packaged level files. Chapters 1–5, Published stages and Enter workshop playtest remain available. No additional runtime deletion was necessary.

The four retired experiment IDs remain solely for old-save compatibility; test fixtures remain outside shipped assets. Shared/editor mechanisms and the retained first-fold debug room are still supported. A new asset-manifest regression confirms all five retired level files are absent from the Flutter bundle, while the official campaign files and first-fold remain packaged. Existing cleanup tests continue checking historical completions and checkpoint migration.

## Visual evidence

These are actual Flutter widget renders at 844 × 390, with test sensors/audio. The small-phone advice capture uses 568 × 320 and 2× text scaling. The death-notice screenshot drives the notice's death-count input; it does not claim a new death-physics test.

![Campaign audio recommendation](official-audio-notice.png)

![Recommendation on a small phone with large text](official-audio-notice-large-text.png)

![Friends Crossing at the former failing viewport with active joystick](friends-crossing-mid-route.png)

![Flat white death notice in Friends Crossing](friends-crossing-white-death-notice.png)

## Validation

Commands were run from the repository root with the existing Flutter SDK; no dependencies or toolchains were changed.

```sh
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m --reporter expanded
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:$PATH npm run check:art
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
```

- Static analysis: **no issues found**.
- Final full Mobile suite: **1,218 passed, 4 existing optional tests skipped** (4m 40s).
- Art checks: **passed**, including shared paper, brand, Wanderfold Mobile and Chapter 5 cue packs.
- iOS Profile build (`lib/main.dart`): **passed**; signed `Runner.app` built.
- Android Debug APK (`lib/main.dart`): **passed**.
- Direct inspection of both native packages: **passed**; all 18 official entry files, first-fold and the crumble artwork are present; all five retired maps are absent.
- `git diff --check`: passed.

The focused entry regression command also passed all 12 tests:

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --reporter expanded test/campaign/audio_notice_test.dart test/campaign/campaign_widget_test.dart test/campaign/campus_campaign_test.dart
```

An initial full run caught three new test assertions at exactly the animation's two-second endpoint. The pinned Flutter animation simulation completes on the next frame (`time > duration`). The tests now assert the notice is present at 1,999 ms and gone by 2,016 ms, including background/resume and reduced-motion cases. Existing Home journey tests explicitly wait for the new notice; their navigation, story, progress and input assertions are retained. The final complete suite above passed after these test corrections.

To reproduce the widget captures:

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_SENSOR_CAPTURE=/tmp/wanderfold-130-captures bash scripts/flutter-tool.sh test --no-pub --concurrency=2 test/campaign/audio_notice_test.dart test/round_door/page_test.dart
```

The failure was first reproduced using `test/round_door/regional_assets_test.dart` before the loader fix: `companions at x=1824.0 failed to paint: Null check operator used on a null value`. The same test then passed after the fix and is included in the final full run.

## Remaining device acceptance

No new physical-iPhone gameplay acceptance is claimed. On the regular `lib/main.dart` build, enter official levels twice, then traverse Friends Crossing past its chase ledges, exercise pause/resume and confirm the white text on the physical display. Widget captures and successful native builds do not measure physical-device frame pacing or sensor behaviour.


## Follow-up: missing-image isolation and final owner feedback

The shared `GouacheAssets` renderer now handles an omitted decoded image without throwing out the remainder of the frame. It draws a bounded, visible paper placeholder while making one recovery request for that sheet. Recovery keeps the original decode-width budget and requests a repaint when the original artwork arrives, including on stationary previews. Failed reads leave the placeholder visible instead of retrying every frame. Disposed scenes reject and release late images without notifying old listeners.

This is protection against missing/failed artwork, not a claim that every possible rendering or device failure is impossible. Normal scenes keep their original art. Omissions remain observable through error diagnostics and a historical missing-image set even after repair; all regional sweeps and Chapter 5 pose captures explicitly require that set to remain empty. Thus the fallback cannot conceal a new production loader omission from these tests.

Fault-injection tests cover six animation frames sharing one missing sheet, a permanently failing read, leaving while repair is pending, and the real Friends Crossing page with terrain, ledges and both hero sheets removed simultaneously. The page retains visible controls, movement and pause/resume; the actual art returns after the held asset reads complete. These test-only injections do not change packaged artwork or production selection.

![Deliberately omitted images remain visible while their reads are held](recovery-pending.png)

![The same page recovers its original artwork](recovery-complete.png)

The owner subsequently requested three additional presentation changes:

- All gameplay titles, Attempt counters and death notices now use a single flat white color, including Chapters 1–4, all Chapter 5 scenes and ordinary-map HUDs. No outlines or shadows were added. Normal menu typography is unchanged.
- Official campus and 5-4 jump landings no longer play `SoundCue.landing`. The 5-1 and 5-2 controllers already have no landing-audio path; 5-3 has no jump. Landing physics and haptics remain in place. Custom-map audio remains supported, so its shared landing asset is retained.
- Remove only the manually drawn `0xff273c32` rectangle at the Watermill Orchard sluice. The painted sluice, moving leaf, float, sign and water mechanics are retained. Before/after real-widget captures differ only within screen rectangle `(283, 275)–(305, 297)` at 844 × 390.

![Watermill Orchard before](orchard-before.png)

![Watermill Orchard after removing the flat green patch](orchard-after.png)

![White title and Attempt in Chapter 1](campus-white-labels.png)

The follow-up validation used the same installed SDK and production entry point:

```sh
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
bash scripts/flutter-tool.sh analyze --no-pub
bash scripts/flutter-tool.sh test --no-pub --concurrency=2 --timeout=2m --reporter expanded
bash scripts/flutter-tool.sh build ios --profile --no-pub --target lib/main.dart
bash scripts/flutter-tool.sh build apk --debug --no-pub --target lib/main.dart
SWAYBOUND_CAMPUS_ART_CAPTURE=/tmp/wanderfold-130-white-campus bash scripts/flutter-tool.sh test --no-pub --reporter expanded test/campaign/campus_art_test.dart --plain-name 'fourteen official entry screens fit phone'
SWAYBOUND_SENSOR_CAPTURE=/tmp/wanderfold-130-resilience-captures bash scripts/flutter-tool.sh test --no-pub --reporter expanded test/round_door/render_recovery_test.dart
```

- Static analysis: **no issues found**.
- Complete Mobile suite: **1,223 passed, 4 existing optional tests skipped** (4m 03s), including normal-art audits, missing-image fault injection, official/custom-map audio and white-label regressions.
- iOS Profile build: **passed**; signed `Runner.app` built.
- Android Debug APK: **passed**.
- Dedicated white-label capture: **passed** across all 14 official campus entry screens; actual renders were inspected.
- Final recovery capture: **passed**; held-read and restored-art screenshots above were inspected.
- `git diff --check`: **passed**.

Physical-iPhone playback and frame pacing remain unverified for these follow-ups.
