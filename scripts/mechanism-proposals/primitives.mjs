// Shared, editable paper-theatre drawing vocabulary. Coordinates are SVG units.
export const P = {
  ink: "#23474a",
  teal: "#17575d",
  paper: "#fffdf7",
  cream: "#f2ecdf",
  mist: "#e3eee7",
  sky: "#ac9dc5",
  gold: "#f1cc66",
  moss: "#789f86",
  red: "#b75f69",
};
export const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c],
  );
export const join = (...values) =>
  values.flat(Infinity).filter(Boolean).join("");
export const rect = (x, y, w, h, fill = P.cream, stroke = P.ink, rx = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
export const line = (x1, y1, x2, y2, color = P.ink, width = 3, dash = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
export const path = (d, fill = "none", stroke = P.ink, width = 3) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const circle = (cx, cy, r, fill = P.paper, stroke = P.ink, width = 3) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
export const poly = (points, fill = P.teal, stroke = P.ink, width = 2) =>
  `<polygon points="${Array.isArray(points) ? points.map((p) => (Array.isArray(p) ? p.join(",") : p)).join(" ") : points}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"/>`;
export const txt = (x, y, value, size = 16, anchor = "middle", color = P.ink) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${color}">${escape(value)}</text>`;
export const group = (content, transform = "", attrs = "") =>
  `<g${transform ? ` transform="${transform}"` : ""}${attrs ? ` ${attrs}` : ""}>${Array.isArray(content) ? join(content) : content}</g>`;
export function arrow(x1, y1, x2, y2, color = P.gold) {
  const angle = Math.atan2(y2 - y1, x2 - x1),
    length = 10,
    half = 5;
  const bx = x2 - length * Math.cos(angle),
    by = y2 - length * Math.sin(angle);
  return join(
    line(x1, y1, bx, by, color, 4),
    poly(
      [
        [x2, y2],
        [bx + half * Math.sin(angle), by - half * Math.cos(angle)],
        [bx - half * Math.sin(angle), by + half * Math.cos(angle)],
      ],
      color,
      color,
      1,
    ),
  );
}
export function arcArrow(cx, cy, r, startDeg, endDeg, color = P.gold) {
  const start = (startDeg * Math.PI) / 180,
    end = (endDeg * Math.PI) / 180;
  const sweep = endDeg > startDeg ? 1 : 0;
  const x = cx + Math.cos(end) * r,
    y = cy + Math.sin(end) * r;
  const direction = end + (sweep ? Math.PI / 2 : -Math.PI / 2);
  return join(
    path(
      `M ${cx + Math.cos(start) * r} ${cy + Math.sin(start) * r} A ${r} ${r} 0 ${Math.abs(endDeg - startDeg) > 180 ? 1 : 0} ${sweep} ${x} ${y}`,
      "none",
      color,
      4,
    ),
    arrow(
      x - Math.cos(direction) * 12,
      y - Math.sin(direction) * 12,
      x,
      y,
      color,
    ),
  );
}
export function terrain(x, y, w, h = 48) {
  const folds = [];
  for (let row = y + 10; row < y + h; row += 32) {
    const bottom = Math.min(row + 32, y + h);
    for (let col = x; col < x + w; col += 40) {
      const right = Math.min(col + 40, x + w);
      folds.push(
        poly(
          [
            [col, bottom],
            [(col + right) / 2, row],
            [right, bottom],
          ],
          "#d8cbb5",
          "none",
          0,
        ),
      );
    }
  }
  return join(
    rect(x, y, w, h, P.cream, P.ink),
    folds,
    rect(x, y, w, 8, P.teal, "none"),
  );
}
export const deck = (x, y, w, color = P.teal) =>
  join(
    rect(x, y, w, 12, color, P.ink, 2),
    line(x + 4, y + 3, x + w - 4, y + 3, P.mist, 2),
    rect(x, y, 5, 12, P.gold, "none"),
    rect(x + w - 5, y, 5, 12, P.gold, "none"),
  );
// Traveller anchor is the centre of the feet. Latch anchor is its body centre.
export const traveller = (x, y) =>
  group(
    join(
      line(-5, -5, -7, 0, P.ink, 3),
      line(5, -5, 7, 0, P.ink, 3),
      poly(
        [
          [-2, -31],
          [-14, -5],
          [12, -5],
          [5, -31],
        ],
        P.teal,
      ),
      poly(
        [
          [-2, -31],
          [-5, -6],
          [12, -5],
          [5, -31],
        ],
        P.cream,
        "none",
        0,
      ),
      poly(
        [
          [-9, -40],
          [1, -46],
          [10, -37],
          [1, -29],
        ],
        P.paper,
        "none",
        0,
      ),
      line(13, -22, 16, -11, P.gold, 3),
    ),
    `translate(${x} ${y})`,
  );
export const latch = (x, y, closed = true) =>
  group(
    join(
      path(
        closed
          ? "M -5 -5 V -11 Q 0 -18 5 -11 V -5"
          : "M -5 -5 V -11 Q 0 -18 5 -11",
        "none",
        P.ink,
        3,
      ),
      rect(-9, -6, 18, 14, closed ? P.gold : P.paper, P.ink, 3),
      closed ? circle(0, 0, 2, P.ink, "none", 0) : "",
    ),
    `translate(${x} ${y})`,
  );
export const ghost = (x, y, w, h) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${P.paper}" fill-opacity=".28" stroke="${P.moss}" stroke-width="2" stroke-dasharray="6 6"/>`;
export const wave = (x, y, r, color = P.teal) =>
  path(
    `M ${x + r * 0.6} ${y - r * 0.8} Q ${x + r * 1.3} ${y} ${x + r * 0.6} ${y + r * 0.8}`,
    "none",
    color,
    3,
  );
export function gear(cx, cy, r, rotation = 0) {
  const points = Array.from({ length: 48 }, (_, index) => {
    const a = (((index * 360) / 48 + rotation) * Math.PI) / 180;
    const radius = index % 4 < 2 ? r : r * 0.81;
    return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];
  });
  return join(
    poly(points, P.gold, P.ink, 2),
    circle(cx, cy, r * 0.55, P.cream, P.ink, 2),
    circle(cx, cy, 4, P.ink, "none", 0),
  );
}
export const flag = (x, y, label = "N") =>
  join(
    line(x, y, x, y - 44, P.ink, 3),
    poly(
      [
        [x, y - 44],
        [x + 32, y - 39],
        [x + 29, y - 18],
        [x, y - 20],
      ],
      P.gold,
    ),
    txt(x + 14, y - 27, label, 14),
  );
