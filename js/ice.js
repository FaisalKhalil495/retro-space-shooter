import { seeded } from './util.js?v=0.56.1';
import { rgba } from './detail.js?v=0.56.1';
import { newPicture } from './picture.js?v=0.56.1';

// Broken ice for Frostring in the new look (level 3's redesign; the owner's
// pick: the Ring of Ice with the Frozen Heart's crystals,
// tools/look/frost-concepts.js): clusters of crystals to fly round, and the
// loose bergs of the ring itself, far below.
//
// A shape is a few pieces, each the space inside a handful of flat planes
// (so its facets are really flat, as ice breaks). A picture is worked out
// pixel by pixel: which facet is in front there, how much light it catches,
// how thick the ice is behind it (thin is pale, thick is deep blue), and a
// hint of the far side showing through.

const L = (() => {
  const v = [0.42, 0.72, 0.55]; // (the sun: right of the middle, high)
  const l = Math.hypot(...v);
  return v.map((q) => q / l);
})();
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const CRYSTAL = { deep: hex('#2a5f98'), body: hex('#69acd6'), lit: hex('#d9f1fb'), spark: hex('#fafeff'), ink: '#081326' };
const BERG = { deep: hex('#1b3558'), body: hex('#3f73a0'), lit: hex('#b8dcee'), spark: hex('#fffaf2'), ink: null };
// What flies off a crystal, from dark to pale.
export const CRYSTAL_BITS = ['#4d8cc0', '#7db8dc', '#b4dcf0', '#e6f6fd'];

// A tile of cloudy noise, made once (asked for at every pixel).
const NT = 64;
let cloud = null;
function clouds() {
  if (cloud) return cloud;
  cloud = new Float32Array(NT * NT);
  const r = seeded(91);
  for (const [n, amp] of [[8, 0.55], [16, 0.3], [32, 0.15]]) {
    const g = Array.from({ length: n * n }, () => r());
    const s = NT / n;
    for (let y = 0; y < NT; y++) {
      for (let x = 0; x < NT; x++) {
        const xi = Math.floor(x / s), yi = Math.floor(y / s);
        let u = x / s - xi, v = y / s - yi;
        u = u * u * (3 - 2 * u);
        v = v * v * (3 - 2 * v);
        const q = (i, j) => g[(j % n) * n + (i % n)];
        cloud[y * NT + x] += amp * ((q(xi, yi) * (1 - u) + q(xi + 1, yi) * u) * (1 - v) + (q(xi, yi + 1) * (1 - u) + q(xi + 1, yi + 1) * u) * v);
      }
    }
  }
  return cloud;
}

// ---- shapes ----
class Shape {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.P = []; // the planes: nx, ny, nz, distance (y up)
    this.pieces = [];
  }

  // Starts a piece at (x, y, z) from the box's middle (y up), leaning by
  // `lean` radians; reach: how far it can stretch from there.
  piece(x, y, z, lean, reach) {
    this.pieces.push({ x, y, z, co: Math.cos(lean), si: Math.sin(lean), reach, from: this.P.length, to: this.P.length });
  }

  cut(x, y, z, d) {
    const p = this.pieces[this.pieces.length - 1];
    const l = Math.hypot(x, y, z);
    this.P.push([(x * p.co + y * p.si) / l, (y * p.co - x * p.si) / l, z / l, d / l]);
    p.to = this.P.length;
  }

  // The front facet, back facet and depths at (x, y) (from the box's
  // middle, y up), or false. Fills `out`.
  at(x0, y0, out) {
    out.top = -1e9;
    out.thick = 0;
    for (let i = 0; i < this.pieces.length; i++) {
      const p = this.pieces[i];
      const x = x0 - p.x;
      const y = y0 - p.y;
      if (x > p.reach || x < -p.reach || y > p.reach || y < -p.reach) continue;
      let zf = 1e9, zb = -1e9, f = -1, g = -1;
      for (let q = p.from; q < p.to; q++) {
        const n = this.P[q];
        const v = n[3] - n[0] * x - n[1] * y;
        const nz = n[2];
        if (nz > 0.02) {
          const z = v / nz;
          if (z < zf) { zf = z; f = q; if (zf <= zb) break; }
        } else if (nz < -0.02) {
          const z = v / nz;
          if (z > zb) { zb = z; g = q; if (zf <= zb) break; }
        } else if (v < 0) { zf = -1e9; break; }
      }
      if (zf <= zb || f < 0) continue;
      out.thick = Math.max(out.thick, zf - zb);
      if (zf + p.z > out.top) {
        out.top = zf + p.z;
        out.f = f;
        out.g = g < 0 ? f : g;
        out.piece = i;
      }
    }
    return out.top > -1e8;
  }
}
const OUT = { top: 0, thick: 0, f: 0, g: 0, piece: 0 };

// A rough lump: evenly spread cuts, a little uneven.
function lump(S, r, seed, a, b, d, cuts, rough) {
  for (let i = 0; i < cuts; i++) {
    const z = 1 - (2 * (i + 0.5)) / cuts;
    const s = Math.sqrt(1 - z * z);
    const t = i * 2.39996 + seed + (r() - 0.5) * 0.7;
    const n = [s * Math.cos(t), z + (r() - 0.5) * 0.35, s * Math.sin(t)];
    const ball = Math.hypot(n[0] * a, n[1] * b, n[2] * d);
    const block = Math.abs(n[0]) * a + Math.abs(n[1]) * b + Math.abs(n[2]) * d;
    S.cut(...n, (ball * 0.7 + block * 0.3) * (1 - r() * rough));
  }
}

// A cluster of crystals that fills a w x h box: a rough heart and crystals
// growing out of it to the box's edges, all round. A long one (a wall of
// ice) has a row of hearts, so nothing can slip through it.
export function crystalShape(w, h, seed) {
  w = Math.round(w); // (a wall's height is rarely a whole number)
  h = Math.round(h);
  const S = new Shape(w, h);
  const r = seeded(seed * 7 + 3);
  const a = w / 2, b = h / 2;
  const short = Math.min(a, b);
  const tall = b >= a;
  const long = Math.max(a, b);
  const hearts = Math.max(1, Math.round((long / short - 0.35) * 1.15));
  const depth = short * 0.8;
  for (let q = 0; q < hearts; q++) {
    const along = hearts === 1 ? 0 : ((q + 0.5) / hearts - 0.5) * 2 * (long - short * 0.1);
    const room = hearts === 1 ? long : (long / hearts) * 1.35;
    const cx = tall ? 0 : along;
    const cy = tall ? along : 0;
    const ha = (tall ? short : room) * 0.7, hb = (tall ? room : short) * 0.7;
    S.piece(cx + (r() - 0.5) * short * 0.1, cy, -depth * 0.25, 0, Math.max(ha, hb) * 1.3);
    lump(S, r, seed + q, ha, hb, depth * 0.75, 11, 0.12);
    const n = Math.min(10, 7 + Math.round((room / short - 1) * 3)) - (short < 6 ? 2 : 0);
    const turn = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const t = turn + ((i + (r() - 0.5) * 0.45) / n) * Math.PI * 2;
      const c = Math.cos(t), s = Math.sin(t);
      // (as far as the box's edge that way, from this heart)
      const ex = (c > 0 ? a - cx : a + cx) / Math.max(1e-3, Math.abs(c));
      const ey = (s > 0 ? b - cy : b + cy) / Math.max(1e-3, Math.abs(s));
      const far = Math.min(ex, ey, room * 1.5) * (0.9 + r() * 0.08);
      const fat = short * (0.27 + r() * 0.12);
      const from = far * 0.16;
      const half = (far - from) / 2;
      S.piece(cx + c * (from + half), cy + s * (from + half), depth * (0.05 + ((i * 3) % n) / n * 0.5), Math.PI / 2 - t, half + fat);
      const t0 = r();
      for (let j = 0; j < 6; j++) S.cut(Math.cos(t0 + j * 1.0472), 0, Math.sin(t0 + j * 1.0472), fat * (0.82 + r() * 0.18));
      // (a slanting point of three facets)
      for (let j = 0; j < 3; j++) S.cut(Math.cos(t0 + j * 2.1) * 0.95, 1, Math.sin(t0 + j * 2.1) * 0.95, half * (0.94 + r() * 0.1));
      S.cut(0, -1, 0, half);
    }
  }
  // Which whole pixels are ice (row by row): that's what stops shots, and
  // what you crash into.
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (S.at(x + 0.5 - a, b - y - 0.5, OUT)) mask[y * w + x] = 1;
  S.mask = mask;
  return S;
}

// A loose berg of the ring, seen from far off.
export function bergShape(w, h, seed) {
  const S = new Shape(w, h);
  const r = seeded(seed * 11 + 5);
  S.piece(0, 0, 0, 0, w);
  lump(S, r, seed, w / 2, h / 2, Math.min(w, h) * 0.48, 12, 0.24);
  return S;
}

// ---- pictures ----
// A picture of a shape at k pixels a game pixel, painted a few columns at a
// time (from the left: it drifts in from the right, so its left side is
// seen first): step(n) paints the next n columns, and says if any are left.
// haze: [colour, how much]: how lost in the distance it is.
export class IcePicture {
  constructor(shape, k, { colors = CRYSTAL, haze = null } = {}) {
    this.S = shape;
    this.k = k;
    this.C = colors;
    this.haze = haze && [hex(haze[0]), haze[1]];
    this.W = Math.round(shape.w * k);
    this.H = Math.round(shape.h * k);
    const c = newPicture();
    c.width = shape.w;
    c.height = shape.h;
    c.hi = newPicture();
    c.hi.width = this.W;
    c.hi.height = this.H;
    this.pic = c;
    this.x = c.hi.getContext('2d');
    this.col = 0;
    // (this column's and the next one's facets, pieces: the edges between
    // them catch the light)
    this.cur = this.read(0);
    this.r = seeded(shape.P.length * 13 + shape.w);
    this.tone = shape.P.map(() => 0.86 + this.r() * 0.28); // (each facet a little lighter or darker)
    this.light = shape.P.map((n) => Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]));
    this.dep = Math.min(shape.w, shape.h) * 0.8;
    this.prev = null;
  }

  // One column of the shape: per pixel [facet or -1, back facet, piece, thickness].
  read(i) {
    const { S, k, H, W } = this;
    const F = new Int16Array(H).fill(-1);
    if (i >= W) return { F };
    const G = new Int16Array(H), Q = new Int8Array(H), T = new Float32Array(H);
    const x = (i + 0.5) / k - S.w / 2;
    for (let j = 0; j < H; j++) {
      if (!S.at(x, S.h / 2 - (j + 0.5) / k, OUT)) continue;
      F[j] = OUT.f;
      G[j] = OUT.g;
      Q[j] = OUT.piece;
      T[j] = OUT.thick;
    }
    return { F, G, Q, T };
  }

  get done() {
    return this.col >= this.W;
  }

  step(n) {
    if (this.done) return false;
    const { S, k, H, C, light, tone, dep, haze } = this;
    const N = Math.min(n, this.W - this.col);
    const img = this.x.createImageData(N, H);
    const buf = new Uint32Array(img.data.buffer);
    const cl = clouds();
    const ink = C.ink ? rgba(C.ink) : 0;
    const cz = NT / 9 / k; // (one tile of cloud every 9 game pixels)
    for (let c = 0; c < N; c++) {
      const i = this.col + c;
      const cur = this.cur;
      const next = this.read(i + 1);
      const { F, G, Q, T } = cur;
      for (let j = 0; j < H; j++) {
        const f = F[j];
        if (f < 0) continue;
        const up = j ? F[j - 1] : -1;
        const right = next.F[j];
        const edge = up < 0 || right < 0 || j === H - 1 || F[j + 1] < 0 || !this.prev || this.prev.F[j] < 0;
        if (edge && ink) {
          buf[j * N + c] = ink;
          continue;
        }
        const th = (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16;
        const l = light[f] * tone[f];
        const thin = 1 - Math.min(1, T[j] / dep);
        const nb = S.P[G[j]];
        const through = Math.max(0, -(nb[0] * L[0] + nb[1] * L[1] + nb[2] * L[2]));
        const cv = cl[((j * cz) & (NT - 1)) * NT + ((i * cz) & (NT - 1))];
        const v = l * 1.16 + thin * 0.34 - 0.17 + through * 0.16 + (cv - 0.5) * 0.26;
        const s = Math.floor(Math.max(0, Math.min(1.12, v)) * 7 + th * 0.8) / 7;
        const A = s < 0.45 ? C.deep : C.body, B = s < 0.45 ? C.body : C.lit;
        const t = Math.min(1, s < 0.45 ? s / 0.45 : (s - 0.45) / 0.58);
        let R = A[0] + (B[0] - A[0]) * t, g = A[1] + (B[1] - A[1]) * t, b = A[2] + (B[2] - A[2]) * t;
        const mix = (c3, q) => { R += (c3[0] - R) * q; g += (c3[1] - g) * q; b += (c3[2] - b) * q; };
        // snow on what faces up
        if (S.P[f][1] > 0.62 && cv > 0.5) mix(C.spark, 0.5);
        // a piece in front throws a line of shade on the one behind
        if (j > 1 && F[j - 2] >= 0 && Q[j - 2] !== Q[j] && Q[j - 1] === Q[j]) mix(C.deep, 0.5);
        // the edges between facets catch the light
        if (up !== f && up >= 0) mix(light[up] + l > 0.8 ? C.spark : C.lit, 0.55);
        else if (right !== f && right >= 0) mix(light[right] + l > 0.8 ? C.spark : C.lit, 0.55);
        if (haze) mix(haze[0], haze[1]);
        buf[j * N + c] = ((255 << 24) | (b << 16) | ((g & 255) << 8) | (R & 255)) >>> 0;
      }
      this.prev = cur;
      this.cur = next;
    }
    this.x.putImageData(img, this.col, 0);
    this.col += N;
    if (this.done) this.S = this.prev = this.cur = null;
    return !this.done;
  }

  all() {
    while (this.step(64));
    return this.pic;
  }
}
export const bergPicture = (w, h, seed, k, haze) => new IcePicture(bergShape(w, h, seed), k, { colors: BERG, haze }).all();

// Splinters: single crystals broken off, in frames as they tumble (three
// sizes), for a cluster bursting apart. Each is { frames, size } like a
// tumbling wreck (fx.piece).
const TURNS = 12;
const splinters = new Map();
export function splinterArt(k) {
  if (!splinters.has(k)) {
    splinters.set(k, [[4, 1], [6, 1.5], [9, 2.3]].map(([len, fat], q) => {
      const size = Math.ceil(len + 1);
      return {
        size,
        frames: new Frozen(Array.from({ length: TURNS }, (_, i) => {
          const S = new Shape(size, size);
          S.piece(0, 0, 0, (i / TURNS) * Math.PI * 2, size);
          for (let j = 0; j < 6; j++) S.cut(Math.cos(j * 1.0472 + q), 0.12, Math.sin(j * 1.0472 + q), fat * (j % 2 ? 0.85 : 1));
          for (let j = 0; j < 3; j++) S.cut(Math.cos(j * 2.1) * 0.9, 1, Math.sin(j * 2.1) * 0.9, len / 2);
          S.cut(0.3, -1, 0.2, len * 0.42);
          return new IcePicture(S, k).all();
        })),
      };
    }));
  }
  return splinters.get(k);
}
// (frames already painted, asked for the way models.js's are)
class Frozen {
  constructor(pics) {
    this.pics = pics;
    this.length = pics.length;
  }

  get(i) {
    return this.pics[i];
  }
}
