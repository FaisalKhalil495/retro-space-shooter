// Frostbreaker, the White Front's boss, in the new look (level 4's lift,
// step 4): the owner's own painting (art/white-front/boss/owner-landship.png)
// sculpted (sculpt.mjs), on the shapes traced over it for today's picture
// (tools/white-front/boss/landship.js): the same outline in the same
// 116 x 36 box, every weapon where the game fires it from.
// Places are the painting's own pixels, as in landship.js; z is towards the
// viewer. ship({ ... }) says what it's doing.
import { ball, limb, cut, sculpt } from './sculpt.mjs';
export const BOX = [116, 36];
export const W = 140, H = 60; // (room round its box: the picture's middle is the box's)
const S = 12.4, KX = 0.34, KY = 0.24; // (how far back things lie shows as left and up)
const X = (a) => (a - 14) / S + 0.4 - 58, Y = (b) => 18 - (b - 15) / S - 0.4;
const fromX = (x) => (x + 57.6) * S + 14, fromY = (y) => (17.6 - y) * S + 15;
// From its box (game pixels from its top left corner) to the painting's.
const gx = (a) => (a - 0.4) * S + 14, gy = (b) => (b - 0.4) * S + 15;
const M = (ramp, more = {}) => ({ ramp, ...more });
const lamp = (ramp, l) => M(ramp, { lamp: l });
export const MATS = {
  olive: M(['#1d2413', '#333e1f', '#4d5a2c', '#6b783c', '#87924e', '#a4ad66', '#c4ca8c'], { gloss: 0.12 }),
  olive2: M(['#181e10', '#2a331a', '#414c25', '#5a6632', '#768244', '#969f5c', '#bcc283']),
  cream: M(['#5a5546', '#8d8770', '#b9b397', '#d9d4b8', '#ebe7cf', '#f7f4e2', '#fffef4'], { gloss: 0.1 }),
  cream2: M(['#4c473a', '#7a745f', '#a39d83', '#c6c0a3', '#dbd6bb', '#ebe7d0', '#f7f4e4']),
  dark: M(['#090b10', '#14171e', '#22262f', '#343a45', '#4b525f', '#69727f', '#97a1ac'], { gloss: 0.3 }),
  iron: M(['#12151b', '#232831', '#3a414c', '#555e6a', '#76808c', '#a2acb6', '#dce4ea'], { gloss: 0.45 }),
  steel: M(['#2a3038', '#4c5660', '#76818b', '#a3adb5', '#d0d8dc', '#ffffff'], { gloss: 0.8 }),
  black: M(['#040508', '#0a0c11', '#13161c', '#1e222a', '#2c313b']),
  copper: M(['#32170a', '#5e2f14', '#904d22', '#c07638', '#e4a55e', '#fbd79a'], { gloss: 0.5 }),
  rust: M(['#2c1a10', '#4e2f1b', '#754829', '#99653c', '#b98659']),
  snow: M(['#7f95a8', '#aebfcc', '#d4e0e8', '#f1f6f9', '#ffffff']),
  window: lamp(['#d8862c', '#f4ae48', '#ffd27a', '#ffeab4'], '#ffb850'),
  glow: lamp(['#d8441a', '#ff7a2a', '#ffb450', '#ffe2a0', '#fffbea'], '#ff8a34'),
  fire: lamp(['#a42a10', '#e05a1c', '#ff9438', '#ffd078'], '#ff7a2c'),
  red: lamp(['#a01810', '#e03020', '#ff6a48'], '#ff3020'),
  white: lamp(['#ffd890', '#fff0c4', '#fffdf2'], '#ffe6b0'),
};
export const VIEW = { w: W, h: H, k: 4, yaw: 0, tilt: 0, mats: MATS, ink: '#07090e', sun: [-0.35, 0.8, 0.5], rim: '#f6fbff', rimAt: [-0.2, 1, -0.1], rimMix: 0.5, rimFrom: 0.6, tile: 12, crease: 1.9 };

const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const inside = (pts) => { // (how far from a flat outline, negative inside)
  const n = pts.length;
  return (x, y) => {
    let d = 1e9, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ax = pts[i][0], ay = pts[i][1], bx = pts[j][0], by = pts[j][1], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))), qx = wx - ex * t, qy = wy - ey * t, q = qx * qx + qy * qy;
      if (q < d) d = q;
      const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * Math.sqrt(d);
  };
};
const map = (poly) => poly.map(([a, b]) => [X(a), Y(b)]);
// A block: an outline as painted, its front face at depth z0, going `deep`
// back (which shows as its top and its left side), its edges cut off by `r`.
const slab = (poly, z0, deep, r = 0.35) => {
  const p = inside(map(poly));
  return (x, y, z) => {
    const q = z - z0, a = p(x - q * KX, y + q * KY), b = Math.max(q, -deep - q);
    return Math.max(a, b, (a + b + r) * 0.7) * 0.86;
  };
};
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const rod = (a, b, z, r, z2 = z, r2 = r) => limb([X(a[0]), Y(a[1]), z], [X(b[0]), Y(b[1]), z2], r, r2);
const ball2 = (a, b, z, r, ry = r, rz = r) => ball(X(a), Y(b), z, r, ry, rz);
// A round drum lying from a to b, square at its ends.
const drum = (a, b, z, r, r2 = r) => {
  const A = [X(a[0]), Y(a[1])], B = [X(b[0]), Y(b[1])], l = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uy = (B[1] - A[1]) / l;
  return (x, y, q) => { const dx = x - A[0], dy = y - A[1], t = dx * ux + dy * uy, v = -dx * uy + dy * ux, c = Math.hypot(v, q - z) - (r + (r2 - r) * Math.max(0, Math.min(1, t / l))), e = Math.max(-t, t - l); return Math.max(c, e, (c + e + 0.25) * 0.7) * 0.95; };
};
// Paint: chips and rust along the bottom of a plate, seams, rivets.
let burns = []; // (the holes in it: soot round each)
const worn = (main, second, seams = [], rows = [], own = burns) => (x, y) => {
  const a = fromX(x), b = fromY(y);
  for (const [hx, hy, rx, ry] of own) { const q = Math.hypot((a - hx) / rx, (b - hy + ry * 0.5) / (ry * 1.5)); if (q < 2.2 && q - 1 < noise(a / 6, b / 6) * 1.1) return q < 1.45 ? 'black' : 'dark'; }
  for (const [x0, y0, x1, y1] of seams) { const ex = x1 - x0, ey = y1 - y0, t = Math.max(0, Math.min(1, ((a - x0) * ex + (b - y0) * ey) / (ex * ex + ey * ey))); if (Math.hypot(a - x0 - ex * t, b - y0 - ey * t) < 1.7) return 'black'; }
  for (const [x0, y0, x1, y1, n] of rows) for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0; const dx = a - x0 - (x1 - x0) * u, dy = b - y0 - (y1 - y0) * u; if (Math.abs(dx) < 1.8 && Math.abs(dy) < 1.8) return 'dark'; if (Math.abs(dx) < 1.6 && dy > 0 && dy < 14 * hash(i, y0) + 3 && hash(i, x0) > 0.45) return 'rust'; }
  if (own.length > 3 && noise(a / 34 + 3, b / 20) > 0.66 + 0.3 * noise(a / 5, b / 5) - 0.12) return 'dark'; // (soot and scorched paint)
  const g = noise(a / 9, b / 14) * 0.6 + noise(a / 3.2, b / 5) * 0.4;
  if (g > 0.86) return 'rust';
  return noise(a / 26, b / 11) > 0.6 ? second : main;
};

export const HOLES = [[300, 200, 24, 17], [520, 250, 28, 21], [640, 196, 22, 15], [960, 252, 30, 21], [1110, 196, 24, 18], [1330, 262, 25, 18], [800, 186, 22, 15]];
export const PIVOT = [gx(12.6), gy(20)]; // the drill cannon turns about here: its shells start within half a pixel of it
export const LAMP_AT = [gx(59), gy(9.5)]; // the searchlight and its two guns turn about here
export const BROADSIDE = [[600, 172, 8, 1], [1010, 120, 7, 0.95], [1168, 142, 8, 0.95]]; // (its three deck turrets: x, y, z, size)
export const STACKS = [[gx(97.5), gy(5.5)], [gx(102), gy(4.5)]];

// stage 1-3; blades: which guard plates are still on; aim: where the cannon
// points (0 straight ahead, + up); core: it's firing (its chamber blazes);
// stacks: red-hot; light: undefined (shut), or where the searchlight points
// (0 ahead, PI / 2 straight up); hot: overheated; valves: steam blowing;
// thrust: its engines at full power; wreck: burnt out.
export function ship({ stage = 1, blades = [stage === 1, stage === 1], aim = 0, core = false, stacks = false, light, guns, turn, hot = false, valves = false, thrust = false, wreck = false, bay = 0, broad } = {}) {
  const parts = [], lamps = [];
  // (g: which part of it this is: what moves or breaks off has its own name,
  // so bake-frostbreaker.mjs can paint it by itself)
  let g = 'hull';
  const add = (f, m) => parts.push({ f, m, g });
  const lit = (a, b, z, r, c, s = 1) => lamps.push(Object.assign([X(a), Y(b), z, r, c, s], { g }));
  const holes = stage === 1 ? [] : HOLES.slice(0, stage === 2 ? 3 : 7);
  burns = holes;
  const bites = holes.map(([a, b, rx, ry], i) => { const f = ball2(a, b, 10, rx / S, ry / S, 5); return (x, y, z) => f(x, y, z) * 0.6 + (noise(x * 1.5 + i * 9, y * 1.5) - 0.5) * 1.3; });
  // (bay: its hangar door, 0 shut to 1 lowered; broad: its deck guns are up,
  // pointing this way)
  if (bay) { const door = inside(map(R(932, 204, 1136, 330))); bites.push((x, y, z) => Math.max(door(x, y), 5 - z)); }
  const shell = (f) => (bites.length ? cut(f, ...bites) : f);

  // ---- masts and aerials
  const mast = (a, y0, y1, r, z = -2) => add(rod([a, y0], [a, y1], z, r * 0.6, z, r), 'iron');
  if (stage < 3) {
    g = 'mast';
    mast(1057, 20, 150, 0.42);
    for (const [y, l] of [[44, 9], [66, 7], [92, 11]]) add(rod([1057 - l, y], [1057 + l, y], -2, 0.24), 'iron');
    add(ball2(1057, 22, -2, 0.42), 'red');
    g = 'hull';
  } else { add(rod([1057, 128], [1054, 150], -2, 0.45), 'iron'); add(rod([1057, 128], [1096, 141], -1, 0.38, 1, 0.22), 'iron'); }
  mast(1030, 62, 130, 0.3); mast(1076, 85, 150, 0.22);
  mast(815, 40, 125, 0.32); mast(796, 70, 125, 0.24); mast(870, 90, 125, 0.22);
  add(rod([808, 62], [822, 62], -2, 0.22), 'iron'); add(rod([1023, 82], [1037, 82], -2, 0.2), 'iron');

  // ---- the hull: a deck of olive armour, a cream belt, a dark keel
  add(shell(slab([[545, 202], [660, 186], [1010, 184], [1150, 192], [1300, 204], [1350, 224], [1392, 250], [1392, 262], [560, 262]], 9.0, 8, 0.8)), worn('olive', 'olive2', [[705, 176, 705, 230], [890, 174, 890, 230], [1040, 176, 1040, 236], [1140, 184, 1140, 240], [1290, 196, 1290, 240]], [[720, 184, 880, 184, 9], [1150, 196, 1204, 200, 4]]));
  const tear = inside(map([[1012, 226], [1138, 232], [1130, 262], [1142, 284], [1120, 304], [1018, 306], [1026, 280], [1008, 258]]));
  const torn = stage === 3 ? (x, y, z) => Math.max(tear(x, y), 9.4 - z) : () => 1e3;
  if (stage === 3) {
    add(slab([[1008, 228], [1144, 236], [1144, 300], [1008, 304]], 9.8, 1, 0.1), 'black');
    for (const a of [1034, 1064, 1094, 1122]) add(slab(R(a - 3, 230, a + 4, 302), 10.6, 0.9, 0.15), 'iron');
    add(drum([1010, 272], [1142, 274], 10.3, 0.7), 'copper'); lit(1080, 262, 12, 5, '#ff7a2c', 0.6); add(slab(R(1040, 280, 1120, 298), 9.95, 0.5, 0.05), 'fire');
  }
  add(cut(shell(slab([[556, 224], [930, 230], [1150, 238], [1290, 242], [1395, 254], [1396, 288], [556, 302]], 11.0, 20, 0.45)), torn), worn('cream', 'cream2', [[690, 224, 690, 302], [916, 228, 916, 300], [1010, 232, 1010, 298], [1140, 236, 1140, 298], [1296, 242, 1296, 292]], [[572, 234, 676, 236, 6], [572, 292, 676, 290, 6], [928, 240, 1130, 246, 9], [928, 290, 1130, 286, 9], [1304, 252, 1384, 262, 4]]));
  add(shell(slab([[512, 300], [1398, 286], [1416, 302], [1398, 342], [1330, 360], [580, 372], [524, 358]], 9.4, 18, 0.7)), worn('dark', 'dark', [[700, 300, 700, 372], [905, 300, 905, 370], [1150, 296, 1150, 365], [1300, 292, 1300, 362], [524, 332, 1400, 318]], [[540, 312, 690, 310, 7], [920, 308, 1140, 304, 9], [1160, 304, 1290, 302, 6]]));
  // (copper pipes along the keel)
  add(rod([560, 326], [900, 321], 9.8, 0.42), 'copper'); add(rod([960, 334], [1140, 331], 9.7, 0.36), 'copper');
  for (const a of [610, 690, 780, 860]) add(slab(R(a, 318, a + 9, 332), 10.4, 1.2, 0.1), 'iron');
  // (its stern engine: a big nozzle)
  add(drum([1396, 290], [1424, 290], 4, 2.5, 2.9), 'iron');
  add(drum([1420, 290], [1440, 290], 4, 2.0, 1.5), thrust ? 'glow' : 'dark');
  if (thrust) lit(1440, 290, 6, 9, '#ff9a40', 1);
  add(slab(R(1368, 262, 1384, 278), 11.4, 1, 0.1), 'window');

  // ---- the bridge: a raised deck, a long row of lit windows
  add(shell(slab([[656, 148], [694, 139], [900, 138], [934, 148], [936, 182], [652, 182]], 6.0, 6.5, 0.6)), worn('olive', 'olive2', [[760, 124, 760, 142], [850, 124, 850, 142]], []));
  add(slab([[658, 149], [930, 149], [930, 165], [654, 165]], 6.5, 2, 0.15), 'black');
  for (let i = 0; i < 12; i++) add(slab(R(664 + i * 22, 151, 679 + i * 22, 163), 6.85, 0.5, 0.05), wreck || (stage === 3 && [2, 3, 7, 8, 10].includes(i)) ? 'dark' : 'window');
  if (stage < 3) { lit(700, 154, 8, 4, '#ffb850', 0.35); lit(860, 154, 8, 4, '#ffb850', 0.35); }
  add(slab([[646, 166], [940, 166], [944, 176], [642, 176]], 7.6, 3, 0.2), worn('olive', 'olive2'));
  add(slab([[978, 126], [1036, 122], [1050, 152], [982, 154]], 4.5, 5, 0.5), worn('olive', 'olive2'));
  add(slab(R(992, 134, 1030, 142), 5.0, 1, 0.1), 'black');
  add(slab([[948, 164], [1150, 170], [1150, 200], [944, 196]], 6, 7, 0.6), worn('olive', 'olive2', [[1050, 166, 1050, 196]], [[960, 176, 1036, 178, 5]]));
  // two small gun domes on the foredeck and the deck house before them
  for (const [a, b, w] of [[496, 162, 80], [352, 168, 62]]) if (stage === 1 || a > 400) {
    add(slab([[a, b + 20], [a + 8, b + 6], [a + w - 8, b + 6], [a + w, b + 20]], 4, 4.5, 0.4), 'dark');
    add(rod([a + 12, b + 6], [a - 16, b + 2], 4.4, 0.36), 'dark'); add(rod([a + 12, b + 11], [a - 14, b + 8], 5.2, 0.36), 'dark');
  }

  if (bay) {
    // the hangar: dark inside, ribs and a row of red lamps, its door let down as a ramp
    add(slab(R(926, 200, 1142, 334), 5.6, 1, 0.1), 'black');
    for (const a of [960, 1000, 1040, 1080, 1114]) add(slab(R(a - 3, 206, a + 3, 328), 6.2, 0.6, 0.1), 'dark');
    for (const a of [952, 990, 1028, 1066, 1104]) { add(ball2(a, 212, 8.6, 0.5), 'red'); lit(a, 214, 10, 4.5, '#ff3a24', 0.7); }
    for (const [a, b, c, d] of [[926, 198, 1142, 198], [926, 198, 926, 334], [1142, 198, 1142, 334]]) add(rod([a, b], [c, d], 11.4, 0.6), 'iron');
    const y1 = 334 + 30 * bay, y0 = 204 + 126 * bay;
    add(slab([[930, y0], [1138, y0], [1138 + 12 * bay, y1], [930 - 12 * bay, y1]], bay < 1 ? 11 + bay : 13.5, 1.2, 0.3), worn('cream', 'cream2', [[1000, y0, 996, y1], [1070, y0, 1074, y1]]));
    for (const a of [930, 1138]) add(rod([a, 262], [a + (a < 1000 ? -8 : 8), y1 - 6], 12.6, 0.3), 'steel');
  }

  // ---- vents in the olive hull: fans and louvres, warm inside
  const louvre = (x0, y0, x1, y1, n, up) => {
    add(slab(R(x0 - 5, y0 - 5, x1 + 5, y1 + 5), 9.8, 1.6, 0.25), 'iron');
    add(slab(R(x0, y0, x1, y1), 9.95, 1, 0.05), stage === 3 ? 'fire' : 'black');
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; add(up ? rod([x0 + (x1 - x0) * u, y0], [x0 + (x1 - x0) * u - 3, y1], 10.2, 0.3) : rod([x0, y0 + (y1 - y0) * u], [x1, y0 + (y1 - y0) * u + 2], 10.2, 0.27), 'iron'); }
  };
  if (!bay) { louvre(926, 196, 1000, 226, 7, true); louvre(1066, 192, 1118, 226, 4, false); } louvre(1212, 200, 1252, 232, 4, false);

  // ---- the side engines: steel cylinders in copper bands, a steam valve on top of each
  for (const [x0, x1, y0, y1, n] of [[700, 905, 226, 304, 3], [1147, 1282, 248, 314, 2]]) {
    const yc = (y0 + y1) / 2 + 2, h = (y1 - y0) / S / 2;
    add(slab(R(x0, y0, x1, y1), 12.0, 4, 0.5), 'iron');
    add(slab(R(x0 + 12, y0 + 9, x1 - 12, y1 - 8), 12.2, 1.2, 0.1), 'black');
    add(drum([x0 + 26, yc], [x1 - 26, yc], 12.2, h * 0.62), 'steel');
    add(drum([x0 + 14, yc], [x0 + 30, yc], 12.2, h * 0.5), 'dark'); add(drum([x1 - 30, yc], [x1 - 14, yc], 12.2, h * 0.5), 'dark');
    for (let i = 0; i < n; i++) { const a = x0 + 44 + ((x1 - x0 - 98) * i) / (n - 1); add(drum([a, yc], [a + 10, yc], 12.2, h * 0.72), 'copper'); }
    for (const [a, b] of [[x0 + 6, y0 + 6], [x1 - 6, y0 + 6], [x0 + 6, y1 - 5], [x1 - 6, y1 - 5]]) add(ball2(a, b, 12.2, 0.32), 'steel');
    // (the valve: a square steel throat, its two flaps standing open while it blows)
    const c = gx(x0 === 700 ? 64 : 97), top = y0 - 14;
    add(slab([[c - 44, y0 + 2], [c - 50, top], [c + 50, top], [c + 44, y0 + 2]], 12.6, 5, 0.3), 'iron');
    add(slab(R(c - 42, top - 2, c + 42, top + 4), 12.0, 3.4, 0.05), valves ? 'white' : 'black');
    for (const s of [-1, 1]) add(valves ? rod([c + s * 48, top], [c + s * 64, top - 26], 11.5, 0.4) : rod([c + s * 46, top - 2], [c + s * 3, top - 5], 11.8, 0.42), 'copper');
    if (valves) lit(c, top - 8, 15, 5, '#ffe6b0', 0.8);
  }

  // ---- the exhaust stacks at the stern
  add(slab([[1140, 164], [1160, 158], [1340, 158], [1352, 176], [1352, 214], [1140, 206]], 5.5, 5, 0.6), worn('dark', 'dark', [[1190, 146, 1190, 212], [1246, 146, 1246, 212], [1300, 146, 1300, 212]], [[1150, 168, 1340, 170, 11]]));
  const stack = (x0, y0, x1, y1, r, z) => {
    g = 'stack';
    add(drum([x0, y0], [x1, y1], z, r), worn('iron', 'dark'));
    for (const u of [0.02, 0.36, 0.7]) { const a = x0 + (x1 - x0) * u, b = y0 + (y1 - y0) * u; add(drum([a, b], [a + (x1 - x0) * 0.1, b + (y1 - y0) * 0.1], z, r + 0.32), stacks && u < 0.5 ? 'fire' : u < 0.1 ? 'copper' : 'dark'); }
    // (its mouth, seen a little from above)
    add(ball2(x0 - 2, y0 - 1, z, r * 0.78, 0.65, r * 0.7), stacks ? 'glow' : 'black');
    if (stacks) lit(x0, y0 - 6, z + 3, 8, '#ff8a34', 1);
    g = 'hull';
  };
  stack(1318, 116, 1332, 160, 1.6, 0); stack(STACKS[1][0] + 4, 76, 1296, 152, 1.9, 1); stack(STACKS[0][0] + 6, 86, 1236, 156, 1.9, 3);

  // ---- legs and runners (the far ones behind)
  const ski = (x0, x1, y, z, tip = 26, wide = 6.5) => {
    add(slab([[x0, y - 13], [x0 + 8, y - 17], [x0 + tip + 22, y - 9], [x1 - 6, y - 9], [x1, y - 4], [x1 - 14, y + 7], [x0 + tip + 12, y + 7]], z, wide, 0.3), worn('dark', 'dark', [[x0 + tip + 20, y, x1 - 10, y]]));
    add(slab([[x0 + tip + 30, y - 11], [x1 - 40, y - 11], [x1 - 44, y - 7], [x0 + tip + 26, y - 7]], z - 0.8, wide - 1.6, 0.4), 'snow');
  };
  ski(20, 150, 414, -9, 24, 5); ski(620, 860, 408, -10, 20, 5); ski(1000, 1230, 398, -10, 20, 5);
  for (const [a, b, y] of [[540, 600, 422], [880, 940, 412], [1250, 1310, 402]]) {
    const c = (a + b) / 2;
    add(slab(R(a - 2, 338, b + 2, 358), 11, 5, 0.4), 'iron');
    add(rod([a + 4, 352], [c + 22, y - 8], 11.5, 0.75, 12), 'iron'); add(rod([b - 4, 352], [c - 20, y - 8], 12.2, 0.6, 12), 'steel');
    add(ball2(a + 4, 352, 11.8, 0.95), 'copper'); add(ball2(b - 4, 352, 12.2, 0.95), 'copper');
    add(slab(R(c - 34, y - 14, c + 36, y - 4), 13, 4, 0.3), 'dark');
  }
  ski(146, 750, 442, 14.5, 40, 6); ski(824, 1096, 425, 14, 22, 6); ski(1206, 1438, 409, 13.6, 20, 6);

  // ---- the nose: the far plough, the machinery round the gun
  add(shell(slab([[22, 414], [98, 306], [232, 268], [262, 300], [150, 398], [62, 420]], -7, 1.7, 0.5)), worn('cream', 'cream2', [[100, 402, 222, 280]], [[60, 396, 112, 316, 4], [120, 306, 226, 276, 5]]));
  add(slab([[262, 214], [380, 198], [470, 214], [470, 334], [306, 334], [256, 302]], 5, 7, 0.8), worn('dark', 'black', [[330, 200, 330, 330]], []));
  for (const [a, b, c, d] of [[300, 316, 470, 326], [290, 326, 470, 338]]) add(rod([a, b], [c, d], 5.6, 0.4), 'copper');
  // (the drill cannon's housing: a fat copper breech, a steel sleeve)
  add(drum([290, 262], [386, 262], 3, 3.7), 'copper');
  for (const a of [292, 322, 352]) add(drum([a, 262], [a + 11, 262], 3, 4.05), 'iron');
  add(drum([226, 262], [292, 262], 3, 3.55), 'iron');
  for (const a of [238, 256, 274]) add(drum([a, 262], [a + 6, 262], 3, 3.75), 'dark');
  // (its chamber: the weak spot, round the ball the gun turns on)
  add(cut(drum([196, 262], [228, 262], 3, 4.1), drum([180, 262], [212, 262], 3, 3.35)), 'iron');
  add(drum([204, 262], [214, 262], 3, 3.3), core ? 'glow' : 'black');
  if (core) { lit(190, 262, 7, 9, '#ff8a34', 1); lit(200, 262, 9, 6, '#ffb450', 0.8); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; add(ball(X(198), Y(262) + Math.sin(a) * 3.75, 3 + Math.cos(a) * 3.75, 0.3), 'steel'); }
  // (the gun itself: a ball, a short heavy barrel cut like a drill, a wide mouth)
  {
    const [px, py] = PIVOT, dx = -Math.cos(aim), dy = -Math.sin(aim), at = (u) => [px + dx * u * S, py + dy * u * S];
    add(ball2(px + 17, py, 2.2, 2.6), 'black');
    add(slab([[px - 2, py - 30], [px + 40, py - 38], [px + 40, py + 38], [px - 2, py + 30]], 1.6, 1.6, 0.3), 'dark'); // (the far side of its cradle)
    g = 'gun';
    add(drum(at(-2.2), at(1.6), 4.0, 2.0), 'iron');
    add(drum(at(1.4), at(4.6), 4.0, 1.55, 1.4), 'steel');
    add(drum(at(1.5), at(2.3), 4.0, 1.95), 'copper');
    add(drum(at(4.2), at(6.4), 4.0, 1.95, 2.1), 'iron'); add(drum(at(5.0), at(5.5), 4.0, 2.25), 'copper');
    add(ball2(...at(6.35), 4.0, 1.3), core ? 'glow' : 'black');
    // (the round plate it turns on, bolted to the near side)
    { const f = ball2(px, py, 6.3, 2.0, 2.0, 0.75); add(f, core ? 'fire' : 'dark'); add(ball2(px, py, 7.0, core ? 1.35 : 0.8, core ? 1.35 : 0.8, 0.5), core ? 'glow' : 'copper'); }
    for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + aim; add(ball(X(px) + Math.cos(t) * 1.45, Y(py) + Math.sin(t) * 1.45, 6.75, 0.26), 'steel'); }
    if (core) lit(...at(6.4), 6.5, 5, '#ffb450', 1);
  }
  g = 'hull';
  // (the upper plough plate over the gun, until its nose armour goes)
  if (stage === 1) {
    g = 'plate';
    add(slab([[134, 206], [270, 186], [304, 190], [286, 212], [228, 232], [172, 224]], 5, 6, 0.5), worn('cream', 'cream2', [[178, 220, 290, 196]], [[152, 209, 262, 193, 5]]));
    g = 'shoulder';
    add(slab([[372, 188], [548, 188], [552, 236], [440, 238], [370, 216]], 12, 5, 0.6), worn('cream', 'cream2', [[372, 214, 552, 214], [470, 188, 470, 214]], [[384, 194, 460, 194, 4], [482, 194, 542, 194, 4], [470, 222, 542, 222, 4]]));
    g = 'hull';
  } else {
    // (torn plate and bare ribs where it was)
    add(slab(R(372, 194, 536, 234), 5, 3, 0.3), 'black');
    add(drum([384, 206], [530, 206], 5.6, 0.75), 'copper'); add(drum([384, 222], [530, 222], 5.6, 0.95), 'dark');
    for (const a of [398, 446, 494]) add(slab([[a - 7, 188], [a + 5, 188], [a + 9, 236], [a - 3, 236]], 7.4, 1.6, 0.25), 'dark');
    lit(420, 214, 9, 4.5, '#ff7a2c', 0.6);
    add(slab([[514, 192], [526, 197], [534, 187], [550, 188], [553, 236], [532, 238], [538, 222], [524, 214], [530, 206]], 11.6, 1.4, 0.3), worn('cream', 'cream2'));
    add(slab([[258, 204], [272, 196], [282, 200], [292, 190], [304, 194], [296, 210], [280, 216], [270, 210]], 6, 1.4, 0.2), 'cream2');
  }
  // ---- the near plough: three great plates swept back, its cutting edge steel
  add(shell(slab([[452, 384], [510, 300], [554, 262], [564, 334], [504, 378]], 12.5, 2, 0.5)), worn('cream', 'cream2', [], [[520, 312, 548, 284, 3]]));
  add(shell(slab([[304, 410], [420, 270], [500, 238], [550, 238], [542, 302], [454, 386], [362, 414]], 13.4, 2.4, 0.6)), worn('cream', 'cream2', [[400, 400, 500, 262]], [[430, 274, 536, 246, 6], [330, 392, 414, 290, 5]]));
  add(shell(slab([[150, 440], [300, 272], [362, 232], [452, 232], [374, 332], [254, 416], [192, 444]], 14.4, 2.6, 0.7)), worn('cream', 'cream2', [[232, 416, 398, 246]], [[312, 272, 432, 240, 6], [208, 392, 296, 296, 5], [270, 396, 366, 326, 5]]));
  add(rod([152, 441], [252, 418], 14.8, 0.55, 14.8, 0.45), 'steel'); add(rod([152, 440], [236, 344], 14.9, 0.42, 14.8, 0.3), 'steel');
  add(rod([22, 415], [98, 312], -6.6, 0.4, -6.6, 0.3), 'steel');
  for (const [a, b, z] of [[420, 312, 13.6], [324, 366, 14.7], [482, 338, 13.6]]) { add(drum([a - 7, b], [a + 7, b], z, 0.7), 'copper'); }

  // ---- the guard: two armour plates either side of the slot the gun swings in
  const guard = [
    [[186, 190], [226, 198], [226, 240], [150, 240], [140, 232]],
    [[140, 252], [150, 244], [226, 244], [226, 306], [186, 312]],
  ];
  guard.forEach((q, k) => { g = 'blade' + k; if (blades[k]) add(slab(q, 8.6, 2.2, 0.5), worn('cream', 'cream2', k ? [[160, 262, 206, 300]] : [[164, 224, 204, 200]], k ? [[196, 254, 218, 254, 2], [196, 298, 218, 298, 2]] : [[200, 206, 218, 210, 2], [176, 232, 218, 232, 3]])); });

  g = 'hull';
  if (broad !== undefined) for (const [cx, cy, z, size] of BROADSIDE) {
    g = 'turret' + BROADSIDE.findIndex((q) => q[0] === cx);
    // three twin gun turrets, up out of its deck
    const dx = -Math.cos(broad), dy = -Math.sin(broad), q = (u, v) => [cx + (dx * u - dy * v) * S, cy + (dy * u + dx * v) * S];
    add(slab([[cx - 34 * size, cy + 22], [cx - 24 * size, cy + 8], [cx + 24 * size, cy + 8], [cx + 34 * size, cy + 22]], z, 4, 0.3), 'dark');
    for (const v of [0.95 * size, -0.95 * size]) { add(drum(q(0.5, v), q(4.6 * size, v), z + 0.6, 0.5), 'iron'); add(drum(q(4 * size, v), q(5.4 * size, v), z + 0.6, 0.72), 'copper'); }
    add(slab([[cx - 30 * size, cy + 12], [cx - 16 * size, cy - 14 * size], [cx + 22 * size, cy - 14 * size], [cx + 34 * size, cy + 12]], z + 1.4, 5, 0.5), worn('olive', 'olive2'));
    add(slab([[cx - 2, cy - 7], [cx + 16, cy - 7], [cx + 18, cy - 2], [cx - 4, cy - 2]], z + 1.7, 0.5, 0.1), 'black');
  }

  g = 'hull';
  // ---- the searchlight on the bridge roof, its two guns either side of it
  // (the guns follow a moment behind the light, so each turns by itself)
  {
    const [cx, cy] = LAMP_AT;
    const along = (l) => { const dx = -Math.cos(l), dy = -Math.sin(l); return (u, v = 0) => [cx + (dx * u - dy * v) * S, cy + (dy * u + dx * v) * S]; };
    const at = along(light ?? turn ?? 0.12), gun = along(guns ?? light ?? 0.12);
    add(slab([[cx - 30, 142], [cx - 20, 134], [cx + 20, 134], [cx + 30, 142]], 5.4, 4, 0.3), 'dark');
    add(rod([cx, cy], [cx, 136], 3, 1.0), 'dark');
    for (const [v, z] of [[1.55, 9.6], [-1.55, 6.8]]) { g = v > 0 ? 'nearGun' : 'farGun'; add(drum(gun(-1.6, v), gun(1.4, v), z, 0.9), 'iron'); add(drum(gun(1.2, v), gun(5.4, v), z, 0.5), 'dark'); add(drum(gun(4.6, v), gun(5.6, v), z, 0.72), 'copper'); }
    g = 'lamp';
    add(drum(at(-2.4), at(1.5), 8.4, 1.3, 2.0), 'dark'); add(drum(at(1.1), at(2.1), 8.4, 2.3), 'copper');
    add(ball2(...at(1.7), 8.4, 1.9), light === undefined ? 'black' : 'white');
    if (light !== undefined) lit(...at(3), 10, 6, '#ffe6b0', 0.9);
  }

  g = 'hull';
  // ---- holes burnt in its hull, fire inside
  holes.forEach(([a, b, rx, ry], i) => {
    add(ball2(a, b, 7.4, (rx / S) * 1.3, (ry / S) * 1.3, 2.6), (x, y) => { const q = Math.hypot((fromX(x) - a) / rx, (fromY(y) - b) / ry) + (noise(x * 2.3 + i * 7, y * 2.3) - 0.5) * 0.9; return hot ? (q < 0.6 ? 'glow' : q < 0.95 ? 'fire' : 'black') : q < 0.55 ? 'fire' : 'black'; });
    lit(a, b, 12, hot ? 6 : 3.6, hot ? '#ff9a40' : '#ff7a2c', hot ? 0.9 : 0.6);
  });

  // ---- snow lying along its decks and ploughs
  const drift = (x0, y0, x1, y1, z, r, seed) => { const n = Math.ceil(Math.abs(x1 - x0) / 9); for (let i = 0; i <= n; i++) { const u = i / n, q = hash(i, seed); if (q < 0.18) continue; add(ball2(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z, 0.75, r * (0.5 + q), 1.3), 'snow'); } };
  drift(562, 200, 640, 188, 8, 0.45, 1); drift(1150, 192, 1290, 205, 7.4, 0.42, 3); drift(566, 224, 680, 225, 11, 0.36, 4);
  if (stage < 3) { drift(948, 184, 1050, 184, 9, 0.5, 2); drift(840, 138, 896, 138, 5.6, 0.36, 5); }
  if (stage === 1) drift(388, 187, 530, 187, 11.4, 0.42, 6);
  drift(204, 432, 520, 428, 15, 0.7, 7);
  return { parts, lamps };
}
export const paint = (o, k = 4) => sculpt(ship(o), { ...VIEW, k });

// ---- for the game (tools/look/bake-frostbreaker.mjs) ----
// Which way its cannon can point as it's drawn (- down, + up), and its lamp
// and the guns beside it (0 ahead, PI / 2 straight up, on over its own deck).
export const AIMS = Array.from({ length: 21 }, (_, i) => +(-1.35 + i * 0.1275).toFixed(4));
export const TURNS = Array.from({ length: 27 }, (_, i) => +(-0.2 + i * 0.125).toFixed(4));
const MOVING = ['gun', 'blade0', 'blade1', 'lamp', 'nearGun', 'farGun'];
// The ship as `o` says, with only the moving parts named in `show`.
export const some = (o, show = []) => { const a = ship(o), ok = (q) => !MOVING.includes(q.g) || show.includes(q.g); return { parts: a.parts.filter(ok), lamps: a.lamps.filter(ok) }; };
export const only = (o, names) => { const a = ship(o), ok = (q) => names.includes(q.g); return { parts: a.parts.filter(ok), lamps: a.lamps.filter(ok) }; };
export const draw = (a, more = {}, k = 4) => sculpt(a, { ...VIEW, k, ...more });
// What's left of it: burnt black, fires still in it.
const burnt = (h) => '#' + [1, 3, 5].map((i, q) => Math.round(parseInt(h.slice(i, i + 2), 16) * [0.34, 0.3, 0.29][q] + [12, 11, 13][q]).toString(16).padStart(2, '0')).join('');
export const CHARRED = Object.fromEntries(Object.entries(MATS).map(([n, m]) => [n, m.lamp || n === 'snow' ? m : { ...m, ramp: m.ramp.map(burnt), gloss: 0 }]));
// The pieces that fly off it: which part, where its middle is (the painting's
// pixels), and how big a picture it needs (game pixels).
export const BITS = {
  blade0: { g: ['blade0'], mid: [183, 216], size: 12 }, blade1: { g: ['blade1'], mid: [183, 278], size: 12 },
  plate: { g: ['plate'], mid: [208, 200], size: 20 }, shoulder: { g: ['shoulder'], mid: [455, 206], size: 22 },
  mast: { g: ['mast'], mid: [1057, 84], size: 16 }, lamp: { g: ['lamp', 'nearGun', 'farGun'], mid: LAMP_AT, size: 16 },
};
export const at = ([a, b]) => [X(a), Y(b)];
export const inBox = ([a, b]) => [(a - 14) / S + 0.4, (b - 15) / S + 0.4].map((v) => +v.toFixed(2));
