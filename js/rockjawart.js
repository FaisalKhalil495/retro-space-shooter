import { Mesh, V, turn, renderSteps } from './model.js?v=0.43.0';

// ROCKJAW in the new look (the owner's pick "1 Faithful" of three designs,
// after v0.38.3): today's Rockjaw rebuilt as lit stone. Grey-mauve rock,
// craters, a heavy brow over a slit red eye, tapering fangs and a raw red
// throat; lava cracks open up as he's hurt, teeth go missing and his eye is
// shot out. The same size as ever (radius 27; the circle that hurts is 25)
// and his mouth opens the same way, as a wedge from his middle, so the
// fight is unchanged.
//
// He's a 3D model like the new look's enemies: one unit = one game pixel,
// y up, z towards the camera, his mouth towards -x. His pictures are big
// (one takes about a third of a second to paint on a phone), so they're
// painted a slice at a time, a few milliseconds a frame, during the level
// (paintRockjaw), never all at once as he arrives. What isn't painted yet
// is never painted on the spot: the nearest picture that is ready is used.
// tools/look/rockjaw-designs.js keeps the other two designs.

export const R = 27;
export const SIZE = 70; // his pictures, in game pixels (his old ones were 75)
export const JAW_STEPS = 8; // mouth positions, shut (0) to wide open (7)
export const ROLL_STEPS = 16;
export const HALF_STEPS = 8;
// How he's seen: turned a little so his mouth faces you.
export const VIEW_SPIN = [['y', 0.32], ['x', 0.12]];

// How deep the mouth is hollowed at a point of the jaws' cut face.
export const bowl = (x, z) => {
  const q = 1 - (x * x + z * z) / (R * R * 0.8);
  const front = Math.min(1, Math.max(0, (R * 0.25 - x) / (R * 0.4)));
  return q > 0 ? R * 0.33 * q * front : 0;
};

// ---- building blocks (shared with the design sheet's other designs) ----
export function icosphere(detail) {
  const g = icosphereSteps(detail);
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}
export function* icosphereSteps(detail) {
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
    for (let n = 0; n < faces.length; n++) {
      if (n % 600 === 599) yield;
      const [a, b, c] = faces[n];
      const ab = midpoint(a, b);
      const bc = midpoint(b, c);
      const ca = midpoint(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = next;
  }
  return { verts, faces };
}
export const hash = (n, seed) => {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const dir = (x, y, z) => V.norm([x, y, z]);

// A smooth wobble over the ball (for lumps and crack lines).
export function waves(seed, count, fMin, fMax, amp) {
  const w = [];
  for (let i = 0; i < count; i++) w.push([dir(hash(i * 3, seed) - 0.5, hash(i * 3 + 1, seed) - 0.5, hash(i * 3 + 2, seed) - 0.5), fMin + hash(i + 40, seed) * (fMax - fMin), amp * (0.6 + hash(i + 60, seed) * 0.8), hash(i + 80, seed) * 6]);
  return (v) => w.reduce((s, [d, f, a, ph]) => s + Math.sin(V.dot(v, d) * f + ph) * a, 0);
}

// The jaws bend open at the front; the back of his head stays whole.
export const bend = (p, a) => {
  const t = Math.min(1, Math.max(0, (R * 0.3 - p[0]) / (R * 0.55)));
  return turn(p, 'z', a * t * t * (3 - 2 * t));
};
export const jawAngle = (mouth) => 0.03 + mouth * 0.6;

// The two jaws of a lumpy ball, built shut (a generator: it pauses now and
// then so it can be built a slice at a time):
//   radius(v): distance from the middle for a direction v
//   skin(v, n): material of the face at direction v (n: its index)
//   extras(up, low): adds teeth, an eye etc. to the upper / lower jaw
// Faces of the body are wound facing outwards, so the painter can skip the
// ones turned away from you.
export function* jawsSteps({ detail = 5, radius, skin, cut = 'gum', extras }) {
  const { verts, faces } = yield* icosphereSteps(detail);
  const pos = [];
  for (let i = 0; i < verts.length; i++) {
    if (i % 1200 === 1199) yield;
    pos.push(V.mul(verts[i], radius(verts[i])));
  }
  const up = new Mesh();
  const low = new Mesh();
  for (let i = 0; i < faces.length; i++) {
    if (i % 350 === 349) yield;
    let f = faces[i];
    const c = V.norm(V.add(V.add(verts[f[0]], verts[f[1]]), verts[f[2]]));
    if (V.dot(V.cross(V.sub(verts[f[1]], verts[f[0]]), V.sub(verts[f[2]], verts[f[0]])), c) < 0) f = [f[0], f[2], f[1]];
    const mat = skin(c, i);
    for (const [mesh, sgn] of [[up, 1], [low, -1]]) {
      const all = f.every((j) => pos[j][1] * sgn < 0);
      const none = f.every((j) => pos[j][1] * sgn >= 0);
      // (faces from the other half, pressed into the jaw's cut face: the
      // inside of the mouth)
      const pts = f.map((j) => {
        const [x, y, z] = pos[j];
        if (y * sgn >= 0) return [x, y, z];
        return [x, all ? -sgn * bowl(x, z) : 0, z];
      });
      // (the back of a cut face is always hidden inside him)
      if (all && pts[0][0] > R * 0.4 && pts[1][0] > R * 0.4 && pts[2][0] > R * 0.4) continue;
      mesh.tris.push([pts[0], pts[1], pts[2], all ? cut : mat, all ? 'cut' + (sgn > 0 ? 'U' : 'L') : (sgn > 0 ? 'u' : 'l') + i, all || none ? 1 : 0]);
    }
  }
  yield;
  extras(up, low);
  yield;
  return { up, low };
}

// The far cheek: the back of the mouth you see between the jaws.
export function cheek() {
  const m = new Mesh();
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
  return m;
}

// A cone (a tooth, a horn, a spike) from `base` along `d`.
export function cone(m, base, d, len, rad, mat, part, n = 5) {
  const ax = V.norm(d);
  const u = V.norm(Math.abs(ax[1]) < 0.9 ? V.cross(ax, [0, 1, 0]) : V.cross(ax, [1, 0, 0]));
  const w = V.cross(ax, u);
  const c = new Mesh().lathe([[0, rad, rad], [len * 0.6, rad * 0.55, rad * 0.55], [len, 0.05, 0.05]], n, mat, part);
  m.add(c, (p) => V.add(base, V.add(V.mul(ax, p[0]), V.add(V.mul(u, p[2]), V.mul(w, p[1])))));
}

// Teeth along both jaws' rims (the edge of the cut face), pointing into the
// mouth; the lower ones sit between the upper ones, so they interlock.
export function teeth(up, low, { count, from = 1.75, to = 4.3, len, rad, mat = 'tooth', inset = 0.9, missing = [], lowerLen = len, rimR = () => R, lean = 0.25 }) {
  for (let i = 0; i < count; i++) {
    if (missing.includes(i)) continue;
    const a = from + ((to - from) * i) / (count - 1);
    const r = rimR(a) * inset;
    const base = [Math.cos(a) * r, 0, Math.sin(a) * r];
    const inward = V.norm([-Math.cos(a) * lean, 0, -Math.sin(a) * lean]);
    const L = (i % 2 ? 0.75 : 1) * len;
    const LL = (i % 2 ? 1 : 0.75) * lowerLen;
    cone(up, V.add(base, [0, 0.3, 0]), V.add([0, -1, 0], inward), L, rad, mat, 'toothU' + i);
    const b = a + (to - from) / (count - 1) / 2;
    const rb = rimR(b) * inset;
    const inwardL = V.norm([-Math.cos(b) * lean, 0, -Math.sin(b) * lean]);
    if (i < count - 1) cone(low, [Math.cos(b) * rb, -0.3, Math.sin(b) * rb], V.add([0, 1, 0], inwardL), LL, rad, mat, 'toothL' + i);
  }
}

// An eye on the ball's surface at direction `at`: a ball half sunk in a
// socket (its pupil and glint are drawn live, so it can follow you; the
// design sheet adds them to the model: `pupils`). Once shot out: a bloody
// hole.
export function eye(m, at, r, rad, { look = 'eye', pupil = 'pupil', slit = 'v', gone = false, pupils = true }) {
  const p = V.mul(at, r - rad * 0.35);
  if (gone) {
    m.ball(V.mul(at, r - rad * 0.2), rad * 1.05, 'socket', 'socket', { n: 8, m: 5, squash: [1.3, 0.8, 0.6] });
    m.ball(V.mul(at, r + 0.2), rad * 0.55, 'blood', 'sockBlood', { n: 6, m: 3, squash: [1, 0.6, 0.4] });
    return;
  }
  m.ball(p, rad, look, 'eye', { n: 10, m: 6, squash: [1.3, 0.8, 0.8] });
  if (!pupils) return;
  const front = V.mul(at, r + rad * 0.45);
  if (slit === 'v') m.box(V.add(front, [-0.35, -rad * 0.7, -0.2]), V.add(front, [0.35, rad * 0.7, 0.3]), pupil, 'pupil');
  else if (slit === 'h') m.box(V.add(front, [-rad * 0.9, -0.3, -0.2]), V.add(front, [rad * 0.9, 0.3, 0.3]), pupil, 'pupil');
  m.box(V.add(front, [rad * 0.3, rad * 0.25, 0.4]), V.add(front, [rad * 0.65, rad * 0.55, 0.6]), 'glint', 'glint');
}

// Lava crack lines over the stone (more of them as he's damaged).
export function cracked(seed, level) {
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

export const RIM = { light: [0.55, 0.7, 0.45], rim: [0.8, 0.5, -0.33], rimColor: '#ffcf8a', faceted: true, dither: 0.5, floor: 0, base: 0.4, gain: 4.4, ink: '#090a14' };
export const flatRamp = (c) => [c, c, c, c, c];
export const SHARED = {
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

// ---- Rockjaw himself ----
const EYE_AT = dir(-0.42, 0.55, 0.72);
const BROW_AT = dir(-0.36, 0.72, 0.6);
const EYE_RAD = 2.3;
const CRATERS = [dir(0.4, 0.3, 0.86), dir(0.15, -0.55, 0.82), dir(0.7, -0.1, 0.7), dir(0.55, 0.65, 0.5), dir(-0.1, -0.85, 0.5)];
const lump = waves(9137, 7, 1.5, 6, 0.045);
const radiusOf = (damage) => (v) => {
  let k = 1 + lump(v);
  const b = 1 - V.dot(v, BROW_AT);
  if (b < 0.07) k += (1 - b / 0.07) * 0.13; // the brow
  for (const c of CRATERS) {
    const d = 1 - V.dot(v, c);
    if (d < 0.02) k -= (1 - d / 0.02) * 0.05;
    else if (d < 0.03) k += 0.012;
  }
  const e = 1 - V.dot(v, EYE_AT);
  if (e < 0.02) k -= (1 - e / 0.02) * 0.08; // the socket
  if (damage > 1) k -= Math.max(0, 1 - (1 - V.dot(v, dir(0.6, 0.6, 0.5))) / 0.06) ** 2 * 0.12; // a chunk blown off
  return R * k;
};
const skinOf = (damage) => {
  const crack = cracked(31, damage);
  return (v) => {
    const c = crack(v);
    if (c === 2) return 'lava';
    if (c === 1) return 'lavaEdge';
    const b = 1 - V.dot(v, BROW_AT);
    return b < 0.05 && V.dot(v, EYE_AT) < 0.985 ? 'brow' : 'rock';
  };
};
// His jaws at a damage stage (0 healthy, 1 cracked, 2 wrecked), built shut.
// pupils: put the eye's pupil and glint in the model (the design sheet);
// the game draws them live instead.
export function* rockjawJaws(damage, pupils = false) {
  const radius = radiusOf(damage);
  return yield* jawsSteps({
    radius, skin: skinOf(damage),
    extras: (up, low) => {
      teeth(up, low, { count: 7, len: 4.2, rad: 1.05, missing: damage === 0 ? [] : damage === 1 ? [3] : [1, 3, 5] });
      eye(up, EYE_AT, radius(EYE_AT), EYE_RAD, { gone: damage > 0, slit: 'h', pupils });
      low.ball([-R * 0.32, 1 - bowl(-R * 0.32, -R * 0.08), -R * 0.08], R * 0.3, 'tongue', 'tongue', { n: 12, m: 4, squash: [1.25, 0.22, 0.75], from: 0, to: Math.PI / 2 });
    },
  });
}
// The whole of him with his mouth open by `mouth` (0..1).
export function* rockjawMesh(jaws, mouth, part = 'both') {
  const a = jawAngle(mouth);
  const m = part === 'both' ? cheek() : new Mesh();
  let n = 0;
  for (const [mesh, sgn] of [[jaws.up, -1], [jaws.low, 1]]) {
    if (part === 'up' && sgn > 0) continue;
    if (part === 'low' && sgn < 0) continue;
    for (const [p0, p1, p2, mat, name, out] of mesh.tris) {
      if (++n % 900 === 0) yield;
      m.tris.push([bend(p0, sgn * a), bend(p1, sgn * a), bend(p2, sgn * a), mat, name, out]);
    }
  }
  return m;
}
export const LOOK = {
  ...RIM,
  mats: { ...SHARED, rock: ['#1a151c', '#2e2630', '#4a3e45', '#6f5d5f', '#9c8580'], brow: ['#100c12', '#1f1a22', '#332a33', '#4b3e44', '#6a5856'], eye: flatRamp('#d4523c') },
  flat: ['thr0', 'thr1', 'pupil', 'glint', 'lava', 'lavaEdge', 'eye'],
};

// Where a point of him lands in his picture (from its middle, game pixels,
// y down), as he's seen.
const project = (p, spin = VIEW_SPIN) => {
  let q = p;
  for (const [axis, ang] of spin) q = turn(q, axis, ang);
  return { x: q[0], y: -q[1], z: q[2] };
};
// His eye in his picture with his mouth open by `mouth` (it rides on his
// upper jaw), and how big it is.
const EYE_FRONT = V.mul(EYE_AT, radiusOf(0)(EYE_AT) + EYE_RAD * 0.45);
export function eyeSpot(mouth) {
  const p = project(bend(EYE_FRONT, -jawAngle(mouth)));
  return { x: p.x, y: p.y, r: EYE_RAD };
}
// Glowing spots along his lava cracks (for the light that pulses on them),
// on the back of his head, where the jaws don't move.
const crackSpots = [null, null, null];
export function cracksAt(damage) {
  if (!damage) return [];
  if (crackSpots[damage]) return crackSpots[damage];
  const skin = skinOf(damage);
  const radius = radiusOf(damage);
  const out = [];
  const { verts } = icosphere(4);
  for (const v of verts) {
    if (skin(v) === 'rock' || skin(v) === 'brow' || v[0] < 0.2) continue;
    const p = project(V.mul(v, radius(v)));
    if (p.z < R * 0.45) continue;
    if (out.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 7)) continue;
    out.push({ x: p.x, y: p.y });
  }
  return (crackSpots[damage] = out.slice(0, 9));
}

// ---- his pictures, painted a slice at a time ----
// Each set holds pictures as they're finished; get(i) is null until then.
class Pending {
  constructor(n) {
    this.length = n;
    this.pics = new Array(n).fill(null);
  }

  get(i) {
    return this.pics[i];
  }

  ready() {
    return this.pics.every(Boolean);
  }
}

const sets = new Map(); // fineness -> his pictures and the work still to do
export function rockjawArt(k) {
  let s = sets.get(k);
  if (s) return s;
  s = {
    jaws: [0, 1, 2].map(() => new Pending(JAW_STEPS)), // [damage][mouth step]
    roll: new Pending(ROLL_STEPS), // wrecked, mouth shut, turning round
    halves: [new Pending(HALF_STEPS), new Pending(HALF_STEPS)], // his death: upper, lower
    jobs: null,
    job: null,
  };
  s.jobs = makeJobs(s, k);
  sets.set(k, s);
  return s;
}
const mid = SIZE / 2;
const view = (k, spin, extra = {}) => ({ w: SIZE, h: SIZE, k, scale: 1, cx: mid, cy: mid, spin, flip: false, ...extra });
// The work, in the order he needs it: his healthy face (shut first, then
// opening), then cracked, then wrecked, the halves he splits into and his
// roll. Each stage's jaws are built once and dropped when that stage's
// pictures are done (they take a lot of memory).
function* makeJobs(s, k) {
  for (let damage = 0; damage < 3; damage++) {
    const jaws = yield* rockjawJaws(damage);
    // (shut and wide open first, then the steps between: the nearest
    // ready picture stands in for the rest meanwhile)
    for (const i of [0, 7, 4, 2, 6, 1, 3, 5]) {
      const mesh = yield* rockjawMesh(jaws, i / (JAW_STEPS - 1));
      s.jaws[damage].pics[i] = yield* renderSteps(mesh, view(k, VIEW_SPIN), LOOK);
    }
    if (damage < 2) continue;
    for (const [h, part] of [[0, 'up'], [1, 'low']]) {
      const half = yield* rockjawMesh(jaws, 0.45, part);
      // (each half turns about its own middle)
      let c = [0, 0, 0];
      half.tris.forEach((t, n) => {
        c = V.add(c, V.mul(V.add(V.add(t[0], t[1]), t[2]), 1 / 3));
      });
      yield;
      c = V.mul(c, 1 / Math.max(1, half.tris.length));
      const centred = new Mesh();
      for (let n = 0; n < half.tris.length; n++) {
        if (n % 3000 === 2999) yield;
        const [a, b, cc, mat, name, out] = half.tris[n];
        centred.tris.push([V.sub(a, c), V.sub(b, c), V.sub(cc, c), mat, name, out]);
      }
      for (let i = 0; i < HALF_STEPS; i++) {
        s.halves[h].pics[i] = yield* renderSteps(centred, view(k, [['z', (i / HALF_STEPS) * Math.PI * 2], ...VIEW_SPIN], { noFlash: true }), LOOK);
      }
    }
    // (last: until it's ready his shut picture is turned instead)
    const shut = yield* rockjawMesh(jaws, 0);
    for (let i = 0; i < ROLL_STEPS; i++) {
      s.roll.pics[i] = yield* renderSteps(shut, view(k, [['z', (i / ROLL_STEPS) * Math.PI * 2], ...VIEW_SPIN], { noFlash: true }), LOOK);
    }
  }
}

// Lets go of his pictures (about 25 MB at the finest look) once another
// level starts; they're painted again if level 1 comes round again.
export function forgetRockjaw() {
  sets.clear();
}

// Are his pictures for a damage stage all painted?
export function rockjawReady(k, damage) {
  return rockjawArt(k).jaws[damage].ready();
}

// Paints for at most `ms` milliseconds (it stops at the next pause in the
// work after that). Returns false once everything is painted.
export function paintRockjaw(k, ms) {
  const s = rockjawArt(k);
  if (!s.jobs) return false;
  const until = performance.now() + ms;
  while (performance.now() < until) {
    if (s.jobs.next().done) {
      s.jobs = null;
      return false;
    }
  }
  return true;
}

// The picture for his mouth at `jaw` (0..1) at a damage stage, or the
// nearest one that's ready (his healthier looks if this stage isn't painted
// yet). null if none is.
// (The picture's .damage says which stage it really shows: a later one may
// not be painted yet.)
export function jawPicture(k, damage, jaw) {
  const s = rockjawArt(k);
  const want = Math.round(Math.min(1, Math.max(0, jaw)) * (JAW_STEPS - 1));
  for (let d = damage; d >= 0; d--) {
    const set = s.jaws[d];
    for (let off = 0; off < JAW_STEPS; off++) {
      const p = set.get(want - off) || set.get(want + off);
      if (p) {
        p.damage = d; // (which stage it shows, if not the one asked for)
        return p;
      }
    }
  }
  return null;
}
