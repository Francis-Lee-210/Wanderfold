# Chapter 5-2 · Alpine Ascent — accepted revision evidence

Issue #55 · 2026-09-30, Pacific/Auckland · branch
`feat/55-mount-cook-ascent-stage-5-2`.

The user tested the installed iPhone revision and reported: **“这一关基本满意了，可以创建evidence了”**
(“Broadly satisfied with this level; evidence creation is authorized.”)
This records general user acceptance, not an assertion that every manual test
scenario or hardware/performance metric has been independently verified.

The official entry is **Play official levels → Chapter 5 → 5-2 · Alpine Ascent**,
unlocked by completing 5-1. The accepted revision includes the painted dual-peak
foreground, reusable wet/snow materials, two- and three-stone crumble sequences
in three traversal regions, the falling snowball, camp hospitality, protected
cliff crossings and the summit sunrise. It uses the existing campaign menus,
checkpoint storage and completion flow. No new crumbling ledges were added to
the cliff or cinematic regions.

## What this package establishes

| Evidence | Result and boundary |
| --- | --- |
| User device feedback | General satisfaction after installation on iPhone 16 Pro; user-reported, with no inferred checklist completion. |
| Installation and launch | The existing signed `lib/main.dart` profile build installed and launched successfully on the paired iPhone. Sanitized receipt facts and bundle hashes are in `verification.json`. |
| Current targeted tests | 42 Alpine/campaign checks passed; after final capture-hook adjustment, all 5 campaign widget tests passed again. |
| Current analysis and asset checks | Static analysis passed; all Alpine manifests, regions and audio passed the generated-file check; legacy campaign/art protection passed. |
| Earlier full regression | 878 Mobile tests passed with 1 existing skip before the final painter-order adjustment; the affected painter and menus were subsequently rechecked. Root checks passed with 185 Web, 8 API and 47 contracts tests. The shared desktop runtime passed 36 Dart checks and its compiled JavaScript bridge. |
| Visual records | Ten unchanged PNG captures from real Flutter widget/painter code. These are deterministic fixtures, **not iPhone screenshots**. |
| Asset inventory | 96 Mobile and 17 Web PNG exports match their source bytes and manifest hashes. The installed bundle's Alpine PNGs and campaign/region documents match the current checkout. |

The full test run is carried forward with its timing boundary rather than
presented as a new run. The current evidence pass changed only capture hooks in
an existing test and documentation; application behavior and artwork were not
changed. The capture hooks are opt-in through `SWAYBOUND_SENSOR_CAPTURE` and do
not affect the installed application.

## Representative frames

![Chapter 5 with Alpine Ascent selected](01-chapter-five.png)

| Frame | Provenance and purpose |
| --- | --- |
| [01 · Chapter selection](01-chapter-five.png) | Normal application widget tree, test-owned progression. Shows 5-1 and 5-2 together. No real device save was modified by the fixture. |
| [02 · Shared pause menu](02-campaign-pause.png) | Normal campaign widget tree after artwork loading; normal navigation, guide and restart controls, without inspection controls. |
| [03 · Rain bridge](03-rain-bridge.png) | Production painter at the deployed folding bridge; complete peaks, visible valley and warm timber decks. |
| [04 · Crumbling stones](04-crumbling-stones.png) | Production painter with an explicitly injected intermediate crumble frame. Topology and behavior are established by tests, not this still image alone. |
| [05 · First snow](05-first-snow.png) | Production painter at the snowline entry. |
| [06 · Camp tea](06-camp-tea.png) | Production painter at authored scene second 11; shared clothing and hospitality artwork. |
| [07 · Falling snowball](07-falling-snowball.png) | Production painter during the discrete falling phase; the ball remains visible over one-way crumble rocks. |
| [08 · Storm slope](08-storm-slope.png) | Production painter with synthetic sustained voice on the dedicated snow slope. |
| [09 · Cliff crossing](09-cliff-crossing.png) | Production painter at a crossing between the two cliff faces. |
| [10 · Summit sunrise](10-summit-sunrise.png) | Production painter at authored second 15; full sun, right-facing pointing pose and birds. |

![Summit with full sun and birds](10-summit-sunrise.png)

Painter fixtures select camera positions, hazard phases and cinematic times
directly. They demonstrate actual rendering, not uninterrupted player traversal.
The separate authored-route test uses production physics and ideal synthetic
inputs without teleporting the player; it completed all four traversal regions
with zero deaths. Its per-region timings are recorded in `verification.json`
and are not human difficulty or play-duration estimates. Widget screenshots use
loaded test fonts, including a desktop stand-in for the device title font.

## Reproduction and records

- [Verification and provenance](verification.json): exact commands, timestamps,
  result boundaries, asset audit, image hashes, route results and sanitized
  installation receipts.
- [Check output](checks.txt): current focused checks and retained prior result
  output. The verbose full-Mobile progress log is reduced to its result/skip
  excerpt; the original log hash is retained.
- [Source snapshot](source-snapshot.json): runtime/input hashes for this dirty
  working tree. The base HEAD alone does not identify these uncommitted changes.
- [Cleanup review](cleanup-review.md) and [572-entry inventory](file-audit.csv):
  recommendations only; no deletion was performed during this pass.

Run from the repository root with the documented Flutter/Node overrides:

```sh
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter \
ALPINE_CAPTURE_DIR=/tmp/alpine-final-captures \
SWAYBOUND_SENSOR_CAPTURE=/tmp/alpine-final-captures \
bash scripts/flutter-tool.sh test --no-pub test/alpine \
  test/campaign/alpine_campaign_test.dart \
  test/campaign/campaign_widget_test.dart test/campaign/campaign_layout_test.dart
```

The fixture generates more frames than this package retains. Keep temporary
frames outside the repository; the ten selected originals and their test names
are listed in `verification.json`. No screenshot is cropped, retouched or
enhanced for this evidence package.

Native sensor accuracy, measured frame pacing/thermal behavior/process memory,
Android and a live browser editor end-to-end pass were not newly measured here.
The automated image/cache budget is not native RSS or an FPS measurement.
No commit, push, PR, merge, deletion or progress unlock was performed as part of
this evidence/audit request.
