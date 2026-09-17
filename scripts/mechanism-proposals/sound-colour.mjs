import {
  P,
  join,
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
} from "./primitives.mjs";

// Each view occupies 394 × 252 SVG units. Draw the same mechanism in the same
// place before and after input so that the physical change can be compared.
const banks = (left = 130, right = 300, y = 200) =>
  join(
    terrain(8, y, left - 8, 246 - y),
    terrain(right, y, 386 - right, 246 - y),
  );

const sound = (x, y) => join(wave(x, y, 12), wave(x, y, 23), wave(x, y, 34));

const compass = (x, y, radius = 24, bearing = -90) =>
  join(
    circle(x, y, radius, P.paper, P.teal),
    txt(x, y - radius + 11, "N", 10),
    txt(x + radius - 7, y + 4, "E", 10),
    txt(x, y + radius - 3, "S", 10),
    txt(x - radius + 7, y + 4, "W", 10),
    group(
      poly(
        [
          [x - 4, y],
          [x, y - radius + 13],
          [x + 4, y],
          [x, y + 7],
        ],
        P.gold,
      ),
      `rotate(${bearing + 90} ${x} ${y})`,
    ),
    circle(x, y, 3, P.ink, "none", 0),
  );

function pleats(x, top, width, bottom, count = 5) {
  const step = (bottom - top) / count;
  return join(
    rect(x + 8, top, width - 16, bottom - top, P.cream, P.ink),
    Array.from({ length: count }, (_, index) => {
      const y = top + index * step;
      return poly(
        [
          [x, y],
          [x + width, y],
          [x + width - 10, y + step / 2],
          [x + width, y + step],
          [x, y + step],
          [x + 10, y + step / 2],
        ],
        index % 2 ? P.paper : P.gold,
        P.ink,
        2,
      );
    }),
  );
}

const flower = (x, y, open = false, colour = P.red) =>
  join(
    open
      ? join(
          path(
            `M ${x} ${y + 9} Q ${x - 29} ${y + 22} ${x - 47} ${y - 5} Q ${x - 17} ${y - 17} ${x} ${y + 9}`,
            colour,
            P.ink,
            2,
          ),
          path(
            `M ${x} ${y + 9} Q ${x + 29} ${y + 22} ${x + 47} ${y - 5} Q ${x + 17} ${y - 17} ${x} ${y + 9}`,
            colour,
            P.ink,
            2,
          ),
        )
      : join(
          poly(
            [
              [x, y + 12],
              [x - 17, y - 7],
              [x - 6, y - 22],
              [x + 2, y - 3],
            ],
            colour,
          ),
          poly(
            [
              [x, y + 12],
              [x + 17, y - 7],
              [x + 6, y - 22],
              [x - 2, y - 3],
            ],
            P.cream,
          ),
        ),
    circle(x, y, open ? 10 : 6, P.gold, P.ink, 2),
  );

function reflectedBridge(active) {
  return join(
    banks(157, 297),
    traveller(59, 200),
    rect(119, 41, 22, 23, P.teal, P.ink, 3),
    poly(
      [
        [119, 64],
        [141, 64],
        [137, 74],
        [123, 74],
      ],
      P.gold,
    ),
    line(130, 146, 130, 200, P.ink, 5),
    circle(130, 125, 25, P.cream, P.teal),
    group(
      line(116, 111, 144, 139, P.sky, 8),
      `rotate(${active ? 0 : -22.5} 130 125)`,
    ),
    arrow(130, 76, 130, 123),
    active ? arrow(133, 125, 319, 125) : arrow(133, 122, 220, 35),
    rect(319, 111, 22, 29, active ? P.gold : P.paper, P.ink, 4),
    line(330, 141, 330, 201, P.ink, 3),
    active ? deck(156, 200, 164) : deck(282, 200, 38),
    rect(303, 200, 39, 16, P.mist, P.ink, 2),
    line(309, 204, 336, 204, P.teal, 3),
    line(313, 209, 336, 209, P.teal, 2),
    active
      ? join(latch(305, 196), arrow(283, 181, 175, 181, P.teal))
      : ghost(157, 200, 140, 12),
    txt(65, 101, "转动镜面", 15),
    txt(324, 80, active ? "接收器亮起" : "接收器", 15),
  );
}

function gearedDeck(active) {
  const panels = [175, 223, 271];
  return join(
    banks(145, 301),
    traveller(59, 200),
    line(121, 195, 121, 225, P.moss, 4),
    line(121, 225, 285, 225, P.moss, 4),
    gear(121, 172, 26, active ? 45 : 0),
    active ? "" : arcArrow(121, 172, 42, -160, -40),
    panels.map((x) =>
      join(
        line(x, 225, x, 207, P.moss, 3),
        active
          ? deck(x - 23, 200, 46)
          : group(deck(x - 23, 200, 46), `rotate(-60 ${x} 206)`),
        circle(x, 206, 4, P.gold, P.ink, 2),
      ),
    ),
    active
      ? join(latch(304, 196), arrow(166, 180, 285, 180, P.teal))
      : ghost(152, 200, 143, 12),
    txt(117, 87, "相对转动", 15),
    txt(251, 111, active ? "齐平并卡住" : "同轴翻板", 15),
  );
}

function bearingBridge(active) {
  const x = 197,
    y = 164;
  return join(
    banks(118, 276, 164),
    traveller(52, 164),
    circle(x, y, 72, P.cream, P.teal, 4),
    circle(x, y, 61, P.paper, P.moss, 2),
    path("M 263 132 A 72 72 0 0 1 263 196", "none", P.gold, 8),
    active
      ? deck(118, y, 158)
      : join(
          ghost(118, y, 158, 12),
          group(deck(118, y, 158), `rotate(-42 ${x} ${y})`),
        ),
    [
      [x, 112, "N"],
      [249, y + 5, "E"],
      [x, 222, "S"],
      [145, y + 5, "W"],
    ].map(([cx, cy, label]) =>
      join(circle(cx, cy - 5, 12, P.paper, "none", 0), txt(cx, cy, label, 16)),
    ),
    group(
      poly(
        [
          [x - 5, y],
          [x + 27, y],
          [x - 5, y - 8],
        ],
        P.gold,
      ),
      active ? "" : `rotate(-60 ${x} ${y})`,
    ),
    circle(x, y, 5, P.ink, "none", 0),
    flag(287, 104, "E"),
    active
      ? join(latch(279, 160), arrow(150, 71, 246, 71, P.teal))
      : arcArrow(x, y, 87, -116, -37),
    txt(122, 38, "目标方位可换", 15),
  );
}

function compassRack(active) {
  const top = active ? 120 : 200;
  return join(
    terrain(8, 200, 102, 46),
    terrain(278, 120, 108, 126),
    rect(143, 229, 109, 13, P.moss, P.ink),
    rect(244, 107, 9, 122, P.mist, P.ink),
    Array.from({ length: 11 }, (_, i) =>
      rect(237, 111 + i * 10, 7, 5, P.gold, P.ink),
    ),
    line(207, top + 12, 230, top + 12, P.ink, 4),
    gear(230, top + 12, 12),
    deck(122, top, 123),
    traveller(147, top),
    line(203, top - 10, 203, top, P.ink, 3),
    compass(203, top - 28, 22, active ? -90 : 15),
    active
      ? join(latch(258, 124), arrow(178, 63, 299, 63, P.teal))
      : join(ghost(122, 120, 123, 12), arrow(267, 198, 267, 141)),
    txt(166, 39, active ? "平台接岸锁住" : "罗盘就在踏板上", 15),
  );
}

function liftingBellows(active) {
  const top = active ? 122 : 182;
  return join(
    terrain(8, 200, 112, 46),
    terrain(278, 122, 108, 124),
    rect(136, 222, 113, 17, P.teal, P.ink),
    pleats(140, top + 12, 105, 222, 5),
    line(253, 127, 253, 224, P.moss, 4),
    deck(130, top, 124),
    traveller(177, top),
    sound(53, 121),
    txt(75, 71, "持续轻声", 15),
    active
      ? join(latch(262, 126), arrow(217, 88, 304, 88, P.teal))
      : join(ghost(130, 122, 124, 12), arrow(269, 176, 269, 136)),
    txt(189, 49, active ? "卡扣承重" : "风箱直接托台", 15),
  );
}

function fanBellows(active) {
  return join(
    banks(137, 312),
    traveller(106, 200),
    pleats(30, active ? 153 : 169, 57, 194, 3),
    deck(28, active ? 149 : 165, 61),
    path("M 87 180 H 113 V 235 H 226 V 224", "none", P.ink, 9),
    path("M 87 180 H 113 V 235 H 226 V 224", "none", P.gold, 4),
    active
      ? join(
          poly(
            [
              [145, 200],
              [226, 235],
              [307, 200],
            ],
            P.gold,
          ),
          [158, 178, 198, 219, 240, 261, 281, 298].map((x) =>
            line(x, 200, 226, 235, P.ink, 1.5),
          ),
          deck(137, 200, 175),
          latch(317, 196),
          arrow(164, 174, 289, 174, P.teal),
        )
      : join(
          ghost(137, 200, 175, 12),
          poly(
            [
              [212, 179],
              [226, 235],
              [240, 179],
            ],
            P.gold,
          ),
          line(225, 181, 226, 231, P.ink, 2),
        ),
    circle(226, 234, 5, P.gold, P.ink, 2),
    sound(18, 104),
    txt(227, 89, active ? "扇片展开，桥面齐平" : "收拢的纸扇", 15),
    txt(98, 218, "风管", 13),
  );
}

function rhythmStairs(active) {
  const xs = [113, 174, 235];
  const tops = active ? [168, 136, 104] : [168, 203, 208];
  return join(
    terrain(8, 200, 88, 46),
    terrain(299, 104, 87, 142),
    xs.map((x, i) =>
      join(
        !active && i > 0
          ? ghost(x, 168 - i * 32, 48, 238 - (168 - i * 32))
          : "",
        rect(
          x,
          tops[i],
          48,
          242 - tops[i],
          i === 1 && !active ? P.gold : P.cream,
          P.ink,
        ),
        deck(x, tops[i], 48),
        txt(x + 24, Math.min(tops[i] + 31, 235), String(i + 1), 15),
        active || i === 0 ? latch(x + 44, tops[i] + 20) : "",
      ),
    ),
    active ? traveller(259, 104) : traveller(60, 200),
    active
      ? join(
          arrow(151, 141, 193, 107, P.teal),
          arrow(212, 103, 253, 72, P.teal),
        )
      : join(arrow(198, 172, 198, 195), line(181, 214, 215, 219, P.gold, 3)),
    [130, 175, 220].map((x, i) =>
      join(
        circle(x, 43, 10, active || i === 0 ? P.gold : P.paper, P.ink, 2),
        i < 2 ? line(x + 15, 43, x + 30, 43, P.moss, 2, "2 4") : "",
      ),
    ),
    txt(
      active ? 127 : 198,
      active ? 106 : 84,
      active ? "每拍留下一阶" : "下一格先收缩蓄力",
      15,
    ),
  );
}

function drumBridge(active) {
  return join(
    banks(150, 309),
    traveller(30, 200),
    line(59, 178, 53, 200, P.ink, 3),
    line(85, 178, 91, 200, P.ink, 3),
    circle(72, 173, 24, P.red, P.ink),
    circle(72, 168, 22, P.cream, P.ink),
    line(72, 70, 72, 99, P.ink, 4),
    line(72, 99, active ? 72 : 96, active ? 142 : 135, P.ink, 3),
    circle(active ? 72 : 96, active ? 143 : 136, 9, P.gold, P.ink, 2),
    active
      ? join(wave(73, 153, 13), wave(73, 153, 23))
      : arcArrow(72, 99, 51, 24, 115),
    line(331, 66, 331, 200, P.ink, 5),
    gear(331, 66, 14),
    active
      ? join(
          deck(149, 200, 161),
          latch(310, 196),
          path("M 331 75 Q 306 116 309 187", "none", P.moss, 3),
          arrow(177, 176, 293, 176, P.teal),
        )
      : join(
          group(deck(149, 200, 137), "rotate(-90 149 200)"),
          ghost(149, 200, 161, 12),
          line(154, 65, 319, 65, P.ink, 3),
        ),
    [204, 244, 284].map((x) =>
      active
        ? path(`M ${x - 8} 64 q 4 9 9 0 q 5 -8 10 0`, "none", P.moss, 3)
        : join(
            circle(x, 65, 7, P.gold, P.ink, 2),
            line(x - 4, 60, x + 4, 70, P.ink, 2),
          ),
    ),
    txt(73, 40, "跟随摆锤", 15),
    txt(244, 40, active ? "绳结全部松开" : "一拍松开一结", 15),
  );
}

function pitchStem(active) {
  const top = active ? 120 : 178;
  return join(
    terrain(8, 200, 105, 46),
    terrain(285, 120, 101, 126),
    rect(195, 190, 23, 49, P.teal, P.ink),
    rect(198, top + 12, 17, 216 - top, P.moss, P.ink),
    line(194, top + 28, 218, top + 28, P.ink, 3),
    flower(207, top + 9, true, P.sky),
    deck(154, top, 105),
    traveller(181, top),
    line(272, 110, 272, 207, P.moss, 2),
    [120, 160, 200].map((y) =>
      line(264, y, 280, y, y === 120 ? P.gold : P.moss, y === 120 ? 5 : 2),
    ),
    active ? latch(275, 124) : ghost(154, 120, 105, 12),
    arrow(134, 161, 134, 111),
    arrow(122, 173, 122, 206),
    txt(81, 82, "音高 ↑ ↓", 15),
    txt(289, 53, active ? "对齐后保持锁住" : "目标高度", 15),
  );
}

function pitchPair(active) {
  return join(
    terrain(8, 200, 87, 46),
    terrain(316, 112, 70, 134),
    path(
      "M 205 240 V 206 Q 162 209 162 170 M 205 207 Q 254 181 254 114",
      "none",
      P.teal,
      8,
    ),
    ghost(124, 168, 76, 12),
    flower(162, 168, false, P.sky),
    active
      ? join(flower(254, 112, true, P.red), deck(213, 112, 88), latch(304, 116))
      : join(flower(254, 112, false, P.red), ghost(213, 112, 88, 12)),
    line(209, 87, 209, 205, P.moss, 3),
    line(202, 200, 216, 200, P.ink, 2),
    line(209, 112, 235, 112, P.gold, 3, active ? "" : "3 5"),
    circle(209, active ? 112 : 190, 7, P.gold, P.ink, 2),
    active
      ? traveller(258, 112)
      : join(traveller(62, 200), arrow(195, 177, 195, 134)),
    txt(144, 138, "较低", 14),
    txt(285, 62, active ? "目标花托住踏板" : "目标：较高", 15),
    txt(208, 232, "相对音高", 14),
  );
}

const borrowedColour = "#b77b9d";
function colouredTiles(active) {
  return join(
    banks(128, 309),
    traveller(active ? 336 : 103, 200),
    line(62, 164, 62, 200, P.ink, 4),
    circle(62, 145, 26, borrowedColour, P.ink),
    circle(62, 145, 17, active ? borrowedColour : P.sky, P.paper, 3),
    [137, 193, 249].map((x) =>
      active
        ? join(
            rect(x, 200, 53, 27, borrowedColour, P.ink, 2),
            poly(
              [
                [x + 3, 224],
                [x + 25, 205],
                [x + 49, 224],
              ],
              P.paper,
              "none",
              0,
            ),
            deck(x, 200, 53),
          )
        : `<rect x="${x}" y="200" width="53" height="27" rx="2" fill="${borrowedColour}" fill-opacity=".1" stroke="${borrowedColour}" stroke-width="3" stroke-dasharray="5 5"/>`,
    ),
    active
      ? join(latch(308, 198), arrow(156, 178, 270, 178, P.teal))
      : join(
          arrow(109, 154, 140, 180, borrowedColour),
          poly(
            [
              [120, 139],
              [126, 145],
              [120, 151],
              [114, 145],
            ],
            borrowedColour,
            "none",
            0,
          ),
        ),
    txt(66, 96, "外圈目标色", 14),
    txt(223, 114, active ? "纸砖逐格显色成路" : "目标色的空砖框", 15),
  );
}

function colouredFlower(active) {
  return join(
    banks(126, 278, 166),
    traveller(active ? 315 : 72, 166),
    active
      ? join(
          path(
            "M 199 216 Q 155 215 126 166 Q 174 151 199 194",
            borrowedColour,
            P.ink,
            2,
          ),
          path(
            "M 199 216 Q 245 215 278 166 Q 228 151 199 194",
            borrowedColour,
            P.ink,
            2,
          ),
          line(136, 170, 193, 207, P.paper, 2),
          line(269, 170, 206, 207, P.paper, 2),
          deck(126, 166, 152),
          latch(282, 168),
          arrow(154, 136, 257, 136, P.teal),
        )
      : join(
          ghost(126, 166, 152, 12),
          poly(
            [
              [195, 215],
              [178, 151],
              [199, 127],
              [207, 205],
            ],
            borrowedColour,
          ),
          poly(
            [
              [199, 215],
              [222, 151],
              [207, 130],
              [190, 205],
            ],
            P.cream,
          ),
        ),
    circle(201, 208, 30, borrowedColour, P.ink),
    circle(201, 208, 21, active ? borrowedColour : P.sky, P.paper, 3),
    txt(202, 67, active ? "花瓣展开托住桥面" : "外圈目标色 · 花心取色", 15),
    active
      ? ""
      : join(line(270, 92, 222, 184, P.moss, 2), txt(298, 88, "比较颜色", 14)),
  );
}

function shadowTiles(active) {
  return join(
    banks(128, 309),
    traveller(active ? 336 : 102, 200),
    line(64, 161, 64, 200, P.ink, 4),
    circle(64, 145, 25, P.cream, P.teal),
    circle(64, 145, 16, active ? P.ink : P.gold, P.ink, 2),
    [137, 193, 249].map((x) =>
      active
        ? join(
            rect(x, 200, 53, 29, P.sky, P.ink, 2),
            poly(
              [
                [x + 2, 227],
                [x + 26, 205],
                [x + 51, 227],
              ],
              P.cream,
              "none",
              0,
            ),
            deck(x, 200, 53),
          )
        : group(
            join(
              ghost(x, 200, 53, 29),
              poly(
                [
                  [x + 3, 226],
                  [x + 26, 204],
                  [x + 50, 226],
                ],
                P.sky,
                "none",
                0,
              ),
            ),
            "",
            'opacity=".45"',
          ),
    ),
    active
      ? join(latch(309, 198), arrow(156, 178, 267, 178, P.teal))
      : join(
          line(140, 236, 184, 236, P.moss, 1, "2 6"),
          line(200, 236, 245, 236, P.moss, 1, "2 6"),
        ),
    txt(67, 96, active ? "光窗变暗" : "光窗明亮", 14),
    txt(223, 120, active ? "纸层变实，可通行" : "半透明虚影，不能踩", 15),
  );
}

function shadowCurtain(active) {
  return join(
    terrain(8, 200, 378, 46),
    traveller(active ? 291 : 107, 200),
    rect(156, 77, 8, 123, P.teal, P.ink),
    rect(244, 77, 8, 123, P.teal, P.ink),
    rect(151, 69, 106, 15, P.teal, P.ink),
    active
      ? join(
          pleats(165, 83, 78, 106, 3),
          circle(204, 94, 9, P.ink, P.paper, 2),
          latch(258, 101),
          arrow(172, 178, 237, 178, P.teal),
        )
      : join(
          rect(166, 85, 76, 113, P.cream, P.ink),
          Array.from({ length: 8 }, (_, i) =>
            line(168, 93 + i * 13, 240, 93 + i * 13, P.moss, 1.5),
          ),
          circle(204, 140, 19, P.gold, P.ink),
          circle(204, 140, 10, P.paper, P.ink, 2),
          line(173, 189, 235, 189, P.gold, 6),
        ),
    active
      ? arrow(274, 168, 274, 111)
      : join(line(204, 52, 204, 68, P.moss, 2)),
    txt(204, 41, active ? "整块幕布卷起并锁住" : "光窗就在幕布上", 15),
  );
}

export default [
  {
    id: "M07-A",
    input: "相对转动手机 → 光束命中接收器",
    before: "光线偏离，短桥收起",
    after: "反射命中，桥从接收器展开",
    footer: "镜面、光束、接收器和桥连成可见的因果链。",
    alt: "反光开桥提案。上方光源照向镜面。左图镜面将光束折向空中，右岸接收器未亮，短桥收在岸内套筒中。右图相对转动镜面后，光线在镜面处折向右侧接收器，接收器下的短桥从套筒横向伸出并锁成通路。",
    drawBefore: () => reflectedBridge(false),
    drawAfter: () => reflectedBridge(true),
  },
  {
    id: "M07-B",
    input: "相对转动手机 → 齿轮带动翻板",
    before: "翻板错开，不能通行",
    after: "翻板齐平，到止挡锁住",
    footer: "齿轮直接带动桥面；这里使用相对转角，不是罗盘方位。",
    alt: "齿轮翻板提案。左图主齿轮通过轴连接三个倾斜的踏板。右图主齿轮转到金色止挡，三个踏板同时转平，右端卡扣锁定，形成横跨缺口的桥。",
    drawBefore: () => gearedDeck(false),
    drawAfter: () => gearedDeck(true),
  },
  {
    id: "M08-A",
    input: "指向旗上的方位 → 短暂保持",
    before: "目标是东，圆盘桥斜立",
    after: "进入目标区，桥面卡平",
    footer: "复用圆盘桥；N 上、E 右、S 下、W 左固定不转。",
    alt: "并入圆盘桥提案。两岸之间是同一套四向圆盘桥，方向字母固定在上下左右，W 在正左方、E 在正右方；本例旗子指定东。手机指向宽容的东向区域并保持后，中间板子转平，桥头锁扣关闭。",
    drawBefore: () => bearingBridge(false),
    drawAfter: () => bearingBridge(true),
  },
  {
    id: "M08-B",
    input: "指向目标方位 → 齿条托台升起",
    before: "罗盘与踏板装在一起",
    after: "平台接岸，齿条卡住",
    footer: "罗盘就在所控制的踏板上，升高后成为下一处落脚点。",
    alt: "方位齿条台提案。左图角色站在低处踏板上，脚边罗盘与右侧竖直齿条相连。右图对准目标方位并保持后，齿条将整块踏板和角色升到右岸高度，卡扣锁住。",
    drawBefore: () => compassRack(false),
    drawAfter: () => compassRack(true),
  },
  {
    id: "M09-A",
    input: "持续发出轻声 → 风箱膨胀",
    before: "风箱压缩，踏板较低",
    after: "托台升高，卡扣承重",
    footer: "两格宽风箱直接支撑站人的踏板，输入和通路在同一处。",
    alt: "风箱托台提案。左图角色站在压缩的两格风箱上。持续轻声让风箱的褶皱展开，右图顶部踏板升到高岸，右侧卡扣锁定并承重。这里检测音量，不要求唱准音高。",
    drawBefore: () => liftingBellows(false),
    drawAfter: () => liftingBellows(true),
  },
  {
    id: "M09-B",
    input: "持续发出轻声 → 风管吹开纸扇",
    before: "纸扇收拢，桥面缺失",
    after: "扇片展开，顶部成为通路",
    footer: "短管把风箱与纸扇桥连接起来，完全展开后卡住。",
    alt: "风箱吹桥提案。左岸风箱通过一根可见短管接到缺口里的纸扇，纸扇开始是收拢的。右图风箱充气后纸扇向两侧展开，扇片支撑平坦桥面，右岸卡扣锁定。",
    drawBefore: () => fanBellows(false),
    drawAfter: () => fanBellows(true),
  },
  {
    id: "M10-A",
    input: "跟着提示轻拍 → 一拍升起一格",
    before: "第一格已固定，下一格蓄力",
    after: "三拍完成，留下三级台阶",
    footer: "待拍的砖块先收缩提示时机，每次成功都有可见进展。",
    alt: "节拍阶梯提案。左图第一格已经升起锁住，第二格压缩蓄力提示下一拍，后面的目标高度用虚框标出。右图三次按节拍轻拍后，三个砖块分别升到不同高度并锁定，角色可沿楼梯到达高岸。",
    drawBefore: () => rhythmStairs(false),
    drawAfter: () => rhythmStairs(true),
  },
  {
    id: "M10-B",
    input: "跟随纸鼓摆锤轻拍 → 逐个松开绳结",
    before: "三个绳结悬住吊桥",
    after: "最后一结松开，吊桥落下",
    footer: "摆锤示范下一拍；每个松开的绳结都是进度反馈。",
    alt: "纸鼓吊桥提案。左图桥头纸鼓上方有示范节拍的摆锤，三个金色绳结将桥板吊在竖直位置。右图每次拍准松开一个绳结，最后整块桥板落下接到对岸并锁定。",
    drawBefore: () => drumBridge(false),
    drawAfter: () => drumBridge(true),
  },
  {
    id: "M11-A",
    input: "先校准哼声 → 升高或降低相对音调",
    before: "花托跟随音高上下移动",
    after: "对齐高度并保持，花茎锁住",
    footer: "用自己的舒适音高作基准，无需识别音符或唱固定音。",
    alt: "伸缩花茎提案。左图花茎承托一块可站立踏板，向上和向下的箭头分别对应相对升音和降音，右边金色刻度标出目标岸高。右图花托到达刻度并保持后锁住，成为可跳向高岸的落脚点。",
    drawBefore: () => pitchStem(false),
    drawAfter: () => pitchStem(true),
  },
  {
    id: "M11-B",
    input: "校准后调整音调 → 光点进入目标花心",
    before: "较高的花是本次目标",
    after: "音高匹配，目标花瓣展开",
    footer: "光点显示相对高低；只有指定目标花展开成落脚点。",
    alt: "高低双花提案。两朵花分别位于较低与较高的位置，中间的光点随校准后的相对音高上下移动，本例高处花朵是目标。右图光点停在高目标刻度后，高花展开成踏板，低花仍合拢。",
    drawBefore: () => pitchPair(false),
    drawAfter: () => pitchPair(true),
  },
  {
    id: "M12-A",
    input: "摄像头对准目标颜色 → 短暂保持",
    before: "砖框有颜色，里面仍是空的",
    after: "纸砖显色，缺口被填成路",
    footer: "目标色同时出现在镜环和空砖框上，匹配结果直接成为桥。",
    alt: "颜色拼砖提案。左图透镜外圈和缺口中的三个空砖框都标出目标颜色，而镜心采样颜色不同。右图摄像头匹配目标色后，三个纸砖逐格显色并实体化，顶部形成可走的通路。",
    drawBefore: () => colouredTiles(false),
    drawAfter: () => colouredTiles(true),
  },
  {
    id: "M12-B",
    input: "让花心取色与外圈目标色一致",
    before: "内外颜色不同，花瓣合拢",
    after: "颜色吻合，花瓣托起短桥",
    footer: "大外圈是目标，花心显示实时取色；匹配后桥就在花上形成。",
    alt: "换色花桥提案。左图中央大花环外圈显示目标色，花心显示另一种采样色，纸花瓣竖着合拢，缺口无路。右图颜色匹配后花瓣向两岸展开，支撑一段平坦短桥并锁住。",
    drawBefore: () => colouredFlower(false),
    drawAfter: () => colouredFlower(true),
  },
  {
    id: "M13-A",
    input: "遮暗摄像头画面 → 保持片刻",
    before: "半透明影子砖不能踩",
    after: "纸层变实并锁成桥面",
    footer: "用明确的虚线与实体纸边区分不能踩、可以踩的状态。",
    alt: "影子实桥提案。左图光窗明亮，缺口中的三个纸砖只有半透明虚影和虚线轮廓。右图摄像头画面变暗并保持后，纸层逐格变成实体，边缘清晰的桥面被锁住，角色能够通过。",
    drawBefore: () => shadowTiles(false),
    drawAfter: () => shadowTiles(true),
  },
  {
    id: "M13-B",
    input: "遮暗摄像头画面 → 纸幕逐格卷起",
    before: "光窗与拦路纸幕合成一体",
    after: "纸幕卷到顶端，通道打开",
    footer: "检测光线的窗就在障碍上，保持成功后卷幕锁在顶端。",
    alt: "遮光卷幕提案。左图拦路的整块纸幕本身带有明亮光窗。摄像头画面变暗时纸幕逐格向上卷起，右图纸幕和变暗的光窗收在门框顶端并锁定，地面通道完全露出。",
    drawBefore: () => shadowCurtain(false),
    drawAfter: () => shadowCurtain(true),
  },
];
