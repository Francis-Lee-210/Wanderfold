import {
  P,
  rect,
  line,
  path,
  circle,
  poly,
  txt,
  group,
  arrow,
  arcArrow,
  terrain,
  deck,
  traveller,
  latch,
  ghost,
  wave,
  gear,
  flag,
  join,
} from "./primitives.mjs";

// These are proposed mechanical silhouettes, not production render captures.
// Each pair deliberately keeps its banks and actuator in the same positions.
const banks = (left = 104, right = 294, y = 200) =>
  join(
    terrain(20, y, left - 20, 244 - y),
    terrain(right, y, 374 - right, 244 - y),
  );

function cart(x, stopped) {
  return join(
    line(x + 12, 164, x + 74, 164, P.ink, 4),
    gear(x + 17, 182, 10, stopped ? 0 : 15),
    gear(x + 67, 182, 10, stopped ? 0 : 15),
    deck(x, 165, 84),
    line(x + 64, 165, x + 64, 132, P.ink, 3),
    circle(x + 64, 138, 9, P.paper, P.ink, 2),
    line(x + 64, 138, x + (stopped ? 64 : 70), 123, P.red, 3),
    stopped
      ? join(
          rect(x + 47, 182, 9, 7, P.red, P.ink, 1),
          line(x + 51, 181, x + 55, 159, P.ink, 3),
        )
      : rect(x + 44, 176, 9, 7, P.red, P.ink, 1),
    traveller(x + 30, 165),
  );
}

function railScene(stopped) {
  return join(
    banks(92, 306),
    line(80, 194, 319, 194, P.ink, 4),
    Array.from({ length: 25 }, (_, i) =>
      rect(80 + i * 9.5, 190, 5, 5, P.gold, P.ink, 1),
    ),
    rect(80, 184, 6, 19, P.moss, P.ink),
    rect(313, 184, 6, 19, P.moss, P.ink),
    stopped ? ghost(102, 165, 84, 12) : ghost(218, 165, 84, 12),
    cart(stopped ? 218 : 102, stopped),
    arrow(147, 91, 250, 91, P.gold),
    txt(197, 67, stopped ? "回正，刹车贴住轮子" : "沿齿轨移向右岸", 15),
    stopped ? txt(197, 228, "仍可再次倾斜移动", 14) : "",
  );
}

function ferry(x, moving) {
  return group(
    join(
      poly(
        [
          [0, 200],
          [100, 200],
          [79, 227],
          [23, 223],
        ],
        P.cream,
      ),
      poly(
        [
          [0, 200],
          [48, 210],
          [100, 200],
          [79, 227],
          [23, 223],
        ],
        P.teal,
      ),
      line(23, 223, 48, 210, P.moss, 2),
      line(48, 210, 79, 227, P.moss, 2),
      deck(3, 192, 94),
      line(13, 192, moving ? 2 : 13, 164, P.ink, 4),
      rect(moving ? -5 : 6, 163, 14, 8, P.gold, P.ink, 2),
      traveller(59, 192),
    ),
    `translate(${x} 0)${moving ? " rotate(-4 50 200)" : ""}`,
  );
}

function ferryScene(moving) {
  return join(
    rect(91, 204, 212, 37, P.mist, "none"),
    path(
      "M 98 215 Q 118 208 138 215 T 178 215 T 218 215 T 258 215 T 298 215",
      "none",
      P.moss,
      2,
    ),
    path(
      "M 98 232 Q 118 225 138 232 T 178 232 T 218 232 T 258 232 T 298 232",
      "none",
      P.moss,
      2,
    ),
    banks(91, 303),
    path("M 73 184 V 200 H 102", "none", P.gold, 5),
    path("M 321 184 V 200 H 292", "none", P.gold, 5),
    ferry(moving ? 195 : 99, moving),
    arrow(157, 108, 255, 108, P.gold),
    txt(197, 73, moving ? "船舵与船身随输入偏转" : "两岸有停靠缺口", 15),
  );
}

function ventScene(blowing) {
  return join(
    terrain(20, 200, 104, 44),
    terrain(296, 138, 78, 106),
    ghost(122, 78, 165, 120),
    rect(50, 144, 46, 56, P.cream, P.ink, 3),
    Array.from({ length: 4 }, (_, i) =>
      line(56, 151 + i * 12, 89, (blowing ? 142 : 151) + i * 12, P.teal, 6),
    ),
    circle(96, 161, 4, P.gold, P.ink, 1),
    blowing
      ? join(
          path(
            "M 99 163 C 134 145 160 154 190 137 S 234 121 263 112",
            "none",
            P.gold,
            8,
          ),
          poly(
            [
              [260, 107],
              [278, 110],
              [265, 120],
            ],
            P.gold,
            "none",
          ),
          arrow(133, 178, 199, 144, P.moss),
          arrow(221, 110, 283, 88, P.moss),
          traveller(247, 173),
        )
      : join(
          path("M 99 163 C 114 163 110 185 123 191", "none", P.gold, 8),
          traveller(111, 200),
        ),
    txt(201, 48, blowing ? "纸带指出风向与强弱" : "无风：纸带垂下", 15),
  );
}

function bellowsScene(blowing) {
  const top = blowing ? 144 : 171;
  return join(
    terrain(20, 200, 124, 44),
    terrain(298, 136, 76, 108),
    ghost(151, 72, 139, 126),
    path("M 102 183 H 122 V 159 H 143", "none", P.ink, 13),
    path("M 102 183 H 122 V 159 H 143", "none", P.gold, 8),
    poly(
      [
        [139, 150],
        [160, 137],
        [170, 161],
        [143, 168],
      ],
      P.teal,
    ),
    rect(41, top, 62, 200 - top, P.cream, P.ink),
    Array.from({ length: 4 }, (_, i) => {
      const y = top + 8 + (i * (192 - top)) / 4;
      return path(
        `M 42 ${y} L 58 ${y + 5} L 73 ${y} L 88 ${y + 5} L 103 ${y}`,
        "none",
        P.red,
        3,
      );
    }),
    deck(37, top - 3, 70, P.red),
    blowing
      ? join(
          arrow(63, 133, 63, 101, P.gold),
          arrow(177, 150, 244, 120, P.moss),
          arrow(215, 83, 281, 66, P.moss),
          poly(
            [
              [178, 128],
              [187, 130],
              [183, 121],
            ],
            P.cream,
          ),
          poly(
            [
              [198, 147],
              [210, 145],
              [204, 137],
            ],
            P.gold,
            P.ink,
            1,
          ),
          poly(
            [
              [237, 102],
              [247, 104],
              [244, 93],
            ],
            P.paper,
          ),
          poly(
            [
              [270, 118],
              [280, 113],
              [270, 108],
            ],
            P.gold,
            P.ink,
            1,
          ),
          traveller(252, 143),
        )
      : traveller(129, 200),
    txt(197, 45, blowing ? "风箱鼓动，纸屑随风吹出" : "风箱与喷口连在一起", 15),
  );
}

function assemblyScene(complete) {
  return join(
    banks(),
    Array.from({ length: 6 }, (_, i) => {
      const x = 104 + i * 31.5;
      if (complete || i < 2) return deck(x, 200, 31.5);
      return join(
        ghost(x, 200, 31.5, 12),
        group(
          rect(x, 148 - (i % 2) * 22, 29, 11, P.cream, P.ink),
          `rotate(${i % 2 ? -25 : 25} ${x + 14} ${153 - (i % 2) * 22})`,
        ),
        arrow(x + 16, 172, x + 16, 190, P.gold),
      );
    }),
    complete
      ? join(
          latch(108, 207),
          latch(290, 207),
          arrow(140, 149, 259, 149, P.teal),
          traveller(330, 200),
        )
      : join(
          latch(107, 207, false),
          latch(289, 207, false),
          traveller(66, 200),
        ),
    txt(197, 75, complete ? "两端锁住，松手也能通行" : "纸片逐格落入桥槽", 15),
  );
}

function timedBridgeScene(ending) {
  return join(
    banks(),
    deck(104, 200, 190),
    Array.from({ length: 8 }, (_, i) =>
      rect(
        108 + i * 23,
        217,
        17,
        10,
        !ending || i >= 6 ? P.gold : P.mist,
        P.ink,
        2,
      ),
    ),
    ending
      ? join(
          line(248, 212, 243, 205, P.red, 3),
          line(265, 236, 265, 241, P.red, 3),
          line(288, 215, 295, 210, P.red, 3),
          line(291, 230, 299, 235, P.red, 3),
          wave(297, 112, 12, P.red),
          wave(297, 112, 22, P.red),
          traveller(242, 200),
          arrow(208, 129, 282, 129, P.teal),
        )
      : join(traveller(65, 200), arrow(130, 130, 252, 130, P.teal)),
    txt(
      197,
      75,
      ending ? "最后两格闪烁，准备收桥" : "亮格显示剩余通行时间",
      15,
    ),
  );
}

function singleFoldScene(locked) {
  return join(
    banks(124, 272),
    ghost(124, 196, 148, 12),
    rect(267, 195, 25, 14, P.cream, P.ink, 2),
    path("M 273 190 V 200 H 287 V 190", "none", P.gold, 4),
    group(deck(124, 196, 148, P.red), locked ? "" : "rotate(-90 124 200)"),
    circle(124, 200, 16, P.gold, P.ink, 3),
    circle(124, 200, 7, P.cream, P.ink, 2),
    locked
      ? join(
          rect(276, 183, 8, 25, P.gold, P.ink, 2),
          arrow(280, 144, 280, 175, P.gold),
          txt(278, 121, "插销落入接槽", 15),
          arrow(156, 147, 226, 147, P.teal),
          traveller(330, 200),
        )
      : join(
          arcArrow(124, 200, 105, -77, -8, P.gold),
          traveller(66, 200),
          txt(239, 67, "对岸接槽", 15),
          line(258, 75, 279, 181, P.moss, 2),
        ),
  );
}

function twoWingScene(locked) {
  return join(
    banks(112, 282),
    ghost(112, 196, 170, 12),
    group(deck(112, 196, 85, P.red), locked ? "" : "rotate(-72 112 200)"),
    group(deck(197, 196, 85, P.red), locked ? "" : "rotate(72 282 200)"),
    circle(112, 200, 10, P.gold, P.ink, 3),
    circle(282, 200, 10, P.gold, P.ink, 3),
    locked
      ? join(
          poly(
            [
              [186, 194],
              [199, 194],
              [199, 199],
              [206, 199],
              [206, 209],
              [194, 209],
              [194, 204],
              [186, 204],
            ],
            P.gold,
          ),
          latch(197, 195),
          line(197, 126, 197, 175, P.moss, 2),
          txt(197, 111, "两翼中缝咬合", 15),
          traveller(330, 200),
        )
      : join(
          arcArrow(112, 200, 64, -65, -7, P.gold),
          arcArrow(282, 200, 64, 245, 187, P.gold),
          traveller(63, 200),
          txt(197, 76, "两岸各一块半桥", 15),
        ),
  );
}

function compassBackground(withFlag) {
  return join(
    banks(101, 293, 143),
    circle(197, 143, 76, P.mist, P.ink, 3),
    group(
      path("M 197 143 L 159 77 A 76 76 0 0 1 235 77 Z", P.gold, "none", 0),
      "",
      'opacity=".55"',
    ),
    circle(197, 143, 63, "none", P.moss, 2),
    line(197, 71, 197, 89, P.gold, 5),
    circle(197, 143, 7, P.gold, P.ink, 2),
    withFlag ? flag(327, 112, "N") : "",
  );
}

function compassLabels() {
  // The letters are screen-fixed, including W and E at the exact horizontal axis.
  return join(
    circle(101, 143, 13, P.paper, P.ink, 1),
    txt(101, 149, "W", 17),
    circle(293, 143, 13, P.paper, P.ink, 1),
    txt(293, 149, "E", 17),
    circle(197, 53, 13, P.gold, P.ink, 1),
    txt(197, 59, "N", 17),
    circle(197, 233, 12, P.paper, P.ink, 1),
    txt(197, 239, "S", 17),
  );
}

function compassScene(locked, telescoping = false) {
  return join(
    compassBackground(!telescoping),
    line(197, 143, locked ? 197 : 244, locked ? 84 : 108, P.red, 5),
    telescoping
      ? join(
          ghost(103, 137, 64, 12),
          ghost(227, 137, 64, 12),
          deck(167, 137, 60),
          locked
            ? join(
                deck(103, 137, 64),
                deck(227, 137, 64),
                line(163, 139, 163, 148, P.gold, 3),
                line(231, 139, 231, 148, P.gold, 3),
              )
            : join(
                arrow(158, 173, 116, 173, P.gold),
                arrow(236, 173, 278, 173, P.gold),
              ),
        )
      : group(
          deck(103, 137, 188, locked ? P.gold : P.red),
          locked ? "" : "rotate(-52 197 143)",
        ),
    locked
      ? join(latch(120, 142), latch(274, 142), traveller(353, 143))
      : join(
          latch(120, 142, false),
          latch(274, 142, false),
          traveller(58, 143),
        ),
    locked ? path("M 174 88 Q 197 76 220 88", "none", P.teal, 5) : "",
    compassLabels(),
  );
}

function hammerScene(released) {
  return join(
    banks(137, 286),
    line(112, 177, 137, 200, P.ink, 4),
    group(deck(137, 195, 149, P.red), released ? "" : "rotate(-90 137 200)"),
    circle(137, 200, 12, P.gold, P.ink, 3),
    gear(114, 177, 16, released ? 20 : 0),
    circle(61, 182, 7, P.cream, P.ink, 2),
    line(61, 182, released ? 105 : 91, released ? 158 : 121, P.teal, 8),
    group(
      rect(released ? 94 : 77, released ? 148 : 112, 33, 18, P.cream, P.ink, 3),
      released ? "rotate(-8 110 157)" : "rotate(27 92 121)",
    ),
    released
      ? join(
          line(132, 155, 142, 149, P.gold, 4),
          line(132, 167, 144, 169, P.gold, 4),
          line(121, 144, 125, 135, P.gold, 4),
          arrow(176, 144, 263, 144, P.teal),
          traveller(332, 200),
          txt(235, 88, "棘轮释放，桥板落下", 15),
        )
      : join(
          arcArrow(61, 182, 83, -67, -29, P.gold),
          traveller(35, 200),
          txt(249, 90, "锤、棘轮、桥连成一体", 15),
        ),
  );
}

function stairWaveScene(raised) {
  return join(
    terrain(20, 200, 112, 44),
    terrain(294, 98, 80, 146),
    Array.from({ length: 3 }, (_, i) => {
      const x = 134 + i * 52;
      const top = 166 - i * 34;
      return raised
        ? join(
            terrain(x, top, 50, 244 - top),
            latch(x + 39, top + 23),
            txt(x + 22, top - 14, `${i + 1}`, 15),
          )
        : join(
            terrain(x, 200, 50, 44),
            ghost(x, top, 50, 200 - top),
            arrow(x + 25, 188, x + 25, top + 9, P.gold),
          );
    }),
    circle(85, 185, 13, raised ? P.gold : P.paper, P.ink, 2),
    circle(85, 185, 5, P.teal, "none"),
    raised
      ? join(
          wave(88, 185, 21, P.gold),
          wave(88, 185, 34, P.gold),
          path(
            "M 105 225 L 119 216 L 133 225 L 147 216 L 161 225 L 175 216 L 189 225 L 203 216 L 217 225 L 231 216 L 245 225",
            "none",
            P.gold,
            4,
          ),
          traveller(338, 98),
        )
      : traveller(45, 200),
    txt(177, 44, raised ? "纸波传到哪，砖块就顶起" : "砖块缩在地面里", 15),
  );
}

export default [
  {
    id: "M01-A",
    input: "左右倾斜 → 回正刹停",
    before: "小车沿齿轨移动",
    after: "回正后停在新位置",
    footer: "轮子、齿轨和刹车说明连续控制；停住后仍能再次倾斜移动。",
    alt: "齿轨小车：左图的纸平台带两只齿轮沿水平轨道向右行驶，指针随倾斜偏转；右图小车移近右岸，指针回正，红色刹车贴住轮子。它仍可继续移动，不是通关后永久锁定。",
    drawBefore: () => railScene(false),
    drawAfter: () => railScene(true),
  },
  {
    id: "M01-B",
    input: "左右倾斜控制航向",
    before: "渡船停在左岸缺口",
    after: "船身与船舵一起偏转",
    footer: "折纸船把移动平台变成摆渡工具；两岸缺口标出可以停靠的位置。",
    alt: "摇摆渡船：两岸各有金色停靠缺口，中间是水面。左图船靠近左岸，右图船驶向右岸，船身和船舵同时倾斜，角色站在平坦的甲板上。倾斜是连续移动输入。",
    drawBefore: () => ferryScene(false),
    drawAfter: () => ferryScene(true),
  },
  {
    id: "M02-A",
    input: "改变倾斜方向和幅度",
    before: "百叶风口关闭，纸带垂下",
    after: "叶片转向，纸带随风飘起",
    footer: "百叶叶片解释风从哪里吹来；长纸带让风向与风力一眼可见。",
    alt: "方向风口：左岸安装四片百叶风口，无风时金色纸带垂下。倾斜后叶片斜向右上方，纸带和风箭头朝同一方向伸展，把跳起的角色托向右侧高台。",
    drawBefore: () => ventScene(false),
    drawAfter: () => ventScene(true),
  },
  {
    id: "M02-B",
    input: "倾斜或声音让风箱鼓动",
    before: "纸风箱收拢，喷口安静",
    after: "风箱鼓动，喷气托起角色",
    footer: "风箱、管道与喷口形成完整气路；飘出的纸屑显示可以借用的风。",
    alt: "纸风箱喷口：左图可见收拢的折纸风箱，通过弯管连接向右上的喷口。右图风箱展开鼓动，气流和纸屑从喷口吹出，角色借风跳向右岸高台。",
    drawBefore: () => bellowsScene(false),
    drawAfter: () => bellowsScene(true),
  },
  {
    id: "M03-A",
    input: "保持手机稳定，等纸片拼完",
    before: "纸片逐格拼成桥面",
    after: "两端卡扣闭合，桥面保留",
    footer: "拼桥完成后取消通行倒计时；松开输入也能从容走过。",
    alt: "持稳拼桥：左图六个桥槽中已放好两块纸砖，剩余纸片按金色箭头落入虚线桥槽。右图六块砖拼成完整桥面，两岸卡扣锁住，角色可以慢慢通过；此提案取消现有桥的通行倒计时。",
    drawBefore: () => assemblyScene(false),
    drawAfter: () => assemblyScene(true),
  },
  {
    id: "M03-B",
    input: "持稳成桥 → 趁亮格未灭通过",
    before: "成桥时灯格全亮",
    after: "灯格倒数，末段闪烁提示",
    footer: "桥仍有通行时限；桥面下的灯格倒数，临近收回时增加声音与闪烁。",
    alt: "计时纸带桥：左图桥面已经形成，下方八格金色灯全部亮起；右图仍然完整可走的桥面下只剩最后两格亮灯，并出现闪烁线和收桥声音波纹，提醒桥即将收回。灯格减少不表示桥砖已逐格消失。",
    drawBefore: () => timedBridgeScene(false),
    drawAfter: () => timedBridgeScene(true),
  },
  {
    id: "M04-A",
    input: "向指定侧倾斜，放平后短暂停留",
    before: "单桥板竖起，对岸接槽可见",
    after: "桥板放平，粗插销落入接槽",
    footer: "放大的铰链、接槽与落下插销说明桥已承重；锁住瞬间可配合一次轻弹。",
    alt: "大锁扣折桥：左图单块桥板竖在左岸的大铰链上，对岸有金色接槽，弧形箭头表示板子向右倒下。右图板子已放平连通两岸，粗金色插销向下进入接槽，角色能够通行。",
    drawBefore: () => singleFoldScene(false),
    drawAfter: () => singleFoldScene(true),
  },
  {
    id: "M04-B",
    input: "倾斜让左右两翼同时落下",
    before: "两岸半桥竖起",
    after: "两翼放平，中缝咬合锁住",
    footer: "左右半桥各占一组砖格；同步落下后在中间咬合，形成完整桥面。",
    alt: "双翼折桥：左图两岸各有半块桥板竖起，两个弧形箭头分别指向中间。右图左右半桥放平，中缝用可见的金色咬合接头和锁扣连接，成为两岸间的连续通路。",
    drawBefore: () => twoWingScene(false),
    drawAfter: () => twoWingScene(true),
  },
  {
    id: "M05-A",
    input: "朝向方位旗，允许约 ±30°，保持约 1 秒",
    before: "方位旗与金色目标区对应",
    after: "桥面转正发光，桥头锁住",
    footer:
      "N 在上、S 在下、W 在正左、E 在正右；旗帜与目标扇区同色，方向字母保持固定。",
    alt: "桥头方位旗：圆盘的 N、S、W、E 固定在正上、正下、正左、正右。右岸的金色 N 旗对应圆盘上方的金色北向容差扇区。左图桥板倾斜，右图手机朝向目标并保持后桥板放平发光，两岸大卡扣锁住；松开手机也能走过。",
    drawBefore: () => compassScene(false),
    drawAfter: () => compassScene(true),
  },
  {
    id: "M05-B",
    input: "把指针对进金色目标区并短暂保持",
    before: "圆盘中央只有一小段桥",
    after: "两侧桥段伸出，插销接岸",
    footer: "保留固定四方字母；方向判定成功后把桥面向两岸伸长，完成后锁住。",
    alt: "罗盘伸缩桥：四个方向字母固定，W 和 E 在圆盘正左与正右。左图中央只有一小段短桥，两侧虚线槽和向外箭头表示待伸出的桥段。右图指针进入北向金色范围并保持后，两侧纸板伸出与岸边接合，插销锁定，中央形成连续通路。",
    drawBefore: () => compassScene(false, true),
    drawAfter: () => compassScene(true, true),
  },
  {
    id: "M06-A",
    input: "轻晃一次，让纸锤敲下",
    before: "纸锤抬起，棘轮扣住桥板",
    after: "纸锤击中棘轮，释放落桥",
    footer: "把纸锤、棘轮和桥放在同一个预制组合里，轻晃与落桥有直接机械联系。",
    alt: "锤击落桥：左图左岸纸锤举起，棘轮与旁边竖直桥板的铰链相连。轻晃一次后，右图纸锤敲中棘轮，金色撞击线说明触发，棘轮释放桥板，使它落下连通两岸。",
    drawBefore: () => hammerScene(false),
    drawAfter: () => hammerScene(true),
  },
  {
    id: "M06-B",
    input: "轻晃一次，观察纸波向前传递",
    before: "三格砖块缩在地面里",
    after: "砖块依次升起，卡成阶梯",
    footer:
      "输入仍是轻晃；传播的纸波把相邻砖块依次顶起并锁住，形成可跳的台阶。",
    alt: "共振阶梯：左图轻晃开关旁边的三格砖块缩在地面里，虚线轮廓示意待升起的高度。右图纸波从开关沿地面传递，三格砖块按一、二、三的顺序顶起并卡住，形成通往右侧高台的台阶。",
    drawBefore: () => stairWaveScene(false),
    drawAfter: () => stairWaveScene(true),
  },
];
