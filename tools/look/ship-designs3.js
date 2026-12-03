// Your ship, round 3 (the owner, after round 2: "too techy, I want the
// aircraft to look like actual aircraft"; asked which kind, they chose a
// next-generation fighter: like the concept jets planned for the 2030s and
// 40s, no tail fins, a smooth blended wing-and-body, very sleek). Four of
// our own designs in that spirit, none a copy of a real aircraft. Not
// loaded by the game: tools/look/ship-sheet.mjs draws them.
//
// Same units as the game's models (one unit = one game pixel at scale 1;
// drawn at 0.84): the nose towards +x, y up, z towards the camera.
import { Mesh } from '../../js/model.js';

const mirror = (fn) => [-1, 1].forEach(fn);
// A wing panel: four corners [x, z] (in order round it) at height y,
// leaning down `droop` towards its outer edge, `t` thick.
function panel(m, pts, y, s, mat, part, { t = 0.3, droop = 0.08, edge = mat } = {}) {
  const P = ([x, z]) => [x, y - Math.abs(z) * droop, z * s];
  const [a, b, c, d] = pts.map(P);
  m.plate(a, b, c, d, [0, t, 0], mat, part, edge);
}
// A flush canopy: low, faceted, gold-tinted glass sunk into the spine.
function canopy(m, x0, x1, y, w, h) {
  const L = x1 - x0;
  m.lathe([[x0, 0.05, w * 0.6, y + h * 0.1], [x0 + L * 0.28, h, w, y], [x0 + L * 0.75, h * 0.8, w * 0.75, y - h * 0.5], [x1, 0.05, w * 0.2, y - h * 1.2]], 6, 'glass', 'canopy', { pow: 0.55 });
}
// A glowing exhaust: a dark rim round a hot slot at the back.
function exhaust(m, x, y, z, h, w, part) {
  m.box([x - 0.1, y - h / 2 - 0.15, z - w / 2 - 0.15], [x + 0.9, y + h / 2 + 0.15, z + w / 2 + 0.15], 'metal', part);
  m.box([x - 0.2, y - h / 2, z - w / 2], [x + 0.1, y + h / 2, z + w / 2], 'glow', part + 'core');
}

// ============================================================ I Kestrel
// A cranked-kite flying wing: a chined nose, a flush canopy, wings swept
// sharply back to their tips with a zig-zag trailing edge, intakes tucked
// under the chines, two flat glowing exhausts. Steel blue and amber.
function kestrel() {
  const m = new Mesh();
  m.lathe([[-10.2, 0.7, 2.2, 0.1], [-8, 1.2, 3.0, 0.2], [-3, 1.6, 3.0, 0.3], [1, 1.4, 2.2, 0.2], [5, 0.9, 1.3, 0], [8.5, 0.45, 0.6, -0.2], [11, 0.05, 0.05, -0.3]], 10,
    (r, i, up) => (!up ? 'belly' : i === 0 && (r === 3 || r === 4) ? 'trim' : 'hull'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow: 0.5 });
  canopy(m, -0.6, 5.6, 1.45, 0.85, 0.55);
  mirror((s) => {
    panel(m, [[-10.2, 2.4], [2.5, 2.0], [-3.6, 6.2], [-7.2, 6.2]], 0.0, s, 'hull', 'wIn' + s, { edge: 'belly' });
    panel(m, [[-7.2, 6.2], [-3.6, 6.2], [-7.5, 9.6], [-8.7, 9.6]], 0.0, s, 'hull', 'wOut' + s, { edge: 'belly' });
    m.box([-8.6, -0.85, 9.2 * s - 0.3], [-7.6, -0.45, 9.2 * s + 0.3], 'trim', 'tip' + s);
    m.lathe([[-6, 0.6, 0.6, -0.5], [1, 0.75, 0.7, -0.5], [1.7, 0.75, 0.7, -0.5]], 6, 'belly', 'intake' + s, { cz: 2.0 * s, caps: false });
    m.box([1.6, -1.1, 2.0 * s - 0.5], [1.75, 0.1, 2.0 * s + 0.5], 'dark', 'mouth' + s);
    exhaust(m, -10.6, 0.15, 1.0 * s, 0.45, 1.1, 'ex' + s);
  });
  return m;
}

// ============================================================ J Stiletto
// A needle-nosed ogive delta: a long slim body, a curved delta wing that
// flows out of it, small foreplanes beside the cockpit, one big round
// engine glowing at the back. Pale grey with steel blue and amber.
function stiletto() {
  const m = new Mesh();
  m.lathe([[-10.4, 0.9, 1.6, 0.2], [-8, 1.4, 2.0, 0.3], [-2, 1.5, 1.9, 0.3], [3, 1.2, 1.4, 0.15], [7, 0.7, 0.8, -0.05], [11.4, 0.05, 0.05, -0.25]], 10,
    (r, i, up) => (!up ? 'belly' : r === 2 && (i === 0 || i === 9) ? 'trim' : r === 1 ? 'blue' : 'hull'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow: 0.6 });
  canopy(m, 1.2, 7.0, 1.4, 0.75, 0.55);
  mirror((s) => {
    // the curved delta, in four panels along its leading edge
    const L = [[4, 1.6], [0, 3.2], [-4, 5.6], [-7.6, 8.4], [-9.2, 9.2]];
    const T = [[-10.2, 1.6], [-10.2, 3.2], [-10.1, 5.6], [-10, 8.4], [-9.8, 9.2]];
    for (let i = 0; i < 4; i++) panel(m, [T[i], L[i], L[i + 1], T[i + 1]], -0.1, s, i === 2 ? 'blue' : 'hull', 'w' + i + s, { edge: 'belly', droop: 0.05 });
    m.box([-10.1, -0.75, 9.0 * s - 0.25], [-9.0, -0.4, 9.0 * s + 0.25], 'trim', 'tip' + s);
    // foreplanes
    panel(m, [[2.2, 1.4], [5.0, 1.2], [2.6, 3.6], [1.6, 3.6]], 0.55, s, 'hull', 'fore' + s, { t: 0.2, droop: 0.02, edge: 'belly' });
  });
  m.lathe([[-11.2, 0.95, 1.05, 0.2], [-10.3, 1.05, 1.15, 0.2], [-9, 0.95, 1.05, 0.2]], 10, 'metal', 'nozzle');
  m.ball([-11.25, 0.2, 0], 0.8, 'glow', 'core', { n: 10, m: 4, squash: [0.3, 1, 1.1] });
  return m;
}

// ============================================================ K Shrike
// A blended lifting body: a wide, smooth body that is half wing, a hump
// of an intake on its back behind the canopy, swept wings whose tips turn
// down instead of having tail fins, a wide flat glowing exhaust. Dark
// stealth grey with amber.
function shrike() {
  const m = new Mesh();
  m.lathe([[-10, 0.8, 3.4, 0], [-7, 1.5, 4.2, 0.2], [-2, 1.9, 3.8, 0.3], [2, 1.5, 2.6, 0.2], [6, 0.9, 1.4, 0], [9.5, 0.4, 0.5, -0.15], [11, 0.05, 0.05, -0.2]], 12,
    (r, i, up) => (!up ? 'belly' : 'hull'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow: 0.45 });
  canopy(m, 1.0, 6.8, 1.6, 0.9, 0.6);
  // the intake hump on its back
  m.lathe([[-7.5, 0.25, 0.9, 1.8], [-4, 0.75, 1.15, 2.0], [-1.2, 0.8, 1.15, 2.05], [-0.8, 0.8, 1.15, 2.05]], 8, 'hull', 'hump', { pow: 0.5, caps: false });
  m.box([-0.95, 1.4, -0.95], [-0.8, 2.75, 0.95], 'dark', 'mouth');
  mirror((s) => {
    panel(m, [[-9.2, 3.8], [-1, 3.6], [-7, 9.0], [-9.4, 9.0]], 0.0, s, 'hull', 'wing' + s, { edge: 'belly' });
    // the down-turned tip
    const y = -0.72;
    m.plate([-9.4, y, 9.0 * s], [-7, y, 9.0 * s], [-7.5, y - 1.1, 9.6 * s], [-9.5, y - 1.1, 9.6 * s], [0, 0, 0.25 * s], 'hull', 'droop' + s, 'trim');
    m.quad([-8.2, 0.33 - 0.05 * 3.8, 3.9 * s], [-3.0, 0.33 - 0.05 * 3.8, 3.8 * s], [-3.4, 0.33 - 0.07 * 5, 4.4 * s], [-8.4, 0.33 - 0.07 * 5, 4.5 * s], 'trim', 'stripe' + s);
  });
  exhaust(m, -10.5, 0.1, 0, 0.5, 3.2, 'ex');
  return m;
}

// ============================================================ L Nightjar
// A carrier-style strike fighter of the future: a deep chin intake under a
// tall dark canopy, a lambda wing (swept steeply, then less steeply out to
// its tips), a flat "beaver tail" between two round glowing engines. Steel
// blue with pale grey and amber.
function nightjar() {
  const m = new Mesh();
  m.lathe([[-10, 1.0, 2.2, 0.3], [-7.5, 1.5, 2.6, 0.35], [-2.5, 1.8, 2.4, 0.4], [1.5, 1.7, 1.8, 0.4], [5, 1.2, 1.2, 0.3], [8.5, 0.55, 0.6, 0.05], [11, 0.05, 0.05, -0.1]], 10,
    (r, i, up) => (!up ? 'belly' : r === 4 && (i === 0 || i === 9) ? 'trim' : 'hull'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow: 0.55 });
  canopy(m, 0.6, 7.0, 1.95, 0.9, 0.8);
  // the chin intake
  m.lathe([[-4, 0.6, 1.4, -1.4], [2.5, 0.9, 1.4, -1.5], [3.4, 0.9, 1.4, -1.5]], 8, 'pale', 'chin', { pow: 0.5, caps: false });
  m.box([3.3, -2.3, -1.2], [3.45, -0.75, 1.2], 'dark', 'mouth');
  mirror((s) => {
    panel(m, [[-9.4, 2.4], [2.5, 2.0], [-3.6, 5.6], [-8.2, 5.6]], 0.1, s, 'hull', 'wIn' + s, { edge: 'belly' });
    panel(m, [[-8.2, 5.6], [-3.6, 5.6], [-6.4, 9.8], [-8.4, 9.8]], 0.1, s, 'pale', 'wOut' + s, { edge: 'belly' });
    m.box([-8.3, -0.7, 9.5 * s - 0.25], [-6.6, -0.35, 9.5 * s + 0.25], 'trim', 'tip' + s);
    m.lathe([[-11.0, 0.7, 0.7, 0.3], [-10.2, 0.8, 0.8, 0.3], [-8.6, 0.75, 0.75, 0.3]], 8, 'metal', 'nozzle' + s, { cz: 1.25 * s });
    m.ball([-11.05, 0.3, 1.25 * s], 0.58, 'glow', 'core' + s, { n: 8, m: 4, squash: [0.3, 1, 1] });
  });
  m.plate([-12.2, 0.15, -0.55], [-9.6, 0.15, -0.6], [-9.6, 0.15, 0.6], [-12.2, 0.15, 0.55], [0, 0.25, 0], 'pale', 'tail', 'belly');
  return m;
}

const STEEL = {
  hull: ['#1d2540', '#34406a', '#5a6a9a', '#8f9fc4', '#c8d4ec'],
  belly: ['#10142a', '#1d2540', '#2a3456', '#3e4a74', '#5a6a9a'],
  pale: ['#2e3240', '#545a6c', '#8a90a2', '#bfc4d0', '#eceef3'],
  blue: ['#1d2540', '#34406a', '#5a6a9a', '#8f9fc4', '#c8d4ec'],
};
const PALE = {
  hull: ['#2e3240', '#545a6c', '#8a90a2', '#bfc4d0', '#eceef3'],
  belly: ['#151824', '#262a3a', '#3a4054', '#535a72', '#717892'],
  blue: ['#1d2540', '#34406a', '#5a6a9a', '#8f9fc4', '#c8d4ec'],
  pale: ['#2e3240', '#545a6c', '#8a90a2', '#bfc4d0', '#eceef3'],
};
const STEALTH = {
  hull: ['#17181f', '#2b2d38', '#474a59', '#707488', '#a6abbc'],
  belly: ['#0d0e14', '#191a22', '#262833', '#383b4a', '#4e5264'],
  pale: ['#20222c', '#3a3d4c', '#5d6174', '#8b90a6', '#c0c4d4'],
  blue: ['#17181f', '#2b2d38', '#474a59', '#707488', '#a6abbc'],
};
const COMMON = {
  trim: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  glass: ['#0e0c12', '#221c1e', '#463626', '#9a7640', '#f2d08a'],
  dark: ['#07080e', '#0b0c14', '#10121c', '#161928', '#1e2234'],
  metal: ['#141824', '#2a2c38', '#46444d', '#6d6a73', '#a7a4ad'],
  glow: ['#e3a857', '#f2cf8a', '#f6dcae', '#fff1cf', '#fff8ea'],
  energy: ['#ffb46a', '#ffcf8a', '#ffe0a8', '#fff0cc', '#fff8ea'],
};
const WARM = ['#c8553f', '#f2864e', '#ffcf8a', '#fff6e0'];

export const DESIGNS = [
  { name: 'I  KESTREL', what: 'CRANKED-KITE FLYING WING: CHINED NOSE, FLUSH GOLD CANOPY, ZIG-ZAG TRAILING EDGE, TWIN FLAT EXHAUSTS', build: kestrel, mats: { ...STEEL, ...COMMON },
    engines: [[-10.8, 0.15, -1], [-10.8, 0.15, 1]], tilt: 0.75, flame: WARM, size: 1.0 },
  { name: 'J  STILETTO', what: 'NEEDLE-NOSED CURVED DELTA: LONG SLIM BODY, SMALL FOREPLANES, ONE BIG ROUND ENGINE', build: stiletto, mats: { ...PALE, ...COMMON },
    engines: [[-11.3, 0.2, 0]], tilt: 0.75, flame: WARM, size: 1.7 },
  { name: 'K  SHRIKE', what: 'BLENDED LIFTING BODY: WIDE SMOOTH BODY, INTAKE HUMP ON ITS BACK, DOWN-TURNED WINGTIPS, WIDE FLAT EXHAUST', build: shrike, mats: { ...STEALTH, ...COMMON },
    engines: [[-10.7, 0.1, -0.9], [-10.7, 0.1, 0.9]], tilt: 0.75, flame: WARM, size: 0.9 },
  { name: 'L  NIGHTJAR', what: 'FUTURE STRIKE FIGHTER: DEEP CHIN INTAKE, TALL DARK CANOPY, LAMBDA WING, TWIN ENGINES ROUND A FLAT TAIL', build: nightjar, mats: { ...STEEL, ...COMMON },
    engines: [[-11.1, 0.3, -1.25], [-11.1, 0.3, 1.25]], tilt: 0.75, flame: WARM, size: 1.2 },
];
