# Campus comic review corrections

## Artwork milestone

The user requested cohesive comic bodies for the remaining bridges, ferry and
clock bridge while preserving bright teaching/status cues. Two new transparent
atlases were generated with the built-in image generation tool from the existing
production props and ClockTower references. Exact prompts, original paths and
hashes are in `art/campus-comic/production/sources.json`; exported PNG bytes match
the preserved originals. The package now contains 12 masters and 45 regions.

`PaperAtlas.mechanismPart` lets the campus renderer supply body pixels inside the
existing transforms. Other renderers retain their original fallback. Ferry tilt,
lift travel, folding progress, clock rotation, contact geometry, activation marks,
departure/blocked feedback and lock/progress indicators still use the same state.
The clock uses separate rim, hand and hub artwork and still targets 12 (north).

Removed the four expanded cream character draws. The approved original sprites
already contain cyan/magenta registration and a halftone fringe; those pixels,
foot anchors and character scale are preserved.

### Verification

- `python3 scripts/campus-comic/build-art.py --check`: 12 original masters / 45
  regions, byte-identical exports and provenance hashes verified.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh analyze --no-pub`:
  no issues.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/flutter-tool.sh test --no-pub`:
  **957 passed, 2 opt-in captures skipped**.
- `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter SWAYBOUND_CAMPUS_ART_CAPTURE=<absolute evidence directory> bash scripts/flutter-tool.sh test --no-pub test/campaign/campus_art_test.dart`:
  entry/character captures generated; the added mechanism case initially ran the
  ferry all the way to its berth before asserting motion. After shortening that
  capture interval, the focused case and full suite passed. No simulation fix was
  needed. `mechanisms/` contains before/active states driven by actual fixed-step
  input, not fabricated views. These are automated renders, not phone sensor tests.

Representative captures:

![Clock locked at 12](mechanisms/north-garden-active.png)
![Ferry moving with its control area](mechanisms/sway-channel-active.png)
![Lift moving](mechanisms/windridge-walk-active.png)
![Bridge before locking](mechanisms/prism-crossing-before.png)

Camera retirement is a separate milestone. No push, PR or merge was performed.
