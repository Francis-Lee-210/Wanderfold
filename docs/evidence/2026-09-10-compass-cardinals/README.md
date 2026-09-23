# Compass cardinal alignment

W and E now sit on the horizontal diameter at `(19, 134)` and `(237, 134)`
around the disc center `(128, 134)`. Both previously used y=109. The shared
art master uses `compassCy` for these two coordinates. Web and mobile draw the
rim over the rotating board and place the clasps just above the cardinal badges,
so the letters remain visible when the bridge locks. Map geometry, collision,
heading tolerance and latch behavior are unchanged.

The regenerated 78-sprite pack has compact-JSON SHA-256
`a8734d091c92ef77fa1044135859457ad4c2470f4ed3a96fc89c54e74a6d94cf`.
An existing compass replay-test assertion also received braces to satisfy the
Flutter analysis style check; its assertion and behavior are unchanged.

## Verification

From the repository root:

```sh
bash scripts/node-tool.sh node scripts/generate-paper-art.mjs
bash scripts/node-tool.sh npm run check
export SWAYBOUND_FLUTTER_SDK="$PWD/.cache/toolchains/flutter"
SWAYBOUND_COMPASS_EVIDENCE="$PWD/docs/evidence/2026-09-10-compass-cardinals" \
  arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub \
  test/gameplay/compass_station_widget_test.dart
arch -arm64 /bin/bash scripts/flutter-tool.sh analyze --no-pub
arch -arm64 /bin/bash scripts/flutter-tool.sh test --no-pub
arch -arm64 /bin/bash scripts/flutter-tool.sh build ios --simulator --debug --no-pub
```

All commands passed. Root checks include generated-art consistency, Web/API
lint/type checks, tests and builds. Flutter analysis reports no issues; the full
mobile suite passed 466 tests and the focused visual suite passed four. The
simulator build completed in 16.2 seconds. [Output excerpts](validation-summary.txt).

Inspected the actual local Web editor after hot reload: W/E lie directly beside
the hub on the horizontal diameter. Installed the rebuilt iPhone 16e simulator
app, entered 2-1 through the journey and inspected the new scene. Existing
cleared-stage records and preference files match their pre-install values:
[preservation check](install-preservation.json). Personal Xcode signing settings
are excluded from this local commit. This visual correction adds no new physical
sensor verification claim.

![Actual simulator scene](simulator-cardinals.png)

The following captures use the production scene inside the real station
widget, including a 568-pixel layout with 2× text. Inactive, locked and compact
states were inspected; these are widget captures rather than simulator captures.

![Locked bridge with unobscured cardinal labels](844-bridge-locked.png)

![Compact layout](568-bridge-locked.png)
