# Walking, slide-jump and quiet sound preparation

## Changes / 本轮变化

- `hero-walk-v4` lowers the seventh walking pose's abrupt raised knee. The
  built-in imagegen edit references v3; the untouched output and full prompt
  are preserved under `art/glowworm-cavern/production/masters/` and `prompts/`.
  The prior masters remain. Current client exports select v4 (17 images,
  70 sprite rectangles). A short smooth blend in the second half of each frame
  uses weighted premultiplied colors on a small isolated layer, preserving
  the shared foot anchor. Reduced motion retains discrete poses.
  / 降低突兀抬膝帧，保持脚底锚点并短暂平滑过渡；旧原图留档。
- Airborne animation now takes precedence over the sliding flag: `hero-5`
  on ascent, `hero-6` on descent. Ground contact after a fall displays the
  original `hero-atlas-v1` landing frame `hero-7` for 0.14 seconds. Jumping again
  cancels the landing pose; movement is never locked by the animation timer.
  The lamp pivot follows the airborne pose instead of staying at slide height.
  / 滑行起跳后显示跳跃/下落，落地使用原图集帧；动作计时不锁定操作。
- New native cave capture first displays `Stay quiet for 2 s. Listening to the
  cave.`, then a one-second count, before the ordinary sound hint. The detector
  uses actual sample timestamps, at least two seconds and 40 valid samples.
  Invalid/clipped calibration restarts that window; a new capture session
  requires fresh preparation. Gameplay holds its position, timers and hazards
  while capture continues to collect. No light pulse is emitted during warmup.
  A ready session can activate the headlamp and an eligible swarm together.
  / 显示两秒安静倒计时，以真实采样完成校准；期间关卡暂停推进，完成后再发声点灯。

The former three-second P2 measurement is explicitly superseded by this
user-requested two-second preparation. Water threshold multipliers, minimum
level, two-window onset confirmation, cooldown and rearm rules are unchanged.
This is level/onset detection, not recognition of human speech versus all other
sounds. Another native water-feedback check is required; the shorter window
must not inherit the old P2 acceptance claim.
原 P2 的三秒窗口按本轮反馈改为两秒；保留水声阈值与重复触发保护，新的真机可靠性仍待复验。

Ordinary Chapters 1–4, movement/collision rules, map identity and checkpoint
format are unchanged. Current four-region saves remain compatible.

## Verification / 验证

Commands in `apps/mobile`:

```sh
/Users/rione1/flutter/bin/flutter analyze --no-pub
GLOWWORM_CAPTURE_DIR="$PWD/build/glowworm-motion-sound-capture" SWAYBOUND_SENSOR_CAPTURE="$PWD/build/glowworm-motion-sound-capture" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm test/prototypes/glowworm/prototype_sound_features_test.dart
/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/flutter build ios --profile --no-pub --target lib/main.dart
```

- Analyzer: no issues. Focused suite: **54 passed**. Full suite: **824 passed,
  one existing skip**. The final raster-boundary assertion was added afterward
  to an existing test and passed in the final 54-test focused run.
- The mounted native-shaped fixture shows 2 s and 1 s hints while stage ticks
  stay fixed. Both lights remain inactive until calibration finishes; a short
  sound then triggers both. Pause/resume requires a fresh two-second window.
  This uses a fake device through the real session/features/controller path,
  not actual microphone recordings.
- An actual low-arch slide run takes off, changes ascent/descent poses, lands
  in `hero-7`, then resumes walking without a control lock.
- Raster comparison confirms a smoothed frame boundary changes less than 15%
  as much as the equivalent hard cut. This is a regression guard, not a claim
  that user perception or physical-device frame pacing has been accepted.
- Water/drip rejection, clipped-window recovery, silent buffers, sustained
  sounds, repeated onsets and stale samples retain automated coverage.

Commands from the repository root:

```sh
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-art.mjs --check
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-level.mjs --check
python3 scripts/glowworm/verify-legacy.py
git diff --check
```

All passed: 136 Web, 8 API, 45 contract tests and workspace builds; 35 desktop
checks plus compiled JavaScript; 17 image exports and 70 source rectangles;
128 old content hashes, 13 P1 images, 19 earlier campaign entries and four
chapter labels. Maps and stage hash are unchanged.

## Visual evidence / 画面证据

Flutter fixture renders, not phone screenshots. The walking contact sheet is
enlarged 3× with inspection lighting to make the poses readable; actual gameplay
retains darkness. The calibration fixture uses the default widget-test button
theme; the installed normal app retains the shared campaign theme.

![Revised low passing step](walking-eight-poses.png)
![Quiet preparation before sound interaction](quiet-calibration.png)

## Native build and handoff / 真机安装与交接

The signed profile build completed in 41.4 seconds. From `apps/mobile`:

```sh
xcrun devicectl device install app --device 00008140-001474A13E7B001C --timeout 60 --quiet --json-output /private/tmp/glowworm-motion-sound-install.json build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device 00008140-001474A13E7B001C --timeout 30 --quiet --json-output /private/tmp/glowworm-motion-sound-launch.json nz.ac.auckland.cs734.swaybound
xcrun devicectl device info processes --device 00008140-001474A13E7B001C --timeout 20 --quiet --json-output /private/tmp/glowworm-motion-sound-processes.json
```

Installation and launch succeeded; the built v4 atlas matches its master.
Process 64082 was launched from the new bundle. Normal home, Chapter 5 and
existing progress remain; no app data was deleted. New animation comfort,
sound reliability and performance await user review. No push, PR or merge.
新版已安装启动，保留存档；步态、声音和性能的最终真机体验由用户复验。
