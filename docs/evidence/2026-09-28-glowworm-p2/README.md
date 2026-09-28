# Glowworm P2 — high-risk prototype evidence / 高风险原型证据

Date / 日期: 2026-09-28. Issue #51, Chapter 5-1 / 第 5 章第 1 关.

**Status / 状态:** The user reports that the iPhone water-envelope v2 retest has no remaining sound problems: audible water no longer causes false activation, intended sounds work, including during tilt slide. Latest automated checks: 777 passed / 1 skipped, clean static analysis. The user also confirms the pause/background recovery trial behaves as expected. Sound/coexistence and interruption/recovery are accepted under the tested conditions; scenic timing evidence is recorded, while boat audio continuity is now accepted by user report and passenger/save observations remain unconfirmed. P2 overall remains **in progress**. / 用户确认 iPhone 水声判定 v2 复测已无声音问题：水声不再误触发，主动发声及倾斜滑行时发声正常。最新自动检查 777 通过 / 1 跳过，静态分析无问题。用户另确认暂停/后台恢复测试符合预期，声音共存与中断恢复均通过本轮真机验收；已记录观景耗时报告，船阶段音频连续性已获用户复测确认通过，乘客及保存恢复仍待确认，P2 整体仍在进行。

## Run / 运行

From the repository root / 从项目根目录执行：

```sh
cd apps/mobile
/Users/rione1/flutter/bin/flutter run --profile --no-pub -t lib/glowworm_p2_main.dart -d 00008140-001474A13E7B001C
```

The entry point is separate from `lib/main.dart`; ordinary campaign loading, map contracts, art pack registration, and completion records are unchanged. Release mode refuses the experimental entry. / 独立入口，不接入正式关卡菜单，不修改正式地图合同、美术包注册或完成记录；Release 模式拒绝实验入口。

Optional desktop author preview / 可选桌面作者预览：

```sh
/Users/rione1/flutter/bin/flutter run --no-pub -t lib/glowworm_p2_main.dart -d chrome
```

Web author controls are explicitly labelled and cannot establish native microphone, tilt, or phone performance acceptance. / Web 的作者控制明确标记，不能作为原生麦克风、倾斜或手机性能验收证据。

## What each room establishes / 每个房间验证什么

| Room / 房间 | Implemented experiment / 已实现实验 | Limits / 限制 |
|---|---|---|
| 1 slopes | Continuous linear ascent/descent, existing jump motor and jump release, designated tilt slide, low arch with blocked standing, gap, safe stop and death checkpoint. / 连续线性坡面、复用跳跃与松手截断、指定区域倾斜滑铲、低拱阻止站起、跳坑、安全停下和死亡检查点。 | Experimental surface solver; not a new V2 map component. / 实验坡面求解器，尚未作为 V2 组件接入。 |
| 2 cave | Same movement with simultaneous tilt/audioPulse capture; 18 s warm headlamp, 35 s larger cool swarm, bounded refresh, occlusion by rock/ground, fixed safe lamps, lethal thin threads, expiry and swarm return. / 同时倾斜和音量脉冲采集，18 秒暖头灯、35 秒较大冷光群、有界刷新、岩体与地面遮挡、固定安全灯、致命细丝和到期返航。 | PCM derived features only. Echo/noise processing is an opt-in platform request, not proof of echo rejection. / 仅使用 PCM 派生特征；启用回声/降噪参数并不等于已证明无自触发。 |
| 3 scenic | Tilt boat → 3 s NPC boarding → 120 s automatic three-act cruise → dock → required shore walk. Dense points, water reflections, waterfall and two passengers. / 倾斜船 → 3 秒 NPC 上船 → 120 秒三段自动航程 → 靠岸 → 必须步行至终点；密集光点、水面反射、瀑布和双乘客。 | Manual trip is compressed to about 2.4 s at maximum tilt for this test, not the final 20–35 s pacing. Greybox visuals are not P1 production art or final beauty acceptance. / 原型手动段最大倾角约 2.4 秒，尚非正式 20–35 秒节奏；灰盒画面不代表最终美术验收。 |
| Section/boat resume | Shared experimental identity with room and ferry phase; checksum and bounded-state validation; safe grounded saves; always paused restoration with zero velocity; NPC derived from saved phase. / 同一实验身份保存房间和船阶段，校验和与状态边界验证，安全落地保存，恢复时暂停且速度归零，乘客依据阶段恢复。 | Prototype route only, not the final S1–S8 manifest or production migration format. / 仅实验路线，尚非正式 S1–S8 清单或正式存档迁移格式。 |

Use the bottom left/right and Jump controls for walking/jumping. Phone tilt controls slide in the marked area and the manual boat. Toolbar scrolls horizontally. / 底部左右和 Jump 控制步行、跳跃；手机倾斜在指定区域控制滑铲，在手动船阶段控制船；顶部工具栏可横向滚动。

Pause, death, backgrounding, lost window focus and room changes stop capture and playback. Starting/resuming explicitly recalibrates required sensors. The manual-to-boarding transition releases tilt only; boarding, cruise and landing keep the existing water playback running. Completion stops playback. No microphone is requested in the scenic room. / 暂停、死亡、退到后台、失去窗口焦点和换房间会停止采集及播放；手动开始/恢复重新校准所需传感器。手动航行进入登船时仅释放倾斜；登船、自动航行和靠岸均保持原水声连续播放，到达终点后停止。观景房间不请求麦克风。

Save/Restore uses `<application-support>/swaybound/glowworm-p2/resume.json`, separate from official campaign state. Browser saves last only for that page session. Boat phase boundaries and room changes save automatically; safe grounded saves can also be made manually. / 保存使用独立实验文件，浏览器只保留本页会话存档；换房间及船阶段变化自动保存，也可安全落地后手动保存。

## Initial automated evidence / 初始自动验证

All commands below ran from `apps/mobile`, using the existing installed SDK and dependencies. / 以下命令均在 `apps/mobile` 执行，使用既有 SDK 与依赖。

| Command / 命令 | Result / 结果 |
|---|---|
| `/Users/rione1/flutter/bin/flutter analyze --no-pub` | No issues / 无问题。 See `analyze.log`. |
| `/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded` | **752 passed, 1 skipped** / 752 通过、1 跳过。 See `full-mobile-tests.log`. |
| `/Users/rione1/flutter/bin/flutter test --no-pub test/prototypes/glowworm test/sensors/media_sensor_device_test.dart --reporter expanded` | **28 passed** / 28 通过。 See `focused-tests.log`. |
| `git diff --check` | Passed / 通过。 |
| `/Users/rione1/flutter/bin/flutter devices` | iPhone 16 Pro, iOS 26.6.1 detected wirelessly; macOS and Chrome also available. / 无线检测到 iPhone 16 Pro、iOS 26.6.1。 |
| Profile run command above / 上方 Profile 运行命令 | Xcode build succeeded in 35.9 s; install/launch succeeded and VM service connected. / Xcode 构建成功，35.9 秒；安装启动成功，VM service 已连接。 |

The 21 added tests cover ramp following, slide/arch clearance, jump release, gap crossing, deaths, threads, light timing/occlusion, ferry phases, invalid resumes, concurrent capture cleanup, interrupted start, no hidden permission prompts, opt-in audio processing, small-screen UI and lifecycle pause. Existing tests prove default microphone configuration remains unchanged. / 新增 21 项测试覆盖坡面、低拱、跳跃、跳坑、死亡、细丝、光照、船状态、非法恢复、并行输入释放、启动中断、权限、音频开关、小屏界面和生命周期；旧默认采集配置保持不变有测试验证。

Screenshots `p2-*-author-fixture.png` are actual Widget/CustomPainter output at 844×390, with deterministic **author fixtures**. They are visual evidence, not iPhone captures or proof of a completed playthrough. / 截图来自真实 Widget/CustomPainter，844×390 作者测试状态，不是 iPhone 截图或完整通关证明。

## Physical-device trial / 真机验收记录

Device / 设备: iPhone 16 Pro, iOS 26.6.1, Profile mode. User confirmed availability to participate. / 用户已确认可以配合。

| Check / 检查 | Result / 结果 |
|---|---|
| Cave permission and calibration / 洞穴授权及校准 | Normal capture works in the reported v2 trial; permission denial/revocation was not reported. / 本轮 v2 反馈中采集正常；未报告拒绝或撤销权限场景。 |
| Ambience audible during capture / 采集时音景可听 | User reports audible / 用户确认能听见 |
| Quiet playback / 只播放环境音 | Passed by user report after v2; no remaining water/drip false-trigger problem reported. / v2 复测用户确认通过，已无流水/滴水误触发问题。 |
| Short sound lights both lamp and nearby swarm / 短促发声同时激活头灯及附近光群 | Passed by user report after v2. / v2 复测用户确认通过。 |
| Repeat sound during tilted slide / 倾斜滑行时重复发声 | Passed by user report after v2. / v2 复测用户确认通过。 |
| Pause/background releases mic; return stays paused; explicit restart / 暂停或后台释放麦克风，返回保持暂停，手动重启 | Passed by user report: “符合预期”, including Home/lock return and interrupted startup. / 用户反馈“符合预期”，包含主屏幕/锁屏返回及启动中断。 |
| Water continuity at NPC boarding and cruise start / NPC 登船及自动航行起步时水声连续 | Passed by user report: “测试通过” after the phase-transition audio fix. / 阶段切换音频修复后用户反馈“测试通过”。 |
| Boat passengers, automatic travel, Save/Restore, skip then shore walk / 船乘客、自动航行、恢复、跳过后上岸步行 | Pending / 待用户报告 |
| Scenic Profile sample / 观景 Profile 采样 | User-supplied Native/Profile report: 17,396 frames, zero over 16.67 ms build/raster budget; last 3,600 samples p95 build 1.44 ms / raster 3.34 ms. Collected before the boat-audio fix. / 用户提供原生 Profile 报告：17,396 帧，构建/栅格超预算 0 帧，最近 3,600 帧 p95 为 1.44/3.34ms；采集于船只音频修复前。 |

Acceptance source: on 2026-09-28, the user replied “现在已经完全没有问题” to the v2 sound retest. This is qualitative user-reported iPhone evidence; the final observation duration, event counts and system volume were not supplied. It does not establish Android coverage or accept the entire P2 phase. / 验收来源：2026-09-28 用户针对 v2 声音复测反馈“现在已经完全没有问题”。这是用户报告的 iPhone 定性结果，未提供最终观察时长、触发次数或系统音量，不代表 Android 或整个 P2 已验收。

Copy report reports frame count, build/raster p95 for the last 3,600 samples, frames exceeding a 16.67 ms build/raster budget, room, pulse count and input provenance. It is not a complete GPU/thermal/battery profile; it deliberately labels debug/web measurements. Reset by reselecting a room. / 报告包含帧数、最近 3,600 帧构建/栅格 p95、超过 16.67ms 预算帧数、房间、声音次数和输入来源；不代表完整 GPU、发热和电池评估，Debug/Web 来源明确标记；重新选择房间重置采样。

The following sections preserve iteration history; the table above and v2 acceptance below describe the current result. / 以下保留迭代历史；当前结果以上表与下方 v2 验收记录为准。

### First device feedback / 第一轮设备反馈

The user reported: “点击左右和jump按钮没用” (left/right and Jump do not respond). The installed build globally suspends simulation while either required sensor is calibrating/degraded; this is a possible cause, not yet confirmed. Requested the PAUSED/RUNNING label and lower status text. / 用户报告左右及 Jump 无响应。当前构建在任一所需传感器校准或信号不可靠时冻结整个模拟，这是待确认的可能原因；已请求顶部运行状态和底部提示文字。

A held-walk/multitouch-jump Widget regression test was added after the passing suite above. Its execution permission was rejected, so that new test is **unrun**; the 752/28 results above predate this additional test. No fix or successful phone retest is claimed. / 已在上述通过的套件之后新增按住移动/多点触摸跳跃回归测试，但执行授权被拒绝，新增测试尚未运行；752/28 的结果均在此次新增测试之前，不宣称已修复或真机复测通过。

### Sound processing correction / 声音处理修正

The user subsequently confirmed the buttons work. A regression reproduced a valid audio onset being blocked by tilt calibration (expected 1 accepted pulse, got 0). The prototype now samples each source independently every fixed step; calibrating/degraded channels contribute no usable values but no longer freeze other channels or touch movement. Terminal failures, denied permissions and stale streams still pause/release capture. / 用户随后确认按钮可用。回归测试复现有效音频脉冲被倾斜校准阻塞（期望接受 1 次，实际 0 次）；修复后每个固定步独立读取输入，校准/信号不可靠的通道不提供有效值，但不再冻结其他通道及触屏。终止性错误、拒绝授权、过期数据仍暂停并释放采集。

Verification after the fix: `/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded` passed **755 tests, 1 skipped** (`sound-fix-full-tests.log`); `/Users/rione1/flutter/bin/flutter analyze --no-pub` reported no issues (`sound-fix-analyze.log`). The previously unrun held-walk/multitouch test also passes in this suite. The new cases exercise the actual SensorSession feature pipeline with controlled gravity/audio readings, including refreshing both lights during a continuous tilt slide. / 修复后完整回归 755 通过、1 跳过，静态分析无问题；此前未运行的触摸测试也已通过，新增用例通过真实 SensorSession 特征处理路径注入可控重力/声音样本，验证连续倾斜滑行中的灯光刷新。

The corrected Profile build was installed and launched successfully on the same iPhone: Xcode build 15.6 s, install/launch 4.5 s, VM service connected. Physical retest is pending. / 修复版 Profile 已成功安装并启动：构建 15.6 秒，安装启动 4.5 秒，VM service 连接成功；等待用户真机复测。

The diagnostic line now shows individual channel readiness, derived sound level and accepted pulse count. Shared audio detection thresholds and old campaign policy are unchanged. Automated derived-feature fixtures are not proof of physical sound reliability; repeat the same phone trial. / 状态行显示各通道就绪状态、派生声音强度和已接受次数；未改共享声音阈值或旧关卡策略。派生特征测试不替代真机可靠性验证，需要按同一流程复测。

### Retest after independent-input correction / 输入解耦后的复测

User report: activation either fails with `missing, constant or clipped` and `sound 0%`, or is triggered by background music. Therefore the physical sound/ambience gate **still fails**. The prior input-blocking fix does not establish a reliable audio detector. / 用户报告：要么显示错误及 sound 0% 而不触发，要么由背景音乐误触发；因此声音与音景真机验收仍失败，输入解耦修复不代表声音检测可靠。

Current detector: 50 ms RMS windows; about 2 s median noise calibration; onset at +12 dB over baseline, rearm at +6 dB, 150 ms source cooldown and 450 ms world cooldown. Near-zero RMS, poor quality or at least 2% clipped samples clears the noise calibration. Displayed sound is derived relative level, forced to zero for rejected/calibrating frames; it is not raw microphone amplitude. Playback provenance is not classified. / 当前逻辑为 50ms RMS 窗口、约 2 秒噪声中位数校准、+12dB 起音、+6dB 重新就绪、150ms 检测冷却及 450ms 关卡冷却。近零 RMS、质量不足或至少 2% 削波清除校准。界面强度是相对基准的派生值，拒绝/校准时置零，不是原始麦克风振幅；没有辨别声音来自玩家还是播放内容。

Local `record_ios 2.1.1` source confirms `echoCancel` enables AVAudioEngine input voice processing, while `noiseSuppress` has no separate use in its streaming delegate. The exact cause of a rejected real-device buffer is still unknown because the combined UI message does not expose RMS and clipping separately. Do not claim that a threshold change alone solves speaker feedback. / 本地插件源码证实 echoCancel 启用输入语音处理，noiseSuppress 在 iOS 流委托中没有单独实现。合并的错误提示未分别暴露 RMS 与削波，尚不能确定此次真机拒绝数据的具体原因；不能宣称单调阈值即可解决扬声器回授。

### Natural water ambience audition / 自然水声音景试听

Following the user's suggestion, cave and scenic rooms now use a new original 32-second flowing-water/drip loop, without melody or percussion. The exterior slope room retains the existing music. `Water ON/OFF` controls the cave loop; the report includes the selected asset. This is an audition direction, awaiting listening feedback. / 按用户建议，洞穴与观景船区域换为原创 32 秒流水/滴水循环，无旋律或打击节拍；洞外保留原音乐。洞内显示 Water ON/OFF，报告记录素材路径。本版为待试听方向。

Source and provenance: [P2 audio](../../../art/glowworm-cavern/p2-audio/README.md). Exact regeneration check, independent Python WAV decode, SHA-256/RMS verification and no-clipping validation passed. Source-level maximum 50 ms RMS rise is about 1.88 dB above its median; this does not establish microphone echo rejection. / 来源与制作见链接；精确重生成、独立 WAV 解码、哈希/RMS 和无削波验证通过；素材自身 50ms RMS 增幅约 1.88dB，不代表真机回声抑制通过。

Validation: `/Users/rione1/flutter/bin/flutter test --no-pub test/prototypes/glowworm/prototype_page_test.dart --reporter expanded` passed 7 tests and refreshed screenshots (`water-widget-tests.log`); the full suite passed 755 tests / 1 skipped (`water-full-tests.log`); `flutter analyze --no-pub` found no issues (`water-analyze.log`). / 验证：7 项界面测试通过并更新截图；完整套件 755 通过、1 跳过，静态分析无问题。

The water audition Profile build launched on the iPhone successfully (15.9 s Xcode build, 4.3 s install/launch, VM service connected). Actual listening and detector retest remain pending. / 水声试听版已在 iPhone 成功启动（构建 15.9 秒、安装启动 4.3 秒、VM service 已连接）；实际听感和检测器复测待用户反馈。

No detection thresholds or calibration reset rules changed in this audition. The near-zero/clipped rejection and speaker self-triggering remain unresolved physical-device issues until measured again. / 本次未更改检测阈值或校准重置规则，近零/削波拒绝和外放误触发仍是待真机验证的问题。

### P2 water-envelope v2 / 水声背景判定第二版

The user confirmed intended sound and tilted-slide activation now work, but remaining false activations mainly come from the phone's own water/drip playback. Device volume was not reported. / 用户确认主动发声、滑行时发声已可用，残留误触发主要来自手机自身流水/滴水；未报告系统音量。

Implemented an isolated `PrototypeSoundDetector` through an optional `SensorSession.featuresFactory`. Ordinary sessions retain the original `SensorFeatures` and old audio thresholds. The loop now starts before microphone acquisition so calibration includes the playing soundscape. A startup cancelled while playback is pending cannot subsequently start capture; capture permission failure also stops the loop. / 使用可选工厂接入独立原型检测器，普通会话仍使用原来的特征处理与阈值；先播放音景，再开启采集，使校准包含音景；等待播放启动期间取消不会随后启动采集，权限失败也会停止音景。

Provisional v2 rules, not final tuning / 第二版原型参数，尚非最终调优：

- Calibrate for at least 3 seconds and 60 valid derived windows with water audible. / 在可听水声下采集至少 3 秒、60 个有效派生窗口。
- RMS trigger = max(0.004 full scale, 4 × calibration 90th-percentile RMS, 1.8 × largest calibration RMS). The last term gives margin above the strongest sampled drip. / 触发阈值为三个值的最大值：0.004、校准 90 分位 RMS 的 4 倍、校准峰值 RMS 的 1.8 倍。
- Require two fresh 50 ms windows above threshold, separated by at least 45 ms; a gap over 100 ms cannot join two peaks. / 要求两个新鲜 50ms 窗口，时间至少相隔 45ms；超过 100ms 的间隔不能拼接起音。
- Re-arm only after at least 150 ms below half the threshold; retain 450 ms cooldown and one event per held sound. / 回落到一半阈值以下至少 150ms 才再次就绪；450ms 冷却、持续发声只触发一次。
- Zero/near-zero sample buffers count as quiet and keep established calibration. Clipping/low quality rejects events and disarms without deleting an established background estimate. A genuine stream gap over 500 ms resets calibration. / 静音缓冲保留已有校准；削波或质量差抑制事件但不删除已建立基准；采集间隔超过 500ms 则重新校准。
- `level 50%` is now the current trigger amplitude; duration/re-arm conditions still apply. No raw recordings are saved. / level 50% 对应当前触发强度，仍需满足持续时间及重新就绪条件；不保存原始录音。

Validation commands, run from `apps/mobile` / 验证命令：

- `/Users/rione1/flutter/bin/flutter test --no-pub test/prototypes/glowworm test/sensors/sensor_session_test.dart --reporter expanded`: **58 passed**, `envelope-focused-tests.log`.
- `/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded`: **766 passed / 1 skipped**, `envelope-full-tests.log`.
- `/Users/rione1/flutter/bin/flutter analyze --no-pub`: **no issues**, `envelope-analyze.log`.
- `git diff --check`: passed / 通过。

Fixtures cover steady water/drip peaks, isolated sharp transients, short sound acceptance, silence, clipping, stale/duplicate data, reorientation, continued slide input and startup cancellation. These are controlled feature sequences, not recordings of the user's phone speaker; no guarantee of real-world echo rejection is claimed. / 测试覆盖水声峰值、单次尖峰、短声、静音、削波、过期/重复数据、旋转、持续滑行和启动取消；这是受控特征序列，不是真机扬声器录音，不能宣称已完成真实回声抑制。

The v2 Profile build was installed and launched on the iPhone successfully (Xcode 14.9 s; install/launch 11.7 s; VM service connected). The user subsequently confirmed no remaining problems in the sound retest. Retain this detector and water loop as the P2 sound baseline. / v2 Profile 已在 iPhone 安装启动成功；用户随后确认本轮声音复测已无问题，保留此检测器与水声循环作为 P2 声音基线。

Repeatability protocol for future builds: keep Water ON at the intended volume, stay quiet through calibration, then observe `accepted` for 40 seconds (more than one 32 s loop). Next test ordinary short sounds and sound during tilt. If system playback volume changes, Pause/Start to recalibrate. This protocol's exact duration/counts were not documented in the user's qualitative acceptance. / 后续版本复测流程：正常音量保持 Water ON，校准时安静，校准后观察 accepted 40 秒，再测普通短声及滑行时发声；改变系统播放音量后 Pause/Start 重新校准。用户本次定性验收未提供该流程的精确时长或计数。

### Pause and background recovery trial / 暂停与后台恢复验证

Following the accepted sound trial, the next check keeps the same detector and
runtime implementation. Five new Widget tests use the real `PrototypeCapture`
and `SensorSession` with controlled device events and a fake audio player; they
do not use author-input bypasses. / 声音验收通过后，下一步保持现有检测器和运行时实现，
验证暂停与后台恢复。新增 5 项 Widget 测试通过真实采集会话接入可控设备事件及音频替身，
不使用作者输入旁路。

- Pause button, background lifecycle and native window focus loss all stop
  capture and water playback. Returning freezes world position and light timers
  until Start; held touch input and old-session sounds cannot replay. Fresh Start
  recalibrates and new sounds refresh both lights. / 暂停、后台、失去焦点均停止采集与水声；
  返回后位置和灯光倒计时保持暂停，旧按键和旧会话声音不重放；Start 后重新校准，
  新发声可刷新两个光源。
- Backgrounding during pending water playback or pending sensor startup cancels
  the late start. Return remains paused with Start enabled; explicit restart works.
  / 在水声或传感器尚未启动完成时切到后台，迟到的启动会被取消；返回保持暂停，
  Start 可用且可以正常重启。

Focused command from `apps/mobile` / 在 `apps/mobile` 执行专项命令：

```sh
/Users/rione1/flutter/bin/flutter test --no-pub test/prototypes/glowworm/prototype_lifecycle_test.dart --reporter expanded
```

Result: **5 passed**, `lifecycle-focused-tests.log`. These verify application
behaviour with test doubles; the phone trial and its user-reported result below
provide separate hardware evidence. / **5 项通过**；日志见上述文件。此证据验证应用与替身边界，
以下手机操作及用户反馈单独记录真机结果。

Full validation from `apps/mobile` / 同目录完整验证：

- `/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded`:
  **771 passed / 1 skipped**, `lifecycle-full-tests.log`.
- `/Users/rione1/flutter/bin/flutter analyze --no-pub`:
  **no issues / 无问题**, `lifecycle-analyze.log`.
- `/Users/rione1/flutter/bin/flutter devices --device-timeout 15`:
  iPhone 16 Pro, iOS 26.6.1 detected wirelessly / 无线检测成功。

| Phone action / 手机操作 | Expected / 预期 |
|---|---|
| Open `2 cave`, keep `Water ON`, press Start, hold a neutral grip and stay quiet for at least 3 s; make a short sound. / 进入洞穴、打开水声、Start 后平稳安静至少 3 秒，再发短声。 | Water is audible; sound lights the lamp and nearby swarm. / 水声可听，发声点亮头灯与附近光群。 |
| Press Pause; wait 5 s, tilt and make a sound. / 点 Pause，等待 5 秒，倾斜并发声。 | PAUSED; water and live microphone use stop; position and light timers stay fixed. / 显示暂停，水声及实时麦克风使用停止，位置和灯光倒计时不变。 |
| Press Start, recalibrate quietly, then make a sound and slide. / Start 后重新安静校准，再发声并滑行。 | Water, intentional sound and tilt all work again; no stuck direction/jump. / 水声、发声及倾斜均恢复，无卡住的移动或跳跃。 |
| While running, go to the Home screen for 10 s and return. Repeat once with screen lock/unlock. / 运行中退到主屏幕 10 秒后返回，再锁屏/解锁测试一次。 | Capture/playback stop during interruption; return stays PAUSED, without automatic movement or light expiry; Start is required. / 中断时停止采集和播放，返回保持暂停，不自行移动或消耗照明时间，需手动 Start。 |
| Press Start and immediately go Home during startup/calibration, then return and Start again. / 按 Start 后立即在启动或校准期间退到主屏幕，返回后再次 Start。 | No delayed restart in the background; Start does not remain disabled and the next calibration works. / 后台不迟到重启，Start 不一直禁用，下一轮可正常校准。 |

**Device result / 真机结果:** On 2026-09-28 the user replied “符合预期” to the
pause, Home/lock return, explicit restart and interrupted-startup trial. Record
these cases as passed by user report on the iPhone 16 Pro Profile build. This
does not establish process-termination/save recovery or Android acceptance. /
2026-09-28 用户针对暂停、主屏幕/锁屏返回、手动重启及启动中断测试反馈“符合预期”，
记录为本轮 iPhone 16 Pro Profile 真机验收通过；不延伸为进程终止后的存档恢复或 Android 验收。

The same runtime Profile build was installed and launched for this trial:
Xcode build 12.3 s, install/launch 4.4 s, VM service connected. No detector or
gameplay code changed in this step. / 本轮 Profile 构建已安装启动，Xcode 构建 12.3 秒、
安装启动 4.4 秒、VM service 已连接；本步骤未修改检测器或游戏运行时代码。

### Boat continuation and scenic performance trial / 船上续玩与观景性能验证

The next trial retains the accepted runtime and installed Profile build. Five
new storage tests use real temporary files and mock only the application-support
directory lookup. They cover all ferry phases, including completion, through a
new store instance; paused restoration with unchanged passenger/boat state;
serialized saves; invalid-write preservation and later recovery; corrupt or
oversized files; and refusal to promote an unfinished temporary file. A new store
instance is not proof of an actual iOS process restart. / 本轮沿用已安装的 Profile
运行时。新增 5 项存档测试使用真实临时文件，仅替换应用目录查询；覆盖含完成状态在内的
各船阶段重新读取、暂停恢复及乘客/船位置一致、顺序保存、非法写入不破坏有效存档且后续
仍能保存、损坏/超大文件拒绝、未完成临时文件不冒充正式存档。新存储对象读取不代表已
完成 iOS 进程重启真机测试。

Command from `apps/mobile` / 在 `apps/mobile` 执行：

```sh
/Users/rione1/flutter/bin/flutter test --no-pub test/prototypes/glowworm/prototype_store_test.dart test/prototypes/glowworm/prototype_world_test.dart --reporter expanded
```

Result: **18 passed**, `boat-focused-tests.log` (5 storage + 13 existing world
tests). / **18 项通过**，含 5 项存档及 13 项既有世界逻辑测试。

Full validation from `apps/mobile` / 同目录完整验证：

- `/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded`: **776 passed / 1 skipped**, `boat-full-tests.log`.
- `/Users/rione1/flutter/bin/flutter analyze --no-pub`: **no issues / 无问题**, `boat-analyze.log`.
- `git diff --check`: passed / 通过。


| Phone action / 手机操作 | Expected / 预期 |
|---|---|
| Select `3 scenic`, Start, hold neutral for calibration, then tilt right. / 选择观景房间，Start 后平稳校准，再右倾。 | Manual tilt moves the boat; the NPC boards at the intermediate stop, then automatic travel begins. / 手动倾斜驱船，中途 NPC 登船后自动航行。 |
| About 20 s into cruise, Save; wait for Saved, Start and travel another 5 s, then Restore. / 自动航行约 20 秒后保存，等待 Saved，继续约 5 秒再恢复。 | Returns to saved boat position/phase, PAUSED, with exactly one NPC; Start resumes without replaying boarding. / 回到保存的船位置/阶段并暂停，NPC 不重复或消失，Start 后继续而不重新登船。 |
| Continue through the 120 s scenic cruise and walk right after landing. / 继续走完 120 秒航程，靠岸后向右步行。 | Cruise progresses without input; landing alone does not complete the route; reaching the shore goal completes it. / 自动观景无需输入，靠岸不自动完成，步行抵达岸上终点才完成。 |
| Copy report before changing rooms; report visible stutter and passenger issues. / 换房间前复制报告，并反馈卡顿或乘客异常。 | Native/Profile provenance, frame samples and build/raster p95 available for review against the 16.67 ms budget. / 获得 Native/Profile 来源、帧样本及构建/栅格 p95，用于对照 16.67ms 预算。 |

Changing rooms automatically saves and may replace the intended restore point.
Keep the same room during Save/Restore testing. The report accumulates that
room's running samples, with p95 limited to the last 3,600 samples; it does not
measure GPU/thermal stability or replace the user's smoothness report. / 换房间会
自动保存，可能覆盖待恢复位置；保存恢复测试期间保持同一房间。报告累积该房间运行中的
样本，p95 仅取最近 3,600 个样本，不代表 GPU/发热稳定性，也不替代用户的流畅度反馈。

Follow-up cases after collecting the uninterrupted-cruise report / 收集航程报告后的补充用例：

- Save during cruise, wait for confirmation, fully close and reopen the app;
  press Restore **before selecting a room**, then Start. The initial prototype
  screen does not automatically load the save. / 航行中保存并等确认，彻底关闭再打开应用，
  **先点 Restore，不要先选房间**，再 Start；原型初始页面不会自动加载存档。
- In a separate scenic run, Skip to dock should land paused with the NPC;
  Start and walk ashore to finish. It must not report completion at the skip.
  / 单独一次观景试验中点 Skip to dock，应携 NPC 靠岸并暂停；Start 后仍需步行到终点，
  跳过本身不能报告完成。

**Device result / 真机结果:** The user supplied
[the original Native/Profile report](iphone-scenic-profile-01.txt), showing scenic
`phase: complete`, no deaths and 17,396 measured frames with zero build/raster
budget overruns. Build p95 is 1.44 ms and raster p95 is 3.34 ms for the last 3,600
frames. These satisfy the measured 16.67 ms build/raster budget for this run;
they do not establish actual display FPS, absence of audible interruptions or
save/restore behaviour. Device/OS attribution comes from this ongoing iPhone
16 Pro / iOS 26.6.1 trial, not fields in the report. / 用户提供了原始报告：观景状态
已完成，死亡 0，17,396 帧中构建/栅格超预算 0 帧；最近 3,600 帧构建 p95 1.44ms、
栅格 p95 3.34ms，满足本轮所测 16.67ms 预算。不据此推断实际屏幕帧率、音频连续性或
存档恢复正确性；设备与系统归属来自本轮已知 iPhone 16 Pro / iOS 26.6.1 环境，而非报告字段。

The user then reported that water restarts when the NPC boards and when automatic
travel begins. Scenic audio acceptance was therefore left open pending the correction and
retest recorded below. Passenger appearance and manual Save/Restore observations were not yet
confirmed. / 用户随后反馈 NPC 登船及开始自动前进时水声重新播放，当时观景音频未
通过验收；后续修复及通过结果见下文；乘客外观及手动保存恢复结果也尚未获得确认。

### Boat water continuity fix / 船阶段水声连续性修复

The page previously called full Pause/Start on every ferry phase change,
stopping and restarting the same loop. A regression test reproduced **2 playback
starts instead of 1** at boarding (`boat-audio-before-fix.log`). The fix clears
movement intent and releases tilt at the end of manual sailing without restarting
playback. Boarding, cruise and landing remain running and still save phase state;
completion, explicit Pause and lifecycle interruptions stop playback. The cave
detector and sound thresholds are unchanged. / 原页面在每个船阶段变化时调用完整暂停及
启动，导致同一循环停止并重播。回归测试复现登船时播放次数由预期 1 次变为 2 次。
修复后清理移动意图，并在手动航行结束时仅释放倾斜；登船、自动航行及靠岸保持播放，
阶段存档仍保留。完成、主动暂停及生命周期中断仍停止播放，洞穴声音检测与阈值不变。

Focused validation from `apps/mobile` / 在 `apps/mobile` 执行专项验证：

```sh
/Users/rione1/flutter/bin/flutter test --no-pub test/prototypes/glowworm/prototype_lifecycle_test.dart test/prototypes/glowworm/prototype_capture_test.dart test/prototypes/glowworm/prototype_world_test.dart test/prototypes/glowworm/prototype_store_test.dart --reporter expanded
```

**29 passed**, `boat-audio-focused-tests.log`. The new Widget test checks tilt
release and a single playback start across boarding, cruise and landing, then
audio shutdown at actual shore completion. Existing interruption tests remain
passing. The user subsequently accepted the phone listening retest; the earlier
performance report remains explicitly from the pre-fix build. / **29 项通过**。新增 Widget 测试验证倾斜释放、登船至
靠岸始终只有一次播放启动、实际岸上完成后停止音频；既有中断测试仍通过。用户随后确认手机复听通过，
上方性能报告明确属于修复前构建。

Full validation from `apps/mobile` / 同目录完整验证：

- `/Users/rione1/flutter/bin/flutter test --no-pub --reporter expanded`: **777 passed / 1 skipped**, `boat-audio-full-tests.log`.
- `/Users/rione1/flutter/bin/flutter analyze --no-pub`: **no issues / 无问题**, `boat-audio-analyze.log`.

The fixed Profile build installed and launched on the same iPhone (Xcode 14.2 s,
install/launch 4.1 s, VM service connected). Flutter then reported a lost device
connection without a crash stack trace. Launch succeeded; the user subsequently reported that the retest passed. / 修复版已在同一 iPhone
安装启动：构建 14.2 秒、安装启动 4.1 秒、VM service 连接成功；随后 Flutter 报告连接
断开，未提供崩溃堆栈。安装启动已确认；用户随后报告本轮复测通过。


**Listening acceptance / 复听验收：** The user replied “测试通过” to the focused
iPhone retest for continuous water at NPC boarding and the start of automatic
travel. Accept those audio transitions under the tested conditions. This reply
does not establish unreported Save/Restore, cold restart or skip-to-dock results. /
用户针对 NPC 登船与自动航行起步时水声连续性的 iPhone 专项复测反馈“测试通过”，
记录此项在本轮条件下验收通过；不扩展为尚未报告的保存恢复、冷启动或跳至码头验收。

## Boundaries and next decision / 边界与下一步结论

Existing runtime changes are the default-off `experimentalEchoCancellation` option in `MediaSensorDevice` and an optional feature factory in `SensorSession`; their ordinary campaign defaults remain unchanged. The experiment itself lives in the isolated prototype target. No package/lockfile/native-project changes, remote issue edits, commits, or pushes. / 既有运行时代码增加默认关闭的实验音频处理开关及可选特征工厂，普通关卡默认行为不变，实验本身位于独立原型；未修改依赖、锁文件、原生工程或远程 Issue，未提交或推送。

P0's immutable hash manifest remains unchanged. Its exact-file check is expected to report the intentional microphone-source/test delta; this must not be confused with a silent old-level data change. / P0 哈希基线未重写，其逐文件检查预期会发现主动修改的采集源码/测试，不能据此声称旧关卡内容改变。

Proceed to P3 only after recording physical microphone/audio coexistence results, interruption behaviour, phone scenic timing, and user approval of the prototype findings. If the phone reports false triggers or interrupted playback, fix and repeat that experiment first. / 记录真机声音与音景、中断、观景耗时并确认原型结论后再进入 P3；如出现自触发或音景中断，先修复并复测。
