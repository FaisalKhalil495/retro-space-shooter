// Three designs for Rockjaw in the new look (step 1 of finishing level 1,
// after v0.38.3), for the owner to choose from. Not loaded by the game:
// tools/look/rockjaw-sheet.mjs draws them beside today's Rockjaw.
//
// Every design keeps what the fight depends on: a body about 27 game pixels
// across the middle (radius 27, the circle that hurts is 25), the mouth on
// the front-left opening like today's (a wedge from his middle), the eye
// above it. Built like the game's models: one unit = one game pixel, y up,
// z towards the camera, the mouth towards -x.
import { Mesh, V, turn } from '../../js/model.js';

export const R = 27;
// How deep the mouth is hollowed at a point of the jaws' cut face.
export const bowl = (x, z) => {
  const q = 1 - (x * x + z * z) / (R * R * 0.8);
  const front = Math.min(1, Math.max(0, (R * 0.25 - x) / (R * 0.4)));
  return q > 0 ? R * 0.33 * q * front : 0;
};

// ---- a lumpy ball, split into two jaws ----
function icosphere(detail) {
  const t = (1 + Math.sqrt(5)) / 2;
  let verts = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.norm);
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let d = 0; d < detail; d++) {
    const mid = new Map();
    const midpoint = (a, b) => {
      const key = a < b ? a + ':' + b : b + ':' + a;
      if (!mid.has(key)) {
        verts.push(V.norm(V.mix(verts[a], verts[b], 0.5)));
        mid.set(key, verts.length - 1);
      }
      return mid.get(key);
    };
    const next = [];
    for (const [a, b, c] of faces) {
      const ab = midpoint(a, b);
      const bc = midpoint(b, c);
      const ca = midpoint(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = next;
  }
  return { verts, faces };
}
const hash = (n, seed) => {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const dir = (x, y, z) => V.norm([x, y, z]);

// A smooth wobble over the ball (for lumps and crack lines).
function waves(seed, count, fMin, fMax, amp) {
  const w = [];
  for (let i = 0; i < count; i++) w.push([dir(hash(i * 3, seed) - 0.5, hash(i * 3 + 1, seed) - 0.5, hash(i * 3 + 2, seed) - 0.5), fMin + hash(i + 40, seed) * (fMax - fMin), amp * (0.6 + hash(i + 60, seed) * 0.8), hash(i + 80, seed) * 6]);
  return (v) => w.reduce((s, [d, f, a, ph]) => s + Math.sin(V.dot(v, d) * f + ph) * a, 0);
}

// Builds a creature from a spec:
//   radius(v): distance from the middle for a direction v
//   skin(v, n): material of the face at direction v (n: its index)
//   jaw: half-opening angle (radians) each side of the mouth line
//   extras(m, up, low): adds teeth, eye etc. to the upper / lower jaw meshes
//   (each built shut, then turned about the middle).
function creature({ detail = 5, radius, skin, cut = 'gum', jaw, extras, lower = (p) => p, upper = (p) => p }) {
  const { verts, faces } = icosphere(detail);
  const pos = verts.map((v) => V.mul(v, radius(v)));
  const up = new Mesh();
  const low = new Mesh();
  faces.forEach((f, i) => {
    const c = V.norm(V.add(V.add(verts[f[0]], verts[f[1]]), verts[f[2]]));
    const mat = skin(c, i);
    for (const [mesh, sgn] of [[up, 1], [low, -1]]) {
      const all = f.every((j) => pos[j][1] * sgn < 0);
      // (faces from the other half, pressed flat into the jaw's cut face,
      // and that face hollowed into a mouth: the floor dips, the roof arches)
      const pts = f.map((j) => {
        const [x, y, z] = pos[j];
        if (y * sgn >= 0) return [x, y, z];
        return [x, all ? -sgn * bowl(x, z) : 0, z];
      });
      mesh.tri(pts[0], pts[1], pts[2], all ? cut : mat, all ? 'cut' + (sgn > 0 ? 'U' : 'L') : (sgn > 0 ? 'u' : 'l') + i);
    }
  });
  extras(up, low);
  const m = new Mesh();
  // The far cheek: the back of the mouth you see between the jaws.
  const zc = -R * 0.5;
  const rc = R * 0.82;
  const N = 14;
  for (let i = 0; i < N; i++) {
    const a0 = Math.PI - 0.75 + (1.5 * i) / N;
    const a1 = Math.PI - 0.75 + (1.5 * (i + 1)) / N;
    for (const [r0, r1, mat] of [[0, 0.45, 'thr0'], [0.45, 1, 'thr1']]) {
      const p = (r, a) => [Math.cos(a) * rc * r, Math.sin(a) * rc * r, zc];
      m.quad(p(r0, a0), p(r1, a0), p(r1, a1), p(r0, a1), mat, 'cheek');
    }
  }
  // The jaws bend open at the front; the back of his head stays whole (a
  // rigid turn left a crease across his back where the halves met).
  const bend = (p, a) => {
    const t = Math.min(1, Math.max(0, (R * 0.3 - p[0]) / (R * 0.55)));
    return turn(p, 'z', a * t * t * (3 - 2 * t));
  };
  m.add(up, (p) => upper(bend(p, -jaw)));
  m.add(low, (p) => lower(bend(p, jaw)));
  return m;
}

// A cone (a tooth, a horn, a spike) from `base` along `d`.
function cone(m, base, d, len, rad, mat, part, n = 5) {
  const ax = V.norm(d);
  const u = V.norm(Math.abs(ax[1]) < 0.9 ? V.cross(ax, [0, 1, 0]) : V.cross(ax, [1, 0, 0]));
  const w = V.cross(ax, u);
  const c = new Mesh().lathe([[0, rad, rad], [len * 0.6, rad * 0.55, rad * 0.55], [len, 0.05, 0.05]], n, mat, part);
  m.add(c, (p) => V.add(base, V.add(V.mul(ax, p[0]), V.add(V.mul(u, p[2]), V.mul(w, p[1])))));
}

// Teeth along both jaws' rims (the edge of the cut face) on the front half,
// pointing into the mouth. ang: where round the rim (pi = the tip of the
// mouth, less = towards the camera).
function teeth(up, low, { count, from = 1.75, to = 4.3, len, rad, mat = 'tooth', inset = 0.9, missing = [], lowerLen = len, rimR = (a) => R, lean = 0.25 }) {
  for (let i = 0; i < count; i++) {
    if (missing.includes(i)) continue;
    const a = from + ((to - from) * i) / (count - 1);
    const r = rimR(a) * inset;
    const base = [Math.cos(a) * r, 0, Math.sin(a) * r];
    const inward = V.norm([-Math.cos(a) * lean, 0, -Math.sin(a) * lean]);
    const L = (i % 2 ? 0.75 : 1) * len;
    const LL = (i % 2 ? 1 : 0.75) * lowerLen;
    cone(up, V.add(base, [0, 0.3, 0]), V.add([0, -1, 0], inward), L, rad, mat, 'toothU' + i);
    // (the lower jaw's teeth sit between the upper ones, so they interlock)
    const b = a + (to - from) / (count - 1) / 2;
    const rb = rimR(b) * inset;
    const inwardL = V.norm([-Math.cos(b) * lean, 0, -Math.sin(b) * lean]);
    if (i < count - 1) cone(low, [Math.cos(b) * rb, -0.3, Math.sin(b) * rb], V.add([0, 1, 0], inwardL), LL, rad, mat, 'toothL' + i);
  }
}

// An eye on the ball's surface at direction `at`: a ball half sunk in a
// socket, a slit pupil, a glint. Once shot out: a bloody hole.
function eye(m, at, r, rad, { look = 'eye', pupil = 'pupil', slit = 'v', gone = false }) {
  const p = V.mul(at, r - rad * 0.35);
  if (gone) {
    m.ball(V.mul(at, r - rad * 0.2), rad * 1.05, 'socket', 'socket', { n: 8, m: 5, squash: [1.3, 0.8, 0.6] });
    m.ball(V.mul(at, r + 0.2), rad * 0.55, 'blood', 'sockBlood', { n: 6, m: 3, squash: [1, 0.6, 0.4] });
    return;
  }
  m.ball(p, rad, look, 'eye', { n: 10, m: 6, squash: [1.3, 0.8, 0.8] });
  const front = V.mul(at, r + rad * 0.45);
  if (slit === 'v') m.box(V.add(front, [-0.35, -rad * 0.7, -0.2]), V.add(front, [0.35, rad * 0.7, 0.3]), pupil, 'pupil');
  else if (slit === 'h') m.box(V.add(front, [-rad * 0.9, -0.3, -0.2]), V.add(front, [rad * 0.9, 0.3, 0.3]), pupil, 'pupil');
  m.box(V.add(front, [rad * 0.3, rad * 0.25, 0.4]), V.add(front, [rad * 0.65, rad * 0.55, 0.6]), 'glint', 'glint');
}

// Lava crack lines over the stone (more of them as he's damaged).
function cracked(seed, level) {
  if (!level) return () => 0;
  const a = waves(seed, 3, 2.5, 4.5, 1);
  const b = waves(seed + 7, 3, 3, 5, 1);
  return (v) => {
    const t = Math.abs(a(v));
    const u = Math.abs(b(v));
    if (t < 0.045 || (level > 1 && u < 0.04)) return 2;
    if (t < 0.1 || (level > 1 && u < 0.085)) return 1;
    return 0;
  };
}

const RIM = { light: [0.55, 0.7, 0.45], rim: [0.8, 0.5, -0.33], rimColor: '#ffcf8a', faceted: true, dither: 0.5, floor: 0, base: 0.4, gain: 4.4, ink: '#090a14' };
const flatRamp = (c) => [c, c, c, c, c];
const SHARED = {
  gum: ['#2c0c12', '#4e1519', '#76232a', '#9e3a3a', '#c45a52'],
  tongue: ['#3d1014', '#6a1f24', '#94333a', '#b94b4b', '#d6756c'],
  thr0: flatRamp('#170609'),
  thr1: flatRamp('#3a0f14'),
  tooth: ['#5c5248', '#8f8170', '#c2b39a', '#e3d6bc', '#f8efdc'],
  pupil: flatRamp('#120608'),
  glint: flatRamp('#fff1cf'),
  socket: ['#120407', '#2a080c', '#470f14', '#6a1a1e', '#8a2a2a'],
  blood: ['#2a0709', '#4a0d10', '#6e1518', '#8e2024', '#a8302e'],
  lava: flatRamp('#f2864e'),
  lavaEdge: flatRamp('#a8401f'),
};

// ============================================================ 1 Faithful
// Today's Rockjaw rebuilt as lit stone: grey-mauve rock, craters, a heavy
// brow over a slit red eye, tapering fangs, a raw red throat.
function faithful(mouth, damage) {
  const lump = waves(9137, 7, 1.5, 6, 0.045);
  const eyeAt = dir(-0.42, 0.55, 0.72);
  const browAt = dir(-0.36, 0.72, 0.6);
  const craters = [dir(0.4, 0.3, 0.86), dir(0.15, -0.55, 0.82), dir(0.7, -0.1, 0.7), dir(0.55, 0.65, 0.5), dir(-0.1, -0.85, 0.5)];
  const crack = cracked(31, damage);
  const radius = (v) => {
    let k = 1 + lump(v);
    const b = 1 - V.dot(v, browAt);
    if (b < 0.07) k += (1 - b / 0.07) * 0.13; // the brow
    for (const c of craters) {
      const d = 1 - V.dot(v, c);
      if (d < 0.02) k -= (1 - d / 0.02) * 0.05;
      else if (d < 0.03) k += 0.012;
    }
    const e = 1 - V.dot(v, eyeAt);
    if (e < 0.02) k -= (1 - e / 0.02) * 0.08; // the socket
    if (damage > 1) k -= Math.max(0, 1 - (1 - V.dot(v, dir(0.6, 0.6, 0.5))) / 0.06) ** 2 * 0.12; // a chunk blown off
    return R * k;
  };
  const skin = (v) => {
    const c = crack(v);
    if (c === 2) return 'lava';
    if (c === 1) return 'lavaEdge';
    const b = 1 - V.dot(v, browAt);
    return b < 0.05 && V.dot(v, eyeAt) < 0.985 ? 'brow' : 'rock';
  };
  const jaw = 0.03 + mouth * 0.6;
  return creature({
    radius, skin, jaw,
    extras: (up, low) => {
      teeth(up, low, { count: 7, len: 4.2, rad: 1.05, missing: damage === 0 ? [] : damage === 1 ? [3] : [1, 3, 5] });
      eye(up, eyeAt, radius(eyeAt), 2.3, { gone: damage > 0, slit: 'h' });
      low.ball([-R * 0.32, 1 - bowl(-R * 0.32, -R * 0.08), -R * 0.08], R * 0.3, 'tongue', 'tongue', { n: 12, m: 4, squash: [1.25, 0.22, 0.75], from: 0, to: Math.PI / 2 });
    },
  });
}
const FAITHFUL_LOOK = {
  ...RIM,
  mats: { ...SHARED, rock: ['#1a151c', '#2e2630', '#4a3e45', '#6f5d5f', '#9c8580'], brow: ['#100c12', '#1f1a22', '#332a33', '#4b3e44', '#6a5856'], eye: flatRamp('#d4523c') },
  flat: ['thr0', 'thr1', 'pupil', 'glint', 'lava', 'lavaEdge', 'eye'],
};

// ============================================================ 2 Deep-sea
// An anglerfish of a rock: blue-black basalt, a jutting underbite with long
// glassy needle teeth, a throat glowing like coals, a pale eye, warm glowing
// spots down his flank and a lure hanging from his brow.
function deepSea(mouth, damage) {
  const lump = waves(4411, 7, 1.5, 5, 0.04);
  const eyeAt = dir(-0.3, 0.5, 0.81);
  const crack = cracked(57, damage);
  const spots = [];
  for (let i = 0; i < 9; i++) spots.push(dir(-0.2 + i * 0.12, -0.25 + Math.sin(i * 1.7) * 0.08, 0.9));
  const radius = (v) => {
    let k = 1 + lump(v);
    // a ridge of fins along the back
    const top = V.dot(v, dir(0.25, 1, 0.1));
    if (top > 0.9) k += (top - 0.9) * 0.9 * (0.5 + 0.5 * Math.sin(v[0] * 22));
    const e = 1 - V.dot(v, eyeAt);
    if (e < 0.02) k -= (1 - e / 0.02) * 0.06;
    if (damage > 1) k -= Math.max(0, 1 - (1 - V.dot(v, dir(0.5, 0.55, 0.65))) / 0.07) ** 2 * 0.12;
    return R * k;
  };
  const skin = (v) => {
    const c = crack(v);
    if (c === 2) return 'lava';
    if (c === 1) return 'lavaEdge';
    for (const s of spots) if (1 - V.dot(v, s) < 0.0011) return 'spot';
    return v[1] < -0.35 ? 'belly' : 'rock';
  };
  const jaw = 0.03 + mouth * 0.6;
  return creature({
    radius, skin, jaw, cut: 'gumDeep',
    // the lower jaw juts out past the upper (an underbite)
    lower: (p) => (p[0] < 0 ? [p[0] * (1 + Math.min(1, -p[0] / R) * 0.16), p[1], p[2]] : p),
    extras: (up, low) => {
      teeth(up, low, { count: 11, len: 4.6, rad: 0.55, lowerLen: 6.2, mat: 'needle', missing: damage === 0 ? [] : damage === 1 ? [4] : [2, 4, 7, 9], lean: 0.1 });
      eye(up, eyeAt, radius(eyeAt), 2.0, { look: 'eyeDeep', slit: 'none', gone: damage > 0 });
      // coals in the throat
      low.ball([-R * 0.25, 1 - bowl(-R * 0.25, -R * 0.15), -R * 0.15], R * 0.3, 'ember', 'coals', { n: 10, m: 4, squash: [1.4, 0.35, 0.9], from: 0, to: Math.PI / 2 });
      // the lure: a stalk curling forward from the brow, a glowing bulb
      if (damage < 2) {
        const pts = [[-6, 25.5, 6], [-12, 29.5, 6], [-19, 30, 6], [-25, 27, 6], [-28.5, 22.5, 6]];
        for (let i = 0; i < pts.length - 1; i++) {
          const d = V.sub(pts[i + 1], pts[i]);
          cone(up, pts[i], d, Math.hypot(...d) + 0.6, 1.1 - i * 0.1, 'stalk', 'stalk' + i, 6);
        }
        up.ball([-29, 20.5, 6], 2.4, 'bulb', 'bulb', { n: 10, m: 6 });
      }
    },
  });
}
const DEEP_LOOK = {
  ...RIM,
  mats: {
    ...SHARED,
    rock: ['#0d0f17', '#1a1d2a', '#2c3142', '#465066', '#6f7d96'],
    belly: ['#120f16', '#221b24', '#382b33', '#55414a', '#7a5f66'],
    gumDeep: ['#1c0a10', '#341018', '#521a22', '#73282c', '#94403c'],
    needle: ['#4c5660', '#7f8c96', '#b5c2c8', '#dbe6ea', '#f5fbfc'],
    ember: ['#7a2416', '#b5401f', '#e06a2e', '#f59a4e', '#ffcf8a'],
    eyeDeep: flatRamp('#e8dcc0'),
    spot: flatRamp('#f2b25a'),
    stalk: ['#0d0f17', '#1a1d2a', '#2c3142', '#465066', '#6f7d96'],
    bulb: flatRamp('#ffd28a'),
  },
  flat: ['thr0', 'thr1', 'pupil', 'glint', 'lava', 'lavaEdge', 'eyeDeep', 'spot', 'bulb'],
};

// ============================================================ 3 Armoured
// Rock plates like a shell over a dark molten body, glowing seams between
// them, a row of horns along his back, a long crocodile jaw whose teeth show
// even when it's shut, and an amber reptile eye with a slit.
function armoured(mouth, damage) {
  // plates spread evenly over him (a jittered spiral), about 30 of them
  const seeds = [];
  const NP = 30;
  for (let i = 0; i < NP; i++) {
    const yy = 1 - (2 * (i + 0.5)) / NP;
    const rr = Math.sqrt(1 - yy * yy);
    const th = i * 2.39996 + hash(i, 77) * 0.5;
    seeds.push(dir(Math.cos(th) * rr + (hash(i, 78) - 0.5) * 0.15, yy, Math.sin(th) * rr));
  }
  const eyeAt = dir(-0.5, 0.42, 0.75);
  const lost = damage === 0 ? [] : damage === 1 ? [11, 17] : [8, 11, 14, 17, 21];
  const plateOf = (v) => {
    let best = -2;
    let second = -2;
    let id = 0;
    seeds.forEach((s, i) => {
      const d = V.dot(v, s);
      if (d > best) {
        second = best;
        best = d;
        id = i;
      } else if (d > second) second = d;
    });
    return { id, edge: best - second };
  };
  const radius = (v) => {
    const { id, edge } = plateOf(v);
    let k = 0.95;
    if (edge > 0.022 && !lost.includes(id)) k = 1.0 + Math.min(0.04, (edge - 0.022) * 0.5) + hash(id, 5) * 0.03;
    const e = 1 - V.dot(v, eyeAt);
    if (e < 0.025) k = Math.min(k, 0.97);
    return R * k;
  };
  const skin = (v) => {
    const { id, edge } = plateOf(v);
    if (edge <= 0.022 || lost.includes(id)) return damage > 0 && edge < 0.012 ? 'lava' : 'magma';
    return 'plate';
  };
  const jaw = 0.03 + mouth * 0.6;
  // a longer snout: the front of both jaws stretched forward
  const snout = (p) => (p[0] < -R * 0.2 ? [p[0] + (p[0] + R * 0.2) * 0.13, p[1] * 0.9, p[2]] : p);
  return creature({
    radius, skin, jaw, cut: 'gum', upper: snout, lower: snout,
    extras: (up, low) => {
      // interlocking teeth, long enough to show outside the shut jaw
      teeth(up, low, { count: 8, len: 5.2, rad: 1.1, inset: 0.97, lean: -0.05, missing: damage === 0 ? [] : damage === 1 ? [3] : [1, 3, 6] });
      eye(up, eyeAt, radius(eyeAt), 2.2, { look: 'eyeAmber', slit: 'v', gone: damage > 0 });
      // horns along the back
      if (damage < 2) for (let i = 0; i < 5; i++) {
        const a = 1.15 + i * 0.32;
        const base = [Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92, 2];
        cone(up, base, [Math.cos(a) + 0.5, Math.sin(a), 0], 4.5 - Math.abs(i - 2) * 0.6, 1.5, 'horn', 'horn' + i, 6);
      }
      low.ball([-R * 0.32, 1 - bowl(-R * 0.32, -R * 0.08), -R * 0.08], R * 0.3, 'tongue', 'tongue', { n: 12, m: 4, squash: [1.25, 0.22, 0.75], from: 0, to: Math.PI / 2 });
    },
  });
}
const ARMOUR_LOOK = {
  ...RIM,
  mats: {
    ...SHARED,
    plate: ['#1d1a1c', '#35302f', '#57504a', '#827766', '#b0a088'],
    magma: ['#2a0c08', '#4e1a0e', '#7a2e14', '#a84a1c', '#d9762c'],
    horn: ['#544540', '#857263', '#b5a18a', '#dccbb0', '#f4e9d2'],
    eyeAmber: flatRamp('#f0a640'),
  },
  flat: ['thr0', 'thr1', 'pupil', 'glint', 'lava', 'lavaEdge', 'eyeAmber'],
};

export const DESIGNS = [
  { name: 'FAITHFUL', build: faithful, look: FAITHFUL_LOOK },
  { name: 'DEEP-SEA PREDATOR', build: deepSea, look: DEEP_LOOK },
  { name: 'ARMOURED BEAST', build: armoured, look: ARMOUR_LOOK },
];
// How he's seen: turned a little so his mouth faces you.
export const VIEW_SPIN = [['y', 0.32], ['x', 0.12]];
