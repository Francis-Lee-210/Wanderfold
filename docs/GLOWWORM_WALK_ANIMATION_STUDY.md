# Continuous traveller walking / 连贯行走动画研究

2026-09-28 · Research only. The user requested exploration before implementation.
No walking renderer, walking atlas, dependency or animation tool was changed.
本次只研究；不修改行走代码、图集，不安装工具。以下参数是待验证的制作建议。

## Observations / 当前原因

- `hero-walk-v4.png` contains eight independently painted poses. The hood,
  cloak contour and leg spacing change between images; the second contact
  does not consistently read as the opposite leg. A shared foot anchor cannot
  repair those internal differences.
  八张图的帽子、披风轮廓与腿间距存在变化，第二次着地也不总能看出换腿；
  统一脚底锚点无法修正身体内部的变化。
- `GouacheScene` advances eight poses over 112 logical pixels of grounded
  movement. At the current normal speed of 192 px/s, that is about 13.7 pose
  changes/s. Each pose holds for its first half, then blends with the next
  image for approximately 36 ms. Alpha blending combines two silhouettes;
  it does not move a knee, ankle or toe along an intermediate trajectory.
  当前完整周期对应 112 像素，正常速度约每秒切换 13.7 个姿势。每帧前半段停留，
  后半段约 36 毫秒混图；淡入淡出不会生成膝盖、脚踝、脚尖的中间运动轨迹。
- Consistent contact timing, toe lift, body weight transfer and matching first/
  last pose velocity are missing from the asset specification. These are
  animation-quality risks identified from source and atlas inspection, not a
  new diagnosis of phone rendering performance. A passing pixel-difference
  test from the previous revision did not establish perceived smoothness.
  需要明确脚掌支撑、脚尖抬起、重心转移及首尾速度连续性。此前像素变化测试通过，
  并不代表步态已在视觉上验收；也不能由顿挫直接推断为手机掉帧。

## Options / 可选路线

| Route / 路线 | Benefit / 优点 | Cost and limitation / 成本与限制 |
| --- | --- | --- |
| **Recommended first: one rig, rendered to a sprite sequence / 优先：统一骨架制作，再导出序列帧** | Keeps the approved gouache appearance and current atlas renderer; every intermediate pose comes from the same body. / 保留水粉风格和现有图集管线，所有中间帧来自同一个角色。 | Needs layered source art and a properly authored loop; exported images still have a finite sampling rate. / 需要角色分层与动作制作，序列帧仍有采样上限。 |
| Runtime bones and meshes / 游戏内实时骨骼与网格 | Continuous transform interpolation; convenient transitions and foot targets on slopes. / 连续插值，便于动作切换和坡面脚部对齐。 | Requires a rendering/runtime integration and profiling; independent bitmap parts can expose seams or look like a puppet. / 要新增运行时接入和性能验证，分片可能露缝或产生木偶感。 |
| More independent generated poses / 继续独立生成更多姿势 | Quick visual candidates. / 概念探索快。 | More frames do not guarantee limb identity, trajectories or seamless loops. Whole-image crossfades retain double contours. / 帧数更多也不保证结构、轨迹和循环一致，混图仍可能重影。 |

The recommendation is a production workflow, not an endorsement or purchase
request for a particular tool. Spine documents continuous curve controls and
IK foot targets; the same principles can inform an offline authoring workflow.
Tool availability, editable source, export and licensing should be checked only
when that workflow is selected. [Spine curves](https://esotericsoftware.com/spine-graph),
[Spine IK](https://esotericsoftware.com/spine-ik-constraints).
建议的是制作方式，不是要求购买某款软件。核心是连续曲线和脚部目标约束；选定
路线后再确认工具、源文件和导出能力。Spine 的 IK 功能不属于 Essential 版本。

## Proposed small proof / 建议先做的小样

1. Use the approved hero as the visual reference. Separate near/far thigh,
   shin and boot, torso, hood, arms, backpack and cloak; paint occluded joints
   so rotations never expose holes. Preserve proportions and lamp position.
   以现有角色定稿分层，明确前后腿并补全被遮挡的关节；固定身材与头灯位置。
2. Author a full two-step loop: contact → compression → passing → lift,
   followed by the opposite leg. The supporting foot moves backward relative
   to the body at the ground-travel rate; the free foot follows a low arc.
   Knees must not snap or swap identity. Keep subtle body bob and a delayed
   cloak response. These are proposed motion rules, not implemented values.
   完整循环包括左右各一步：触地→下压→经过→抬起。支撑脚相对身体后移的速度
   对应地面移动速度，摆动脚走低弧线；膝盖不突跳、不换身份，身体轻起伏、披风稍滞后。
3. First inspect the continuous loop alone at the actual approximately
   42-logical-pixel hero height. Compare 24- and 32-pose exports with the same
   root, crop and duration, without whole-image crossfades. At 192 px/s and a
   112-pixel cycle these sample about 41 and 55 poses/s respectively. Tune the
   cycle length to the foot contact motion; 112 pixels is a baseline, not a
   fixed requirement. Avoid duplicating the first pose as an extra last frame.
   先以实际约 42 逻辑像素的角色高度预览，比较 24/32 帧同一动作的导出；
   不通过整张混图掩盖问题。现有速度与周期下约每秒 41/55 次姿势采样；
   周期距离要跟脚部实际步幅匹配，不能把 112 像素当成必须保持的值。
4. Before integration, review normal speed, half speed, loop seam, starting,
   stopping and reversing. Then test actual terrain, climb/descend, jump and
   slide transitions. Only slide-origin jumps use the landing pose. A later
   implementation must preserve physics, collision and existing chapters.
   接入前检查正常速度、半速、循环接缝、启停和转向；再检查坡面、跳跃和滑行切换。
   仅滑铲起跳使用落地帧，动画不能改动碰撞和前四章行为。

## Acceptance proposal / 建议验收标准

- The supporting boot stays within about one logical pixel of its ground
  contact through the support phase; no visible backward skating or foot pop.
  支撑阶段脚掌相对地面的滑移控制在约一逻辑像素内，不出现明显溜冰或脚尖突跳。
- Knees follow continuous arcs; head size, coat width and near/far leg identity
  remain stable. First/last pose position **and velocity** join smoothly.
  膝盖轨迹连贯，头部尺寸、衣服宽度、前后腿身份稳定，循环首尾位置和速度均连贯。
- Review at game scale against a ground grid as well as in the cave; an
  enlarged contact sheet alone cannot establish smooth walking.
  必须在实际游戏尺寸、带地面参考线及洞穴背景中观看，不能只验收放大的帧表。
- Compare device frame pacing before/after separately. Approve the isolated
  motion sample first, then its integration. No animation route is approved or
  implemented by this study itself.
  动作质量与设备帧耗分别检验，先验收小样再接入；本研究不代表路线已获批准或实现。
