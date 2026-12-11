// Three designs for the Siege Crawler in the new look (level 2's redesign,
// step 4), for the owner to choose from. Not loaded by the game:
// tools/look/crawler-sheet.mjs draws them beside today's Siege Crawler.
//
// Every design keeps what the fight depends on (js/crawlerart.js): the same
// 72 x 52 box, the turret dome on top with the cannon turning at PIVOT
// (25, 12), the flak guns (50, 7) and (55, 7) and the mortar rack (62, 9)
// on the back deck, the hull from y 18 to 37 with its nose sloping back at
// the top, the core behind its armour at CORE (12, 28) on the front, and
// six legs from the hull to the ground at the bottom edge. Built like the
// game's models: one unit = one game pixel, y up, z towards the camera;
// here the model faces left as drawn (no flip), so the low sun on the right
// lights its back and top.
import { Mesh, V, turn } from '../../js/model.js';
import { rod } from '../../js/rustmodels.js';

const CX = 36;
const CY = 26;
// a point given in the box's own coordinates (x right, y down) -> model
const P = (bx, by, z = 0) => [bx - CX, CY - by, z];

// A slab: a flat outline (box coordinates, convex, in order) pushed out
// from zb to zf, with its front and back edges bevelled by `bev`.
function slab(m, poly, zb, zf, bev, mat, part, capMat = mat) {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
  const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  const inset = (p, d) => {
    const dx = p[0] - cx;
    const dy = p[1] - cy;
    const l = Math.hypot(dx, dy) || 1;
    return [p[0] - (dx / l) * d, p[1] - (dy / l) * d];
  };
  const rings = [
    poly.map((p) => P(...inset(p, bev), zf)),
    poly.map((p) => P(p[0], p[1], zf - bev)),
    poly.map((p) => P(p[0], p[1], zb + bev)),
    poly.map((p) => P(...inset(p, bev), zb)),
  ];
  const n = poly.length;
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.quad(rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i], r === 1 ? mat : capMat, part + 's' + i);
    }
  }
  for (const [ring, z] of [[rings[0], zf], [rings[3], zb]]) {
    const c = P(cx, cy, z);
    for (let i = 0; i < n; i++) m.tri(ring[i], ring[(i + 1) % n], c, capMat, part + (z === zf ? 'f' : 'b'));
  }
  return m;
}
// A hole burnt through the armour: ragged char round it, fire inside.
function burn(m, x, y, z, r, id) {
  for (const [dx, dy, k] of [[0, 0, 1.25], [r * 0.5, -r * 0.4, 0.8], [-r * 0.5, r * 0.3, 0.85]]) m.ball(P(x + dx, y + dy, z), (r + 0.8) * k, 'char', 'scorch' + id + dx, { n: 9, m: 3, squash: [1, 0.8, 0.2] });
  m.ball(P(x, y, z + 0.4), r * 0.8, 'ember', 'hole' + id, { n: 8, m: 3, squash: [1, 0.75, 0.25] });
  m.ball(P(x - r * 0.1, y + r * 0.1, z + 0.55), r * 0.45, 'fire', 'holeHot' + id, { n: 8, m: 3, squash: [1, 0.75, 0.25] });
  m.ball(P(x + r * 0.3, y - r * 0.2, z + 0.6), r * 0.35, 'char', 'holeDark' + id, { n: 6, m: 3, squash: [1, 1, 0.2] });
  m.ball(P(x - r * 0.2, y - r * 0.5, z + 0.7), r * 0.3, 'glow', 'flame' + id, { n: 6, m: 3, squash: [0.7, 1.4, 0.2] });
}
// A glowing core: rings of light, deep red outside to white-hot in the
// middle (the lamps' colours stay bright whichever way they face).
function glowCore(m, x, y, z, r) {
  m.ball(P(x, y, z), r, 'coreA', 'coreA', { n: 12, m: 4, squash: [1, 1, 0.25] });
  m.ball(P(x, y, z + 0.3), r * 0.68, 'coreB', 'coreB', { n: 10, m: 4, squash: [1, 1, 0.25] });
  m.ball(P(x + 0.4, y - 0.4, z + 0.6), r * 0.32, 'core', 'core', { n: 8, m: 3, squash: [1, 1, 0.25] });
}
// A box given in box coordinates (x0..x1, y0..y1), z0..z1.
const bx = (m, x0, y0, x1, y1, z0, z1, mat, part) => m.box(P(x0, y1, z0), P(x1, y0, z1), mat, part);
// The cannon's direction from its aim angle (0 = straight left, up and over).
const aimDir = (ang) => [-Math.cos(ang), Math.sin(ang), 0];

// The legs: hips on the hull, knees raised high like a spider's, feet on
// the ground at the bottom edge (the same places as today's drawing).
function legs(m, step, walking, style) {
  for (const front of [false, true]) {
    const hips = front ? [16, 36, 56] : [22, 42, 62];
    const z = front ? 10.5 : -9;
    hips.forEach((hx, i) => {
      const ph = step + i * 2.1 + (front ? 0 : Math.PI);
      const sway = Math.sin(ph) * 3 * walking;
      const lift = Math.max(0, Math.cos(ph)) * 3 * walking;
      const hip = P(hx, 35, z * 0.75);
      const knee = P(hx - 4 + sway, 29 - lift, z);
      const foot = P(hx - 8 + sway * 1.6, 51 - lift, z + (front ? 1 : -1));
      style(m, hip, knee, foot, front ? 'n' + i : 'f' + i, front);
    });
  }
}

// ============================================================ 1 Faithful
// Today's Siege Crawler rebuilt as a lit model: gunmetal armour (cool, so
// it stands out on the red canyon), riveted plates, a domed turret with a
// glowing vision slit, twin flak guns and a mortar rack on the back deck,
// spider legs with hydraulic rods; its core a white-hot furnace behind two
// sliding plates.
const IRON = {
  coreA: ['#5a1a0c', '#8a2c12', '#b0401a', '#c8501e', '#d8602a'],
  coreB: ['#8a2c12', '#c0481c', '#e0682a', '#f08a3a', '#f8a04a'],
  core: ['#b0401a', '#e0682a', '#f8a04a', '#ffd08a', '#fff1cf'],
  ember: ['#5a1a0c', '#7a220e', '#a02a10', '#c03a14', '#d8501c'],
  iron: ['#171a26', '#2a2f42', '#424a62', '#636c8a', '#949db6'],
  dark: ['#0f1118', '#1d202c', '#2e3242', '#434a5e', '#5e6680'],
  rust: ['#34120d', '#682418', '#9c3a22', '#c85e34', '#ea985c'],
  brass: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  glow: ['#cf5136', '#f2864e', '#ffb46a', '#ffd9a0', '#fff1cf'],
  core: ['#b0401a', '#e0682a', '#f8a04a', '#ffd08a', '#fff4d8'],
  fire: ['#a02a10', '#d8501c', '#f2862e', '#ffbe5c', '#ffe7a6'],
  char: ['#0c0a0e', '#19151a', '#271f24', '#372c30', '#4a3a3c'],
  sight: ['#7a1414', '#b02020', '#e04030', '#ff7050', '#ffb090'],
};
const HULL = [[14, 18], [64, 18], [70, 26], [66, 37], [6, 37], [4, 30]];
function faithful({ stage = 0, hatch = 0, step = 0, walking = 1, ang = 0.3 } = {}) {
  const m = new Mesh();
  legs(m, step, walking, (m, hip, knee, foot, id, front) => {
    const mat = front ? 'iron' : 'dark';
    rod(m, hip, knee, front ? 2.1 : 1.6, mat, 'thigh' + id, 6);
    rod(m, knee, foot, front ? 1.8 : 1.4, mat, 'shin' + id, 6);
    if (front) rod(m, V.add(hip, [1.4, 0, 0.8]), V.add(V.mix(knee, foot, 0.35), [1.2, 0, 0.8]), 0.45, 'brass', 'piston' + id, 4);
    m.ball(knee, front ? 2.7 : 2.1, mat, 'knee' + id, { n: 8, m: 4 });
    if (front) m.ball(V.add(knee, [0, 0, 2.2]), 0.8, 'brass', 'kneeBolt' + id, { n: 6, m: 3 });
    m.box(V.add(foot, [-3.5, -0.4, -1.6]), V.add(foot, [3.5, 1.2, 1.6]), mat, 'foot' + id);
  });
  // the hull: armour slab, a darker belly, a deck plate
  slab(m, HULL, -9, 9, 1.4, 'iron', 'hull');
  bx(m, 10, 33, 66, 37.5, -9.6, 9.6, 'dark', 'belly');
  // seams and rivets along the plates
  for (const x of [24, 38, 52]) bx(m, x, 19, x + 0.5, 36, 9.05, 9.4, 'dark', 'seam' + x);
  for (let x = 12; x < 66; x += 4.5) {
    bx(m, x, 19.5, x + 0.7, 20.2, 9.0, 9.5, 'iron', 'rivetT' + x);
    bx(m, x, 31.6, x + 0.7, 32.3, 9.0, 9.5, 'iron', 'rivetB' + x);
  }
  if (stage === 0) {
    // side skirts of extra armour (blown off at the first stage break)
    for (const [x0, x1] of [[16, 32], [34, 50], [52, 66]]) {
      slab(m, [[x0, 21], [x1, 21], [x1 - 1, 31], [x0 + 1, 31]], 9.3, 11, 0.6, 'iron', 'skirt' + x0);
      for (const x of [x0 + 2, x1 - 3]) bx(m, x, 22, x + 0.8, 22.8, 10.9, 11.4, 'brass', 'bolt' + x0 + x);
    }
  } else {
    // armour gone: ribs, pipes and rust underneath
    for (const x of [18, 28, 40, 50, 60]) bx(m, x, 20, x + 1.5, 32, 8.6, 10, 'dark', 'rib' + x);
    rod(m, P(16, 24, 9.8), P(64, 24, 9.8), 0.6, 'rust', 'pipeA', 6);
    rod(m, P(18, 28, 9.8), P(62, 29, 9.8), 0.5, 'brass', 'pipeB', 6);
    for (const [x, y] of [[30, 26], [46, 22], [56, 30]]) bx(m, x, y, x + 4, y + 2, 9.2, 9.6, 'rust', 'rustPatch' + x);
  }
  if (stage === 2) {
    // burning: holes torn in it, glowing, ringed with char
    for (const [x, y, r] of [[30, 23, 3], [50, 27, 2.6], [60, 21, 2]]) burn(m, x, y, 10, r, x);
  }
  // the core in the nose, behind two plates sliding apart
  m.ball(P(12, 28, 9.1), 6.2, 'dark', 'recess', { n: 12, m: 3, squash: [1, 1, 0.12] });
  glowCore(m, 12, 28, 9.3, 5);
  const gap = 6 * hatch;
  bx(m, 5.5, 21.5 - gap, 18.5, 28 - gap, 9.6, 11.2, 'iron', 'plateUp');
  bx(m, 5.5, 28 + gap, 18.5, 34.5 + gap, 9.6, 11.2, 'iron', 'plateDn');
  for (const yy of [22.5 - gap, 32.6 + gap]) for (const xx of [7, 11.5, 16]) bx(m, xx, yy, xx + 0.8, yy + 0.8, 11.1, 11.5, 'brass', 'hatchBolt' + xx + yy);
  // the turret: a dome with a mantlet and the vision slit
  m.ball(P(34, 18.5, 0), 12.5, 'iron', 'dome', { n: 14, m: 6, squash: [1, 1.08, 0.72], to: Math.PI / 2 });
  m.lathe([[-11.5, 0.9, 9], [11.5, 0.9, 9]], 14, 'dark', 'ring', { cz: 0 });
  bx(m, 20.5, 8.5, 28, 15.5, -4.5, 4.5, 'iron', 'mantlet');
  bx(m, 26.5, 9.6, 32, 11, 6.2, 7.4, stage === 2 ? 'char' : 'sight', 'slit');
  // the cannon: barrel, bands, muzzle brake
  const d = aimDir(ang);
  const piv = P(25, 12, 0);
  const end = V.add(piv, V.mul(d, 18));
  rod(m, piv, end, 1.9, 'iron', 'barrel', 8);
  rod(m, V.add(piv, V.mul(d, 7)), V.add(piv, V.mul(d, 8.5)), 2.3, 'dark', 'band', 8);
  rod(m, V.add(piv, V.mul(d, 15.5)), V.add(piv, V.mul(d, 19.5)), 3, 'dark', 'brake', 8);
  // flak guns: twin barrels on swivels
  bx(m, 47.5, 14, 57.5, 18.5, -4, 4, 'iron', 'flakBase');
  for (const [i, g] of [[0, [50, 7]], [1, [55, 7]]]) {
    m.ball(P(g[0] + 0.5, 13.5, 1), 2.4, 'iron', 'flakMount' + i, { n: 8, m: 3, to: Math.PI / 2 });
    rod(m, P(g[0], 13, 0.6), P(g[0] - 4, g[1], 0.6), 0.6, 'dark', 'flakA' + i, 5);
    rod(m, P(g[0] + 1.2, 13, 1.6), P(g[0] - 2.8, g[1], 1.6), 0.6, 'dark', 'flakB' + i, 5);
  }
  // the mortar rack: three short tubes tipped back
  for (let i = 0; i < 3; i++) rod(m, P(59 + i * 2.6, 17, -2 + i * 2), P(61 + i * 2.6, 7.5, -2 + i * 2), 1.1, i === 1 ? 'dark' : 'iron', 'tube' + i, 6);
  // the drone bay hatch and the mine hatch
  bx(m, 41, 28, 48, 32, 9.1, 9.7, 'dark', 'bay');
  bx(m, 33, 17.4, 39, 18.6, -3, 3, 'dark', 'mineHatch');
  // exhaust stacks at the back
  for (const z of [-5, -1]) rod(m, P(66, 20, z), P(68, 13, z), 1.1, 'dark', 'stack' + z, 6);
  return m;
}

// ============================================================ 2 Pirate siege engine
// The Dust Pirates' own war walker: scrap-iron armour bolted over a plank
// frame, a canvas awning over the back deck, a riveted cupola with a brass
// lantern, swivel guns, mortar tubes strapped in brass, a boiler with tall
// smoking stacks; its core the boiler's firebox, whose iron doors swing
// open. Its armour is dark scrap iron so it still stands out on the canyon.
const SCRAP = {
  coreA: ['#5a1a0c', '#8a2c12', '#b0401a', '#c8501e', '#d8602a'],
  coreB: ['#8a2c12', '#c0481c', '#e0682a', '#f08a3a', '#f8a04a'],
  core: ['#b0401a', '#e0682a', '#f8a04a', '#ffd08a', '#fff1cf'],
  ember: ['#5a1a0c', '#7a220e', '#a02a10', '#c03a14', '#d8501c'],
  scrap: ['#16110f', '#2a221e', '#453832', '#66554a', '#8c7664'],
  dark: ['#0e0b0a', '#1a1512', '#2a221d', '#3c312a', '#54453a'],
  rust: ['#2a0f0a', '#4e1c13', '#74301c', '#9a4a2a', '#c0703f'],
  plank: ['#24150e', '#462a19', '#6c4427', '#936339', '#b98958'],
  canvas: ['#4a3a2c', '#7d6650', '#b39a78', '#dcc8a2', '#f3e6c8'],
  brass: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  glow: ['#cf5136', '#f2864e', '#ffb46a', '#ffd9a0', '#fff1cf'],
  core: ['#b0401a', '#e0682a', '#f8a04a', '#ffd08a', '#fff4d8'],
  fire: ['#a02a10', '#d8501c', '#f2862e', '#ffbe5c', '#ffe7a6'],
  char: ['#0c0a0e', '#19151a', '#271f24', '#372c30', '#4a3a3c'],
  sight: ['#7a1414', '#b02020', '#e04030', '#ff7050', '#ffb090'],
};
function pirate({ stage = 0, hatch = 0, step = 0, walking = 1, ang = 0.3 } = {}) {
  const m = new Mesh();
  legs(m, step, walking, (m, hip, knee, foot, id, front) => {
    // timber legs shod and strapped with iron, brass knuckles
    rod(m, hip, knee, front ? 2.2 : 1.7, front ? 'plank' : 'dark', 'thigh' + id, 5);
    rod(m, knee, foot, front ? 1.9 : 1.5, front ? 'plank' : 'dark', 'shin' + id, 5);
    if (front) for (const t of [0.3, 0.7]) rod(m, V.mix(knee, foot, t - 0.06), V.mix(knee, foot, t + 0.06), 2.4, 'scrap', 'strap' + id + t, 5);
    m.ball(knee, front ? 2.6 : 2.0, front ? 'brass' : 'dark', 'knee' + id, { n: 7, m: 4 });
    m.box(V.add(foot, [-3.6, -0.4, -1.6]), V.add(foot, [3.4, 1.4, 1.6]), front ? 'scrap' : 'dark', 'foot' + id);
    if (front) m.box(V.add(foot, [-4.4, -0.4, -0.6]), V.add(foot, [-3.4, 0.6, 0.6]), 'rust', 'toe' + id);
  });
  // the plank frame and the boiler hull
  slab(m, HULL, -8.5, 8.5, 1.0, 'dark', 'frame', 'plank');
  for (const x of [12, 22, 32, 42, 52, 62]) bx(m, x, 19, x + 1.2, 37, 8.4, 9.2, 'dark', 'post' + x);
  // scrap armour plates, each a slightly different size, riveted on
  const plates = stage === 0
    ? [[13, 19, 25, 27], [25, 19, 38, 26], [38, 19, 51, 27], [51, 19, 65, 26], [8, 27, 21, 36], [21, 26, 35, 36], [35, 27, 49, 36], [49, 26, 66, 36]]
    : [[25, 19, 38, 26], [8, 27, 21, 36], [49, 26, 66, 36]];
  plates.forEach(([x0, y0, x1, y1], i) => {
    slab(m, [[x0, y0], [x1, y0 + 0.5], [x1 - 0.5, y1], [x0 + 0.4, y1 - 0.4]], 8.6, 10 + (i % 2) * 0.5, 0.5, i % 3 === 1 ? 'rust' : 'scrap', 'plate' + i);
    for (const [px, py] of [[x0 + 1, y0 + 1], [x1 - 1.8, y0 + 1.4], [x0 + 1, y1 - 1.8], [x1 - 1.8, y1 - 1.8]]) bx(m, px, py, px + 0.8, py + 0.8, 10.2 + (i % 2) * 0.5, 10.7 + (i % 2) * 0.5, 'brass', 'rivet' + i + px + py);
  });
  if (stage === 2) {
    for (const [x, y, r] of [[30, 30, 3], [46, 23, 2.6], [58, 31, 2.2]]) burn(m, x, y, 10.6, r, x);
  }
  // the firebox in the nose: glowing coals behind two iron doors that swing open
  m.ball(P(12, 28, 8.4), 6.4, 'dark', 'recess', { n: 12, m: 3, squash: [1, 1, 0.12] });
  glowCore(m, 12, 28, 8.6, 5.2);
  for (let i = 0; i < 5; i++) bx(m, 7.5 + i * 2.2, 26.6, 8.3 + i * 2.2, 29.4, 9.6, 10.2, 'dark', 'grate' + i);
  const swing = hatch * 1.35;
  for (const s of [-1, 1]) {
    // each door hinged at its outer edge (left door at x 6, right at x 18)
    const hinge = P(s < 0 ? 6 : 18, 28, 10.4);
    const door = new Mesh();
    const w = -s * 6;
    door.box([Math.min(0, w), -6.2, 0], [Math.max(0, w), 6.2, 1.2], 'scrap', 'door' + s);
    door.box([w * 0.8 - 0.5, -0.6, 1.2], [w * 0.8 + 0.5, 0.6, 1.8], 'brass', 'handle' + s);
    m.add(door, (p) => V.add(turn(p, 'y', s < 0 ? -swing : swing), hinge));
  }
  // the cupola: riveted iron, a brass lantern
  m.ball(P(34, 18.5, 0), 12, 'scrap', 'dome', { n: 12, m: 5, squash: [1, 1.1, 0.7], to: Math.PI / 2 });
  for (let a = 0.25; a < Math.PI; a += 0.5) bx(m, 34 - Math.cos(a) * 11.6, 18 - Math.sin(a) * 12.4, 34 - Math.cos(a) * 11.6 + 0.8, 18 - Math.sin(a) * 12.4 + 0.8, 4, 5.2, 'brass', 'domeRivet' + a);
  bx(m, 20.5, 8.5, 28, 15.5, -4.5, 4.5, 'plank', 'mantlet');
  bx(m, 26.5, 9.6, 32, 11, 6.2, 7.4, stage === 2 ? 'char' : 'sight', 'slit');
  m.ball(P(37, 4.6, 0), 1.6, 'glow', 'lantern', { n: 6, m: 3 });
  rod(m, P(37, 6.3, 0), P(37, 2.8, 0), 0.35, 'brass', 'lanternPost', 4);
  // the cannon: a long iron barrel bound in brass hoops
  const d = aimDir(ang);
  const piv = P(25, 12, 0);
  rod(m, piv, V.add(piv, V.mul(d, 18)), 1.9, 'scrap', 'barrel', 8);
  for (const t of [5, 10, 15]) rod(m, V.add(piv, V.mul(d, t)), V.add(piv, V.mul(d, t + 1.1)), 2.3, 'brass', 'hoop' + t, 8);
  rod(m, V.add(piv, V.mul(d, 16.5)), V.add(piv, V.mul(d, 19)), 2.7, 'dark', 'muzzle', 8);
  // the canvas awning over the back deck
  if (stage < 2) m.plate(P(44, 13, -6), P(44, 13, 6), P(64, 16, 6), P(64, 16, -6), [0, 0.3, 0], 'canvas', 'awning');
  rod(m, P(44, 18, 5), P(44, 13, 5), 0.35, 'plank', 'pole1', 4);
  rod(m, P(64, 18, 5), P(64, 16, 5), 0.35, 'plank', 'pole2', 4);
  // swivel guns
  for (const [i, g] of [[0, [50, 7]], [1, [55, 7]]]) {
    rod(m, P(g[0] + 1, 18, 2), P(g[0] + 1, 12.5, 2), 0.5, 'plank', 'swivel' + i, 4);
    rod(m, P(g[0] + 2, 12.5, 2), P(g[0] - 3, g[1], 2), 0.85, 'brass', 'swivelGun' + i, 6);
  }
  // mortar tubes strapped together
  for (let i = 0; i < 3; i++) {
    const a = P(59 + i * 2.4, 17.5, -3 + i * 2);
    const b = P(61.5 + i * 2.4, 7.5, -3 + i * 2);
    rod(m, a, b, 1.15, 'scrap', 'tube' + i, 6);
  }
  rod(m, P(58, 12, 0), P(67, 12, 0), 1.0, 'brass', 'tubeStrap', 4);
  // the boiler's stacks, tall, with brass collars
  for (const [x, z, h] of [[62, -5, 2], [67, -2, 5]]) {
    rod(m, P(x, 19, z), P(x + 1, h, z), 1.2, 'dark', 'stack' + x, 6);
    rod(m, P(x + 0.9, h + 1, z), P(x + 1, h, z), 1.6, 'brass', 'collar' + x, 6);
  }
  bx(m, 41, 28, 48, 32, 9.6, 10.6, 'dark', 'bay');
  bx(m, 33, 17.4, 39, 18.6, -3, 3, 'dark', 'mineHatch');
  // a pirate flag on the back
  rod(m, P(69, 26, -6), P(70, 4, -6), 0.3, 'plank', 'flagpole', 4);
  m.plate(P(70, 4.5, -6), P(70, 9, -6), P(76, 8.2, -5), P(76, 5.6, -5), [0, 0, 0.15], stage === 2 ? 'char' : 'rust', 'flag');
  return m;
}

// ============================================================ 3 Invader war-beast
// The invaders' own machine, which the pirates fight for: a beetle's shell
// of overlapping slate-violet plates, red-lit eyes, insect legs ending in
// spikes, a long ridged lance for a cannon, spines for flak guns, a pod of
// launch tubes; its core a red heart that shows when the shell plates over
// it part.
const BEAST = {
  coreA: ['#3a0808', '#5a0c0c', '#7a1010', '#901818', '#a01c1c'],
  coreB: ['#5a0c0c', '#901818', '#b02020', '#c83028', '#e04030'],
  ember: ['#5a1a0c', '#7a220e', '#a02a10', '#c03a14', '#d8501c'],
  shell: ['#100c18', '#211a30', '#372c4c', '#54466c', '#84729e'],
  dark: ['#0a0810', '#15111e', '#221c2e', '#322940', '#463a58'],
  sinew: ['#2a0e14', '#4a1820', '#6e2630', '#984040', '#c06058'],
  bone: ['#3a3440', '#5a5262', '#827a88', '#b0a8b4', '#dcd6de'],
  eye: ['#7a1414', '#b02020', '#e04030', '#ff7050', '#ffb090'],
  core: ['#7a1010', '#b02020', '#e04030', '#ff7a50', '#ffc4a0'],
  glow: ['#cf5136', '#f2864e', '#ffb46a', '#ffd9a0', '#fff1cf'],
  fire: ['#a02a10', '#d8501c', '#f2862e', '#ffbe5c', '#ffe7a6'],
  char: ['#0c0a0e', '#19151a', '#271f24', '#372c30', '#4a3a3c'],
};
function beast({ stage = 0, hatch = 0, step = 0, walking = 1, ang = 0.3 } = {}) {
  const m = new Mesh();
  legs(m, step, walking, (m, hip, knee, foot, id, front) => {
    const mat = front ? 'shell' : 'dark';
    // a thick upper leg, a thin lower one ending in a spike
    rod(m, hip, knee, front ? 2.5 : 1.9, mat, 'thigh' + id, 6);
    rod(m, knee, V.mix(knee, foot, 0.8), front ? 1.6 : 1.2, mat, 'shin' + id, 6);
    rod(m, V.mix(knee, foot, 0.8), foot, front ? 0.9 : 0.7, 'bone', 'spike' + id, 5);
    rod(m, knee, V.add(knee, [-1.5, 3.2, 0]), 0.6, 'bone', 'kneeSpine' + id, 4);
    m.ball(knee, front ? 2.4 : 1.8, 'sinew', 'joint' + id, { n: 7, m: 4 });
  });
  // the body: a rounded shell, dark underneath
  m.lathe([[-33, 3, 6, -2], [-28, 8.5, 9.5, -1], [-14, 10, 10.5, -1], [6, 10, 10.5, -1], [24, 9, 10, -1.5], [32, 5, 7, -3], [34.5, 1.5, 3, -4]], 14, (r, i, up) => (up ? 'shell' : 'dark'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow: 0.75 });
  // overlapping armour bands round it, each one's rear edge raised (the
  // front ones blow off at stage 2), and a row of spines along the top
  const bands = stage === 0 ? [[-29, -20], [-20, -10], [-10, 0], [0, 10], [10, 20], [20, 29]] : [[-10, 0], [20, 29]];
  bands.forEach(([x0, x1], i) => {
    const h = (x) => (x < -20 ? 9.6 : x > 20 ? 9.4 : 10.6);
    m.lathe([[x0, h(x0) + 0.2, h(x0) + 0.6, -1], [x1, h(x1) + 1.0, h(x1) + 1.3, -1]], 14, (r, j, up) => (up ? 'shell' : 'dark'), 'band' + i, { pow: 0.7, caps: false });
  });
  for (let x = -24; x <= 24; x += 8) rod(m, [x, 9.5, 0], [x - 2.5, 13.2, 0], 0.7, 'bone', 'backSpine' + x, 4);
  if (stage > 0) {
    // exposed: ribs and glowing sinew where plates were
    for (const x of [-26, -18, -10, 4, 12]) rod(m, [x, 9, 6], [x, -4, 10.5], 0.7, 'bone', 'rib' + x, 5);
    m.ball([-14, 2, 8.5], 6, 'sinew', 'muscle', { n: 10, m: 4, squash: [2, 0.8, 0.4] });
  }
  if (stage === 2) {
    for (const [x, y, r] of [[30, 24, 3], [48, 28, 2.6], [58, 22, 2]]) burn(m, x, y, 10.6, r, x);
  }
  // the heart in the front, behind two shell plates that part
  glowCore(m, 12, 28, 10.2, 5.2);
  for (const s of [-1, 1]) {
    const lid = new Mesh();
    lid.ball([0, 0, 0], 1, 'shell', 'lid' + s, { n: 10, m: 3, squash: [7, 4.2, 3.2], from: s < 0 ? 0 : Math.PI / 2, to: s < 0 ? Math.PI / 2 : Math.PI });
    m.add(lid, (p) => V.add(p, P(12, 28 + s * (1.8 + 4.5 * hatch), 10.6)));
  }
  // the head: a ridged dome with a cluster of red eyes
  m.ball(P(33, 18, 0), 12, 'shell', 'head', { n: 14, m: 6, squash: [1, 1.08, 0.72], to: Math.PI / 2 });
  for (const a of [0.5, 1.0, 1.55, 2.1, 2.6]) rod(m, P(33 - Math.cos(a) * 11, 18 - Math.sin(a) * 12, 0), P(33 - Math.cos(a) * 14.5, 18 - Math.sin(a) * 15, 0), 0.5, 'bone', 'crest' + a, 4);
  const eyes = stage === 2 ? [[27, 10.5], [30, 9.5]] : [[27, 10.5], [30, 9.5], [27.5, 13], [30.5, 12.2]];
  eyes.forEach(([x, y], i) => m.ball(P(x, y, 7), 1.05, 'eye', 'eye' + i, { n: 6, m: 3 }));
  // the lance: a long ridged barrel growing from the head
  const d = aimDir(ang);
  const piv = P(25, 12, 0);
  rod(m, V.sub(piv, V.mul(d, 2)), V.add(piv, V.mul(d, 14)), 2.1, 'shell', 'lance', 8);
  rod(m, V.add(piv, V.mul(d, 14)), V.add(piv, V.mul(d, 19)), 1.3, 'bone', 'lanceTip', 6);
  for (const t of [3, 7, 11]) rod(m, V.add(piv, V.mul(d, t)), V.add(piv, V.mul(d, t + 1)), 2.6, 'dark', 'ridge' + t, 8);
  m.ball(V.add(piv, V.mul(d, 19)), 1.2, 'eye', 'lanceGlow', { n: 6, m: 3 });
  // spines that spit flak
  for (const [i, g] of [[0, [50, 7]], [1, [55, 7]]]) {
    rod(m, P(g[0] + 2, 16, 3), P(g[0] - 2, g[1], 3), 1.0, 'bone', 'spine' + i, 5);
    m.ball(P(g[0] - 2, g[1], 3), 0.8, 'eye', 'spineTip' + i, { n: 6, m: 3 });
  }
  // a pod of launch tubes on the back
  m.ball(P(63, 13, 0), 5, 'sinew', 'pod', { n: 10, m: 5, squash: [0.8, 1, 0.8] });
  for (let i = 0; i < 3; i++) m.ball(P(60 + i * 3, 9, -2 + i * 2), 1.0, 'eye', 'podMouth' + i, { n: 6, m: 3 });
  return m;
}

const BASE = {
  light: [0.7, 0.55, 0.45],
  rim: [0.85, 0.25, -0.45],
  rimColor: '#ffd29a',
  ink: '#0b0810',
  base: 0.85,
};
export const DESIGNS = [
  { name: 'FAITHFUL', build: faithful, look: { ...BASE, mats: IRON, flat: ['glow', 'core', 'coreA', 'coreB', 'ember', 'fire', 'sight'] } },
  { name: 'PIRATE SIEGE ENGINE', build: pirate, look: { ...BASE, mats: SCRAP, flat: ['glow', 'core', 'coreA', 'coreB', 'ember', 'fire', 'sight'] } },
  { name: 'INVADER WAR-BEAST', build: beast, look: { ...BASE, mats: BEAST, flat: ['eye', 'core', 'coreA', 'coreB', 'ember', 'fire', 'glow'] } },
];
export const BOX = { w: 72, h: 52 };
