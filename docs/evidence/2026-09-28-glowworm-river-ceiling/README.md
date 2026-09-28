# River audio, standing colonies and landing scope

2026-09-28 · Issue #51 · `feat/51-complex-mobile-level`

## Changes and evidence / 修改与证据

1. **River audio:** the supplied phone screenshot reports `DarwinAudioError`
   during audio-session configuration, with `NSOSStatusErrorDomain 561017449`
   (`!pri`). Apple defines the corresponding error as insufficient priority
   to change the audio category. The screenshot establishes that configuration
   failed, but does not establish the exact native interruption/route state.
   [Apple audio-session error](https://developer.apple.com/documentation/coreaudiotypes/avaudiosession/errorcode/insufficientpriority?language=objc).
   / 截图证明 iOS 拒绝音频会话配置，无法仅凭截图还原系统当时的中断或音频路由状态。

   Source inspection found that the cave used `playAndRecord`, while a river
   restart requested `ambient`. Installed audioplayers 6.8.1 / darwin 6.5.0
   applies that category to the shared `AVAudioSession`; record_ios 2.1.1 also
   owns that session while its echo-cancelling engine runs. `CavernCapture`
   now awaits sensor teardown before audio setup and uses the same compatible
   category for cave and river playback, including direct river resumes.
   The river still stops microphone capture. Playback continues across region,
   NPC boarding and automatic sailing when the water asset is already playing.
   / 修正洞穴到地下河的配置切换，先等采集资源释放再配置播放；地下河不继续采集
   麦克风。水声已在播放时不因切区、NPC 上船或自动航行而重新播放。

   A genuine failure keeps the game paused with a concise retry message.
   The native error is retained in diagnostics and the diagnostic entry's
   copied test report. No silent-success fallback or endless retry was added.
   Fake-device tests cover route selection, pending teardown, capture stopping,
   continuous playback, and retry after the reported platform error. These
   tests do not simulate AVAudioSession internals; phone revalidation is pending.
   / 真实失败仍暂停并提示重试，详细错误留在诊断信息；自动测试不等同于 iOS 实机复现。

2. **Standing colonies:** the old roof followed the highest solid shelf anywhere
   in the region (row 22), placing it at world y=374. The roof now follows the
   dominant floor (row 24), at y=558. Smaller connected stalactites retain their
   image proportions and keep the ordinary jump arc clear. Stationary larvae
   remain small self-emitting points, distinct from the guiding swarm. No map,
   collision, hazard location, camera physics or checkpoint identity changed.
   / 洞顶改以主要地面为基准，降低到站立视角内；钟乳石按原比例缩放，固定幼虫保持
   微小光点，与飞行光群区分。地图、碰撞、陷阱位置和续玩标识不变。

3. **Landing rule:** record whether an accepted jump started from sliding.
   Only that jump displays `hero-atlas-v1`'s `hero-7` for 0.14 seconds on landing.
   Ordinary jumps return directly to idle/walk. Death and region load clear
   the origin flag; a new jump interrupts the landing pose. Movement stays live.
   / 仅真正从滑铲状态起跳才显示 0.14 秒落地帧；普通跳跃直接站立/走路，操作不锁定。

4. **Walking is research only:** no walking artwork or renderer was changed.
   See the bilingual [walking study](../../GLOWWORM_WALK_ANIMATION_STUDY.md)
   for observed causes, alternatives, a proposed rig-authored sprite sequence
   and acceptance criteria. The user's smoothness concern remains open.
   / 行走只研究，保留现有实现；当前步态不视为已通过体验验收。

## Checks / 检查

From `apps/mobile`:

```sh
/Users/rione1/flutter/bin/flutter analyze --no-pub
GLOWWORM_CAPTURE_DIR="$PWD/build/river-ceiling-captures" SWAYBOUND_SENSOR_CAPTURE="$PWD/build/river-ceiling-captures" SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter /Users/rione1/flutter/bin/flutter test --no-pub test/glowworm test/prototypes/glowworm/prototype_sound_features_test.dart --reporter expanded
/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded
/Users/rione1/flutter/bin/flutter build ios --profile --no-pub --target lib/main.dart
```

Analyzer: no issues. Focused suite: **59 passed**. Full suite: **829 passed,
one existing skip**. The region-exit widget fixture now delays teardown only
after initial startup, so it still tests the automatic river handoff without a
pause-menu flash. Its earlier failure armed the stop gate before startup,
which the new cleanup barrier correctly waited for. One capture invocation
omitted the fixture's required SDK/font environment; the corrected command
above passed. The signed profile build completed in 20.5 seconds; see the native
handoff below for the distinction between installation and launch.

From the repository root:

```sh
PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check
SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-art.mjs --check
/Users/rione1/.nvm/versions/node/v24.20.0/bin/node scripts/glowworm/build-level.mjs --check
python3 scripts/glowworm/verify-legacy.py
git diff --check
```

Root checks passed: 136 Web, 8 API and 45 contract tests, lint/typechecks and
workspace builds. Desktop checks passed: 35 runtime checks and the compiled
JavaScript bridge, including cavern input and pause coverage.

Art/maps/legacy checks passed: 17 client images, 70 sprites, four regions,
unchanged stage hash `c298ffa3ac31b0ee656c2fd62d47d7d84b4f00622b1c855e49e29670779b33df`,
128 old content hashes, 13 P1 images and 19 prior campaign entries. Existing
four-region saves remain compatible. No push, PR or merge.

## Standing phone captures / 站立视角

These are 844×390 Flutter raster fixtures, not photographs or device screenshots.
The hero is grounded, with the headlamp off. Inspection images expose the roof
attachment and proportions; normal gameplay retains darkness. The raster test
requires visible teal points below the HUD band in both walking cave regions.

![Entrance, normal darkness](standing-phone-1-dark.png)
![Entrance, inspection lighting](standing-phone-1-inspection.png)
![Depths, normal darkness](standing-phone-2-dark.png)
![Depths, inspection lighting](standing-phone-2-inspection.png)

## Native follow-up / 真机复验

The normal `lib/main.dart` profile app was installed successfully on the paired
iPhone. Installation preserved application data. The first launch was blocked
by iOS because the phone was locked (`CoreDeviceError 10002`, underlying
`FBSOpenApplicationErrorDomain 7: Locked`); the user was asked to unlock it.
Installation alone does not establish a running app or successful audio.
/ 新版已安装且保留存档；首次启动因手机锁屏被 iOS 拒绝，等待解锁。安装成功不等同于
启动成功或音频通过真机验收。

```sh
# Install command run from apps/mobile; launch from the repository root.
xcrun devicectl device install app --device 00008140-001474A13E7B001C --timeout 60 --quiet --json-output /private/tmp/glowworm-river-install.json build/ios/iphoneos/Runner.app
xcrun devicectl device process launch --device 00008140-001474A13E7B001C --timeout 30 --quiet --json-output /private/tmp/glowworm-river-launch.json nz.ac.auckland.cs734.swaybound
```

- Enter the river from the depths; pause and continue at the landing, during
  manual sailing and after the NPC boards. Also reopen a river checkpoint.
  Confirm audible continuous water and no audio error. / 实际切入地下河，并在岸边、
  手动划船和 NPC 上船后暂停继续，再重开地下河检查点，检查水声与报错。
- Stand without jumping in both walking cave regions; confirm the small fixed
  colonies remain visible below the HUD and do not resemble guiding swarms.
  / 洞穴前段及深处站立时能看到小光点，与引路光群区分。
- Compare ordinary jump with slide→jump; only the latter should briefly show
  the crouched landing pose. / 普通跳跃不下蹲，仅滑铲接跳跃短暂显示落地姿势。
- Walking smoothness is intentionally unchanged pending a separately reviewed
  motion sample. / 步态连贯性留待小样评审后再实现。
