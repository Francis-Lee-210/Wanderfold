# Chapter 5-1 production verification / 正式关卡验证

2026-09-28. Implementation and automated verification are complete; final
production art/device acceptance is pending. The user explicitly authorized
production work and deferred remaining P2 device gates until the full level.
实现与自动检查已完成；正式素材和整关真机验收仍待用户完成，不把 P2 原型结论扩展为正式版本验收。

## Delivered / 已实现

- Separate gouache pack: 11 images, 51 sprite rectangles, original masters,
  exact generation prompts and matching Mobile/Web exports. Generated with
  OpenAI image generation from approved P1 references; no external image fetch.
- One offline `glowworm-cavern` identity after 4-4, 24 bounded walking sections
  plus the ferry section, six visible rests and one final on-foot completion.
- Real ascent and tilt slide, folding/dovetail and compass bridges; narrow warm
  18-second lamp, broad cool 35-second moving light colonies, static ceiling
  larvae and swept lethal silk; timed lateral water, low arches, cracking ledges
  and an optional reachable relative-rotation mirror alcove.
- Approximately 27 seconds of full-right-tilt ferry steering, 3-second NPC
  boarding and 120 seconds of safe automatic scenery. Corridor, hall and warm
  exit plates blend; reflections, mist, drip ripples and slow points respect
  reduced motion. NPC boarding/takeover preserve a single water playback.
- Scenic resumes at takeover, 40-second hall entry, 100-second exit entry and
  the dock. Restores remain paused, skip requires explicit Continue at the dock,
  and the player must walk to the exit. Failed saves expose retry/leave-unsaved.
- Native multi-source capture, separate microphone/motion permission controls,
  fresh calibration after interruptions, settings and thumb controls. Browser
  input is visibly labeled as equivalent author input with session-only saves.
- Shared component contracts, Dart/TypeScript identity fixture, editor visuals
  and desktop Dart execution. Existing remote snapshot allowlists continue to
  reject unsupported new components/art; no whole-stage publication protocol.

以上包括新素材、完整路线、输入生命周期、恢复、观景与作者工具；不包含公开多分区发布协议。

Stage hash / 关卡身份:
`3eda4dff8ad45a2e88de32d6bdf34d5f68b9d098eb2ab8d1ced815e65d96ab13`.

## Checks / 自动检查

Commands ran in the actual checkout, with Flutter 3.47.2 at
`/Users/rione1/flutter` and Node/npm from
`/Users/rione1/.nvm/versions/node/v24.20.0/bin`. Flutter commands ran from
`apps/mobile`; npm/script commands ran from the repository root.

| Command | Result |
| --- | --- |
| `/Users/rione1/flutter/bin/flutter analyze --no-pub` | No issues |
| `/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded` | 799 passed, 1 skipped |
| `/Users/rione1/flutter/bin/flutter test --no-pub test/glowworm --reporter expanded` | 21 passed; repeated after final presentation/input-provenance polish |
| `PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:$PATH SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run check` | Art check, lint, typecheck, tests and builds passed; Web 136, API 8, contracts 44 tests |
| `PATH=/Users/rione1/.nvm/versions/node/v24.20.0/bin:$PATH SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter npm run test:desktop-playtest --workspace @journalocracy/web` | 35 Dart checks; compiled JavaScript bridge runs 46 maps, 19 stations and 2 vehicles; simultaneous cavern tilt/sound/clearance check passed |
| `node scripts/glowworm/build-level.mjs --check` | All 25 generated maps and manifest match |
| `node scripts/glowworm/build-art.mjs --check` | 11 image hashes/dimensions and 51 rectangles match both clients |
| `python3 scripts/glowworm/verify-legacy.py` | 128 immutable content hashes, 13 P1 images, 19 prior entries and 4 chapter labels preserved |
| `/Users/rione1/flutter/bin/flutter build ios --profile --no-codesign --no-pub --target lib/glowworm_main.dart` | Direct-entry target built, 59.7 MB at that build |
| `/Users/rione1/flutter/bin/flutter build ios --profile --no-codesign --no-pub --target lib/main.dart` | Official campaign target built, 62.5 MB |
| `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/glowworm/build-preview.sh` | Isolated Web author preview built; project dependencies/platforms not changed |
| `git diff --check` | No whitespace errors |

These iOS builds were unsigned compilation checks, not installs or device tests.
No Android build/device run or backend database integration suite was performed.
以上 iOS 结果是未签名构建，不是安装或真机运行；Android 和需要数据库的集成套件未运行。

Focused tests walk every authored section without teleporting; cover the real
uphill seam and slide-jump momentum, swept silk, simultaneous sound/slide,
reachable optional alcove, cross-section death recovery, hash mismatch,
three responsive view sizes, held-input release, late startup cancellation,
water continuity, save retry and damaged newest-slot recovery at all four ferry
anchors. Completion requires an actual grounded landing at the final shore.

Browser inspection used the real Flutter Web preview in Chrome at
`http://127.0.0.1:8767/`: Continue starts play, Pause stops it, Settings is
available, and the author Sound pulse changes Lamp 0s to Lamp 18s while the
narrow cone appears. This is **not** microphone evidence. `pasture.png`,
`cave.png`, and `hall.png` are captured from the production Flutter painter
using the actual exported assets, not concept mockups or browser screenshots.
浏览器确认入口、暂停、设置与声音等效按钮；目录图片来自正式 Flutter 渲染器，不是真机截图。

## Timing and limits / 时长与边界

`route-timing.json` records a deterministic no-death author traversal: walking
464.36 seconds, minimum manual ferry 27.19 seconds, boarding 3 seconds and scenic
120 seconds, approximately **10 min 15 sec** before final shore movement.
It is an ideal lower bound with puzzle solutions known. The **12–15 min first-play
target** still needs human measurement, including reading, observation, puzzles
and recovery; do not report it as measured human timing.

The selected PNG exports are 19.41 MiB per client, with a nominal decoded RGBA
footprint of 66.01 MiB before GPU/runtime overhead. These are asset arithmetic,
not measured process memory. Native frame/raster performance and the visual
comfort of the full scenery remain device checks. P2 profile timings do not
establish production performance. The direct-entry pause menu can copy a new
production report with the stage hash, counters and frame p95 values.

## Device acceptance / 用户真机验收

From `apps/mobile`, with the phone attached / 连接手机后在移动端目录执行:

```sh
/Users/rione1/flutter/bin/flutter run --profile --target lib/glowworm_main.dart -d <device-id>
```

This inspection target uses a separate two-slot save directory
`swaybound/glowworm-production-preview`; it does not alter campaign unlocks.
The official route is Chapter 5-1 after clearing 4-4 using `lib/main.dart`.
不要用旧的 `glowworm_p2_main.dart` 来验收正式关卡。

- [ ] Review production hero poses, slopes, bridge alignment, thin silk, low
  arches, boat passengers and visual hierarchy at normal phone size.
  / 正常手机尺寸检查新素材、坡面、丝线、船上角色与光照对比。
- [ ] At normal speaker volume, keep quiet, make short sounds, and slide while
  making sounds; check water does not trigger the detector. Confirm compass and
  mirror calibration in both landscape orientations. / 复验声音、倾斜与校准。
- [ ] Complete the route, record total time/death hotspots and any blind jumps.
  / 完整通关并记录时长、失败热点和难以预判的危险。
- [ ] Pause, background, lock/unlock and cold-relaunch at a land rest, manual boat,
  NPC boarding, hall and exit. Continue must be explicit; no repeated NPC.
  / 检查暂停、后台、锁屏和冷启动恢复。
- [ ] Listen through NPC boarding and automatic departure without water restarting;
  review all 120 seconds for pacing, then check reduced motion and skip-to-dock.
  / 复听水声，检查观景节奏、减少动态效果和跳过。
- [ ] Copy the profile report after the whole run. Record device/model/OS, audible
  water, false pulses and subjective comfort separately. / 复制性能报告并补充人工观察。
- [ ] Verify equivalent Android matrix before cross-platform acceptance.
  / Android 对应矩阵完成前不声称跨平台验收通过。

Keep the main guide bilingual until the user accepts the whole level. Only then
remove English and evaluate optional map strategy B. No push, PR or merge was
performed for this local implementation.
