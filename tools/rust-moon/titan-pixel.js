// The Mesa Titan drawn as our own pixel art (owner, after v0.43.0: the
// traced painting "looks horrible"; draw our own pixelated Titan inspired
// by the Nano Banana design instead of copying it). Three takes, each with
// its own outline:
//   A "Brute"   chunky and bold: thick limbs, four big back plates, a round
//               skull, heavy fists, a thick outline, three flat tones.
//   B "Stalker" lean and sharp: thin limbs, seven long curved spikes, a long
//               skull with a crest and fangs, blades at the elbows, dithered.
//   C "Warlord" armoured: angular slabs, square shoulder guards, a helmet
//               with a visor slit and horns, iron bands, lava cracks.
// Every take uses the same joints as the fight (tools/rust-moon/
// stalker-pieces.js, in game pixels: the picture's pixels x 0.105), so the
// fight works unchanged with any of them.
//
// Shapes are in game pixels. Each is painted with flat tones lit from the
// upper left: a lit rim on the side facing the light, a shadow rim on the
// other, a dark line where it meets the shape under it, and a dark outline
// round each piece.

const S = 0.105;
const P = (x, y) => [x * S, y * S]; // (a place given in the picture's pixels)
// Joints (game pixels).
export const J = {
  head: P(290, 330), eye: P(212, 306), jaw: P(250, 418), mouth: P(170, 400),
  torso: P(470, 760), heart: P(392, 476),
  shF: P(306, 448), elF: P(258, 600), haF: P(172, 846),
  shB: P(596, 418), elB: P(702, 548), haB: P(648, 892),
  hipF: P(400, 770), hipB: P(540, 770),
  crysF: [[P(96, 818), P(138, 836)], [P(92, 852), P(136, 856)], [P(100, 888), P(140, 876)]],
  crysB: [[P(634, 846), P(606, 944)], [P(664, 862), P(638, 962)], [P(694, 874), P(672, 964)]],
};

// ---- shape helpers (all return a list of points) ----
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// A tapered limb from a to b, w0 wide at a and w1 at b.
export function limb(a, b, w0, w1, bulge = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l, ny = dx / l;
  const pts = [];
  const n = 6;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const w = (w0 + (w1 - w0) * t) / 2 + Math.sin(t * Math.PI) * bulge;
    pts.push([a[0] + dx * t + nx * w, a[1] + dy * t + ny * w]);
  }
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    const w = (w0 + (w1 - w0) * t) / 2 + Math.sin(t * Math.PI) * bulge;
    pts.push([a[0] + dx * t - nx * w, a[1] + dy * t - ny * w]);
  }
  return pts;
}
export function circ(c, rx, ry = rx, n = 14, rot = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return [c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot)];
  });
}
// A spike from a base (b0..b1) to its tip, bowed to one side.
export function spike(b0, b1, tip, bow = 0) {
  const m = lerp(b0, b1, 0.5);
  const dx = tip[0] - m[0], dy = tip[1] - m[1];
  const l = Math.hypot(dx, dy) || 1;
  const side = [(-dy / l) * bow, (dx / l) * bow];
  const c0 = lerp(b0, tip, 0.55), c1 = lerp(b1, tip, 0.55);
  return [b0, [c0[0] + side[0], c0[1] + side[1]], tip, [c1[0] + side[0] * 0.6, c1[1] + side[1] * 0.6], b1];
}
// Points along an arc round a centre (for back plates).
const arcPt = (c, r, a) => [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
const chamfer = (x0, y0, x1, y1, c) => [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
const move = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);

// Plates overlapping like shingles along a path (from its neck over its
// back), each standing up from the path and trailing back to a point; the
// ones nearer its head lie on top.
const BACK = [[26, 28], [31, 18], [40, 11], [51, 9], [62, 12], [71, 19], [78, 28], [81, 37]];
function along(path, t) {
  const seg = path.length - 1;
  const f = Math.max(0, Math.min(seg - 1e-6, t * seg));
  const i = Math.floor(f);
  const p = lerp(path[i], path[i + 1], f - i);
  const d = [path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]];
  const l = Math.hypot(...d) || 1;
  return { p, t: [d[0] / l, d[1] / l], n: [d[1] / l, -d[0] / l] };
}
function shingles(n, { h = 7, spike: sp = 0.7, inset = 2.5, tone = -0.2, m = 'stone', path = BACK, from = 0, to = 1 } = {}) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const a = along(path, from + ((to - from) * i) / n);
    const b = along(path, from + ((to - from) * (i + 1.25)) / n);
    const hh = h * (0.75 + 0.25 * Math.sin(((i + 0.5) / n) * Math.PI));
    const base0 = [a.p[0] - a.n[0] * inset, a.p[1] - a.n[1] * inset];
    const base1 = [b.p[0] - b.n[0] * inset, b.p[1] - b.n[1] * inset];
    const top0 = [a.p[0] + a.n[0] * hh * 0.7, a.p[1] + a.n[1] * hh * 0.7];
    const tip = [b.p[0] + b.n[0] * hh + b.t[0] * hh * sp, b.p[1] + b.n[1] * hh + b.t[1] * hh * sp];
    const mid = lerp(top0, tip, 0.5);
    const notch = [b.p[0] + b.n[0] * hh * 0.35, b.p[1] + b.n[1] * hh * 0.35];
    out.push(SH([base0, top0, [mid[0] + a.n[0] * 1, mid[1] + a.n[1] * 1], tip, notch, base1], m, tone + (i % 2) * 0.15));
  }
  return out;
}

// The body all three share (each dresses it its own way): a hunched
// machine ribcage, a crest of plates along its spine, a chest plate with
// the glowing seam, a big guard on its far shoulder, a machine waist and a
// belt of rock at its hips.
function body(o) {
  const v = o.slim || 0; // (narrower for the stalker)
  const list = [
    SH([[29, 31], [37, 21], [52, 16], [67, 20], [76, 31], [73, 45], [64, 57], [56, 66], [46, 67], [39, 58], [32, 46]], 'mech', 0.55),
    SH(limb([31, 27], [74, 31], 3.4, 3.4, -1.5), 'mech', 0.1),
  ];
  for (let i = 0; i < 5; i++) {
    const y = 30 + i * 5;
    list.push(SH(limb([36 + i * 1.5, y], [64 - i * 2, y + 2 + i * 0.6], 1.7 - v * 0.3, 1.4, 0.6), 'mech', -0.25));
  }
  list.push(...o.crest);
  list.push(SH(limb([44 + v, 58], [50, 72], 8 - v * 2, 6.5 - v), 'mech', 0.15));
  for (let i = 0; i < 3; i++) list.push(SH(limb([44.5 + v + i * 1.4, 60 + i * 3.8], [53 - v * 0.6 - i * 0.6, 61 + i * 3.8], 2.4, 2.2), 'mech', -0.2, { round: 0.7 }));
  list.push(...o.chest, ...o.shoulder, ...o.belt);
  return list;
}

// ---- the three takes ----
// Each returns { pal, style, pieces: { name: [shape] } }; a shape is
// { pts, m: material, t: tone offset (lighter < 0 < darker), flat: true for
// lamps, line: false to leave out its edge line }.
const SH = (pts, m = 'stone', t = 0, o = {}) => ({ pts, m, t, ...o });

// Grow a shape about its middle (thicker limbs for the brute).
const grow = (pts, f) => {
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  return pts.map(([x, y]) => [cx + (x - cx) * f, cy + (y - cy) * f]);
};
// One design drawn three ways. kind: 'brute', 'stalker' or 'warlord'.
// (Drawn in the picture's pixels, P(): following the forms of the design
// the owner picked, each one redrawn as our own clean shape.)
function design(kind, stage = 0) {
  const brute = kind === 'brute', war = kind === 'warlord';
  const F = brute ? 1.16 : 1; // (how much thicker its limbs are)
  const Q = (pts, f = 1) => grow(pts.map(([x, y]) => P(x, y)), f);
  const pieces = {};
  // ---- its head ----
  if (war) {
    pieces.head = [
      SH(Q([[130, 250], [270, 215], [318, 260], [318, 360], [270, 400], [150, 400], [108, 350], [108, 290]]), 'iron', 0.1, { round: 1.4 }),
      SH(spike(P(262, 228), P(300, 246), P(345, 128), -1.2), 'stone', -0.2),
      SH(spike(P(150, 240), P(196, 228), P(118, 150), 1.2), 'stone', -0.1),
      SH(Q([[80, 312], [115, 290], [115, 380], [86, 365]]), 'iron', 0.35),
      SH(Q([[96, 296], [250, 296], [250, 318], [96, 320]]), 'dark', 0, { flat: true }),
      SH(Q([[124, 301], [236, 300], [236, 312], [124, 314]]), 'eye', 0, { flat: true }),
      SH(Q([[100, 396], [266, 396], [266, 428], [104, 426]]), 'maw', 0, { flat: true }),
      SH(Q([[104, 420], [262, 420], [250, 470], [138, 476], [106, 448]]), 'stone', 0.4),
      ...[0, 1, 2, 3].map((i) => SH(spike(P(116 + i * 36, 396), P(136 + i * 36, 396), P(126 + i * 36, 436)), 'bone', 0)),
      ...[0, 1, 2].map((i) => SH(spike(P(134 + i * 36, 422), P(152 + i * 36, 422), P(143 + i * 36, 392)), 'bone', 0.3)),
      ...[0, 1].map((i) => SH(circ(P(150 + i * 80, 262), 0.7), 'bone', 0.2, { line: false })),
    ];
    pieces.brow = [SH(Q([[96, 268], [262, 258], [292, 288], [260, 300], [100, 302]]), 'iron', -0.4)];
  } else {
    pieces.head = [
      SH(Q([[140, 255], [185, 215], [240, 190], [292, 222], [310, 300], [300, 370], [250, 395], [175, 380], [120, 340], [110, 300]], brute ? 1.06 : 1), 'stone', 0.15),
      ...(brute ? [] : [
        SH(Q([[185, 222], [205, 175], [212, 128], [238, 170], [246, 205]]), 'stone', -0.1),
        SH(Q([[236, 200], [262, 160], [290, 140], [286, 188], [272, 220]]), 'stone', 0),
      ]),
      SH(Q([[95, 318], [135, 290], [215, 320], [232, 368], [160, 392], [102, 365]], brute ? 1.08 : 1), 'stone', -0.05),
      SH(Q([[250, 330], [300, 310], [318, 360], [292, 405], [255, 400]]), 'stone', 0.55),
      // a deep socket and a burning eye
      SH(circ(J.eye, 3.1, 1.8, 12, -0.3), 'dark', 0, { flat: true }),
      SH(circ(J.eye, 2.3, 1.05, 12, -0.3), 'eye', 0, { flat: true }),
      // its maw hangs open: a glowing throat behind long interlocking fangs
      SH(Q([[98, 374], [236, 374], [248, 420], [104, 418]]), 'maw', 0, { flat: true }),
      ...[[104, 124], [138, 158], [172, 192], [206, 226]].map(([a0, a1], i) => SH(spike(P(a0, 372), P(a1, 372), P((a0 + a1) / 2 - 3, 418 + (i % 2) * 14), -0.2), 'bone', 0)),
      ...(brute ? [
        // great horns curving back off its brow
        SH(spike(P(200, 228), P(250, 212), P(330, 150), -2.5), 'bone', 0.2),
        SH(spike(P(150, 262), P(188, 244), P(170, 170), 1.8), 'bone', 0.4),
      ] : []),
    ];
    pieces.brow = [SH(Q([[105, 300], [150, 262], [235, 255], [282, 288], [240, 300], [175, 296], [112, 322]], brute ? 1.08 : 1), 'stone', -0.4)];
    // its lower jaw (it drops open, turning at the hinge, JAW)
    pieces.jaw = [
      SH(Q([[108, 412], [228, 412], [262, 432], [228, 474], [150, 478], [114, 442]], brute ? 1.12 : 1), 'stone', 0.45),
      ...[[120, 138], [156, 174], [192, 210], [226, 242]].map(([a0, a1], i) => SH(spike(P(a0, 418), P(a1, 418), P((a0 + a1) / 2 + 2, 384 - (i % 2) * 10), 0.2), 'bone', 0.3)),
    ];
  }
  // ---- the crest along its spine ----
  const inner = [[270, 300], [330, 248], [400, 222], [470, 215], [545, 225], [610, 258], [650, 310], [672, 370]];
  const crest = [];
  if (brute) {
    // four big rounded slabs
    const v = [[262, 235], [372, 128], [500, 100], [612, 150], [690, 300]];
    const top = [[[300, 150], [345, 110]], [[408, 82], [468, 72]], [[548, 84], [600, 108]], [[664, 178], [700, 236]]];
    const inn = [[270, 300], [400, 222], [545, 225], [650, 310], [672, 380]];
    for (let i = 3; i >= 0; i--) {
      const m = lerp(top[i][0], top[i][1], 0.5);
      crest.push(SH(spike(P(m[0] - 22, m[1] + 14), P(m[0] + 22, m[1] + 14), P(m[0] - 10, m[1] - 70), -1.5), 'bone', 0.3));
      crest.push(SH(Q([inn[i], v[i], top[i][0], top[i][1], v[i + 1], inn[i + 1]]), 'stone', -0.25 + (i % 2) * 0.15, { round: 3 }));
    }
  } else if (war) {
    // basalt slabs, each with a horn
    const v = [[262, 240], [350, 150], [450, 118], [550, 128], [636, 180], [690, 300]];
    for (let i = 4; i >= 0; i--) {
      const a0 = v[i], a1 = v[i + 1];
      const tipX = (a0[0] + a1[0]) / 2 - 20, tipY = Math.min(a0[1], a1[1]) - 70;
      crest.push(SH(spike(P(a0[0] + 15, a0[1] + 10), P(a1[0] - 15, a1[1] + 10), P(tipX, tipY), -1), 'stone', -0.3));
      crest.push(SH(Q([[inner[i + 1][0] - 20, inner[i + 1][1]], a0, [a0[0] + 30, a0[1] - 22], [a1[0] - 26, a1[1] - 22], a1, [inner[i + 2] ? inner[i + 2][0] - 20 : a1[0], (inner[i + 2] || a1)[1]]]), 'stone', -0.1 + (i % 2) * 0.15, { round: 1.4 }));
    }
  } else {
    // six big plates, each rising to a point that leans forward
    const valleys = [[262, 238], [322, 178], [404, 138], [486, 128], [562, 146], [632, 186], [676, 250], [700, 318]];
    const peaks = [[240, 118], [326, 56], [416, 26], [506, 30], [604, 58], [690, 112], [742, 222]];
    for (let i = peaks.length - 1; i >= 0; i--) {
      const sh = [inner[i], valleys[i], lerp(valleys[i], peaks[i], 0.55), peaks[i], [valleys[i + 1][0] - 6, valleys[i + 1][1] - 18], valleys[i + 1], inner[i + 1]];
      crest.push(SH(Q(sh.map((q) => [q[0], q[1]])), 'stone', -0.25 + (i % 2) * 0.18, { round: 2 }));
    }
  }
  // ---- its body ----
  pieces.torso = [
    SH(Q([[255, 270], [330, 225], [520, 215], [640, 280], [655, 420], [612, 560], [560, 650], [470, 668], [420, 612], [360, 560], [325, 470], [292, 400], [262, 330]]), 'mech', 1.0),
    ...[[[330, 255], [268, 340]], [[388, 245], [318, 360]], [[448, 242], [392, 350]], [[510, 250], [470, 330]], [[570, 270], [548, 350]]].map(([a0, a1]) => SH(limb(P(...a0), P(...a1), 1.6, 1.3, 0.5), 'mech', 0.45)),
    SH(limb(P(330, 300), P(590, 260), 1.1, 1.1, -1.2), 'mech', -0.35),
    SH(limb(P(350, 420), P(600, 420), 1, 1, 1), 'mech', -0.2),
    ...crest,
    SH(Q([[262, 335], [318, 300], [360, 330], [356, 405], [300, 428], [268, 398]], F), war ? 'iron' : 'stone', 0.1),
    SH(Q([[338, 392], [392, 342], [470, 330], [528, 352], [566, 420], [562, 482], [522, 522], [448, 540], [396, 530], [358, 488], [342, 440]], brute ? 1.08 : 1), 'stone', 0.1),
    ...(war ? [SH(Q([[336, 430], [568, 425], [568, 446], [338, 452]]), 'iron', 0.1, { round: 0.6 }), ...[0, 1, 2].map((i) => SH(circ(P(370 + i * 80, 438), 0.7), 'bone', 0.3, { line: false }))] : []),
    SH(war
      ? Q([[388, 360], [402, 356], [396, 400], [414, 425], [392, 475], [408, 522], [394, 526], [380, 478], [400, 425], [384, 400]])
      : Q([[378, 410], [398, 402], [420, 470], [408, 520], [390, 524], [400, 470]]), 'glow', 0, { flat: true }),
    ...[0, 1, 2].map((i) => SH(Q([[425 + i * 12, 545 + i * 30], [560 - i * 12, 520 + i * 28], [568 - i * 12, 540 + i * 28], [432 + i * 12, 566 + i * 30]]), 'stone', 0.3, { round: 0.9 })),
    SH(Q([[468, 262], [530, 222], [612, 236], [654, 296], [642, 372], [598, 412], [538, 402], [498, 360], [478, 306]], brute ? 1.12 : 1), war ? 'iron' : 'stone', -0.05, { round: 2.2 }),
    ...(war ? [SH(Q([[480, 300], [650, 300], [648, 318], [482, 320]]), 'iron', 0.7, { round: 0.5 }), ...[0, 1, 2].map((i) => SH(spike(P(510 + i * 50, 232), P(540 + i * 50, 232), P(512 + i * 56, 160), -0.4), 'iron', -0.2))]
      : brute ? [0, 1, 2].map((i) => SH(spike(P(520 + i * 46, 232 + i * 8), P(556 + i * 46, 236 + i * 12), P(540 + i * 62, 150 + i * 14), -1), 'bone', 0.2)) : [SH(spike(P(600, 240), P(650, 290), P(720, 210), 0.9), 'stone', -0.1), SH(spike(P(640, 340), P(645, 400), P(700, 400), -0.4), 'stone', 0.15)]),
    SH(limb(P(470, 600), P(490, 690), 8.2, 7), 'mech', 0.3),
    ...[0, 1, 2].map((i) => SH(chamfer(...P(432 + i * 6, 598 + i * 26), ...P(528 - i * 6, 618 + i * 26), 0.9), 'mech', -0.25)),
    SH(Q([[405, 660], [560, 645], [585, 705], [545, 790], [452, 806], [405, 765], [392, 700]], F), war ? 'iron' : 'stone', 0.15, { round: 2 }),
  ];
  // its body as it breaks: stage 2, seams of fire opened across it; stage
  // 3, slabs broken off its back and shoulder, the fire inside showing
  if (stage >= 1) {
    const seams = [[[340, 420], [420, 470], [500, 440]], [[520, 280], [580, 330], [630, 320]], [[380, 150], [430, 200], [470, 190]], [[560, 160], [600, 210]], [[420, 690], [480, 720], [540, 700]]];
    for (const line of seams) for (let i = 0; i < line.length - 1; i++) pieces.torso.push(SH(limb(P(...line[i]), P(...line[i + 1]), 1.3, 1.1), 'maw', 0, { flat: true, line: false }));
  }
  if (stage >= 2) {
    const hole = (cx, cy, r) => {
      const pts = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, f = i % 2 ? 0.62 : 1;
        pts.push([cx + Math.cos(a) * r * f, cy + Math.sin(a) * r * f * 0.85]);
      }
      return Q(pts);
    };
    pieces.torso.push(SH(hole(430, 130, 48), 'dark', 0, { flat: true }), SH(hole(430, 132, 34), 'maw', 0, { flat: true }));
    pieces.torso.push(SH(hole(600, 330, 42), 'dark', 0, { flat: true }), SH(hole(600, 332, 28), 'maw', 0, { flat: true }));
    pieces.torso.push(SH(hole(500, 470, 26), 'dark', 0, { flat: true }), SH(hole(500, 472, 16), 'maw', 0, { flat: true }));
  }
  // ---- legs ----
  const band = (a, b, t, w) => SH(limb(lerp(a, b, t), lerp(a, b, t + 0.12), w, w), 'iron', 0.2, { round: 0.8 });
  pieces.legF = [
    SH(circ(J.hipF, 2.8), 'mech', 0.3),
    SH(Q([[385, 718], [455, 735], [445, 805], [385, 885], [322, 925], [292, 900], [322, 830]], F), 'stone', 0, { round: 2 }),
    ...(war ? [band(P(430, 760), P(320, 890), 0.4, 8.6)] : []),
    SH(circ(P(302, 918), 2.6), 'mech', 0.1),
    SH(Q([[248, 905], [335, 895], [345, 960], [330, 1030], [212, 1030], [222, 960]], F), 'stone', 0.2, { round: 1.8 }),
    SH(Q([[255, 890], [300, 880], [320, 905], [278, 930], [245, 925]], F), war ? 'iron' : 'stone', -0.2),
    SH(spike(P(262, 892), P(300, 884), P(238, 838), -0.8), war ? 'iron' : brute ? 'bone' : 'stone', -0.25),
  ];
  pieces.legB = [
    SH(circ(J.hipB, 2.6), 'mech', 0.4),
    SH(Q([[478, 728], [582, 718], [602, 800], [592, 862], [542, 882], [500, 822]], F), 'stone', 0.3, { round: 2 }),
    ...(war ? [band(P(530, 740), P(570, 860), 0.45, 8.4)] : []),
    SH(circ(P(562, 878), 2.4), 'mech', 0.3),
    SH(Q([[528, 872], [606, 862], [632, 950], [648, 1030], [540, 1030], [526, 950]], F), 'stone', 0.45, { round: 1.8 }),
    SH(spike(P(548, 868), P(584, 862), P(592, 806), 0.6), war ? 'iron' : brute ? 'bone' : 'stone', 0.1),
  ];
  // ---- arms ----
  const upper = (sh, el, t) => [
    SH(limb(sh, el, 3.6 * F, 3 * F), 'mech', t - 0.1),
    ...[0.3, 0.55].map((u) => SH(limb(lerp(sh, el, u), lerp(sh, el, u + 0.08), 4.1 * F, 3.9 * F), 'mech', t + 0.4)),
    SH(circ(sh, 2.5 * F), 'mech', t + 0.2),
    SH(circ(el, 2.3 * F), 'mech', t + 0.4),
  ];
  pieces.upperF = upper(J.shF, J.elF, 0);
  pieces.upperB = upper(J.shB, J.elB, 0.2);
  const claws = (list, t) => (war ? list.map(([b0, b1, tip]) => SH(chamfer(Math.min(b0[0], b1[0]) - 0.4, Math.min(b0[1], b1[1]), Math.max(b0[0], b1[0]) + 0.4, tip[1] - 1, 0.8), 'iron', t + 0.2)) : list.map(([b0, b1, tip, bow]) => SH(spike(b0, b1, tip, bow), brute ? 'stone' : 'stone', t)));
  pieces.foreF = [
    SH(spike(P(240, 585), P(290, 610), P(338, 500), 0.7), war ? 'iron' : brute ? 'bone' : 'stone', -0.2),
    SH(Q([[232, 590], [300, 600], [300, 640], [262, 700], [228, 768], [182, 776], [160, 700], [198, 625]], F), 'stone', 0, { round: 2 }),
    ...(war ? [band(P(262, 610), P(196, 770), 0.25, 7.4 * F), band(P(262, 610), P(196, 770), 0.7, 7 * F)] : []),
    SH(circ(P(196, 770), 3.1 * F, 1.8 * F, 12, -0.5), 'mech', 0.3),
    SH(Q([[140, 790], [222, 785], [242, 850], [215, 905], [150, 905], [122, 850]], F), 'stone', 0.1, { round: 1.6 }),
    ...claws([[P(135, 895), P(158, 902), P(104, 990), -1.1], [P(170, 905), P(192, 905), P(170, 1004), -1], [P(205, 895), P(224, 885), P(246, 975), 0.9]], 0.3),
    ...(war ? [] : [SH(spike(P(228, 820), P(240, 850), P(262, 880), 0.4), 'stone', 0.2)]),
  ];
  pieces.foreB = [
    SH(spike(P(720, 530), P(760, 580), P(792, 440), 0.9), war ? 'iron' : brute ? 'bone' : 'stone', -0.1),
    SH(Q([[690, 555], [745, 545], [790, 600], [775, 700], [748, 790], [690, 800], [668, 700], [670, 600]], F), 'stone', 0.2, { round: 2 }),
    ...(war ? [band(P(718, 570), P(716, 800), 0.25, 7.6 * F), band(P(718, 570), P(716, 800), 0.7, 7.2 * F)] : []),
    SH(circ(P(700, 805), 3.1 * F, 1.8 * F, 12, 0.2), 'mech', 0.4),
    SH(Q([[598, 815], [700, 808], [722, 880], [698, 950], [622, 960], [588, 890]], F), 'stone', 0.3, { round: 1.6 }),
    ...claws([[P(600, 940), P(622, 950), P(578, 1024), -1], [P(640, 955), P(662, 955), P(644, 1036), -0.9], [P(682, 940), P(700, 930), P(726, 1012), 0.9]], 0.5),
  ];
  const PAL = {
    brute: {
      stone: ['#bd7c50', '#86462a', '#52261a', '#221010'],
      mech: ['#7a7470', '#4e4848', '#2e282e', '#140f14'],
    },
    stalker: {
      stone: ['#ad6a52', '#77363a', '#481b26', '#1e0a12'],
      mech: ['#6e7480', '#464c58', '#2a2e38', '#12141a'],
    },
    warlord: {
      stone: ['#7e6c66', '#544446', '#34282c', '#170e13'],
      mech: ['#6a6870', '#44424c', '#2a2830', '#121016'],
      iron: ['#b46c3a', '#7c3e24', '#4a2216', '#200c08'],
    },
  }[kind];
  return {
    name: { brute: 'A  BRUTE', stalker: 'B  STALKER', warlord: 'C  WARLORD' }[kind],
    pal: {
      ...PAL,
      bone: ['#efe0bc', '#c4ad86', '#86704c', '#3c301c'],
      dark: ['#0a0508', '#0a0508', '#0a0508', '#0a0508'],
      glow: ['#fff0b0', '#ffb030', '#e8601a', '#8a2a0e'],
      eye: ['#fff4c8', '#ff9c34', '#e83a16', '#7a1408'],
      maw: ['#ffd27a', '#ff8a2a', '#c8340e', '#5a1206'],
      ink: '#080406',
    },
    // (fire glows through the cracks in its stone)
    style: brute ? { outline: 2, tones: 3, dither: false, rim: 0.6, cracks: 34, lava: true } : war ? { outline: 1, tones: 4, dither: false, rim: 0.5, cracks: 26, lava: true } : { outline: 1, tones: 4, dither: true, rim: 0.45, cracks: 30, lava: true },
    pieces,
  };
}

export const TAKES = [design('brute'), design('stalker'), design('warlord')];
export { design };

// ---- painting ----
function inside(pts, x, y) {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
const hex = (h) => {
  const v = parseInt(h.slice(1), 16);
  return (255 << 24) | ((v & 0xff) << 16) | (v & 0xff00) | (v >> 16);
};
const LIGHT = (() => {
  const v = [-0.5, -0.72, 0.62];
  const l = Math.hypot(...v);
  return v.map((c) => c / l);
})(); // (where the light comes from: upper left, towards you)
// The nearest edge of a shape to a point: how far, and the edge's outward
// direction.
function edge(s, x, y) {
  let best = Infinity, nx = 0, ny = 0;
  const pts = s.pts;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j], [bx, by] = pts[i];
    const dx = bx - ax, dy = by - ay;
    const l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    const px = ax + dx * t, py = ay + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < best) {
      best = d;
      nx = x - px;
      ny = y - py;
    }
  }
  const l = Math.hypot(nx, ny) || 1;
  // (pointing out of the shape: from the point to the edge)
  return { d: best, nx: -nx / l, ny: -ny / l };
}
const hash = (i, j, s) => ((((i * 73856093) ^ (j * 19349663) ^ (s * 83492791)) >>> 0) % 1000) / 1000;
// Paints one piece's shapes at fineness k: { x0, y0 (game pixels), w, h,
// buf (Uint32 pixels) }. Each shape is shaded as a carved, rounded form:
// its edges turn away (lit on the side facing the light, in shadow on the
// other), a gentle dome across it, flat bands of tone (dithered where they
// meet, for some takes), a glint where it faces the light most; stone gets
// cracks and grit, machinery stays smooth.
export function paintPiece(take, name, k) {
  const shapes = take.pieces[name].map((s, idx) => {
    const xs = s.pts.map((p) => p[0]), ys = s.pts.map((p) => p[1]);
    const c = [xs.reduce((a, b) => a + b, 0) / xs.length, ys.reduce((a, b) => a + b, 0) / ys.length];
    const r = Math.max(...s.pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1]))) || 1;
    return { ...s, idx, c, r, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  });
  const st = take.style;
  const pad = st.outline + 1;
  const x0 = Math.floor(Math.min(...shapes.map((s) => s.box[0]))) - pad / k - 1;
  const y0 = Math.floor(Math.min(...shapes.map((s) => s.box[1]))) - pad / k - 1;
  const x1 = Math.ceil(Math.max(...shapes.map((s) => s.box[2]))) + 1;
  const y1 = Math.ceil(Math.max(...shapes.map((s) => s.box[3]))) + 1;
  const w = Math.ceil((x1 - x0) * k), h = Math.ceil((y1 - y0) * k);
  const own = new Int16Array(w * h).fill(-1);
  const at = (s, x, y) => x >= s.box[0] && x <= s.box[2] && y >= s.box[1] && y <= s.box[3] && inside(s.pts, x, y);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = x0 + (i + 0.5) / k, y = y0 + (j + 0.5) / k;
      for (let n = shapes.length - 1; n >= 0; n--) if (at(shapes[n], x, y)) {
        own[j * w + i] = n;
        break;
      }
    }
  }
  const tone = new Float32Array(w * h).fill(-1);
  const tones = st.tones;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const n = own[j * w + i];
      if (n < 0) continue;
      const s = shapes[n];
      const x = x0 + (i + 0.5) / k, y = y0 + (j + 0.5) / k;
      if (s.flat) {
        const d = Math.hypot((x - s.c[0]) / (s.box[2] - s.box[0] + 0.01), (y - s.c[1]) / (s.box[3] - s.box[1] + 0.01));
        tone[j * w + i] = d < 0.18 ? 0 : d < 0.36 ? 1 : 2;
        continue;
      }
      const E = edge(s, x, y);
      const R = s.round ?? (s.m === 'mech' ? 1.1 : 1.7);
      const hgt = Math.max(0, 1 - E.d / R); // (1 at its edge, 0 inside)
      const dome = 0.35;
      let nx = E.nx * hgt * 1.1 + ((x - s.c[0]) / s.r) * dome;
      let ny = E.ny * hgt * 1.1 + ((y - s.c[1]) / s.r) * dome;
      let nz = 1 - hgt * 0.55;
      const l = Math.hypot(nx, ny, nz);
      const lit = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / l; // (-1 .. 1)
      let v = (1 - lit) * 2.7 + 0.45 + s.t;
      if (lit > 0.985 && s.m !== 'mech') v = -1; // (a glint)
      if (s.m === 'stone' && !s.smooth) {
        const g = hash(i, j, 7 + n);
        if (g < 0.05) v += 0.8;
        else if (g > 0.975) v -= 0.8;
      }
      if (st.dither) {
        const f = v - Math.floor(v);
        if (f > 0.4 && f < 0.6) v = Math.floor(v) + ((i + j) % 2 ? 1 : 0);
      }
      tone[j * w + i] = tones === 3 ? (v < 0.75 ? 0 : v < 1.9 ? 1 : v < 2.9 ? 2 : 3) : Math.max(0, Math.min(3, Math.round(v)));
    }
  }
  // cracks in the stone: short jagged lines, dark with a lit lip
  for (const s of shapes) {
    if (s.m !== 'stone' || s.flat || s.smooth) continue;
    const area = (s.box[2] - s.box[0]) * (s.box[3] - s.box[1]);
    const n = Math.round(area / (st.cracks || 60));
    for (let c = 0; c < n; c++) {
      let x = s.box[0] + hash(c, 3, s.idx + 11) * (s.box[2] - s.box[0]);
      let y = s.box[1] + hash(c, 5, s.idx + 13) * (s.box[3] - s.box[1]);
      let a = hash(c, 9, s.idx) * Math.PI * 2;
      const len = 2 + hash(c, 12, s.idx) * 4;
      for (let d = 0; d < len; d += 1 / k) {
        a += (hash(Math.round(d * 10), c, s.idx) - 0.5) * 0.9;
        x += (Math.cos(a) / k);
        y += (Math.sin(a) / k);
        const i = Math.floor((x - x0) * k), j = Math.floor((y - y0) * k);
        if (i < 1 || j < 1 || i >= w || j >= h || own[j * w + i] !== s.idx) break;
        if (edge(s, x, y).d < 0.7) break;
        tone[j * w + i] = st.lava ? -2 : 3;
        if (!st.lava && own[(j - 1) * w + i - 1] === s.idx && tone[(j - 1) * w + i - 1] > 0) tone[(j - 1) * w + i - 1] = Math.max(0, tone[(j - 1) * w + i - 1] - 1);
      }
    }
  }
  const buf = new Uint32Array(w * h);
  const ink = hex(take.pal.ink);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const n = own[j * w + i];
      if (n < 0) continue;
      const s = shapes[n];
      const ramp = take.pal[s.m];
      let t = tone[j * w + i];
      let col = t === -2 ? hex(take.pal.glow[(i + j) % 3 ? 2 : 1]) : t < 0 ? hex(take.pal.glint || ramp[0]) : hex(ramp[t]);
      // where it lies over another shape: a dark line along its edge
      if (s.line !== false && !s.flat) {
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= w || b >= h) continue;
          const o = own[b * w + a];
          if (o >= 0 && o < n && !shapes[o].flat) {
            col = st.innerInk ? ink : hex(ramp[3]);
            break;
          }
        }
      }
      buf[j * w + i] = col;
    }
  }
  // the outline round the whole piece
  for (let pass = 0; pass < st.outline; pass++) {
    const solid = Uint8Array.from(buf, (v) => (v ? 1 : 0));
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (solid[j * w + i]) continue;
        if ((i > 0 && solid[j * w + i - 1]) || (i < w - 1 && solid[j * w + i + 1]) || (j > 0 && solid[(j - 1) * w + i]) || (j < h - 1 && solid[(j + 1) * w + i])) buf[j * w + i] = ink;
      }
    }
  }
  return { x0, y0, w, h, buf, k };
}
