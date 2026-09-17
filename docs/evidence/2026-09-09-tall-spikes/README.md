# Continuous tall spikes — 9 September 2026

The user asked to turn both apparent halves of the spike into tall teeth. The
old form occupies one 32-pixel map cell: 16 pixels of coral teeth followed by
16 pixels of neutral backing. New spikes fill that same cell with continuous
coral teeth. The tip, transverse five-pixel margins and terrain stay fixed.
The former backing half is part of the hazard, rather than harmless decoration.

[Shared-vector comparison](comparison.png) and [editable SVG](comparison.svg)
show the old and new envelopes. Both clients reuse the existing generated spike
asset; no art-pack regeneration was needed. Mobile paints the actual geometry,
while the editor uses the selected component version for placed, moving and
hover-preview spikes. Embedded spikes retain the original ten-pixel protrusion.

## Snapshot compatibility

Spike component definition 2 opts into the new geometry. Definition 1 and V1
maps keep their old geometry and neutral backing. Authoring validation accepts
both versions; runtime capability declarations explicitly list [1, 2] for the
four spike kinds. An older runtime supporting only 1 rejects new spikes.

All 19 spikes in 15 official maps now use definition 2. Only that field changed
in each map; the manifest hashes were updated. [Map identities](campaign-changes.json)
record both versions. Historical database snapshots, receipts and saved editor
revisions were not overwritten. Stable stage IDs preserve journey unlocks.
New editor placement uses version 2; importing or moving an old spike preserves
its original definition and hash semantics.

Existing Firstlight and Prism replay input sequences also complete the revised
maps. Current Firstlight retains 531 ticks; current Prism retains 925 ticks.
Original Firstlight/Prism clips remain available for their exact old snapshots.
The public Prism regression now loads a fixed map fixture rather than the
mutable campaign asset. Replay imports still reject mismatched map hashes;
no global rules/replay-version change or database migration was needed.

## Verification

The initial full mobile pass exposed stale replay hashes and a missing rotation
field in the new rendering-test fixture. Those inputs were corrected before the
final check; no production replay validation was weakened. The updated replay
scripts generated and independently replayed real movement through the exit,
with zero deaths and unchanged input sequences. These are simulation checks,
not claims of physical sensor use or manual simulator jumping.

- `bash scripts/node-tool.sh npm run check`: [passed](node-check.txt), including
  81 Web, 6 API unit and 32 contract tests, lint/types, art drift and builds.
- `SWAYBOUND_FLUTTER_SDK=/tmp/journalocracy-flutter-3.47.2 bash scripts/flutter-tool.sh analyze --no-pub`:
  [no issues](mobile-analyze.txt).
- The same Flutter wrapper with `test --no-pub`: [422 passed](mobile-tests.txt),
  including all campaign routes, wind regressions, four-direction hazard/actual
  renderer checks, current replays at 30/60/144 fps, and the legacy public route.
- `dart run tool/record_route_replays.dart --check` and
  `dart run tool/record_prism_replay.dart --check`, from `apps/mobile` with the
  pinned SDK: [Firstlight/Sway](replay-routes.txt), [current Prism](replay-prism.txt).
- The Flutter wrapper with `build ios --simulator --debug --no-pub`:
  [passed](ios-build.txt), final cached Xcode build 10.2 seconds.
- `xcrun simctl install` then `launch` on iPhone 16e
  `AD6D9C31-ED62-4BF8-AE35-FFCE7D839D49`: installed over existing app data,
  launch PID 50211. The observed journey retained 2 cleared stages; Firstlight
  correctly displayed its updated-map notice. Windridge visibly showed the tall
  teeth in the [native screenshot](ios-windridge.png), then Pause showed
  `Local map · b4026d21dc0d`. The app was left paused in that room for user testing.
- The personal Xcode identity/Team file retains SHA-256
  `2fe6b2c25344c660c1f229837775097e2cb6ca9e04bacbdf7661f15028b061c7`
  and is excluded from the commit. [Source hashes](verification.json) bind the
  reviewed change to the saved images.

No native sensor was started; Android native builds and hardware comfort testing
were not repeated for this Dart/map/shared-canvas change. No push, PR or
deployment was performed.
