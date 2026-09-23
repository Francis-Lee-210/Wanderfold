# Swaybound 多传感器能力与关卡设计依据

核对日期：2026-09-07（Pacific/Auckland）。状态：**技术研究与实施提案；尚未代表原生集成或真机验收通过。**

本文支持本对话授权的 Swaybound 完整项目扩展。已有 `FIRST_RELEASE_MVP.md` 的范围保持其原始含义；本文不是团队原 MVP 的追溯性修改。完整项目范围以 [总体方案](./SWAYBOUND_MASTER_PLAN_ZH.md) 为入口。

## 1. 需求与计数方式

需求是让更多**不同的真实硬件传感器**参与关卡互动。倾斜、摇晃、持稳、旋转虽可产生多种机关，如果都由加速度计和陀螺仪产生，仍只有两类主要硬件来源。

建议实现目标：

- 主线覆盖 **5 类硬件**：加速度计、陀螺仪、磁力计、麦克风、摄像头。每类至少有一个能由编辑器创作并在手机原生输入下完成的教学机关。
- 能力挑战覆盖 **3 类额外硬件**：接近传感器、气压计、独立环境光传感器。实现真实适配器、设备探测、示范房间和测试；是否显示原生入口取决于平台与具体设备，不能以模拟数据或触屏替代的演示冒充硬件完成。
- **第 9 类为位置/GNSS 相关能力**：可选的静止采样、区域种子或彩蛋入口，不作为主线动作操作要求。
- 触屏本身属于现有输入能力，不计入新增类别。震动、扬声器和闪光灯属于输出装置，不计作传感器。重力、线性加速度、姿态融合和摄像头计算的亮度均是派生信号，不能重复计作额外硬件。

Android 官方区分物理与软件传感器，并要求逐台检查可用性；不应因为某类传感器常见就假定存在。Apple 同样要求在启动 Core Motion 服务前检查对应能力。[Android 传感器概览](https://developer.android.com/develop/sensors-and-location/sensors/sensors_overview)、[Apple Core Motion](https://developer.apple.com/documentation/coremotion/)

截至 2026-09-08，本地分支已增加运动、磁力、气压、接近、Android 环境光的原生桥接，并接入麦克风 PCM、相机预览及局部图像处理。声音与图像具有独立授权入口、校准、质量门槛和内存夹具。位置、回放与关卡内原生选择仍在后续实现范围；未宣称真机验证通过。具体实现和证据边界见 [传感器运行时](SWAYBOUND_SENSOR_RUNTIME.md)。

## 2. 九类能力矩阵

表中“可接入”表示官方 API 路线存在，**不是当前项目已集成，也不是所有 iPhone/Android 都具备该硬件**。权限、传感器存在、数据新鲜度、质量与该关卡是否可用，应分别记录。

| 硬件类别 | 关卡中使用的信号 | iOS 路线 | Android 路线 | 规划层级与边界 |
|---|---|---|---|---|
| 加速度计 | 重力方向、去重力加速度、短促动作 | `CMMotionManager` 的加速度或 device-motion 数据 | `TYPE_ACCELEROMETER`，按需要使用线性加速度/重力融合 | 主线；倾斜轨道、轻晃共振。原始加速度包含重力，不能直接当作位移。依据见下方 motion 资料。 |
| 陀螺仪 | 角速度、校准姿态的相对旋转 | Core Motion gyro/device motion | `TYPE_GYROSCOPE`，按需要使用融合旋转向量 | 主线；棱镜旋转、持稳桥。姿态是处理结果，不是“第四个 motion 硬件”。 |
| 磁力计 | 三轴磁场、倾斜补偿磁方向、质量 | Core Motion 磁场；需要 heading 时使用 Core Location 的 heading 能力 | `TYPE_MAGNETIC_FIELD` 与重力方向组合 | 主线；磁北转盘/罗盘风车。允许宽角度扇区与校准，不能承诺永远稳定的绝对方位。 |
| 麦克风 | 本地响度包络、节拍起点、可选基频 | `AVAudioEngine` 输入 tap 或捕获音频样本；麦克风授权 | `AudioRecord`；`RECORD_AUDIO` 授权 | 主线；轻声风箱、回声节拍门。响度不是校准声压计；音高/节奏识别是应用处理，不是语音识别。 |
| 摄像头图像传感器 | 画面主色、局部亮度变化、遮盖状态 | `AVCaptureVideoDataOutput`；相机授权 | CameraX `ImageAnalysis`；`CAMERA` 授权 | 主线；借色晶体、遮光闸门。局部帧处理，无需拍照保存；亮度不是独立 lux 光传感器。 |
| 接近传感器 | near/far；部分 Android 可提供距离值 | `UIDevice.isProximityMonitoringEnabled` 与 `proximityState`；检查启用是否成功 | `TYPE_PROXIMITY`；检查实际量程和返回模式 | 能力挑战；遮手结界。iOS 存在熄屏副作用，横屏握持和传感器位置必须真机测试。 |
| 气压计 | 气压；可用时相对高度 | `CMAltimeter`；能力/授权检查 | `TYPE_PRESSURE` | 能力挑战；气压浮岛、环境采样配重。不能承诺抬高手机 20 cm 就能可靠驱动平台。 |
| 独立环境光传感器 | 照度 lux、相对遮挡变化 | SensorKit 有光照数据类型，但需研究用途资格/entitlement；不作为本游戏通用实时接入路线 | `TYPE_LIGHT`，实际存在时接入 | 能力挑战主要面向支持 Android；遮光/迎光机关。iOS 可提供摄像头版本，但名称、来源和计数必须明确区分。 |
| GNSS/位置能力 | 当前区域、位置精度、采样时间 | Core Location，使用期间授权 | 前台位置权限与定位 API | 自选彩蛋；静止取样生成区域主题。系统定位可能融合多种来源，不能把每次位置回调都宣称为直接 GNSS 读数。 |

矩阵的一手依据：

- 加速度/陀螺仪与融合：Apple 说明 device motion 提供重力、用户加速度、姿态等处理结果；Android 的 motion 接口区分硬件与派生传感器。[Apple 处理后的 motion 数据](https://developer.apple.com/documentation/coremotion/getting-processed-device-motion-data)、[Android Motion sensors](https://developer.android.com/develop/sensors-and-location/sensors/sensors_motion)
- 磁力计与近距：Android 给出磁场/近距数据以及部分设备只有 near/far 的差异；Apple heading 文档区分磁北、真北与 GPS course，heading 精度可标记无效。[Android Position sensors](https://developer.android.com/develop/sensors-and-location/sensors/sensors_position)、[Apple heading 与 course](https://developer.apple.com/documentation/corelocation/getting-heading-and-course-information)、[Apple headingAccuracy](https://developer.apple.com/documentation/corelocation/clheading/headingaccuracy)
- 音频：Apple audio tap 提供音频 buffer；Android `AudioRecord` 提供应用读取录音数据的接口且要求录音权限。[Apple audio tap](https://developer.apple.com/documentation/avfaudio/avaudionode/installtap(onbus:buffersize:format:block:))、[Android AudioRecord](https://developer.android.com/reference/android/media/AudioRecord)
- 图像：Apple 提供 video-frame delegate；CameraX 提供 CPU 可处理的图像、格式和分析生命周期。[Apple AVCaptureVideoDataOutput](https://developer.apple.com/documentation/avfoundation/avcapturevideodataoutput)、[Android ImageAnalysis](https://developer.android.com/media/camera/camerax/analyze)
- 气压与光照：Apple altimeter 支持性需检查；Android 环境接口提供 pressure 与 light；SensorKit 接入要求研究批准和 entitlement。[Apple CMAltimeter](https://developer.apple.com/documentation/coremotion/cmaltimeter)、[Android Environment sensors](https://developer.android.com/develop/sensors-and-location/sensors/sensors_environment)、[Apple SensorKit 配置资格](https://developer.apple.com/documentation/sensorkit/configuring-your-project-for-sensor-reading)、[Apple ambientLightSensor](https://developer.apple.com/documentation/sensorkit/srsensor/ambientlightsensor)
- 位置：两平台均要求对应授权，Android 用户可只提供近似位置；设计需要接受这种状态。[Apple 使用期间定位授权](https://developer.apple.com/documentation/corelocation/cllocationmanager/requestwheninuseauthorization())、[Android 位置权限](https://developer.android.com/develop/sensors-and-location/location/permissions)。定位服务可结合 GPS、Wi-Fi 等来源，不能只凭一次位置回调证明实际用了 GNSS 硬件。[Apple Core Location](https://developer.apple.com/documentation/corelocation)、[Android 位置更新来源](https://developer.android.com/develop/sensors-and-location/location/request-updates)

## 3. 机关目录与玩法节奏

以下机关名是设计占位名，可随最终美术主题替换。数值是**原型起点，不是已测最佳参数**。把角色移动与机关输入分开；需要腾手、发声或对准物体的机关放在安全停驻点，完成后锁定状态并恢复平台段。

| 机关 | 实际输入来源与动作 | 关卡结果 | 编辑器开放参数与原型起点 | 替代操作 |
|---|---|---|---|---|
| 倾斜轨道 | 加速度/重力方向；在正常握姿附近轻倾 | 平台沿作者绘制的轨道移动 | 相对中立角、死区约 3°、有效倾斜范围约 ±15°、速度和缓动 | 双向滑条 |
| 共振石 | 去重力加速度；单次轻晃 | 输出一次脉冲，切换机关 | 校准后的脉冲阈值、最短动作窗、约 800 ms 冷却；不按原始噪声反复触发 | 点按共振键 |
| 棱镜转轮 | 陀螺角速度/相对姿态；小幅旋转 | 改变光路 | 中立姿态、旋转比例、约 ±25° 输入范围、吸附角和锁定 | 转盘拖动 |
| 持稳光桥 | gyro 角速度与 user acceleration 的窗口稳定度 | 逐步蓄能生成临时桥 | 稳定窗口约 1 s、约 1.5–2 s 充能、失稳宽限、保持时间 | 持按充能键 |
| 罗盘风车 | 磁场方向结合重力；缓慢转向磁方向扇区 | 选择风车路径或停稳解锁 | 目标扇区、±20–30° 宽容区、约 0.8 s 停留、精度质量门槛 | 罗盘拨盘 |
| 轻声风箱 | 麦克风；轻声发音或轻拍节奏 | 按相对响度推动风箱，给平台充气 | 先采样约 2 s 背景底噪；相对阈值、平滑、最大输出钳制 | 风量滑条 |
| 回声节拍门 | 麦克风；两三次轻声节拍 | 检测节拍次序，打开出口 | 拍数、时间间隔、宽容窗口、噪声底、冷却 | 屏幕节拍键 |
| 音高花 | 麦克风；舒适音域中的哼鸣，可选 | 选择高/低两种共鸣路径 | 个人音域校准、基频置信度、持续时间；无须音乐理论或绝对音准 | 高/低按钮 |
| 借色晶体 | 后置摄像头；对准身边色块/随附色卡 | 借取色相，选择晶体门 | 取样区域、目标色类别、最低饱和度、约 0.5 s 连续稳定、确认 | 色卡选择 |
| 遮光闸门 | 摄像头；遮盖/移开镜头 | 切换光世界/影世界 | 基准帧、相对变化阈值、滞回、约 0.4 s 停留；标注“摄像头” | 光/影按钮 |
| 遮手结界 | 真实 proximity；短暂遮近感应区后移开 | 储存护盾或翻转结界 | near/far 去抖、停留时间、释放后触发；仅安全房间 | 结界键 |
| 迎光花 | 真实 ambient-light；遮住/露出光传感器 | 明暗控制花瓣平台开合 | lux 基线、低/高阈值、相对变化、约 0.5 s 去抖；标注“环境光” | 明暗滑条 |
| 气压浮岛 | 真实 pressure；静止采样当前环境 | 实测气压参与设置空气密度/初始浮力，玩家调配重解谜 | 采样时长、基准气压、归一化范围、输出钳制；无需微小抬手测高 | 手动环境档位 |
| 地域星图 | 可选当前位置；安全静止取样一次 | 生成区域种子/装饰星图或进入同难度彩蛋关 | 时间有效期、精度上限、粗化区域、默认种子 | 手动区域/随机种子 |

主线 5 类应出现在正式内容中；能力挑战是额外设计与适配承诺。若真机证明某种交互不稳定，应改机关节奏、阈值或实现方法，并记录结果；不能把“传感器丰富性”自动收缩回 motion 两类。

### 组合关卡原则

1. 每种新来源先有安全教学房间，明确显示此刻启用的来源和读数状态。
2. 先让玩家取得/锁定环境状态，再挑战跳跃：例如借色晶体 → 锁定颜色 → 跨过同色平台。
3. 同时持续输入通常最多两路；需要对准相机、看罗盘或发声时不叠加高精度跳跃。
4. 用动作差异组成机关链：磁方向选风路 → 麦克风给风箱充气 → 倾斜调整轨道 → 跳跃通过。
5. 静音环境、色觉差异、手部可及性和权限拒绝都有明示替代操作；使用替代来源的结果能准确标记，不降低玩家可获得的内容。

## 4. 五个不能混淆的技术事实

### 4.1 磁力计、heading 与 gyro 相对旋转

磁力计直接测磁场；用于罗盘时需要结合握姿、坐标变换和质量判断。Apple 明确指出负 `headingAccuracy` 代表无效，可能来自未校准或局部磁干扰。[Apple headingAccuracy](https://developer.apple.com/documentation/corelocation/clheading/headingaccuracy)

因此，正式磁机关要有磁方向扇区、质量提示和磁输入测试证据。不能只让 gyro 改变转盘角度，却把它记成磁力计使用。发生磁干扰时保留机关状态，提示重新校准或选择替代操作，不使角色突然坠落。

不为罗盘玩法顺带采集 GPS。若选用的 heading 适配路径需要额外定位授权，应记录该依赖并比较 Core Motion 磁场路径。旋转坐标必须匹配 landscapeLeft / landscapeRight；不依赖默认竖屏“手机顶部”。

### 4.2 摄像头亮度不等于环境照度 lux

相机帧可计算颜色和画面亮度；自动曝光、白平衡、取样对象与朝向都会影响这种信号。CameraX 提供图像分析和曝光相关控制，这允许构建**图像特征机关**，不构成独立照度传感器的测量保证。[CameraX ImageAnalysis](https://developer.android.com/media/camera/camerax/analyze)、[CameraX 配置与曝光](https://developer.android.com/media/camera/camerax/configuration)

同一“光影门”可有两个来源适配：`cameraLuminance` 与 `ambientLux`。它们有不同单位、阈值和能力标识，不能以相机替代后仍宣称 iPhone 在使用独立环境光传感器。

### 4.3 iOS proximity 可能造成屏幕变暗/熄屏

Apple 当前 `UIDevice` 文档要求尝试启用后检查是否成功；旧版官方 proximity 属性文档明确说明启用时系统可能熄屏。旧 API 已弃用，这里将它作为平台行为风险的历史一手证据，不把旧 API 用于新实现。[Apple isProximityMonitoringEnabled](https://developer.apple.com/documentation/uikit/uidevice/isproximitymonitoringenabled)、[Apple 旧 proximitySensingEnabled 说明](https://developer.apple.com/documentation/uikit/uiapplication/proximitysensingenabled)

实现上：只有进入短机关室才启用；遮挡期间暂停危险与计时，释放后锁定结果并关闭监测。真机检查系统显示/触控副作用、传感器实际位置、横屏左右方向、手掌误触和设备外壳遮挡。若无法得到可用体验，该机型的原生 proximity 房间显示不支持及原因，保留替代玩法。Android 也不能假定返回厘米连续值，因为部分设备仅提供 near/far。[Android proximity 差异](https://developer.android.com/develop/sensors-and-location/sensors/sensors_position)

### 4.4 气压不是即时厘米级高度操纵杆

Apple 的 `relativeAltitude` 是相对首个事件的高度变化，`CMAltimeter` 则要求能力与权限检查；这些 API 存在不等于支持把抬手机 20 cm 可靠区分为一个动作。[Apple relativeAltitude](https://developer.apple.com/documentation/coremotion/cmaltitudedata/relativealtitude)、[Apple CMAltimeter](https://developer.apple.com/documentation/coremotion/cmaltimeter)

本项目判断：先做环境压力驱动的采样解谜，测试实际噪声、漂移、更新频率与跨时段差异；对“小范围高度动作”保持实验状态，只有测得明确可重复区分才增加。不要用任意微小压力变化放大成“成功检测抬手”。`sensors_plus` 当前说明 iOS barometer 更新频率由 `CMAltimeter` 控制，用户设置的采样周期会被忽略。[sensors_plus 原作者说明](https://pub.dev/packages/sensors_plus)

### 4.5 iOS SensorKit 的 ambient light 不是常规游戏通用入口

Apple 的 SensorKit 确实定义了环境光样本，但配置文档要求研究项目获批与专用 entitlement。本项目不把这一研究能力当作普通 App Store 游戏随时可调用的实时光照接口。[Apple SensorKit 配置](https://developer.apple.com/documentation/sensorkit/configuring-your-project-for-sensor-reading)、[Apple 环境光数据类型](https://developer.apple.com/documentation/sensorkit/srsensor/ambientlightsensor)

实现清单应明确 Android 原生 `TYPE_LIGHT` 路径；iOS 环境光原生状态显示 unavailable/restricted，并单列摄像头光影版本，不借私有 API 声称已补齐。

## 5. 可修改的模块与数据合同

以下是建议接口职责，不代表当前仓库已经存在这些类。

| 层 | 职责 | 修改示例 |
|---|---|---|
| `SensorCapabilityProvider` | 检测传感器存在、API 支持、权限、数据质量与平台限制 | 某 Android 缺失气压计只改能力结果 |
| `NativeSensorAdapter` | 原生订阅、单位/时间戳、错误、生命周期 | 更换 Flutter 插件不会改关卡碰撞逻辑 |
| `SignalProcessor` | 坐标变换、重力分离、滤波、窗口、基线与置信度 | 调整麦克风噪声门只影响音频信号 |
| `InputBinding` | 将某信号或触屏/回放来源映射为规范机关输入 | 增加控制方式不复制机关行为 |
| `MechanismSystem` | 接收规范输入并更新机关状态 | 光影门不直接读取摄像头或平台权限 |
| `MechanismRegistry` | 参数 schema、默认值、编辑控件、能力依赖、预览与说明 | 新机关一处登记，编辑器/验证/运行时共同遵循 |
| `ReplaySource` | 以相同输入协议提供合成或明确获准的测试轨迹 | CI 能测机关，而不声称它完成传感器真机测试 |

关卡只存 whitelist 的 `mechanismType`、`mechanismVersion`、对象参数、连接和输入绑定策略。不要允许地图携带原生代码、脚本、摄像头 URL、录音上传地址、位置坐标或权限操作。

规范输入可分为标量 `[-1, 1]`、布尔状态、单次事件与类别值；每份样本都携带时间、来源、质量、校准标识。设备权限和质量状态与输入值分开：收到全零音频不能自动解释成“玩家保持安静”，因为拒绝录音授权也可能产生零样本。[Apple 录音权限行为](https://developer.apple.com/documentation/avfaudio/avaudioapplication/requestrecordpermission(completionhandler:))

核心能力状态建议为 `unsupported` / `permissionRequired` / `denied` / `calibrating` / `ready` / `degraded` / `interrupted`。只传 `bool hasSensor` 无法表达游戏需要处理的真实状态。

建议优先复用已维护的插件：`sensors_plus` 可覆盖 accel/gyro/magnetometer/barometer；相机与音频各自隔离。proximity、Android ambient-light 以及融合姿态在现有插件不能充分暴露质量/生命周期时使用小型 Swift/Kotlin 适配器。`sensors_plus` 的发布者说明缺失硬件需要错误处理，Android 实际采样周期也不保证等于请求值。[sensors_plus 文档](https://pub.dev/packages/sensors_plus)

## 6. 权限、本地处理与运行成本

| 能力 | 权限/配置路线 | 本项目处理设计 |
|---|---|---|
| Motion/气压 | iOS 正确配置 `NSMotionUsageDescription`，按服务检查授权；Android 按目标 SDK 检查要求 | 只在当前关卡需要时订阅；暂停/后台停止；回到前台重新检查质量并视情况校准 |
| 麦克风 | iOS `NSMicrophoneUsageDescription` 与录音授权；Android `RECORD_AUDIO` | 首次声音机关前说明；短 PCM buffer 在内存提取响度/节奏/音高后丢弃；不录音保存、不语音转写、不上传原始数据 |
| 摄像头 | iOS `NSCameraUsageDescription`；Android `CAMERA` | QR 与关卡用相机共享一个资源管理器；进入取样模式显示明确预览，退出立即释放；只传归一化类别/标量给游戏 |
| Proximity/light | 按平台公共 API 与设备能力检查 | 不将 proximity 当作可绕过系统熄屏的普通按钮；不请求 SensorKit 研究资格作为游戏依赖 |
| 可选位置 | iOS 使用期间授权，Android 前台位置；接受粗略位置 | 用户主动进入彩蛋才请求；单次定位，粗化后生成本地种子；无后台跟踪和精确坐标上传 |

权限字段依据：[Apple Core Motion](https://developer.apple.com/documentation/coremotion/)、[Apple 媒体权限配置](https://developer.apple.com/documentation/avfoundation/requesting-authorization-to-capture-and-save-media)、[Apple 录音授权](https://developer.apple.com/documentation/avfaudio/avaudioapplication/requestrecordpermission(completionhandler:))、[Android AudioRecord](https://developer.android.com/reference/android/media/AudioRecord)、[CameraX 权限要求](https://developer.android.com/media/camera/camerax/architecture)、[Android 位置权限](https://developer.android.com/develop/sensors-and-location/location/permissions)。

原型性能预算：motion 请求约 30–60 Hz，音频特征约 20–30 次/秒，图像约 5–10 次/秒低分辨率局部分析；pressure 按系统实际交付。时间戳与实际延迟决定样本是否可用，不能以请求频率当作测得频率。图像保持最多一个待处理帧，处理不及时丢旧帧，避免阻塞游戏渲染。CameraX 与 Apple 均提供帧丢弃/分析回调机制。[CameraX 图像分析](https://developer.android.com/media/camera/camerax/analyze)、[Apple 帧回调配置](https://developer.apple.com/documentation/avfoundation/avcapturevideodataoutput/setsamplebufferdelegate(_:queue:))

声控期间降低/暂停会被麦克风拾取的游戏声音，并检查耳机、来电、音频路由变化与外部噪声。相机取样优先“进入安全房间 → 短暂取样 → 确认锁定 → 释放相机 → 继续游玩”。这些是待验证的产品实现选择。

## 7. 交付与真机证据

### 7.1 每种来源的完整交付

- 官方 API/插件路径和权限配置。
- 真正的原生适配器及缺失/拒绝/中断处理。
- 信号处理的有意义测试，包括噪声、边界、重复事件与迟到数据。
- 编辑器可配置机关、结构验证、说明和保存/加载往返。
- 官方教学或挑战房间，可用设备上的硬件输入可达终点。
- 触屏替代操作与正确的来源标记。
- 设备与系统版本、构建版本、测试场景、结果和已知限制。

### 7.2 证据状态要分别记录

| 状态 | 能证明什么 | 不能证明什么 |
|---|---|---|
| 官方文档支持 | 对应平台有公开接入路线 | 当前设备一定有硬件、当前项目已实现 |
| 代码/自动测试通过 | 适配或机关逻辑满足被测条件 | 真实握持、背景噪声、光照下体验良好 |
| 模拟器/回放通过 | 特定数据轨迹的游戏行为正确 | 使用了真传感器、达到了真实采样延迟 |
| 真机原生通过 | 指定设备、系统、构建与场景下验证成功 | 所有设备/所有环境均可用 |

验收至少包括：左右横屏、中立姿态校准、持稳误触、磁干扰质量、安静/有背景声、暗/亮/混合色图像、near/far 与显示副作用、气压实际噪声、Android light 硬件缺失、权限撤回、暂停与后台恢复。性能记录涵盖帧时间、输入延迟、温升/持续游玩及传感器离开机关后的释放情况。

主线 5 类原生硬件与扩展 3 类硬件都在清单中逐项统计。“缺设备尚未验证”“平台受限不支持”“使用触屏替代”要保留各自状态；不得合并写成“多传感器已全部完成”。位置彩蛋独立验收，不影响主线完整性。

## 8. 本轮已做与未做

已做：2026-09-07 联网核对 Apple、Android 及 `sensors_plus` 发布者文档；整理九类能力、十四个机关候选、平台差异、模块职责和验证要求。

未做：没有在本轮安装依赖、编写传感器实现、授予设备权限、采集原始音频/图像/位置数据、运行手机硬件测试或确认最终机关参数。本文的游戏设计是基于这些 API 能力作出的工程提案，后续以代码与真机证据逐项收敛。
