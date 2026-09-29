# Alpine Ascent / 5-2 inspection handoff

Issue #55 · branch `feat/55-mount-cook-ascent-stage-5-2` · approved P1 baseline v1.

This build is an isolated full-stage implementation for testing and revision. It does not register 5-2 in the campaign, change Chapter 5 unlocks, or overwrite the 5-1 journey save. Chapter integration follows user acceptance. No push, PR or merge is part of this delivery.

## Open the stage

From the repository root, using the repository's prepared toolchain:

```sh
bash scripts/flutter-tool.sh run --profile --target lib/alpine_main.dart -d <device-id>
```

This workstation also has compatible Flutter at `/Users/rione1/flutter`; prefix the command with `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` when using that installation. Obtain the device identifier with `bash scripts/flutter-tool.sh devices` (with the same override if needed). Codex can build and launch on the connected device when requested; physical playtesting and acceptance belong to the user.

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
| 2 · Camp | The NPC waves before approach. Reaching him starts handshake, pouring, cup handoff, drinking, walking right out of the tent and pointing. Pause/skip remains available. |
| 3 · Upper ascent | Wait for the avalanche to clear. Walk left up the continuous snow slope while sustaining voice. Voice alone holds position; silence after breathing grace pushes downhill. Jumping, flat shelves, cliff climbing and rope hangs do not use storm resistance. |
| 4 · Protected cliff | Climb three staggered peaks with Up/Down and twelve voice-set pitons. Jump right from the first peak and left from the second; the departure clip remains attached. A missed jump is caught by the rope; hold Up to return to a reachable wall. A distant safe landing releases protection. |
| 5 · Summit | A short arrival triggers a 22-second sunrise. The sun rises in six seconds, the full daylight plate settles by eight, and the right-facing traveller crouches, sits, points toward the sun and rests before completion. The camera includes more sky, keeps the hero bottom-left, and a flock crosses with three wing poses. |

All four traversal maps use ordinary 32×64 V2 bounds. The first three gain 1,728 world pixels; the cliff gains 1,760. Ordinary traversal mixes solid rock with thin one-way rock shelves: jump through the latter from below and land on top. Decorative mountain roots join both solid and one-way shelves to the map base through sloping flanks, without adding head collisions. Their complete world bounds stay visible as the camera moves. Rockfall breaks from a painted cliff pocket; the existing avalanche front remains unchanged pending approval of the [12-second motion proposal](../art/alpine-ascent/proposals/avalanche-v1/preview.mp4). Fixed-step traversal tests use normal movement and synthetic author signals, including hazard waits and bridge gestures, without teleporting the traveller. Their measured times are an ideal lower bound; they are not a human difficulty or duration claim.

Ground controls remain Left/Right and Jump. On a keyboard: A/D or arrows move, Space jumps, W/S or Up/Down climbs, Escape pauses. In the **author preview only**, short V or **Short sound** supplies a pulse; held V or **Sustain voice** supplies sustained sound. The two bridge controls are Tilt and Mirror. Return Tilt to neutral briefly before aligning right; turn Mirror left until the beam meets the receiver and hold it there.

Native microphone regions calibrate quietly before gameplay advances. To avoid the app's own playback triggering voice mechanics, alpine ambience is muted while native sound capture is active. Rain ambience and the camp/summit sound bed remain available through the existing audio preferences. This deliberate mix policy needs device feedback.

## Reuse in the editor

Choose an alpine **Theme**, open its vertical example or start from the current map, and use the normal palette/properties/import/export/undo workflow. Theme changes preserve existing geometry. New hazards are explicit components; painting snow does not create wind or an avalanche. The same Dart simulation drives desktop playtesting. Place a Blizzard region over a Slope, with wind pointing downhill; grounded slope contact gates resistance on every theme. Alpine snow themes render a thick white snowfield over that exact slope. Old-theme fallbacks keep alpine walls, warnings, hazard fronts and ropes visible after a theme change. Paper decorations remain available as fallback decorations.

Cinematic actors, tents and sunrise choreography are official-stage composition, not editor components. Public publication/API allowlists and remote service support remain unchanged.

## User acceptance pass

1. Play from foothills to summit in one run. Check upward camera framing, foothold contrast, character feet and the feel of the two bridge gestures.
2. Deliberately miss a high jump; verify the most recent lantern/region entry restores the run. Restarting the stage must clear its own checkpoints and anchors.
3. Try short and sustained sounds in a quiet room. Check torch ignition, breathing pauses in wind, and one fresh sound per nearby piton. Confirm normal speech volume is sufficient.
4. Secure the last pin before each peak top. Use Right + Jump, then Left + Jump for the next crossing. Deliberately miss once; verify rope arrest, Up recovery and retry without death. Check all three mantles and the final distant landing.
5. Pause, background, lock/unlock and resume at a bridge, during a warning, on a rope, and in both scenes. No held input or stale sound should continue after resuming.
6. Check that hero and NPC clothing, equipment and scale remain consistent across the camp approach, paired poses, separate walk cycles and resumed controls. Inspect initial greeting, proximity-triggered handshake, tea ownership and foot contact, rightward alternating steps and pointing. At the summit check the faster sunrise, right-facing sit/point/rest poses and full sun, higher sky framing and flying birds. Test pause, skip and relaunch around safe scene checkpoints.
7. In the editor, choose each theme, import/export, undo the example replacement, edit a hazard region and play the edited map. Cinematic content should never appear in the palette.

Report the region, last lantern, action/input, device/orientation and a screenshot or short recording for any issue. A specific production commit can then be revised or restored without discarding the earlier art milestone.

## Evidence boundary

Automated results and actual renderer captures are recorded in [the production worklog](ALPINE_PRODUCTION_WORKLOG.md). Painter captures deliberately stage selected camera/scene states; they are visual evidence, not proof of traversal. The separate authored-route test supplies traversal evidence. Widget captures use the real UI tree and loaded fonts.

Automated browser approval rejected opening `http://127.0.0.1:8769/`; no alternate browser access was attempted. Browser manual interaction and WebGL/Canvas performance remain unverified. Native compilation does not establish real-device permission, microphone, motion, audio-route or performance acceptance.
