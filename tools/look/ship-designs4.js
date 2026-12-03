// Your ship, round 4 (the owner, after round 3: of all the rounds they
// like the first one best, A Spear, B Talon, C Vanguard, D Specter, and
// asked for more like those). Four new sci-fi fighters in that spirit:
// real wings and a fighter's shape, cannons, plasma engines, a little
// glowing energy; seen from the side like round 1. Not loaded by the
// game: tools/look/ship-sheet.mjs draws them.
//
// Same units as the game's models (one unit = one game pixel at scale 1;
// drawn at 0.84): the nose towards +x, y up, z towards the camera.
import { Mesh } from '../../js/model.js';

const mirror = (fn) => [-1, 1].forEach(fn);
const body = (m, st, mat, n = 8, pow = 0.5) => m.lathe(st, n, mat, (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow });
// an engine bell pointing back with its glowing core
function engine(m, x, y, z, r, part) {
  m.lathe([[x - 0.15, r * 0.8, r * 0.8, y], [x + 0.7, r, r, y], [x + 2.4, r * 0.92, r * 0.92, y]], 8, 'metal', part, { cz: z });
  m.ball([x - 0.2, y, z], r * 0.68, 'glow', part + 'core', { n: 8, m: 4, squash: [0.35, 1, 1] });
}
// a gun barrel along x with a glowing muzzle
function gun(m, x0, x1, y, z, r, part, ring = 'metal') {
  m.lathe([[x0, r * 1.3, r * 1.3, y], [x0 + 1.2, r * 1.3, r * 1.3, y], [x0 + 1.25, r, r, y], [x1, r * 0.85, r * 0.85, y]], 6, (i) => (i === 0 ? ring : 'metal'), part, { cz: z });
  m.box([x1 - 0.6, y - r, z - r], [x1 + 0.15, y + r, z + r], 'energy', part + 'muzzle');
}

// ============================================================ M Sabre
// Spear's sharper sister: a long needle nose, a blue-tinted slit visor, a
// wide delta wing with a long cannon under each side, blades under its tail and two stacked plasma engines. Pale grey,
// steel blue and an amber stripe.
function sabre() {
  const m = new Mesh();
  body(m, [[-10.4, 1.4, 2.0, 0.4], [-9, 2.1, 2.7, 0.45], [-4.5, 2.1, 2.6, 0.35], [-0.5, 1.7, 2.0, 0.15], [3.5, 1.15, 1.35, -0.05], [7.5, 0.6, 0.65, -0.25], [11.4, 0.05, 0.05, -0.4]],
    (r, i, up) => (!up ? 'belly' : i === 0 && r >= 1 && r <= 3 ? 'trim' : r === 1 ? 'blue' : 'hull'), 8, 0.45);
  m.lathe([[-3.4, 0.05, 0.6, 2.0], [-1.8, 0.55, 0.8, 1.9], [2.6, 0.45, 0.6, 1.5], [4.8, 0.05, 0.15, 1.1]], 6, 'glass', 'visor', { pow: 0.6 });
  mirror((s) => {
    m.plate([-9.2, -0.5, 2.3 * s], [1.0, -0.4, 1.8 * s], [-7.0, -1.0, 9.8 * s], [-9.8, -1.0, 9.8 * s], [0, 0.32, 0], 'hull', 'wing' + s, 'trim');
    m.plate([-9.3, -0.67, 6.8 * s], [-6.6, -0.67, 6.8 * s], [-6.9, -0.82, 8.6 * s], [-9.6, -0.82, 8.6 * s], [0, 0.35, 0], 'blue', 'band' + s);
    gun(m, -3.5, 6.4, -1.05, 3.4 * s, 0.32, 'gun' + s);
    engine(m, -12.4, 0.95, 1.0 * s, 0.95, 'eng' + s);
  });
  m.plate([-9.8, -1.4, 0.2], [-6.4, -1.3, 0.2], [-8.4, -3.9, 0.4], [-10.4, -3.9, 0.4], [0, 0, -0.4], 'blue', 'ventral', 'trim');
  return m;
}

// ============================================================ N Corsair
// Talon's cousin: a hooked armoured nose with a lit eye-slit, inverted gull
// wings with an engine slung under each bend, glowing cannon rods along
// the wingtips and a blade on its spine. Gunmetal with amber light.
function corsair() {
  const m = new Mesh();
  body(m, [[-10, 1.6, 1.9, 0.6], [-7, 2.3, 2.4, 0.6], [-2, 2.2, 2.2, 0.4], [2.5, 1.7, 1.7, 0.1], [6, 1.1, 1.2, -0.5], [9, 0.45, 0.55, -1.3], [10.9, 0.05, 0.1, -1.95]],
    (r, i, up) => (!up ? 'belly' : r === 4 && (i === 1 || i === 2) ? 'trim' : r === 1 ? 'dark' : 'hull'), 8, 0.6);
  m.lathe([[1, 0.05, 0.9, 1.6], [2.5, 0.5, 1.0, 1.45], [5.2, 0.32, 0.7, 0.82], [6.4, 0.05, 0.2, 0.45]], 6, 'glass', 'eye', { pow: 0.6 });
  mirror((s) => {
    const up = [0, 0.3, 0];
    // inverted gull wing: down to the bend, then up and out
    m.plate([-7, 0.0, 2.1 * s], [0.5, -0.1, 1.9 * s], [-2.8, -1.7, 4.0 * s], [-7.8, -1.7, 4.0 * s], up, 'hull', 'wIn' + s, 'dark');
    m.plate([-7.8, -1.7, 4.0 * s], [-2.8, -1.7, 4.0 * s], [-6.8, -0.4, 9.8 * s], [-9.4, -0.4, 9.8 * s], up, 'hull', 'wOut' + s, 'dark');
    m.plate([-7.9, -1.55, 4.8 * s], [-4.0, -1.55, 4.8 * s], [-4.9, -1.15, 6.2 * s], [-8.3, -1.15, 6.2 * s], [0, 0.34, 0], 'trim', 'band' + s);
    // an engine under each bend
    engine(m, -10.6, -2.2, 4.0 * s, 0.95, 'eng' + s);
    m.lathe([[-8.2, 0.9, 0.9, -2.2], [-3.2, 0.75, 0.75, -2.2], [-2, 0.3, 0.3, -2.2]], 8, 'hull', 'pod' + s, { cz: 4.0 * s });
    // glowing cannon rods along the tips
    m.lathe([[-9.6, 0.32, 0.32, -0.35], [-1.2, 0.26, 0.26, -0.35]], 6, 'metal', 'rod' + s, { cz: 9.9 * s });
    m.box([-6.6, -0.6, 9.9 * s - 0.27], [-1.0, -0.1, 9.9 * s + 0.27], 'energy', 'rodLit' + s);
  });
  m.plate([-8.4, 2.4, 0.15], [-3, 2.1, 0.15], [-7.6, 4.0, 0.15], [-9.4, 4.0, 0.15], [0, 0, -0.3], 'dark', 'spine', 'trim');
  m.ball([-10.1, 0.6, 0], 1.3, 'dark', 'tailCap', { n: 8, m: 4, squash: [0.4, 1, 1.2] });
  return m;
}

// ============================================================ O Lancer
// Vanguard grown up: one great rail cannon riding along its spine and
// reaching past its nose, blue coils glowing along it, an armoured
// cockpit with a lit slit below its muzzle end, big swept wings stepped at
// the back and two large thrusters. White armour, steel blue and amber.
function lancer() {
  const m = new Mesh();
  body(m, [[-10.3, 1.7, 2.3, 0.3], [-8.8, 2.4, 2.9, 0.4], [-3.5, 2.5, 2.8, 0.4], [1.5, 2.0, 2.0, 0.2], [5.5, 1.3, 1.3, -0.1], [8.5, 0.6, 0.7, -0.3], [10.2, 0.1, 0.15, -0.4]],
    (r, i, up) => (!up ? 'belly' : r === 2 ? 'blue' : 'hull'), 8, 0.4);
  m.lathe([[2.4, 0.1, 1.0, 1.9], [3.4, 0.7, 1.15, 1.85], [6.2, 0.55, 0.9, 1.5], [7.6, 0.1, 0.4, 1.1]], 6, 'hull', 'cab', { pow: 0.35 });
  m.box([4.4, 1.85, -0.75], [6.4, 2.2, 0.75], 'glass', 'slit');
  // the rail cannon on its spine
  m.lathe([[-7.6, 0.7, 0.75, 3.15], [-6.2, 0.85, 0.9, 3.2], [3, 0.7, 0.75, 3.15], [12.6, 0.42, 0.45, 3.05]], 8, 'metal', 'lance');
  m.box([11.6, 2.62, -0.45], [12.8, 3.48, 0.45], 'energy', 'muzzle');
  for (const x of [-3, 1, 5]) m.box([x, 2.4, -0.95], [x + 1.2, 3.85, 0.95], 'energy', 'coil' + x);
  m.plate([-6.5, 2.3, 0.3], [2.5, 2.2, 0.3], [2.0, 2.65, 0.3], [-6.2, 2.75, 0.3], [0, 0, -0.6], 'blue', 'mount');
  mirror((s) => {
    m.plate([-9.2, -0.3, 2.6 * s], [-0.5, -0.3, 2.5 * s], [-7, -0.8, 10.2 * s], [-10, -0.8, 10.2 * s], [0, 0.35, 0], 'hull', 'wing' + s, 'blue');
    m.plate([-10.6, -0.42, 4.2 * s], [-8.8, -0.42, 4.2 * s], [-9.4, -0.62, 7.6 * s], [-11.1, -0.62, 7.6 * s], [0, 0.32, 0], 'blue', 'flap' + s);
    m.plate([-7.4, -0.47, 9.0 * s], [-6.6, -0.47, 9.0 * s], [-7.1, -0.6, 10.3 * s], [-8.0, -0.6, 10.3 * s], [0, 0.4, 0], 'trim', 'tip' + s);
    engine(m, -12.6, 0.6, 1.2 * s, 1.15, 'eng' + s);
  });
  return m;
}

// ============================================================ P Wraith
// Specter's dark twin: a low chined body with seams of pale light, wings
// swept FORWARD from its tail to their tips, a shark-fin blade on its back
// with a lit tip, a pair of small cannons by its nose and one wide engine
// burning pale blue.
function wraith() {
  const m = new Mesh();
  body(m, [[-10.4, 1.1, 2.4, 0.2], [-8.5, 1.6, 3.6, 0.2], [-3, 1.7, 3.6, 0.2], [2, 1.3, 2.8, 0.05], [6, 0.8, 1.6, -0.15], [9, 0.35, 0.7, -0.3], [11.2, 0.04, 0.06, -0.4]],
    (r, i, up) => (!up ? 'belly' : (i === 0 || i === 4) && r >= 1 && r <= 4 ? 'energy' : 'hull'), 10, 0.3);
  m.lathe([[-0.5, 0.05, 0.9, 1.45], [1, 0.3, 1.1, 1.4], [4, 0.25, 0.8, 0.95], [5.5, 0.03, 0.2, 0.6]], 6, 'glass', 'visor', { pow: 0.5 });
  mirror((s) => {
    // forward-swept wings: root at the back, tip forward
    m.plate([-9.4, -0.1, 3.4 * s], [-3.4, 0.0, 3.2 * s], [-1.2, -0.5, 9.8 * s], [-3.6, -0.5, 9.8 * s], [0, 0.28, 0], 'hull', 'wing' + s, 'dark');
    m.plate([-8.2, 0.19, 4.3 * s], [-4.6, 0.22, 4.2 * s], [-2.7, -0.08, 8.9 * s], [-3.3, -0.08, 8.9 * s], [0, 0.03, 0], 'energy', 'seam' + s);
    m.box([-3.6, -0.75, 9.6 * s - 0.25], [-1.2, -0.4, 9.6 * s + 0.25], 'energy', 'tip' + s);
    gun(m, 1.5, 8.4, -0.75, 1.9 * s, 0.24, 'gun' + s);
  });
  m.plate([-9.8, 1.6, 0.15], [-3.5, 1.7, 0.15], [-9.6, 5.2, 0.12], [-11.6, 5.2, 0.12], [0, 0, -0.3], 'hull', 'blade', 'dark');
  m.plate([-11.55, 4.9, 0.16], [-9.65, 4.9, 0.16], [-9.6, 5.2, 0.16], [-11.6, 5.2, 0.16], [0, 0, -0.32], 'energy', 'bladeTip');
  m.lathe([[-11, 0.7, 1.8, 0.2], [-10.2, 0.95, 2.2, 0.2], [-8.6, 0.9, 2.1, 0.2]], 10, 'metal', 'eng', { pow: 0.35 });
  m.ball([-11.05, 0.2, 0], 0.7, 'glow', 'core', { n: 10, m: 4, squash: [0.3, 0.85, 2.3] });
  return m;
}

const AMBER = ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'];
const METAL = ['#141824', '#2a2c38', '#46444d', '#6d6a73', '#a7a4ad'];
const WARM_GLOW = ['#c98f4a', '#e3a857', '#f2cf8a', '#f6dcae', '#efe3cf'];
const SABRE_MATS = {
  hull: ['#2e3240', '#545a6c', '#8a90a2', '#bfc4d0', '#eceef3'],
  belly: ['#151824', '#262a3a', '#3a4054', '#535a72', '#717892'],
  blue: ['#1d2540', '#34406a', '#5a6a9a', '#8f9fc4', '#c8d4ec'],
  trim: AMBER,
  glass: ['#10162a', '#1f2c48', '#36507a', '#7f9cc8', '#dfeaf8'],
  metal: METAL,
  glow: WARM_GLOW,
  energy: ['#ffcf8a', '#ffcf8a', '#ffe4b0', '#fff1cf', '#fff8ea'],
};
const CORSAIR_MATS = {
  hull: ['#17181f', '#2b2d38', '#474a59', '#707488', '#a6abbc'],
  belly: ['#0d0e14', '#191a22', '#262833', '#383b4a', '#4e5264'],
  dark: ['#0b0c12', '#15161e', '#22232e', '#33354a', '#4a4d66'],
  trim: AMBER,
  glass: ['#1a0e10', '#3a1a16', '#6a321e', '#b0602e', '#f2b25a'],
  metal: METAL,
  glow: WARM_GLOW,
  energy: ['#f2a860', '#f2b870', '#ffd59a', '#ffe9c4', '#fff6e4'],
};
const LANCER_MATS = {
  hull: ['#2e3240', '#545a6c', '#8a90a2', '#bfc4d0', '#eceef3'],
  belly: ['#151824', '#262a3a', '#3a4054', '#535a72', '#717892'],
  blue: ['#1d2540', '#34406a', '#5a6a9a', '#8f9fc4', '#c8d4ec'],
  trim: AMBER,
  glass: ['#ffcf8a', '#ffcf8a', '#ffe0a8', '#fff0cc', '#fff8ea'],
  metal: METAL,
  glow: WARM_GLOW,
  energy: ['#8fb4e8', '#a8c4ec', '#c6d8f2', '#e2ecf8', '#f6faff'],
};
const WRAITH_MATS = {
  hull: ['#141826', '#262c42', '#3c4462', '#5c6688', '#8a94b4'],
  belly: ['#0a0c16', '#141826', '#1e2336', '#2c3249', '#3e4560'],
  dark: ['#0a0c16', '#121626', '#1e2336', '#2c3249', '#3e4560'],
  glass: ['#0f1a2c', '#1f3452', '#3a5c86', '#86a8d4', '#e2ecf8'],
  metal: METAL,
  glow: ['#6f94cc', '#a8c4ec', '#d6e6f8', '#eef5fc', '#f8fbff'],
  energy: ['#8fb4e8', '#a8c4ec', '#c6d8f2', '#e2ecf8', '#f6faff'],
};
const WARM = ['#c8553f', '#f2864e', '#ffcf8a', '#fff6e0'];
const COOL = ['#3a5a94', '#6f94cc', '#c6d8f2', '#f6faff'];

export const DESIGNS = [
  { name: 'M  SABRE', what: 'LIKE A SPEAR, SHARPER: NEEDLE NOSE, SLIT VISOR, DELTA WING WITH A LONG CANNON UNDER EACH SIDE, TWIN ENGINES', build: sabre, mats: SABRE_MATS,
    engines: [[-12.6, 0.95, -1], [-12.6, 0.95, 1]], flame: WARM, size: 1.3 },
  { name: 'N  CORSAIR', what: 'LIKE B TALON: HOOKED NOSE, BENT GULL WINGS WITH AN ENGINE UNDER EACH BEND, GLOWING CANNONS ON THE TIPS', build: corsair, mats: CORSAIR_MATS,
    engines: [[-10.8, -2.2, -4.0], [-10.8, -2.2, 4.0]], flame: WARM, size: 1.3 },
  { name: 'O  LANCER', what: 'LIKE C VANGUARD: ONE GREAT RAIL CANNON ALONG ITS BACK WITH GLOWING COILS, ARMOURED COCKPIT, BIG THRUSTERS', build: lancer, mats: LANCER_MATS, flatGlass: true,
    engines: [[-12.8, 0.6, -1.2], [-12.8, 0.6, 1.2]], flame: WARM, size: 1.7 },
  { name: 'P  WRAITH', what: 'LIKE D SPECTER: DARK CHINED BODY, WINGS SWEPT FORWARD, SHARK-FIN BLADE, NOSE CANNONS, PALE BLUE ENGINE', build: wraith, mats: WRAITH_MATS,
    engines: [[-11.1, 0.2, 0]], flame: COOL, size: 1.6 },
];
