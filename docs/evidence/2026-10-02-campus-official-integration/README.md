# Campus tutorials in the official campaign

Delivery integrates main `0b97535` with the campus remake for issue #90. The
user explicitly authorized commit, feature-branch push and a PR in this request.
No PR merge, main push, device reset or private-save inspection is included.

## Result

Run the ordinary `lib/main.dart` application and choose **Home → Play official
levels**. Chapters 1–4 contain 14 campus comic stages (4 + 3 + 3 + 4), followed
by the four current Chapter 5 stages. The application uses the existing paper
theme, `LevelHud`, `ThumbControls`, `LevelMenuPanel`, settings and campaign
completion actions. Title and Attempt text now have no background fill. There
is no separate campus menu, release-only route or duplicated controller.

The approved C01-A v4 character, K05 v2 scale, halftone/CMYK edges, clock bridge,
bilingual university signs and eight extended phone backgrounds are retained.
Asset bytes and measurements equal the preserved pre-integration milestone.
Gold activation areas, hints, locking and transport feedback remain driven by
the existing simulation. The current gallery includes updated HUD captures at
16:9, 19.5:9, 20:9 and 21:9.

The user's camera-retirement amendment supersedes the original issue's
15-stage/camera-preservation requirement: remove camera-only `colour-garden`,
retain `shadow-theatre` as 3-3 Rhythm Theatre, and remove camera dependencies
from 4-1 and 4-4 while retaining their other mechanisms and geometry. Completed
records survive; removed/changed-map continuations use the existing warning
and restart path. Historical camera maps remain readable but fail simulation
and public/playtest capability validation. QR capture/decoding remains intact.
Story CG implementation remains outside this PR. The later user-requested
[six-sequence guide](../../SWAYBOUND_STORY_CG_GUIDE.md) is included as planning
only; samples, production and functionality have not started.

## Main integration and recovery

The feature branch had never been published. Before integration the verified
background milestone was committed as `4ce7330`, and local recovery branch
`codex/90-campus-before-main-integration` retained it. The twelve unpublished
milestones were then rebased onto main, without force-pushing or merging a PR.
The rebased background milestone is `b288ce4`. Earlier evidence files record
their historical pre-rebase SHAs and results, not current release acceptance.

Eight files had textual conflicts. Resolutions retain both asset directories,
update totals to 18 story stages plus four experiments, and keep main's complete
schema-v3 progress and section-checkpoint implementation. The temporary campus
v2 writer is superseded by main's v1/v2-to-v3 migration, including validated
legacy access to 5-4. Unknown future formats remain protected. Explicitly
retired tutorial continuations are discarded; temporarily absent stage
continuations remain preserved. The compatibility tests cover both cases.

All four Chapter 5 manifest records, art and controllers equal main. The
scenic 5-3/round-door 5-4 ordering and hashes are unchanged. No dependency,
lockfile or database migration was introduced. Conflict-owner discussion,
non-author approval and GitHub required checks remain gates before any future
merge; this record does not claim those human reviews occurred.

## Verification

Commands ran from the repository root using:

```sh
export SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter
export SWAYBOUND_NODE_BIN=/Users/rione1/.nvm/versions/node/v24.20.0/bin
```

| Command | Result |
| --- | --- |
| `python3 scripts/campus-comic/build-art.py --check` | 14 byte-identical PNG masters, 45 sprite regions; hashes/crop bounds passed. An additional audit checked all 31 production source, prompt and reference records, including superseded inputs. |
| `SWAYBOUND_SENSOR_CAPTURE=/tmp/campus-official-ui bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_campaign_test.dart test/campaign/campaign_widget_test.dart test/campaign/campaign_test.dart test/campaign/progress_v3_compatibility_test.dart test/campaign/round_door_campaign_test.dart test/campaign/scenic_handoff_test.dart --reporter expanded` | 26 passed, one opt-in private-save diagnostic skipped. The strengthened campus entry/movement/safe-area/Chapter 5 readiness fixture also passed separately after the full capture batch. |
| `SWAYBOUND_CAMPUS_ART_CAPTURE=/tmp/campus-official-art bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_art_test.dart test/campaign/campus_backdrop_test.dart --reporter expanded` | 11 passed; 56 stage-entry captures, 10 mechanism-state renders, background coverage/aspect/anchor checks. |
| `bash scripts/flutter-tool.sh analyze --no-pub` | No issues. |
| `bash scripts/flutter-tool.sh test --no-pub --reporter expanded` | 981 passed, 3 existing/opt-in skips. |
| `bash scripts/node-tool.sh npm run check` | Passed: Web 355, API unit 11, contracts 63, local-services 7; lint, types, reproducible assets and production builds. Existing Web chunk-size warning remains. |
| `bash scripts/node-tool.sh bash scripts/build-desktop-playtest.sh --test` | 38 runtime checks and compiled bridge passed: 20 V2 maps, 17 stations, two vehicles, cavern, Alpine and all seven round-door maps. |
| `bash scripts/node-tool.sh node scripts/generate-campaign-levels.mjs --check` | Eight revised tutorial maps and campaign manifest reproduce exactly. |
| `bash scripts/node-tool.sh node scripts/scenic/build-level.mjs --check` | Eleven safe scenic scenes and their campaign identity reproduce exactly. |
| `python3 scripts/scenic/build-art.py --check` / `python3 scripts/scenic/build-audio.py --check` | 107 masters / 319 sprites and the regional loops, effects and duet verified unchanged. |
| `bash scripts/flutter-tool.sh build ios --release --no-pub --target lib/main.dart` | Signed Release build passed; Xcode 28.4 seconds, Runner.app 600.9 MB. All 14 campus image hashes and all four Chapter 5 manifests match the built bundle. |
| `git diff --check` / `git check-ignore -v .agents/skills/flutter-add-widget-test/SKILL.md` | Passed; project Skills remain ignored and untracked. |

An initial full mobile run caught an obsolete baseline assertion that predated
main's appended scenic entry. The fixture now accounts for that entry; separate
campaign tests continue checking the sorted 5-1 → 5-2 → 5-3 → 5-4 order. The full
suite then passed. No production map was reordered to satisfy a test. The new
widget fixture also moved real asset I/O to setup, outside Flutter's fake clock.

The full-PR `git diff --check origin/main...HEAD` reports one preserved trailing
space in `art/campus-comic/production/prompts/campus-mechanisms-v1.txt:6`. That
file records the exact generation input and its hash; those bytes are retained.
The check excluding that single provenance file passes:

```sh
git diff --check origin/main...HEAD -- . ':!art/campus-comic/production/prompts/campus-mechanisms-v1.txt'
```

## UI evidence and limits

All images here are actual Flutter widget/Flame captures at 844×390 with phone
safe-area insets, **not iPhone screenshots**. The Home fixture uses in-memory
prerequisite clears to enter every campus stage. It verifies matching HUD text
without a background, shared button types, pause/guide/restart navigation,
Settings → mirrored controls, and returning to the journey. For the 4-4 handoff,
the fixture starts on the final safe bank; its actual exit callback unlocks 5-1
and Next replaces the route. Complete mechanism traversal is separately covered
by the campaign route tests. Existing Chapter 5 tests verify scenic resume,
completion, 5-4 unlocking and the round-door finale.

![Official Chapter 1 selection](campus-chapter-1.png)
![Normal campus gameplay with unfilled HUD text](campus-playing-firstlight-quay.png)
![ClockTower gameplay](campus-playing-north-garden.png)
![Shared campus pause menu](campus-pause.png)
![4-4 completion offers 5-1](campus-completed.png)
![The next route opens Chapter 5](campus-next-chapter-five.png)

At the initial integration handoff, the normal-entry Release binary had been
built but not installed. The follow-up installation below supersedes that
installation status. Fresh iPhone/Android gameplay, hardware sensors,
sustained frame pacing, thermal behavior and memory remain unverified. Tests,
installation and launch do not constitute the user's final visual acceptance.

The API database integration suite and a new interactive browser journey were
not rerun; this delivery changes neither database schema nor browser UI.
Public camera capability rejection is covered by the API unit and compiled
runtime checks. Image source/provenance is recorded; the human author remains
responsible for permissions and applicable AI-use acknowledgement.

## Story-guide and iPhone follow-up — 2 October 2026

Added the English six-sequence story CG plan and links from the mobile README,
campaign and campus guides. The user clarified that **Sky Tower → CG05 → the
existing 5-3 orchard closing → 5-4** must be preserved. This is documentation
only; no CG assets, runtime, save schema or current scene order changed. The
campaign guide's stale 19-stage count is corrected to the current 18.

The existing signed Release from runtime `9c0cba9`, built from ordinary
`lib/main.dart`, was installed in place on the connected iPhone 16 Pro. No
uninstall, save reset, private-save inspection or backup was performed.
All fourteen campus PNG hashes and all four Chapter 5 stage manifests were
rechecked against the installed bundle input and matched current source.

| Command / check | Result |
| --- | --- |
| `xcrun devicectl device install app --device <connected-device> apps/mobile/build/ios/iphoneos/Runner.app --json-output /tmp/campus-story-install.json` | Successful in-place installation of `nz.ac.auckland.cs734.swaybound`; device identifier omitted here. |
| `xcrun devicectl device process launch --device <connected-device> --terminate-existing nz.ac.auckland.cs734.swaybound --json-output /tmp/campus-story-launch.json` | First attempt was blocked by device lock. After the user unlocked the phone, the same command succeeded. This proves launch, not gameplay acceptance. |
| Guide structure/local-link validation with Python | 18 sections, six detailed CG storyboards, six stable sequence IDs, 23 valid local links and balanced fenced blocks. Orchard continuity and final lettering requirements checked. |
| `git diff --check` and project Skills ignore check | Passed for the documentation follow-up; Skills remain ignored/untracked. The earlier full-PR exact-prompt whitespace exception remains unchanged. |

Application suites were not rerun for this documentation-only addition. The
runtime and asset validation above still applies to `9c0cba9`; future CG
functionality has no implementation or test-pass claim. PR wording is aligned
with the repository template and the earlier Chapter 5 PRs, retaining actual
evidence, pending human declarations and device-acceptance boundaries.
