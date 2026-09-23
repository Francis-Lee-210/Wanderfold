// Design proposals only. These diagrams do not implement sensor behaviour.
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
} from "./primitives.mjs";

const floor = () => terrain(8, 200, 378, 46);
const banks = (left = 108, right = 294) =>
  join(terrain(8, 200, left - 8, 46), terrain(right, 200, 386 - right, 46));
const star = (x, y, r = 8, color = P.gold) =>
  poly(
    [
      [x, y - r],
      [x + r * 0.3, y - r * 0.3],
      [x + r, y],
      [x + r * 0.3, y + r * 0.3],
      [x, y + r],
      [x - r * 0.3, y + r * 0.3],
      [x - r, y],
      [x - r * 0.3, y - r * 0.3],
    ],
    color,
    "none",
    0,
  );
function sun(x, y, bright) {
  const color = bright ? P.gold : P.moss;
  return join(
    circle(x, y, 17, bright ? P.gold : P.mist, color, 2),
    Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      return line(
        x + Math.cos(a) * 23,
        y + Math.sin(a) * 23,
        x + Math.cos(a) * 30,
        y + Math.sin(a) * 30,
        color,
        3,
      );
    }),
  );
}
function spikes(x, width, top = 176, bottom = 200) {
  return join(
    Array.from({ length: Math.ceil(width / 22) }, (_, i) => {
      const left = x + i * 22,
        right = Math.min(left + 22, x + width);
      return poly(
        [
          [left, bottom],
          [(left + right) / 2, top],
          [right, bottom],
        ],
        P.red,
        P.red,
        1,
      );
    }),
  );
}
function crystal(x, top, width, bottom = 200) {
  return join(
    poly(
      [
        [x, top + 10],
        [x + 10, top],
        [x + width - 10, top],
        [x + width, top + 10],
        [x + width, bottom],
        [x, bottom],
      ],
      P.mist,
      P.teal,
    ),
    line(x + width / 2, top + 5, x + width / 2, bottom - 4, P.moss, 2),
    path(
      `M ${x + 5} ${bottom - 7} L ${x + width / 2} ${top + 6} L ${x + width - 5} ${bottom - 7}`,
      "none",
      P.moss,
      1.5,
    ),
    deck(x + 2, top, width - 4),
  );
}
function quietSteps(active) {
  const xs = [104, 160, 216],
    tops = [172, 144, 116];
  return join(
    terrain(8, 200, 90, 46),
    terrain(272, 116, 114, 130),
    xs.map((x, i) =>
      join(
        !active && i ? ghost(x, tops[i], 50, 200 - tops[i]) : "",
        crystal(x, active || !i ? tops[i] : 188, 50),
        active ? latch(x + 37, tops[i] + 31) : "",
      ),
    ),
    traveller(active ? 321 : 63, active ? 116 : 200),
    active
      ? join(arrow(125, 143, 245, 87), txt(205, 64, "长成可踩的台阶", 16))
      : join(
          wave(179, 83, 13, P.red),
          wave(179, 83, 24, P.red),
          txt(213, 44, "噪声只影响未完成部分", 15),
          arrow(239, 155, 239, 181, P.red),
        ),
  );
}
function quietRopes(active) {
  const panels = [112, 170, 228],
    angles = active ? [0, 0, 0] : [-37, 25, -32];
  return join(
    banks(108, 286),
    line(103, 119, 103, 208, P.teal, 8),
    line(292, 119, 292, 208, P.teal, 8),
    active
      ? path("M 103 128 Q 197 169 292 128", "none", P.ink, 3)
      : path(
          "M 103 128 Q 122 148 141 134 Q 161 124 179 151 Q 199 160 220 138 Q 243 120 267 135 L 292 128",
          "none",
          P.ink,
          3,
        ),
    panels.map((x, i) =>
      join(
        line(x + 27, active ? 151 : 132, x + 27, active ? 200 : 177, P.moss, 2),
        group(
          deck(-27, 0, 56),
          `translate(${x + 27} ${active ? 200 : 180}) rotate(${angles[i]})`,
        ),
      ),
    ),
    circle(103, 128, 5, P.gold),
    circle(292, 128, 5, P.gold),
    traveller(active ? 251 : 65, 200),
    active
      ? join(
          latch(109, 215),
          latch(285, 215),
          arrow(129, 105, 271, 105),
          txt(200, 77, "桥板落平并锁住", 16),
        )
      : join(
          wave(177, 66, 15, P.red),
          wave(177, 66, 28, P.red),
          txt(198, 38, "噪声让绳索抖动", 16),
        ),
  );
}
function armour(active) {
  const x = active ? 240 : 77,
    y = 200;
  return join(
    floor(),
    spikes(146, 206),
    !active
      ? join(
          deck(105, 174, 31),
          poly(
            [
              [109, 148],
              [122, 140],
              [132, 148],
              [128, 169],
              [121, 175],
              [110, 166],
            ],
            P.cream,
          ),
          path("M 121 159 Q 83 129 69 155", "none", P.gold, 3),
          arrow(73, 146, 68, 161),
          txt(145, 84, "纸盾等待触发", 16),
        )
      : "",
    active
      ? join(
          circle(x, y - 24, 42, P.mist, P.moss, 2),
          Array.from({ length: 6 }, (_, i) =>
            group(
              poly(
                [
                  [-8, -6],
                  [8, -6],
                  [12, 5],
                  [-7, 8],
                ],
                i < 3 ? P.gold : P.cream,
                i < 3 ? P.ink : P.moss,
                2,
              ),
              `translate(${x + Math.cos((i * Math.PI) / 3 - Math.PI / 2) * 51} ${y - 24 + Math.sin((i * Math.PI) / 3 - Math.PI / 2) * 51}) rotate(${i * 60})`,
              i < 3 ? "" : 'opacity=".35"',
            ),
          ),
          txt(246, 69, "纸片逐段熄灭", 16),
          line(257, 80, 268, 120, P.moss, 2),
          arrow(175, 103, 314, 103),
        )
      : "",
    traveller(x, y),
  );
}
function carpet(active) {
  return join(
    floor(),
    spikes(111, 219, 174, 200),
    active
      ? join(
          Array.from({ length: 5 }, (_, i) =>
            join(
              rect(
                109 + i * 44,
                171,
                44,
                15,
                i === 4 ? P.gold : P.paper,
                P.teal,
              ),
              line(114 + i * 44, 178, 146 + i * 44, 178, P.moss, 2),
            ),
          ),
          circle(329, 179, 13, P.cream, P.teal, 2),
          circle(329, 179, 6, P.gold, P.teal, 2),
          arrow(312, 115, 218, 115),
          txt(263, 87, "逐格卷回", 16),
          traveller(204, 171),
          txt(212, 232, "纸毯以内才安全", 15),
        )
      : join(
          circle(106, 178, 16, P.cream, P.teal, 2),
          circle(106, 178, 7, P.gold, P.teal, 2),
          traveller(63, 200),
          txt(216, 98, "卷轴旁是一段尖刺", 16),
        ),
  );
}
function leafPlatform(active) {
  return join(
    terrain(8, 200, 110, 46),
    terrain(294, 150, 92, 96),
    path("M 161 239 Q 140 186 160 150", "none", P.teal, 9),
    poly(
      [
        [156, 204],
        [122, 177],
        [151, 181],
      ],
      P.moss,
      P.teal,
    ),
    group(
      join(
        poly(
          [
            [0, 0],
            [122, 0],
            [100, 19],
            [52, 27],
            [15, 14],
          ],
          P.moss,
          P.teal,
        ),
        deck(0, 0, 135),
        line(20, 11, 100, 18, P.teal, 2),
      ),
      `translate(160 150) rotate(${active ? 0 : -48})`,
    ),
    circle(160, 155, 8, P.gold),
    rect(135, 167, 21, 28, active ? P.gold : P.sky, P.ink, 3),
    sun(336, 48, active),
    active ? join(arrow(312, 74, 264, 121), latch(293, 160)) : "",
    traveller(active ? 337 : 64, active ? 150 : 200),
    txt(82, 102, "明暗窗", 15),
    line(101, 109, 140, 159, P.moss, 2),
    active ? txt(222, 97, "大叶片抬平", 16) : "",
  );
}
function greenhouse(active) {
  return join(
    floor(),
    terrain(302, 120, 84, 126),
    terrain(104, 163, 37, 83),
    rect(142, 121, 128, 79, P.mist, P.teal),
    line(185, 126, 185, 198, P.moss, 3),
    line(229, 126, 229, 198, P.moss, 3),
    line(147, 158, 265, 158, P.moss, 3),
    line(148, 127, 181, 154, P.paper, 4),
    active
      ? join(
          deck(73, 120, 266),
          latch(141, 139),
          latch(270, 139),
          arrow(142, 83, 81, 111),
          arrow(270, 83, 331, 111),
          traveller(242, 120),
          txt(208, 43, "屋顶展开成跳台", 16),
        )
      : join(
          poly(
            [
              [137, 120],
              [206, 69],
              [275, 120],
            ],
            P.cream,
            P.teal,
          ),
          line(206, 70, 206, 120, P.gold, 4),
          line(142, 120, 269, 120, P.teal, 6),
          traveller(61, 200),
          txt(211, 43, "屋顶合拢", 16),
        ),
    circle(141, 120, 6, P.gold),
    circle(271, 120, 6, P.gold),
    sun(65, 68, active),
  );
}
function weight(x, y, fixed = false, extra = false) {
  return join(
    path(
      `M ${x + 11} ${y} V ${y - 4} Q ${x + 20} ${y - 12} ${x + 29} ${y - 4} V ${y}`,
      "none",
      P.ink,
      2,
    ),
    poly(
      [
        [x + 6, y],
        [x + 34, y],
        [x + 40, y + 26],
        [x, y + 26],
      ],
      fixed ? P.mist : P.gold,
    ),
    txt(x + 20, y + 19, fixed ? "P₀" : "±", 17),
    extra ? rect(x + 3, y + 29, 34, 10, P.gold, P.ink, 2) : "",
  );
}
function gasLift(active) {
  const platformY = active ? 127 : 184,
    bagY = platformY - 72;
  return join(
    terrain(8, 200, 94, 46),
    terrain(306, 127, 80, 119),
    line(173, 45, 173, 223, P.moss, 4),
    line(181, 45, 181, 223, P.moss, 2),
    [127, 155, 184].map((y) => line(167, y, 184, y, P.ink, 2)),
    path(
      `M 183 ${bagY} C 183 ${bagY - 35} 242 ${bagY - 35} 242 ${bagY} Q 240 ${bagY + 24} 225 ${bagY + 30} L 198 ${bagY + 30} Q 183 ${bagY + 17} 183 ${bagY}`,
      P.mist,
      P.teal,
      3,
    ),
    txt(213, bagY + 7, "P₀", 22),
    line(199, bagY + 31, 188, platformY, P.moss, 2),
    line(226, bagY + 31, 268, platformY, P.moss, 2),
    deck(171, platformY, 118),
    line(274, platformY + 12, 274, platformY + 20, P.ink, 2),
    weight(255, platformY + 20, false, !active),
    traveller(active ? 345 : 59, active ? 127 : 200),
    active
      ? join(
          arrow(222, 102, 292, 102),
          txt(133, 35, "调平后停稳", 15),
          line(100, 51, 169, 110, P.moss, 2),
        )
      : join(arrow(300, 179, 300, 135), txt(200, 50, "固定样本", 16)),
    line(105, 232, 224, 232, P.moss, 4),
    circle(active ? 168 : 211, 232, 8, P.gold, P.ink, 2),
    txt(112, 216, "触控配重", 14),
  );
}
function balanceLift(active) {
  const leftY = active ? 104 : 90,
    rightY = active ? 104 : 124,
    platformY = active ? 127 : 195;
  return join(
    terrain(8, 200, 153, 46),
    terrain(295, 127, 91, 119),
    line(112, 67, 112, 190, P.teal, 6),
    poly(
      [
        [95, 190],
        [128, 190],
        [112, 174],
      ],
      P.teal,
    ),
    line(57, leftY - 29, 167, rightY - 29, P.ink, 5),
    circle(112, 77, 7, P.gold),
    line(57, leftY - 29, 57, leftY + 21, P.moss, 2),
    line(167, rightY - 29, 167, rightY + 21, P.moss, 2),
    weight(37, leftY - 7, true),
    weight(147, rightY - 7, false, !active),
    line(29, leftY + 23, 84, leftY + 23, P.teal, 4),
    line(
      139,
      rightY + (active ? 23 : 37),
      195,
      rightY + (active ? 23 : 37),
      P.teal,
      4,
    ),
    path("M 118 77 H 228 V 223", "none", P.moss, 3),
    circle(228, 77, 7, P.gold),
    line(237, 88, 237, 224, P.moss, 2),
    deck(188, platformY, 96),
    [127, 161, 195].map((y) => line(231, y, 244, y, P.ink, 2)),
    traveller(active ? 342 : 27, active ? 127 : 200),
    txt(58, 39, "固定 P₀", 15),
    txt(167, 39, active ? "两端平衡" : "可调配重", 15),
    active ? arrow(221, 106, 281, 106) : arrow(270, 181, 270, 142),
    line(100, 231, 190, 231, P.moss, 4),
    circle(active ? 138 : 173, 231, 7, P.gold, P.ink, 2),
    txt(144, 215, "触控调整", 14),
  );
}
function constellation(x, y, variant, selected = false) {
  const pts =
    variant === 0
      ? [
          [8, 33],
          [25, 10],
          [45, 28],
          [69, 8],
          [85, 32],
        ]
      : [
          [8, 9],
          [23, 31],
          [44, 12],
          [65, 34],
          [86, 16],
        ];
  return join(
    rect(
      x,
      y,
      104,
      53,
      selected ? P.mist : P.paper,
      selected ? P.teal : P.moss,
      5,
    ),
    path(
      pts
        .map(([px, py], i) => `${i ? "L" : "M"} ${x + px + 5} ${y + py + 5}`)
        .join(" "),
      "none",
      selected ? P.teal : P.moss,
      2,
    ),
    pts.map(([px, py]) =>
      star(x + px + 5, y + py + 5, 5, selected ? P.gold : P.moss),
    ),
  );
}
function starBridge(active) {
  return join(
    banks(100, 310),
    constellation(90, 53, 0, false),
    constellation(204, 53, 1, active),
    txt(142, 40, "星图 A", 14),
    txt(256, 40, "星图 B", 14),
    active
      ? join(
          Array.from({ length: 5 }, (_, i) =>
            join(
              rect(100 + i * 42, 200, 42, 40, P.cream, P.teal),
              star(121 + i * 42, 218 + (i % 2) * 12, 6),
            ),
          ),
          deck(100, 200, 210),
          path(
            "M 121 218 L 163 230 L 205 218 L 247 230 L 289 218",
            "none",
            P.gold,
            2,
          ),
          arrow(132, 153, 287, 153),
          txt(205, 133, "同样高度 · 同样可通", 15),
          traveller(277, 200),
        )
      : join(
          Array.from({ length: 5 }, (_, i) => ghost(100 + i * 42, 200, 42, 40)),
          line(106, 184, 304, 184, P.moss, 2, "5 5"),
          txt(213, 157, "固定砖槽", 16),
          traveller(58, 200),
        ),
  );
}
function journal(active) {
  return join(
    floor(),
    deck(208, 150, 34),
    deck(246, 115, 123),
    rect(285, 100, 20, 14, P.cream, P.teal),
    path(
      "M 255 54 Q 277 44 296 54 Q 317 44 339 54 V 95 Q 317 84 296 96 Q 276 86 255 96 Z",
      P.paper,
      P.teal,
      2,
    ),
    line(296, 56, 296, 94, P.moss, 2),
    active
      ? join(
          path(
            "M 263 78 L 274 58 L 284 78 L 305 66 L 324 78",
            "none",
            P.teal,
            2,
          ),
          [
            [263, 78],
            [274, 58],
            [284, 78],
            [305, 66],
            [324, 78],
          ].map(([x, y]) => star(x, y, 5)),
          txt(296, 34, "星图留在手账", 15),
        )
      : join(
          line(264, 64, 285, 64, P.moss, 2),
          line(306, 65, 328, 65, P.moss, 2),
          line(264, 76, 285, 76, P.moss, 2),
          txt(296, 34, "可选收藏台", 15),
        ),
    traveller(active ? 330 : 64, 200),
    arrow(98, 181, 184, 181),
    arrow(259, 181, 309, 181),
    txt(122, 139, "主路一直畅通", 15),
  );
}
function routeMechanism(active) {
  return join(
    banks(124, 282),
    path("M 80 216 V 222 H 291 V 216", "none", P.moss, 2),
    group(deck(0, 0, 158), `translate(124 200) rotate(${active ? 0 : -74})`),
    gear(102, 178, 22, active ? 35 : 0),
    circle(125, 202, 10, P.gold),
    line(114, 189, 125, 200, P.gold, 6),
    active
      ? join(
          latch(282, 214),
          traveller(226, 200),
          arrow(146, 148, 270, 148),
          txt(203, 121, "机关本身就是路", 16),
        )
      : join(
          traveller(47, 200),
          arcArrow(124, 199, 100, -65, -10),
          txt(274, 61, "一组预制件", 15),
          line(254, 72, 202, 96, P.moss, 2),
        ),
    txt(181, 240, "按砖格整体放置", 14),
  );
}
function rollingGate(active) {
  return join(
    floor(),
    rect(225, 95, 10, 105, P.teal, P.ink),
    rect(309, 95, 10, 105, P.teal, P.ink),
    rect(217, 89, 111, 15, P.cream, P.ink, 3),
    path("M 128 155 V 73 H 272 V 104", "none", P.ink, 3),
    circle(272, 73, 8, P.gold),
    rect(235, 107, 73, active ? 24 : 92, P.cream, P.teal),
    Array.from({ length: active ? 3 : 8 }, (_, i) =>
      line(237, 110 + i * 11, 306, 110 + i * 11, P.moss, 2),
    ),
    rect(235, 103, 73, 13, P.gold, P.ink, 5),
    line(129, 177, 129, 200, P.teal, 8),
    gear(129, 173, 24, active ? 40 : 0),
    line(128, 172, 147, 156, P.ink, 4),
    circle(147, 156, 5, P.gold),
    active
      ? join(
          arcArrow(129, 173, 37, -175, -40),
          arrow(342, 190, 342, 120),
          traveller(273, 200),
          txt(235, 42, "绳索带动卷轴", 16),
        )
      : join(traveller(62, 200), txt(252, 42, "矮门框＋卷帘", 16)),
  );
}

export default [
  {
    id: "M14-A",
    input: "保持环境安静",
    before: "未完成的水晶会退回",
    after: "水晶长成固定台阶",
    footer:
      "安静让水晶依次长成可踩的阶梯；完成部分固定，噪声只收回未完成部分。",
    alt: "左图未完成水晶位于上层岸边的空档，噪声使虚线标出的水晶收回；右图三根水晶长成逐级上升、带锁扣的实体台阶，角色走到高岸。",
    drawBefore: () => quietSteps(false),
    drawAfter: () => quietSteps(true),
  },
  {
    id: "M14-B",
    input: "降低声音并短暂保持",
    before: "声音拉乱绳索和桥板",
    after: "绳索平稳，桥板锁平",
    footer: "噪声让绳索抖动、桥板翘起；持续安静后，桥板逐片落平并锁住。",
    alt: "左图两岸之间的三块吊桥板角度凌乱，上方绳索呈波浪形；右图绳索稳定，三块桥板连成水平桥，两端锁扣闭合，角色可以步行通过。",
    drawBefore: () => quietRopes(false),
    drawAfter: () => quietRopes(true),
  },
  {
    id: "M15-A",
    input: "遮住距离传感器，再移开一次",
    before: "纸盾等待飞向角色",
    after: "护甲围住角色并倒数",
    footer: "移开手时触发一次；角色周围的护甲纸片逐段熄灭，结束前闪烁提醒。",
    alt: "左图角色停在尖刺前，纸盾留在旁边座台；右图角色身上出现圆形护甲，外圈六片纸片中三片已变淡，显示有限保护时间，角色正在通过尖刺。",
    drawBefore: () => armour(false),
    drawAfter: () => armour(true),
  },
  {
    id: "M15-B",
    input: "遮住距离传感器，再移开一次",
    before: "尖刺前放着一卷纸毯",
    after: "纸毯盖刺，边缘逐格收回",
    footer: "纸毯先铺满这段尖刺，再逐格卷回；露出的尖刺恢复危险。",
    alt: "左图卷轴未展开，前方一段尖刺无法直接行走；右图五格纸毯覆盖尖刺并成为可踩表面，角色站在纸毯上，末端金色纸格和向左箭头表示它将逐格收回。",
    drawBefore: () => carpet(false),
    drawAfter: () => carpet(true),
  },
  {
    id: "M16-A",
    input: "让环境光变亮，并短暂保持",
    before: "叶片竖起，明暗窗偏暗",
    after: "大叶片抬平成为落脚点",
    footer: "普通明亮环境即可；明暗窗显示输入，大叶片锁住后接到高岸。",
    alt: "左图植物茎顶端的长叶片竖起，茎上的明暗窗为暗色；右图普通亮光使窗口变金色，叶片展开成水平平台，末端卡扣锁在高岸，角色站在对岸。",
    drawBefore: () => leafPlatform(false),
    drawAfter: () => leafPlatform(true),
  },
  {
    id: "M16-B",
    input: "让环境光变亮，并短暂保持",
    before: "纸温室的屋顶合拢",
    after: "两侧屋顶展开成上层跳台",
    footer: "两三格宽的温室作为整体放置；屋顶向两侧展开，锁住后可站立。",
    alt: "左图纸温室有三角屋顶，角色在左侧较低地面；右图屋顶从两面墙上的铰链向外展开，形成带锁扣的长水平跳台，与右侧高岸同高。",
    drawBefore: () => greenhouse(false),
    drawAfter: () => greenhouse(true),
  },
  {
    id: "M17-A",
    input: "采样一次，再触控调配重",
    before: "气囊保留固定样本 P₀",
    after: "触控调平，让浮台停稳",
    footer: "气压样本保持不变；升降由触控配重控制，调平后停稳。",
    alt: "左图装着固定气压样本 P₀ 的气囊吊着低位浮台和配重，下方有触控配重滑杆；右图气囊中的 P₀ 没变，配重调整后浮台升到岸边刻度并停稳，角色到达高岸。没有举高手机的动作。",
    drawBefore: () => gasLift(false),
    drawAfter: () => gasLift(true),
  },
  {
    id: "M17-B",
    input: "采样一次，再触控调配重",
    before: "固定砝码与可调配重失衡",
    after: "天平调平，升降台停止",
    footer:
      "一次样本决定固定砝码；触控改变另一侧配重，差值驱动平台、平衡使它停下。",
    alt: "左图天平左盘是固定气压样本 P₀ 砝码，右盘是金色可调配重，横梁倾斜且升降台处于低位；右图触控调整后横梁水平，平台停在与高岸相同的高度。",
    drawBefore: () => balanceLift(false),
    drawAfter: () => balanceLift(true),
  },
  {
    id: "M18-A",
    input: "可选采样一次，也可手选星图",
    before: "缺口内保留相同砖槽",
    after: "星图改变桥纹，通行一致",
    footer:
      "不同样本只选择预制星图外观；砖槽和通行高度相同，无需前往特定地点。",
    alt: "左图列出两张预制星图，岸间是五格固定的虚线砖槽；右图选中的星图 B 点亮，五格砖槽填成水平短桥，金色星点纹路刻在桥砖上，角色走过。",
    drawBefore: () => starBridge(false),
    drawAfter: () => starBridge(true),
  },
  {
    id: "M18-B",
    input: "可选采样一次，也可手选星图",
    before: "收藏台位于可选支路",
    after: "手账收下星图，主路照常走",
    footer: "星图用于可选收藏；即使跳过采样，也能沿完整主路继续前进。",
    alt: "左右图的主路地面都完整且没有门。右上方支路有一本手账：左图空白，右图添入金色星图。角色可以在下方径直走过，也可以跳上支路收藏。",
    drawBefore: () => journal(false),
    drawAfter: () => journal(true),
  },
  {
    id: "M19-A",
    input: "完成这组机关要求的输入",
    before: "整组机关占据通路缺口",
    after: "机关的板面直接成为路",
    footer: "示例用齿轮与折板组成一组预制件；机关自己的活动板就是通路。",
    alt: "左图砖格缺口内是一组齿轮与竖起折板，下方短括线标出整体预制件；右图齿轮带动折板落平，板尾锁入对岸，角色直接踩着机关板面通过，不再需要第二扇高门。",
    drawBefore: () => routeMechanism(false),
    drawAfter: () => routeMechanism(true),
  },
  {
    id: "M19-B",
    input: "连接的机关驱动绞盘",
    before: "绞盘、绳索、卷帘可见",
    after: "绞盘卷起帘子，露出通道",
    footer: "需要封路时使用实体矮门框；沿绳索可以看见绞盘怎样把帘子卷起。",
    alt: "左图低实体门框内的纸帘挡路，左侧绞盘通过清晰绳索接到顶部卷轴；右图绞盘转动、帘子向上卷成短卷，门框内留出足够角色通过的净空。",
    drawBefore: () => rollingGate(false),
    drawAfter: () => rollingGate(true),
  },
];
