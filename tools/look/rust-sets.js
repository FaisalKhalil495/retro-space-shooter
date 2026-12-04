// Three more complete looks for Rust Moon's ten enemies (after v0.39.0, the
// owner: "show me some more designs"), to compare with the Dust Pirates in
// tools/look/rust-designs.js. Not loaded by the game: tools/look/
// rust-sets-sheet.mjs draws them. Built like the game's models: one unit =
// one game pixel, nose towards +x, y up, z towards the camera.
import { Mesh, turn, V } from '../../js/model.js';
import { rod } from './rust-designs.js';

const GLOW = ['#cf5136', '#f2864e', '#ffb46a', '#ffd9a0', '#fff1cf'];
const EYE = ['#e3a857', '#f2cf8a', '#f6dcae', '#fff1cf', '#fff8e6'];
const RED = ['#7a1414', '#b02020', '#e04030', '#ff7050', '#ffb090'];
const look = (mats) => ({ mats, light: [0.45, 0.5, 0.74], rim: [0.85, 0.25, -0.45], rimColor: '#ffd29a', flat: ['glow', 'eye', 'sight', 'lamp'], ink: '#120808', base: 1.15 });

// Insect or machine legs: three a side at xs, hips at (y, zHip), knees up
// and out, feet on the ground at yFoot. step walks them.
function legs(m, xs, { y = -0.4, zHip = 2.4, knee = 2.6, zKnee = 3.8, yFoot = -3.8, zFoot = 4.4, splay = 1.3, r = 0.28, mat = 'dark', joint = mat, step = 0.6 } = {}) {
  for (const s of [-1, 1]) {
    xs.forEach((x, i) => {
      const ph = step + (i % 2 ? Math.PI : 0) + (s > 0 ? 0 : Math.PI);
      const sp = (i - (xs.length - 1) / 2) * splay;
      const lift = Math.max(0, Math.cos(ph)) * 0.8;
      const hip = [x, y, zHip * s];
      const kn = [x + sp * 0.9, knee + lift * 0.5, zKnee * s];
      const ft = [x + sp * 1.4 + Math.sin(ph) * 0.8, yFoot + lift, zFoot * s];
      rod(m, hip, kn, r, mat, 'leg' + s + i);
      rod(m, kn, ft, r * 0.8, mat, 'shin' + s + i);
      m.ball(kn, r * 1.15, joint, 'knee' + s + i, { n: 6, m: 3 });
    });
  }
}
// Wings that beat (insect or bird): a plate from root to tip, lifted by flap.
function wingPair(m, root0, root1, tip0, tip1, flap, mat, edge, name, thick = 0.15) {
  for (const s of [-1, 1]) {
    const lift = Math.sin(flap) * 0.7;
    const up = (p) => {
      const q = [p[0], p[1], p[2] * s];
      const zr = root0[2];
      const t = turn([q[0], q[1], q[2] - zr * s], 'x', -lift * s);
      return [t[0], t[1], t[2] + zr * s];
    };
    m.plate(up(root0), up(root1), up(tip1), up(tip0), [0, thick, 0], mat, name + s, edge);
  }
}

// ======================================================= B: SCRAP CRAWLERS
// Junkyard war machines: boxy riveted rust plate, oil-black steel, ochre
// hazard stripes, round headlamps and smoking exhaust pipes. No sails.
const B_MATS = {
  plate: ['#2c140e', '#56261a', '#7e3a24', '#a85a36', '#cc8656'],
  dark: ['#121216', '#24242a', '#3a3a42', '#5a5a64', '#86868f'],
  stripe: ['#3a2a0c', '#6e5018', '#a8802a', '#d4a844', '#f0cc70'],
  tyre: ['#0e0c0c', '#1c1818', '#2c2626', '#403838', '#5a5050'],
  plank: ['#24150e', '#462a19', '#6c4427', '#936339', '#b98958'],
  brass: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  feather: ['#1a1210', '#302220', '#4a3430', '#6a4c44', '#8e6c60'],
  skin: ['#3a1a18', '#6a2e28', '#9a4a3c', '#c47058', '#e09c80'],
  bone: ['#544540', '#857263', '#b5a18a', '#dccbb0', '#f4e9d2'],
  glow: GLOW, eye: EYE, sight: RED, lamp: EYE,
};
const B = {};
B.drifter = ['JUNK HOPPER', () => {
  const m = new Mesh();
  m.box([-3.8, -2.2, -2.2], [2.6, 1.6, 2.2], 'plate', 'cab');
  m.box([2.6, -2.0, -1.9], [4.4, 0.6, 1.9], 'plate', 'snout');
  m.box([-1.4, 0.2, 2.25], [1.8, 1.3, 2.35], 'dark', 'window');
  m.box([-3.8, -0.6, -2.25], [2.6, 0.0, 2.25], 'stripe', 'band');
  m.ball([4.5, -0.6, 0], 0.85, 'lamp', 'lamp', { n: 8, m: 4 });
  for (const z of [-1.0, 1.0]) rod(m, [-3.4, 1.6, z], [-4.4, 4.0, z], 0.38, 'dark', 'pipe' + z, 6);
  m.ball([-4.4, 4.0, 1.0], 0.45, 'glow', 'puff', { n: 6, m: 3 });
  m.lathe([[-1.0, 1.0, 1.0, -2.6], [1.0, 1.2, 1.2, -2.6]], 8, 'dark', 'thruster');
  m.ball([0, -3.3, 0], 0.9, 'glow', 'burn', { n: 6, m: 3, squash: [1, 0.5, 1] });
  m.lathe([[2.6, 0.38, 0.38, -2.4], [5.6, 0.34, 0.34, -2.4]], 6, 'dark', 'gun');
  return m;
}];
B.weaver = ['CARRION VULTURE', () => {
  const m = new Mesh();
  m.lathe([[-3.4, 0.6, 0.7], [-1.6, 1.5, 1.6], [1.2, 1.6, 1.6], [2.4, 1.0, 1.0]], 8, 'feather', 'body');
  rod(m, [2.2, 0.4, 0], [3.6, 1.4, 0], 0.5, 'skin', 'neck', 6);
  m.ball([4.1, 1.5, 0], 0.95, 'skin', 'head', { n: 8, m: 4 });
  m.lathe([[4.6, 0.45, 0.4, 1.3], [6.0, 0.05, 0.05, 0.9]], 6, 'bone', 'beak');
  m.ball([4.3, 1.9, 0.7], 0.32, 'eye', 'eye', { n: 6, m: 3 });
  m.lathe([[1.6, 0.9, 0.9, 0.5], [2.4, 1.1, 1.1, 0.5]], 8, 'bone', 'ruff', { caps: false });
  wingPair(m, [1.4, 0.4, 1.4], [-2.2, 0.4, 1.4], [0.2, 0.6, 5.6], [-3.4, 0.6, 5.0], 0.25, 'feather', 'feather', 'wing');
  for (const [x, z] of [[0.0, 5.4], [-1.2, 5.3], [-2.4, 5.1]]) wingPair(m, [x + 0.3, 0.62, z - 0.6], [x - 0.5, 0.62, z - 0.6], [x - 1.2, 0.7, z + 2.2], [x - 1.8, 0.7, z + 1.9], 0.25, 'feather', 'feather', 'tip' + x, 0.1);
  m.plate([-3.2, -0.2, -0.8], [-3.2, 0.2, 0.8], [-5.6, 0.0, 1.6], [-5.6, -0.3, -1.6], [0, 0.3, 0], 'feather', 'tail');
  return m;
}];
B.gunner = ['TANK BARGE', (i = 0) => {
  const m = new Mesh();
  m.box([-6.4, -2.6, -3.4], [5.2, 1.0, 3.4], 'plate', 'hull');
  m.box([5.2, -2.2, -2.8], [6.8, 0.4, 2.8], 'plate', 'prow');
  m.box([-6.6, -3.8, 3.4], [5.6, -2.0, 3.9], 'tyre', 'belt');
  for (const x of [-5.4, -3.0, -0.6, 1.8, 4.2]) m.lathe([[-0.05, 0.8, 0.8, -2.9], [0.05, 0.8, 0.8, -2.9]].map((st) => [st[0] + x, st[1], st[2], st[3]]), 8, 'dark', 'wheel' + x, { cz: 3.95 });
  m.box([-6.4, -1.2, -3.45], [5.2, -0.6, 3.45], 'stripe', 'band');
  m.box([-3.0, 1.0, -2.2], [1.6, 3.2, 2.2], 'plate', 'turret');
  m.ball([-0.6, 3.2, 0], 1.0, 'dark', 'hatch', { n: 8, m: 3, to: Math.PI / 2 });
  for (const z of [-0.9, 0.9]) m.lathe([[1.6 - i * 1.2, 0.5, 0.5, 2.0], [7.0 - i * 1.2, 0.42, 0.42, 2.0]], 6, 'dark', 'cannon' + z, { cz: z });
  for (const z of [-2.2, 2.2]) rod(m, [-5.6, 1.0, z], [-6.2, 4.6, z], 0.45, 'dark', 'stack' + z, 6);
  m.ball([-6.2, 4.7, 2.2], 0.5, 'glow', 'smoke', { n: 6, m: 3 });
  m.ball([6.9, -0.9, 1.6], 0.55, 'lamp', 'lamp', { n: 6, m: 3 });
  return m;
}];
B.seeker = ['DRILL ROCKET', (roll = 0) => {
  const m = new Mesh();
  m.lathe([[-4.4, 1.0, 1.0], [-3.4, 1.4, 1.4], [1.4, 1.4, 1.4]], 8, (r, i) => (i % 2 ? 'stripe' : 'plate'), 'body');
  const drill = new Mesh();
  drill.lathe([[1.4, 1.3, 1.3], [3.0, 0.8, 0.8], [4.8, 0.05, 0.05]], 6, (r, i) => (i % 2 ? 'dark' : 'brass'), 'drill', { pow: 1 });
  m.add(drill, (p) => turn(p, 'x', roll * 2));
  for (let f = 0; f < 3; f++) m.add(new Mesh().plate([-4.4, 1.2, -0.15], [-2.4, 1.2, -0.15], [-3.6, 3.2, -0.15], [-5.0, 3.2, -0.15], [0, 0, 0.3], 'dark', 'fin' + f), (p) => turn(p, 'x', roll + (f * Math.PI * 2) / 3));
  m.ball([-4.6, 0, 0], 0.85, 'glow', 'burn', { n: 6, m: 3 });
  return m;
}];
B.sniper = ['LONG TOM', () => {
  const m = new Mesh();
  m.box([-6.4, -1.6, -2.0], [-0.6, 1.0, 2.0], 'plate', 'sled');
  m.box([-6.4, -0.6, -2.05], [-0.6, -0.1, 2.05], 'stripe', 'band');
  m.lathe([[-1.0, 0.6, 0.6, 0.2], [7.0, 0.45, 0.45, 0.2]], 8, 'dark', 'barrel');
  m.lathe([[6.2, 0.75, 0.75, 0.2], [7.2, 0.75, 0.75, 0.2]], 8, 'brass', 'brake');
  m.box([-3.6, 1.0, -0.5], [-1.0, 1.8, 0.5], 'dark', 'scope');
  m.ball([-0.8, 1.4, 0], 0.48, 'sight', 'sight', { n: 6, m: 3 });
  m.lathe([[-5.4, 0.8, 0.8, -2.2], [-3.4, 0.9, 0.9, -2.2]], 8, 'dark', 'fan');
  m.ball([-4.4, -2.9, 0], 0.7, 'glow', 'burn', { n: 6, m: 3, squash: [1, 0.5, 1] });
  rod(m, [-5.8, 1.0, -1.0], [-6.6, 3.0, -1.0], 0.3, 'dark', 'pipe', 6);
  return m;
}];
B.spinner = ['TURBINE FAN', (spin = 0) => {
  const m = new Mesh();
  const face = (p) => turn(p, 'y', -Math.PI / 2);
  m.add(new Mesh().lathe([[-1.4, 4.6, 4.6], [-0.6, 5.2, 5.2], [1.0, 5.2, 5.2], [1.4, 4.6, 4.6]], 16, (r, i) => (r === 1 ? (i % 2 ? 'stripe' : 'dark') : 'plate'), 'ring', { caps: false, pow: 1 }), face);
  for (let i = 0; i < 6; i++) m.add(new Mesh().plate([0.8, -0.5, 0.2], [0.8, 0.5, 0.2], [4.6, 1.4, -0.2], [4.6, -0.4, -0.2], [0, 0, 0.3], 'dark', 'blade' + i, 'plate'), (p) => turn(p, 'z', spin + (i * Math.PI) / 3));
  m.ball([0, 0, 0.3], 1.3, 'brass', 'hub', { n: 8, m: 4 });
  m.ball([0, 0, 1.2], 0.6, 'glow', 'core', { n: 6, m: 3 });
  return m;
}];
B.turret = ['BUNKER GUN', (open = 0) => {
  const m = new Mesh();
  m.box([-5.4, -3.8, -3.0], [5.4, -1.0, 3.0], 'dark', 'base');
  m.box([-5.4, -2.0, -3.05], [5.4, -1.4, 3.05], 'stripe', 'band');
  m.box([-4.2, -1.0, -2.6], [3.4, 2.0, 2.6], 'plate', 'block');
  m.box([-4.4, 2.0, -2.8], [3.6, 2.5, 2.8], 'dark', 'roof');
  m.box([3.3, -0.5, -1.6], [3.5, 1.4, 1.6], 'tyre', 'slot');
  m.box([3.4, 0.45 + open * 1.0, -1.8], [3.9, 1.45 + open * 1.0, 1.8], 'dark', 'shutter');
  m.box([3.4, -0.55 - open * 1.0, -1.8], [3.9, 0.45 - open * 1.0, 1.8], 'dark', 'shutterLow');
  m.lathe([[1.6 + open * 2.0, 0.5, 0.5, 0.5], [3.6 + open * 2.8, 0.45, 0.45, 0.5]], 6, 'dark', 'gun');
  m.ball([3.2, 0.5, 0], 0.7 + open * 0.3, 'glow', 'core', { n: 6, m: 3 });
  return m;
}];
B.skimmer = ['HOVER BIKE', () => {
  const m = new Mesh();
  m.lathe([[-5.6, 0.7, 1.0, -0.6], [-4.0, 1.2, 1.4, -0.6], [2.4, 1.2, 1.4, -0.6], [5.0, 0.6, 0.8, -0.8]], 8, 'plate', 'body', { pow: 0.6 });
  m.box([-4.0, -0.9, -1.45], [2.4, -0.4, 1.45], 'stripe', 'band');
  m.box([-2.6, 0.6, -0.8], [0.4, 1.3, 0.8], 'tyre', 'seat');
  rod(m, [1.6, 0.6, 0], [2.6, 2.2, 0], 0.22, 'dark', 'fork');
  rod(m, [2.6, 2.2, -1.4], [2.6, 2.2, 1.4], 0.2, 'dark', 'bars');
  m.ball([5.1, -0.6, 0], 0.65, 'lamp', 'lamp', { n: 8, m: 4 });
  for (const z of [-1.4, 1.4]) m.lathe([[-1.0, 0.8, 0.8, -1.9], [1.0, 0.8, 0.8, -1.9]], 8, 'dark', 'pod' + z, { cz: z });
  m.ball([0, -2.6, 0], 0.8, 'glow', 'burn', { n: 6, m: 3, squash: [1.4, 0.4, 1.4] });
  rod(m, [-5.0, 0.4, 0.8], [-6.2, 1.8, 0.8], 0.3, 'dark', 'pipe', 6);
  return m;
}];
B.crawler = ['MORTAR TRACTOR', (step = 0) => {
  const m = new Mesh();
  m.box([-5.2, -1.6, -2.6], [4.8, 1.6, 2.6], 'plate', 'body');
  m.box([-5.2, 0.2, -2.65], [4.8, 0.7, 2.65], 'stripe', 'band');
  for (const s of [-1, 1]) {
    m.lathe([[-5.8, 1.2, 0.6, -2.8], [-5.0, 1.6, 0.6, -2.8], [5.0, 1.6, 0.6, -2.8], [5.8, 1.2, 0.6, -2.8]], 8, 'tyre', 'track' + s, { cz: 3.1 * s, pow: 0.5 });
    for (let j = 0; j < 5; j++) m.lathe([[-0.05, 0.9, 0.9, -2.8], [0.05, 0.9, 0.9, -2.8]].map((st) => [st[0] - 4 + j * 2 + ((step / Math.PI) % 1) * 0.0, st[1], st[2], st[3]]), 6, 'dark', 'wheel' + s + j, { cz: 3.75 * s });
  }
  const tube = new Mesh();
  tube.lathe([[0, 1.1, 1.1], [3.6, 0.95, 0.95]], 8, 'dark', 'tube', { caps: false });
  tube.lathe([[3.0, 1.15, 1.15], [3.6, 1.15, 1.15]], 8, 'stripe', 'lip', { caps: false });
  tube.ball([3.3, 0, 0], 0.7, 'glow', 'bore', { n: 6, m: 3 });
  m.add(tube, (p) => V.add(turn(p, 'z', 0.95), [0.4, 1.6, 0]));
  m.ball([4.9, 0.6, 1.6], 0.5, 'lamp', 'lamp', { n: 6, m: 3 });
  rod(m, [-4.4, 1.6, -1.6], [-4.8, 3.6, -1.6], 0.35, 'dark', 'stack', 6);
  return m;
}];
B.raider = ['SCRAP FIGHTER', () => {
  const m = new Mesh();
  m.box([-4.8, -1.2, -1.3], [3.0, 1.2, 1.3], 'plate', 'body');
  m.lathe([[3.0, 1.1, 1.2], [5.2, 0.4, 0.5]], 4, 'plate', 'nose', { pow: 1 });
  m.box([-0.4, 1.2, -0.9], [2.4, 2.0, 0.9], 'tyre', 'cockpit');
  m.box([-0.2, 1.3, -0.95], [2.2, 1.8, 0.95], 'lamp', 'glass');
  m.plate([0.6, -0.4, 1.3], [-3.2, -0.4, 1.3], [-4.6, -0.1, 5.8], [-2.4, -0.1, 6.2], [0, 0.4, 0], 'dark', 'wingR', 'stripe');
  m.plate([1.0, -0.4, -1.3], [-2.6, -0.4, -1.3], [-3.2, 0.4, -5.2], [-1.0, 0.4, -5.6], [0, 0.4, 0], 'plate', 'wingL', 'stripe');
  m.lathe([[4.4, 0.3, 0.3, -0.8], [6.6, 0.28, 0.28, -0.8]], 6, 'dark', 'gun');
  m.ball([6.7, -0.8, 0], 0.4, 'glow', 'muzzle', { n: 6, m: 3 });
  m.ball([-5.0, 0, 0], 0.8, 'glow', 'burn', { n: 6, m: 3 });
  m.plate([-4.6, 1.2, -0.15], [-2.8, 1.2, -0.15], [-4.0, 3.2, -0.15], [-5.2, 3.2, -0.15], [0, 0, 0.3], 'dark', 'fin', 'stripe');
  return m;
}];

// ======================================================= C: BRASS NOMADS
// Proud desert nomads: crescent brass hulls curling up at both ends,
// ivory domes and cloth, deep indigo banners, hanging amber lanterns,
// geometric star patterns.
const C_MATS = {
  brass: ['#3e2814', '#74491f', '#ad7634', '#d7a656', '#f2d08c'],
  ivory: ['#4e4234', '#857560', '#b9a688', '#e2d2b2', '#faf0d8'],
  indigo: ['#16132a', '#2a2448', '#423a6c', '#625894', '#8e84b8'],
  dark: ['#1c1410', '#342620', '#4e3a30', '#6e5444', '#94765e'],
  fur: ['#3a3026', '#62523e', '#8e7a5c', '#b8a27e', '#dccaa4'],
  wing: ['#1e1a2e', '#36304e', '#544a74', '#7a6e98', '#a69cbc'],
  glow: GLOW, eye: EYE, sight: RED, lamp: GLOW,
};
// A crescent hull: a long body whose ends curl up (a dhow's lines).
function crescent(m, len, h, w, curl, mat, part) {
  const st = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const x = -len / 2 + t * len;
    const k = Math.sin(t * Math.PI);
    st.push([x, Math.max(0.15, h * k), Math.max(0.15, w * (0.35 + 0.65 * k)), curl * (2 * t - 1) ** 2]);
  }
  m.lathe(st, 8, mat, part, { pow: 0.8 });
}
const C = {};
C.drifter = ['LANTERN DHOW', (sw = 0) => {
  const m = new Mesh();
  crescent(m, 9.6, 1.6, 2.2, 1.8, 'brass', 'hull');
  m.ball([0, 0.8, 0], 1.9, 'ivory', 'dome', { n: 10, m: 4, to: Math.PI / 2 });
  m.lathe([[-0.3, 0.6, 0.6, 2.7], [0.3, 0.2, 0.2, 3.4]], 6, 'brass', 'spire');
  m.lathe([[-2.0, 1.25, 2.05, 0.15], [2.0, 1.25, 2.05, 0.15]], 8, 'indigo', 'band', { caps: false });
  rod(m, [4.6, 1.6, 0], [4.6, -0.4, 0], 0.1, 'dark', 'chain');
  m.ball([4.6, -0.9, 0], 0.6, 'lamp', 'lantern', { n: 6, m: 3 });
  m.plate([-4.6, 1.7, 0], [-4.6, 1.2, 0], [-6.4, 1.1 + Math.sin(sw) * 0.3, 0.3], [-6.6, 1.6 + Math.sin(sw) * 0.3, 0.3], [0, 0, 0.1], 'indigo', 'streamer');
  m.lathe([[1.0, 0.36, 0.36, -1.8], [5.2, 0.3, 0.3, -1.8]], 6, 'brass', 'gun');
  return m;
}];
C.weaver = ['DUNE MOTH', (flap = 0) => {
  const m = new Mesh();
  m.lathe([[-3.6, 0.4, 0.5], [-2.0, 1.2, 1.2], [0.8, 1.3, 1.3], [2.4, 1.1, 1.1], [3.2, 0.7, 0.7]], 8, 'fur', 'body');
  for (let b = 0; b < 3; b++) m.lathe([[-2.9 + b, 1.0, 1.0], [-2.6 + b, 1.0, 1.0]], 8, 'indigo', 'stripe' + b, { caps: false });
  m.ball([3.5, 0.3, 0], 1.0, 'fur', 'head', { n: 8, m: 4 });
  for (const s of [-1, 1]) {
    m.ball([4.0, 0.6, 0.65 * s], 0.42, 'eye', 'eye' + s, { n: 6, m: 3 });
    m.plate([3.8, 1.1, 0.3 * s], [4.1, 1.1, 0.3 * s], [5.6, 3.4, 1.4 * s], [5.0, 3.6, 1.2 * s], [0, 0, 0.1], 'fur', 'feeler' + s);
  }
  wingPair(m, [1.8, 0.4, 1.2], [-0.4, 0.4, 1.2], [3.2, 0.6, 6.8], [-1.6, 0.6, 7.6], flap, 'wing', 'indigo', 'fore');
  wingPair(m, [-0.4, 0.3, 1.1], [-2.6, 0.3, 1.1], [-1.8, 0.4, 5.2], [-5.0, 0.4, 4.6], flap - 0.3, 'wing', 'indigo', 'hind');
  for (const s of [-1, 1]) m.ball([0.6, 0.85 + Math.sin(flap) * 2.4 * 0.35, 4.6 * s], 0.6, 'ivory', 'spot' + s, { n: 6, m: 2, squash: [1, 0.2, 1] });
  return m;
}];
C.gunner = ['SULTAN BARGE', (i = 0) => {
  const m = new Mesh();
  crescent(m, 13.4, 2.6, 3.6, 2.6, 'brass', 'hull');
  m.lathe([[-5.0, 2.0, 3.4, 0.3], [4.4, 2.0, 3.4, 0.3]], 10, 'indigo', 'band', { caps: false });
  m.box([-3.4, 1.4, -2.2], [1.6, 3.2, 2.2], 'ivory', 'cabin');
  for (const x of [-2.6, -1.1, 0.4]) m.box([x, 2.0, 2.25], [x + 0.8, 2.9, 2.3], 'lamp', 'win' + x);
  m.ball([-0.9, 3.2, 0], 2.0, 'ivory', 'onion', { n: 10, m: 5, squash: [1, 1.15, 1], to: Math.PI * 0.62 });
  m.lathe([[-0.3, 0.5, 0.5, 5.4], [0.3, 0.1, 0.1, 6.4]].map((s) => [s[0] - 0.9, s[1], s[2], s[3]]), 6, 'brass', 'finial');
  for (const s of [-1, 1]) m.lathe([[0.8 - i * 1.2, 0.62, 0.62, -2.3], [6.8 - i * 1.2, 0.5, 0.5, -2.3]], 6, 'brass', 'gun' + s, { cz: 2.0 * s });
  m.plate([4.8, 3.2, 0], [4.8, 2.4, 0], [3.0, 2.3, 0.4], [3.0, 3.1, 0.4], [0, 0, 0.12], 'indigo', 'pennant');
  rod(m, [4.8, 1.4, 0], [4.8, 3.4, 0], 0.15, 'brass', 'staff');
  m.ball([-6.4, 0.6, 0], 0.6, 'lamp', 'lantern', { n: 6, m: 3 });
  return m;
}];
C.seeker = ['CRESCENT DART', (roll = 0) => {
  const m = new Mesh();
  m.lathe([[-3.6, 0.6, 0.6], [-1.6, 1.0, 1.0], [2.6, 0.8, 0.8], [4.0, 0.2, 0.2]], 6, 'ivory', 'body');
  m.ball([4.1, 0, 0], 0.55, 'lamp', 'nose', { n: 6, m: 3 });
  for (let f = 0; f < 2; f++) {
    const blade = new Mesh();
    const pts = [];
    for (let j = 0; j <= 6; j++) {
      const a = -1.2 + (j / 6) * 2.4;
      pts.push([Math.cos(a) * 3.4 - 2.6, Math.sin(a) * 3.4]);
    }
    for (let j = 0; j < 6; j++) {
      const [x0, y0] = pts[j], [x1, y1] = pts[j + 1];
      blade.plate([x0, y0, -0.12], [x1, y1, -0.12], [x1 * 0.75 - 0.4, y1 * 0.75, -0.12], [x0 * 0.75 - 0.4, y0 * 0.75, -0.12], [0, 0, 0.24], 'brass', 'cres' + f + j);
    }
    m.add(blade, (p) => turn(p, 'x', roll + f * (Math.PI / 2)));
  }
  return m;
}];
C.sniper = ['LONG LANCE', () => {
  const m = new Mesh();
  m.lathe([[-6.4, 0.6, 0.8], [-4.8, 1.3, 1.6], [-1.4, 1.3, 1.6], [0.4, 0.6, 0.8]], 8, 'ivory', 'body');
  m.lathe([[-2.4, 1.35, 1.65], [-1.8, 1.35, 1.65]], 8, 'brass', 'ring', { caps: false });
  m.lathe([[-0.6, 0.42, 0.42, -0.6], [6.4, 0.3, 0.3, -0.6], [7.6, 0.05, 0.05, -0.6]], 8, 'brass', 'lance');
  for (const x of [1.4, 3.4, 5.4]) m.lathe([[x, 0.5, 0.5, -0.6], [x + 0.3, 0.5, 0.5, -0.6]], 8, 'indigo', 'coil' + x);
  m.ball([-1.0, 1.4, 0], 0.55, 'sight', 'gem', { n: 6, m: 3 });
  for (const s of [-1, 1]) m.plate([-6.0, 0.1, 1.2 * s], [-3.4, 0.1, 1.5 * s], [-5.2, 0.8, 4.0 * s], [-6.8, 0.8, 3.8 * s], [0, 0.3, 0], 'ivory', 'fin' + s, 'brass');
  m.plate([-5.8, 1.2, 0], [-4.4, 1.2, 0], [-6.0, 3.2, 0.2], [-6.8, 3.0, 0.2], [0, 0, 0.12], 'indigo', 'banner');
  return m;
}];
C.spinner = ['STAR LANTERN', (spin = 0) => {
  const m = new Mesh();
  m.ball([0, 0, 0], 2.0, 'brass', 'hub', { n: 10, m: 5, squash: [1, 1, 0.7] });
  m.ball([0, 0, 1.0], 1.1, 'lamp', 'core', { n: 8, m: 3 });
  for (let i = 0; i < 8; i++) {
    const p = new Mesh().plate([1.6, -1.0, -0.2], [1.6, 1.0, -0.2], [5.4, 0.1, -0.2], [5.4, -0.1, -0.2], [0, 0, 0.4], i % 2 ? 'ivory' : 'brass', 'point' + i, 'brass');
    p.ball([3.9, 0, 0.3], 0.32, i % 2 ? 'lamp' : 'indigo', 'gem' + i, { n: 6, m: 2 });
    m.add(p, (q) => turn(q, 'z', spin + (i * Math.PI) / 4));
  }
  return m;
}];
C.turret = ['MINARET GUN', (open = 0) => {
  const m = new Mesh();
  m.box([-5.4, -3.8, -3.0], [5.4, -1.2, 3.0], 'ivory', 'base');
  for (let i = 0; i < 5; i++) m.box([-4.6 + i * 2.1, -3.0, 3.0], [-3.6 + i * 2.1, -1.8, 3.1], 'indigo', 'arch' + i);
  m.box([-5.6, -1.2, -3.1], [5.6, -0.7, 3.1], 'brass', 'lip');
  m.ball([0.4, -0.7, 0], 1.8, 'lamp', 'core', { n: 8, m: 4 });
  const bx = -2.8 + open * 3.4;
  m.lathe([[bx, 0.5, 0.5, -0.2], [bx + 4.6, 0.42, 0.42, -0.2]], 6, 'brass', 'barrel');
  // the onion dome splits into two halves that slide apart
  for (const s of [-1, 1]) {
    const half = new Mesh().ball([0, -0.7, 0], 3.4, 'brass', 'dome' + s, { n: 12, m: 6, squash: [1, 1.2, 0.85], from: 0, to: Math.PI / 2 }).only(() => true);
    const keep = new Mesh();
    keep.tris = half.tris.filter((t) => (t[0][0] + t[1][0] + t[2][0]) * s >= 0);
    m.add(keep, (p) => [p[0] + s * open * 2.2, p[1] + open * 0.6 * (s > 0 ? 1 : 0.2), p[2]]);
  }
  m.lathe([[-0.3, 0.5, 0.5, 3.4], [0.3, 0.1, 0.1, 4.4]], 6, 'brass', 'finial');
  return m;
}];
C.skimmer = ['SAND SLED', () => {
  const m = new Mesh();
  crescent(m, 11.2, 1.0, 2.0, 1.6, 'brass', 'hull');
  m.ball([1.2, 0.5, 0], 1.4, 'ivory', 'canopy', { n: 10, m: 4, squash: [1.6, 0.8, 0.9], to: Math.PI / 2 });
  rod(m, [-1.2, 0.6, 0], [-1.2, 3.4, 0], 0.15, 'brass', 'mast');
  m.plate([-1.0, 0.9, 0], [-1.0, 3.2, 0], [-3.2, 2.4, 0.4], [-4.8, 1.2, 0.3], [0, 0, 0.12], 'indigo', 'sail', 'ivory');
  m.ball([5.4, 1.1, 0], 0.5, 'lamp', 'nose', { n: 6, m: 3 });
  m.ball([-5.5, 1.1, 0], 0.55, 'glow', 'burn', { n: 6, m: 3 });
  return m;
}];
C.crawler = ['BRASS SCARAB', (step = 0) => {
  const m = new Mesh();
  m.ball([-0.6, 0.4, 0], 3.6, 'brass', 'shell', { n: 12, m: 5, squash: [1.4, 0.75, 0.9], to: Math.PI / 2 });
  m.box([-5.6, 0.25, -0.15], [4.4, 3.2, 0.15], 'indigo', 'seam');
  m.ball([4.2, 0.0, 0], 1.3, 'ivory', 'head', { n: 8, m: 4, squash: [1, 0.8, 1] });
  m.ball([5.0, 0.2, 0.7], 0.32, 'eye', 'eye', { n: 6, m: 3 });
  const tube = new Mesh();
  tube.lathe([[0, 1.0, 1.0], [3.2, 0.85, 0.85]], 8, 'ivory', 'tube', { caps: false });
  tube.lathe([[2.6, 1.05, 1.05], [3.2, 1.05, 1.05]], 8, 'brass', 'lip', { caps: false });
  tube.ball([2.9, 0, 0], 0.6, 'lamp', 'bore', { n: 6, m: 3 });
  m.add(tube, (p) => V.add(turn(p, 'z', 0.95), [0.0, 2.6, 0]));
  legs(m, [-3.4, 0, 3.0], { step, mat: 'dark', joint: 'brass', knee: 2.2 });
  return m;
}];
C.raider = ['FALCON', () => {
  const m = new Mesh();
  m.lathe([[-5.2, 0.6, 0.8], [-3.6, 1.2, 1.4], [0.8, 1.3, 1.5], [3.8, 0.8, 0.9], [5.4, 0.2, 0.3]], 8, 'ivory', 'body');
  m.ball([1.2, 0.9, 0], 1.1, 'lamp', 'canopy', { n: 10, m: 4, squash: [1.7, 0.8, 0.85], to: Math.PI / 2 });
  for (const s of [-1, 1]) {
    // wings that curve forward then sweep back, like a falcon's
    m.plate([1.4, -0.2, 1.3 * s], [-2.8, -0.2, 1.3 * s], [-3.0, 0.3, 4.4 * s], [0.2, 0.3, 4.2 * s], [0, 0.3, 0], 'brass', 'wIn' + s, 'brass');
    m.plate([0.2, 0.3, 4.2 * s], [-3.0, 0.3, 4.4 * s], [-6.0, 0.6, 6.4 * s], [-4.2, 0.6, 6.8 * s], [0, 0.25, 0], 'brass', 'wOut' + s, 'indigo');
  }
  m.lathe([[3.8, 0.28, 0.28, -0.5], [6.6, 0.25, 0.25, -0.5]], 6, 'brass', 'gun');
  m.ball([6.7, -0.5, 0], 0.4, 'glow', 'muzzle', { n: 6, m: 3 });
  m.plate([-5.0, 0.6, 0], [-3.4, 0.6, 0], [-4.8, 2.8, 0.2], [-5.8, 2.6, 0.2], [0, 0, 0.15], 'indigo', 'tail');
  m.ball([-5.4, 0, 0], 0.7, 'glow', 'burn', { n: 6, m: 3 });
  return m;
}];

// ======================================================= D: SAND BROOD
// The invaders' desert beasts: armoured sand-coloured chitin with
// rust-red plates, glowing amber venom sacs, bone horns and claws. Living
// things (they would burst into dust and ichor, not blood, unless you want
// otherwise).
const D_MATS = {
  chitin: ['#3a2814', '#6a4a26', '#9c7240', '#c89c5e', '#e8c688'],
  shell: ['#2a0e0a', '#521c14', '#7e2e1e', '#a84a30', '#cc7450'],
  belly: ['#3e3022', '#6a5640', '#968062', '#bea888', '#ddcaae'],
  bone: ['#544540', '#857263', '#b5a18a', '#dccbb0', '#f4e9d2'],
  wing: ['#3a3430', '#5e5650', '#867c74', '#aea49a', '#d4ccc2'],
  dark: ['#140c08', '#281812', '#3e281c', '#5a3c2a', '#7c5640'],
  glow: GLOW, eye: ['#cf5136', '#f2864e', '#ffb46a', '#ffd9a0', '#fff1cf'], sight: RED, lamp: GLOW,
};
const D = {};
D.drifter = ['SAND FLEA', (step = 0) => {
  const m = new Mesh();
  m.ball([-0.4, 0.4, 0], 3.2, 'shell', 'shell', { n: 12, m: 6, squash: [1.25, 0.85, 0.85] });
  m.ball([-2.6, 0.0, 0], 1.7, 'glow', 'sac', { n: 8, m: 4, squash: [1, 0.9, 0.9] });
  m.ball([3.2, -0.4, 0], 1.2, 'chitin', 'head', { n: 8, m: 4 });
  m.ball([3.8, 0.0, 0.7], 0.32, 'eye', 'eye', { n: 6, m: 3 });
  m.lathe([[3.8, 0.3, 0.3, -0.9], [5.4, 0.08, 0.08, -1.2]], 6, 'bone', 'proboscis');
  for (let b = 0; b < 3; b++) m.lathe([[-1.8 + b * 1.4, 2.75, 2.75, 0.4], [-1.5 + b * 1.4, 2.75, 2.75, 0.4]], 10, 'chitin', 'ridge' + b, { caps: false });
  legs(m, [-1.4, 0.4, 2.0], { step, mat: 'dark', y: -1.4, zHip: 2.0, knee: 0.4, zKnee: 3.2, yFoot: -3.4, zFoot: 3.4, splay: 1.0, r: 0.22 });
  return m;
}];
D.weaver = ['CARRION WASP', (flap = 0) => {
  const m = new Mesh();
  m.ball([-2.6, -0.4, 0], 1.6, 'chitin', 'abdomen', { n: 10, m: 5, squash: [1.5, 1, 1] });
  for (let b = 0; b < 3; b++) m.lathe([[-3.6 + b * 0.9, 1.3, 1.3, -0.4], [-3.3 + b * 0.9, 1.3, 1.3, -0.4]], 8, 'shell', 'band' + b, { caps: false });
  m.lathe([[-4.8, 0.35, 0.35, -0.9], [-5.8, 0.05, 0.05, -1.3]], 6, 'bone', 'sting');
  m.ball([0.2, 0.2, 0], 1.1, 'shell', 'thorax', { n: 8, m: 4 });
  m.ball([2.0, 0.4, 0], 1.0, 'chitin', 'head', { n: 8, m: 4 });
  for (const s of [-1, 1]) {
    m.ball([2.4, 0.7, 0.55 * s], 0.45, 'eye', 'eye' + s, { n: 6, m: 3 });
    m.tri([2.8, -0.2, 0.3 * s], [3.4, -0.2, 0.3 * s], [3.0, -1.0, 0.1 * s], 'bone', 'mandible' + s);
  }
  wingPair(m, [0.6, 1.0, 0.6], [-0.4, 1.0, 0.6], [-1.4, 1.6, 6.0], [-3.4, 1.4, 5.0], flap * 2, 'wing', 'wing', 'wing', 0.08);
  legs(m, [-0.4, 0.2, 0.8], { step: flap, mat: 'dark', y: -0.6, zHip: 0.6, knee: -1.0, zKnee: 1.6, yFoot: -2.6, zFoot: 1.4, splay: 0.6, r: 0.14 });
  return m;
}];
D.gunner = ['SIEGE BEETLE', (i = 0) => {
  const m = new Mesh();
  m.ball([-1.0, 0.0, 0], 5.0, 'shell', 'shell', { n: 14, m: 7, squash: [1.25, 0.72, 0.8], to: Math.PI * 0.55 });
  m.box([-7.0, 0.0, -0.15], [4.6, 3.8, 0.15], 'dark', 'seam');
  m.ball([-1.0, -0.6, 0], 4.2, 'belly', 'belly', { n: 12, m: 5, squash: [1.3, 0.55, 0.8], from: Math.PI / 2, to: Math.PI });
  m.ball([4.6, -0.4, 0], 2.0, 'chitin', 'head', { n: 10, m: 5, squash: [1, 0.85, 1] });
  m.lathe([[5.6 - i, 0.9, 0.9, 0.6], [8.4 - i, 0.25, 0.25, 2.2]], 8, 'bone', 'horn');
  m.ball([5.4, 0.2, 1.4], 0.4, 'eye', 'eye', { n: 6, m: 3 });
  for (const s of [-1, 1]) m.ball([-3.0, 1.0, 2.9 * s], 1.1, 'glow', 'sac' + s, { n: 8, m: 4 });
  legs(m, [-3.4, 0, 3.0], { step: 0.6, mat: 'dark', y: -1.4, zHip: 2.6, knee: -0.6, zKnee: 4.0, yFoot: -4.6, zFoot: 4.2, splay: 1.4, r: 0.3 });
  return m;
}];
D.seeker = ['SPEAR DRAGONFLY', (roll = 0) => {
  const m = new Mesh();
  m.lathe([[-5.0, 0.3, 0.3], [-3.0, 0.5, 0.5], [0.2, 0.7, 0.7], [1.8, 0.9, 0.9]], 6, (r, i) => (r === 0 && i % 2 ? 'shell' : 'chitin'), 'tail');
  m.ball([2.6, 0.2, 0], 1.0, 'shell', 'thorax', { n: 8, m: 4 });
  m.ball([3.8, 0.3, 0], 0.9, 'eye', 'eyes', { n: 8, m: 4, squash: [0.8, 1, 1.2] });
  const f = Math.sin(roll * 4) * 0.5;
  wingPair(m, [3.0, 0.9, 0.5], [2.2, 0.9, 0.5], [3.2, 1.2 + f, 5.0], [1.6, 1.2 + f, 5.2], 0, 'wing', 'wing', 'fw', 0.06);
  wingPair(m, [2.0, 0.8, 0.5], [1.2, 0.8, 0.5], [1.0, 1.0 - f, 4.6], [-0.6, 1.0 - f, 4.4], 0, 'wing', 'wing', 'hw', 0.06);
  return m;
}];
D.sniper = ['STINGER', () => {
  const m = new Mesh();
  m.ball([-3.4, -0.6, 0], 2.2, 'shell', 'body', { n: 10, m: 5, squash: [1.4, 0.8, 0.9] });
  // the scorpion's tail, arched over its back and aimed forward
  const segs = [[-5.4, 0.2], [-5.6, 2.0], [-4.4, 3.2], [-2.4, 3.6], [-0.2, 3.2]];
  for (let j = 0; j < segs.length - 1; j++) rod(m, [segs[j][0], segs[j][1], 0], [segs[j + 1][0], segs[j + 1][1], 0], 0.65 - j * 0.08, j % 2 ? 'chitin' : 'shell', 'seg' + j, 6);
  m.lathe([[-0.4, 0.6, 0.6, 3.2], [1.6, 0.5, 0.5, 3.0]], 6, 'glow', 'venom');
  m.lathe([[1.6, 0.4, 0.4, 3.0], [7.4, 0.08, 0.08, 2.4]], 6, 'bone', 'barb');
  m.ball([-1.6, -0.1, 0.9], 0.35, 'eye', 'eye', { n: 6, m: 3 });
  for (const s of [-1, 1]) {
    rod(m, [-1.6, -1.0, 1.2 * s], [1.6, -1.2, 1.8 * s], 0.4, 'shell', 'arm' + s, 6);
    m.ball([2.0, -1.2, 1.8 * s], 0.7, 'chitin', 'claw' + s, { n: 6, m: 3, squash: [1.4, 0.8, 0.8] });
  }
  return m;
}];
D.spinner = ['SPORE BURR', (spin = 0) => {
  const m = new Mesh();
  m.ball([0, 0, 0], 2.9, 'chitin', 'pod', { n: 12, m: 6 });
  m.ball([0, 0, 1.6], 1.4, 'glow', 'mouth', { n: 8, m: 3, squash: [1, 1, 0.6] });
  for (let i = 0; i < 8; i++) {
    const a = spin + (i * Math.PI) / 4;
    const sp = new Mesh().lathe([[2.4, 0.7, 0.7], [5.4, 0.05, 0.05]], 6, i % 2 ? 'bone' : 'shell', 'spine' + i, { pow: 1 });
    m.add(sp, (p) => turn(p, 'z', a));
  }
  return m;
}];
D.turret = ['BURROW CLAM', (open = 0) => {
  const m = new Mesh();
  m.box([-5.4, -3.8, -3.0], [5.4, -1.6, 3.0], 'dark', 'mound');
  m.ball([0, -1.8, 0], 3.8, 'belly', 'lowerShell', { n: 12, m: 4, squash: [1.3, 0.5, 0.8], from: Math.PI / 2, to: Math.PI * 0.75 });
  m.ball([0.6, -0.9, 0], 1.6, 'glow', 'core', { n: 8, m: 4 });
  const bx = -2.4 + open * 3.0;
  m.lathe([[bx, 0.55, 0.55, -0.6], [bx + 4.6, 0.25, 0.25, -0.6]], 6, 'bone', 'tongue');
  const hinge = [-4.4, -1.6, 0];
  const lid = (p) => V.add(turn(V.sub(p, hinge), 'z', open * 0.95), hinge);
  const top = new Mesh();
  top.ball([0, -1.6, 0], 3.9, 'shell', 'topShell', { n: 12, m: 5, squash: [1.3, 0.85, 0.8], to: Math.PI / 2 });
  for (let r = 0; r < 3; r++) top.lathe([[-2.0 + r * 1.6, 2.9 - Math.abs(r - 1) * 0.5, 3.0 - Math.abs(r - 1) * 0.4, -1.6], [-1.7 + r * 1.6, 2.9 - Math.abs(r - 1) * 0.5, 3.0 - Math.abs(r - 1) * 0.4, -1.6]], 10, 'chitin', 'rib' + r, { caps: false });
  m.add(top, lid);
  return m;
}];
D.skimmer = ['DUNE LIZARD', (sway = 0) => {
  const m = new Mesh();
  m.lathe([[-5.6, 0.25, 0.4, -0.4], [-3.4, 0.7, 1.2, -0.4], [0.4, 1.1, 1.9, -0.4], [3.2, 0.9, 1.4, -0.4], [4.4, 0.7, 1.0, -0.5], [5.8, 0.3, 0.4, -0.8]], 8, (r, i, up) => (up ? 'chitin' : 'belly'), 'body');
  for (let b = 0; b < 4; b++) m.box([-2.6 + b * 1.4, 0.55, -0.4], [-2.0 + b * 1.4, 1.05, 0.4], 'shell', 'scute' + b);
  for (const s of [-1, 1]) {
    m.ball([4.4, 0.0, 0.8 * s], 0.32, 'eye', 'eye' + s, { n: 6, m: 3 });
    m.plate([-1.6, -0.4, 1.6 * s], [1.6, -0.4, 1.8 * s], [0.4, -0.2, 4.4 * s], [-2.6, -0.2, 4.0 * s], [0, 0.15, 0], 'shell', 'frill' + s, 'chitin');
  }
  m.ball([-4.8, -0.4, 0], 0.4, 'glow', 'tailtip', { n: 6, m: 3 });
  return m;
}];
D.crawler = ['MORTAR SCORPION', (step = 0) => {
  const m = new Mesh();
  m.ball([-0.4, 0.2, 0], 3.6, 'shell', 'body', { n: 12, m: 5, squash: [1.4, 0.6, 0.85] });
  for (let b = 0; b < 3; b++) m.lathe([[-2.6 + b * 1.8, 2.0, 2.95, 0.2], [-2.2 + b * 1.8, 2.0, 2.95, 0.2]], 10, 'chitin', 'band' + b, { caps: false });
  m.ball([4.4, -0.2, 0], 1.3, 'chitin', 'head', { n: 8, m: 4 });
  m.ball([5.0, 0.2, 0.7], 0.32, 'eye', 'eye', { n: 6, m: 3 });
  // its tail curls up and forward over its back: the mortar
  const segs = [[-4.8, 0.6], [-5.6, 2.6], [-4.6, 4.4], [-2.6, 5.2]];
  for (let j = 0; j < segs.length - 1; j++) rod(m, [segs[j][0], segs[j][1], 0], [segs[j + 1][0], segs[j + 1][1], 0], 0.8 - j * 0.08, j % 2 ? 'chitin' : 'shell', 'seg' + j, 6);
  m.ball([-2.2, 5.3, 0], 1.1, 'glow', 'sac', { n: 8, m: 4 });
  legs(m, [-2.4, 0.4, 3.0], { step, mat: 'dark', joint: 'chitin', y: -0.8, knee: 1.4 });
  return m;
}];
D.raider = ['HORNET', () => {
  const m = new Mesh();
  m.ball([-2.4, -0.2, 0], 1.7, 'chitin', 'abdomen', { n: 10, m: 5, squash: [1.6, 0.9, 0.9] });
  for (let b = 0; b < 3; b++) m.lathe([[-3.6 + b * 1.0, 1.45, 1.45, -0.2], [-3.2 + b * 1.0, 1.45, 1.45, -0.2]], 8, 'shell', 'band' + b, { caps: false });
  m.ball([0.6, 0.2, 0], 1.3, 'shell', 'thorax', { n: 8, m: 4 });
  m.ball([2.6, 0.2, 0], 1.1, 'chitin', 'head', { n: 8, m: 4 });
  m.ball([3.1, 0.6, 0.6], 0.5, 'eye', 'eye', { n: 6, m: 3 });
  m.lathe([[3.4, 0.3, 0.3, -0.3], [6.4, 0.05, 0.05, -0.4]], 6, 'bone', 'lance');
  m.ball([6.5, -0.4, 0], 0.35, 'glow', 'drip', { n: 6, m: 3 });
  for (const s of [-1, 1]) m.plate([1.2, 1.0, 0.5 * s], [-0.2, 1.0, 0.5 * s], [-4.6, 1.6, 5.6 * s], [-2.8, 1.6, 6.4 * s], [0, 0.08, 0], 'wing', 'wing' + s, 'shell');
  m.lathe([[-4.6, 0.3, 0.3, -0.6], [-5.8, 0.05, 0.05, -0.9]], 6, 'bone', 'sting');
  return m;
}];

const ORDER = ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner', 'turret', 'skimmer', 'crawler', 'raider'];
export const SETS = {
  B: { name: 'SCRAP CRAWLERS', look: look(B_MATS), models: B },
  C: { name: 'BRASS NOMADS', look: look(C_MATS), models: C },
  D: { name: 'SAND BROOD', look: look(D_MATS), models: D },
};
export { ORDER };
