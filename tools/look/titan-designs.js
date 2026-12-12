// Three new looks for the Mesa Titan (after the owner found the first one
// "weird": a pile of round purple lumps, no face, pipe arms). Not loaded by
// the game: tools/look/titan-designs-sheet.mjs draws them beside the first
// draft (tools/look/titan-model.js). Each is carved, layered rock in the canyon's own
// colours, blocky rather than round, with a real face and stone arms:
//   A  SANDSTONE GIANT  stacked bands of ochre and red sandstone
//   B  LIVING MESA      a cliff that stood up: mesas for shoulders and head
//   C  BOUND GOLEM      sandstone blocks clamped in the invaders' dark iron
// Same parts, joints and poses as the draft (titanMesh's pose), so any of
// them can drop into the fight as planned. One unit = one game pixel, y up,
// z towards the camera, the waist at the origin, facing left.
import { Mesh, V, turn, rockMesh } from '../../js/model.js';
import { rod } from '../../js/rustmodels.js';
import { TITAN_MATS, SHOULDER, NECK, titanLedge } from './titan-model.js';

export const MATS = {
  ...TITAN_MATS,
  ochre: ['#2e1810', '#5a3220', '#8a4e30', '#b06e40', '#cc8c58'],
  red: ['#24100f', '#46201c', '#6e3226', '#9a4a30', '#c0683e'],
  deep: ['#160a0e', '#2a1218', '#421c20', '#5e2a28', '#7c3a30'],
  iron: ['#101218', '#1e222c', '#323846', '#4c5466', '#727c92'],
  cliff: ['#1a0c10', '#33181c', '#56282a', '#7e3e32', '#a8583e'],
};
// Lit from behind by the low sun (it stands between you and the sunset):
// the faces towards you in shadow, its top and sun-side edges blazing.
export const LOOK = {
  mats: MATS,
  light: [0.6, 0.6, 0.12],
  rim: [0.9, 0.3, -0.3],
  rimColor: '#ffc27a',
  ink: '#0b0608',
  base: 0.75,
  gain: 3.6,
  flat: ['seam', 'seamDim', 'ember', 'coreA', 'coreB', 'core'],
};

// ---- helpers ----
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function glowCore(m, c, r, part) {
  m.ball(c, r, 'coreA', part + 'A', { n: 18, m: 4, squash: [1, 1, 0.35] });
  m.ball(V.add(c, [0, 0, 0.4]), r * 0.68, 'coreB', part + 'B', { n: 14, m: 4, squash: [1, 1, 0.35] });
  m.ball(V.add(c, [0.3, 0.3, 0.8]), r * 0.32, 'core', part + 'C', { n: 8, m: 3, squash: [1, 1, 0.35] });
}
function crystal(m, base, dir, len, r, mat, part) {
  const d = V.norm(dir);
  const helper = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = V.norm(V.cross(d, helper));
  const w = V.cross(u, d);
  const ring = (at, rr) => Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return V.add(at, V.add(V.mul(u, Math.cos(a) * rr), V.mul(w, Math.sin(a) * rr)));
  });
  const r0 = ring(base, r * 0.8);
  const r1 = ring(V.add(base, V.mul(d, len * 0.7)), r);
  const tip = V.add(base, V.mul(d, len));
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    m.quad(r0[i], r0[j], r1[j], r1[i], mat, part + 's' + i);
    m.tri(r1[i], r1[j], tip, mat, part + 't' + i);
  }
}
// A box (x0..x1, y0..y1, z0..z1).
const box = (m, x0, y0, z0, x1, y1, z1, mat, part) => m.box([x0, y0, z0], [x1, y1, z1], mat, part);
// Layered rock: a block from y0 to y1 cut into strata `band` tall, each a
// little in or out (weathered), alternating materials.
function strata(m, x0, x1, y0, y1, z0, z1, mats, band, part, seed = 1) {
  let i = 0;
  for (let y = y0; y < y1 - 0.01; y += band, i++) {
    const h = Math.min(band, y1 - y);
    const t = (y - y0) / Math.max(1, y1 - y0);
    const inset = (hash(seed * 13 + i) - 0.5) * 1.6;
    const zi = (hash(seed * 7 + i) - 0.5) * 1.4;
    const xa = typeof x0 === 'function' ? x0(t) : x0;
    const xb = typeof x1 === 'function' ? x1(t) : x1;
    box(m, xa - inset, y, z0 + zi * 0.5, xb + inset, y + h, z1 + zi, mats[i % mats.length], part + i);
  }
}
// A square beam from a to b, w wide, d deep, in layers `band` long.
function beam(m, a, b, w, d, mats, band, part, seed = 1) {
  const dir = V.sub(b, a);
  const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const x = V.norm(dir);
  const z = [0, 0, 1];
  const y = V.norm(V.cross(z, x));
  const zz = V.cross(x, y);
  const local = new Mesh();
  let i = 0;
  for (let s = 0; s < len - 0.01; s += band, i++) {
    const l = Math.min(band, len - s);
    const k = 1 + (hash(seed * 11 + i) - 0.5) * 0.18;
    local.box([s, (-w / 2) * k, (-d / 2) * k], [s + l, (w / 2) * k, (d / 2) * k], mats[i % mats.length], part + i);
  }
  return m.add(local, (p) => V.add(a, V.add(V.mul(x, p[0]), V.add(V.mul(y, p[1]), V.mul(zz, p[2])))));
}
// Where the elbow goes (and how far the hidden ram slides out), as in the
// draft: two bones, the forearm sliding out along a ram for long reaches.
const UPPER = 26;
const FORE = 24;
const RAM_MAX = 28;
function bones(S, F, bend) {
  const d = V.sub(F, S);
  const dist = Math.hypot(d[0], d[1], d[2]);
  const dir = V.norm(d);
  const side = V.norm([-dir[1] * bend, dir[0] * bend, 0]);
  let E;
  let ram = 0;
  if (dist >= UPPER + FORE - 1) {
    ram = Math.min(RAM_MAX, dist - (UPPER + FORE) + 3);
    E = V.add(V.add(S, V.mul(dir, UPPER * 0.97)), V.mul(side, 4));
  } else {
    const a = Math.max(0.05, Math.acos(Math.min(1, (UPPER * UPPER + dist * dist - FORE * FORE) / (2 * UPPER * dist))));
    E = V.add(S, V.add(V.mul(dir, Math.cos(a) * UPPER), V.mul(side, Math.sin(a) * UPPER)));
  }
  const fdir = V.norm(V.sub(F, E));
  return { E, fdir, ram, W: V.sub(F, V.mul(fdir, FORE * 0.55)) };
}
// Crystals on a fist's knuckles (1 whole .. 0 broken).
function knuckles(m, fp, fdir, crystals, hot, stage, part, spread = 4.6, out = 7.5) {
  const kdir = V.norm(V.add(fdir, [0, 0, 0.35]));
  const up = V.norm(V.cross(kdir, [0, 0, 1]));
  const big = stage > 0 ? 1.75 : 1.5;
  crystals.forEach((c, i) => {
    const base = V.add(V.add(fp, V.mul(kdir, out)), V.mul(up, (i - 1) * spread));
    const dir = V.add(kdir, V.mul(up, (i - 1) * 0.35));
    if (c >= 1) crystal(m, base, dir, 6 * big, 1.7 * big, hot ? 'hot' : 'crystal', part + 'crystal' + i);
    else if (c > 0) crystal(m, base, dir, (1.5 + 4 * c) * big, (0.8 + 0.8 * c) * big, 'dim', part + 'regrow' + i);
    else m.ball(base, 1.3, 'dark', part + 'stub' + i, { n: 6, m: 3 });
  });
}

// Faceted rock (cut stone, not round lumps) with layers: a rock of size
// [sx, sy, sz] at c whose faces take their colour from their height, so the
// canyon's stripes run across it. band(y, seed) -> material. flatTop: cut it
// off flat at that height (local, -1..1), the cut face sunlit (a mesa top).
function rock(m, c, size, seed, band, part, { flatTop = null, rot = [], detail = 1 } = {}) {
  const r = rockMesh(seed, 1, detail, 'x');
  const place = (p) => {
    let q = [p[0], flatTop !== null ? Math.min(p[1], flatTop) : p[1], p[2]];
    q = [q[0] * size[0], q[1] * size[1], q[2] * size[2]];
    for (const [ax, an] of rot) q = turn(q, ax, an);
    return V.add(q, c);
  };
  // (each facet stays flat, but is cut into smaller pieces so the
  // stripes running across it follow their own heights)
  const split = (A, B, C, n) => {
    if (n === 0) return [[A, B, C]];
    const ab = V.mix(A, B, 0.5), bc = V.mix(B, C, 0.5), ca = V.mix(C, A, 0.5);
    return [...split(A, ab, ca, n - 1), ...split(ab, B, bc, n - 1), ...split(ca, bc, C, n - 1), ...split(ab, bc, ca, n - 1)];
  };
  const big = Math.max(size[0], size[1], size[2]);
  for (const [a0, b0, c0] of r.tris) {
    const top = flatTop !== null && a0[1] >= flatTop && b0[1] >= flatTop && c0[1] >= flatTop;
    for (const [A, B, C] of split(place(a0), place(b0), place(c0), big > 14 ? 3 : big > 7 ? 2 : 1)) {
      const y = (A[1] + B[1] + C[1]) / 3;
      m.tri(A, B, C, top ? 'rim' : band(y, seed), part);
    }
  }
  return m;
}
// Layer patterns: which colour a face at height y takes.
const layers = (list, h) => (y) => list[Math.floor((y + 200) / h) % list.length];
const SANDSTONE = layers(['ochre', 'ochre', 'red', 'ochre', 'ochre', 'deep', 'red'], 2.2);
const CLIFF = layers(['cliff', 'cliff', 'red', 'cliff', 'deep', 'cliff', 'ochre'], 2.4);
// A stone limb from a to b: a faceted rock stretched along it.
function stoneLimb(m, a, b, r, seed, band, part) {
  const d = V.sub(b, a);
  const len = Math.hypot(d[0], d[1], d[2]) || 1;
  const ang = Math.atan2(d[1], d[0]);
  return rock(m, V.mix(a, b, 0.5), [len * 0.56, r, r], seed, band, part, { rot: [['z', ang]] });
}
// Carved stone: a flat outline (x, y; convex, in order) pushed out from zb
// to zf with chiselled (bevelled) edges, its faces cut small so the
// stripes follow their heights. flatTop: faces facing straight up are
// sunlit (a mesa top).
function carve(m, poly, zb, zf, bev, band, part, { flatTop = false, xform = (p) => p } = {}) {
  const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
  const cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  const inset = (p, d) => {
    const dx = p[0] - cx, dy = p[1] - cy;
    const l = Math.hypot(dx, dy) || 1;
    return [p[0] - (dx / l) * d, p[1] - (dy / l) * d];
  };
  const rings = [
    poly.map((p) => [...inset(p, bev), zf]),
    poly.map((p) => [p[0], p[1], zf - bev]),
    poly.map((p) => [p[0], p[1], zb + bev]),
    poly.map((p) => [...inset(p, bev), zb]),
  ];
  const split = (A, B, C, n) => {
    if (n === 0) return [[A, B, C]];
    const ab = V.mix(A, B, 0.5), bc = V.mix(B, C, 0.5), ca = V.mix(C, A, 0.5);
    return [...split(A, ab, ca, n - 1), ...split(ab, B, bc, n - 1), ...split(ca, bc, C, n - 1), ...split(ab, bc, ca, n - 1)];
  };
  const put = (A, B, C, up) => {
    const size = Math.max(Math.hypot(...V.sub(A, B)), Math.hypot(...V.sub(B, C)), Math.hypot(...V.sub(C, A)));
    for (const [a, b, c] of split(xform(A), xform(B), xform(C), size > 16 ? 5 : size > 7 ? 4 : size > 3 ? 3 : 2)) {
      m.tri(a, b, c, flatTop && up ? 'rim' : band((a[1] + b[1] + c[1]) / 3), part);
    }
  };
  const n = poly.length;
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const up = r === 1 && Math.abs(poly[i][1] - poly[j][1]) < 0.5 && poly[i][1] > cy;
      put(rings[r][i], rings[r][j], rings[r + 1][j], up);
      put(rings[r][i], rings[r + 1][j], rings[r + 1][i], up);
    }
  }
  for (const [ring, z] of [[rings[0], zf], [rings[3], zb]]) for (let i = 0; i < n; i++) put(ring[i], ring[(i + 1) % n], [cx, cy, z], false);
  return m;
}
// A carved block along a limb from a to b: an octagon-ish section w wide.
function carvedLimb(m, a, b, w, band, part) {
  const d = V.sub(b, a);
  const len = Math.hypot(d[0], d[1]) || 1;
  const ang = Math.atan2(d[1], d[0]);
  const h = w / 2;
  const poly = [[0, -h * 0.7], [len * 0.12, -h], [len * 0.88, -h], [len, -h * 0.7], [len, h * 0.7], [len * 0.88, h], [len * 0.12, h], [0, h * 0.7]];
  return carve(m, poly, -h * 0.95, h * 0.95, Math.min(2, w * 0.2), band, part, { xform: (p) => V.add(turn(p, 'z', ang), [a[0], a[1], (a[2] + b[2]) / 2 + p[2] - p[2]]).map((v, i) => (i === 2 ? (a[2] + b[2]) / 2 + p[2] : v)) });
}
// The carved body shared by the looks: a narrow waist, a chest that
// widens like a wedge, chiselled shoulder blocks standing out past it, the
// head sunk low between them (a hunched giant); its hurt stages in cracks
// of light, then fire and the heart.
function stoneBody(m, stage, heart, band, opts = {}) {
  carve(m, [[-14, 0], [14, 0], [21, 18], [27, 40], [20, 50], [-20, 50], [-27, 40], [-21, 18]], -11, 12, 3, band, 'torso');
  for (const s of [-1, 1]) {
    const o = (x) => s * x;
    carve(m, s < 0 ? [[o(40), 42], [o(37), 36], [o(22), 34], [o(18), 46], [o(22), 56], [o(36), 56]].reverse() : [[o(40), 42], [o(37), 36], [o(22), 34], [o(18), 46], [o(22), 56], [o(36), 56]], -11, 11, 2.6, band, 'shoulder' + s, { flatTop: true });
  }
  if (stage > 0) {
    carve(m, [[-13, 20], [6, 20], [9, 34], [5, 44], [-12, 44], [-15, 32]], 10, 12.6, 1, () => 'dark', 'chestHole');
    rod(m, [-11, 23, 12.8], [-9, 41, 12.8], 1.1, 'steel', 'ribA', 6);
    rod(m, [3, 23, 12.8], [2, 41, 12.8], 1.1, 'steel', 'ribB', 6);
    glowCore(m, [-3, 32, 12.8], 4.3, 'furnace');
    for (const [a, b] of [[[-24, 38, 12.4], [-17, 46, 12.4]], [[14, 44, 12.4], [21, 30, 12.4]], [[-10, 6, 12.4], [-3, 2, 12.4]]]) rod(m, a, b, 0.6, 'seam', 'crack' + a[0], 4);
  }
  if (stage === 2) {
    for (const [a, b] of [[[-22, 26, 12.6], [-15, 18, 12.6]], [[10, 12, 12.6], [18, 20, 12.6]], [[-36, 46, 11.4], [-28, 52, 11.4]], [[26, 52, 11.4], [36, 46, 11.4]]]) rod(m, a, b, 0.7, 'ember', 'burn' + a[0] + a[1], 4);
    if (heart > 0) glowCore(m, [-3, 32, 14], 4 + heart * 1.6, 'heart');
    else crystal(m, [-3, 29, 12.8], [0, 1, 0.6], 6, 2.4, 'dim', 'heartShut');
  }
}
// Its head: carved, sunk between the shoulders, a heavy brow over two
// slits of light (the brow lifts to bare its eye), a jutting jaw.
function stoneHead(m, stage, visor, eye, band, opts = {}) {
  carve(m, [[-9, -9], [8, -9], [10, -2], [9, 8], [-9, 8], [-11, -2]], -8, 9, 2.2, band, 'skull', { flatTop: !!opts.flatTop });
  carve(m, [[-8, -12], [7, -12], [8, -8], [-9, -8]], 1, 10.5, 1.4, band, 'jaw');
  if (visor > 0 || eye > 0) glowCore(m, [-1.5, 0, 9.6], 3.8 + eye * 1.6, 'eye');
  else for (const x of [-7, 1]) box(m, x, -0.8, 8.9, x + 5, 0.8, 9.6, 'seam', 'slit' + x);
  const brow = new Mesh();
  carve(brow, [[-11, -1.6], [10, -1.6], [11, 1.4], [-12, 1.4]], -1, 3, 1, () => 'deep', 'brow');
  m.add(brow, (p) => V.add(turn(p, 'x', -visor * 1.1), [0, 3.8, 8.6]));
}
// Its arms: carved stone (the forearm and fist bigger than the upper arm),
// a short iron ram hidden in the elbow for long reaches.
function stoneArm(m, S, F, a, stage, part, band, fist = null) {
  const { E, fdir, ram } = bones(S, F, a.bend ?? 1);
  carvedLimb(m, S, E, 11, band, part + 'upper');
  carve(m, [[-6, -4], [-4, -6], [4, -6], [6, -4], [6, 4], [4, 6], [-4, 6], [-6, 4]], -6, 6, 2, band, part + 'elbow', { xform: (p) => V.add(p, E) });
  const fStart = ram > 0 ? V.add(E, V.mul(fdir, ram)) : E;
  if (ram > 0) rod(m, E, V.add(fStart, V.mul(fdir, 4)), 3.4, 'iron', part + 'ram', 8);
  const fEnd = V.add(fStart, V.mul(fdir, FORE * 0.72));
  carvedLimb(m, fStart, fEnd, 13, band, part + 'fore');
  const fp = V.add(fEnd, V.mul(fdir, 6));
  const ang = Math.atan2(fdir[1], fdir[0]);
  const fs = a.open ? [7, 11] : [10, 9.5];
  carve(m, [[-fs[0], -fs[1] * 0.6], [-fs[0] * 0.6, -fs[1]], [fs[0] * 0.6, -fs[1]], [fs[0], -fs[1] * 0.6], [fs[0], fs[1] * 0.6], [fs[0] * 0.6, fs[1]], [-fs[0] * 0.6, fs[1]], [-fs[0], fs[1] * 0.6]], -9, 9, 2.4, band, part + 'fist', { xform: (p) => V.add(turn(p, 'z', ang), fp) });
  if (fist) fist(m, fp, fdir, ang);
  knuckles(m, fp, fdir, a.crystals || [1, 1, 1], a.hot, stage, part, 5, 10.5);
}

// ============================================================ A Sandstone Giant
// Faceted ochre sandstone with red and dark layers running across it.
const sandBody = (m, stage, heart) => stoneBody(m, stage, heart, SANDSTONE);
const sandHead = (m, stage, visor, eye) => stoneHead(m, stage, visor, eye, SANDSTONE);
const sandArm = (m, S, F, a, stage, part) => stoneArm(m, S, F, a, stage, part, SANDSTONE);

// ============================================================ B Living Mesa
// Dark-red cliff rock; its shoulders and head cut flat like mesas, their
// tops sunlit, and a small butte rising from each shoulder; a seam of the
// invaders' machinery glowing up its chest.
function mesaBody(m, stage, heart) {
  stoneBody(m, stage, heart, CLIFF, { mesaShoulders: true });
  for (const [x, h, r] of [[-31, 9, 5], [30, 14, 6], [21, 7, 4]]) carve(m, [[x - r, 55], [x + r, 55], [x + r * 0.8, 55 + h], [x - r * 0.8, 55 + h]], -8, 2, 1.4, CLIFF, 'butte' + x, { flatTop: true });
  rod(m, [-4, 4, 12.4], [-3, 48, 12.4], stage > 0 ? 1.2 : 0.7, stage > 0 ? 'seam' : 'seamDim', 'seam', 6);
}
const mesaHead = (m, stage, visor, eye) => stoneHead(m, stage, visor, eye, CLIFF, { flatTop: 0.6 });
const mesaArm = (m, S, F, a, stage, part) => stoneArm(m, S, F, a, stage, part, CLIFF);

// ============================================================ C Bound Golem
// The sandstone giant clamped in the invaders' dark iron: straps riveted
// across its chest, iron bands on its shoulders and arms, an iron mask
// with a visor that slides up off its eye, iron knuckle-dusters holding
// the crystals.
function golemBody(m, stage, heart) {
  stoneBody(m, stage, heart, SANDSTONE);
  const straps = stage === 0 ? [[[-26, 44], [16, 16]], [[20, 46], [-18, 12]]] : [[[20, 46], [-18, 12]]];
  for (const [[x0, y0], [x1, y1]] of straps) {
    const a = [x0, y0, 12.6];
    const b = [x1, y1, 12.6];
    rod(m, a, b, 1.6, 'iron', 'strap' + x0, 4);
    for (let t = 0.1; t < 1; t += 0.2) m.ball(V.add(V.mix(a, b, t), [0, 0, 1.4]), 0.8, 'brass', 'rivet' + x0 + t, { n: 6, m: 3 });
  }
  for (const s of [-1, 1]) rod(m, [s * 18, 52, 9], [s * 37, 47, 8], 1.7, 'iron', 'band' + s, 6);
}
function golemHead(m, stage, visor, eye) {
  stoneHead(m, stage, 0, 0, SANDSTONE);
  // the iron mask over the face; its visor slides up off the eye
  box(m, -9, -12, 9.4, 8, -3, 11, 'iron', 'mask');
  for (let i = 0; i < 4; i++) box(m, -7.5 + i * 3.6, -10.5, 11, -6.4 + i * 3.6, -5, 11.5, 'dark', 'vent' + i);
  if (visor > 0 || eye > 0) glowCore(m, [-1.5, 0, 11], 3.8 + eye * 1.4, 'eye');
  const v = new Mesh();
  box(v, -9, -2.6, 0, 8, 2.6, 1.6, 'iron', 'visor');
  box(v, -6.5, -0.4, 1.6, 5.5, 0.6, 2.1, 'seamDim', 'visorSlit');
  for (const x of [-7.5, 6]) v.ball([x, 0, 1.8], 0.7, 'brass', 'bolt' + x, { n: 6, m: 3 });
  m.add(v, (p) => V.add(p, [0, 0.4 + visor * 8, 10.2]));
  for (const s of [-1, 1]) crystal(m, [s * 6.5, 6, 0], [s * 0.6, 1, 0], 6, 1.7, 'iron', 'horn' + s);
}
const golemArm = (m, S, F, a, stage, part) => stoneArm(m, S, F, a, stage, part, SANDSTONE, (mm, fp, fdir, ang) => {
  const d = new Mesh();
  box(d, -11.2, -9, -9.4, -8, 9, 9.4, 'iron', part + 'duster');
  mm.add(d, (p) => V.add(turn(p, 'z', ang + Math.PI), fp));
});

// ============================================================ the second round
// (the owner: A, B and C "look exactly the same": one body with small
// add-ons. These three differ in outline, material and colour.)
MATS.pale = ['#3a2a20', '#6a5038', '#9a7a54', '#c4a272', '#e2c896'];
MATS.glyph = ['#2a3a48', '#3e6a7a', '#5aa0a8', '#84c8c4', '#b8ece0'];
MATS.light = ['#e0782a', '#f8a048', '#ffc870', '#ffe2a4', '#fff8e0'];
MATS.gun = ['#0e1016', '#1c2029', '#2e3442', '#4a5266', '#76809a'];
MATS.lens = ['#1a0808', '#3a0c0c', '#5e1414', '#7e2020', '#9e3030'];
const PALE = layers(['pale', 'pale', 'pale', 'ochre', 'pale', 'pale'], 3.4);

// ---- 1 MONOLITH: an ancient standing stone that woke up. One tall slab,
// no neck: its face is carved into the top of the stone; runes cut down
// it glow. Its shoulders and arms aren't joined to it: stones float beside
// it, held by threads of light, the fists great floating boulders.
function monoBody(m, stage, heart) {
  carve(m, [[-14, -2], [14, -2], [16, 50], [13, 72], [6, 79], [-3, 81], [-11, 76], [-16, 54]], -9, 9, 2.6, PALE, 'slab');
  // a corner broken off long ago, and the grooves of its cheeks
  rock(m, [13, 74, 6], [4, 4, 4], 133, PALE, 'chip');
  for (const x of [-9, 8]) box(m, x, 50, 8.9, x + 0.9, 62, 9.5, 'deep', 'cheek' + x);
  // its face: a deep brow, the eye socket, a mouth cut as a slot of light
  carve(m, [[-14, 63], [13, 63], [14, 67.5], [-15, 67.5]], 6, 12, 1.2, () => 'ochre', 'brow');
  box(m, -9, 46, 8.8, 7, 48, 9.6, stage > 0 ? 'seam' : 'seamDim', 'mouth');
  // runes cut down it (cool light: the invaders' magic in old stone)
  const rune = stage > 0 ? 'light' : 'glyph';
  for (const [x, y0, y1] of [[-10, 8, 38], [9, 12, 36], [-1, 4, 20]]) {
    rod(m, [x, y0, 9.2], [x, y1, 9.2], 0.45, rune, 'rune' + x, 4);
    for (let y = y0 + 3; y < y1; y += 7) rod(m, [x - 2, y, 9.2], [x + 2, y + 2, 9.2], 0.4, rune, 'runeX' + x + y, 4);
  }
  if (stage > 0) rod(m, [-4, 2, 9.4], [3, 30, 9.6], 0.9, 'seam', 'crack', 4);
  if (stage === 2) {
    for (const [a, b] of [[[-15, 40, 8], [-8, 52, 9.4]], [[10, 60, 9.4], [15, 50, 8]]]) rod(m, a, b, 0.7, 'ember', 'burn' + a[0], 4);
    if (heart > 0) glowCore(m, [0, 28, 10.6], 4 + heart * 1.8, 'heart');
    else crystal(m, [0, 25, 9.6], [0, 1, 0.6], 6, 2.4, 'dim', 'heartShut');
  }
  // the floating shoulder stones, held by threads of light
  for (const sd of [-1, 1]) {
    rock(m, [sd * 27, 54, 0], [7, 6, 6], sd > 0 ? 131 : 137, PALE, 'shoulder' + sd);
    rod(m, [sd * 16, 54, 0], [sd * 21, 54, 0], 0.4, 'light', 'thread' + sd, 4);
  }
}
function monoHead(m, stage, visor, eye) {
  // the eye in the stone's face, under a lid of stone that slides up
  if (visor > 0 || eye > 0) glowCore(m, [0, 0, 9.4], 4.4 + eye * 1.6, 'eye');
  else m.ball([0, 0, 9.2], 4.2, 'dark', 'socket', { n: 12, m: 3, squash: [1, 0.8, 0.2] });
  carve(m, [[-6.5, -4], [6.5, -4], [6, 4], [-6, 4]], 8.6, 10.6, 0.8, () => 'ochre', 'lid', { xform: (p) => V.add(p, [0, visor * 8, 0]) });
}
function monoArm(m, S, F, a, stage, part) {
  const { E, fdir, ram } = bones(S, F, a.bend ?? 1);
  // floating stones along the arm, smaller towards the fist, threads of
  // light between them
  const path = [[S, E, 3], [E, F, 4]];
  let i = 0;
  let prev = null;
  for (const [p0, p1, n] of path) {
    for (let j = 1; j <= n; j++) {
      const c = V.mix(p0, p1, j / (n + 0.6));
      const r = 5 - i * 0.35;
      rock(m, c, [r * 1.15, r, r], 141 + i * 3, PALE, part + 'stone' + i);
      if (prev) rod(m, prev, c, 0.35, 'light', part + 'thread' + i, 4);
      prev = c;
      i++;
    }
  }
  const fp = V.add(F, V.mul(fdir, 4));
  rod(m, prev, fp, 0.35, 'light', part + 'threadF', 4);
  rock(m, fp, a.open ? [8, 11, 9] : [11, 10, 10], part === 'L' ? 161 : 163, PALE, part + 'fist');
  knuckles(m, fp, fdir, a.crystals || [1, 1, 1], a.hot, stage, part, 5, 10);
}

// ---- 2 CANYON BEAST: a hunched brute of dark red rock, like a great ape.
// A huge humped back bristling with the canyon's own rock towers, its head
// low and thrust forward under the hump, a jutting jaw with stone tusks,
// small fierce eyes (its forehead splits open to bare one big eye),
// enormous forearms and fists it leans on.
const BEAST_SHOULDER = { L: [-18, 40, 6], R: [18, 44, -6] };
function beastBody(m, stage, heart) {
  rock(m, [8, 30, -3], [24, 17, 13], 171, CLIFF, 'hump');
  rock(m, [-8, 16, 2], [18, 13, 12], 173, CLIFF, 'chest');
  // the rock towers growing from its back (the level's own spires)
  for (const [x, h, r, lean] of [[-2, 22, 8, 0.25], [12, 36, 7.5, -0.12], [27, 16, 6, -0.7]]) {
    const base = [x, 42, -4];
    const top = V.add(base, [-Math.sin(lean) * h, Math.cos(lean) * h, 0]);
    carve(m, [[-r, 0], [r, 0], [r * 0.55, h], [-r * 0.55, h]], -r * 0.8, r * 0.8, 1.2, CLIFF, 'tower' + x, { flatTop: true, xform: (p) => V.add(turn(p, 'z', lean), base) });
    void top;
  }
  for (const sd of [-1, 1]) rock(m, V.add(BEAST_SHOULDER[sd < 0 ? 'L' : 'R'], [0, 2, 0]), [11, 10, 10], sd > 0 ? 175 : 177, CLIFF, 'shoulder' + sd);
  if (stage > 0) {
    rock(m, [-6, 22, 11], [9, 8, 3], 179, () => 'dark', 'chestHole');
    glowCore(m, [-6, 22, 13.2], 4, 'furnace');
    for (const [a, b] of [[[-18, 30, 11], [-10, 36, 13]], [[8, 40, 13], [16, 30, 12]]]) rod(m, a, b, 0.6, 'seam', 'crack' + a[0], 4);
  }
  if (stage === 2) {
    for (const [a, b] of [[[-4, 50, 8], [8, 44, 12]], [[20, 36, 11], [28, 28, 9]]]) rod(m, a, b, 0.7, 'ember', 'burn' + a[0], 4);
    if (heart > 0) glowCore(m, [-6, 22, 14.4], 4 + heart * 1.6, 'heart');
    else crystal(m, [-6, 19, 13.4], [0, 1, 0.6], 6, 2.4, 'dim', 'heartShut');
  }
}
function beastHead(m, stage, visor, eye) {
  // a wedge of a skull thrust forward, a heavy underbite with tusks
  rock(m, [0, 0, 0], [13, 9, 10], 181, CLIFF, 'skull');
  rock(m, [-3, -9, 3], [14, 5.5, 10], 183, CLIFF, 'jaw');
  for (const sd of [-1, 1]) crystal(m, [-9 + sd * 2.5, -6, 8 + sd * 2], [-0.25, 1, 0.2], 7, 1.8, 'pale', 'tusk' + sd);
  for (const x of [-7, 1]) m.ball([x, 2, 9.4], 1.7, 'seam', 'eyeSmall' + x, { n: 6, m: 3 });
  // the forehead splits open: one big eye
  if (visor > 0 || eye > 0) glowCore(m, [-3, 6, 9.2], 3.6 + eye * 1.4, 'eye');
  for (const sd of [-1, 1]) {
    const plate = new Mesh();
    rock(plate, [sd * 3.6, 0, 0], [5, 3, 2.4], 185 + sd, CLIFF, 'brow' + sd);
    m.add(plate, (p) => V.add(turn(p, 'z', sd * visor * 0.7), [-3 + sd * visor * 3.5, 6.6, 8]));
  }
}
function beastArm(m, S, F, a, stage, part) {
  const { E, fdir, ram } = bones(S, F, a.bend ?? 1);
  stoneLimb(m, S, E, 6.5, part === 'L' ? 191 : 193, CLIFF, part + 'upper');
  const fStart = ram > 0 ? V.add(E, V.mul(fdir, ram)) : E;
  if (ram > 0) rod(m, E, V.add(fStart, V.mul(fdir, 4)), 3.6, 'iron', part + 'ram', 8);
  const fEnd = V.add(fStart, V.mul(fdir, FORE * 0.7));
  stoneLimb(m, fStart, fEnd, 10, part === 'L' ? 195 : 197, CLIFF, part + 'fore');
  const fp = V.add(fEnd, V.mul(fdir, 6));
  rock(m, fp, a.open ? [9, 12, 11] : [12.5, 11, 11], part === 'L' ? 199 : 201, CLIFF, part + 'fist');
  knuckles(m, fp, fdir, a.crystals || [1, 1, 1], a.hot, stage, part, 5.4, 11.5);
}

// ---- 3 IRON COLOSSUS: the invaders' war machine dressed in canyon rock.
// A dark iron skeleton you can see through: a spine, curved ribs round a
// glowing furnace, pistons for muscles; a few slabs of sandstone bolted on
// as armour; a domed iron helmet with one great lens behind an iris
// shutter; smoking stacks on its back; iron arms with stone gauntlets and
// claws.
function ironBody(m, stage, heart) {
  box(m, -15, -2, -8, 15, 10, 8, 'gun', 'pelvis');
  rod(m, [0, 6, -5], [0, 56, -5], 4, 'gun', 'spine', 8);
  for (let y = 12; y < 54; y += 7) rod(m, [0, y, -5], [0, y + 2, -5], 5, 'brass', 'vert' + y, 8);
  // ribs: curved bars round the furnace
  for (let i = 0; i < 4; i++) {
    const y = 22 + i * 7.5;
    const w = 18 + Math.sin((i / 3) * Math.PI) * 5;
    let prev = null;
    for (let j = 0; j <= 8; j++) {
      const a = Math.PI * (j / 8);
      const p = [-Math.cos(a) * w, y + Math.sin(a) * 2, -5 + Math.sin(a) * 15];
      if (prev) rod(m, prev, p, 1.7, 'gun', 'rib' + i + '_' + j, 5);
      prev = p;
    }
  }
  // the furnace glowing inside (its heart, open in stage 3)
  glowCore(m, [0, 34, 2], stage === 2 && heart > 0 ? 6 + heart * 2 : 4.6, 'furnace');
  // pistons for the stomach muscles
  for (const x of [-8, 8]) {
    rod(m, [x, 6, 4], [x * 1.1, 20, 6], 1.6, 'brass', 'piston' + x, 6);
    rod(m, [x * 1.1, 20, 6], [x * 1.2, 26, 7], 0.9, 'steel', 'pistonRod' + x, 6);
  }
  // sandstone slabs bolted on as armour (knocked off as it's hurt)
  const slabs = stage === 0 ? [[-20, 26, -4, 44], [4, 26, 20, 42], [-12, 10, 10, 22]] : stage === 1 ? [[4, 26, 20, 42]] : [];
  slabs.forEach(([x0, y0, x1, y1], i) => {
    carve(m, [[x0, y0], [x1, y0 + 1], [x1 - 1, y1], [x0 + 1, y1 - 1]], 9, 12.5, 1.2, SANDSTONE, 'armour' + i);
    for (const [bx, by] of [[x0 + 2, y0 + 2], [x1 - 3, y0 + 2], [x0 + 2, y1 - 3], [x1 - 3, y1 - 3]]) m.ball([bx, by, 12.8], 0.8, 'brass', 'bolt' + i + bx + by, { n: 6, m: 3 });
  });
  // shoulders: iron balls under stone pauldrons; stacks smoking behind
  for (const sd of [-1, 1]) {
    m.ball([sd * 27, 48, 0], 6.5, 'gun', 'joint' + sd, { n: 10, m: 5 });
    carve(m, [[sd * 18, 52], [sd * 36, 50], [sd * 38, 56], [sd * 20, 60]].sort((a, b) => (sd > 0 ? 0 : 0)), -8, 8, 1.6, SANDSTONE, 'pauldron' + sd, { flatTop: true });
    rod(m, [sd * 12, 50, -9], [sd * 14, 66, -9], 2, 'gun', 'stack' + sd, 6);
    m.ball([sd * 14, 66, -9], 2.2, 'ember', 'stackGlow' + sd, { n: 6, m: 3, squash: [1, 0.3, 1] });
  }
  if (stage === 2) for (const [a, b] of [[[-18, 50, 6], [-8, 56, 6]], [[10, 12, 9], [16, 4, 8]]]) rod(m, a, b, 0.7, 'ember', 'burn' + a[0], 4);
}
function ironHead(m, stage, visor, eye) {
  m.ball([0, 0, 0], 9, 'gun', 'dome', { n: 14, m: 7, squash: [1, 0.95, 0.95] });
  m.lathe([[-1, 9.6, 9.6], [1, 9.6, 9.6]], 14, 'brass', 'rim', { caps: false });
  box(m, -7, -9, 2, 6, -5, 9, 'gun', 'jaw');
  for (let i = 0; i < 3; i++) box(m, -5 + i * 3.6, -8.2, 8.9, -3.6 + i * 3.6, -5.6, 9.5, 'dark', 'grille' + i);
  rod(m, [4, 7, -2], [8, 15, -4], 0.5, 'steel', 'antenna', 4);
  // the great lens behind an iris shutter (it opens like a camera)
  m.ball([-1, 1, 8.6], 4.6, 'brass', 'lensRing', { n: 14, m: 2, squash: [1, 1, 0.2] });
  if (visor > 0 || eye > 0) glowCore(m, [-1, 1, 9.4], 3.4 + eye * 1.3, 'eye');
  else m.ball([-1, 1, 9.3], 3.6, 'lens', 'lens', { n: 12, m: 3, squash: [1, 1, 0.3] });
  const shut = 1 - visor;
  if (shut > 0.05) for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const blade = new Mesh();
    blade.tri([0, 0, 0], [3.8, -1.2, 0], [3.8, 1.6, 0], 'gun', 'iris' + i);
    m.add(blade, (p) => V.add(turn(V.mul(p, shut), 'z', ang), [-1 + Math.cos(ang) * (1 - shut) * 3, 1 + Math.sin(ang) * (1 - shut) * 3, 10]));
  }
}
function ironArm(m, S, F, a, stage, part) {
  const { E, fdir, ram } = bones(S, F, a.bend ?? 1);
  rod(m, S, E, 3.2, 'gun', part + 'bone', 8);
  rod(m, V.mix(S, E, 0.15), V.mix(S, E, 0.75), 4.4, 'brass', part + 'cylinder', 8);
  m.ball(E, 5.2, 'gun', part + 'elbow', { n: 10, m: 5 });
  const fStart = ram > 0 ? V.add(E, V.mul(fdir, ram)) : E;
  if (ram > 0) rod(m, E, V.add(fStart, V.mul(fdir, 4)), 2.8, 'steel', part + 'ram', 8);
  const fEnd = V.add(fStart, V.mul(fdir, FORE * 0.72));
  carvedLimb(m, fStart, fEnd, 11, SANDSTONE, part + 'gauntlet');
  const fp = V.add(fEnd, V.mul(fdir, 5));
  // an iron claw of three fingers round a block of stone
  const ang = Math.atan2(fdir[1], fdir[0]);
  carve(m, [[-6, -6], [6, -6], [7, 0], [6, 6], [-6, 6], [-7, 0]], -7, 7, 1.6, SANDSTONE, part + 'fist', { xform: (p) => V.add(turn(p, 'z', ang), fp) });
  for (let i = 0; i < 3; i++) {
    const base = V.add(fp, turn([-2, -5 + i * 5, 7.4], 'z', ang));
    rod(m, base, V.add(base, turn([-7, 0, -1], 'z', ang)), 1, 'gun', part + 'claw' + i, 5);
  }
  knuckles(m, fp, fdir, a.crystals || [1, 1, 1], a.hot, stage, part, 5, 9.5);
}

// ---- whole poses (same pose as titanMesh) ----
function make(body, head, arm, { shoulder = SHOULDER, headAt = V.add(NECK, [0, 0, 3]) } = {}) {
  return (pose = {}) => {
    const { stage = 0, heart = 0, visor = 0, eye = 0, tilt = 0, ledge = true } = pose;
    const m = new Mesh();
    const lean = (p) => turn(p, 'z', tilt);
    const b = new Mesh();
    body(b, stage, heart);
    m.add(b, lean);
    const h = new Mesh();
    head(h, stage, visor, eye);
    m.add(h, (p) => lean(V.add(p, headAt)));
    for (const s of ['L', 'R']) {
      if (!pose[s]) continue;
      const a = new Mesh();
      arm(a, lean(shoulder[s]), pose[s].F, pose[s], stage, s);
      m.add(a);
    }
    if (ledge) m.add(titanLedge());
    return m;
  };
}
export const SPIN = [['y', -0.2]];
// (the first round, which the owner found too alike)
export const ROUND1 = [
  { name: 'A  SANDSTONE GIANT', mesh: make(sandBody, sandHead, sandArm) },
  { name: 'B  LIVING MESA', mesh: make(mesaBody, mesaHead, mesaArm) },
  { name: 'C  BOUND GOLEM', mesh: make(golemBody, golemHead, golemArm) },
];
export const DESIGNS = [
  { name: '1  MONOLITH', mesh: make(monoBody, monoHead, monoArm, { headAt: [0, 56, 0] }) },
  { name: '2  CANYON BEAST', mesh: make(beastBody, beastHead, beastArm, { shoulder: BEAST_SHOULDER, headAt: [-24, 38, 8] }) },
  { name: '3  IRON COLOSSUS', mesh: make(ironBody, ironHead, ironArm, { headAt: [-2, 66, 2] }) },
];
