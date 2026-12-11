// Four new boss ideas for Rust Moon (the owner turned down the Siege
// Crawler's redesigns, after v0.42.0, and asked for a different kind of
// boss with a different weak spot and way of fighting). Not loaded by the
// game: tools/look/rustboss-sheet.mjs draws them. Built like the game's
// models: one unit = one game pixel, y up, z towards the camera, facing
// left as drawn (-x is the front), lit by Rust Moon's low sun on the right.
//   1 Twin Warlords  a heavy armoured gunboat and a fast skiff that
//                    projects its shield
//   2 Mesa Titan     a giant of rock and machinery rising behind the canyon
//   3 Harpoon Whaler a hunting airship that builds fences of chain
//   4 Dust Queen     the pirates' flying flagship, its gun ports the target
import { Mesh, V, turn } from '../../js/model.js';
import { rod, prop, DUST } from '../../js/rustmodels.js';

export const MATS = {
  ...DUST,
  scrap: ['#16110f', '#2a221e', '#453832', '#66554a', '#8c7664'],
  dark: ['#0e0b0a', '#1a1512', '#2a221d', '#3c312a', '#54453a'],
  rust: ['#2a0f0a', '#4e1c13', '#74301c', '#9a4a2a', '#c0703f'],
  hull: ['#1c1218', '#33202a', '#4e3038', '#6e4646', '#946460'],
  rock: ['#120f16', '#241e2a', '#3a3040', '#564656', '#7c6474'],
  stone: ['#1a1414', '#302626', '#4a3a38', '#6a524c', '#8e7064'],
  crystal: ['#7a2a10', '#b04a1a', '#e07a30', '#f2a04a', '#f6b462'],
  cyan: ['#2a3a48', '#3e5668', '#5a7a8c', '#7ea2b0', '#a8c8d0'],
  coreA: ['#5a1a0c', '#8a2c12', '#b0401a', '#c8501e', '#d8602a'],
  coreB: ['#8a2c12', '#c0481c', '#e0682a', '#f08a3a', '#f8a04a'],
  core: ['#b0401a', '#e0682a', '#f8a04a', '#ffd08a', '#fff1cf'],
  ember: ['#5a1a0c', '#7a220e', '#a02a10', '#c03a14', '#d8501c'],
  shut: ['#0e0a0a', '#1a1414', '#241c1a', '#2e2420', '#382c26'],
};
export const LOOK = {
  mats: MATS,
  light: [0.7, 0.55, 0.45],
  rim: [0.85, 0.25, -0.45],
  rimColor: '#ffd29a',
  ink: '#0b0810',
  base: 0.85,
  flat: ['glow', 'eye', 'port', 'sight', 'crystal', 'coreA', 'coreB', 'core', 'ember'],
};

// A glowing weak spot: rings of light, deep red outside to white-hot in
// the middle, facing the camera.
function glowCore(m, c, r, part) {
  m.ball(c, r, 'coreA', part + 'A', { n: 12, m: 4, squash: [1, 1, 0.3] });
  m.ball(V.add(c, [0, 0, 0.3]), r * 0.68, 'coreB', part + 'B', { n: 10, m: 4, squash: [1, 1, 0.3] });
  m.ball(V.add(c, [0.3, 0.3, 0.6]), r * 0.32, 'core', part + 'C', { n: 8, m: 3, squash: [1, 1, 0.3] });
}
const box = (m, a, b, mat, part) => m.box(a, b, mat, part);

// ============================================================ 1 Twin Warlords
// The Iron Brother: a fat armoured gunboat, two heavy cannons forward, a
// bridge tower, a shield dish on a mast (its shield comes from the
// Sister: shoot her down and his armour vents open, the weak spot).
export function ironBrother({ open = 0 } = {}) {
  const m = new Mesh();
  m.lathe([[-31, 2, 3, -1], [-27, 7, 8, 0], [-12, 9.5, 10, 0], [14, 9.5, 10, 0], [26, 7.5, 8.5, 1], [31, 4.5, 5.5, 1.5]], 14, (r, i, up) => (r === 2 || r === 0 ? 'rust' : 'scrap'), (r, i, up) => 'h' + r + (up ? 'u' : 'd'), { pow: 0.7 });
  box(m, [-22, 7.5, -7], [20, 10.5, 7], 'dark', 'deck');
  // side armour plates with brass bolts
  [-20, -8, 4, 16].forEach((x, i) => {
    box(m, [x, -6, 9.6], [x + 10.5, 5, 10.8], i % 2 ? 'rust' : 'scrap', 'plate' + i);
    for (const [bx, by] of [[x + 1, 3.6], [x + 8.8, 3.6], [x + 1, -4.6], [x + 8.8, -4.6]]) box(m, [bx, by, 10.7], [bx + 0.8, by + 0.8, 11.2], 'brass', 'bolt' + i + bx + by);
  });
  // the vents: shut armour louvres, glowing open when his shield is down
  for (let i = 0; i < 3; i++) {
    const x = -14 + i * 9;
    if (open > 0) glowCore(m, [x + 3, -1, 11.2], 3.2, 'vent' + i);
    for (let j = 0; j < 3; j++) box(m, [x, -3 + j * 2 - open * 0.6, 11.0 + (open ? 0.8 : 0)], [x + 6, -2.2 + j * 2 - open * 1.2, 11.8 + (open ? 0.8 : 0)], 'dark', 'louvre' + i + j);
  }
  // bridge tower with lit windows
  box(m, [-4, 10, -5], [10, 18, 5], 'scrap', 'bridge');
  box(m, [-5, 18, -5.5], [11, 19.5, 5.5], 'rust', 'roof');
  for (let i = 0; i < 4; i++) box(m, [-3 + i * 3.3, 14, 5.05], [-1.2 + i * 3.3, 16, 5.3], 'port', 'window' + i);
  // the shield dish on its mast
  rod(m, [6, 19, 0], [6, 27, 0], 0.6, 'steel', 'mast', 5);
  m.ball([6, 27, 0], 4, 'brass', 'dish', { n: 10, m: 3, squash: [1, 0.35, 1], to: Math.PI / 2 });
  m.ball([6, 28.5, 0], 1.1, 'glow', 'dishGlow', { n: 6, m: 3 });
  // two heavy cannons forward
  for (const z of [5, -5]) {
    box(m, [-24, 2, z - 2.5], [-16, 7.5, z + 2.5], 'dark', 'turret' + z);
    rod(m, [-20, 5, z], [-38, 6, z], 1.6, z > 0 ? 'steel' : 'dark', 'gun' + z, 8);
    rod(m, [-36, 5.95, z], [-39, 6.1, z], 2.1, 'dark', 'muzzle' + z, 8);
  }
  // engines at the stern, and a keel blade underneath
  for (const z of [4, -4]) {
    m.lathe([[27, 2.6, 2.6, -1], [36, 2.2, 2.2, -1]], 8, 'dark', 'engine' + z, { cz: z });
    m.ball([36.5, -1, z], 1.8, 'glow', 'burn' + z, { n: 6, m: 3 });
  }
  m.plate([-20, -9, -0.6], [16, -9, -0.6], [10, -14, -0.6], [-14, -13, -0.6], [0, 0, 1.2], 'rust', 'keel', 'dark');
  return m;
}
// The Swift Sister: a slim jet skiff with a canvas fin, twin jets and a
// glowing shield emitter on her spine.
export function swiftSister({ down = 0 } = {}) {
  const m = new Mesh();
  m.lathe([[-14, 0.4, 0.5], [-10, 2, 2.2], [3, 2.8, 2.8], [11, 2, 2.2], [14, 1.5, 1.7]], 10, (r) => (r === 1 ? 'rust' : 'steel'), (r, i, up) => 's' + r + (up ? 'u' : 'd'), { pow: 0.8 });
  m.ball([-3, 2, 0], 2.2, 'glass', 'canopy', { n: 10, m: 4, squash: [1.8, 0.75, 0.8], to: Math.PI / 2 });
  for (const s of [-1, 1]) m.plate([2, -0.6, 2 * s], [-4, -0.6, 2 * s], [-8, 0, 9 * s], [-4, 0, 9.5 * s], [0, 0.4, 0], 'steel', 'wing' + s, 'rust');
  m.plate([4, 2.2, -0.15], [12, 2, -0.15], [14, 9, -0.15], [9, 9.5, -0.15], [0, 0, 0.3], 'canvas', 'fin', 'rust');
  for (const z of [1.2, -1.2]) m.ball([14.6, -0.3, z], 1.0, down ? 'ember' : 'glow', 'jet' + z, { n: 6, m: 3 });
  // the shield emitter: a ring and a glowing ball
  m.lathe([[3, 0.5, 0.5, 3.2], [3.6, 0.5, 0.5, 3.2]], 8, 'brass', 'ring', { cz: 0 });
  m.ball([3.3, 4.3, 0], 1.5, down ? 'dark' : 'glow', 'emitter', { n: 8, m: 4 });
  rod(m, [-14, -0.2, 0], [-18, -0.3, 0], 0.4, 'steel', 'gun', 4);
  return m;
}

// ============================================================ 2 Mesa Titan
// An invader war-giant of canyon rock bound in machinery, rising from
// behind the canyon wall: a huge chest, boulder shoulders, a small head
// under a stone visor, long arms with crystal-studded fists. Its weak
// spot: break the crystals on its fists, then its visor lifts while its
// eye charges a beam. (Seen from the front, turned a little towards you.)
export function mesaTitan({ open = 0, crystals = 1, raise = 0 } = {}) {
  const m = new Mesh();
  // chest and belly: big rocks, plated, a glowing seam of machinery
  m.ball([0, 6, 0], 22, 'rock', 'chest', { n: 14, m: 8, squash: [1.15, 1, 0.7] });
  m.ball([0, -18, 0], 18, 'rock', 'belly', { n: 12, m: 6, squash: [1.05, 0.9, 0.65] });
  for (const [x, y, w, h] of [[-15, 12, 13, 11], [2, 14, 14, 10], [-12, -2, 11, 9], [3, -1, 12, 10]]) {
    m.plate([x, y, 14.5], [x + w, y + 1, 14.8], [x + w - 1, y - h, 14.3], [x + 1, y - h + 0.5, 14], [0, 0, 1.4], 'stone', 'chestPlate' + x);
  }
  for (const [a, b] of [[[-16, 4, 16], [16, 6, 16]], [[-2, 16, 16], [-1, -14, 15.5]]]) rod(m, a, b, 0.6, 'crystal', 'seam' + a[0], 4);
  box(m, [-6, -6, 14.5], [6, 4, 16.2], 'steel', 'heartFrame');
  m.ball([0, -1, 16.2], 3.2, 'crystal', 'heart', { n: 8, m: 3, squash: [1, 1, 0.3] });
  // shoulders: boulders with steel bands
  for (const s of [-1, 1]) {
    m.ball([s * 27, 18, -1], 12, 'rock', 'shoulder' + s, { n: 12, m: 6, squash: [1, 0.9, 0.8] });
    rod(m, [s * 21, 25, 8], [s * 34, 22, 6], 1.2, 'steel', 'band' + s, 6);
  }
  // the head under its stone visor, the eye behind
  m.ball([-2, 34, 4], 8, 'rock', 'head', { n: 10, m: 6, squash: [1, 0.95, 0.85] });
  box(m, [-7, 31.5, 9], [3, 35, 11], 'steel', 'jaw');
  glowCore(m, [-2, 36, 11], 2.8 + open * 1.4, 'eye');
  const lift = open * 5;
  m.plate([-9.5, 33.5 + lift, 11.5 + lift * 0.3], [5.5, 33.5 + lift, 11.5 + lift * 0.3], [5, 40 + lift, 9.5], [-9, 40 + lift, 9.5], [0, 0, 1.4], 'stone', 'visor', 'rock');
  for (const s of [-1, 1]) rod(m, [-2 + s * 6, 40, 4], [-2 + s * 9, 46, 2], 1.1, 'stone', 'horn' + s, 5);
  // arms: the near one reaches down to the ground, the far one rests or
  // lifts a tower of rock over its head
  const arm = (s, shoulder, elbow, fist, id) => {
    rod(m, shoulder, elbow, 6, 'rock', 'upper' + id, 7);
    m.ball(elbow, 6.5, 'stone', 'elbow' + id, { n: 8, m: 4 });
    rod(m, elbow, fist, 5.2, 'rock', 'fore' + id, 7);
    rod(m, V.mix(elbow, fist, 0.35), V.mix(elbow, fist, 0.55), 6, 'steel', 'cuff' + id, 7);
    m.ball(fist, 8.5, 'stone', 'fist' + id, { n: 10, m: 5, squash: [1.1, 0.95, 0.9] });
    // crystals on the knuckles (the first weak spot)
    for (let i = 0; i < 3; i++) {
      const c = V.add(fist, [-6.5, 3 - i * 3, 3 + i * 0.6]);
      if (crystals > i / 3) rod(m, c, V.add(c, [-3.2, 0.8, 0.8]), 1.3, 'crystal', 'crystal' + id + i, 5);
      else m.ball(c, 1.2, 'dark', 'stub' + id + i, { n: 6, m: 3 });
    }
  };
  arm(-1, [-30, 16, 4], [-44, -6, 8], [-40, -34, 12], 'L');
  if (raise) arm(1, [30, 16, -4], [34, 40, -2], [18, 56, 0], 'R');
  else arm(1, [30, 16, -4], [42, -6, -2], [38, -34, 2], 'R');
  return m;
}

// ============================================================ 3 Harpoon Whaler
// A pirate whaling airship: a patched canvas envelope ribbed with rope, a
// plank gondola, a harpoon gun at the bow, a big winch drum amidships (the
// weak spot: it glows open while it reels a chain in), propellers astern.
export function harpoonWhaler({ open = 0 } = {}) {
  const m = new Mesh();
  // the envelope
  m.lathe([[-44, 3, 3, 22], [-38, 11, 11, 22], [-22, 16, 15, 22], [10, 17, 16, 22], [32, 12, 12, 22], [44, 4, 4, 22]], 16, (r, i) => ((i + r) % 5 === 0 ? 'patch' : 'canvas'), (r, i, up) => 'e' + r + '_' + i, { pow: 0.95 });
  for (const x of [-30, -16, -2, 12, 26]) {
    const r = x < -20 || x > 20 ? 14 : 17.2;
    m.lathe([[x, r, r * 0.95, 22], [x + 0.8, r, r * 0.95, 22]], 16, 'plank', 'rib' + x, { caps: false });
  }
  // tail fins
  m.plate([34, 26, -0.3], [44, 24, -0.3], [52, 36, -0.3], [44, 36, -0.3], [0, 0, 0.6], 'canvas', 'finUp', 'plank');
  m.plate([34, 18, 0], [44, 20, 0], [52, 10, 8], [44, 10, 6], [0, 0.5, 0], 'canvas', 'finSide', 'plank');
  // rigging down to the gondola
  for (const x of [-24, -8, 8, 22]) {
    rod(m, [x, 7, 6], [x + 2, -4, 5], 0.3, 'bone', 'rope' + x, 4);
    rod(m, [x, 7, -6], [x + 2, -4, -5], 0.3, 'dark', 'ropeB' + x, 4);
  }
  // the gondola
  m.lathe([[-34, 2, 3, -8], [-28, 5.5, 6, -8], [18, 5.5, 6, -8], [28, 3, 4, -7]], 10, 'plank', (r, i, up) => 'g' + r + (up ? 'u' : 'd'), { pow: 0.6 });
  box(m, [-28, -3.5, -6.2], [20, -2.5, 6.2], 'rust', 'rail');
  for (let x = -26; x < 20; x += 6) box(m, [x, -8, 5.9], [x + 1, -3, 6.4], 'dark', 'strake' + x);
  // the harpoon gun at the bow, a harpoon loaded
  box(m, [-36, -6, -2.5], [-30, -1, 2.5], 'scrap', 'gunMount');
  rod(m, [-32, -2.5, 0], [-46, 1, 0], 1.3, 'brass', 'harpoonGun', 8);
  rod(m, [-45, 0.8, 0], [-52, 2.5, 0], 0.4, 'steel', 'harpoon', 4);
  m.plate([-52, 2.5, -0.2], [-49.5, 4, -0.2], [-50, 2.4, -0.2], [-49.5, 1, -0.2], [0, 0, 0.4], 'steel', 'barb');
  // the winch drum amidships, chain wound on it
    rod(m, [0, -4, -6.4], [0, -4, 6.4], 5, 'scrap', 'drum', 12);
  for (const z of [-6.8, 6.8]) m.ball([0, -4, z], 6.2, 'rust', 'drumSide' + z, { n: 12, m: 2, squash: [1, 1, 0.12] });
  if (open === 0) m.ball([0, -4, 7.6], 2.2, 'dark', 'hub', { n: 8, m: 2, squash: [1, 1, 0.2] });
  for (let i = 0; i < 4; i++) rod(m, [-3 + i * 2, 1.2, -5 + i * 3.2], [-3 + i * 2, 1.2, -3.6 + i * 3.2], 0.6, 'steel', 'chainWrap' + i, 4);
  if (open > 0) glowCore(m, [0, -4, 7.8], 4.6, 'winchCore');
  // propellers astern and a stack
  prop(m, [31, -6, 6], 4.5, 3, 0.4, 'propA');
  prop(m, [31, -6, -6], 4.5, 3, 1.1, 'propB');
  rod(m, [16, -2, -2], [18, 6, -2], 1.0, 'dark', 'stack', 6);
  // a chain trailing from the bow
  for (let i = 0; i < 6; i++) box(m, [-34 - i * 0.6, -9 - i * 2.4, -0.3], [-33 - i * 0.6, -7.6 - i * 2.4, 0.3], 'steel', 'link' + i);
  return m;
}

// ============================================================ 4 Dust Queen
// The Dust Pirates' flagship, flying: a great plank hull with a rust band,
// gun ports down her side (each glows before it fires: a shot into a lit
// port blows that gun up), three masts of patched sails, a stern castle
// with lit windows, side sails like wings, propellers under her, and an
// anchor hanging at her bow.
export function dustQueen({ lit = [] } = {}) {
  const m = new Mesh();
  m.lathe([[-50, 2, 2.5, 2], [-44, 8, 7, 0], [-24, 11, 10, -1], [22, 11, 10, -1], [40, 10, 9, 1], [48, 7, 7, 3]], 14, (r, i, up) => (up ? 'plank' : 'hull'), (r, i, up) => 'h' + r + (up ? 'u' : 'd'), { pow: 0.75 });
  box(m, [-40, 6, -8], [40, 8, 8], 'plank', 'deck');
  box(m, [-42, -2.5, 9.3], [42, -0.8, 10.6], 'rust', 'band');
  // gun ports: dark lids, glowing when about to fire
  for (let i = 0; i < 5; i++) {
    const x = -30 + i * 14;
    const glow = lit.includes(i);
    if (glow) glowCore(m, [x + 2.2, 2.6, 10.4], 2.6, 'port' + i);
    else box(m, [x, 0.6, 9.9], [x + 4.4, 4.6, 10.8], 'shut', 'portLid' + i);
    rod(m, [x + 2.2, 2.6, 9], [x + 2.2, 2.6, 13.5], 0.9, 'dark', 'cannon' + i, 6);
  }
  // stern castle with lit windows and a lantern
  box(m, [30, 7, -7], [48, 17, 7], 'plank', 'castle');
  box(m, [29, 17, -7.5], [49, 18.5, 7.5], 'rust', 'castleRoof');
  for (let i = 0; i < 3; i++) box(m, [33 + i * 5, 11, 7.05], [36 + i * 5, 14, 7.3], 'port', 'win' + i);
  m.ball([49, 20, 0], 1.6, 'glow', 'lantern', { n: 6, m: 3 });
  // masts and sails
  [[-26, 40], [0, 48], [24, 36]].forEach(([x, h], i) => {
    rod(m, [x, 7, 0], [x, 7 + h, 0], 1.0, 'plank', 'mast' + i, 6);
    for (const [y0, w, d] of [[h * 0.35, 13, 9], [h * 0.68, 10, 8]]) {
      rod(m, [x - 1, 7 + y0 + d, -w], [x - 1, 7 + y0 + d, w], 0.4, 'plank', 'yard' + i + y0, 4);
      m.plate([x - 1.5, 7 + y0 + d, -w + 1], [x - 1.5, 7 + y0 + d, w - 1], [x - 4, 7 + y0 + 0.5, w - 2], [x - 4, 7 + y0 + 0.5, -w + 2], [0.3, 0, 0], i === 1 && y0 > h * 0.5 ? 'patch' : 'canvas', 'sail' + i + y0, 'canvas');
    }
    m.plate([x, 7 + h, 0], [x, 7 + h - 3, 0], [x + 7, 7 + h - 2, 0.3], [x + 7, 7 + h - 0.5, 0.3], [0, 0, 0.15], 'rust', 'pennant' + i);
  });
  // side sails like wings, and propellers underneath
  m.plate([-12, 2, 10], [16, 2, 10], [22, -4, 26], [-4, -6, 24], [0, 0.4, 0], 'canvas', 'wingSail', 'plank');
  for (const x of [-20, 14]) {
    rod(m, [x, -9, 0], [x, -13, 0], 0.6, 'steel', 'propPost' + x, 4);
    prop(m, [x, -14, 0], 4, 3, x * 0.1, 'prop' + x);
  }
  // bowsprit, figurehead, and the anchor on its chain
  rod(m, [-46, 4, 0], [-62, 10, 0], 0.7, 'plank', 'bowsprit', 5);
  m.ball([-49, 2, 0], 2.4, 'brass', 'figurehead', { n: 8, m: 4, squash: [1.3, 1, 0.8] });
  for (let i = 0; i < 6; i++) box(m, [-44.5, -4 - i * 2.4, 3.6], [-43.5, -2.6 - i * 2.4, 4.4], 'steel', 'chain' + i);
  rod(m, [-44, -18, 4], [-44, -26, 4], 0.9, 'steel', 'shank', 5);
  rod(m, [-49, -24, 4], [-44, -28, 4], 0.9, 'steel', 'flukeL', 5);
  rod(m, [-39, -24, 4], [-44, -28, 4], 0.9, 'steel', 'flukeR', 5);
  rod(m, [-47, -18.5, 4], [-41, -18.5, 4], 0.6, 'steel', 'stock', 5);
  return m;
}

export const BOSSES = [
  { name: 'TWIN WARLORDS', w: 120, h: 70 },
  { name: 'MESA TITAN', w: 120, h: 130 },
  { name: 'HARPOON WHALER', w: 116, h: 76 },
  { name: 'DUST QUEEN', w: 128, h: 92 },
];
