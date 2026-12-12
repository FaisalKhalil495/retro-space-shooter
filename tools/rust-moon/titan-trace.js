// The Mesa Titan, traced shape by shape over the owner's own painting
// (art/rust-moon/boss/owner-titan.png, ChatGPT, 1254 x 1254; the owner's
// exception for enemy shapes, like the Iron Wolves and Frostbreaker), in
// the painting's own pixel coordinates. Each shape: { m: material, t: shade
// 0 (lit) .. 3 (deep), poly | ell: [cx, cy, rx, ry] | line: [x0, y0, x1,
// y1, width], part }. Later shapes are on top. Rock gets the canyon's
// ochre stripes by code (st: [slope, phase] tilts and shifts them to
// follow the form). Parts are tagged so the game can move them apart:
// body, head, brow, eyes, armR (upper arm, elbow, forearm, cuff), fistR,
// crystalR0..2, armL, fistL, crystalL0..2, ledge.

const ell = (cx, cy, rx, ry) => ({ ell: [cx, cy, rx, ry] });
// a crystal: a long diamond, its left half lit
function crystal(tip, base, w, part) {
  const [tx, ty] = tip;
  const [bx, by] = base;
  const mx = (tx + bx) / 2;
  const my = (ty + by) / 2;
  const dx = by - ty;
  const dy = tx - bx;
  const l = Math.hypot(dx, dy) || 1;
  const nx = (dx / l) * w;
  const ny = (dy / l) * w;
  const L = [mx - nx, my - ny];
  const R = [mx + nx, my + ny];
  return [
    { m: 'crystal', t: 2, poly: [tip, R, base, L], part },
    { m: 'crystal', t: 0, poly: [tip, [mx, my], L], part },
    { m: 'crystal', t: 1, poly: [[mx, my], base, L], part },
  ];
}

// state: { eye: 0..1 (the eyes blaze and the brow lifts), crystalsL /
// crystalsR: [1, 1, 1] (0: broken), stage: 0..2, heart: 0..1 }
export function titanShapes(state = {}) {
  const { eye = 0, crystalsL = [1, 1, 1], crystalsR = [1, 1, 1], stage = 0, heart = 0 } = state;
  const S = [];
  const add = (...a) => S.push(...a);

  // ---- the far (right) arm: shoulder, upper arm, elbow, forearm, cuff
  add({ m: 'rock', t: 1, part: 'armR', st: [-0.18, 10], poly: [[770, 250], [800, 215], [900, 170], [960, 160], [1050, 170], [1070, 195], [1110, 210], [1180, 240], [1188, 290], [1214, 330], [1232, 390], [1236, 470], [1190, 520], [1130, 522], [1060, 500], [980, 470], [900, 450], [820, 420], [780, 380], [760, 320]] });
  add({ m: 'rock', t: 0, part: 'armR', st: [-0.18, 10], poly: [[1030, 165], [1070, 195], [1180, 240], [1185, 300], [1210, 330], [1225, 470], [1190, 505], [1178, 440], [1160, 350], [1120, 300], [1060, 240]] });
  add({ m: 'rock', t: 2, part: 'armR', st: [-0.18, 10], poly: [[780, 300], [900, 250], [1000, 240], [1060, 250], [1000, 270], [900, 300], [820, 340]] });
  add({ m: 'rock', t: 1, part: 'armR', st: [-0.08, 30], poly: [[880, 470], [1000, 490], [1180, 500], [1215, 560], [1207, 650], [1187, 702], [1120, 706], [1000, 652], [930, 600], [888, 540]] });
  add({ m: 'rock', t: 0, part: 'armR', st: [-0.08, 30], poly: [[1120, 512], [1185, 515], [1192, 600], [1165, 650], [1142, 600]] });
  add({ m: 'rock', t: 2, part: 'armR', poly: [[820, 420], [1000, 460], [1040, 520], [1010, 640], [960, 700], [935, 800], [820, 800]] });
  add({ m: 'iron', t: 1, part: 'armR', poly: [[960, 690], [990, 640], [1060, 615], [1130, 630], [1150, 670], [1120, 715], [1050, 730], [985, 720]] });
  add({ m: 'iron', t: 3, part: 'armR', ...ell(1060, 668, 42, 30) });
  add({ m: 'steel', t: 1, part: 'armR', poly: [[1035, 712], [1052, 640], [1082, 648], [1065, 718]] });
  add({ m: 'rock', t: 1, part: 'armR', st: [0, 40], poly: [[930, 722], [1000, 702], [1100, 702], [1180, 690], [1222, 752], [1226, 830], [1202, 900], [1132, 962], [1050, 962], [980, 902], [930, 822]] });
  add({ m: 'rock', t: 0, part: 'armR', st: [0, 40], poly: [[1170, 700], [1222, 752], [1226, 830], [1200, 890], [1190, 800]] });
  add({ m: 'iron', t: 1, part: 'armR', poly: [[900, 802], [960, 762], [1050, 742], [1110, 762], [1122, 802], [1117, 902], [1092, 982], [1068, 992], [1058, 902], [1048, 822], [990, 802], [930, 832]] });
  add({ m: 'iron', t: 0, part: 'armR', poly: [[900, 802], [960, 762], [1050, 742], [1110, 762], [1105, 772], [1050, 756], [960, 776], [910, 812]] });
  for (const [x, y] of [[1003, 765], [1100, 835], [1082, 958]]) add({ m: 'bolt', t: 1, part: 'armR', ...ell(x, y, 13, 13) });

  // ---- the body: the torso behind, blocks of striped rock, the ledge rocks
  add({ m: 'rock', t: 2, part: 'body', st: [0, 0], poly: [[300, 360], [340, 320], [400, 275], [470, 255], [560, 248], [620, 280], [700, 285], [760, 300], [800, 330], [830, 430], [832, 520], [832, 640], [822, 740], [792, 820], [762, 880], [700, 962], [560, 976], [430, 962], [415, 880], [398, 780], [382, 700], [385, 620], [342, 560], [312, 480]] });
  const blocks = [
    [[440, 400], [560, 380], [582, 480], [562, 522], [462, 532], [430, 470]],
    [[430, 562], [570, 542], [582, 640], [562, 692], [440, 702], [420, 640]],
    [[420, 722], [560, 702], [577, 800], [552, 862], [440, 862], [400, 790]],
    [[650, 582], [792, 562], [822, 620], [802, 652], [660, 660]],
    [[642, 672], [812, 662], [832, 722], [802, 792], [652, 802]],
    [[640, 822], [780, 812], [792, 880], [702, 950], [640, 942]],
  ];
  // (at the first stage break two blocks crack off, showing machinery)
  blocks.forEach((poly, i) => {
    if (stage > 0 && (i === 1 || i === 4)) return;
    add({ m: 'rock', t: i === 5 ? 2 : 1, part: 'body', st: [0, 20 + i * 13], poly });
  });
  if (stage > 0) {
    for (const [poly] of [[blocks[1]], [blocks[4]]]) add({ m: 'iron', t: 3, own: true, part: 'body', poly });
    add({ m: 'glow', t: 2, part: 'body', ...ell(500, 625, 34, 30) }, { m: 'glow', t: 0, part: 'body', ...ell(500, 625, 16, 14) });
    add({ m: 'glow', t: 2, part: 'body', ...ell(735, 735, 34, 30) }, { m: 'glow', t: 0, part: 'body', ...ell(735, 735, 16, 14) });
    for (const x of [470, 530]) add({ m: 'steel', t: 2, own: true, part: 'body', line: [x, 570, x, 690, 9] });
    for (const x of [700, 770]) add({ m: 'steel', t: 2, own: true, part: 'body', line: [x, 680, x, 792, 9] });
  }
  add({ m: 'rock', t: 1, part: 'body', st: [0.1, 5], poly: [[255, 978], [290, 910], [330, 880], [420, 860], [472, 900], [462, 972]] });
  // the glowing seam up its chest (wider and brighter as it breaks), the
  // heart in it (stage 3)
  const sw = stage === 0 ? 14 : stage === 1 ? 20 : 26;
  add({ m: 'glow', t: 2, part: 'body', poly: [[612 - sw, 520], [612, 498], [612 + sw, 520], [612 + sw * 0.7, 962], [612 - sw * 0.7, 962]] });
  add({ m: 'glow', t: 0, part: 'body', poly: [[612 - sw * 0.4, 530], [612 + sw * 0.4, 530], [612 + sw * 0.3, 950], [612 - sw * 0.3, 950]] });
  if (stage === 2 && heart > 0) add({ m: 'glow', t: 2, part: 'body', ...ell(612, 760, 40 + heart * 12, 46 + heart * 12) }, { m: 'glow', t: 1, part: 'body', ...ell(612, 760, 26 + heart * 8, 30 + heart * 8) }, { m: 'glow', t: 0, part: 'body', ...ell(612, 760, 12 + heart * 4, 14 + heart * 4) });
  // the iron harness: a band across, straps up over the shoulders, clamps on
  // the seam, bolts
  add({ m: 'iron', t: 1, part: 'body', poly: [[470, 300], [512, 285], [578, 498], [542, 516]] });
  add({ m: 'iron', t: 1, part: 'body', poly: [[648, 522], [780, 330], [832, 300], [862, 322], [702, 562]] });
  add({ m: 'iron', t: 1, part: 'body', poly: [[430, 505], [560, 490], [600, 520], [640, 520], [700, 500], [800, 485], [812, 540], [700, 562], [640, 582], [600, 582], [560, 562], [440, 577]] });
  add({ m: 'iron', t: 0, part: 'body', poly: [[430, 505], [560, 490], [600, 520], [640, 520], [700, 500], [800, 485], [801, 497], [700, 512], [640, 532], [600, 532], [560, 502], [432, 517]] });
  for (const [y0, y1] of [[536, 576], [665, 700], [830, 866]]) add({ m: 'iron', t: 1, part: 'body', poly: [[572, y0], [662, y0], [668, y0 + 8], [664, y1], [570, y1], [566, y0 + 8]] });
  if (stage < 2) add({ m: 'iron', t: 1, part: 'armR', poly: [[780, 522], [840, 330], [880, 290], [960, 252], [1050, 226], [1052, 252], [970, 277], [902, 312], [872, 347], [826, 542]] });
  for (const [x, y] of [[497, 345], [458, 448], [520, 528], [560, 518], [700, 528], [750, 518], [843, 355], [825, 468]]) add({ m: 'bolt', t: 1, part: 'body', ...ell(x, y, 13, 13) });
  if (stage === 2) for (const [a, b] of [[[470, 410], [540, 470]], [[700, 600], [790, 640]], [[440, 760], [520, 820]], [[900, 360], [1000, 420]]]) add({ m: 'glow', t: 1, part: 'body', line: [...a, ...b, 7] });

  // ---- the head
  add({ m: 'rock', t: 1, part: 'head', st: [0, 8], poly: [[575, 322], [615, 307], [690, 300], [730, 312], [747, 332], [747, 420], [722, 442], [700, 457], [650, 472], [600, 467], [565, 432], [560, 382]] });
  add({ m: 'rock', t: 2, part: 'head', st: [0, 8], poly: [[590, 380], [650, 368], [700, 378], [705, 418], [600, 415]] });
  add({ m: 'rock', t: 0, part: 'head', st: [0, 2], poly: [[560, 422], [600, 412], [700, 407], [742, 417], [732, 452], [700, 462], [600, 472], [565, 452]] });
  add({ m: 'iron', t: 3, part: 'head', line: [590, 406, 668, 400, 6] });
  add({ m: 'bolt', t: 1, part: 'head', ...ell(722, 347, 15, 17) });
  const lift = eye * 26;
  // dark sockets under the brow
  if (eye > 0) add({ m: 'rock', t: 3, own: true, part: 'head', poly: [[578, 352 - lift], [690, 334 - lift], [700, 368], [660, 386], [585, 394]] });
  // the eyes: slits under the brow; open, they blaze wide
  if (eye > 0) {
    add({ m: 'eye', t: 2, part: 'eyes', ...ell(603, 372, 16 + eye * 6, 10 + eye * 6) }, { m: 'eye', t: 0, part: 'eyes', ...ell(603, 372, 7, 5) });
    add({ m: 'eye', t: 2, part: 'eyes', ...ell(652, 356, 20 + eye * 7, 11 + eye * 7) }, { m: 'eye', t: 0, part: 'eyes', ...ell(652, 356, 9, 6) });
  } else {
    add({ m: 'eye', t: 1, part: 'eyes', poly: [[584, 368], [614, 358], [618, 377], [592, 384]] });
    add({ m: 'eye', t: 0, part: 'eyes', poly: [[630, 358], [674, 343], [667, 364], [638, 370]] });
  }
  add({ m: 'rock', t: 0, part: 'brow', st: [0, 4], so: [0, lift], poly: [[570, 342 - lift], [610, 320 - lift], [690, 307 - lift], [732, 317 - lift], [742, 337 - lift], [690, 347 - lift], [640, 352 - lift], [575, 362 - lift]] });

  // ---- the near (left) arm, raised: upper arm, elbow, piston, forearm, cuff
  add({ m: 'rock', t: 1, part: 'armL', st: [0.15, 18], poly: [[330, 450], [420, 420], [472, 440], [472, 520], [432, 600], [402, 680], [342, 702], [310, 640], [305, 520]] });
  add({ m: 'rock', t: 2, part: 'armL', st: [0, 50], poly: [[70, 440], [300, 430], [334, 480], [334, 560], [314, 640], [274, 702], [222, 704], [160, 662], [110, 602], [75, 522]] });
  add({ m: 'rock', t: 1, part: 'armL', st: [0, 50], poly: [[150, 470], [260, 460], [290, 560], [262, 690], [222, 698], [182, 640], [156, 560]] });
  add({ m: 'rock', t: 0, part: 'armL', st: [0, 50], poly: [[290, 440], [332, 480], [332, 560], [312, 620], [300, 540]] });
  add({ m: 'steel', t: 1, part: 'armL', poly: [[248, 522], [275, 507], [332, 640], [305, 655]] });
  add({ m: 'iron', t: 1, part: 'armL', poly: [[290, 632], [340, 612], [380, 642], [380, 692], [340, 722], [300, 702]] });
  add({ m: 'bolt', t: 1, part: 'armL', ...ell(343, 667, 20, 20) });
  add({ m: 'iron', t: 1, part: 'armL', poly: [[100, 465], [200, 445], [332, 460], [332, 487], [200, 480], [152, 502], [152, 562], [122, 557], [100, 502]] });
  add({ m: 'iron', t: 0, part: 'armL', poly: [[100, 465], [200, 445], [332, 460], [332, 470], [200, 457], [108, 476]] });
  for (const [x, y] of [[166, 512], [298, 470]]) add({ m: 'bolt', t: 1, part: 'armL', ...ell(x, y, 13, 13) });
  // its fist, raised, knuckles up
  add({ m: 'rock', t: 1, part: 'fistL', st: [0, 0], poly: [[38, 260], [62, 215], [95, 195], [200, 185], [260, 182], [300, 196], [332, 240], [344, 320], [334, 380], [302, 420], [240, 444], [150, 446], [80, 432], [45, 400]] });
  add({ m: 'rock', t: 2, part: 'fistL', st: [0, 0], poly: [[65, 330], [200, 330], [210, 400], [240, 442], [150, 442], [90, 422], [65, 370]] });
  add({ m: 'rock', t: 0, part: 'fistL', st: [0.1, 12], poly: [[205, 332], [290, 312], [332, 332], [322, 402], [262, 422], [210, 402]] });
  for (const [x0, y0, x1, y1] of [[132, 252, 122, 380], [196, 252, 192, 330], [256, 252, 256, 310]]) add({ m: 'rock', t: 3, part: 'fistL', line: [x0, y0, x1, y1, 6] });
  // ---- the near fist on the right, resting on the ledge
  add({ m: 'rock', t: 1, part: 'fistR', st: [0, 15], poly: [[700, 882], [740, 822], [800, 802], [880, 797], [960, 822], [1000, 862], [1012, 932], [992, 992], [900, 1002], [760, 997], [715, 962]] });
  add({ m: 'rock', t: 0, part: 'fistR', st: [0, 15], poly: [[740, 822], [800, 802], [880, 797], [960, 822], [950, 840], [880, 818], [800, 822], [748, 842]] });
  for (const [x0, y0, x1, y1] of [[795, 900, 790, 995], [862, 900, 858, 995], [930, 930, 925, 995]]) add({ m: 'rock', t: 3, part: 'fistR', line: [x0, y0, x1, y1, 6] });

  // ---- the crystals on its knuckles (a broken one leaves a dark stub)
  const crystals = [
    ['L', [[106, 193], [82, 290]], crystalsL[0]],
    ['L', [[176, 178], [152, 272]], crystalsL[1]],
    ['L', [[243, 178], [221, 272]], crystalsL[2]],
    ['R', [[788, 822], [760, 936]], crystalsR[0]],
    ['R', [[857, 820], [830, 940]], crystalsR[1]],
    ['R', [[926, 848], [902, 962]], crystalsR[2]],
  ];
  crystals.forEach(([side, [tip, base], whole], i) => {
    const part = 'crystal' + side + (i % 3);
    if (whole >= 1) add(...crystal(tip, base, 22, part));
    else if (whole > 0) add(...crystal([base[0] + (tip[0] - base[0]) * whole * 0.7, base[1] + (tip[1] - base[1]) * whole * 0.7], base, 10 + 10 * whole, part).map((s) => ({ ...s, m: 'dim', own: true })));
    else add({ m: 'iron', t: 3, own: true, part, ...ell(base[0] + 4, base[1] - 14, 12, 10) });
  });

  // ---- the ledge it rises from behind
  add({ m: 'rock', t: 2, part: 'ledge', st: [0.02, 0], poly: [[40, 1180], [40, 1010], [120, 985], [300, 975], [420, 965], [560, 970], [700, 962], [850, 972], [1000, 980], [1150, 975], [1240, 990], [1240, 1180]] });
  return S;
}
// What the picture covers in the painting (game pixels = painting pixels x SCALE).
export const FRAME = [40, 160, 1240, 1060];
export const SCALE = 0.115;

// ---- painting the shapes as pixel art ----
export const RAMPS = {
  rock: ['#e46a36', '#a8342a', '#6c1e24', '#360c16'],
  stripe: ['#f4a452', '#c8763a', '#8e4626', '#4e2214'],
  iron: ['#8c7c78', '#5e5254', '#3c3236', '#221a1e'],
  steel: ['#e2dad6', '#a29896', '#625a5c', '#322a2e'],
  bolt: ['#a69894', '#6e6264', '#463c3e', '#261e22'],
  glow: ['#fff4b0', '#ffc838', '#f28a16', '#b4520e'],
  eye: ['#fff6c0', '#ffd040', '#f29a20', '#b4600e'],
  crystal: ['#fff6c0', '#ffd448', '#f2a428', '#b06c14'],
  dim: ['#9a6a3a', '#6e4626', '#4a2c18', '#2a1810'],
  ink: '#140810',
};
const FLAT = ['glow', 'eye', 'crystal'];
const SAMPLED = ['rock', 'iron', 'steel', 'bolt', 'crystal'];
function inPoly(x, y, pts) {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
function distToSeg(x, y, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - x0 - t * dx, y - y0 - t * dy);
}
function covers(s, x, y) {
  if (s.poly) return inPoly(x, y, s.poly);
  if (s.ell) {
    const [cx, cy, rx, ry] = s.ell;
    return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  }
  if (s.line) return distToSeg(x, y, s.line[0], s.line[1], s.line[2], s.line[3]) <= s.line[4] / 2;
  return false;
}
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
// Paint the shapes into an RGBA buffer w x h (fineness k pixels a game
// pixel), only the parts `only` passes. Returns { w, h, data }.
export function paintTitan(shapes, k, only = () => true, frame = FRAME, scale = SCALE, sample = null) {
  const [X0, Y0, X1, Y1] = frame;
  const w = Math.round((X1 - X0) * scale * k);
  const h = Math.round((Y1 - Y0) * scale * k);
  const list = shapes.filter((s) => only(s.part));
  const id = new Int16Array(w * h).fill(-1);
  const step = 1 / (scale * k);
  // (each shape is only tested inside its own box)
  const boxes = list.map((s) => {
    if (s.poly) {
      const xs = s.poly.map((p) => p[0]);
      const ys = s.poly.map((p) => p[1]);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    }
    if (s.ell) return [s.ell[0] - s.ell[2], s.ell[1] - s.ell[3], s.ell[0] + s.ell[2], s.ell[1] + s.ell[3]];
    const l = s.line;
    return [Math.min(l[0], l[2]) - l[4], Math.min(l[1], l[3]) - l[4], Math.max(l[0], l[2]) + l[4], Math.max(l[1], l[3]) + l[4]];
  });
  for (let j = 0; j < h; j++) {
    const y = Y0 + (j + 0.5) * step;
    for (let i = 0; i < w; i++) {
      const x = X0 + (i + 0.5) * step;
      for (let n = list.length - 1; n >= 0; n--) {
        const b = boxes[n];
        if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
        if (covers(list[n], x, y)) {
          id[j * w + i] = n;
          break;
        }
      }
    }
  }
  // (where an outline pokes past the painting's own edge, the painting's
  // background shows there: trim those pixels off)
  if (sample) {
    for (let j = 0; j < h; j++) {
      const y = Y0 + (j + 0.5) * step;
      for (let i = 0; i < w; i++) {
        const n = id[j * w + i];
        if (n < 0 || list[n].own || !SAMPLED.includes(list[n].m) || list[n].part === 'ledge') continue;
        const so = list[n].so || [0, 0];
        const c = sample(X0 + (i + 0.5) * step + so[0], y + so[1]);
        if (c[2] > c[0] + 5 && c[0] < 70) id[j * w + i] = -1;
      }
    }
  }
  const data = new Uint8ClampedArray(w * h * 4);
  const edge = Math.max(1, Math.round(k / 2)); // (lit / shaded rims a sharp pixel or two thick)
  const ink = hex(RAMPS.ink);
  for (let j = 0; j < h; j++) {
    const y = Y0 + (j + 0.5) * step;
    for (let i = 0; i < w; i++) {
      const o = (j * w + i) * 4;
      const n = id[j * w + i];
      if (n < 0) {
        // the outline: a clear pixel next to the picture
        let near = false;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + dx;
          const b = j + dy;
          if (a >= 0 && b >= 0 && a < w && b < h && id[b * w + a] >= 0) near = true;
        }
        if (near) {
          data[o] = ink[0]; data[o + 1] = ink[1]; data[o + 2] = ink[2]; data[o + 3] = 255;
        }
        continue;
      }
      const s = list[n];
      const x = X0 + (i + 0.5) * step;
      let t = s.t;
      if (!FLAT.includes(s.m) && (!sample || s.own)) {
        // a lit top rim and a shaded bottom rim, so blocks read as separate
        const above = j - edge >= 0 ? id[(j - edge) * w + i] : -1;
        const below = j + edge < h ? id[(j + edge) * w + i] : -1;
        if (above !== n && t > 0 && (above < 0 || above < n)) t -= 1;
        else if (below !== n && t < 3) t += 1;
        // a dark seam between neighbouring shapes
        const left = i > 0 ? id[j * w + i - 1] : -1;
        if (left >= 0 && left !== n && left > n === false && list[left].m !== s.m && t < 3) t += 1;
      }
      let ramp = RAMPS[s.m];
      if (sample && !s.own && SAMPLED.includes(s.m)) {
        // the light and shadow (and the rock's ochre stripes) come from the
        // painting at this spot, mapped onto the game's own colours
        const so = s.so || [0, 0];
        let r = 0, g = 0, bl = 0;
        for (const [dx, dy] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
          const c = sample(x + so[0] + dx * step, y + so[1] + dy * step);
          r += c[0] / 4; g += c[1] / 4; bl += c[2] / 4;
        }
        const L = 0.3 * r + 0.59 * g + 0.11 * bl;
        if (s.m === 'rock') {
          const stripe = g > r * 0.46 && r > 100;
          ramp = stripe ? RAMPS.stripe : RAMPS.rock;
          const th = stripe ? [138, 104, 74] : [108, 70, 40];
          t = L > th[0] ? 0 : L > th[1] ? 1 : L > th[2] ? 2 : 3;
        } else if (s.m === 'crystal') {
          t = L > 200 ? 0 : L > 155 ? 1 : L > 105 ? 2 : 3;
        } else {
          t = L > 125 ? 0 : L > 85 ? 1 : L > 52 ? 2 : 3;
        }
      } else if (s.m === 'rock') {
        const [sl, ph] = s.st || [0, 0];
        const v = y + x * sl + ph + Math.sin(x * 0.03) * 4;
        if (((v % 64) + 64) % 64 < 12) ramp = RAMPS.stripe;
      }
      const c = hex(ramp[t]);
      data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255;
    }
  }
  return { w, h, data };
}
