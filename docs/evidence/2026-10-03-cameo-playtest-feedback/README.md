# Cameo playtest revision — 2026-10-03

Historical issue #99 follow-up to the coordinator's first iPhone inspection.
At that checkpoint publication was not authorised. The [later accepted revision](../2026-10-03-cameo-yarn/README.md)
records the final meeting changes, completed iPhone test, save restoration and
subsequent permission to publish.

## Changes to inspect

- **5-1 meeting:** Ursula and Pebble are 25% larger. Reused cavern ceiling and
  silk sprites frame twinkling colonies and nine softly wandering teal light
  orbs. Their seeded paths use the meeting clock; the normal cavern stays parked.
- **5-3 orchard:** each encounter owns player movement for two seconds, including
  zero horizontal velocity. Waiting friends hold their places; greeted friends
  keep walking left. Four encounters occur in order, with a "Hi!" bubble and
  numbered hint. Original starting positions, harmless actors, old-save reading
  and the final rightward exit remain intact.
- **5-4 banquet:** Ursula lifts, holds and lowers one white forepaw while loafing.
  Pebble opens its wings, flies a bounded six-second circuit, lands at exactly the
  original spot and rests. The full cycle lasts 14 seconds. Its original creator
  image remains the resting pose. New eight-frame atlases are generated from the
  approved characters with built-in `image_gen`; prompts, references and hashes
  are in `art/easter-eggs/production/`. Pause and reduced motion freeze the actions.

## Visual evidence

These are production Flutter painter captures, not a human phone recording.
The videos run at 20 fps, 874 × 402, with no audio. The orchard uses ordinary
held rightward input; meeting/banquet clips select animation clock values while
holding the camera composition so the decorative loops are easy to inspect.

| Scene | Still images | Video |
| --- | --- | --- |
| Meeting | [Phone](meeting-874.png), [wide](meeting-1280.png) | [8-second light motion](meeting-lights.mp4) |
| Orchard | [First greeting](orchard-greeting-874.png) | [14.95-second complete procession](orchard-greetings.mp4) |
| Banquet | [Paw lifted](banquet-paw-874.png), [gull in flight](banquet-flight-874.png), [landed, wide](banquet-landed-1280.png) | [14-second animal loop](banquet-animals.mp4) |
| Gift | [Existing brush closeup](brush-gift-874.png) | Existing narrative timing retained |

## Checks

From `apps/mobile`, using `/Users/rione1/flutter/bin/flutter` (3.47.2):

| Command | Result |
| --- | --- |
| `flutter analyze --no-pub` | Passed; no issues |
| `flutter test --no-pub` | 991 passed, 3 existing platform/opt-in skips |
| `flutter test --no-pub test/scenic/scenic_run_test.dart test/campaign/campaign_widget_test.dart` | 19 passed; ordered holds, exact stopped positions/velocity, pause/save recovery, completion and campaign handoff |
| `flutter test --no-pub test/easter_eggs/banquet_motion_test.dart test/easter_eggs/art_test.dart` | 5 passed; paw phases, bounded continuous flight, exact landing, reduced motion, atlas bounds and original Pebble hash |
| `flutter test --no-pub --timeout 3m test/easter_eggs/scene_capture_test.dart` with capture variables below | Passed; all stills/videos, pause pixel equality and reduced-motion pixel equality |
| `flutter build ios --profile --no-pub --target lib/main.dart` | Passed; complete application, same existing bundle identifier |

From the repository root:

- `python3 scripts/easter-eggs/build-art.py --check`: passed, ten unchanged PNGs
  and 68 named sprites. The same command passed in an isolated `git archive`
  containing only committed art sources, reference files, exporter and runtime
  pack, without using generated-image cache files.
- `git diff --check`: passed.
- `ffprobe`: all three videos decode as 874 × 402 at 20 fps, with the durations
  above. Captures were visually inspected at phone and wide ratios.

The initial video export exceeded the default 30-second test timeout. Repeating
that opt-in capture with `--timeout 3m` passed in 87 seconds. Normal full tests
do not export videos. No dependencies or lockfiles changed. JS/TS code was not
changed; its earlier complete-suite evidence remains in the original handoff.
Physical-device performance and the user's acceptance of this revision remain
separate from automated painter/test results.

## Reproduce the recordings

Use fresh directories and the configured SDK:

```bash
cd apps/mobile
SWAYBOUND_SENSOR_CAPTURE=/tmp/cameo-feedback-stills \
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter \
CAMEO_CAPTURE_DIR=/tmp/cameo-feedback-stills \
CAMEO_MOTION_DIR=/tmp/cameo-feedback-orchard \
CAMEO_MEETING_MOTION_DIR=/tmp/cameo-feedback-meeting \
CAMEO_BANQUET_MOTION_DIR=/tmp/cameo-feedback-banquet \
flutter test --no-pub --timeout 3m test/easter_eggs/scene_capture_test.dart

ffmpeg -framerate 20 -i /tmp/cameo-feedback-orchard/%04d.png \
  -c:v libx264 -crf 21 -pix_fmt yuv420p -movflags +faststart -an \
  /tmp/orchard-greetings.mp4
```

Use the corresponding meeting/banquet directory for the other two videos.

## Local rollback boundaries

- `b0415aa`: meeting scale and atmosphere.
- `7bcb836`: sequential orchard greetings and player stops.
- `9ad1976`: banquet action atlases, animation, anchors, loader and tests.
- The subsequent verification commit adds the capture evidence, explicit greeting
  font and meeting reduced-motion correction.

Revert the affected scene's paths when correcting a single item. Do not hard
reset across the other successful scene changes. Existing phone progress must
be backed up and retained during any in-place installation.
