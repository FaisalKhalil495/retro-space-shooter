// Frostring's enemies in the new look (level 3's redesign, step 2): the "Ice
// Harvesters", the invaders' mining crews strip-mining the ring, rebuilt as
// lit 3D models (the owner's pick, set A of tools/look/frost-sets.js, over
// three other sets and four fresh ideas): hazard-yellow and black paint,
// drills, saw blades, claws. Built like the others (js/rustmodels.js): one
// unit = one game pixel, nose towards +x, y up. All keep to warm colours:
// the world, and the solid crystals you steer round, are blue.
import { Mesh, turn, V } from './model.js?v=0.55.1';
import { rod } from './rustmodels.js?v=0.55.1';

const TAU = Math.PI * 2;
const GLOW = ['#cf5136', '#f2864e', '#ffb46a', '#ffd9a0', '#fff1cf'];
export const FROST = {
  haz: ['#5a340c', '#a06616', '#e09a2a', '#f8bc48', '#ffe08c'],
  black: ['#0c0c12', '#15151d', '#20202a', '#30303a', '#474752'],
  steel: ['#1c1e28', '#3a3e4c', '#626878', '#949aac', '#ccd2de'],
  dark: ['#12131b', '#262833', '#3c404e', '#5a6070', '#828898'],
  pale: ['#3a3e4c', '#747a8c', '#aab0c0', '#d6dbe6', '#f6f8fc'],
  glass: ['#5a2c10', '#a05a1c', '#e0902e', '#f8c060', '#ffe8b0'],
  ice: ['#2a5f98', '#4d8cc0', '#7db8dc', '#b4dcf0', '#e6f6fd'],
  // the tunnel grub (a living thing)
  shell: ['#4a3a2a', '#8a7258', '#c2aa88', '#e6d6b8', '#fbf2e0'],
  brown: ['#22130c', '#4a2c1a', '#78502e', '#a27846', '#c8a26c'],
  gum: ['#2e0c10', '#5e1a1e', '#94302c', '#bc5444', '#dc8468'],
  maw: ['#140405', '#220808', '#340c0c', '#481212', '#5e1a18'],
  tooth: ['#8a7a5e', '#c2b28e', '#e6d9b8', '#f6eed6', '#fff8e8'],
  // the prism (rose, so it's never mistaken for the ring's own ice)
  gem: ['#5a2338', '#9a3e54', '#d67070', '#f6ac98', '#ffe4d4'],
  glow: GLOW,
  eye: ['#e3a857', '#f2cf8a', '#f6dcae', '#fff1cf', '#fff8e6'],
  sight: ['#7a1414', '#b02020', '#e04030', '#ff7050', '#ff8a6a'],
};
// Frostring's light: a small cold sun, high to the right, with a pale rim.
export const FROST_LOOK = { mats: FROST, light: [0.42, 0.62, 0.66], rim: [0.85, 0.3, -0.45], rimColor: '#e6ecff', flat: ['glow', 'eye', 'sight', 'tooth'], ink: '#080a14', base: 1.15 };

// ---- parts they share ----
// (They're built with the side you see towards +z; a craft turned to face
// left shows its other side, so that's where it's put.)
const seen = (m) => new Mesh().add(m, (p) => [p[0], p[1], -p[2]]);
const burn = (m, x, y, z, r, part = 'burn') => m.ball([x, y, z], r, 'glow', part, { n: 6, m: 3 });
// Something round that turns about its length: `a` and `b` wind round it.
function spiral(m, x0, x1, radius, spin, part, { cy = 0, cz = 0, a = 'pale', b = 'dark', n = 10, turns = 1.6, steps = 1.7 } = {}) {
  const S = Math.max(4, Math.round((x1 - x0) * steps));
  const d = new Mesh();
  d.lathe(Array.from({ length: S + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / S, radius(i / S), radius(i / S)]), n, (q, i) => ((((i / n + (q / S) * turns) * 2) % 1) < 0.5 ? a : b), part, { pow: 1 });
  m.add(d, (p) => V.add(turn(p, 'x', spin), [0, cy, cz]));
}
const drill = (m, x0, x1, r, spin, part, o) => spiral(m, x0, x1, (t) => Math.max(0.05, r * (1 - t)), spin, part, o);
// A blade with teeth, facing you, turning.
function saw(m, [cx, cy, cz], R, teeth, spin, part, { tooth = 1, thick = 0.5, panels = 2 } = {}) {
  const at = (a, r, z) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + z];
  const n = teeth * 2;
  for (const z of [0, thick]) for (let i = 0; i < n; i++) m.quad(at(spin + (i / n) * TAU, R * 0.38, z), at(spin + ((i + 1) / n) * TAU, R * 0.38, z), at(spin + ((i + 1) / n) * TAU, R - tooth, z), at(spin + (i / n) * TAU, R - tooth, z), i % (panels * 2) < panels ? 'steel' : 'pale', part + 'disc');
  for (let i = 0; i < teeth; i++) {
    const a = spin + (i / teeth) * TAU;
    for (const z of [0, thick]) m.tri(at(a, R - tooth, z), at(a + (TAU / teeth) * 0.95, R - tooth, z), at(a + 0.05, R, z), 'pale', part + 'tooth');
  }
}
// A round plate facing you.
function hub(m, [cx, cy, cz], r, mat, part, n = 10) {
  for (let i = 0; i < n; i++) m.tri([cx, cy, cz + 0.2], [cx + Math.cos((i / n) * TAU) * r, cy + Math.sin((i / n) * TAU) * r, cz], [cx + Math.cos(((i + 1) / n) * TAU) * r, cy + Math.sin(((i + 1) / n) * TAU) * r, cz], mat, part);
}
// Slanted hazard stripes on a face towards you.
function stripes(m, x0, x1, y0, y1, z, n, part) {
  const w = (x1 - x0) / n;
  const lean = (y1 - y0) * 0.6;
  const q = (x, y) => [Math.max(x0, Math.min(x1, x)), y, z];
  for (let i = -1; i <= n; i++) m.quad(q(x0 + i * w, y0), q(x0 + (i + 1) * w, y0), q(x0 + (i + 1) * w + lean, y1), q(x0 + i * w + lean, y1), (i + 2) % 2 ? 'black' : 'haz', part);
}
const barrel = (m, x0, x1, r, y, z, part, tip = 'haz') => {
  m.lathe([[x0, r, r, y], [x1, r * 0.88, r * 0.88, y]], 6, 'steel', part, { cz: z });
  m.lathe([[x1 - 0.7, r * 1.3, r * 1.3, y], [x1 + 0.2, r * 1.3, r * 1.3, y]], 6, tip, part + 'tip', { cz: z });
};

// ---- Drill Pod (level 1's pod): a hazard-yellow cabin behind a big drill.
export function drillPod(spin = 0) {
  const m = new Mesh();
  m.lathe([[-4.4, 1.9, 1.9], [-3.6, 2.9, 2.9], [0.8, 3.0, 3.0], [1.7, 2.5, 2.5]], 12, (r) => (r === 1 ? 'haz' : 'dark'), (r) => 'hull' + r, { pow: 0.7 });
  stripes(m, -3.3, 0.7, 1.3, 2.4, 2.75, 4, 'hazTop');
  stripes(m, -3.3, 0.7, -2.5, -1.4, 2.75, 4, 'hazLow');
  m.box([-2.7, -0.95, 2.4], [0.3, 0.95, 3.1], 'black', 'frame');
  m.box([-2.3, -0.5, 3.0], [-0.1, 0.5, 3.2], 'glass', 'window');
  drill(m, 1.6, 6.0, 2.35, spin, 'drill', { turns: 1.5 });
  burn(m, -4.6, 0.95, 0.8, 0.7, 'b1');
  burn(m, -4.6, -0.95, 0.8, 0.7, 'b2');
  return seen(m);
}

// ---- Tunnel Grub (level 1's manta; a living thing): fat plated rings that
// squirm, stubby claws, and a round mouth of teeth turned half towards you.
// bite: 0 shut .. 1 wide open (it's about to spit).
export function tunnelGrub(w = 0, bite = 0) {
  const m = new Mesh();
  const bob = (i) => Math.sin(w - i * 1.0) * (0.25 + i * 0.22);
  const R = [2.9, 3.35, 3.2, 2.75, 2.1, 1.35];
  for (let i = R.length - 1; i >= 0; i--) {
    // (fat soft rings, swelling and shrinking in turn as it squirms along)
    const r = R[i] * (1 + Math.sin(w * 1 - i * 1.0 + 1.2) * 0.06);
    const x = 1.6 - i * 1.4;
    m.ball([x, bob(i), 0], r, i % 2 ? 'brown' : 'shell', 'ring' + i, { n: 14, m: 9, squash: [1.25 / r, 1, 1] });
    if (i > 0 && i < 5) {
      const step = Math.sin(w - i * 1.5) * 0.45;
      m.lathe([[-0.45, 0.6, 0.6], [0.45, 0.6, 0.6]], 6, 'brown', 'claw' + i); // (a stubby foot)
      const f = m.tris.splice(m.tris.length - 24);
      for (const [a, b, c, mt, pn] of f) { const q = (v) => [x + step + v[0], bob(i) - r * 0.93 + v[1], r * 0.45 + v[2]]; m.tri(q(a), q(b), q(c), mt, pn); }
    }
  }
  const head = new Mesh();
  const open = 0.82 + bite * 0.3;
  head.lathe([[-0.6, 2.7, 2.7], [0.6, 2.9, 2.9], [1.5, 2.3 * open + 0.35, 2.3 * open + 0.35]], 14, (r) => (r ? 'gum' : 'brown'), 'lip', { pow: 1, caps: false });
  const ring = (a, r, x) => [x, Math.sin(a) * r, Math.cos(a) * r];
  for (let i = 0; i < 14; i++) head.tri([0.7, 0, 0], ring((i / 14) * TAU, 2.3 * open, 1.35), ring(((i + 1) / 14) * TAU, 2.3 * open, 1.35), 'maw', 'mouth');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    head.tri(ring(a - 0.3, 2.45 * open, 1.75), ring(a + 0.3, 2.45 * open, 1.75), ring(a, 0.95 * open + bite * 0.35, 1.9), 'tooth', 'tooth');
  }
  const nod = bob(0) * 0.8;
  m.add(head, (p) => V.add(turn(turn(p, 'y', -0.8), 'z', Math.sin(w) * 0.1), [2.6, nod, 0.6]));
  for (const [x, y, z, r] of [[0.9, 2.3, 2.3, 0.85], [2.5, 3.0, 1.9, 0.7]]) {
    m.ball([x, y + nod, z], r, 'black', 'bead' + x, { n: 8, m: 5 });
    m.ball([x + 0.2, y + 0.2 + nod, z + r * 0.8], r * 0.42, 'eye', 'eye' + x, { n: 6, m: 3 });
  }
  return seen(m);
}

// ---- Ice Cutter (the gunship): a big saw between twin guns.
export function iceCutter(recoil = 0, spin = 0) {
  const m = new Mesh();
  m.lathe([[-6.4, 1.9, 2.6], [-5.4, 2.9, 3.4], [1.8, 2.9, 3.2], [3.2, 1.6, 2.2]], 8, 'dark', (r) => 'hull' + r, { pow: 0.6 });
  for (const s of [-1, 1]) {
    m.box([-4.8, s > 0 ? 2.4 : -4.8, -2.6], [1.6, s > 0 ? 4.8 : -2.4, 2.6], 'haz', 'pod' + s);
    stripes(m, -4.8, 1.6, s > 0 ? 2.5 : -4.7, s > 0 ? 4.7 : -2.5, 2.7, 5, 'hz' + s);
    barrel(m, 1.4 - recoil, 6.0 - recoil, 0.65, 3.7 * s, 0.6, 'gun' + s);
  }
  m.box([-4.2, -1.0, 3.0], [-0.6, 1.0, 3.5], 'black', 'frame');
  m.box([-3.8, -0.55, 3.4], [-1.0, 0.55, 3.65], 'glass', 'window');
  rod(m, [0.6, 0, 2.6], [4.0, 0, 2.6], 0.8, 'steel', 'arm', 6);
  saw(m, [3.9, 0, 3.0], 3.5, 10, spin, 'saw', { tooth: 1.1, panels: 1 });
  hub(m, [3.9, 0, 3.6], 1.5, 'haz', 'sawhub');
  hub(m, [3.9, 0, 3.9], 0.6, 'black', 'sawbolt', 6);
  burn(m, -6.6, 1.15, 1.2, 0.95, 'b1');
  burn(m, -6.6, -1.15, 1.2, 0.95, 'b2');
  return seen(m);
}

// ---- Rivet Dart (the seeker): wound round with bold hazard stripes, so
// you see it roll.
export function rivetDart(roll = 0) {
  const m = new Mesh();
  spiral(m, -3.6, 2.0, (t) => 1.75 - 0.35 * Math.abs(t - 0.35), roll, 'body', { a: 'haz', b: 'black', turns: 1.25, n: 12 });
  m.lathe([[1.8, 1.65, 1.65], [2.5, 1.45, 1.45]], 10, 'steel', 'collar');
  m.lathe([[-4.4, 1.0, 1.0], [-3.5, 1.5, 1.5]], 10, 'dark', 'jet');
  drill(m, 2.4, 6.0, 1.35, roll * 2, 'drill', { turns: 1.2 });
  for (let f = 0; f < 4; f++) m.add(new Mesh().plate([-4.4, 1.2, -0.2], [-1.4, 1.2, -0.2], [-3.4, 3.7, -0.2], [-5.4, 3.7, -0.2], [0, 0, 0.4], 'pale', 'fin' + f, 'haz'), (p) => turn(p, 'x', roll + (f * TAU) / 4 + 0.4));
  burn(m, -4.7, 0, 0, 0.95);
  return seen(m);
}

// ---- Core Drill (the sniper): a yellow engine block behind a long bright
// drill. spin: the bit turning; hot: its sight lit as it takes aim.
export function coreDrill(spin = 0, hot = 0) {
  const m = new Mesh();
  m.lathe([[-6.8, 1.5, 1.5], [-6.0, 2.5, 2.4], [-2.2, 2.5, 2.4], [-1.5, 1.9, 1.9]], 10, (r) => (r === 1 ? 'haz' : 'dark'), (r) => 'body' + r, { pow: 0.6 });
  stripes(m, -5.7, -2.3, -2.0, -0.5, 2.3, 4, 'hz');
  m.lathe([[-1.7, 1.6, 1.6], [-0.4, 1.6, 1.6], [0.3, 1.2, 1.2]], 8, 'steel', 'chuck', { pow: 0.7 });
  spiral(m, 0.1, 7.4, (t) => (t < 0.72 ? 0.98 : Math.max(0.05, 0.98 * (1 - (t - 0.72) / 0.28))), spin, 'bit', { a: 'pale', b: 'dark', turns: 2.6, n: 8, steps: 2.4 });
  m.box([-4.8, 2.4, -0.7], [-1.8, 3.4, 0.9], 'black', 'scope');
  m.ball([-1.7, 2.9, 0.3], hot ? 0.95 : 0.65, hot ? 'glow' : 'sight', 'sight', { n: 8, m: 4 });
  burn(m, -7.0, 0, 0, 0.95);
  return seen(m);
}

// ---- Saw Disc (the spinner): it whirls round a molten hub.
export function sawDisc(spin = 0) {
  const m = new Mesh();
  saw(m, [0, 0, 0], 5.9, 12, spin, 'saw', { tooth: 1.6, thick: 0.6 });
  for (let i = 0; i < 6; i++) {
    const a = spin + (i / 6) * TAU;
    hub(m, [Math.cos(a) * 3.5, Math.sin(a) * 3.5, 0.7], 0.5, 'black', 'hole' + i, 6);
    const p = (r, q) => [Math.cos(a + q) * r, Math.sin(a + q) * r, 0.95];
    m.quad(p(1.2, 0), p(2.5, 0), p(2.5, 0.55), p(1.2, 0.55), 'haz', 'hz');
    m.quad(p(1.2, 0.55), p(2.5, 0.55), p(2.5, TAU / 6), p(1.2, TAU / 6), 'black', 'hz');
  }
  m.ball([0, 0, 0.9], 1.3, 'glow', 'core', { n: 10, m: 4 });
  return m;
}

// ---- Rime Guard: the crew's gunship, one big lamp for an eye. (Frozen, it
// sits inside a real crystal: rimeIce below.)
export function rimeGuard(recoil = 0) {
  const m = new Mesh();
  m.lathe([[-5.4, 1.3, 2.0], [-4.5, 2.1, 2.6], [1.6, 2.1, 2.5], [3.0, 1.3, 1.8]], 8, 'dark', (r) => 'hull' + r, { pow: 0.6 });
  for (const s of [-1, 1]) {
    m.box([-3.4, s > 0 ? 1.7 : -3.7, -2.2], [1.6, s > 0 ? 3.7 : -1.7, 2.2], 'haz', 'pod' + s);
    stripes(m, -3.4, 1.6, s > 0 ? 1.8 : -3.6, s > 0 ? 3.6 : -1.8, 2.3, 4, 'hz' + s);
    barrel(m, 1.8 - recoil, 6.2 - recoil, 0.6, 1.15 * s, 1.0, 'gun' + s, 'pale');
  }
  hub(m, [-0.7, 0, 2.6], 1.75, 'black', 'rim', 10);
  m.ball([-0.7, 0, 2.7], 1.3, 'glass', 'eye', { n: 10, m: 5, squash: [1, 1, 0.5] });
  m.ball([-0.4, 0.35, 3.3], 0.4, 'glow', 'glint', { n: 6, m: 3 });
  burn(m, -5.6, 0, 1.0, 1.05);
  return seen(m);
}

// ---- Ore Hauler (the Cryo Layer): a barge heaped with broken ice, a mine
// in its claws, or letting go of it; coming: the next one on its way down
// out of the hull, the claws closing round it.
export function oreHauler(holding = 1, coming = 0) {
  const m = new Mesh();
  m.box([-6.8, 0.6, -2.4], [3.4, 2.6, 2.4], 'haz', 'bed');
  stripes(m, -6.8, 3.4, 0.7, 2.5, 2.5, 8, 'hz');
  m.box([-7.0, 2.5, -2.6], [3.6, 3.1, 2.6], 'dark', 'rail');
  for (const [x, h, w, z] of [[-5.2, 1.7, 1.3, 0.4], [-3.2, 2.3, 1.5, 0.2], [-1.0, 1.9, 1.4, 0.5], [1.2, 2.2, 1.3, 0.1]]) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + x, b = ((i + 1) / 5) * TAU + x;
      m.tri([x + Math.cos(a) * w, 3.0, z + Math.sin(a) * w], [x + Math.cos(b) * w, 3.0, z + Math.sin(b) * w], [x + 0.4, 3.0 + h, z], 'ice', 'ore' + x + i);
    }
  }
  m.box([-7.0, -0.2, -1.6], [3.2, 0.7, 1.6], 'dark', 'keel');
  m.lathe([[3.4, 2.0, 2.3, 1.7], [5.8, 1.6, 1.9, 1.5], [7.4, 0.7, 1.0, 1.1]], 8, 'steel', 'cab', { pow: 0.6 });
  m.box([4.6, 1.6, 1.6], [6.5, 2.6, 2.15], 'glass', 'glass');
  m.lathe([[-8.4, 1.0, 1.0, 1.4], [-6.8, 1.3, 1.3, 1.4]], 8, 'steel', 'jet');
  burn(m, -8.5, 1.4, 0, 0.95);
  const out = holding ? 0 : coming ? 0.55 : 1.1;
  for (const s of [-1, 1]) {
    const x = s * 1.5;
    rod(m, [x, 0.2, 1.2], [x + s * (1.0 + out), -1.8, 1.2], 0.42, 'haz', 'claw' + s, 5);
    rod(m, [x + s * (1.0 + out), -1.8, 1.2], [x + s * (0.1 + out * 1.3), -3.7, 1.2], 0.36, 'pale', 'hook' + s, 5);
  }
  if (holding) m.add(frostMine(0), (p) => [p[0] * 0.85, p[1] * 0.85 - 2.7, p[2] * 0.85]);
  else if (coming) m.add(frostMine(0), (p) => [p[0] * 0.7, p[1] * 0.7 - 1.2, p[2] * 0.7 - 1.4]);
  return seen(m);
}

// ---- Frost Mine: a horned steel ball, its light burning once it's armed.
export function frostMine(armed = 0, spin = 0) {
  const m = new Mesh();
  m.ball([0, 0, 0], 2.2, armed ? 'sight' : 'steel', 'ball', { n: 12, m: 8 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2 + spin;
    m.tri([Math.cos(a - 0.24) * 2.0, Math.sin(a - 0.24) * 2.0, 0.4], [Math.cos(a + 0.24) * 2.0, Math.sin(a + 0.24) * 2.0, 0.4], [Math.cos(a) * 3.5, Math.sin(a) * 3.5, 0.2], 'haz', 'horn' + i);
  }
  hub(m, [0, 0, 2.05], 1.35, 'black', 'socket', 8);
  m.ball([0, 0, 2.2], armed ? 1.15 : 0.7, 'glow', 'fuse', { n: 8, m: 4 });
  return m;
}

// ---- Prism: a rose crystal clamped in a hazard band; half: one of the two
// shards it snaps into (side 1 the top one, -1 the lower).
export function prism(spin = 0, side = 0) {
  const m = new Mesh();
  const n = 6;
  const w = side ? 2.4 : 4.0, h = side ? 3.6 : 5.2;
  const ring = (i) => { const a = spin + (i / n) * TAU; return [Math.cos(a) * w, 0, Math.sin(a) * w]; };
  for (let i = 0; i < n; i++) {
    if (side >= 0) m.tri(ring(i), ring(i + 1), [0, h, 0], 'gem', 'top' + i);
    if (side <= 0) m.tri(ring(i), ring(i + 1), [0, -h, 0], 'gem', 'low' + i);
    if (side) m.tri(ring(i), ring(i + 1), [0.4, -h * 0.35 * side, 0], 'gem', 'cut' + i);
  }
  if (!side) {
    for (let i = 0; i < 12; i++) {
      const p = (j, y) => { const a = spin + (j / 12) * TAU; return [Math.cos(a) * 4.2, y, Math.sin(a) * 4.2]; };
      m.quad(p(i, -0.6), p(i + 1, -0.6), p(i + 1, 0.6), p(i, 0.6), i % 2 ? 'haz' : 'black', 'band');
    }
  }
  m.ball([0, side * 0.5, side ? 1.8 : 4.1], side ? 0.42 : 0.95, 'glow', 'core', { n: 8, m: 4 });
  return m;
}

// A splinter of a broken Prism.
export function gemBit(long = 2.4) {
  const m = new Mesh();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU, b = ((i + 1) / 5) * TAU;
    const p = (q) => [0.3, Math.cos(q) * 0.95, Math.sin(q) * 0.95];
    m.tri(p(a), p(b), [long, 0, 0], 'gem', 'tip');
    m.tri(p(a), p(b), [-long * 0.65, 0, 0], 'gem', 'tail');
  }
  return m;
}

// The bits each one breaks into (each tumbles away on its own).
export const FROST_WRECKS = {
  drifter_frost: () => [drillPod(0.4).only((p) => p === 'drill'), drillPod(0).only((p) => p !== 'drill')],
  weaver_frost: () => [tunnelGrub(0.6, 1).only((p) => /lip|mouth|tooth|eye|bead/.test(p)), tunnelGrub(0.6).only((p) => /[012]$/.test(p) && /ring|claw/.test(p)), tunnelGrub(0.6).only((p) => /[345]$/.test(p) && /ring|claw/.test(p))],
  gunner_frost: () => [iceCutter(0, 0).only((p) => /^saw/.test(p)), iceCutter(0, 0).only((p) => /^(pod|hz|gun)1/.test(p)), iceCutter(0, 0).only((p) => !/^saw|^(pod|hz|gun)1/.test(p))],
  seeker_frost: () => [rivetDart(0.3)],
  sniper_frost: () => [coreDrill(0.3).only((p) => /bit|chuck/.test(p)), coreDrill(0).only((p) => !/bit|chuck/.test(p))],
  spinner_frost: () => [sawDisc(0)],
  rimeGuard: () => [rimeGuard(0).only((p) => /^(pod|hz)1/.test(p)), rimeGuard(0).only((p) => /^(pod|hz)-1/.test(p)), rimeGuard(0).only((p) => !/^(pod|hz)/.test(p))],
  cryoLayer: () => [oreHauler(0).only((p) => /cab|glass/.test(p)), oreHauler(0).only((p) => !/cab|glass|ore/.test(p))],
};
