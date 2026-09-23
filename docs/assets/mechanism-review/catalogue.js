// Review copy for the current runtime. Level references are checked against
// apps/mobile/assets/levels/campaign.json and its V2 maps.
// The gallery supplies deterministic inputs; it is not physical-device evidence.
window.SWAYBOUND_MECHANISMS = [
  {
    id: "M01",
    kind: "railPlatform",
    name: "倾斜轨道平台",
    group: "motion",
    source: "加速度计 · 左右倾斜",
    action: "左右倾斜，把平台移到适合起跳的位置；回正后停下。",
    effect: "平台沿水平轨道移动，角色可以站在上面随平台移动。",
    states: ["平台停在起点", "沿轨道移动", "停在新位置"],
    note: "这是连续控制；停止输入后保留位置，没有通关式锁定。",
    levels: ["1-2 · Sway Channel", "4-3 · Resonant Isles"],
    availability: "主线关卡",
    review: {
      observation: "平台会移动，但细轨道与小箭头不够像能被倾斜操纵的物体。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "齿轨小车",
          description:
            "平台下增加轮子、齿轨和可摆动的指针；倾斜时轮子转动，回正时刹车扣住。",
          tradeoff: "复用现有轨道；增加少量活动部件",
        },
        {
          id: "B",
          title: "摇摆渡船",
          description:
            "平台改成折纸渡船，倾斜时船舵和船身一起偏转，两岸设置清楚的停靠缺口。",
          tradeoff: "渡河含义清楚；更适合有水的场景",
        },
      ],
    },
  },
  {
    id: "M02",
    kind: "windField",
    name: "纸风场",
    group: "motion",
    source: "加速度计 · 前后倾斜；也可绑定麦克风音量",
    action: "改变倾斜方向和幅度，观察风向，再借风跳跃。",
    effect: "风区内的角色受到横向推力或向上托力；箭头表示方向。",
    states: ["没有风", "向右吹动", "向左吹动"],
    note: "风需要持续输入；Sensor station 保留的风可延续三秒，之后消退。",
    levels: [
      "1-3 · Windridge Walk",
      "4-1 · Wind and Colour",
      "4-4 · Homeward Light",
    ],
    availability: "主线关卡",
    review: {
      observation: "风只用区域框和箭头表示，画面里看不到风从哪里来。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "方向风口",
          description:
            "风区边缘放置可摆动的百叶风口，叶片随倾斜改变方向，长纸带显示风力。",
          tradeoff: "风口按砖块摆放；保留现有风区",
        },
        {
          id: "B",
          title: "纸风箱喷口",
          description:
            "增加与风区相连的纸风箱；输入让风箱鼓动，纸屑从喷口吹出并带动角色。",
          tradeoff: "适合声音和倾斜；占地略大",
        },
      ],
    },
  },
  {
    id: "M03",
    kind: "stabilityBridge",
    name: "持稳光桥",
    group: "motion",
    source: "加速度计＋陀螺仪 · 保持手机稳定",
    action: "保持手机平稳，让纸片逐渐展开；成桥后及时通过。",
    effect: "悬挂的纸折逐渐展开，充满后形成可站立的限时桥面。",
    states: ["纸片悬挂", "持稳展开中", "限时桥面形成"],
    note: "桥会在倒计时结束后消失；默认充能 1.8 秒、维持 8 秒。",
    levels: ["4-2 · Needle Walk"],
    availability: "主线关卡",
    review: {
      observation:
        "纸折能显示充能，但桥成形后会到时消失，新手容易误判安全时间。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "持稳拼桥",
          description:
            "持稳时纸片逐格拼成桥面，全部拼好后两端卡扣锁住，松手也能慢慢通过。",
          tradeoff: "复用桥砖；取消本机关的通行倒计时",
        },
        {
          id: "B",
          title: "计时纸带桥",
          description:
            "保留限时机制，桥面亮格逐格倒数，最后几格提前闪烁并发出收桥声。",
          tradeoff: "适合后期挑战；仍有时间压力",
        },
      ],
    },
  },
  {
    id: "M04",
    kind: "foldingBridge",
    name: "铰链折桥",
    group: "motion",
    source: "加速度计 · 向指定侧倾斜",
    action: "向指定一侧倾斜，让竖起的板子放平，再短暂保持。",
    effect: "桥板绕铰链落下；放平并保持后，铰链亮起、桥面变实。",
    states: ["桥板竖起", "桥板落下", "放平并锁住"],
    note: "锁定后可以松手；锁定前的板子还不能承重。",
    levels: ["1-4 · Folding Crossing"],
    availability: "主线关卡",
    review: {
      observation:
        "桥板落下已经能解释操作，但铰链止挡和锁住的瞬间还可以更清楚。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "大锁扣折桥",
          description:
            "保留单块折桥，放大铰链和对岸接槽；放平后插销落下，桥板轻弹确认锁住。",
          tradeoff: "沿用现有碰撞和关卡；修改最小",
        },
        {
          id: "B",
          title: "双翼折桥",
          description:
            "两岸各放半块桥板，倾斜时两翼一起落下，在中间咬合并锁定。",
          tradeoff: "模块可复用；需要两端同步动画",
        },
      ],
    },
  },
  {
    id: "M05",
    kind: "compassBridge",
    name: "指南针圆盘桥",
    group: "direction",
    source: "磁力计＋加速度计 · 水平转动手机朝向",
    action: "把手机指向圆盘标出的方向，在金色范围内保持约一秒。",
    effect: "中央桥板旋转，对齐两岸后进度环填满，两端锁扣闭合。",
    states: ["桥板未对齐", "转向并对齐", "两端锁定可通行"],
    note: "默认允许偏离目标 ±30°；锁定后转走或停止输入也不会收回。",
    levels: ["2-1 · North Garden"],
    availability: "主线关卡",
    review: {
      observation:
        "圆盘和桥板已有因果关系，但目标方位与可踩桥面的重点还能更突出。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "桥头方位旗",
          description:
            "保持四方字母固定；目标岸增加同色方位旗，放大桥头接槽和锁扣，闭合时桥面点亮。",
          tradeoff: "保留已认可的圆盘桥；不增加机关",
        },
        {
          id: "B",
          title: "罗盘伸缩桥",
          description:
            "中央保留短桥，指针转入目标区并保持后，两侧板块从圆盘伸出接岸，插销锁住。",
          tradeoff: "可复用伸缩桥；需要调整桥面动画",
        },
      ],
    },
  },
  {
    id: "M06",
    kind: "resonanceSwitch",
    name: "共振开关",
    group: "motion",
    source: "加速度计 · 轻晃一次",
    action: "轻晃一次，观察开关发出的波纹和所连接的门。",
    effect: "开关发出一次脉冲；示例把它连到门的开关切换。",
    states: ["等待轻晃", "波纹触发", "门已切换状态"],
    note: "再次轻晃可以把示例门关上；开关本身不会永久点亮。",
    levels: [],
    availability: "工坊器件 · 暂无关卡",
    review: {
      observation: "小圆盘只发出波纹，轻晃为何会改变另一扇门不容易看出来。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "锤击落桥",
          description:
            "轻晃让纸锤敲中棘轮，释放旁边竖起的桥板；锤、轮、桥都在同一预制组合内。",
          tradeoff: "复用折桥；需要一次敲击动画",
        },
        {
          id: "B",
          title: "共振阶梯",
          description:
            "轻晃后纸波沿地面传播，附近几格方块依次顶起并卡住，直接形成台阶。",
          tradeoff: "台阶可按格编辑；需新增升起砖块",
        },
      ],
    },
  },
  {
    id: "M07",
    kind: "prismWheel",
    name: "棱镜转轮",
    group: "direction",
    source: "陀螺仪＋加速度计 · 相对校准姿态转动",
    action: "从舒适握姿开始转动手机，把轮内指针转到金色标记并保持。",
    effect: "棱镜随转动改变方向，外圈逐渐填满，成功后打开连接的门。",
    states: ["等待旋转输入", "对齐保持中", "棱镜点亮"],
    note: "这里比较相对转角，不要求朝向真实的东南西北。",
    levels: [
      "2-3 · Prism Observatory",
      "4-2 · Needle Walk",
      "4-4 · Homeward Light",
    ],
    availability: "主线关卡",
    review: {
      observation:
        "轮子能转，但画面没有光路；棱镜、金色标记和门之间的关系仍偏抽象。",
      recommendation: "B",
      options: [
        {
          id: "A",
          title: "反光开桥",
          description:
            "棱镜反射一条可见光束，命中接收器后，接收器下的短桥展开并锁住。",
          tradeoff: "光路直观；需单次反射和接收器",
        },
        {
          id: "B",
          title: "齿轮翻板",
          description:
            "转轮外齿直接带动旁边一排翻板；转到金色止挡时翻板齐平，卡住成为桥面。",
          tradeoff: "复用折桥与转轮；无需光线系统",
        },
      ],
    },
  },
  {
    id: "M08",
    kind: "compassBeacon",
    name: "罗盘信标",
    group: "direction",
    source: "磁力计＋加速度计 · 指向指定方位",
    action: "按顶部的方位字母转动手机，让指针进入金色弧线并保持。",
    effect: "小罗盘的进度环填满，信标点亮，连接的门打开。",
    states: ["信标未点亮", "方向保持中", "信标点亮并开门"],
    note: "后续关卡仍在使用这个“小罗盘＋联动门”组合，可与 M05 一起比较。",
    levels: [
      "2-2 · Three Bearings",
      "2-3 · Prism Observatory",
      "2-4 · Chime Relay",
      "4-2 · Needle Walk",
      "4-4 · Homeward Light",
    ],
    availability: "主线关卡",
    review: {
      observation:
        "小罗盘亮起后高门打开，玩家仍需靠提示理解为什么出现这条通路。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "并入圆盘桥",
          description:
            "后续方位谜题统一使用 M05 圆盘桥，用不同目标方位组合关卡，减少一套相似器件。",
          tradeoff: "复用现成圆盘；旧关卡需预留空间",
        },
        {
          id: "B",
          title: "方位齿条台",
          description:
            "保留小指南针，但把它装到踏板齿条上；对准方位后，脚边平台升起接岸并锁住。",
          tradeoff: "占地较小；需新增齿条连接动画",
        },
      ],
    },
  },
  {
    id: "M09",
    kind: "echoBellows",
    name: "回声风箱",
    group: "audio",
    source: "麦克风 · 持续、轻柔的声音",
    action: "发出持续的轻声，让风箱逐渐鼓起来。",
    effect: "纸风箱随声音膨胀，蓄满后点亮并打开连接的门。",
    states: ["风箱收起", "声音充气中", "风箱蓄满"],
    note: "这里检测音量；不要求唱对音高。",
    levels: ["2-4 · Chime Relay", "3-2 · Quiet Gallery"],
    availability: "主线关卡",
    review: {
      observation:
        "风箱膨胀看得见，但蓄满后却改变另一处门，结果没有发生在风箱上。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "风箱托台",
          description:
            "把风箱做成两格宽的承重底座，声音让顶部踏板升高，蓄满后卡扣锁住。",
          tradeoff: "输入与结果在一起；复用升降台",
        },
        {
          id: "B",
          title: "风箱吹桥",
          description:
            "短管把风箱接到折纸扇桥；持续发声让扇片依次展开，完全展开后卡住。",
          tradeoff: "保留气流主题；需要风管和扇桥",
        },
      ],
    },
  },
  {
    id: "M10",
    kind: "rhythmLock",
    name: "节奏锁",
    group: "audio",
    source: "麦克风 · 有间隔的轻拍或短音",
    action: "按固定间隔连续发出短音，让每一枚锁齿依次亮起。",
    effect: "每一拍点亮一枚锁齿；整排完成后，门或连接的平台解锁。",
    states: ["等待第一拍", "已完成部分节拍", "节奏完成"],
    note: "间隔过长或节奏不匹配会重新计数；默认是三拍、每拍间隔 0.6 秒。",
    levels: [
      "3-1 · Echo Workshop",
      "3-4 · Shadow Theatre",
      "4-3 · Resonant Isles",
      "4-4 · Homeward Light",
    ],
    availability: "主线关卡",
    review: {
      observation:
        "锁齿能计数，但小计时条和远处门还不能清楚说明下一拍何时到来。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "节拍阶梯",
          description:
            "每次拍准节拍，一格踏板弹起并卡住；待拍的格子提前收缩蓄力，完成后形成楼梯。",
          tradeoff: "可按格组合；需逐拍踏板状态",
        },
        {
          id: "B",
          title: "纸鼓吊桥",
          description:
            "桥头纸鼓用摆锤示范节拍；每次拍准松开一个绳结，最后让整块吊桥落下。",
          tradeoff: "复用折桥；节拍提示集中在纸鼓",
        },
      ],
    },
  },
  {
    id: "M11",
    kind: "pitchBloom",
    name: "音高花",
    group: "audio",
    source: "麦克风 · 校准后的相对音高",
    action: "先稳定哼唱半秒建立基准，再调整音高并保持在目标范围。",
    effect: "相对音高持续匹配时花瓣展开；花心点亮后打开连接的门。",
    states: ["花朵合拢", "音高匹配中", "花朵开放"],
    note: "当前花朵主要显示匹配进度，画面内还没有明确的高低音指引。",
    levels: [],
    availability: "工坊器件 · 暂无关卡",
    review: {
      observation: "花朵只展示成功进度，没有让人看懂当前音高偏高还是偏低。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "伸缩花茎",
          description:
            "校准后，音调升高让花托上移、降低让它下移；对齐目标刻度并保持后锁成落脚点。",
          tradeoff: "音高方向清楚；复用升降台",
        },
        {
          id: "B",
          title: "高低双花",
          description:
            "两朵花表示高低目标，光点跟随相对音高上下移动；停进目标花心后，花瓣展开成踏板。",
          tradeoff: "目标可变化；需要两个明确目标位",
        },
      ],
    },
  },
  {
    id: "M12",
    kind: "colourLens",
    name: "借色透镜",
    group: "camera",
    source: "摄像头 · 对准指定颜色",
    action: "让摄像头看到与镜环相同的鲜明颜色，并短暂保持。",
    effect: "透镜中心显示采到的颜色；匹配后外圈填满并打开连接的门。",
    states: ["等待目标颜色", "颜色匹配中", "颜色已锁定"],
    note: "这是颜色匹配；明暗变化由 M13 单独处理。",
    levels: [
      "3-3 · Colour Garden",
      "4-1 · Wind and Colour",
      "4-4 · Homeward Light",
    ],
    availability: "主线关卡",
    review: {
      observation:
        "镜片会变色，但颜色匹配成功与另一扇门打开之间还缺少直接联系。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "颜色拼砖",
          description:
            "缺口里预先画出目标色砖框；摄像头匹配后，框内纸砖逐格显色，填成可走的路面。",
          tradeoff: "复用砖格；需要显色和成桥状态",
        },
        {
          id: "B",
          title: "换色花桥",
          description:
            "大色环展示目标色，花心实时显示采到的颜色；匹配后花瓣展开托住一段短桥。",
          tradeoff: "复用花瓣；会与其他花机关相似",
        },
      ],
    },
  },
  {
    id: "M13",
    kind: "shadowGate",
    name: "影子快门",
    group: "camera",
    source: "摄像头 · 让画面变暗",
    action: "遮暗摄像头画面，保持到快门外圈填满。",
    effect: "圆形快门的亮孔随画面变暗而缩小；保持成功后打开连接的门。",
    states: ["快门未触发", "遮光保持中", "阴影已锁定"],
    note: "它是检测明暗的圆形器件；真正阻挡角色的是连接的纸门。",
    levels: ["3-4 · Shadow Theatre"],
    availability: "主线关卡",
    review: {
      observation:
        "圆形快门只是检测器，遮光后打开的是另一扇门，形状容易让人误解。",
      recommendation: "B",
      options: [
        {
          id: "A",
          title: "影子实桥",
          description:
            "缺口中放半透明影子砖；遮暗摄像头时纸层逐格变实，保持后锁住为桥面。",
          tradeoff: "复用桥砖；需明确虚实边界",
        },
        {
          id: "B",
          title: "遮光卷幕",
          description:
            "把小快门和高门合成一块带光窗的纸幕；遮暗时幕布逐格卷起，保持后锁住。",
          tradeoff: "检测器就是障碍；复用卷门框架",
        },
      ],
    },
  },
  {
    id: "M14",
    kind: "quietCrystal",
    name: "静默水晶",
    group: "audio",
    source: "麦克风 · 保持环境安静",
    action: "降低周围声音，保持安静，让水晶继续长高。",
    effect: "水晶随安静持续时间长高，完全点亮后打开连接的门。",
    states: ["水晶未生长", "安静生长中", "水晶完全点亮"],
    note: "需要有可用的安静读数；关闭麦克风并不等于保持安静。",
    levels: ["3-2 · Quiet Gallery"],
    availability: "主线关卡",
    review: {
      observation:
        "水晶会长高，但体积很小，也不能直接看出长大后能帮助角色走到哪里。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "水晶阶梯",
          description:
            "安静时几根水晶依次长成台阶；噪声让未完成部分缩回，完成后固定。",
          tradeoff: "复用升起砖；台阶形状易编辑",
        },
        {
          id: "B",
          title: "静音吊桥",
          description:
            "噪声使绳索抖动、桥板翘起；安静后桥板逐片落平，短暂保持后锁住。",
          tradeoff: "复用桥板；与声音强弱关系直接",
        },
      ],
    },
  },
  {
    id: "M15",
    kind: "proximityWard",
    name: "揭幕护盾",
    group: "device",
    source: "距离传感器 · 遮住后再移开",
    action: "短暂遮住距离传感器，再移开手，趁护盾生效通过尖刺。",
    effect: "护盾标志亮起，外圈显示剩余时间；期间角色可以接触尖刺。",
    states: ["护盾未开启", "护盾展开", "护盾倒计时"],
    note: "护盾有时限，并非永久解锁；默认持续 8 秒。",
    levels: ["Lab · Uncover Ward"],
    availability: "实验关卡",
    review: {
      observation: "保护时间只画在座台的小盾牌上，角色身上没有明显的护盾外观。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "随身纸护甲",
          description:
            "遮住再移开后，纸盾飞到角色身边；环绕角色的纸片逐段熄灭，最后闪烁提醒。",
          tradeoff: "保留当前玩法；需角色护盾表现",
        },
        {
          id: "B",
          title: "覆刺纸毯",
          description:
            "遮住再移开后，卷轴铺出纸毯盖住一段尖刺；纸毯逐格卷回，剩余安全路段看得见。",
          tradeoff: "局部路线更清楚；需尖刺覆盖状态",
        },
      ],
    },
  },
  {
    id: "M16",
    kind: "ambientBloom",
    name: "向光花",
    group: "device",
    source: "环境光传感器 · 移向普通明亮环境",
    action: "让传感器读到较亮的环境，保持到花瓣完全展开。",
    effect: "八片花瓣随光照保持进度展开，花心点亮后打开连接的门。",
    states: ["花朵合拢", "光照保持中", "向光花开放"],
    note: "iOS 的公开环境光接口不可用时使用等效滑块；摄像头明暗是另一种输入。",
    levels: ["Lab · Ambient Greenhouse"],
    availability: "实验关卡",
    review: {
      observation: "它与音高花很相像，只有花瓣数量不同，画面还缺少环境光线索。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "追光叶台",
          description:
            "增加太阳标记和明暗窗；光照变亮时大叶片抬平，保持后锁住成为踏板。",
          tradeoff: "复用翻板；与音高花外形分开",
        },
        {
          id: "B",
          title: "日照纸温室",
          description:
            "用两三格宽的纸温室代替小花；明亮时屋顶展开，锁住后形成上层跳台。",
          tradeoff: "建筑含义清楚；占地较大",
        },
      ],
    },
  },
  {
    id: "M17",
    kind: "pressureLift",
    name: "气压浮岛",
    group: "device",
    source: "气压计 · 先采样，再调整配重",
    action: "采一份稳定环境读数，再降低配重让浮岛上升，选择平衡让它停下。",
    effect: "浮岛沿竖直轨道升降；停稳后可以作为跳向高岸的落脚点。",
    states: ["浮岛停在起点", "调整配重上升", "浮岛停稳"],
    note: "不是靠小幅举高手机控制高度；环境采样后，配重由触控调整。",
    levels: ["Lab · Pressure Lighthouse"],
    availability: "实验关卡",
    review: {
      observation: "平台只有小标志，采样值、配重与升降方向之间缺少画面联系。",
      recommendation: "B",
      options: [
        {
          id: "A",
          title: "气囊配重台",
          description:
            "固定样本显示在透明气囊内，拖动可见配重改变平台高低；对齐两岸刻度后停稳。",
          tradeoff: "气压主题清楚；需气囊与配重视图",
        },
        {
          id: "B",
          title: "天平升降台",
          description:
            "一次气压样本决定固定砝码，另一侧是可调配重；两端差值推动平台，平衡时停下。",
          tradeoff: "复用升降台；天平需要额外宽度",
        },
      ],
    },
  },
  {
    id: "M18",
    kind: "regionStar",
    name: "地区星图",
    group: "device",
    source: "位置服务 · 一次粗略位置；也可手选星图",
    action: "选择一张星图，或用一次可选的粗略位置读数生成它。",
    effect: "星座形状随读数改变，选定后星点发光并打开连接的门。",
    states: ["默认星图未选定", "新星图已选定", "通路保持打开"],
    note: "任意有效星图都能开启通路，不需要前往特定地点；没有充能过程。",
    levels: ["Lab · Region Star Map"],
    availability: "实验关卡",
    review: {
      observation:
        "星图会变化，但任何有效样本都开同一扇门，选择本身没有明确意义。",
      recommendation: "B",
      options: [
        {
          id: "A",
          title: "星图拼路",
          description:
            "样本选择少量预制星图之一；星点沿固定槽铺成不同外观、同样可通过的短桥。",
          tradeoff: "保持难度一致；需少量预制图案",
        },
        {
          id: "B",
          title: "星图收藏台",
          description:
            "把位置采样用于可选收藏：生成一张纸星图留在手账中，主路不再由任意读数挡住。",
          tradeoff: "用途更明确；需简小的收藏界面",
        },
      ],
    },
  },
  {
    id: "M19",
    kind: "gate",
    name: "联动纸门",
    group: "link",
    source: "机关连线 · 接收开门或切换信号",
    action: "完成与门相连的机关，沿连线观察它是否打开。",
    effect: "纸门从阻挡状态切换为顶部卷纸和两根边绳，角色可以穿过。",
    states: ["纸门关闭", "收到开门信号", "通路打开"],
    note: "纸门自身没有传感器；当前开关直接切换，尚没有逐帧卷起动画。",
    levels: [
      "2-2 · Three Bearings",
      "2-3 · Prism Observatory",
      "2-4 · Chime Relay",
      "3-1 · Echo Workshop",
      "3-2 · Quiet Gallery",
      "3-3 · Colour Garden",
      "3-4 · Shadow Theatre",
      "4-1 · Wind and Colour",
      "4-2 · Needle Walk",
      "4-4 · Homeward Light",
      "Lab · Uncover Ward",
      "Lab · Ambient Greenhouse",
      "Lab · Region Star Map",
    ],
    availability: "主线与实验关卡",
    review: {
      observation:
        "门开启后留下高竖框和顶部卷纸，容易被当成还没解开的第二个机关。",
      recommendation: "A",
      options: [
        {
          id: "A",
          title: "机关即通路",
          description:
            "大多数门改为机关自身的踏板、叶片或桥面；编辑器用一组完整预制件直接放置。",
          tradeoff: "减少重复高门；需重排部分旧关卡",
        },
        {
          id: "B",
          title: "绞盘卷帘门",
          description:
            "确实需要封路时，使用实体矮门框和卷帘；绞盘通过可见绳索把帘子逐格卷起。",
          tradeoff: "保留连线能力；需独立开门动画",
        },
      ],
    },
  },
];
