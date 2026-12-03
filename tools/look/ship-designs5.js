// Your ship, round 5 (the owner, after round 4: "more unique design").
// Still fighters in round 1's spirit (wings, a nose, cannons, plasma
// engines, seen from the side), but each with an outline nothing else in
// the game has, so it's recognisable from its silhouette alone. Not loaded
// by the game: tools/look/ship-sheet.mjs draws them.
//
// Same units as the game's models (one unit = one game pixel at scale 1;
// drawn at 0.84): the nose towards +x, y up, z towards the camera.
import { Mesh, V } from '../../js/model.js';

const mirror = (fn) => [-1, 1].forEach(fn);
const body = (m, st, mat, n = 8, pow = 0.5, part = 'b') => m.lathe(st, n, mat, (r, i, up) => part + r + (up ? 'u' : 'd'), { pow });
function engine(m, x, y, z, r, part) {
  m.lathe([[x - 0.15, r * 0.8, r * 0.8, y], [x + 0.7, r, r, y], [x + 2.4, r * 0.92, r * 0.92, y]], 8, 'metal', part, { cz: z });
  m.ball([x - 0.2, y, z], r * 0.68, 'glow', part + 'core', { n: 8, m: 4, squash: [0.35, 1, 1] });
}
// A square tube from a to b (in the side view's plane), r thick.
function tube(m, a, b, r, mat, part, ra = r) {
  const d = V.norm(V.sub(b, a));
  const n = [-d[1], d[0], 0];
  const ring = (p, w) => [V.add(p, V.add(V.mul(n, w), [0, 0, w])), V.add(p, V.add(V.mul(n, w), [0, 0, -w])), V.add(p, V.add(V.mul(n, -w), [0, 0, -w])), V.add(p, V.add(V.mul(n, -w), [0, 0, w]))];
  const A = ring(a, ra);
  const B = ring(b, r);
  for (let i = 0; i < 4; i++) m.quad(A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i], mat, part);
  m.quad(A[0], A[1], A[2], A[3], mat, part);
  m.quad(B[0], B[1], B[2], B[3], mat, part);
}

// ============================================================ Q Scorpion
// A fighter with a sting: a segmented armoured tail arching up over its
// back and ending in a glowing cannon aimed forward over its nose, short
// swept wings, a slit canopy, two engines under the tail's root.
// Gunmetal with amber joints.
function scorpion() {
  const m = new Mesh();
  body(m, [[-9.6, 1.4, 2.0, 0.2], [-8, 2.0, 2.5, 0.3], [-3, 2.0, 2.4, 0.3], [1.5, 1.6, 1.8, 0.1], [5.5, 1.0, 1.1, -0.2], [9, 0.45, 0.5, -0.45], [11, 0.05, 0.05, -0.55]],
    (r, i, up) => (!up ? 'belly' : r === 2 && i === 0 ? 'trim' : 'hull'), 8, 0.5);
  m.lathe([[0, 0.05, 0.7, 1.85], [1.5, 0.5, 0.85, 1.75], [5, 0.35, 0.6, 1.2], [6.6, 0.05, 0.15, 0.75]], 6, 'glass', 'canopy', { pow: 0.6 });
  mirror((s) => {
    m.plate([-6.5, -0.4, 2.2 * s], [0, -0.4, 1.9 * s], [-5.2, -0.9, 7.6 * s], [-7.8, -0.9, 7.6 * s], [0, 0.32, 0], 'hull', 'wing' + s, 'trim');
    engine(m, -12.1, -0.4, 1.05 * s, 0.85, 'eng' + s);
  });
  // the sting: segments along an arch over its back
  const P = [[-8.6, 1.9], [-10.4, 3.4], [-10.6, 5.2], [-9.2, 6.6], [-6.6, 7.3], [-3.6, 7.2], [-1.4, 6.6]];
  for (let i = 0; i < P.length - 1; i++) {
    const r = 1.05 - i * 0.08;
    tube(m, [...P[i], 0], [...P[i + 1], 0], r * 0.92, 'hull', 'seg' + i, r);
    if (i > 0) tube(m, [P[i][0] - 0.25, P[i][1], 0], [P[i][0] + 0.25, P[i][1], 0], r * 1.05, 'trim', 'joint' + i);
  }
  // its cannon, aimed forward
  m.lathe([[-1.8, 0.62, 0.62, 6.5], [-0.6, 0.62, 0.62, 6.5], [-0.5, 0.42, 0.42, 6.45], [3.4, 0.36, 0.36, 6.35]], 6, 'metal', 'stinger');
  m.box([2.8, 6.0, -0.36], [3.6, 6.7, 0.36], 'energy', 'stingLit');
  m.ball([-1.6, 6.5, 0], 0.75, 'energy', 'stingCore', { n: 8, m: 5 });
  return m;
}

// ============================================================ R Diamondback
// A joined-wing fighter: a lower wing sweeping back from its belly and an
// upper wing sweeping forward and down from the top of its tail fin meet
// at the tips, so from the side its wings make a diamond frame round it;
// lights burn where they join; one big engine. Pale grey, steel blue,
// amber.
function diamondback() {
  const m = new Mesh();
  body(m, [[-10.2, 1.2, 1.6, 0.3], [-8.5, 1.7, 2.1, 0.35], [-3, 1.8, 2.0, 0.3], [2, 1.4, 1.5, 0.1], [6, 0.85, 0.9, -0.15], [9.5, 0.35, 0.4, -0.35], [11.4, 0.04, 0.05, -0.4]],
    (r, i, up) => (!up ? 'belly' : r === 3 && (i === 0 || i === 7) ? 'trim' : r === 1 ? 'blue' : 'hull'), 8, 0.5);
  m.lathe([[0.5, 0.05, 0.65, 1.6], [2, 0.5, 0.8, 1.5], [5.4, 0.35, 0.55, 1.0], [7, 0.05, 0.15, 0.6]], 6, 'glass', 'canopy', { pow: 0.6 });
  // the tail fin the upper wing hangs from
  m.plate([-10.0, 1.6, 0.15], [-6.0, 1.8, 0.15], [-8.4, 4.6, 0.15], [-10.4, 4.6, 0.15], [0, 0, -0.3], 'blue', 'fin', 'trim');
  mirror((s) => {
    // lower wing: from the belly, swept back to the tip
    m.plate([-2.2, -1.0, 1.4 * s], [3.0, -1.0, 1.2 * s], [-4.6, -0.95, 9.2 * s], [-6.6, -0.95, 9.2 * s], [0, 0.3, 0], 'hull', 'wLo' + s, 'blue');
    // upper wing: from the fin's top, forward and down to the same tip
    m.plate([-10.0, 4.3, 0.2 * s], [-8.4, 4.3, 0.2 * s], [-4.8, -0.55, 9.2 * s], [-6.4, -0.55, 9.2 * s], [0, 0, 0.25 * s], 'hull', 'wUp' + s, 'blue');
    // the joint: a pod with a light
    m.lathe([[-7.4, 0.45, 0.45, -0.7], [-6.6, 0.6, 0.6, -0.7], [-3.8, 0.55, 0.55, -0.7], [-2.6, 0.2, 0.2, -0.7]], 6, 'trim', 'tipPod' + s, { cz: 9.35 * s });
    m.box([-3.4, -0.95, 9.35 * s - 0.3], [-2.6, -0.45, 9.35 * s + 0.3], 'energy', 'tipLit' + s);
  });
  m.lathe([[-11.4, 1.0, 1.1, 0.3], [-10.4, 1.15, 1.25, 0.3], [-8.8, 1.05, 1.15, 0.3]], 10, 'metal', 'nozzle');
  m.ball([-11.45, 0.3, 0], 0.82, 'glow', 'core', { n: 10, m: 4, squash: [0.3, 1, 1.1] });
  return m;
}

// ============================================================ S Twinfang
// Two slim hulls side by side, their long noses reaching forward like a
// pair of fangs with a bar of energy charging between them, a cockpit
// pod riding between the hulls on the joining wing, outer wings, an
// engine at the back of each hull. Steel blue and amber.
function twinfang() {
  const m = new Mesh();
  mirror((s) => {
    const z = 3.0 * s;
    m.lathe([[-10.4, 1.0, 1.05, 0], [-9, 1.35, 1.4, 0.05], [-3, 1.35, 1.35, 0.05], [3, 1.0, 1.0, -0.05], [8, 0.55, 0.55, -0.2], [12, 0.05, 0.05, -0.35]], 8,
      (r, i, up) => (!up ? 'belly' : r === 2 && (i === 0 || i === 7) ? 'trim' : 'hull'), 'hull' + s, { cz: z, pow: 0.5 });
    m.box([7.4, -0.75, z - 0.3], [9.4, -0.15, z + 0.3], 'trim', 'fangBand' + s);
    engine(m, -12.4, 0, z, 0.95, 'eng' + s);
    // outer wings
    m.plate([-8.6, -0.3, 4.0 * s], [-2.4, -0.3, 3.9 * s], [-6.6, -0.75, 9.6 * s], [-8.8, -0.75, 9.6 * s], [0, 0.3, 0], 'hull', 'wOut' + s, 'trim');
  });
  // the joining wing and the cockpit pod on it
  m.plate([-7.6, -0.15, -2.4], [0.5, -0.15, -2.4], [0.5, -0.15, 2.4], [-7.6, -0.15, 2.4], [0, 0.3, 0], 'blue', 'mid');
  m.lathe([[-6, 0.6, 0.8, 0.55], [-4.5, 1.2, 1.2, 0.7], [0.5, 1.2, 1.15, 0.7], [3.6, 0.7, 0.7, 0.5], [5.4, 0.1, 0.12, 0.35]], 8, (r, i, up) => (up ? 'blue' : 'belly'), 'pod', { pow: 0.5 });
  m.lathe([[-1.2, 0.05, 0.6, 1.7], [0.2, 0.45, 0.7, 1.6], [3, 0.3, 0.5, 1.2], [4.4, 0.05, 0.12, 0.8]], 6, 'glass', 'canopy', { pow: 0.6 });
  // the charge between the fangs
  m.box([9.0, -0.55, -2.6], [9.5, -0.05, 2.6], 'energy', 'bar');
  return m;
}

// ============================================================ T Firebird
// A bird of fire: a sleek body with a crest of three swept blades on its
// back, wings whose trailing edges break into long glowing feathers, a
// fan of tail feathers below its engine. Deep crimson with gold.
function firebird() {
  const m = new Mesh();
  body(m, [[-10, 1.3, 1.8, 0.3], [-8.4, 1.9, 2.4, 0.35], [-3, 2.0, 2.3, 0.3], [1.5, 1.6, 1.7, 0.1], [5.5, 1.0, 1.05, -0.15], [9, 0.4, 0.45, -0.35], [11.2, 0.04, 0.05, -0.45]],
    (r, i, up) => (!up ? 'belly' : r === 3 && (i === 0 || i === 7) ? 'trim' : 'hull'), 8, 0.5);
  m.lathe([[0.2, 0.05, 0.7, 1.75], [1.7, 0.5, 0.85, 1.65], [5.2, 0.35, 0.6, 1.1], [6.8, 0.05, 0.15, 0.7]], 6, 'glass', 'canopy', { pow: 0.6 });
  // the crest: three swept blades, longest in the middle
  [[-3.2, 3.2, 0], [-5.0, 4.4, 1], [-6.8, 3.6, 2]].forEach(([x, h, i]) => {
    m.plate([x - 0.4, 1.7, 0.12], [x + 1.6, 1.8, 0.12], [x - 2.6, 1.7 + h, 0.1], [x - 3.6, 1.7 + h, 0.1], [0, 0, -0.24], i === 1 ? 'trim' : 'hull', 'crest' + i, 'trim');
  });
  mirror((s) => {
    m.plate([-6.4, -0.4, 2.2 * s], [1.0, -0.4, 1.9 * s], [-5.4, -0.9, 8.4 * s], [-7.4, -0.9, 8.4 * s], [0, 0.32, 0], 'hull', 'wing' + s, 'trim');
    // feathers fanning back from the trailing edge
    for (let i = 0; i < 4; i++) {
      const z0 = 2.6 + i * 1.5;
      const back = 3.2 + (i === 1 || i === 2 ? 0.8 : 0) - i * 0.3;
      m.plate([-6.6 - i * 0.2, -0.5 - i * 0.1, z0 * s], [-5.6 - i * 0.2, -0.5 - i * 0.1, (z0 + 1.3) * s], [-6.6 - i * 0.2 - back, -0.55 - i * 0.12, (z0 + 1.0) * s], [-6.9 - i * 0.2 - back, -0.55 - i * 0.12, (z0 + 0.4) * s],
        [0, 0.22, 0], i === 3 ? 'trim' : 'feather', 'f' + i + s, 'energy');
    }
    engine(m, -11.8, 0.4, 0.9 * s, 0.85, 'eng' + s);
  });
  // tail feathers below the engines
  [[-1.2, 0], [0, 1], [1.2, 2]].forEach(([dz, i]) => {
    m.plate([-8.6, -1.3, dz], [-6.6, -1.3, dz], [-10.6 - (i === 1 ? 0.8 : 0), -3.8 - (i === 1 ? 0.5 : 0), dz * 1.6], [-11.6 - (i === 1 ? 0.8 : 0), -3.6 - (i === 1 ? 0.5 : 0), dz * 1.6], [0, 0, 0.22], i === 1 ? 'trim' : 'feather', 'tail' + i, 'energy');
  });
  return m;
}

const AMBER = ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'];
const METAL = ['#141824', '#2a2c38', '#46444d', '#6d6a73', '#a7a4ad'];
const WARM_GLOW = ['#c98f4a', '#e3a857', '#f2cf8a', '#f6dcae', '#efe3cf'];
const GLASS = ['#10162a', '#1f2c48', '#36507a', '#7f9cc8', '#dfeaf8'];
const WARM_ENERGY = ['#ffcf8a', '#ffcf8a', '#ffe4b0', '#fff1cf', '#fff8ea'];
const STEEL = { hull: ['#1d2540', '#34406a', '#5a6a9a', '#8f9fc4', '#c8d4ec'], belly: ['#10142a', '#1d2540', '#2a3456', '#3e4a74', '#5a6a9a'] };
const PALE = { hull: ['#2e3240', '#545a6c', '#8a90a2', '#bfc4d0', '#eceef3'], belly: ['#151824', '#262a3a', '#3a4054', '#535a72', '#717892'] };
const GUN = { hull: ['#17181f', '#2b2d38', '#474a59', '#707488', '#a6abbc'], belly: ['#0d0e14', '#191a22', '#262833', '#383b4a', '#4e5264'] };
const CRIMSON = { hull: ['#2a0c10', '#5c1a1e', '#8e2e2a', '#c0503c', '#e88a68'], belly: ['#1a080c', '#341014', '#521a1c', '#702a26', '#8e3c32'] };
const BASE = { trim: AMBER, metal: METAL, glow: WARM_GLOW, glass: GLASS, energy: WARM_ENERGY, blue: STEEL.hull };
const WARM = ['#c8553f', '#f2864e', '#ffcf8a', '#fff6e0'];

export const DESIGNS = [
  { name: 'Q  SCORPION', what: 'A FIGHTER WITH A STING: A SEGMENTED TAIL ARCHING OVER ITS BACK, ENDING IN A GLOWING CANNON AIMED FORWARD', build: scorpion, mats: { ...BASE, ...GUN },
    engines: [[-12.3, -0.4, -1.05], [-12.3, -0.4, 1.05]], flame: WARM, size: 1.1, lights: [[-1.6, 6.5, 0, 4]] },
  { name: 'R  DIAMONDBACK', what: 'JOINED WINGS: A LOWER WING SWEPT BACK AND AN UPPER WING SWEPT FORWARD MEET AT THE TIPS, A DIAMOND FRAME', build: diamondback, mats: { ...BASE, ...PALE },
    engines: [[-11.6, 0.3, 0]], flame: WARM, size: 1.7 },
  { name: 'S  TWINFANG', what: 'TWO SLIM HULLS WITH LONG FANG NOSES, A BAR OF ENERGY CHARGING BETWEEN THEM, A COCKPIT POD BETWEEN THE HULLS', build: twinfang, mats: { ...BASE, ...STEEL },
    engines: [[-12.6, 0, -3], [-12.6, 0, 3]], flame: WARM, size: 1.3, lights: [[9.2, -0.3, 0, 4]] },
  { name: 'T  FIREBIRD', what: 'A BIRD OF FIRE: A CREST OF BLADES ON ITS BACK, WINGS THAT BREAK INTO GLOWING FEATHERS, A FAN OF TAIL FEATHERS', build: firebird, mats: { ...BASE, ...CRIMSON, feather: ['#5a2412', '#8a3a1a', '#c0602a', '#e8904a', '#f8c080'] },
    engines: [[-12.0, 0.4, -0.9], [-12.0, 0.4, 0.9]], flame: WARM, size: 1.1 },
];
