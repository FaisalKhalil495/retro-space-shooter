// Four complete looks for Frostring's nine enemies (and the frost mine) in
// the new look (level 3's redesign, step 2), for the owner to choose from:
//   A  Ice Harvesters: today's mining crews rebuilt: hazard paint, drills, saws
//   B  Furnace Guild:  black iron boilers and copper, fires glowing in grates
//   C  Cold Guard:     the invaders' elite: white armour, crimson, dark visors
//   D  Bone Hunters:   hulls of bone and tusk, crimson hide, lanterns
// Not loaded by the game: tools/look/frost-sets-sheet.mjs draws them. Built
// like the game's models: one unit = one game pixel, nose towards +x, y up,
// z towards the camera. All keep to warm colours: the world, and the solid
// crystals you must steer round, are blue.
import { Mesh, turn, V } from '../../js/model.js';
import { rod } from '../../js/rustmodels.js';

const TAU = Math.PI * 2;
const GLOW = ['#cf5136', '#f2864e', '#ffb46a', '#ffd9a0', '#fff1cf'];
const EYE = ['#e3a857', '#f2cf8a', '#f6dcae', '#fff1cf', '#fff8e6'];
const RED = ['#7a1414', '#b02020', '#e04030', '#ff7050', '#ffb090'];
const look = (mats) => ({ mats, light: [0.42, 0.62, 0.66], rim: [0.85, 0.3, -0.45], rimColor: '#e6ecff', flat: ['glow', 'eye', 'sight', 'lamp'], ink: '#080a14', base: 1.15 });

// ---- helpers ----
// A drill: a cone with a spiral thread, turning.
function drill(m, x0, x1, r, spin, part, { cy = 0, cz = 0, a = 'steel', b = 'dark', n = 8, tip = 0.05, turns = 1.6 } = {}) {
  const d = new Mesh();
  const S = Math.max(4, Math.round((x1 - x0) * 1.6));
  const st = Array.from({ length: S + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / S, Math.max(tip, r * (1 - (i / S) * (1 - tip / r))), Math.max(tip, r * (1 - (i / S) * (1 - tip / r)))]);
  d.lathe(st, n, (q, i) => ((((i / n + (q / S) * turns) * 2) % 1) < 0.5 ? a : b), part, { pow: 1 });
  m.add(d, (p) => { const t = turn(p, 'x', spin); return [t[0], t[1] + cy, t[2] + cz]; });
}
// A disc of teeth facing the camera, turning.
function saw(m, [cx, cy, cz], R, teeth, spin, part, { mat = 'steel', edge = 'pale', hub = 'haz', thick = 0.5, tooth = 1 } = {}) {
  const at = (a, r, z) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + z];
  const n = teeth * 2;
  for (const z of [0, thick]) for (let i = 0; i < n; i++) m.quad(at(spin + (i / n) * TAU, R * 0.38, z), at(spin + ((i + 1) / n) * TAU, R * 0.38, z), at(spin + ((i + 1) / n) * TAU, R - tooth, z), at(spin + (i / n) * TAU, R - tooth, z), i % 4 < 2 ? mat : edge, part + 'disc');
  for (let i = 0; i < teeth; i++) {
    const a = spin + (i / teeth) * TAU;
    for (const z of [0, thick]) m.tri(at(a, R - tooth, z), at(a + (TAU / teeth) * 0.95, R - tooth, z), at(a + 0.05, R, z), edge, part + 'tooth' + i);
    m.quad(at(a, R - tooth, 0), at(a + 0.05, R, 0), at(a + 0.05, R, thick), at(a, R - tooth, thick), edge, part + 'tooth' + i);
  }
  m.lathe([[0, R * 0.4, R * 0.4], [thick + 0.35, R * 0.32, R * 0.32]], 8, hub, part + 'hub', { pow: 1 }); // (turned below)
  const h = m.tris.splice(m.tris.length - 8 * 2 - 16);
  for (const [a, b, c, mt, pn] of h) { const f = (p) => [cx + p[2], cy + p[1], cz + p[0]]; m.tri(f(a), f(b), f(c), mt, pn); }
}
// Slanted hazard stripes on a face towards the camera.
function stripes(m, x0, x1, y0, y1, z, n, part, a = 'haz', b = 'black') {
  const w = (x1 - x0) / n;
  const lean = (y1 - y0) * 0.6;
  for (let i = -1; i < n + 1; i++) {
    const q = (x, y) => [Math.max(x0, Math.min(x1, x)), y, z];
    m.quad(q(x0 + i * w, y0), q(x0 + (i + 1) * w, y0), q(x0 + (i + 1) * w + lean, y1), q(x0 + i * w + lean, y1), ((i % 2) + 2) % 2 ? b : a, part);
  }
}
// A faceted gem along y (two pyramids back to back).
function gem(m, [cx, cy, cz], w, h, n, spin, part, { mat = 'gem', half = 0 } = {}) {
  const ring = Array.from({ length: n }, (_, i) => [cx + Math.cos(spin + (i / n) * TAU) * w, cy, cz + Math.sin(spin + (i / n) * TAU) * w]);
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    if (half <= 0) m.tri(a, b, [cx, cy - h, cz], mat, part + 'low' + i);
    if (half >= 0) m.tri(a, b, [cx, cy + h, cz], mat, part + 'top' + i);
    if (half) m.tri(a, b, [cx, cy - h * 0.25 * half, cz], mat, part + 'cut' + i);
  }
}
const barrel = (m, x0, x1, r, y, z, part, mat = 'dark', tip = 'pale') => {
  m.lathe([[x0, r, r, y], [x1, r * 0.88, r * 0.88, y]], 6, mat, part, { cz: z });
  m.lathe([[x1 - 0.6, r * 1.25, r * 1.25, y], [x1 + 0.2, r * 1.25, r * 1.25, y]], 6, tip, part + 'tip', { cz: z });
};
const burn = (m, x, y, z, r, part = 'burn') => m.ball([x, y, z], r, 'glow', part, { n: 6, m: 3 });
// A creature's long body, bending as it swims.
function worm(m, x0, x1, radius, wave, seg, mat, part) {
  const st = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    st.push([x0 + (x1 - x0) * t, radius(t), radius(t) * 1.05, Math.sin(wave + t * 5) * 0.55 * (1 - t)]);
  }
  m.lathe(st, 10, mat, part, { pow: 0.95 });
}

// ======================================================= A: ICE HARVESTERS
const A_MATS = {
  haz: ['#4a2c0c', '#8a5616', '#d08c2c', '#f0b448', '#fcd884'],
  black: ['#0c0c12', '#16161e', '#22222c', '#34343e', '#4c4c58'],
  steel: ['#1c1e28', '#3a3e4c', '#626878', '#949aac', '#ccd2de'],
  dark: ['#101118', '#20222c', '#343844', '#505664', '#767c8c'],
  pale: ['#3a3e4c', '#6c7284', '#a0a6b8', '#ced4e0', '#f2f5fa'],
  shell: ['#4a3a2a', '#86705a', '#bca688', '#e2d2b4', '#f8efdc'],
  brown: ['#24160e', '#4a2e1c', '#74502f', '#9c7448', '#c09a68'],
  maw: ['#2a0808', '#561212', '#8a2020', '#b03a30', '#d06050'],
  gem: ['#5a2338', '#8f3a50', '#cc6a68', '#f0a690', '#ffe0cc'],
  glass: ['#5a2c10', '#a05a1c', '#e0902e', '#f8c060', '#ffe8b0'],
  glow: GLOW, eye: EYE, sight: RED, lamp: EYE,
};
const A = {};
A.drifter = ['DRILL POD', (s = 0) => {
  const m = new Mesh();
  m.lathe([[-4.2, 1.8, 1.8], [-3.4, 2.6, 2.6], [1.0, 2.7, 2.7], [1.8, 2.2, 2.2]], 10, (r, i, up) => (r === 1 ? (((i * 0.5) | 0) % 2 ? 'haz' : 'haz') : 'dark'), 'hull', { pow: 0.7 });
  stripes(m, -3.2, 0.8, 1.2, 2.3, 2.45, 5, 'hazTop');
  stripes(m, -3.2, 0.8, -2.3, -1.2, 2.45, 5, 'hazLow');
  m.box([-2.4, -0.75, 2.2], [0.2, 0.75, 2.75], 'dark', 'frame');
  m.box([-2.1, -0.45, 2.7], [-0.1, 0.45, 2.85], 'glass', 'window');
  drill(m, 1.6, 5.4, 2.0, s, 'drill');
  burn(m, -4.4, 0.8, 0.8, 0.6, 'b1'); burn(m, -4.4, -0.8, 0.8, 0.6, 'b2');
  return m;
}];
A.weaver = ['TUNNEL GRUB', (w = 0) => {
  const m = new Mesh();
  worm(m, -5.2, 3.6, (t) => 1.1 + Math.sin(t * 2.6) * 1.9 + (Math.floor(t * 12) % 2) * 0.28, w, 12, (r) => (r % 3 === 0 ? 'brown' : 'shell'), 'body');
  m.lathe([[3.4, 2.3, 2.3], [4.4, 2.2, 2.2], [5.0, 1.5, 1.5]], 10, 'brown', 'lip', { pow: 1, caps: false });
  m.ball([4.4, -0.2, 0.5], 1.8, 'maw', 'mouth', { n: 10, m: 6, squash: [0.95, 1, 1] });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; m.add(new Mesh().tri([4.6, 2.1, -0.4], [4.6, 2.1, 0.4], [6.2, 1.3, 0], 'pale', 'tooth' + i), (p) => turn(p, 'x', a)); }
  for (const s of [-1, 1]) { m.ball([2.6, 1.9, 1.3 * s], 0.42, 'eye', 'eye' + s, { n: 6, m: 3 }); for (let i = 0; i < 4; i++) m.tri([-3 + i * 1.6, -1.8, 1.4 * s], [-2.3 + i * 1.6, -1.8, 1.4 * s], [-2.9 + i * 1.6 + Math.sin(w + i) * 0.4, -3.2, 1.7 * s], 'brown', 'leg' + s + i); }
  return m;
}];
A.gunner = ['ICE CUTTER', (rc = 0, s = 0) => {
  const m = new Mesh();
  m.lathe([[-6.2, 1.8, 2.6], [-5.2, 2.6, 3.4], [2.0, 2.6, 3.2], [3.4, 1.5, 2.2]], 8, 'dark', 'hull', { pow: 0.6 });
  m.box([-4.6, 2.4, -2.6], [1.6, 4.4, 2.6], 'haz', 'podTop');
  stripes(m, -4.6, 1.6, 2.5, 4.3, 2.65, 6, 'hz1');
  m.box([-4.6, -4.4, -2.6], [1.6, -2.4, 2.6], 'haz', 'podLow');
  stripes(m, -4.6, 1.6, -4.3, -2.5, 2.65, 6, 'hz2');
  m.box([-2.6, -0.8, 3.0], [1.0, 0.8, 3.5], 'steel', 'frame');
  m.box([-2.2, -0.45, 3.4], [0.6, 0.45, 3.65], 'glass', 'window');
  rod(m, [1.0, 0, 1.2], [4.4, 0, 1.2], 0.7, 'steel', 'arm', 6);
  saw(m, [4.3, 0, 1.4], 3.1, 10, s, 'saw');
  for (const y of [-3.4, 3.4]) barrel(m, 1.4 - rc, 5.6 - rc, 0.55, y, 0, 'gun' + y, 'steel', 'haz');
  burn(m, -6.4, 1.1, 1.2, 0.8, 'b1'); burn(m, -6.4, -1.1, 1.2, 0.8, 'b2');
  return m;
}];
A.seeker = ['RIVET DART', (roll = 0) => {
  const m = new Mesh();
  m.lathe([[-4.2, 0.9, 0.9], [-3.2, 1.5, 1.5], [1.4, 1.5, 1.5], [2.2, 0.9, 0.9]], 8, (r, i) => (r === 1 ? ((i + (roll > 1 ? 1 : 0)) % 2 ? 'haz' : 'black') : 'dark'), 'body', { pow: 1 });
  drill(m, 2.0, 5.2, 1.15, roll * 2, 'drill', { a: 'pale', b: 'steel' });
  for (let f = 0; f < 4; f++) m.add(new Mesh().plate([-4.2, 1.2, -0.15], [-1.6, 1.2, -0.15], [-3.4, 3.2, -0.15], [-5.0, 3.2, -0.15], [0, 0, 0.3], 'steel', 'fin' + f, 'haz'), (p) => turn(p, 'x', roll + (f * TAU) / 4 + 0.4));
  burn(m, -4.5, 0, 0, 0.8);
  return m;
}];
A.sniper = ['CORE DRILL', (s = 0) => {
  const m = new Mesh();
  m.lathe([[-6.4, 1.2, 1.4], [-5.6, 2.0, 2.2], [-1.6, 2.0, 2.2], [-0.8, 1.3, 1.5]], 8, 'dark', 'body', { pow: 0.6 });
  stripes(m, -5.4, -1.8, 0.8, 2.0, 2.15, 4, 'hz1'); stripes(m, -5.4, -1.8, -2.0, -0.8, 2.15, 4, 'hz2');
  m.lathe([[-1.0, 1.05, 1.05], [0.2, 1.05, 1.05]], 8, 'haz', 'collar');
  const d = new Mesh();
  d.lathe(Array.from({ length: 11 }, (_, i) => [0 + i * 0.68, 0.62, 0.62]).concat([[7.4, 0.05, 0.05]]), 6, (r, i) => ((i + r * 2) % 6 < 3 ? 'pale' : 'dark'), 'bit', { pow: 1 });
  m.add(d, (p) => turn(p, 'x', s));
  m.box([-4.0, 1.9, -0.5], [-1.4, 2.7, 0.5], 'steel', 'scope');
  m.ball([-1.2, 2.3, 0], 0.55, 'sight', 'sight', { n: 6, m: 3 });
  burn(m, -6.6, 0, 0, 0.8);
  return m;
}];
A.spinner = ['SAW DISC', (s = 0) => {
  const m = new Mesh();
  saw(m, [0, 0, 0], 5.6, 14, s, 'saw', { tooth: 1.4, thick: 0.6, hub: 'black' });
  for (let i = 0; i < 8; i++) { const a = -s + (i / 8) * TAU; m.ball([Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0.7], 0.42, 'dark', 'bolt' + i, { n: 6, m: 2 }); }
  for (let i = 0; i < 6; i++) { const a = s + (i / 6) * TAU; const p = (r, q) => [Math.cos(a + q) * r, Math.sin(a + q) * r, 1.05]; m.quad(p(1.1, 0), p(2.0, 0.1), p(2.0, 0.62), p(1.1, 0.5), 'haz', 'hz' + i); }
  m.ball([0, 0, 0.9], 0.95, 'glow', 'core', { n: 8, m: 3 });
  return m;
}];
A.guard = ['RIME GUARD', () => {
  const m = new Mesh();
  m.lathe([[-5.0, 1.2, 2.0], [-4.2, 1.8, 2.6], [1.6, 1.8, 2.5], [3.0, 1.1, 1.8]], 8, 'dark', 'hull', { pow: 0.6 });
  for (const s of [-1, 1]) {
    m.box([-3.2, s > 0 ? 1.6 : -3.2, -2.2], [1.6, s > 0 ? 3.2 : -1.6, 2.2], 'haz', 'pod' + s);
    stripes(m, -3.2, 1.6, s > 0 ? 1.7 : -3.1, s > 0 ? 3.1 : -1.7, 2.25, 5, 'hz' + s);
    barrel(m, 1.8, 5.6, 0.5, 1.0 * s, 1.0, 'gun' + s, 'steel', 'pale');
  }
  m.lathe([[2.3, 1.3, 1.3], [2.9, 1.0, 1.0]], 8, 'steel', 'x');
  m.ball([-0.4, 0, 2.3], 1.15, 'glass', 'eye', { n: 8, m: 4, squash: [1.2, 0.9, 0.5] });
  burn(m, -5.2, 0, 1.0, 0.95);
  return m;
}];
A.layer = ['ORE HAULER', () => {
  const m = new Mesh();
  m.box([-6.6, 0.4, -2.4], [3.6, 2.4, 2.4], 'dark', 'bed');
  m.box([-5.4, 2.4, -2.2], [2.4, 3.6, 2.2], 'haz', 'top');
  stripes(m, -5.4, 2.4, 2.45, 3.55, 2.25, 7, 'hz');
  for (let i = 0; i < 4; i++) m.box([-5.8 + i * 2.3, 0.75, 2.35], [-4.3 + i * 2.3, 1.95, 2.6], i % 2 ? 'glass' : 'steel', 'bay' + i);
  m.lathe([[3.4, 1.7, 2.2, 1.4], [5.6, 1.3, 1.7, 1.4], [6.8, 0.6, 0.9, 1.2]], 8, 'steel', 'cab', { pow: 0.6 });
  m.box([4.6, 1.4, 1.5], [6.2, 2.1, 1.95], 'glass', 'glass');
  m.lathe([[-8.2, 0.8, 0.8, 1.4], [-6.4, 1.1, 1.1, 1.4]], 8, 'steel', 'jet');
  burn(m, -8.3, 1.4, 0, 0.75);
  for (const x of [-2.4, 0.6]) { rod(m, [x, 0.5, 0.8], [x + (x < 0 ? -0.8 : 0.8), -1.6, 0.8], 0.32, 'haz', 'claw' + x); rod(m, [x + (x < 0 ? -0.8 : 0.8), -1.6, 0.8], [x + (x < 0 ? 0.3 : -0.3), -3.2, 0.8], 0.28, 'steel', 'hook' + x); }
  m.ball([-0.9, -2.2, 0.6], 1.5, 'pale', 'load', { n: 8, m: 5 });
  m.ball([-0.9, -2.2, 1.7], 0.55, 'glow', 'fuse', { n: 6, m: 3 });
  return m;
}];
A.prism = ['PRISM', (half = 0) => {
  const m = new Mesh();
  gem(m, [0, 0, 0], half ? 1.9 : 3.6, half ? 2.6 : 4.5, 6, 0.3, 'gem', { half: 0 });
  if (!half) {
    m.lathe([[-0.45, 3.7, 3.7], [0.45, 3.7, 3.7]], 12, (r, i) => (i % 2 ? 'haz' : 'black'), 'band', { caps: false, pow: 1 });
    const b = m.tris.splice(m.tris.length - 24);
    for (const [p, q, r2, mt, pn] of b) { const f = (v) => [v[1], v[0], v[2]]; m.tri(f(p), f(q), f(r2), mt, pn); }
  }
  m.ball([0, 0, half ? 1.7 : 3.5], half ? 0.55 : 0.8, 'glow', 'core', { n: 6, m: 3 });
  return m;
}];
A.mine = ['FROST MINE', () => {
  const m = new Mesh();
  m.ball([0, 0, 0], 2.1, 'steel', 'ball', { n: 10, m: 6 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; m.tri([Math.cos(a - 0.2) * 1.9, Math.sin(a - 0.2) * 1.9, 0], [Math.cos(a + 0.2) * 1.9, Math.sin(a + 0.2) * 1.9, 0], [Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0], 'haz', 'sp' + i); }
  m.ball([0, 0, 1.7], 0.8, 'glow', 'fuse', { n: 6, m: 3 });
  return m;
}];

// ======================================================== B: FURNACE GUILD
const B_MATS = {
  iron: ['#17131a', '#332d38', '#544c58', '#7e7480', '#aea4ae'],
  copper: ['#4a1a0c', '#8c3c1c', '#cc6c38', '#f09c5c', '#ffd0a0'],
  dark: ['#0a090c', '#16141a', '#26232c', '#3a3642', '#565060'],
  pale: ['#4a2614', '#8a4c26', '#cc8244', '#f0b878', '#ffe2b8'],
  hide: ['#1a1014', '#38262a', '#5a3e3c', '#80605a', '#a8887e'],
  spot: ['#8a3010', '#c85420', '#f08838', '#ffb868', '#ffe0a8'],
  gem: ['#7a2408', '#b84a14', '#ec8430', '#ffb860', '#ffe8b4'],
  slag: ['#6a1c08', '#b03c10', '#f07828', '#ffb050', '#ffe49c'],
  glow: GLOW, eye: EYE, sight: RED, lamp: GLOW,
};
const grate = (m, x0, x1, y0, y1, z, bars, part) => {
  m.box([x0 - 0.3, y0 - 0.3, z - 0.3], [x1 + 0.3, y1 + 0.3, z], 'copper', part + 'rim');
  m.box([x0, y0, z - 0.1], [x1, y1, z + 0.08], 'glow', part);
  for (let i = 1; i < bars; i++) { const x = x0 + ((x1 - x0) * i) / bars; m.box([x - 0.11, y0, z + 0.05], [x + 0.11, y1, z + 0.25], 'dark', part + 'bar' + i); }
};
const chimney = (m, x, y0, y1, r, z, part) => {
  rod(m, [x, y0, z], [x - 0.3, y1, z], r, 'iron', part, 8);
  rod(m, [x - 0.28, y1 - 0.5, z], [x - 0.3, y1 + 0.15, z], r * 1.3, 'copper', part + 'lip', 8);
};
const B = {};
B.drifter = ['COAL KETTLE', (s = 0) => {
  const m = new Mesh();
  m.ball([-0.4, -0.4, 0], 3.3, 'iron', 'pot', { n: 14, m: 7, squash: [1.12, 0.95, 0.95] });
  m.lathe([[-0.5, 3.4, 3.35, -0.4], [0.5, 3.4, 3.35, -0.4]].map((q) => [q[0] - 1.2, q[1] * 0.98, q[2] * 0.96, q[3]]), 14, 'copper', 'hoop', { caps: false, pow: 1 });
  grate(m, 0.2, 2.2, -1.5, 0.5, 2.75, 3, 'fire');
  chimney(m, -1.8, 2.0, 4.6, 0.6, 0, 'chim');
  barrel(m, 1.8, 5.2, 0.55, -0.6, 0, 'gun', 'iron', 'copper');
  burn(m, -4.2, -0.6, 0.4, 0.8);
  void s;
  return m;
}];
B.weaver = ['SALAMANDER', (w = 0) => {
  const m = new Mesh();
  worm(m, -6.6, 2.4, (t) => 0.2 + Math.sin(Math.min(1, t * 1.1) * 1.7) * 1.75, w, 10, (r, i) => ((r * 5 + i * 3) % 7 < 2 ? 'spot' : 'hide'), 'body');
  m.ball([3.5, 0.2, 0], 1.9, 'hide', 'head', { n: 10, m: 5, squash: [1.25, 0.8, 1.15] });
  m.box([3.4, -0.75, -1.2], [5.7, -0.35, 1.2], 'spot', 'jaw');
  for (const s of [-1, 1]) {
    m.ball([4.0, 1.3, 1.1 * s], 0.6, 'eye', 'eye' + s, { n: 6, m: 3 });
    for (const [x, q] of [[1.2, 0], [-2.0, 2]]) { const f = Math.sin(w + q + s) * 0.8; rod(m, [x, -0.6, 1.2 * s], [x + 0.7 + f, -1.6, 3.2 * s], 0.38, 'hide', 'leg' + s + x); for (const t of [-0.5, 0, 0.5]) rod(m, [x + 0.7 + f, -1.6, 3.2 * s], [x + 1.5 + f + t * 0.4, -1.9, (3.6 + t) * s], 0.16, 'spot', 'toe' + s + x + t); }
  }
  for (let i = 0; i < 5; i++) m.tri([-3.6 + i * 1.3, 1.1 + i * 0.12, 0], [-2.8 + i * 1.3, 1.1 + i * 0.12, 0], [-3.6 + i * 1.3, 2.7 + i * 0.08, 0], 'glow', 'crest' + i);
  return m;
}];
B.gunner = ['SMELTER', (rc = 0) => {
  const m = new Mesh();
  m.lathe([[-6.2, 1.6, 1.6, -0.4], [-5.6, 3.2, 3.2, -0.4], [3.8, 3.2, 3.2, -0.4], [5.0, 2.4, 2.4, -0.4]], 14, 'iron', 'boiler', { pow: 1 });
  for (const x of [-4.4, -0.6, 3.2]) m.lathe([[x - 0.5, 3.4, 3.4, -0.4], [x + 0.5, 3.4, 3.4, -0.4]], 14, 'copper', 'hoop' + x, { caps: false, pow: 1 });
  grate(m, -3.7, -1.3, -1.5, 0.7, 3.0, 3, 'fireA'); grate(m, 0.2, 2.6, -1.5, 0.7, 3.0, 3, 'fireB');
  chimney(m, -3.6, 2.4, 5.4, 0.75, 0, 'c1'); chimney(m, -0.8, 2.4, 6.0, 0.75, 0, 'c2');
  for (const s of [-1, 1]) barrel(m, 1.8 - rc, 7.0 - rc, 0.72, -3.0, 1.8 * s, 'gun' + s, 'iron', 'copper');
  m.ball([5.0, -0.4, 0], 1.3, 'glow', 'mouth', { n: 8, m: 4, squash: [0.5, 1, 1] });
  rod(m, [-5.2, 1.6, 2.6], [2.6, 1.9, 2.6], 0.28, 'copper', 'pipe', 6);
  burn(m, -6.5, -0.4, 0.6, 1.0);
  return m;
}];
B.seeker = ['HOT RIVET', (roll = 0) => {
  const m = new Mesh();
  m.lathe([[1.4, 1.5, 1.5], [3.0, 1.4, 1.4], [4.6, 0.8, 0.8], [5.2, 0.1, 0.1]], 8, 'slag', 'head', { pow: 1 });
  m.lathe([[0.4, 1.8, 1.8], [1.6, 1.8, 1.8]], 8, 'copper', 'collar', { pow: 1 });
  m.lathe([[-4.2, 0.9, 0.9], [0.6, 1.2, 1.2]], 8, 'iron', 'shank', { pow: 1 });
  for (let f = 0; f < 3; f++) m.add(new Mesh().plate([-4.6, 0.9, -0.2], [-1.4, 1.0, -0.2], [-2.8, 3.1, -0.2], [-4.8, 3.1, -0.2], [0, 0, 0.4], 'copper', 'fin' + f, 'iron'), (p) => turn(p, 'x', roll + (f * TAU) / 3));
  burn(m, -4.5, 0, 0, 0.85);
  return m;
}];
B.sniper = ['BLAST PIPE', () => {
  const m = new Mesh();
  for (const [y, z] of [[1.0, 0.4], [-1.1, 0.4]]) { m.lathe([[-6.2, 0.6, 0.6, y], [-5.6, 1.15, 1.15, y], [-1.6, 1.15, 1.15, y], [-0.9, 0.6, 0.6, y]], 10, y > 0 ? 'copper' : 'iron', 'tank' + y, { pow: 1, cz: z }); }
  m.box([-4.6, -2.2, -0.8], [-4.0, 2.1, 1.8], 'dark', 'strap1'); m.box([-2.6, -2.2, -0.8], [-2.0, 2.1, 1.8], 'dark', 'strap2');
  m.lathe([[-1.4, 0.75, 0.75], [0.0, 0.5, 0.5], [6.0, 0.42, 0.42]], 8, 'iron', 'pipe', { pow: 1 });
  for (const x of [1.2, 3.0, 4.8]) m.lathe([[x, 0.72, 0.72], [x + 0.6, 0.72, 0.72]], 8, 'copper', 'ring' + x, { pow: 1 });
  m.lathe([[5.8, 0.9, 0.9], [7.2, 0.6, 0.6]], 8, 'copper', 'nozzle', { pow: 1 });
  m.ball([7.1, 0, 0], 0.5, 'glow', 'pilot', { n: 6, m: 3 });
  m.box([-3.4, 2.1, 0], [-1.8, 2.8, 0.8], 'dark', 'scope');
  m.ball([-1.6, 2.5, 0.4], 0.55, 'sight', 'sight', { n: 6, m: 3 });
  burn(m, -6.4, 0, 0.6, 0.8);
  return m;
}];
B.spinner = ['FIRE WHEEL', (s = 0) => {
  const m = new Mesh();
  const face = (p) => [p[2], p[1], p[0]];
  const w = new Mesh();
  w.lathe([[-0.7, 3.4, 3.4], [-0.5, 4.3, 4.3], [0.7, 4.3, 4.3], [0.9, 3.4, 3.4]], 16, 'iron', 'rim', { caps: false, pow: 1 });
  m.add(w, face);
  for (let i = 0; i < 8; i++) {
    const a = s + (i / 8) * TAU;
    const p = (r, z = 0.2) => [Math.cos(a) * r, Math.sin(a) * r, z];
    rod(m, p(1.0), p(3.7), 0.42, 'copper', 'spoke' + i);
    rod(m, p(4.0), p(5.0), 0.6, 'copper', 'jet' + i, 6);
    m.ball(p(5.0, 0.3), 0.55, 'glow', 'flame' + i, { n: 6, m: 3 });
  }
  m.ball([0, 0, 0.3], 1.6, 'iron', 'hub', { n: 10, m: 5, squash: [1, 1, 0.6] });
  m.ball([0, 0, 1.0], 0.95, 'glow', 'core', { n: 8, m: 3 });
  return m;
}];
B.guard = ['IRON STOKER', () => {
  const m = new Mesh();
  m.lathe([[-5.0, 1.4, 1.4], [-4.4, 2.6, 2.6], [1.8, 2.6, 2.6], [2.8, 2.0, 2.0]], 12, 'iron', 'body', { pow: 1 });
  for (const x of [-3.4, 0.9]) m.lathe([[x - 0.45, 2.8, 2.8], [x + 0.45, 2.8, 2.8]], 12, 'copper', 'hoop' + x, { caps: false, pow: 1 });
  grate(m, -2.5, 0.1, -1.0, 1.0, 2.45, 4, 'fire');
  m.plate([2.4, -2.9, -2.0], [2.4, -2.9, 2.0], [4.6, -3.2, 0], [2.6, -2.2, 0], [0, 0.5, 0], 'copper', 'plough');
  for (const s of [-1, 1]) barrel(m, 1.6, 5.8, 0.6, 1.2 * s, 0.8, 'gun' + s, 'iron', 'copper');
  chimney(m, -2.6, 2.2, 4.2, 0.7, 0, 'chim');
  burn(m, -5.2, 0, 0.6, 0.95);
  return m;
}];
B.layer = ['SLAG BARGE', () => {
  const m = new Mesh();
  m.plate([-6.8, 2.6, -2.6], [5.0, 2.6, -2.6], [3.4, -0.6, -1.8], [-5.4, -0.6, -1.8], [0, 0, 0.3], 'iron', 'back');
  m.plate([-6.8, 2.6, 2.6], [5.0, 2.6, 2.6], [3.4, -0.6, 1.8], [-5.4, -0.6, 1.8], [0, 0, 0.35], 'iron', 'side', 'copper');
  m.box([-5.4, -1.0, -1.8], [3.4, -0.5, 2.0], 'dark', 'keel');
  m.plate([5.0, 2.6, -2.6], [5.0, 2.6, 2.6], [3.4, -0.6, 1.8], [3.4, -0.6, -1.8], [0.3, 0, 0], 'iron', 'bow');
  for (let i = 0; i < 7; i++) m.ball([-5.4 + i * 1.6, 2.6 + (i % 2) * 0.35, (i % 3) - 1], 1.15, 'slag', 'slag' + i, { n: 8, m: 4, squash: [1, 0.75, 1] });
  m.lathe([[-6.9, 0.28, 0.28, 2.6], [5.1, 0.28, 0.28, 2.6]], 6, 'copper', 'rail', { cz: 2.8 });
  for (const x of [-4.2, -1.4, 1.4]) m.box([x, -0.3, 2.2], [x + 0.5, 2.4, 2.9], 'copper', 'rib' + x);
  m.lathe([[4.8, 1.0, 1.0, 1.0], [7.2, 0.6, 0.6, 0.9]], 8, 'copper', 'nose', { pow: 1 });
  m.ball([7.3, 0.9, 0], 0.55, 'lamp', 'lamp', { n: 6, m: 3 });
  burn(m, -7.2, 1.2, 0.6, 0.9);
  rod(m, [-0.9, -0.9, 0.4], [-0.9, -2.2, 0.4], 0.8, 'copper', 'chute', 8);
  m.ball([-0.9, -3.0, 0.4], 1.3, 'iron', 'load', { n: 8, m: 5 }); m.ball([-0.9, -3.0, 1.4], 0.55, 'glow', 'fuse', { n: 6, m: 3 });
  return m;
}];
B.prism = ['HEAT LENS', (half = 0) => {
  const m = new Mesh();
  gem(m, [0, 0, 0], half ? 1.9 : 3.3, half ? 2.6 : 3.9, 8, 0.2, 'gem');
  if (!half) for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8; rod(m, [Math.cos(a) * 2.2, Math.sin(a) * 2.2, 1.6], [Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0.6], 0.5, 'copper', 'claw' + i); m.ball([Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0.6], 0.62, 'iron', 'stud' + i, { n: 6, m: 3 }); }
  m.ball([0, 0, half ? 1.7 : 3.0], half ? 0.55 : 0.8, 'eye', 'core', { n: 6, m: 3 });
  return m;
}];
B.mine = ['CLINKER', () => {
  const m = new Mesh();
  m.ball([0, 0, 0], 2.5, 'iron', 'ball', { n: 10, m: 6 });
  m.lathe([[-0.3, 2.65, 2.65], [0.3, 2.65, 2.65]], 10, 'copper', 'hoop', { caps: false, pow: 1 });
  m.ball([0.2, 0.1, 1.9], 1.1, 'glow', 'fuse', { n: 8, m: 3 });
  return m;
}];

// =========================================================== C: COLD GUARD
const C_MATS = {
  white: ['#54506a', '#8f8ba2', '#c6c2d0', '#ebe8ee', '#ffffff'],
  red: ['#3a0a12', '#6e1420', '#a82430', '#d44a48', '#f28a78'],
  visor: ['#08080e', '#12121c', '#1e1e2c', '#34344a', '#5c5c7c'],
  dark: ['#14141c', '#262632', '#3c3c4c', '#5a5a6e', '#84849a'],
  pale: ['#6a1420', '#a82430', '#d44a48', '#f28a78', '#ffc4b4'],
  skin: ['#4a4658', '#8a8498', '#c2bcc8', '#e8e2e6', '#ffffff'],
  gem: ['#5a0c1c', '#94182c', '#d03a44', '#f47a70', '#ffd0c0'],
  glow: GLOW, eye: RED, sight: RED, lamp: RED,
};
const C = {};
C.drifter = ['SCOUT', () => {
  const m = new Mesh();
  m.lathe([[-4.4, 0.8, 1.0], [-3.0, 2.0, 2.2], [0.8, 2.4, 2.6], [3.6, 1.6, 1.8], [4.8, 0.5, 0.7]], 10, (r, i, up) => (up ? 'white' : 'dark'), (r, i, up) => 'h' + (up ? 'u' : 'd'), { pow: 0.85 });
  m.ball([2.4, 0.5, 0], 1.9, 'visor', 'visor', { n: 10, m: 5, squash: [1.15, 0.6, 1.12] });
  m.box([3.0, 0.4, 1.7], [4.3, 0.75, 2.05], 'eye', 'eye');
  for (const s of [-1, 1]) m.plate([0.6, 0.6, 2.2 * s], [-3.0, 0.6, 2.0 * s], [-5.2, 2.6, 4.4 * s], [-3.4, 2.4, 4.8 * s], [0, 0.4, 0], 'white', 'fin' + s, 'red');
  m.plate([-3.4, 1.8, -0.2], [-0.4, 2.2, -0.2], [-3.4, 4.2, -0.2], [-4.6, 4.2, -0.2], [0, 0, 0.4], 'red', 'crest', 'white');
  barrel(m, 1.6, 5.2, 0.42, -1.6, 0, 'gun', 'dark', 'pale');
  burn(m, -4.6, 0, 0.4, 0.8);
  return m;
}];
C.weaver = ['SNOW MANTA', (w = 0) => {
  const m = new Mesh();
  m.lathe([[-3.6, 0.4, 0.5], [-1.4, 1.2, 1.6], [2.0, 1.4, 1.9], [4.2, 0.7, 1.2]], 10, (r, i, up) => (up ? 'skin' : 'red'), (r, i, up) => 'b' + (up ? 'u' : 'd'));
  for (const s of [-1, 1]) {
    const L1 = Math.sin(w) * 1.6, L2 = Math.sin(w - 0.8) * 3.0;
    m.plate([3.0, 0.2, 1.2 * s], [-2.6, 0.2, 1.2 * s], [-3.0, 0.4 + L1, 3.8 * s], [1.2, 0.4 + L1, 4.2 * s], [0, 0.3, 0], 'skin', 'wingA' + s, 'red');
    m.plate([1.2, 0.4 + L1, 4.2 * s], [-3.0, 0.4 + L1, 3.8 * s], [-4.6, 0.6 + L2, 6.8 * s], [-3.0, 0.6 + L2, 7.0 * s], [0, 0.25, 0], 'red', 'wingB' + s, 'skin');
    m.ball([3.3, 0.9, 1.0 * s], 0.45, 'eye', 'eye' + s, { n: 6, m: 3 });
    m.plate([4.0, 0.1, 0.8 * s], [3.4, 0.1, 1.3 * s], [5.6, 0.3, 1.9 * s], [5.8, 0.3, 1.3 * s], [0, 0.3, 0], 'red', 'horn' + s);
  }
  rod(m, [-3.4, 0, 0], [-6.6, Math.sin(w + 1) * 0.8, 0], 0.22, 'red', 'tail');
  return m;
}];
C.gunner = ['LINEBREAKER', (rc = 0) => {
  const m = new Mesh();
  m.lathe([[-5.8, 1.2, 1.8], [-4.4, 2.4, 3.0], [0.8, 2.6, 3.0], [4.4, 1.5, 1.8], [6.4, 0.3, 0.5]], 8, (r, i, up) => (up ? 'white' : 'dark'), (r, i, up) => 'h' + r + (up ? 'u' : 'd'), { pow: 0.7 });
  m.ball([2.6, 0.7, 0], 1.8, 'visor', 'visor', { n: 10, m: 5, squash: [1.4, 0.7, 1.15] });
  m.box([3.0, 0.6, 1.7], [4.6, 0.95, 2.1], 'eye', 'eye');
  for (const s of [-1, 1]) {
    // shoulder shields, swept back
    m.plate([1.4, 1.6 * s, 3.0], [-4.6, 2.0 * s, 3.0], [-6.2, 5.2 * s, 1.6], [-0.2, 4.4 * s, 1.8], [0, 0, -0.9], 'white', 'shield' + s, 'red');
    m.plate([-0.6, 2.5 * s, 3.1], [-3.8, 2.7 * s, 3.1], [-4.6, 4.2 * s, 2.45], [-1.6, 3.8 * s, 2.5], [0, 0, 0.1], 'red', 'mark' + s);
    barrel(m, 0.0 - rc, 6.6 - rc, 0.55, 2.7 * s, 0.6, 'gun' + s, 'dark', 'pale');
  }
  burn(m, -6.1, 0.8, 0.8, 0.8, 'b1'); burn(m, -6.1, -0.8, 0.8, 0.8, 'b2');
  return m;
}];
C.seeker = ['ICE PICK', (roll = 0) => {
  const m = new Mesh();
  m.lathe([[-4.2, 0.6, 0.6], [-2.4, 1.2, 1.2], [1.6, 1.0, 1.0], [5.4, 0.05, 0.05]], 6, (r) => (r === 2 ? 'white' : r === 1 ? 'white' : 'dark'), (r) => 'b' + r, { pow: 1 });
  m.lathe([[0.2, 1.25, 1.25], [1.0, 1.2, 1.2]], 6, 'red', 'band', { caps: false, pow: 1 });
  for (let f = 0; f < 3; f++) m.add(new Mesh().plate([0.4, 0.9, -0.15], [-3.4, 0.9, -0.15], [-5.4, 3.4, -0.15], [-3.8, 3.4, -0.15], [0, 0, 0.3], 'white', 'fin' + f, 'red'), (p) => turn(p, 'x', roll + (f * TAU) / 3));
  burn(m, -4.4, 0, 0, 0.75);
  return m;
}];
C.sniper = ['LONGSHOT', () => {
  const m = new Mesh();
  m.lathe([[-6.4, 0.7, 0.9], [-5.0, 1.8, 2.0], [-1.6, 1.8, 2.0], [0.0, 0.9, 1.1]], 8, (r, i, up) => (up ? 'white' : 'dark'), (r, i, up) => 'h' + (up ? 'u' : 'd'), { pow: 0.7 });
  for (const y of [-0.55, 0.55]) m.box([-0.6, y - 0.28, -0.3], [7.2, y + 0.28, 0.5], 'white', 'rail' + y);
  m.box([-0.4, -0.28, -0.1], [6.4, 0.28, 0.3], 'eye', 'charge');
  for (const x of [1.4, 3.6, 5.8]) m.box([x, -1.05, -0.4], [x + 0.6, 1.05, 0.65], 'dark', 'clamp' + x);
  m.plate([-5.8, 1.4, -0.2], [-2.8, 1.7, -0.2], [-5.4, 3.6, -0.2], [-6.6, 3.6, -0.2], [0, 0, 0.4], 'red', 'crest', 'white');
  m.plate([-5.8, -1.4, -0.2], [-3.2, -1.7, -0.2], [-5.6, -3.2, -0.2], [-6.6, -3.2, -0.2], [0, 0, 0.4], 'red', 'keel', 'white');
  m.ball([-1.8, 1.4, 1.2], 0.6, 'sight', 'sight', { n: 6, m: 3 });
  burn(m, -6.6, 0, 0.3, 0.75);
  return m;
}];
C.spinner = ['HALO', (s = 0) => {
  const m = new Mesh();
  const w = new Mesh();
  w.lathe([[-0.6, 3.6, 3.6], [-0.3, 4.6, 4.6], [0.7, 4.6, 4.6], [0.9, 3.6, 3.6]], 24, (r, i) => (i % 6 === 0 ? 'red' : 'white'), 'ring', { caps: false, pow: 1 });
  m.add(w, (p) => { const q = [p[2], p[1], p[0]]; return turn(q, 'z', s); });
  for (let i = 0; i < 8; i++) {
    const a = s + (i / 8) * TAU + 0.13;
    const p = (r, q, z) => [Math.cos(a + q) * r, Math.sin(a + q) * r, z];
    m.quad(p(4.4, -0.16, 0.4), p(4.4, 0.16, 0.4), p(5.6, 0.04, 0.4), p(5.6, -0.04, 0.4), 'red', 'spike' + i);
    m.ball(p(4.1, 0, 1.0), 0.42, 'eye', 'eye' + i, { n: 6, m: 2 });
  }
  for (let i = 0; i < 3; i++) { const a = -s * 0.5 + (i / 3) * TAU; rod(m, [Math.cos(a), Math.sin(a), 0.1], [Math.cos(a) * 3.8, Math.sin(a) * 3.8, 0.1], 0.4, 'dark', 'spoke' + i); }
  m.ball([0, 0, 0.2], 1.9, 'visor', 'hub', { n: 12, m: 6, squash: [1, 1, 0.7] });
  m.ball([0, 0, 1.3], 0.8, 'eye', 'core', { n: 8, m: 3 });
  return m;
}];
C.guard = ['SENTINEL', () => {
  const m = new Mesh();
  // a knight's helm between two tower shields
  m.lathe([[-4.4, 1.2, 1.4], [-3.0, 2.2, 2.4], [1.0, 2.3, 2.4], [2.6, 1.4, 1.6]], 10, 'white', 'helm', { pow: 0.85 });
  m.box([-0.4, -0.45, 1.6], [2.9, 0.45, 2.5], 'visor', 'slit');
  m.box([0.8, -0.2, 2.4], [2.5, 0.2, 2.65], 'eye', 'eye');
  m.plate([-3.4, 2.0, -0.25], [0.6, 2.2, -0.25], [-2.4, 4.2, -0.25], [-4.6, 4.0, -0.25], [0, 0, 0.5], 'red', 'plume');
  for (const s of [-1, 1]) {
    m.plate([2.6, 1.0 * s, 2.0], [-2.8, 1.5 * s, 2.6], [-3.6, 3.6 * s, 1.6], [1.8, 3.2 * s, 1.4], [0, 0, -0.7], 'white', 'shield' + s, 'red');
    barrel(m, 1.0, 5.6, 0.5, 1.5 * s, 0.6, 'gun' + s, 'dark', 'pale');
  }
  burn(m, -4.8, 0, 0.5, 0.9);
  return m;
}];
C.layer = ['WHITE GOOSE', () => {
  const m = new Mesh();
  m.lathe([[-7.4, 0.6, 0.8, 1.2], [-5.0, 1.4, 2.0, 1.2], [2.0, 1.6, 2.2, 1.2], [5.4, 1.0, 1.3, 1.1], [7.2, 0.3, 0.4, 0.9]], 10, (r, i, up) => (up ? 'white' : 'dark'), (r, i, up) => 'h' + (up ? 'u' : 'd'), { pow: 0.8 });
  m.ball([4.6, 1.6, 0], 1.3, 'visor', 'visor', { n: 8, m: 4, squash: [1.4, 0.7, 1.0] });
  for (const s of [-1, 1]) m.plate([2.6, 1.3, 1.8 * s], [-3.4, 1.3, 1.8 * s], [-6.6, 2.0, 6.8 * s], [-3.8, 2.0, 7.2 * s], [0, 0.45, 0], 'white', 'wing' + s, 'red');
  m.plate([-7.0, 1.8, -0.2], [-4.2, 2.4, -0.2], [-6.6, 4.4, -0.2], [-7.8, 4.4, -0.2], [0, 0, 0.4], 'red', 'tail', 'white');
  m.box([-4.0, 1.0, 2.0], [1.2, 1.5, 2.35], 'red', 'stripe');
  m.box([-2.8, -1.4, -1.0], [1.2, -0.2, 1.4], 'dark', 'bay');
  m.box([-3.0, -1.9, -1.2], [-2.4, -0.4, 1.6], 'white', 'door1'); m.box([0.8, -1.9, -1.2], [1.4, -0.4, 1.6], 'white', 'door2');
  m.ball([-0.8, -2.4, 0.3], 1.4, 'white', 'load', { n: 8, m: 5 }); m.ball([-0.8, -2.4, 1.4], 0.6, 'eye', 'fuse', { n: 6, m: 3 });
  burn(m, -7.6, 1.2, 0.3, 0.8);
  return m;
}];
C.prism = ['BLOOD PRISM', (half = 0) => {
  const m = new Mesh();
  gem(m, [0, 0, 0], half ? 1.9 : 2.9, half ? 2.6 : 4.4, 4, 0.55, 'gem');
  if (!half) for (const s of [-1, 1]) { m.plate([3.9 * s, 0, 0.4], [2.0 * s, 2.6, 0.4], [1.1 * s, 2.4, 0.4], [2.7 * s, 0, 0.4], [0, 0, 0.9], 'white', 'wingT' + s, 'red'); m.plate([3.9 * s, 0, 0.4], [2.0 * s, -2.6, 0.4], [1.1 * s, -2.4, 0.4], [2.7 * s, 0, 0.4], [0, 0, 0.9], 'white', 'wingB' + s, 'red'); }
  m.ball([0, 0, half ? 1.6 : 2.6], half ? 0.5 : 0.75, 'glow', 'core', { n: 6, m: 3 });
  return m;
}];
C.mine = ['WATCHER', () => {
  const m = new Mesh();
  m.ball([0, 0, 0], 2.4, 'white', 'ball', { n: 10, m: 6 });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 8; rod(m, [Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0.4], [Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0.2], 0.4, 'red', 'pin' + i); }
  m.ball([0, 0, 1.6], 1.3, 'visor', 'socket', { n: 8, m: 4 }); m.ball([0, 0, 2.6], 0.7, 'eye', 'fuse', { n: 6, m: 3 });
  return m;
}];

// ========================================================= D: BONE HUNTERS
const D_MATS = {
  bone: ['#4a3628', '#8a6e54', '#c4a884', '#ead6b4', '#fdf4de'],
  hide: ['#2c0c0c', '#561a16', '#8a2e22', '#b85034', '#dc8258'],
  fur: ['#1c130e', '#38261a', '#5a402a', '#80603e', '#a88860'],
  dark: ['#140e0c', '#28201a', '#40342a', '#5e4e3e', '#827058'],
  rope: ['#3e2a16', '#6e4e2a', '#a27c48', '#ccaa70', '#ecd4a0'],
  pale: ['#8a6e54', '#c4a884', '#ead6b4', '#fdf4de', '#ffffff'],
  scale: ['#3c1408', '#74300f', '#b45a1c', '#e08c34', '#f8c468'],
  gem: ['#6a2408', '#a84c12', '#e08a28', '#fcc050', '#ffeeb0'],
  glow: GLOW, eye: EYE, sight: RED, lamp: EYE,
};
// A curved tusk through points.
const tusk = (m, pts, r, mat, part) => { for (let i = 0; i < pts.length - 1; i++) rod(m, pts[i], pts[i + 1], r * (1 - (i / (pts.length - 1)) * 0.75), mat, part, 6); };
// A beast's skull facing +x.
function skull(m, [cx, cy, cz], k, part, { horns = true } = {}) {
  const p = (x, y, z) => [cx + x * k, cy + y * k, cz + z * k];
  m.ball(p(-0.6, 0.5, 0), 2.0 * k, 'bone', part + 'cran', { n: 10, m: 6, squash: [1.15, 0.95, 0.95] });
  m.add(new Mesh().lathe([[0.4, 1.3, 1.3, 0.1], [2.8, 0.95, 0.9, -0.3], [4.2, 0.55, 0.6, -0.6]], 8, 'bone', part + 'snout', { pow: 0.8 }), (q) => p(q[0], q[1], q[2]));
  for (const s of [-1, 1]) {
    m.ball(p(0.9, 0.75, 1.25 * s), 0.72 * k, 'dark', part + 'socket' + s, { n: 8, m: 4 });
    m.ball(p(1.15, 0.75, 1.65 * s), 0.42 * k, 'eye', part + 'eye' + s, { n: 6, m: 3 });
    for (let i = 0; i < 3; i++) { const x = 1.9 + i * 0.75; const a = p(x, -0.9, 0.7 * s), b = p(x + 0.5, -0.9, 0.7 * s), c = p(x + 0.25, -1.9 + i * 0.2, 0.75 * s); m.tri(a, b, c, 'pale', part + 'tooth' + s + i); }
    if (horns) tusk(m, [p(-1.0, 1.5, 1.3 * s), p(-2.2, 2.6, 2.2 * s), p(-1.8, 3.9, 2.8 * s), p(-0.6, 4.6, 2.9 * s)], 0.62 * k, 'rope', part + 'horn' + s);
  }
}
const D = {};
D.drifter = ['SKULL SKIFF', () => {
  const m = new Mesh();
  m.lathe([[-4.6, 1.0, 1.2], [-3.6, 1.9, 2.2], [0.6, 1.8, 2.1]], 8, 'hide', 'hull', { pow: 0.8 });
  for (const x of [-3.2, -1.6]) m.lathe([[x, 2.1, 2.35], [x + 0.85, 2.1, 2.35]], 8, 'bone', 'rib' + x, { caps: false, pow: 0.8 });
  skull(m, [1.0, 0.2, 0], 0.92, 'sk');
  barrel(m, 0.4, 4.6, 0.42, -2.2, 0, 'gun', 'dark', 'rope');
  m.ball([-4.4, 2.0, 0], 0.65, 'lamp', 'lantern', { n: 6, m: 3 });
  burn(m, -4.9, -0.2, 0.4, 0.75);
  return m;
}];
D.weaver = ['RING WYRM', (w = 0) => {
  const m = new Mesh();
  const pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [-6.4 + t * 9.2, Math.sin(w + t * 6) * 1.5 * (1 - t * 0.6), Math.cos(w + t * 6) * 0.6]; });
  pts.forEach((p, i) => m.ball(p, 0.7 + Math.sin((i / 8) * 2.4) * 1.05, i % 2 ? 'scale' : 'hide', 'seg' + i, { n: 8, m: 5 }));
  pts.forEach((p, i) => { if (i > 1) m.tri([p[0] - 0.6, p[1] + 1.2, p[2]], [p[0] + 0.5, p[1] + 1.3, p[2]], [p[0] - 0.7, p[1] + 2.7, p[2]], 'bone', 'spine' + i); });
  const h = pts[8];
  m.ball([h[0] + 1.3, h[1] + 0.3, h[2]], 1.6, 'scale', 'head', { n: 10, m: 5, squash: [1.3, 0.85, 1] });
  m.box([h[0] + 1.2, h[1] - 0.95, h[2] - 0.8], [h[0] + 3.4, h[1] - 0.6, h[2] + 0.8], 'hide', 'jaw');
  for (const s of [-1, 1]) {
    m.ball([h[0] + 2.0, h[1] + 1.0, h[2] + 0.95 * s], 0.45, 'eye', 'eye' + s, { n: 6, m: 3 });
    m.plate([h[0] + 0.4, h[1] + 0.6, h[2] + 1.2 * s], [h[0] - 0.4, h[1] - 0.6, h[2] + 1.2 * s], [h[0] - 2.4, h[1] - 0.6, h[2] + 3.2 * s], [h[0] - 1.8, h[1] + 1.8, h[2] + 3.2 * s], [0, 0, 0.15 * s], 'hide', 'frill' + s, 'bone');
  }
  return m;
}];
D.gunner = ['RIB GALLEY', (rc = 0) => {
  const m = new Mesh();
  m.lathe([[-6.4, 1.0, 1.6, -0.6], [-5.2, 2.4, 3.0, -0.6], [2.6, 2.4, 2.9, -0.6], [4.4, 1.4, 1.8, -0.4]], 10, 'hide', 'hull', { pow: 0.85 });
  for (let i = 0; i < 5; i++) { const x = -4.8 + i * 1.75; m.lathe([[x, 2.75, 3.3, -0.5], [x + 0.95, 2.75, 3.3, -0.5]], 10, 'bone', 'rib' + i, { caps: false, pow: 0.85 }); tusk(m, [[x + 0.3, 2.0, 0], [x + 0.1, 3.6 + (i % 2) * 0.4, 0], [x - 0.6, 4.9 + (i % 2) * 0.5, 0]], 0.62, 'bone', 'spine' + i); }
  skull(m, [4.0, 0.4, 0], 0.8, 'sk', { horns: false });
  for (const s of [-1, 1]) barrel(m, 0.6 - rc, 6.8 - rc, 0.66, -3.0, 1.8 * s, 'gun' + s, 'dark', 'rope');
  m.box([-4.6, -1.0, 3.2], [2.6, -0.5, 3.45], 'rope', 'lash');
  m.ball([-6.2, 2.0, 0.6], 0.8, 'lamp', 'lantern', { n: 6, m: 3 });
  burn(m, -6.7, -0.6, 0.6, 0.95);
  return m;
}];
D.seeker = ['TUSK SPEAR', (roll = 0) => {
  const m = new Mesh();
  drill(m, -0.6, 5.6, 1.2, roll * 2, 'tusk', { a: 'bone', b: 'rope', turns: 2.6 });
  m.lathe([[-4.0, 0.8, 0.8], [-3.0, 1.35, 1.35], [-0.4, 1.35, 1.35]], 8, 'hide', 'body', { pow: 1 });
  m.lathe([[-1.0, 1.5, 1.5], [-0.3, 1.5, 1.5]], 8, 'rope', 'lash', { caps: false, pow: 1 });
  for (let f = 0; f < 4; f++) m.add(new Mesh().plate([-1.6, 1.1, -0.1], [-3.6, 1.1, -0.1], [-6.0, 3.0, -0.1], [-4.2, 3.4, -0.1], [0, 0, 0.2], f % 2 ? 'hide' : 'fur', 'fin' + f, 'bone'), (p) => turn(p, 'x', roll + (f * TAU) / 4 + 0.5));
  burn(m, -4.3, 0, 0, 0.75);
  return m;
}];
D.sniper = ['BALLISTA', () => {
  const m = new Mesh();
  m.box([-6.4, -0.6, -0.9], [2.4, 0.4, 0.9], 'fur', 'stock');
  m.lathe([[-6.2, 1.3, 1.5, -0.2], [-3.2, 1.5, 1.7, -0.2]], 8, 'hide', 'grip', { pow: 0.8 });
  for (const s of [-1, 1]) { tusk(m, [[1.8, 0, 0], [1.9, 1.5 * s, 0.4], [0.8, 2.8 * s, 0.5], [-0.8, 3.6 * s, 0.5]], 0.6, 'bone', 'bow' + s); rod(m, [-0.8, 3.6 * s, 0.5], [-2.6, 0.5, 0.5], 0.12, 'rope', 'string' + s); }
  rod(m, [-2.8, 0.75, 0.2], [6.0, 0.75, 0.2], 0.3, 'rope', 'shaft', 6);
  m.lathe([[5.8, 0.8, 0.8, 0.75], [7.6, 0.05, 0.05, 0.75]], 6, 'bone', 'head', { cz: 0.2, pow: 1 });
  m.box([1.0, -0.8, -1.1], [2.4, 0.6, 1.1], 'rope', 'lash');
  m.ball([-3.8, 1.6, 0.4], 0.6, 'sight', 'sight', { n: 6, m: 3 });
  m.ball([-5.4, -1.8, 0.4], 0.6, 'lamp', 'lantern', { n: 6, m: 3 });
  burn(m, -6.7, -0.2, 0.2, 0.75);
  return m;
}];
D.spinner = ['TUSK WHEEL', (s = 0) => {
  const m = new Mesh();
  for (let i = 0; i < 8; i++) {
    const a = s + (i / 8) * TAU;
    const p = (r, q, z = 0.1) => [Math.cos(a + q) * r, Math.sin(a + q) * r, z];
    tusk(m, [p(1.6, 0), p(3.4, 0.05), p(4.7, 0.25), p(5.6, 0.62)], 0.72, i % 2 ? 'bone' : 'pale', 'tusk' + i);
  }
  const w = new Mesh();
  w.lathe([[-0.4, 2.6, 2.6], [0.6, 2.6, 2.6]], 12, 'rope', 'hoop', { caps: false, pow: 1 });
  m.add(w, (p) => [p[2], p[1], p[0]]);
  m.ball([0, 0, 0.2], 2.1, 'hide', 'hub', { n: 10, m: 5, squash: [1, 1, 0.6] });
  m.ball([0, 0, 1.2], 1.0, 'eye', 'core', { n: 8, m: 3 });
  return m;
}];
D.guard = ['DRUM GUARD', () => {
  const m = new Mesh();
  m.lathe([[-4.6, 1.0, 1.2], [-3.6, 2.2, 2.4], [1.0, 2.2, 2.4], [2.2, 1.4, 1.6]], 10, 'hide', 'body', { pow: 0.9 });
  // a round hide shield towards you, painted, ringed with teeth
  const d = new Mesh();
  d.lathe([[2.4, 2.6, 2.6], [2.9, 2.5, 2.5]], 12, 'fur', 'rim', { pow: 1 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; d.tri([Math.cos(a - 0.18) * 2.4, Math.sin(a - 0.18) * 2.4, 2.7], [Math.cos(a + 0.18) * 2.4, Math.sin(a + 0.18) * 2.4, 2.7], [Math.cos(a) * 3.4, Math.sin(a) * 3.4, 2.7], 'bone', 'tooth' + i); }
  m.add(d.only((n) => n === 'rim'), (p) => [p[2] - 0.9, p[1], p[0]]);
  m.add(d.only((n) => n !== 'rim'), (p) => [p[0] - 0.9, p[1], p[2]]);
  m.ball([-0.9, 0, 2.7], 1.7, 'rope', 'skin', { n: 10, m: 4, squash: [1, 1, 0.25] });
  m.ball([-0.9, 0, 3.0], 0.95, 'hide', 'paint', { n: 8, m: 3, squash: [1, 1, 0.3] });
  m.ball([-0.9, 0, 3.3], 0.45, 'eye', 'eye', { n: 6, m: 3 });
  for (const s of [-1, 1]) { barrel(m, 1.0, 5.4, 0.48, 1.5 * s, 0.4, 'gun' + s, 'dark', 'rope'); tusk(m, [[1.4, 1.8 * s, 1.2], [3.4, 2.8 * s, 1.2], [5.0, 2.6 * s, 1.0]], 0.55, 'bone', 'tusk' + s); }
  burn(m, -4.9, 0, 0.4, 0.85);
  return m;
}];
D.layer = ['BONE BARGE', () => {
  const m = new Mesh();
  m.lathe([[-7.4, 0.6, 1.0, 1.2], [-5.6, 1.7, 2.2, 1.0], [2.8, 1.8, 2.3, 1.0], [4.6, 1.1, 1.5, 1.2]], 10, 'hide', 'hull', { pow: 0.85 });
  for (let i = 0; i < 6; i++) { const x = -6.0 + i * 1.7; m.lathe([[x, 2.1, 2.65, 1.0], [x + 0.9, 2.1, 2.65, 1.0]], 10, 'bone', 'rib' + i, { caps: false, pow: 0.85 }); }
  rod(m, [-6.8, 3.0, 0], [4.6, 3.2, 0], 0.4, 'bone', 'spine', 6);
  skull(m, [5.0, 1.4, 0], 0.72, 'sk', { horns: true });
  tusk(m, [[-7.0, 1.4, 0], [-8.2, 2.4, 0], [-8.4, 3.8, 0]], 0.5, 'bone', 'tail');
  for (const x of [-2.2, 0.6]) rod(m, [x, -0.7, 0.6], [x * 0.4 - 0.5, -2.0, 0.6], 0.16, 'rope', 'sling' + x);
  m.ball([-0.8, -2.6, 0.6], 1.45, 'fur', 'load', { n: 8, m: 5 }); m.lathe([[-1.0, 1.55, 1.55, -2.6], [-0.6, 1.55, 1.55, -2.6]], 8, 'rope', 'loadBand', { caps: false, pow: 1, cz: 0.6 });
  m.ball([-0.4, -2.5, 1.8], 0.55, 'glow', 'fuse', { n: 6, m: 3 });
  burn(m, -7.6, 1.0, 0.8, 0.75);
  return m;
}];
D.prism = ['SPIRIT STONE', (half = 0) => {
  const m = new Mesh();
  gem(m, [0, 0, 0], half ? 1.9 : 2.7, half ? 2.6 : 4.4, 5, 0.2, 'gem');
  if (!half) for (const s of [-1, 1]) { tusk(m, [[0.4 * s, -4.2, 0.8], [3.0 * s, -2.8, 1.2], [3.8 * s, 0, 1.2], [2.6 * s, 2.4, 1.4]], 0.62, 'bone', 'claw' + s); }
  if (!half) m.lathe([[-0.35, 2.2, 2.2], [0.35, 2.2, 2.2]], 8, 'rope', 'r0', { caps: false, pow: 1 });
  if (!half) { const b = m.tris.splice(m.tris.length - 16); for (const [p, q, r2, mt, pn] of b) { const f = (v) => [v[1], v[0] - 2.0, v[2]]; m.tri(f(p), f(q), f(r2), mt, pn); } }
  m.ball([0, 0.2, half ? 1.6 : 2.4], half ? 0.5 : 0.75, 'eye', 'core', { n: 6, m: 3 });
  return m;
}];
D.mine = ['URCHIN', () => {
  const m = new Mesh();
  m.ball([0, 0, 0], 1.9, 'fur', 'ball', { n: 10, m: 6 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; rod(m, [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.3], [Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0.1], 0.3, 'bone', 'sp' + i); }
  m.ball([0, 0, 1.6], 0.85, 'glow', 'fuse', { n: 6, m: 3 });
  return m;
}];
void V;

export const SETS = {
  A: { name: 'ICE HARVESTERS', look: look(A_MATS), models: A },
  B: { name: 'FURNACE GUILD', look: look(B_MATS), models: B },
  C: { name: 'COLD GUARD', look: look(C_MATS), models: C },
  D: { name: 'BONE HUNTERS', look: look(D_MATS), models: D },
};
// kind, what it does (its name today), today's sprite, box [w, h, room
// round it], tilt towards you, size, its frame shown.
export const ROWS = [
  ['drifter', 'flies in groups, shoots', 'drifter_frost', [10, 8, 3], 0.35, 0.95, [0.6]],
  ['weaver', 'the living one', 'weaver_frost', [11, 9, 4], 0.5, 0.88, [0.9]],
  ['gunner', 'gunship', 'gunner_frost', [14, 11, 3], 0.35, 0.92, [0, 0.2]],
  ['seeker', 'chases you', 'seeker_frost', [10, 7, 3], 0.35, 0.98, [0.5]],
  ['sniper', 'aims, fast shot', 'sniper_frost', [14, 7, 3], 0.35, 0.96, [0.4]],
  ['spinner', 'star bursts', 'spinner_frost', [11, 11, 2], 0.2, 0.98, [0.2]],
  ['guard', 'frozen, then breaks free', 'rimeGuard', [12, 8, 3], 0.35, 1.0, []],
  ['layer', 'drops frost mines', 'cryoLayer', [16, 9, 3], 0.35, 0.98, []],
  ['prism', 'splits in two', 'prism', [9, 9, 2], 0.25, 1.0, []],
];
