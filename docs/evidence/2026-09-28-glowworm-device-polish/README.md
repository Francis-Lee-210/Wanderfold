# 5-1 device-feedback revision / 5-1 真机反馈修订

The user reported 13 issues on the first production iPhone trial. This report
tracks repairs and their evidence; automated checks do not imply renewed device
or visual acceptance. / 首轮正式真机试玩反馈 13 项问题；修复检查与用户复验分别记录。

## Milestone 1: correctness / 第一阶段：基础修复

- Character crop boxes included preceding-row boot pixels. Tightened old crops,
  added a dedicated four-frame walk strip and disabled atlas mipmap bleed.
  / 修正角色裁切，引入独立换腿行走帧。
- Terrain now tiles from stable world run origins, not the camera's first tile;
  cap and slope fills share clipped physical surfaces. / 修复地块随镜头重新铺贴的闪动。
- Bridges still use the existing `MechanismSimulation` implementations. Ordinary
  levels enter explicit aiming stations; 5-1 continuously receives sensor input.
  Added stage-scoped deliberate input gates: neutral then right tilt for folding,
  away from N then back to N for compass. Slide requires neutral, then >420 input
  for 125 ms. Upright tilt uses normalized lateral gravity rather than unstable
  `atan2(x, -z)`. Existing ordinary-level detector defaults are unchanged.
  / 保留旧桥梁模拟；5-1 连续输入需明确手势，侧向重力算法避免竖直持机抖动放大。
- Headlamp lasts six seconds; origin follows the hood lamp. Keeping relative
  rotation available across cave sections avoids restarting the microphone at
  the mirror reach. The optional mirror shelf is two tiles above the main route.
  / 头灯 6 秒、发光点对齐；镜面段不中断声音会话；镜桥降低并补台阶。
- Boat bow stops at x=3740 before the x=3744 bank; player begins disembark at
  x=3622 on the supported deck. Shore touch controls are explicitly restored.
  NPC faces its boarding direction and uses integrated hands/paddle frames.
  / 船停岸前，由玩家沿船面上岸；恢复靠岸触控按钮，修正 NPC 朝向与握桨。

Checks from `apps/mobile` / 已执行检查：

```sh
flutter test --no-pub test/glowworm --reporter expanded
GLOWWORM_CAPTURE_DIR=<this-directory> flutter test --no-pub --reporter expanded
flutter analyze --no-pub
```

First milestone: **27 focused checks; 805 full-suite passes, 1 existing skip**.
See `milestone-1-flutter-tests.log`. `pasture.png`, `cave.png`, and `hall.png`
are generated runtime captures, not physical-device screenshots.
第一阶段专项 27 通过，完整回归 805 通过、1 项原有跳过；截图是运行时渲染证据。

## Remaining work / 后续工作

Distinct shorter encounters, less repetitive prop composition, layered moving
cave landmarks, and a richer scenic voyage are the next milestone. All 13
reported observations still need final user review on the updated iPhone build.
下一阶段处理路线节奏、素材变化和观景；最终需更新版本真机复验。
