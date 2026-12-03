// Four designs for your ship (the owner, after v0.38.6: today's ship "looks
// like an F-14 from the 90s"; they want a futuristic sci-fi craft that
// looks like it could take down the whole invader fleet). Not loaded by
// the game: tools/look/ship-sheet.mjs draws them beside today's ship.
//
// Built like the game's models: one unit = one game pixel, the nose
// towards +x, y up, z towards the camera (the wing nearest you is +z).
// Each is about as long as today's ship (21 units drawn at 0.84, about 18
// game pixels), so the hit area (much smaller than the drawing) stays as
// it is. The game sees it from the side and a little above, so what
// matters most is its side view: none has a bubble canopy or upright twin
// tail fins (today's "jet fighter" look).
import { Mesh } from '../../js/model.js';

const mirror = (fn) => [-1, 1].forEach(fn);

// ============================================================ A Spear
// A long, sharp interceptor: a needle nose growing into a crisp
// diamond-section body, a thin slit visor flush with its spine, low delta
// wings with lit leading edges, blades under its tail instead of fins, a
// chin rail cannon and two stacked plasma engines.
function spear() {
  const m = new Mesh();
  m.lathe([[-10.2, 1.3, 2.0, 0.4], [-9, 2.0, 2.7, 0.4], [-4.5, 2.0, 2.6, 0.3], [-0.5, 1.6, 2.0, 0.1], [3.5, 1.1, 1.3, -0.1], [7.5, 0.55, 0.6, -0.3], [11, 0.05, 0.05, -0.45]], 8,
    (r, i, up) => (!up ? 'belly' : i === 0 && r >= 2 && r <= 3 ? 'trim' : 'hull'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow: 0.45 });
  // a slit visor on the spine
  m.lathe([[-3, 0.05, 0.55, 1.95], [-1.5, 0.5, 0.75, 1.85], [2.5, 0.4, 0.55, 1.45], [4.6, 0.05, 0.15, 1.05]], 6, 'glass', 'visor', { pow: 0.6 });
  mirror((s) => {
    // delta wing, its leading edge lit
    m.plate([-9.2, -0.5, 2.3 * s], [1.5, -0.4, 1.7 * s], [-7.2, -1.0, 9.8 * s], [-9.8, -1.0, 9.8 * s], [0, 0.3, 0], 'hull', 'wing' + s, 'trim');
    m.plate([-8.6, -0.69, 7.4 * s], [-6.8, -0.69, 7.4 * s], [-7.0, -0.84, 9.3 * s], [-9.3, -0.84, 9.3 * s], [0, 0.33, 0], 'dark', 'wingTip' + s);
    // stacked engines
    m.lathe([[-10.7, 0.75, 0.75, 0.9], [-9.6, 0.95, 0.95, 0.9], [-8.4, 0.9, 0.9, 0.9]], 8, 'metal', 'eng' + s, { cz: 1.0 * s });
    m.ball([-10.75, 0.9, 1.0 * s], 0.62, 'glow', 'core' + s, { n: 8, m: 4, squash: [0.35, 1, 1] });
  });
  // ventral blades under the tail
  m.plate([-9.6, -1.4, 0.2], [-6.2, -1.3, 0.2], [-8.2, -3.8, 0.4], [-10.2, -3.8, 0.4], [0, 0, -0.4], 'dark', 'ventral', 'trim');
  // a chin rail cannon
  m.lathe([[1, 0.35, 0.35, -1.25], [9.6, 0.28, 0.28, -1.25]], 6, 'metal', 'rail');
  m.box([8.6, -1.45, -0.2], [9.7, -1.05, 0.2], 'energy', 'railTip');
  return m;
}
const SPEAR_MATS = {
  hull: ['#1d2540', '#34406a', '#5a6a9a', '#8f9fc4', '#c8d4ec'],
  belly: ['#10142a', '#1d2540', '#2a3456', '#3e4a74', '#5a6a9a'],
  dark: ['#0f1222', '#1d2238', '#2e3552', '#47507a', '#6a74a0'],
  trim: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  glass: ['#10162a', '#1f2c48', '#36507a', '#7f9cc8', '#dfeaf8'],
  metal: ['#141824', '#2a2c38', '#46444d', '#6d6a73', '#a7a4ad'],
  glow: ['#c98f4a', '#e3a857', '#f2cf8a', '#f6dcae', '#efe3cf'],
  energy: ['#ffcf8a', '#ffcf8a', '#ffe4b0', '#fff1cf', '#fff8ea'],
};

// ============================================================ B Talon
// A predator: an armoured beak of a nose that hooks down, gull wings that
// drop from its body and climb to their tips, a blade of light along each
// wingtip, a dark tinted eye-slit, and its two engines riding high on its
// back like a hunter's shoulders. Gunmetal with amber light.
function talon() {
  const m = new Mesh();
  m.lathe([[-9.6, 1.5, 1.8, 0.6], [-6.5, 2.3, 2.4, 0.6], [-1.5, 2.2, 2.2, 0.4], [2.5, 1.7, 1.7, 0.1], [6, 1.1, 1.2, -0.5], [9, 0.45, 0.55, -1.3], [10.8, 0.05, 0.1, -1.95]], 8,
    (r, i, up) => (!up ? 'belly' : r === 4 && (i === 1 || i === 2) ? 'trim' : 'hull'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow: 0.6 });
  // the eye-slit: dark glass, set forward
  m.lathe([[1, 0.05, 0.9, 1.55], [2.5, 0.45, 1.0, 1.4], [5.2, 0.3, 0.7, 0.8], [6.4, 0.05, 0.2, 0.45]], 6, 'glass', 'eye', { pow: 0.6 });
  mirror((s) => {
    // engines high on its back
    m.lathe([[-10.6, 0.8, 0.8, 2.5], [-9.7, 1.05, 1.0, 2.55], [-4.5, 0.95, 0.9, 2.45], [-2.4, 0.35, 0.35, 2.15]], 8,
      (r, i, up) => (r === 1 && up ? 'trim' : 'hull'), 'pod' + s, { cz: 1.25 * s });
    m.ball([-10.65, 2.5, 1.25 * s], 0.62, 'glow', 'core' + s, { n: 8, m: 4, squash: [0.35, 1, 1] });
    // gull wings: down from the body, then up to the tip
    const up = [0, 0.3, 0];
    m.plate([-6.5, 0.2, 2.1 * s], [0.5, 0.1, 1.9 * s], [-3.4, -1.7, 5.6 * s], [-7.6, -1.7, 5.6 * s], up, 'hull', 'wIn' + s, 'dark');
    m.plate([-7.6, -1.7, 5.6 * s], [-3.4, -1.7, 5.6 * s], [-7.4, -0.2, 9.8 * s], [-9.8, -0.2, 9.8 * s], up, 'hull', 'wOut' + s, 'dark');
    // a blade of light along the tip
    m.plate([-10.2, -0.25, 9.8 * s], [-4.6, 0.05, 9.95 * s], [-4.6, 0.25, 9.95 * s], [-10.2, 0.2, 9.8 * s], [0, 0, 0.25 * s], 'energy', 'blade' + s);
  });
  // a short spine blade between the engines
  m.plate([-8.5, 2.4, 0.15], [-3, 2.1, 0.15], [-7.5, 3.6, 0.15], [-9.3, 3.6, 0.15], [0, 0, -0.3], 'dark', 'spine', 'trim');
  return m;
}
const TALON_MATS = {
  hull: ['#17181f', '#2b2d38', '#474a59', '#707488', '#a6abbc'],
  belly: ['#0d0e14', '#191a22', '#262833', '#383b4a', '#4e5264'],
  dark: ['#0b0c12', '#15161e', '#22232e', '#33354a', '#4a4d66'],
  trim: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  glass: ['#1a0e10', '#3a1a16', '#6a321e', '#b0602e', '#f2b25a'],
  metal: ['#141824', '#2a2c38', '#46444d', '#6d6a73', '#a7a4ad'],
  glow: ['#c98f4a', '#e3a857', '#f2cf8a', '#f6dcae', '#efe3cf'],
  energy: ['#f2a860', '#f2b870', '#ffd59a', '#ffe9c4', '#fff6e4'],
};

// ============================================================ C Vanguard
// The heavy one: layered armour plates in pale grey and steel blue, two
// long rail cannons running the length of its sides and past its nose,
// an armoured cockpit with a narrow lit slit, big swept wings with a
// stepped trailing edge, and two large glowing thrusters.
function vanguard() {
  const m = new Mesh();
  m.lathe([[-10.3, 1.7, 2.2, 0.3], [-8.8, 2.4, 2.8, 0.4], [-3.5, 2.5, 2.7, 0.4], [1.5, 2.0, 2.0, 0.2], [5.5, 1.3, 1.3, -0.1], [8.5, 0.6, 0.7, -0.3], [10, 0.1, 0.15, -0.4]], 8,
    (r, i, up) => (!up ? 'belly' : r === 2 ? 'blue' : 'hull'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow: 0.4 });
  // the armoured cockpit: a raised block with a lit slit
  m.lathe([[-3.5, 0.1, 1.2, 2.6], [-2.5, 0.9, 1.5, 2.55], [1.8, 0.75, 1.2, 2.2], [3.6, 0.1, 0.5, 1.75]], 6, 'hull', 'cab', { pow: 0.35 });
  m.box([0.2, 2.5, -0.9], [2.8, 2.95, 0.9], 'glass', 'slit');
  mirror((s) => {
    // rail cannons along the sides
    m.lathe([[-6.5, 0.55, 0.5, -0.6], [-5.5, 0.7, 0.65, -0.6], [6, 0.6, 0.55, -0.6], [12.2, 0.38, 0.36, -0.6]], 6,
      (r) => (r === 1 ? 'blue' : 'metal'), 'gun' + s, { cz: 2.7 * s });
    m.box([11.2, -0.95, 2.7 * s - 0.3], [12.4, -0.25, 2.7 * s + 0.3], 'energy', 'muzzle' + s);
    for (const x of [-1, 3]) m.box([x, -0.98, 2.7 * s - 0.42], [x + 0.7, -0.22, 2.7 * s + 0.42], 'blue', 'coil' + s + x);
    // big swept wings, stepped at the back
    m.plate([-9.2, -0.3, 2.5 * s], [-1, -0.3, 2.4 * s], [-7, -0.8, 10.2 * s], [-10, -0.8, 10.2 * s], [0, 0.35, 0], 'hull', 'wing' + s, 'blue');
    m.plate([-10.6, -0.42, 4.2 * s], [-8.8, -0.42, 4.2 * s], [-9.4, -0.62, 7.6 * s], [-11.1, -0.62, 7.6 * s], [0, 0.32, 0], 'blue', 'flap' + s);
    m.plate([-7.4, -0.47, 9.0 * s], [-6.6, -0.47, 9.0 * s], [-7.1, -0.6, 10.3 * s], [-8.0, -0.6, 10.3 * s], [0, 0.4, 0], 'trim', 'tip' + s);
    // thrusters
    m.lathe([[-11.2, 1.05, 1.0, 0.6], [-10.2, 1.25, 1.2, 0.6], [-7.5, 1.1, 1.1, 0.6]], 8, 'metal', 'eng' + s, { cz: 1.2 * s });
    m.ball([-11.25, 0.6, 1.2 * s], 0.85, 'glow', 'core' + s, { n: 8, m: 4, squash: [0.35, 1, 1] });
  });
  return m;
}
const VANGUARD_MATS = {
  hull: ['#2e3240', '#545a6c', '#8a90a2', '#bfc4d0', '#eceef3'],
  belly: ['#151824', '#262a3a', '#3a4054', '#535a72', '#717892'],
  blue: ['#1d2540', '#34406a', '#5a6a9a', '#8f9fc4', '#c8d4ec'],
  trim: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  glass: ['#ffcf8a', '#ffcf8a', '#ffe0a8', '#fff0cc', '#fff8ea'],
  metal: ['#141824', '#2a2c38', '#46444d', '#6d6a73', '#a7a4ad'],
  glow: ['#c98f4a', '#e3a857', '#f2cf8a', '#f6dcae', '#efe3cf'],
  energy: ['#8fb4e8', '#a8c4ec', '#c6d8f2', '#e2ecf8', '#f6faff'],
};

// ============================================================ D Specter
// A stealth hunter: a low, flat body with sharp chined edges (no tail),
// one long dorsal blade swept far back like a shark's fin, lines of pale
// light running along its seams, and a single wide plasma engine.
function specter() {
  const m = new Mesh();
  // a flattened body, its widest line a sharp chine
  m.lathe([[-10.4, 1.1, 2.4, 0.2], [-8.5, 1.6, 3.6, 0.2], [-3, 1.7, 3.6, 0.2], [2, 1.3, 2.8, 0.05], [6, 0.8, 1.6, -0.15], [9, 0.35, 0.7, -0.3], [11, 0.04, 0.06, -0.4]], 10,
    (r, i, up) => (!up ? 'belly' : (i === 0 || i === 4) && r >= 1 && r <= 4 ? 'energy' : 'hull'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow: 0.3 });
  // a wide flat glass band sunk into the top
  m.lathe([[-0.5, 0.05, 0.9, 1.45], [1, 0.3, 1.1, 1.4], [4, 0.25, 0.8, 0.95], [5.5, 0.03, 0.2, 0.6]], 6, 'glass', 'visor', { pow: 0.5 });
  mirror((s) => {
    // wide blended wings, swept, ending in sharp tips
    m.plate([-9.6, -0.1, 3.4 * s], [-1, 0, 3.4 * s], [-8.2, -0.45, 10 * s], [-10.4, -0.45, 10 * s], [0, 0.28, 0], 'hull', 'wing' + s, 'dark');
    // a seam of light along each wing
    m.plate([-8.4, 0.19, 4.5 * s], [-3.2, 0.23, 4.4 * s], [-8.6, 0.0, 8.8 * s], [-9.2, -0.0, 8.8 * s], [0, 0.03, 0], 'energy', 'seam' + s);
  });
  // the dorsal blade
  m.plate([-9.8, 1.6, 0.15], [-3.5, 1.7, 0.15], [-9.6, 5.0, 0.12], [-11.6, 5.0, 0.12], [0, 0, -0.3], 'hull', 'blade', 'dark');
  m.plate([-11.55, 4.75, 0.16], [-9.65, 4.75, 0.16], [-9.6, 5.0, 0.16], [-11.6, 5.0, 0.16], [0, 0, -0.32], 'energy', 'bladeTip');
  // one wide engine
  m.lathe([[-11, 0.7, 1.8, 0.2], [-10.2, 0.95, 2.2, 0.2], [-8.6, 0.9, 2.1, 0.2]], 10, 'metal', 'eng', { pow: 0.35 });
  m.ball([-11.05, 0.2, 0], 0.7, 'glow', 'core', { n: 10, m: 4, squash: [0.3, 0.85, 2.3] });
  return m;
}
const SPECTER_MATS = {
  hull: ['#141826', '#262c42', '#3c4462', '#5c6688', '#8a94b4'],
  belly: ['#0a0c16', '#141826', '#1e2336', '#2c3249', '#3e4560'],
  dark: ['#0a0c16', '#121626', '#1e2336', '#2c3249', '#3e4560'],
  glass: ['#0f1a2c', '#1f3452', '#3a5c86', '#86a8d4', '#e2ecf8'],
  metal: ['#141824', '#2a2c38', '#46444d', '#6d6a73', '#a7a4ad'],
  glow: ['#6f94cc', '#a8c4ec', '#d6e6f8', '#eef5fc', '#f8fbff'],
  energy: ['#8fb4e8', '#a8c4ec', '#c6d8f2', '#e2ecf8', '#f6faff'],
};

export const DESIGNS = [
  { name: 'A  SPEAR', what: 'SLEEK INTERCEPTOR: NEEDLE NOSE, SLIT VISOR, DELTA WINGS, TWIN PLASMA ENGINES', build: spear, mats: SPEAR_MATS, engines: [[-10.8, 0.9, -1], [-10.8, 0.9, 1]], flame: ['#c8553f', '#f2864e', '#ffcf8a', '#fff6e0'], size: 1.3 },
  { name: 'B  TALON', what: 'PREDATOR: HOOKED ARMOURED NOSE, GULL WINGS WITH LIGHT BLADES, ENGINES ON ITS BACK', build: talon, mats: TALON_MATS, engines: [[-10.7, 2.5, -1.25], [-10.7, 2.5, 1.25]], flame: ['#c8553f', '#f2864e', '#ffcf8a', '#fff6e0'], size: 1.3 },
  { name: 'C  VANGUARD', what: 'HEAVY GUNSHIP: TWIN RAIL CANNONS PAST THE NOSE, ARMOURED COCKPIT, BIG THRUSTERS', build: vanguard, mats: VANGUARD_MATS, flatGlass: true, engines: [[-11.3, 0.6, -1.2], [-11.3, 0.6, 1.2]], flame: ['#c8553f', '#f2864e', '#ffcf8a', '#fff6e0'], size: 1.8 },
  { name: 'D  SPECTER', what: 'STEALTH HUNTER: FLAT CHINED BODY, SHARK-FIN BLADE, SEAMS OF LIGHT, ONE WIDE ENGINE', build: specter, mats: SPECTER_MATS, engines: [[-11.1, 0.2, 0]], flame: ['#3a5a94', '#6f94cc', '#c6d8f2', '#f6faff'], size: 1.6 },
];
