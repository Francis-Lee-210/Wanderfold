// Review-only storyboards. These do not change sensor or gameplay behavior.
import { mkdirSync, writeFileSync } from "node:fs";
import {
  P,
  escape,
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
  wave,
} from "./primitives.mjs";

const bank = (left = 100, right = 294, y = 200) =>
  join(terrain(10, y, left - 10, 46), terrain(right, y, 384 - right, 46));
const phone = (x, y, angle = 0, screen = "") =>
  group(
    join(
      rect(-76, -43, 152, 86, P.ink, P.ink, 12),
      rect(-66, -34, 127, 68, P.mist, "none", 5),
      line(68, -10, 68, 10, P.paper, 3),
      screen,
    ),
    `translate(${x} ${y}) rotate(${angle})`,
  );
function phoneAction(kind) {
  if (kind === "pitch")
    return join(
      txt(197, 36, "侧面看手机", 17),
      circle(72, 128, 22, P.cream),
      txt(72, 174, "你", 17),
      line(130, 151, 305, 151, P.moss, 3, "5 7"),
      line(130, 151, 298, 106, P.ink, 12),
      arrow(315, 174, 315, 89),
      txt(216, 207, "抬远端 ↑  /  压远端 ↓", 17),
    );
  if (kind === "heading")
    return join(
      phone(197, 138, -22),
      txt(197, 27, "N", 27),
      arrow(197, 90, 197, 44),
      arcArrow(197, 139, 107, -175, -85),
      txt(197, 235, "在水平面转向上方目标", 17),
    );
  if (kind === "sound" || kind === "blow")
    return join(
      phone(248, 137),
      circle(64, 126, 29, P.cream),
      path("M 79 117 Q 102 126 79 135", P.paper),
      wave(111, 126, 20),
      wave(111, 126, 34),
      txt(197, 39, kind === "sound" ? "喂！" : "呼——", 26),
      txt(
        197,
        235,
        kind === "sound" ? "正常音量，只发一声" : "朝麦克风轻吹一小口气",
        17,
      ),
    );
  if (kind === "camera")
    return join(
      rect(281, 55, 68, 99, P.red, P.ink, 4),
      path("M 234 105 L 280 62 M 234 144 L 280 149", "none", P.moss, 2),
      phone(
        154,
        149,
        0,
        join(
          rect(-47, -26, 77, 51, P.red, "none", 2),
          rect(-53, -30, 90, 59, "none", P.gold, 2),
        ),
      ),
      txt(197, 34, "用镜头取一块颜色", 22),
      txt(197, 235, "先允许任意颜色，不要求找物品", 16),
    );
  const rotate = kind === "rotate";
  return join(
    phone(197, 139, rotate ? -27 : 16),
    rotate ? arcArrow(197, 139, 109, -143, -58) : arrow(128, 48, 267, 85),
    txt(
      197,
      234,
      rotate ? "像转方向盘一样，小幅转动" : "向要移动的一侧倾斜",
      17,
    ),
  );
}
function clasp(x, y, closed = true) {
  return join(
    path(
      `M ${x - 13} ${y - 8} L ${x - 6} ${y + 9} L ${x + 6} ${y + 9} L ${x + 13} ${y - 8}`,
      P.teal,
      P.ink,
      2,
    ),
    poly(
      [
        [x - 9, y - 8],
        [x, y + (closed ? 3 : -22)],
        [x + 9, y - 8],
      ],
      P.gold,
      P.ink,
      2,
    ),
    line(x - 8, y + 11, x + 8, y + 11, P.moss, 2),
  );
}
function boatScene(docked) {
  const x = docked ? 276 : 144;
  return join(
    bank(78, 358),
    line(81, 227, 354, 227, P.moss, 2),
    [80, 350].flatMap((p) =>
      [0, 10].map((off) =>
        join(
          rect(p + off - 4, 192, 7, 30, P.teal, P.ink, 2),
          circle(p + off, 188, 7, P.gold),
        ),
      ),
    ),
    group(
      rect(-5, 108, 87, 99, "none", P.moss, 8),
      `translate(${x} 0)`,
      'stroke-dasharray="6 5"',
    ),
    group(
      join(
        poly(
          [
            [0, 201],
            [80, 201],
            [65, 224],
            [17, 224],
          ],
          P.teal,
        ),
        poly(
          [
            [0, 201],
            [40, 209],
            [80, 201],
          ],
          P.paper,
        ),
        deck(0, 196, 80),
        line(14, 196, docked ? 14 : 9, 172, P.ink, 3),
        poly(
          [
            [7, 173],
            [19, 173],
            [14, 163],
          ],
          P.gold,
        ),
        traveller(43, 196),
      ),
      `translate(${x} 0)`,
    ),
    docked
      ? join(clasp(356, 206), txt(197, 51, "抵岸扣住，倾斜也不漂走", 18))
      : join(arrow(179, 81, 274, 81), txt(197, 45, "绿色作用区跟着船走", 18)),
  );
}
function liftScene(upper) {
  const y = upper ? 90 : 205;
  return join(
    terrain(10, 205, 112, 40),
    terrain(282, 90, 102, 155),
    line(147, 50, 147, 220, P.ink, 5),
    line(266, 50, 266, 220, P.ink, 5),
    [81, 139, 197].map((p) => line(151, p, 262, p, P.moss, 2, "4 7")),
    rect(151, y - 64, 111, 77, "none", P.moss, 5),
    deck(147, y, 119),
    traveller(206, y),
    circle(143, y + 7, 6, P.gold),
    circle(270, y + 7, 6, P.gold),
    upper
      ? clasp(279, y + 12)
      : join(arrow(311, 193, 311, 127), txt(197, 32, "栏杆与轿厢同步升降", 18)),
  );
}
function foldScene(locked) {
  return join(
    bank(107, 293),
    traveller(64, 200),
    locked
      ? deck(107, 200, 186, P.red)
      : group(deck(107, 200, 186, P.red), "rotate(-82 107 206)"),
    circle(107, 204, 16, P.teal),
    circle(107, 204, 9, P.gold),
    clasp(294, 216, locked),
    locked
      ? txt(197, 55, "燕尾榫嵌入桥岸，金片压下", 18)
      : arcArrow(107, 203, 96, -79, -5),
  );
}
function compassScene(locked) {
  const cx = 197,
    cy = 134,
    r = 87;
  return join(
    terrain(10, 134, 96, 111),
    terrain(287, 134, 97, 111),
    circle(cx, cy, r, P.mist, P.teal),
    circle(cx, cy, r - 11, "none", P.moss, 2),
    path("M 153 56 Q 197 31 241 56", "none", P.gold, 6),
    group(
      deck(106, 128, 181, locked ? P.gold : P.red),
      locked ? "" : "rotate(-43 197 134)",
    ),
    group(
      poly(
        [
          [197, 58],
          [188, 130],
          [206, 130],
        ],
        P.gold,
        "none",
      ),
      locked ? "" : "rotate(-43 197 134)",
    ),
    [
      [197, 43, "N"],
      [288, 135, "E"],
      [197, 225, "S"],
      [106, 135, "W"],
    ].map(([x, y, l]) =>
      join(circle(x, y, 14, P.paper, P.moss, 1), txt(x, y + 6, l, 20)),
    ),
    clasp(83, 160, locked),
    clasp(311, 160, locked),
    traveller(locked ? 345 : 49, 134),
    txt(197, 18, "上方 N 就是目标", 19),
  );
}
function prismScene(locked) {
  return join(
    bank(159, 292),
    traveller(45, 200),
    poly(
      [
        [86, 200],
        [118, 72],
        [150, 200],
      ],
      P.teal,
    ),
    poly(
      [
        [118, 72],
        [118, 192],
        [150, 200],
      ],
      P.moss,
    ),
    circle(118, 104, 37, P.gold, P.ink, 2),
    circle(118, 104, 31, P.mist, P.ink, 2),
    group(
      join(
        poly(
          [
            [87, 104],
            [118, 76],
            [149, 104],
            [118, 132],
          ],
          P.sky,
          P.paper,
        ),
        line(99, 85, 137, 123, P.paper, 6),
      ),
      `rotate(${locked ? 0 : -24} 118 104)`,
    ),
    rect(109, 8, 18, 20, P.teal, P.ink, 3),
    arrow(118, 33, 118, 100),
    locked ? arrow(121, 104, 316, 104) : arrow(121, 101, 212, 40),
    poly(
      [
        [320, 80],
        [340, 103],
        [320, 127],
        [300, 103],
      ],
      locked ? P.gold : P.cream,
    ),
    line(320, 128, 320, 200, P.teal, 5),
    locked ? deck(159, 200, 157) : deck(280, 200, 36),
    rect(300, 198, 39, 17, P.teal, P.ink, 3),
    locked ? join(clasp(303, 210), arrow(267, 175, 177, 175)) : "",
  );
}
function birdScene(awake) {
  return join(
    terrain(10, 201, 374, 44),
    rect(144, 210, 104, 35, P.ink, "none"),
    deck(137, 200, 116),
    traveller(52, 200),
    rect(83, 139, 15, 32, P.teal, P.ink, 8),
    path("M 78 160 Q 90 184 105 160"),
    line(91, 179, 91, 200, P.teal, 3),
    group(
      join(
        poly(
          [
            [0, 11],
            [34, -34],
            [72, 10],
            [37, 45],
          ],
          P.sky,
        ),
        poly(
          [
            [30, 10],
            [65, -41],
            [69, 12],
          ],
          P.paper,
        ),
        poly(
          [
            [65, -3],
            [89, 5],
            [69, 12],
          ],
          P.gold,
        ),
        awake ? circle(62, 0, 3, P.ink, "none") : path("M 55 0 Q 60 5 66 0"),
      ),
      awake ? "translate(243 80) rotate(-15)" : "translate(151 153)",
    ),
    awake
      ? join(
          wave(101, 150, 21),
          arrow(238, 133, 293, 61),
          txt(197, 42, "听到一声，纸鸟醒来飞走", 18),
        )
      : join(
          txt(245, 105, "Z z", 22),
          txt(197, 41, "熟睡纸鸟堵住原有通路", 18),
        ),
  );
}
function windmillScene(active) {
  return join(
    bank(110, 293),
    traveller(51, 200),
    line(138, 201, 138, 115, P.teal, 8),
    group(
      [0, 90, 180, 270].map((a) =>
        group(
          poly(
            [
              [0, 0],
              [0, -44],
              [35, -20],
            ],
            a % 180 ? P.gold : P.paper,
          ),
          `rotate(${a})`,
        ),
      ),
      `translate(138 106) rotate(${active ? 40 : 0})`,
    ),
    circle(138, 106, 7, P.teal),
    path("M 139 150 H 313 V 199", "none", P.moss, 4),
    active ? deck(110, 200, 184) : deck(281, 200, 15),
    active ? arcArrow(138, 106, 60, -130, 70) : "",
  );
}
function cameraScene(printed) {
  return join(
    bank(136, 307),
    traveller(39, 200),
    rect(72, 107, 112, 76, P.paper, P.ink, 7),
    rect(87, 92, 38, 19, P.teal, P.ink, 3),
    circle(110, 139, 26, P.teal),
    circle(110, 139, 17, P.red, P.gold, 3),
    rect(145, 121, 22, 17, P.red, P.ink, 2),
    rect(158, 178, 31, 17, P.ink, "none"),
    printed
      ? join(
          deck(135, 200, 174, P.red),
          path("M 173 178 V 199 H 302", "none", P.red, 10),
          clasp(304, 211),
        )
      : join(rect(166, 180, 15, 21, P.red, "none"), arrow(227, 166, 275, 166)),
    txt(
      197,
      44,
      printed ? "颜色被印成纸带，接住两岸" : "先看真实取景，再确认这次取色",
      18,
    ),
  );
}

const concepts = [
  {
    id: "M01",
    title: "摇摆渡船与双柱泊位",
    kind: "tilt",
    labels: ["左右倾斜手机", "作用区随船同行", "靠岸扣住，放心下船"],
    draw: boatScene,
    note: "离泊建议：重新登船 → 回到中立 → 明确向另一岸倾斜；两岸各有一对泊位构件。",
  },
  {
    id: "M02",
    title: "前后倾斜的纸电梯",
    kind: "pitch",
    labels: [
      "抬高 / 压低手机远端",
      "轿厢随动作上升 / 下降",
      "中立停稳，到层卡住",
    ],
    draw: liftScene,
    note: "这是你提出的新方向；动作映射、轿厢触发区与离层方式仍作为设计建议，尚未替换风场。",
  },
  {
    id: "M04",
    title: "带燕尾榫的折桥",
    kind: "tilt",
    labels: ["向折桥放下的方向倾斜", "铰链带板子倒下", "小金属包角扣入接槽"],
    draw: foldScene,
    note: "保留已经接受的放平后锁定规则；压片嵌在桥体上，用小幅回弹和扣合声表达完成。",
  },
  {
    id: "M05",
    title: "给指南针字母留出空间",
    kind: "heading",
    labels: ["手机转向圆环上方 N", "指针与桥板保持垂直", "锁扣下移到圆环之外"],
    draw: compassScene,
    note: "本轮按 N 在上、W 在左、E 在右理解；多目标方向关卡的圆环规则另议，不能只换顶部字母。",
  },
  {
    id: "M07",
    title: "折纸镜架与受光桥",
    kind: "rotate",
    labels: ["小幅相对旋转手机", "镜面与光束立即跟随", "接收器亮起，短桥展开"],
    draw: prismScene,
    note: "使用相对旋转，不查东南西北；半透明纸片、细金边与清晰单束光是美术方向，非最终素材。",
  },
  {
    id: "M09-A",
    title: "声音候选 A · 唤醒纸鸟",
    kind: "sound",
    labels: [
      "发出一声普通音量短音",
      "纸鸟挡路，大麦克风可见",
      "鸟醒来飞走，原路露出",
    ],
    draw: birdScene,
    note: "建议优先尝试：声音叫醒动物的因果更直接；噪声阈值与实际舒适度仍需真机验证。",
  },
  {
    id: "M09-B",
    title: "声音候选 B · 吹转纸风车",
    kind: "blow",
    labels: ["朝手机麦克风轻吹", "纸风车连着桥的卷轴", "风车转动，把短桥送出"],
    draw: windmillScene,
    note: "麦克风测的是声音，并不测风；不能承诺只识别吹气。此候选的输入可靠性要先验证。",
  },
  {
    id: "M12",
    title: "相机候选 · 拍立得纸桥",
    kind: "camera",
    labels: [
      "取景框对准现实颜色",
      "镜头采色，纸相机开始印",
      "纸带展开成同色通路",
    ],
    draw: cameraScene,
    note: "初次任意颜色都能过；后续是否保留配色谜题待讨论，不以找特定现实物品作为主线条件。",
  },
];
const root = new URL(
  "../../docs/assets/mechanism-review/round-two/",
  import.meta.url,
);
mkdirSync(root, { recursive: true });
const manifest = [];
function captionLines(value) {
  const lines = [];
  let current = "",
    width = 0;
  for (const char of value) {
    const units = char.codePointAt(0) > 255 ? 2 : 1;
    if (width + units > 138) {
      lines.push(current);
      current = "";
      width = 0;
    }
    current += char;
    width += units;
  }
  if (current) lines.push(current);
  if (lines.length > 2) throw new Error("Shorten storyboard note.");
  return lines;
}
for (const item of concepts) {
  const descriptions = [
    () => phoneAction(item.kind),
    () => item.draw(false),
    () => item.draw(true),
  ];
  const alt = `${item.title}。${item.labels.join(" → ")}。${item.note}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1260" height="500" viewBox="0 0 1260 500" role="img" aria-labelledby="title desc"><title id="title">${escape(item.title)}</title><desc id="desc">${escape(alt)}</desc><style>text{font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;font-weight:500}</style>${rect(0, 0, 1260, 500, P.paper, "none")}${txt(24, 35, `${item.id} · ${item.title} · 第二轮设计示意`, 23, "start")}${descriptions.map((draw, i) => join(rect(18 + 414 * i, 67, 396, 344, i === 2 ? "#edf2e8" : "#eee9f2", P.moss, 8), txt(36 + 414 * i, 97, `${i + 1}  ${item.labels[i]}`, 18, "start"), group(draw(), `translate(${19 + 414 * i} 119)`))).join("")}${captionLines(
    item.note,
  )
    .map((value, i) => txt(24, 445 + i * 25, value, 17, "start"))
    .join("")}</svg>\n`;
  if (/NaN|undefined|<script|<foreignObject/.test(svg))
    throw new Error(`Invalid ${item.id}`);
  writeFileSync(new URL(`${item.id}.svg`, root), svg);
  manifest.push({
    id: item.id,
    title: item.title,
    labels: item.labels,
    note: item.note,
    alt,
    file: `round-two/${item.id}.svg`,
  });
}
writeFileSync(
  new URL("../round-two-sketches.js", root),
  `window.SWAYBOUND_ROUND_TWO_SKETCHES = ${JSON.stringify(manifest, null, 2)};\n`,
);
console.log(`Generated ${concepts.length} second-round storyboards.`);
