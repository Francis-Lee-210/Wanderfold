# Four-region campaign revision / 四区域与正式章节修订

The user reports basic testing passed and requests nine follow-up changes,
including four real continuous regions and ordinary campaign UI. Device
acceptance applies to the previous build; the new layout still needs retesting.
用户确认此前基本测试通过；本次四区域重编排与正式 UI 接入需继续复验。

## Presentation milestone / 表现阶段

- Sliding uses the same source-pixel scale as standing; it is no longer forced
  into an 18 px height. / 滑行动作保持头身比例，不再额外缩小。
- Ceiling stalactites extend farther down with their source aspect ratio;
  isolated gameplay threads have visible limestone roots. / 洞顶更明显下垂，丝线连接岩根。
- The existing deterministic prism deployment drives a left-to-right timber
  bridge reveal, completing collision support at the existing lock point.
  / 光桥使用既有展开进度伸出木质桥面，碰撞锁定规则保持。
- The traveller stands lower inside the punt; walking off the dock smoothly
  raises the visual foot anchor to the bank. The ferryman holds a still pose
  after arrival. / 主角放入船舷内部，上岸顺接岸面，靠岸后摆渡人停止划桨。
- Manual boat speed rises from 64 to 76.8 world px/s; the scenic leg takes
  105 rather than 120 seconds. Story beats and resume anchors retain their
  relative timing. / 手动航速增加 20%，观景缩为 105 秒并同比调整演出与恢复点。

Checked in `apps/mobile`: `/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded`
passed 812 tests with one existing skip; `/Users/rione1/flutter/bin/flutter analyze --no-pub`
reported no issues. From root, `SWAYBOUND_FLUTTER_SDK=/Users/rione1/flutter bash scripts/build-desktop-playtest.sh --test`
passed 35 Dart checks and compiled-JavaScript checks. `node scripts/glowworm/build-level.mjs --check`
and `python3 scripts/glowworm/verify-legacy.py` passed. Rendered captures below
are Flutter fixtures, not device screenshots.

![Sliding scale and hanging limestone](low-pendant.png)
![Connected deeper ceiling](ceiling-jump.png)
![Boat interior and faster scenic beats](voyage-storyboard.png)

Four-region authoring, expanded official-only bounds and ordinary campaign
menu integration follow this local rollback milestone.
该本地回退点之后继续完成四区域地图、专用尺寸限制与正式菜单接入。
