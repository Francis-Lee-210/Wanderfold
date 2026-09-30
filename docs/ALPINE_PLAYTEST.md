# Alpine Ascent / Chapter 5-2 playtest

Issue #55 · branch `feat/55-mount-cook-ascent-stage-5-2` · approved P1 baseline v1.

The user has authorized Chapter 5 integration. The normal application offers
**Play official levels → Chapter 5 → 5-2 · Alpine Ascent**, unlocked by completing
5-1. The same journey storage preserves checkpoints, attempts and completion.
The separate inspection entry retains its own saves and debug region selector.
No commit, push, PR or merge is authorized for this revision.

## Open the stage

From the repository root, using the repository's prepared toolchain:

```sh
bash scripts/flutter-tool.sh run --profile --target lib/main.dart -d <device-id>
```

This workstation also has compatible Flutter at `/Users/rione1/flutter`; prefix the command with `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter` when using that installation. Obtain the device identifier with `bash scripts/flutter-tool.sh devices` (with the same override if needed). Codex can build and launch on the connected device when requested; physical playtesting and acceptance belong to the user.

For isolated native inspection, substitute `lib/alpine_main.dart` above.
For the Web author inspection build:

```sh
bash scripts/alpine/build-preview.sh
python3 -m http.server 8769 --bind 127.0.0.1 --directory apps/mobile/build/alpine-production-web
```

Open [Alpine inspection](http://127.0.0.1:8769/). The debug/profile pause panel includes a region selector; `?section=0` through `?section=5` select a region on Web startup. Section inspection resets only the isolated inspection run. Web inspection keeps progress for the current session; native inspection uses the existing two-slot save codec in `swaybound/alpine-production-preview`.

| Region | Traversal and interaction |
| --- | --- |
| 0 · Rainy foothills | Broken timber jump, warm wooden hiking decks, two- and three-stone crumble runs, falling-rock warning/refuge, folding bridge and prism bridge. |
| 1 · Snowline | Short sound lights a carried torch. Snow-covered wooden decks, both bridges, two- and three-stone crumble runs, and a falling-rock lane. |
| 2 · Camp | The NPC waves before approach. Reaching him starts handshake, pouring, cup handoff, drinking, walking right out of the tent and pointing. Pause/skip remains available. |
| 3 · Upper ascent | Wait for the large snowball to fall, then cross. Traverse the two- and three-stone crumble runs without lingering. Walk left up the continuous snow slope while sustaining voice. Voice alone holds position; silence after breathing grace pushes downhill. Jumping, flat shelves, cliff climbing and rope hangs do not use storm resistance. |
| 4 · Protected cliff | Climb three alternating faces on two continuous mountains with Up/Down and twelve voice-set pitons. Jump right from the first peak and left from the second; the departure clip remains attached. A missed jump is caught by the rope; hold Up to return to a reachable wall. A distant safe landing releases protection. |
| 5 · Summit | A short arrival triggers a 22-second sunrise. The sun rises in six seconds, the full daylight plate settles by eight, and the right-facing traveller crouches, sits, points toward the sun and rests before completion. The camera includes more sky, keeps the hero bottom-left, and a flock crosses with three wing poses. |

All four traversal maps use ordinary 32×64 V2 bounds. The first three gain 1,728 world pixels; the cliff gains 1,760. Ordinary flat landings use warm wooden hiking decks, with thin snow and exposed timber in snowy regions. Solid terrain and one-way platforms keep their previous collision rules: jump through the latter from below and land on top. Natural inclines and climbing holds, crumbling rocks and the rock prism deck retain distinct materials. Official-only painted mountain masses and anchored rock shoulders connect the route to full-depth lower geology. They replace the former polygon flanks without adding head collisions. Their fixed world-space composition stays stable as the camera moves. Rockfall breaks from a shoulder continuous with the regional mountain, with rain/snow boulders and no separate rectangular cliff overlay; the upper hazard now uses a discrete falling snowball with a warning interval and round collision body. Fixed-step traversal tests use normal movement and synthetic author signals, including hazard waits and bridge gestures, without teleporting the traveller. Their measured times are an ideal lower bound; they are not a human difficulty or duration claim.

Ground controls remain Left/Right and Jump. On a keyboard: A/D or arrows move, Space jumps, W/S or Up/Down climbs, Escape pauses. In the **author preview only**, short V or **Short sound** supplies a pulse; held V or **Sustain voice** supplies sustained sound. The two bridge controls are Tilt and Mirror. Return Tilt to neutral briefly before aligning right; turn Mirror left until the beam meets the receiver and hold it there.

Native microphone regions calibrate quietly before gameplay advances. To avoid the app's own playback triggering voice mechanics, alpine ambience is muted while native sound capture is active. Rain ambience and the camp/summit sound bed remain available through the existing audio preferences. This deliberate mix policy needs device feedback.

## Reuse in the editor

Choose **Alpine · wet rock** or **Alpine · snow**, open its horizontal example or keep the current map, and use the normal palette/properties/import/export/undo workflow. Theme changes preserve geometry. The palette supplies rock material topped with wooden hiking decks, one-way decks with a snowy variant, ordinary slopes, folding/prism bridges, crumbling ledges and lights, with the normal spawn/checkpoint/goal markers. It does not generate mountains or offer climb walls, pitons, alpine hazards or high-fall regions. Existing maps with those components or the older storm/cliff theme IDs remain importable and editable; the same Dart simulation still handles them. Paper decorations remain available as fallback decorations.

Cinematic actors, tents, sunrise choreography and painted mountain composition are official-stage content. Their mountain plates and cinematic sheets are excluded from Web exports. Public publication/API allowlists and remote service support remain unchanged.

## User acceptance pass

1. Open Chapter 5 through the normal application, verify 5-2 unlocks after 5-1, then play from foothills to summit in one run. Check upward camera framing, foothold contrast, character feet and the feel of the two bridge gestures.
2. Deliberately miss a high jump; verify the most recent lantern/region entry restores the run. Restarting the stage must clear its own checkpoints and anchors.
3. Try short and sustained sounds in a quiet room. Check torch ignition, breathing pauses in wind, and one fresh sound per nearby piton. Confirm normal speech volume is sufficient.
4. Secure the last pin before each peak top. Use Right + Jump, then Left + Jump for the next crossing. Deliberately miss once; verify rope arrest, Up recovery and retry without death. Check all three mantles and the final distant landing.
5. Pause, background, lock/unlock and resume at a bridge, during a warning, on a rope, and in both scenes. No held input or stale sound should continue after resuming.
6. Check that hero and NPC clothing, equipment and scale remain consistent across the camp approach, paired poses, separate walk cycles and resumed controls. Inspect initial greeting, proximity-triggered handshake, tea ownership and foot contact, rightward alternating steps and pointing. At the summit check the faster sunrise, right-facing sit/point/rest poses and full sun, higher sky framing and flying birds. Test pause, skip and relaunch around safe scene checkpoints.
7. In the editor, choose rain/snow, import/export, undo the horizontal example replacement, edit a bridge and play the map. Mountains, vertical alpine hazards and cinematic actors should not appear in the palette. Existing vertical maps should still import without losing entities.

For stutter during isolated inspection, pause and choose **Copy diagnostic report**.
It reports active-play frame timings and estimated texture bytes. Normal campaign
menus omit inspection controls. Native feel and sustained performance require
user playtesting; automated traversal alone does not establish them.

Historical 5-2 evidence was removed at the user's request. After testing the
installed iPhone build, the user reported being broadly satisfied and authorized
the [final evidence package](evidence/2026-09-30-alpine-final/README.md).
It separates user-reported device feedback, automated checks and fixture-rendered
screenshots. Keep future captures temporary unless they replace a representative
image or establish a new result; do not accumulate intermediate revisions.
