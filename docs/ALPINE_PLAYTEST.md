# Alpine Ascent / 5-2 inspection handoff

Issue #55 · branch `feat/55-mount-cook-ascent-stage-5-2` · approved P1 baseline v1.

This build is an isolated full-stage implementation for testing and revision. It does not register 5-2 in the campaign, change Chapter 5 unlocks, or overwrite the 5-1 journey save. Chapter integration follows user acceptance. No push, PR or merge is part of this delivery.

## Open the stage

From the repository root, using the repository's prepared toolchain:

```sh
bash scripts/flutter-tool.sh run --profile --target lib/alpine_main.dart -d <device-id>
```

This workstation also has compatible Flutter at `/Users/rione1/flutter`; prefix the command with `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` when using that installation. Obtain the device identifier with `bash scripts/flutter-tool.sh devices` (with the same override if needed). The user performs the device launch and physical acceptance.

For the Web author inspection build:

```sh
bash scripts/alpine/build-preview.sh
python3 -m http.server 8769 --bind 127.0.0.1 --directory apps/mobile/build/alpine-production-web
```

Open [Alpine inspection](http://127.0.0.1:8769/). The debug/profile pause panel includes a region selector; `?section=0` through `?section=5` select a region on Web startup. Section inspection resets only the isolated inspection run. Web inspection keeps progress for the current session; native inspection uses the existing two-slot save codec in `swaybound/alpine-production-preview`.

| Region | Traversal and interaction |
| --- | --- |
| 0 · Rainy foothills | Broken timber jump, wet rock shelves, crumbling ledge, falling-rock warning/refuge, folding bridge and prism bridge. |
| 1 · Snowline | Short sound lights a carried torch. Snow terrain, both bridges and an ice-fall lane. |
| 2 · Camp | A short approach starts handshake, pouring, cup handoff, drinking, walking out and pointing. Pause/skip remains available. |
| 3 · Upper ascent | Wait for the avalanche to clear. Sustain voice in the exposed blizzard; brief breathing pauses have a grace interval. |
| 4 · Protected cliff | Climb two walls with Up/Down. Short sounds secure ten individual pitons. The rope arrests downward falls; a safe landing/mantle releases it. |
| 5 · Summit | A short final arrival triggers a 48-second sunrise and lookback, then the stage's only completion. |

All four traversal maps use ordinary 32×64 V2 bounds, with 1,728 world pixels of net altitude gain each. Fixed-step traversal tests use normal movement and synthetic author signals, including hazard waits and bridge gestures, without teleporting the traveller. Their measured times are an ideal lower bound; they are not a human difficulty or duration claim.

Ground controls remain Left/Right and Jump. On a keyboard: A/D or arrows move, Space jumps, W/S or Up/Down climbs, Escape pauses. In the **author preview only**, short V or **Short sound** supplies a pulse; held V or **Sustain voice** supplies sustained sound. The two bridge controls are Tilt and Mirror. Return Tilt to neutral briefly before aligning right; turn Mirror left until the beam meets the receiver and hold it there.

Native microphone regions calibrate quietly before gameplay advances. To avoid the app's own playback triggering voice mechanics, alpine ambience is muted while native sound capture is active. Rain ambience and the camp/summit sound bed remain available through the existing audio preferences. This deliberate mix policy needs device feedback.

## Reuse in the editor

Choose an alpine **Theme**, open its vertical example or start from the current map, and use the normal palette/properties/import/export/undo workflow. Theme changes preserve existing geometry. New hazards are explicit components; painting snow does not create wind or an avalanche. The same Dart simulation drives desktop playtesting. Old-theme fallbacks keep alpine walls, warnings, hazard fronts and ropes visible after a theme change. Paper decorations remain available as fallback decorations.

Cinematic actors, tents and sunrise choreography are official-stage composition, not editor components. Public publication/API allowlists and remote service support remain unchanged.

## User acceptance pass

1. Play from foothills to summit in one run. Check upward camera framing, foothold contrast, character feet and the feel of the two bridge gestures.
2. Deliberately miss a high jump; verify the most recent lantern/region entry restores the run. Restarting the stage must clear its own checkpoints and anchors.
3. Try short and sustained sounds in a quiet room. Check torch ignition, breathing pauses in wind, and one fresh sound per nearby piton. Confirm normal speech volume is sufficient.
4. Release a wall with Jump after securing a pin. The visible rope should arrest the fall, and Up should regain the wall. Check mantle transitions at both wall tops.
5. Pause, background, lock/unlock and resume at a bridge, during a warning, on a rope, and in both scenes. No held input or stale sound should continue after resuming.
6. Inspect handshake/tea ownership, walking and pointing, then the cold-to-warm sunrise/lookback. Test pause, skip and relaunch around safe scene checkpoints.
7. In the editor, choose each theme, import/export, undo the example replacement, edit a hazard region and play the edited map. Cinematic content should never appear in the palette.

Report the region, last lantern, action/input, device/orientation and a screenshot or short recording for any issue. A specific production commit can then be revised or restored without discarding the earlier art milestone.

## Evidence boundary

Automated results and actual renderer captures are recorded in [the production worklog](ALPINE_PRODUCTION_WORKLOG.md). Painter captures deliberately stage selected camera/scene states; they are visual evidence, not proof of traversal. The separate authored-route test supplies traversal evidence. Widget captures use the real UI tree and loaded fonts.

Automated browser approval rejected opening `http://127.0.0.1:8769/`; no alternate browser access was attempted. Browser manual interaction and WebGL/Canvas performance remain unverified. Native compilation does not establish real-device permission, microphone, motion, audio-route or performance acceptance.
