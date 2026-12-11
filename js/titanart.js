import { Mesh, V, turn, rockMesh } from './model.js?v=0.42.0';
import { rod } from './rustmodels.js?v=0.42.0';

// THE MESA TITAN, Rust Moon's boss in the new look (the owner's pick after
// turning down the Siege Crawler's redesigns, after v0.42.0): an invader
// war-giant of canyon rock bound in machinery, rising from behind the
// canyon wall. Built like the game's other models (one unit = one game
// pixel, y up, z towards the camera) in parts that move on their own:
//   body   chest, belly and shoulders; mesa pillars growing from its back;
//          glowing seams of machinery; per stage: whole, cracked open
//          (machinery showing), burning with magma cracks and the heart
//          crystal in its chest
//   head   a rock head with a stone visor over its eye (the visor lifts
//          while the eye beam charges, fires and a moment after)
//   arms   upper arm, elbow, forearm, a telescoping steel ram (so a fist
//          can reach across the screen), a fist with three crystals on its
//          knuckles (the first weak spot)
//   ledge  the canyon wall it rises from behind, in front of its waist
// The origin is the middle of its waist; it faces left, turned a little
// towards you (SPIN).

export const TITAN_MATS = {
  rock: ['#17131c', '#2b2432', '#44394c', '#64546a', '#8e7a90'],
  stone: ['#1e1818', '#362a2a', '#54423e', '#76605a', '#a08478'],
  mesa: ['#1c1016', '#341c22', '#56302e', '#86503a', '#c07a4e'],
  rim: ['#a85a34', '#d0783e', '#f0a060', '#f8bc7a', '#ffd8a0'],
  steel: ['#16171d', '#2c2e37', '#4a4d58', '#727682', '#a6aab4'],
  dark: ['#0c0a0e', '#17131a', '#221c26', '#2e2632', '#3a3040'],
  brass: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  // the crystals: shaded (so their facets show), every shade bright
  crystal: ['#a0501a', '#d0782a', '#f0a040', '#ffd07a', '#fff0c0'],
  hot: ['#e0782a', '#f8a048', '#ffc870', '#ffe2a4', '#fff8e0'],
  dim: ['#2e160e', '#46220f', '#5e3016', '#7a4220', '#96582e'],
  // lights (drawn flat, always bright)
  seam: ['#7a2a10', '#a8401a', '#c8581e', '#e07028', '#f08a3a'],
  seamDim: ['#3a1a10', '#4e2214', '#622c18', '#74361c', '#86401e'],
  ember: ['#5a1a0c', '#7a220e', '#a02a10', '#c03a14', '#e0602a'],
  coreA: ['#5a1a0c', '#8a2c12', '#b0401a', '#c8501e', '#d8602a'],
  coreB: ['#8a2c12', '#c0481c', '#e0682a', '#f08a3a', '#f8a04a'],
  core: ['#b0401a', '#e0682a', '#f8a04a', '#ffd08a', '#fff1cf'],
  // the canyon wall in front of it (the dusk canyon's rock)
  wall: ['#140a12', '#2a1420', '#46202a', '#7a3a2e', '#c4603a'],
};
export const TITAN_LOOK = {
  mats: TITAN_MATS,
  light: [0.7, 0.55, 0.45],
  rim: [0.85, 0.25, -0.45],
  rimColor: '#ffd29a',
  ink: '#0b0810',
  base: 0.85,
  flat: ['seam', 'seamDim', 'ember', 'coreA', 'coreB', 'core'],
};
// How it's turned: facing left, turned a little towards you.
export const SPIN = [['y', -0.35]];
// Where a point of the model ends up on the screen (relative to its
// origin, game pixels, y down), and the other way round for a given depth.
export function toScreen(p) {
  const q = turn(p, 'y', SPIN[0][1]);
  return [q[0], -q[1]];
}
export function fromScreen(sx, sy, z = 0) {
  const a = SPIN[0][1];
  return [(sx - z * Math.sin(a)) / Math.cos(a), -sy, z];
}

// Its joints, in the model (relative to the waist).
export const SHOULDER = { L: [-27, 48, 4], R: [27, 48, -4] };
export const NECK = [-3, 60, 3];
const UPPER = 27; // upper arm
const FORE = 25; // forearm (the steel ram adds up to RAM_MAX more)
export const RAM_MAX = 26;
export const REACH = UPPER + FORE + RAM_MAX;

// A glowing light: rings, deep red outside to white-hot in the middle.
function glowCore(m, c, r, part, facing = [0, 0, 1]) {
  const f = V.norm(facing);
  m.ball(c, r, 'coreA', part + 'A', { n: 18, m: 4, squash: [1, 1, 0.35] });
  m.ball(V.add(c, V.mul(f, 0.4)), r * 0.68, 'coreB', part + 'B', { n: 14, m: 4, squash: [1, 1, 0.35] });
  m.ball(V.add(c, V.add(V.mul(f, 0.8), [0.3, 0.3, 0])), r * 0.32, 'core', part + 'C', { n: 8, m: 3, squash: [1, 1, 0.35] });
}
// A crystal: a six-sided prism with a pointed tip, from `base` along `dir`.
function crystal(m, base, dir, len, r, mat, part) {
  const d = V.norm(dir);
  const helper = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = V.norm(V.cross(d, helper));
  const w = V.cross(u, d);
  const ring = (at, rr) => {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      pts.push(V.add(at, V.add(V.mul(u, Math.cos(a) * rr), V.mul(w, Math.sin(a) * rr))));
    }
    return pts;
  };
  const r0 = ring(base, r * 0.8);
  const r1 = ring(V.add(base, V.mul(d, len * 0.7)), r);
  const tip = V.add(base, V.mul(d, len));
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    m.quad(r0[i], r0[j], r1[j], r1[i], mat, part + 's' + i);
    m.tri(r1[i], r1[j], tip, mat, part + 't' + i);
  }
  return m;
}

// A craggy lump of rock (a boulder of its body): a rock stretched to
// size [sx, sy, sz] at c, turned by `rot` ([[axis, angle], ...]).
function lump(m, c, size, seed, mat, part, rot = [], detail = 2) {
  const r = rockMesh(seed, 1, detail, mat);
  return m.add(r, (p) => {
    let q = [p[0] * size[0], p[1] * size[1], p[2] * size[2]];
    for (const [ax, an] of rot) q = turn(q, ax, an);
    return V.add(q, c);
  }, () => part);
}
// A limb of rock from a to b, r thick: a lump stretched along it.
function limb(m, a, b, r, seed, mat, part) {
  const d = V.sub(b, a);
  const len = Math.hypot(d[0], d[1], d[2]) || 1;
  const x = V.norm(d);
  const helper = Math.abs(x[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const z = V.norm(V.cross(x, helper));
  const y = V.cross(z, x);
  const mid = V.mix(a, b, 0.5);
  const rk = rockMesh(seed, 1, 1, mat);
  return m.add(rk, (p) => V.add(mid, V.add(V.mul(x, p[0] * len * 0.56), V.add(V.mul(y, p[1] * r), V.mul(z, p[2] * r)))), () => part);
}

// ---------------------------------------------------------------- the body
// stage: 0 whole, 1 cracked open, 2 burning. heart: 0 shut .. 1 open
// (stage 3, while it's winded).
export function titanBody(stage = 0, heart = 0) {
  const m = new Mesh();
  // belly, chest and the slabs of rock across them
  lump(m, [0, 9, 0], [19, 12, 12], 9, 'rock', 'belly');
  lump(m, [0, 33, -1], [25, 19, 14], 5, 'rock', 'chest');
  for (const [c, sz, seed] of [[[-11, 40, 9], [10, 8, 6], 21], [[10, 41, 8], [10, 8, 6], 23], [[-6, 22, 10], [12, 7, 5], 27], [[12, 24, 8], [8, 7, 5], 29]]) {
    if (stage > 0 && seed !== 23 && seed !== 29) continue; // (cracked off at the first stage break)
    lump(m, c, sz, seed, 'stone', 'slab' + seed);
  }
  // shoulders: boulders bound with steel
  for (const s of [-1, 1]) {
    lump(m, [s * 26, 47, 0], [12, 10, 10], s > 0 ? 31 : 37, 'stone', 'shoulder' + s);
    rod(m, [s * 18, 54, 7], [s * 33, 51, 7], 1.4, 'steel', 'band' + s, 6);
    m.ball([s * 26, 53, 8.4], 1.2, 'brass', 'bolt' + s, { n: 6, m: 3 });
  }
  // the neck collar
  rod(m, [NECK[0], 52, NECK[2]], [NECK[0], 58, NECK[2]], 5.2, 'steel', 'neck', 10);
  // glowing cracks where its boulders meet (only once it's been hurt)
  if (stage > 0) for (const [a, b] of [[[-20, 31, 14], [-14, 28, 15]], [[6, 34, 15], [14, 31, 13.5]], [[-4, 15, 15], [4, 13, 14.5]]]) rod(m, a, b, 0.6, 'seam', 'seam' + a[0] + a[1], 4);
  if (stage > 0) {
    // a ragged hole torn in its chest: machinery inside, a furnace glowing
    lump(m, [-4, 33, 11.5], [12, 11, 3.2], 71, 'dark', 'cavity', [], 1);
    rod(m, [-13, 25, 14.2], [-9, 41, 14.6], 1.0, 'steel', 'ribA', 6);
    rod(m, [4, 24, 14.2], [2, 40, 14.4], 1.0, 'steel', 'ribB', 6);
    rod(m, [-12, 38, 15], [-6, 37, 15.2], 1.2, 'brass', 'piston', 6);
    glowCore(m, [-4, 33, 14.4], 4, 'furnace');
  }
  if (stage === 2) {
    // magma cracks running over the rock
    for (const [a, b] of [[[-24, 40, 8], [-14, 52, 10]], [[14, 46, 13], [24, 30, 10]], [[-22, 18, 9], [-10, 8, 11]], [[8, 14, 12], [18, 6, 9]], [[-28, 50, 4], [-20, 44, 9]], [[22, 52, 6], [30, 46, 4]]]) {
      rod(m, a, b, 0.7, 'ember', 'crack' + a[0] + a[1], 4);
      rod(m, b, V.add(b, [3, -2, 0.5]), 0.5, 'ember', 'crackB' + a[0] + a[1], 4);
    }
    // the heart crystal in its chest: dark, glowing open while it's winded
    if (heart > 0) glowCore(m, [-4, 33, 16], 3.8 + heart * 1.6, 'heart');
    else crystal(m, [-4, 30, 15], [0, 1, 0.6], 6, 2.4, 'dim', 'heartShut');
  }
  return m;
}

// ---------------------------------------------------------------- the head
// visor: 0 shut .. 1 lifted; eye: how bright its eye is (0 .. 1, charging).
export function titanHead(stage = 0, visor = 0, eye = 0) {
  const m = new Mesh();
  lump(m, [0, 0, 0], [10, 9.2, 9], 41, 'rock', 'skull');
  // a heavy jaw bound in steel
  lump(m, [-1.5, -7, 3.5], [7.5, 3.6, 5.5], 43, 'stone', 'jaw', [], 1);
  m.box([-7.5, -6.2, 7.4], [4, -4.8, 8.6], 'steel', 'jawBand');
  for (let i = 0; i < 4; i++) m.box([-6.5 + i * 2.6, -6.4, 8.5], [-5.4 + i * 2.6, -4.6, 9.1], 'brass', 'jawBolt' + i);
  // rock spikes along its crown
  for (const [x, a] of [[-6, 0.55], [-2, 0.2], [2.5, -0.15], [6.5, -0.5]]) crystal(m, [x, 7.5, -1], [Math.sin(a) * -1, 1, 0], 6 - Math.abs(a) * 2, 1.9, 'stone', 'spike' + x);
  // the eye, deep in its face
  const r = 3.2 + eye * 1.4;
  if (visor > 0 || eye > 0) glowCore(m, [-2.8, 0.2, 10.6], r, 'eye');
  else m.ball([-2.8, 0.2, 10.2], 3, 'dark', 'eyeShut', { n: 10, m: 3, squash: [1, 1, 0.3] });
  // the visor: a heavy brow of stone hinged above the eye, a slit of light
  // across it; it swings up when the eye opens
  const lift = visor * 1.2;
  const brow = new Mesh();
  lump(brow, [-1.2, -3.6, 1.2], [8.6, 4.4, 2.6], 47, 'stone', 'visor', [], 1);
  brow.box([-7, -4.2, 3.4], [4.6, -3.4, 3.9], stage === 2 ? 'ember' : 'seamDim', 'visorSlit');
  m.add(brow, (p) => V.add(turn(p, 'x', -lift), [0, 5.4, 9.6]));
  return m;
}

// ---------------------------------------------------------------- an arm
// From shoulder S to fist F (model points). opts.crystals: three numbers
// (1 whole .. 0 broken; between: growing back); opts.hot: the crystals
// blaze (about to spray); opts.bend: which way the elbow bends (1 down /
// out, -1 up); opts.stage (bigger crystals from stage 2); opts.open: the
// fist opened flat (a clap, a spray).
export function titanArm(S, F, { crystals = [1, 1, 1], hot = false, bend = 1, stage = 0, open = false, part = 'a' } = {}) {
  const m = new Mesh();
  const d = V.sub(F, S);
  const dist = Math.hypot(d[0], d[1], d[2]);
  const dir = V.norm(d);
  // the elbow: bend sideways in the picture's plane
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
  const W = ram > 0 ? V.add(E, V.mul(fdir, FORE)) : F; // where the rock forearm ends
  limb(m, S, E, 6.4, part === 'L' ? 51 : 53, 'rock', part + 'upper');
  rod(m, V.add(S, V.mul(V.norm(V.sub(E, S)), 8)), V.add(S, V.mul(V.norm(V.sub(E, S)), 10)), 6.4, 'steel', part + 'cuffU', 8);
  m.ball(E, 6.4, 'stone', part + 'elbow', { n: 10, m: 5 });
  m.ball(V.add(E, [0, 0, 5.8]), 1.3, 'brass', part + 'elbowBolt', { n: 6, m: 3 });
  limb(m, E, V.add(E, V.mul(fdir, Math.min(FORE, Math.hypot(...V.sub(W, E))) - 1)), 5.8, part === 'L' ? 55 : 57, 'rock', part + 'fore');
  rod(m, V.add(E, V.mul(fdir, 10)), V.add(E, V.mul(fdir, 12.5)), 5.8, 'steel', part + 'cuffF', 8);
  if (ram > 0) {
    // the steel ram, with brass bands
    rod(m, V.sub(W, V.mul(fdir, 2)), V.add(W, V.mul(fdir, ram * 0.5)), 4.2, 'steel', part + 'ram1', 8);
    rod(m, V.add(W, V.mul(fdir, ram * 0.5 - 1)), F, 3.4, 'steel', part + 'ram2', 8);
    rod(m, V.add(W, V.mul(fdir, ram * 0.5 - 1)), V.add(W, V.mul(fdir, ram * 0.5 + 0.4)), 4.6, 'brass', part + 'ramCollar', 8);
  }
  // the fist: a block of stone, knuckles towards where it's going
  const fp = V.add(F, V.mul(fdir, 5));
  lump(m, fp, open ? [6, 9, 8.5] : [8.2, 7.6, 7.6], part === 'L' ? 61 : 63, 'stone', part + 'fist');
  m.ball(V.add(fp, [0, 0, 5.5]), 3.2, 'rock', part + 'thumb', { n: 8, m: 4, squash: [1.2, 0.8, 0.6] });
  // three crystals on the knuckles, pointing on, a little towards you
  const kdir = V.norm(V.add(fdir, [0, 0, 0.35]));
  const up = V.norm(V.cross(kdir, [0, 0, 1]));
  const big = stage > 0 ? 1.6 : 1.35;
  crystals.forEach((c, i) => {
    const base = V.add(V.add(fp, V.mul(kdir, 6)), V.mul(up, (i - 1) * 4.4));
    if (c >= 1) crystal(m, base, V.add(kdir, V.mul(up, (i - 1) * 0.35)), 5.5 * big, 1.6 * big, hot ? 'hot' : 'crystal', part + 'crystal' + i);
    else if (c > 0) crystal(m, base, V.add(kdir, V.mul(up, (i - 1) * 0.35)), (1.5 + 4 * c) * big, (0.8 + 0.8 * c) * big, 'dim', part + 'regrow' + i);
    else m.ball(base, 1.2, 'dark', part + 'stub' + i, { n: 6, m: 3 });
  });
  return { mesh: m, E, W, ram };
}

// ---------------------------------------------------------------- the ledge
// The canyon wall in front of its waist (it rises from behind it): a rough
// slab of the dusk canyon's rock with a sunlit top edge.
export function titanLedge(w = 112) {
  const m = new Mesh();
  const n = 8;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / n;
    const h = 9 + ((i * 37) % 5);
    lump(m, [x, h * 0.35 - 3, 18], [w / n * 0.72, h * 0.75, 6], 81 + i, 'mesa', 'ledge' + i, [], 1);
  }
  for (let i = 0; i < n - 1; i++) lump(m, [-w / 2 + (w * (i + 1)) / n, 0, 21], [5, 5.5, 4], 91 + i, 'wall', 'rubble' + i, [], 1);
  return m;
}

// The whole Titan in one pose, for pictures of it (the game draws its
// parts separately). pose: { stage, heart, visor, eye, L, R: { F, crystals,
// hot, bend, open } (fists in the model), head: [dx, dy] offset, tilt (lean
// forward, radians), ledge (draw the wall) }
export function titanMesh(pose = {}) {
  const { stage = 0, heart = 0, visor = 0, eye = 0, tilt = 0, ledge = true, headOff = [0, 0, 0], headTurn = 0 } = pose;
  const m = new Mesh();
  const lean = (p) => turn(p, 'z', tilt);
  m.add(titanBody(stage, heart), lean);
  m.add(titanHead(stage, visor, eye), (p) => lean(V.add(V.add(turn(p, 'z', headTurn), NECK), [0, 8, 0].map((v, i) => v + headOff[i]))));
  for (const s of ['L', 'R']) {
    const a = pose[s];
    if (!a) continue;
    const S = lean(SHOULDER[s]);
    const arm = titanArm(S, a.F, { stage, part: s, ...a });
    m.add(arm.mesh);
  }
  if (ledge) m.add(titanLedge());
  return m;
}
