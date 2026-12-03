// Your ship, round 2 (the owner, after the first four: "another round";
// asked to lean towards: less like a plane, more glowing energy, a bigger
// bolder shape). Four true starships: no aircraft wings, no cockpit
// canopy; armoured hulls built from bevelled plates, with their power
// showing. Not loaded by the game: tools/look/ship-sheet.mjs draws them.
//
// Same units as the game's models (one unit = one game pixel at scale 1;
// drawn at 0.84): the nose towards +x, y up, z towards the camera. About
// as long as today's ship (so the hit area, much smaller than the
// drawing, stays as it is), a little taller.
import { Mesh } from '../../js/model.js';

// An armour plate: a convex outline in the side view (xy points, in
// order), `d` thick either side of z = zc, its edges bevelled by `bev`.
function slab(m, pts, d, bev, mat, part, { zc = 0, edge = mat } = {}) {
  const n = pts.length;
  const cx = pts.reduce((s, p) => s + p[0], 0) / n;
  const cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const inset = pts.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    const L = Math.hypot(dx, dy) || 1;
    const k = Math.max(0.3, (L - bev * 1.2) / L);
    return [cx + dx * k, cy + dy * k];
  });
  for (const s of [1, -1]) {
    const zf = zc + s * d;
    const ze = zc + s * (d - bev);
    const face = inset.map(([x, y]) => [x, y, zf]);
    const rim = pts.map(([x, y]) => [x, y, ze]);
    for (let i = 1; i < n - 1; i++) m.tri(face[0], face[i], face[i + 1], mat, part);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.quad(face[i], face[j], rim[j], rim[i], edge, part);
    }
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    m.quad([pts[i][0], pts[i][1], zc + d - bev], [pts[j][0], pts[j][1], zc + d - bev], [pts[j][0], pts[j][1], zc - d + bev], [pts[i][0], pts[i][1], zc - d + bev], edge, part);
  }
  return m;
}
// An engine bell pointing back, its glowing core at the very back.
function engine(m, x, y, z, r, len, part) {
  m.lathe([[x - 0.2, r * 0.8, r * 0.8, y], [x + 0.6, r, r, y], [x + len, r * 0.9, r * 0.9, y]], 8, 'metal', part, { cz: z });
  m.ball([x - 0.25, y, z], r * 0.7, 'glow', part + 'core', { n: 8, m: 4, squash: [0.35, 1, 1] });
}
// A glowing seam on the near and far sides of a hull d thick.
function seam(m, x0, x1, y0, y1, d, part) {
  for (const s of [1, -1]) m.box([x0, y0, s * d - 0.08], [x1, y1, s * d + 0.08], 'energy', part + s);
}

// ============================================================ E Dreadnought
// A warship in miniature: a heavy armoured wedge, tall at the back and
// sharp at the prow, a raised command block on top, a keel below, a
// reactor glowing through a port in its side, seams of light along its
// flanks and three engines stacked at the stern.
function dreadnought() {
  const m = new Mesh();
  slab(m, [[-10, -2.6], [-10, 3.4], [-4, 4.3], [6, 1.6], [12, -0.4], [8, -2.6]], 2.4, 0.7, 'hull', 'hull', { edge: 'hull2' });
  slab(m, [[-9.2, 3.2], [-8.6, 6.0], [-3.6, 5.8], [0.5, 3.2]], 1.5, 0.5, 'hull2', 'tower', { edge: 'hull' });
  slab(m, [[-9.4, -2.4], [6.5, -2.4], [3, -4.6], [-8.2, -4.6]], 1.7, 0.5, 'dark', 'keel');
  slab(m, [[6.5, -1.6], [12.2, -0.4], [11, -1.6]], 2.0, 0.3, 'trim', 'ram');
  // the reactor port and its seams of light
  for (const s of [1, -1]) {
    m.ball([-3.4, 0.7, s * 2.3], 1.5, 'dark', 'port' + s, { n: 10, m: 4, squash: [1, 1, 0.25] });
    m.ball([-3.4, 0.7, s * 2.42], 1.05, 'energy', 'core' + s, { n: 10, m: 4, squash: [1, 1, 0.25] });
  }
  seam(m, -1.2, 8.5, -0.9, -0.55, 2.45, 'seamLo');
  seam(m, -8.4, -4.8, 4.7, 5.0, 1.55, 'seamHi');
  m.box([-1.6, 3.0, -0.7], [0.2, 3.5, 0.7], 'energy', 'eye');
  engine(m, -11.4, 2.3, 0, 1.0, 1.6, 'e1');
  engine(m, -11.4, 0.2, 0, 1.0, 1.6, 'e2');
  engine(m, -11.4, -1.9, 0, 0.85, 1.6, 'e3');
  return m;
}

// ============================================================ F Forkjaw
// A ship that is its own cannon: a heavy hull with its bow split into two
// armoured jaws, a ball of energy charging between them, the jaws' inner
// edges lit, a fin on its back and two big engines.
function forkjaw() {
  const m = new Mesh();
  slab(m, [[-10.6, -3.0], [-10.6, 3.0], [-3, 3.9], [2.5, 2.4], [2.5, -2.4], [-3, -3.9]], 2.6, 0.7, 'hull', 'hull', { edge: 'hull2' });
  slab(m, [[1.5, 1.7], [2.2, 3.9], [8, 3.4], [12.6, 2.0], [12.2, 1.5]], 1.0, 0.35, 'hull2', 'jawUp', { edge: 'hull' });
  slab(m, [[1.5, -1.7], [12.2, -1.5], [12.6, -2.0], [8, -3.4], [2.2, -3.9]], 1.0, 0.35, 'hull2', 'jawLo', { edge: 'hull' });
  // amber teeth at the tips
  slab(m, [[10.6, 1.6], [12.9, 1.5], [11.4, 2.7]], 1.05, 0.2, 'trim', 'toothUp');
  slab(m, [[10.6, -1.6], [11.4, -2.7], [12.9, -1.5]], 1.05, 0.2, 'trim', 'toothLo');
  // the charge between the jaws, and the lit inner edges
  m.ball([8.2, 0, 0], 1.25, 'energy', 'charge', { n: 10, m: 6 });
  m.lathe([[2.4, 0.5, 0.5, 0], [7, 0.35, 0.35, 0]], 6, 'dark', 'barrel');
  m.ball([3.4, 0, 0], 1.3, 'glow', 'throat', { n: 8, m: 5 });
  for (const y of [1.45, -1.7]) m.box([2.6, y, -0.5], [11.6, y + 0.25, 0.5], 'energy', 'lip' + y);
  // arcs of power from the jaws to the charge
  for (const s of [1, -1]) m.quad([6.2, 1.5 * s, 0.1], [9.6, 1.5 * s, 0.1], [8.6, 0.6 * s, 0.1], [7.6, 0.6 * s, 0.1], 'energy', 'arc' + s);
  slab(m, [[-9.4, 3.0], [-8.2, 6.2], [-5.2, 6.2], [-3.4, 3.7]], 0.9, 0.35, 'dark', 'fin');
  seam(m, -9.6, -3.6, -0.3, 0.1, 2.65, 'seam');
  engine(m, -11.8, 1.5, 0, 1.25, 1.8, 'e1');
  engine(m, -11.8, -1.5, 0, 1.25, 1.8, 'e2');
  return m;
}

// ============================================================ G Halberd
// A weapon with engines: a long armoured spine, a great crescent of
// armour rising above it and sweeping below it at the back like the blade
// of a halberd, a reactor orb glowing where the blades meet the spine,
// their edges lit, a long armoured prow.
function halberd() {
  const m = new Mesh();
  m.lathe([[-10.4, 1.3, 1.5, 0], [-9.6, 1.6, 1.8, 0], [-2, 1.6, 1.8, 0], [3, 1.3, 1.5, 0]], 8, 'hull', 'spine', { pow: 0.35 });
  slab(m, [[-2.5, -1.9], [-2.5, 1.9], [6, 1.4], [12.4, 0], [6, -1.4]], 1.6, 0.5, 'hull2', 'prow', { edge: 'hull' });
  // the crescent: two curved blades, each in three plates
  const blade = (s) => {
    const P = (x, y) => [x, y * s];
    slab(m, [P(-9, 1.2), P(-10, 3.4), P(-7, 3.8), P(-5.6, 1.2)], 1.1, 0.35, 'hull', 'bl' + s + 'a', { edge: 'hull2' });
    slab(m, [P(-10, 3.4), P(-9.2, 5.4), P(-5.6, 5.6), P(-7, 3.8)], 0.95, 0.3, 'hull', 'bl' + s + 'b', { edge: 'hull2' });
    slab(m, [P(-9.2, 5.4), P(-6.6, 6.8), P(-2.6, 7.0), P(-5.6, 5.6)], 0.8, 0.25, 'trim', 'bl' + s + 'c');
    // its lit inner edge, curving forward round the orb
    for (const z of [1.0, -1.0]) {
      m.quad(P(-5.6, 1.3).concat(z), P(-7, 3.8).concat(z), P(-7.5, 3.7).concat(z), P(-6.1, 1.3).concat(z), 'energy', 'edgeA' + s + z);
      m.quad(P(-7, 3.8).concat(z), P(-5.6, 5.6).concat(z), P(-5.9, 5.1).concat(z), P(-7.5, 3.7).concat(z), 'energy', 'edgeB' + s + z);
    }
  };
  blade(1);
  blade(-1);
  // the reactor orb where the blades meet
  m.ball([-6.2, 0, 0], 2.0, 'energy', 'orb', { n: 12, m: 7, squash: [1, 1, 1.05] });
  seam(m, -1.5, 9.5, -0.35, -0.05, 1.62, 'seam');
  engine(m, -11.6, 0, 0, 1.3, 1.6, 'e1');
  return m;
}

// ============================================================ H Sunhammer
// Built around its power: a great glowing sphere of energy held in an
// armoured cradle, two heavy claws above and below it, a hammer-headed
// prow, an engine block behind it with two engines, plates of light on
// the claws' inner faces.
function sunhammer() {
  const m = new Mesh();
  // the core
  m.ball([-2.2, 0, 0], 3.1, 'energy', 'sun', { n: 14, m: 9 });
  m.lathe([[-7, 0.8, 0.8, 0], [4, 0.8, 0.8, 0]], 6, 'dark', 'axle');
  // the claws
  slab(m, [[-7.2, 2.0], [-5.4, 5.2], [0.4, 5.2], [3.6, 2.6], [1.6, 2.2], [-2.2, 3.3]], 2.0, 0.6, 'hull', 'clawUp', { edge: 'hull2' });
  slab(m, [[-7.2, -2.0], [-2.2, -3.3], [1.6, -2.2], [3.6, -2.6], [0.4, -5.2], [-5.4, -5.2]], 2.0, 0.6, 'hull', 'clawLo', { edge: 'hull2' });
  slab(m, [[-4.6, 5.0], [-3.6, 6.4], [-0.4, 6.4], [0.4, 5.0]], 1.2, 0.35, 'trim', 'crestUp');
  slab(m, [[-4.6, -5.0], [0.4, -5.0], [-0.4, -6.4], [-3.6, -6.4]], 1.2, 0.35, 'trim', 'crestLo');
  // the hammer-headed prow
  slab(m, [[2.4, -2.3], [2.4, 2.3], [9, 1.6], [12.4, 0.5], [12.4, -0.5], [9, -1.6]], 1.8, 0.55, 'hull2', 'prow', { edge: 'hull' });
  seam(m, 4, 10.5, -0.2, 0.2, 1.85, 'seam');
  // the engine block
  slab(m, [[-11, -2.8], [-11, 2.8], [-6.6, 3.2], [-6.6, -3.2]], 2.3, 0.6, 'dark', 'block');
  seam(m, -10.2, -7.4, 1.3, 1.6, 2.35, 'ventA');
  seam(m, -10.2, -7.4, -1.6, -1.3, 2.35, 'ventB');
  engine(m, -12.2, 1.4, 0, 1.15, 1.6, 'e1');
  engine(m, -12.2, -1.4, 0, 1.15, 1.6, 'e2');
  return m;
}

const STEEL = {
  hull: ['#1d2540', '#34406a', '#5a6a9a', '#8f9fc4', '#c8d4ec'],
  hull2: ['#262c44', '#454e72', '#7480a8', '#aab6d6', '#dde4f4'],
  dark: ['#0f1222', '#1d2238', '#2e3552', '#47507a', '#6a74a0'],
};
const GUNMETAL = {
  hull: ['#17181f', '#2b2d38', '#474a59', '#707488', '#a6abbc'],
  hull2: ['#20222c', '#3a3d4c', '#5d6174', '#8b90a6', '#c0c4d4'],
  dark: ['#0b0c12', '#15161e', '#22232e', '#33354a', '#4a4d66'],
};
const PALE = {
  hull: ['#2e3240', '#545a6c', '#8a90a2', '#bfc4d0', '#eceef3'],
  hull2: ['#1d2540', '#34406a', '#5a6a9a', '#8f9fc4', '#c8d4ec'],
  dark: ['#151824', '#262a3a', '#3a4054', '#535a72', '#717892'],
};
const COMMON = {
  trim: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  metal: ['#141824', '#2a2c38', '#46444d', '#6d6a73', '#a7a4ad'],
  glow: ['#e3a857', '#f2cf8a', '#f6dcae', '#fff1cf', '#fff8ea'],
  energy: ['#ffb46a', '#ffcf8a', '#ffe0a8', '#fff0cc', '#fff8ea'],
};
const WARM = ['#c8553f', '#f2864e', '#ffcf8a', '#fff6e0'];

export const DESIGNS = [
  { name: 'E  DREADNOUGHT', what: 'A WARSHIP IN MINIATURE: ARMOURED WEDGE, COMMAND BLOCK, REACTOR GLOWING IN ITS SIDE, THREE ENGINES', build: dreadnought, mats: { ...STEEL, ...COMMON },
    engines: [[-11.65, 2.3, 0], [-11.65, 0.2, 0], [-11.65, -1.9, 0]], flame: WARM, size: 1.3, lights: [[-3.4, 0.7, 2.4, 6], [3.5, -0.7, 2.4, 5]] },
  { name: 'F  FORKJAW', what: 'ITS OWN CANNON: A SPLIT ARMOURED BOW WITH A BALL OF ENERGY CHARGING BETWEEN THE JAWS', build: forkjaw, mats: { ...GUNMETAL, ...COMMON },
    engines: [[-12.05, 1.5, 0], [-12.05, -1.5, 0]], flame: WARM, size: 1.6, lights: [[8.2, 0, 0, 7], [3.4, 0, 0, 4]] },
  { name: 'G  HALBERD', what: 'A WEAPON WITH ENGINES: LONG SPINE, A GREAT CRESCENT BLADE CURVING FORWARD ROUND A REACTOR ORB', build: halberd, mats: { ...PALE, ...COMMON },
    engines: [[-11.85, 0, 0]], flame: WARM, size: 2.0, lights: [[-6.2, 0, 0, 8]] },
  { name: 'H  SUNHAMMER', what: 'BUILT AROUND ITS POWER: A GLOWING SPHERE HELD IN ARMOURED CLAWS, A HAMMER-HEADED PROW', build: sunhammer, mats: { ...STEEL, ...COMMON },
    engines: [[-12.45, 1.4, 0], [-12.45, -1.4, 0]], flame: WARM, size: 1.6, lights: [[-2.2, 0, 0, 10]] },
];
