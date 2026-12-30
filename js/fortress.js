import { Strips } from './strips.js?v=0.68.0';
import { VIEW_W, VIEW_H, HUD_H } from './config.js?v=0.68.0';
import { GROUND_SPEED } from './terrain.js?v=0.68.0';
import { seeded } from './util.js?v=0.68.0';
import { look } from './look.js?v=0.68.0';
import { device } from './canyon2.js?v=0.68.0';
import { newPicture } from './picture.js?v=0.68.0';

// The White Front in the new look (level 4's lift, step 1; the owner's pick
// "B: The Last Fortress" of three concept pictures, tools/look/
// front-concepts.js): the defenders' last city under a pale storm, its shield
// failing, its towers burning, a hole blown in its great wall. All of it is
// scenery: nothing here can hurt you or be hit. Layers back to front:
//   1 the storm wheeling over the city, amber with fire along the horizon,
//     a lower deck of cloud drifting across it
//   2 the city: the citadel and its towers, smoke pouring off two of them, the
//     shield over the citadel flickering, flaring where it's struck; further
//     along, a second district, half of it ruins
//   3 the invaders' landing ships coming down, the defenders' tracers and flak
//   4 the great wall, its guns firing up, fire in its breaches
//   5 the churned plain in front of it, sliding by faster
//   6 the snowfield you fly over (flat, solid: SNOW_FLOOR in whitefront.js),
//     and what stands on it: pale wrecks, tank traps, sandbags, flags
//   7 snow driving past on the wind.
// Everything far off is kept pale and misty, so the grey Iron Wolves, darker
// than all of it, stand out. 1 and 2 hardly move: they're kept as one picture,
// repainted a strip a frame (strips.js).

export const L = VIEW_W * 2; // (every moving layer repeats every two screens)
export const SNOW = 131; // the top of the snowfield
// How fast each layer slides by. The city's: once round in about 3 minutes,
// so the citadel you start in front of is back for the boss.
export const SPEED = { cloud: 1.4, city: 2.25, wall: 6.5, plain: 13 };
const WALL_Y = 84, WALL_H = 31;
const FIELD_Y = 112, FIELD_H = 14; // the far half of the plain (it moves with the wall)
const PLAIN_Y = 119, PLAIN_H = 14;
const SNOW_Y = 128;
const DOME = { x: 104, y: 104, r: 92 }; // the shield, on the city

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(xi, yi) * (1 - a) + hash(xi + 1, yi) * a) * (1 - b) + (hash(xi, yi + 1) * (1 - a) + hash(xi + 1, yi + 1) * a) * b;
};
const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.2;
// Makes any pattern join up where its layer repeats: near the right end it
// melts into what comes before the left end.
const looped = (f, x, over = 30) => {
  const t = smooth(L - over, L, x);
  return t <= 0 ? f(x) : f(x) * (1 - t) + f(x - L) * t;
};
// A list of colours, dark to light, evenly mixed from a few.
const shades = (n, ...cols) => {
  const s = cols.map(hex);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / (n - 1)) * (s.length - 1), j = Math.min(s.length - 2, Math.floor(t));
    return mix(s[j], s[j + 1], t - j);
  });
};
const shade = (list, v, th) => list[Math.floor(clamp(v, 0, 0.999) * (list.length - 1) + th)];
const SKY = [[0, hex('#6d8390')], [0.35, hex('#93a8ae')], [0.7, hex('#c8cfc8')], [1, hex('#f0d2a4')]];
const skyAt = (y) => {
  const t = clamp(y / 104);
  let i = 0;
  while (i < 2 && t > SKY[i + 1][0]) i++;
  return mix(SKY[i][1], SKY[i + 1][1], clamp((t - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0])));
};
const FIRE = hex('#f7c98c');
const HAZE = hex('#b9c5c8'), HAZE_LOW = hex('#ecc596');
const CAP = hex('#f3f5f0');
const LIT = hex('#ffcf82');

// A picture being painted, dot by dot, in game pixels (cell: sharp pixels a
// dot). With wrap, what runs off one end comes in at the other.
class Layer {
  constructor(w, h, k, { cell = 1, wrap = false } = {}) {
    Object.assign(this, { w, h, k, n: k / cell, wrap });
    this.W = Math.round(w * this.n);
    this.H = Math.round(h * this.n);
    this.d = new Float32Array(this.W * this.H * 4);
  }
  // Dots px0 to px1 of row py. fn(x, y, th): [r, g, b] or [r, g, b, alpha]
  // or null.
  span(px0, px1, py, fn) {
    const { n, W, d, wrap } = this;
    if (!wrap) { px0 = Math.max(0, px0); px1 = Math.min(W, px1); }
    const y = (py + 0.5) / n, b = (py & 3) * 4;
    for (let px = px0; px < px1; px++) {
      const c = fn((px + 0.5) / n, y, BAYER[b + (px & 3)]);
      if (!c) continue;
      const a = c.length > 3 ? c[3] : 1;
      if (a <= 0) continue;
      const i = (py * W + (wrap ? ((px % W) + W) % W : px)) * 4;
      const q = d[i + 3] ? a : 1; // (nothing under it: its own colour)
      d[i] += (c[0] - d[i]) * q;
      d[i + 1] += (c[1] - d[i + 1]) * q;
      d[i + 2] += (c[2] - d[i + 2]) * q;
      d[i + 3] += (1 - d[i + 3]) * a;
    }
  }
  // (over a box)
  all(x0, y0, x1, y1, fn) {
    const { n, H } = this;
    for (let py = Math.max(0, Math.floor(y0 * n)); py < Math.min(H, Math.ceil(y1 * n)); py++) this.span(Math.floor(x0 * n), Math.ceil(x1 * n), py, fn);
  }
  // (a colour, or fn(x, y, th)), filled row by row between its edges
  poly(pts, col) {
    const { n, H } = this;
    let y0 = 1e9, y1 = -1e9;
    for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const fn = typeof col === 'function' ? col : () => col;
    for (let py = Math.max(0, Math.floor(y0 * n)); py < Math.min(H, Math.ceil(y1 * n)); py++) {
      const y = (py + 0.5) / n;
      const at = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > y !== yj > y) at.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
      }
      at.sort((a, b) => a - b);
      for (let i = 0; i + 1 < at.length; i += 2) this.span(Math.ceil(at[i] * n - 0.5), Math.ceil(at[i + 1] * n - 0.5), py, fn);
    }
  }
  rect(x, y, w, h, col) { this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], col); }
  line(x0, y0, x1, y1, r, col) {
    const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1;
    this.all(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, (x, y) => {
      const t = clamp(((x - x0) * dx + (y - y0) * dy) / l);
      return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) < r ? col : null;
    });
  }
  // Wipes a shape out again.
  cut(inside, x0, y0, x1, y1) {
    const { n, W, H, d, wrap } = this;
    for (let py = Math.max(0, Math.floor(y0 * n)); py < Math.min(H, y1 * n); py++) {
      for (let px = Math.floor(x0 * n); px < x1 * n; px++) {
        if (inside((px + 0.5) / n, (py + 0.5) / n)) d[(py * W + (wrap ? ((px % W) + W) % W : px)) * 4 + 3] = 0;
      }
    }
  }
  // The finished picture: shades held to small steps, soft parts dithered
  // (soft: keep their see-through instead).
  picture({ step = 6, soft = false } = {}) {
    const { W, H, d, k, w, h } = this;
    const small = newPicture(W, H);
    const o = small.getContext('2d');
    const img = o.createImageData(W, H);
    for (let i = 0, n = 0; i < d.length; i += 4, n++) {
      const th = BAYER[(Math.floor(n / W) & 3) * 4 + ((n % W) & 3)];
      const a = d[i + 3];
      if (a <= 0) continue;
      for (let j = 0; j < 3; j++) img.data[i + j] = Math.floor(d[i + j] / step + th) * step;
      img.data[i + 3] = soft ? Math.round((Math.floor(a * 16 + th) / 16) * 255) : a > th ? 255 : 0;
    }
    o.putImageData(img, 0, 0);
    const c = newPicture(w, h);
    c.hi = small;
    if (W !== w * k) {
      c.hi = newPicture(w * k, h * k);
      const x = c.hi.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.drawImage(small, 0, 0, w * k, h * k);
    }
    return c;
  }
}

const made = new Map();
const making = new Map();
export function fortArt(k) {
  while (!made.has(k)) fortStep(k);
  return made.get(k);
}
// Paints the next part only (false once it's all done): see ahead.js.
export function fortStep(k) {
  if (made.has(k)) return false;
  if (!making.has(k)) making.set(k, layers(k));
  if (making.get(k).next().done) making.delete(k);
  return !made.has(k);
}

// The tops of the city's burning towers and the wall's guns ([x, y, which way
// it points]), on their own layers.
const BURNING = [{ x: 55, y: 65, lean: -30, big: 11 }, { x: 156, y: 67, lean: 30, big: 12 }, { x: 262, y: 74, lean: 22, big: 9 }, { x: 343, y: 61, lean: -24, big: 12 }];
const GUNS = [[21, 0.5], [73, 0.27], [177, -0.45], [229, 0.4], [281, -0.3], [385, 0.35]];
const BREACHES = [134, 316];

function* layers(k) {
  const A = {};
  const cell = Math.max(1, Math.round(k / 2)); // (soft, far things: half as fine)

  // ---- 1 the storm ----
  const sky = new Layer(VIEW_W, 112, k, { cell });
  const dark = hex('#56697a'), pale = hex('#e6ebe4');
  for (let top = 0; top < 112; top += 14) {
    sky.all(0, top, VIEW_W, top + 14, (x, y) => {
      let c = skyAt(y);
      const a = Math.atan2((y - 8) * 2.6, x - 104), r = Math.hypot((x - 104) * 0.5, (y - 8) * 1.5);
      const n = 0.5 + (fbm(a * 2.4 + r / 16, r / 7 - a * 0.7) - 0.5) * smooth(3, 13, r);
      c = mix(c, dark, smooth(0.46, 0.66, n) * 0.68 * smooth(78, 20, y));
      c = mix(c, pale, smooth(0.5, 0.36, n) * 0.55 * smooth(86, 30, y));
      return mix(c, FIRE, Math.exp(-(((y - 100) / 20) ** 2)) * (0.35 + 0.5 * noise(x / 24, 3)));
    });
    yield;
  }
  A.sky = sky.picture();
  // (a lower deck of torn cloud, drifting across)
  const deck = new Layer(L, 44, k, { cell });
  deck.all(0, 0, L, 44, (x, y) => {
    const n = looped((X) => fbm(X / 30 - y / 26, y / 6.5 + X / 90), x, 50);
    const a = smooth(0.54, 0.74, n) * smooth(0, 9, y) * smooth(44, 22, y);
    return a > 0.02 ? [...mix(dark, pale, smooth(0.8, 0.5, n) * 0.8 + 0.1), a * 0.62] : null;
  });
  A.deck = deck.picture({ soft: true });
  yield;

  // ---- 2 the city ----
  yield* city(A, k);

  // ---- 3 landing ships, a flame, smoke, a glow, a flash on the shield ----
  A.ships = [[0.95, 0.5], [0.72, 0.6], [0.52, 0.7]].map(([s, haze]) => {
    const c = new Layer(Math.ceil(24 * s) + 1, Math.ceil(12 * s) + 1, k);
    const p = (pts, col) => c.poly(pts.map(([x, y]) => [(x + 12) * s, (y + 8) * s]), mix(hex(col), hex('#afbdc1'), haze));
    // (a long flat wedge with a raked tail fin, on two slim engine pods)
    p([[-12, 1.6], [-7.6, 0.4], [9, 0.4], [9, 2.4], [-9, 2.4]], '#46566a');
    p([[5.4, -2.4], [8.6, -7.6], [10.4, -7.6], [9.6, -1.8]], '#66768a');
    p([[9.2, -7.6], [10.4, -7.6], [9.6, -1.8], [8.2, -2]], '#b4bec5');
    p([[-12, 0.6], [-4.6, -2.8], [9.6, -3], [11.4, -0.6], [10, 1], [-10.6, 1.4]], '#5d6d80');
    p([[-12, 0.6], [-4.6, -2.8], [9.6, -3], [10.2, -2.2], [-4, -1.9]], '#d5dcdb');
    p([[-3.4, -2.8], [-2, -4.4], [2.4, -4.4], [3.6, -2.9]], '#8592a0');
    p([[-1, -1.9], [0.8, -2], [0.2, 1.1], [-1.6, 1.2]], '#cfa25e');
    for (const x of [-6, 3.4, 6.4]) p([[x, -1.6], [x + 0.4, -1.6], [x, 1.1], [x - 0.4, 1.1]], '#46566a');
    for (const x of [-7.4, 6.2]) p([[x - 2.2, 2.1], [x + 1.8, 2.1], [x + 1.4, 3.2], [x - 1.6, 3.2]], '#6f7f8f');
    const pic = c.picture();
    return { canvas: pic, thrusters: [-7.8, -7, 5.8, 6.6].map((x) => (x + 12) * s), thrustY: 11.2 * s };
  });
  // (fire: ragged tongues of different heights, hottest low in the middle)
  A.flames = [0, 1, 2, 3].map((f) => {
    const c = new Layer(14, 13, k);
    c.all(0, 0, 14, 13, (x, y, th) => {
      const up = 12.6 - y;
      let hot = -1;
      for (let n = 0; n < 5; n++) {
        const tall = (n === 2 ? 11 : n % 2 ? 8 : 5) * (0.62 + hash(n, f * 3 + 1) * 0.42);
        const t = up / tall;
        if (t > 1) continue;
        const mid = 2.6 + n * 2.2 + Math.sin(t * 3.4 + f * 1.6 + n * 2) * 1.3 * t;
        const half = (n === 2 ? 2.3 : 1.8) * (1 - t) ** 0.8 + 0.12;
        hot = Math.max(hot, (1 - Math.abs(x - mid) / half) * (1.1 - t * 0.75));
      }
      if (hot < 0) return null;
      const v = hot + (th - 0.5) * 0.14;
      return hex(v > 0.62 ? '#fbeccb' : v > 0.34 ? '#f8d08a' : v > 0.13 ? '#eda868' : '#cf8259');
    });
    return c.picture();
  });
  A.puffs = [1.4, 2, 3, 4, 5.5, 7, 9, 11, 13].map((rad, n) => {
    const w = Math.ceil(rad * 2) + 2;
    const c = new Layer(w, w, k, { cell: rad > 4 ? cell : 1 });
    const cols = shades(4, '#6b747e', '#8f9698', '#bdb7aa', '#d9cfbc');
    c.all(0, 0, w, w, (x, y, th) => {
      const dx = (x - w / 2) / rad, dy = (y - w / 2) / rad;
      const d = Math.hypot(dx, dy) + (fbm((x * 2.6) / rad + n * 7, (y * 2.6) / rad) - 0.5) * 0.95;
      if (d > 0.98) return null;
      const v = 0.42 + dx * 0.24 - dy * 0.34 + (fbm((x * 3) / rad, (y * 3) / rad + 9) - 0.5) * 0.9;
      return [...shade(cols, v, th), smooth(0.98, 0.6, d)];
    });
    return { pic: c.picture({ soft: true }), rad };
  });
  const round = (rad, col, a, pow = 2.2) => {
    const c = new Layer(rad * 2, rad * 2, k, { cell });
    c.all(0, 0, rad * 2, rad * 2, (x, y) => { const d = Math.hypot(x - rad, y - rad) / rad; return d < 1 ? [...col, a * (1 - d) ** pow] : null; });
    return c.picture({ soft: true });
  };
  A.glow = round(17, [255, 176, 92], 0.85);
  A.flash = round(5, [255, 226, 160], 1);
  A.strike = round(22, [240, 250, 244], 0.95, 1.6);
  yield;

  // ---- 4 and 5 the wall, the plain ----
  yield* wall(A, k);

  // ---- 6 the snowfield and what stands on it ----
  yield* ground(A, k);
  made.set(k, A);
}

function* city(A, k) {
  const c = new Layer(L, 108, k, { wrap: true });
  const cols = shades(9, '#4a6077', '#7a92a7', '#dbe3e2');
  // armour plate: a shaded face and one turned to the light, in big panels
  const armour = (x0, x1, haze, lit = 0) => (x, y, th) => {
    const u = (x - x0) / (x1 - x0), col = Math.floor(x / 6.2);
    const row = y / 7 + (col & 1) * 0.5;
    let v = (u < 0.58 ? 0.42 : 0.8) + lit + (hash(col, Math.floor(row)) - 0.5) * 0.14;
    if (Math.abs(u - 0.58) * (x1 - x0) < 0.3) v += 0.2;
    if (x / 6.2 - col < 0.05 || row % 1 < 0.05) v -= 0.16;
    return mix(shade(cols, v, th), y > 84 ? HAZE_LOW : HAZE, haze + smooth(70, 112, y) * 0.3);
  };
  const slab = (pts, haze, lit) => { const xs = pts.map((q) => q[0]); c.poly(pts, armour(Math.min(...xs), Math.max(...xs), haze, lit)); };
  const lights = (x, y, w, bar = 2.1) => {
    c.rect(x, y, w, 0.9, LIT);
    for (let q = x + 1.6; q < x + w; q += bar) c.rect(q, y, 0.4, 0.9, hex('#959488'));
  };
  const tower = (x, w, top, base, haze, broken) => {
    const mid = x + w / 2;
    const d = top + (base - top) * 0.3; // its gun deck
    slab([[x + w * 0.62, top - w * 0.9], [x + w * 0.84, top - w * 0.7], [x + w * 0.9, top + 14], [x + w * 0.6, top + 14]], haze, 0.1);
    slab([[x - w * 0.22, base], [x, top + w * 0.55], [x + w * 0.16, top + w * 0.1], [x + w * 0.86, top - w * 0.16], [x + w, top + w * 0.4], [x + w * 1.22, base]], haze);
    c.poly([[x + w * 0.16, top + w * 0.1], [x + w * 0.86, top - w * 0.16], [x + w * 0.9, top + 0.6], [x + w * 0.14, top + w * 0.1 + 1.4]], CAP);
    if (broken) {
      // torn off above its deck, the edge ragged
      const edge = (X) => d - 6 + Math.abs(X - mid) * 0.7 * noise(X / 1.7, x) + noise(X / 1.1, 5) * 4 - (X < mid ? 3 : 0);
      c.cut((X, Y) => Y < edge(X), x - 2, top - w - 2, x + w * 1.4, d);
    } else c.line(x + w * 0.73, top - w * 0.8, x + w * 0.73, top - w * 0.8 - 7, 0.25, hex('#7f94a2'));
    slab([[x - w * 0.34, d], [x + w * 1.3, d], [x + w * 1.16, d + 3.4], [x - w * 0.2, d + 3.4]], haze, 0.08);
    c.rect(x - w * 0.34, d - 0.5, w * 1.64, 0.7, CAP);
    for (let y = top + w * 0.7; y < base - 10; y += 6.4) {
      if (Math.abs(y - d - 1) < 4 || (broken && (y < d || hash(x, y) < 0.5))) continue;
      lights(x + w * 0.14, y, w * (0.35 + hash(x, y) * 0.35));
    }
  };
  // the furthest: a skyline of blocks, almost lost
  for (let i = 0; i < 38; i++) {
    const x = (i / 38) * L + hash(i, 1) * 6, w = 5 + hash(i, 2) * 8, top = 80 + hash(i, 3) * 16;
    const two = [0.34, 0.8].map((v) => shade(cols, v, 0.5));
    c.poly([[x, 108], [x, top + 2], [x + w * 0.4, top], [x + w, top + 1], [x + w, 108]], (X, y) => mix(two[X < x + w * 0.58 ? 0 : 1], y > 84 ? HAZE_LOW : HAZE, 0.6 + smooth(70, 112, y) * 0.3));
  }
  yield;
  // the citadel's district: just as in the picture the owner chose
  for (const t of [[22, 9, 70, 0.5], [180, 9, 66, 0.5], [50, 10, 58, 0.4, true], [150, 11, 56, 0.4, true]]) tower(t[0], t[1], t[2], 108, t[3], t[4]);
  yield;
  tower(73, 13, 46, 108, 0.31);
  tower(124, 13, 49, 108, 0.31);
  yield;
  slab([[86, 108], [90, 56], [96, 48], [116, 46], [122, 57], [126, 108]], 0.22);
  slab([[93, 60], [97, 36], [101, 31], [112, 29], [115, 38], [118, 60]], 0.2, 0.05);
  slab([[100, 36], [102, 20], [108, 18.6], [110.6, 36]], 0.2, 0.1);
  for (const [a, b, w] of [[96, 48, 20], [101, 31, 11], [102, 20, 6]]) c.poly([[a - 1, b + 0.6], [a + w, b - 1.4], [a + w + 0.4, b - 0.2], [a - 1.4, b + 1.8]], CAP);
  c.line(106, 19, 106, 9, 0.35, hex('#8ea1ab'));
  c.poly([[103.4, 62], [108.6, 62], [110, 96], [102, 96]], hex('#ffd592')); // its great lit shaft
  for (let y = 65; y < 96; y += 4) c.rect(101, y, 10, 0.8, hex('#97a7ae'));
  for (let y = 63; y < 104; y += 5.6) { lights(92, y, 4 + hash(92, y) * 4); lights(113, y, 2.5 + hash(113, y) * 2.5); }
  for (let y = 41; y < 60; y += 5.6) lights(112, y, 2.5 + hash(112, y) * 2);
  yield;
  // the second district: the great gun tower, broken towers round it
  for (const t of [[214, 9, 72, 0.5], [236, 11, 60, 0.42], [257, 10, 64, 0.38, true], [372, 10, 62, 0.44], [396, 8, 74, 0.5]]) tower(t[0], t[1], t[2], 108, t[3], t[4]);
  yield;
  tower(336, 13, 46, 108, 0.32, true);
  tower(314, 8, 70, 108, 0.44);
  slab([[278, 108], [284, 66], [306, 66], [312, 108]], 0.24);
  slab([[276, 66], [280, 58], [310, 58], [314, 66]], 0.22, 0.08);
  c.rect(279, 57.4, 32, 0.9, CAP);
  slab([[284, 58], [287, 47], [302, 45], [307, 58]], 0.2, 0.1); // its turret
  c.poly([[287, 47], [302, 45], [303, 46.4], [286.4, 48.4]], CAP);
  for (const s of [0, 3.4]) {
    c.line(291 - s, 51 - s * 0.6, 270 - s, 34 - s * 0.6, 1.1, mix(hex('#5c7389'), HAZE, 0.26));
    c.line(291 - s, 50.3 - s * 0.6, 270 - s, 33.3 - s * 0.6, 0.3, mix(hex('#dfe6e4'), HAZE, 0.2));
  }
  for (let y = 72; y < 102; y += 6) lights(286, y, 7 + hash(286, y) * 12);
  A.city = c.picture();
  yield;
  // the shield: a dome of light over the citadel
  const D = 190;
  const dome = new Layer(D, 102, k, { cell: Math.max(1, Math.round(k / 2)) });
  dome.all(0, 0, D, 102, (X, Y) => {
    const x = X + DOME.x - D / 2, y = Y + 4;
    const d = Math.hypot(x - DOME.x, y - DOME.y) / DOME.r;
    if (d > 1.012) return null;
    const rim = smooth(0.8, 1, d) * 0.4 + (d > 0.985 ? 0.5 : 0);
    const cells = Math.abs(((x + y * 0.5) / 7) % 1 - 0.5) < 0.05 || Math.abs((((x - y * 0.5) / 7 + 100) % 1) - 0.5) < 0.05 ? 0.24 * smooth(0.6, 1, d) : 0;
    const whole = smooth(0.42, 0.55, noise(x / 15 + 3.3, y / 15 + 1));
    return [226, 246, 244, clamp((rim + cells) * (0.25 + whole * 0.8), 0, 0.9)];
  });
  A.dome = dome.picture({ soft: true });
  A.domeX = DOME.x - D / 2;
  yield;
}

function* wall(A, k) {
  const c = new Layer(L, WALL_H, k, { wrap: true });
  const cols = shades(8, '#566c82', '#8ea2b2', '#dde4e3');
  const stone = hex('#7f93a5');
  for (const [x, lean] of GUNS) {
    const at = 88 - WALL_Y;
    c.poly([[x - 4, 9], [x - 3, at - 0.6], [x + 3, at - 0.6], [x + 4, 9]], stone);
    c.poly([[x + 1.4, at - 0.6], [x + 3, at - 0.6], [x + 4, 9], [x + 2, 9]], hex('#c3cdd0'));
    c.line(x, at, x + lean * 8, at - 3.6, 0.8, stone);
  }
  const wallTop = (x) => 91 + smooth(0.2, 0.26, ((x + 6) / 26) % 1) * 2.4;
  const mist = hex('#e6ebe6');
  for (let part = 0; part < 4; part++) {
    c.all((part * L) / 4, 5, ((part + 1) * L) / 4, 30, (x, Y, th) => {
      const y = Y + WALL_Y;
      if (y > 113.5) return null;
      let gap = 99;
      for (const b of BREACHES) gap = Math.min(gap, Math.abs(x - b) + (noise(y / 2.2, b) - 0.5) * 4);
      const t = Math.max(wallTop(x), gap < 6 ? 112 - noise(x / 1.6, 6) * 6 : 91 + smooth(12, 6, gap) * 9 * noise(x / 1.8, 4));
      if (y < t) return gap < 6 && y > 93 ? [...mix(hex('#ffe9ae'), hex('#f3a35a'), clamp(gap / 7 + (102 - y) / 20)), smooth(93, 103, y) * 0.9] : null;
      if (y - t < 0.8) return CAP;
      const pier = ((x + 6) / 26) % 1;
      if (pier > 0.27 && Math.abs(y - 96.2) < 0.55 && ((x + 6) / 2.6) % 1 < 0.7) return LIT;
      let v = pier < 0.2 ? 0.86 : pier < 0.27 ? 0.12 : 0.5;
      if (Math.abs(y - 99) < 0.25 || Math.abs(y - 106) < 0.25) v -= 0.2;
      v += (y < 99 ? 0.14 : y < 106 ? 0 : -0.08) + (looped((X) => noise(X * 0.35, y * 0.3), x) - 0.5) * 0.16;
      return mix(shade(cols, v, th), mist, 0.06 + smooth(102, 114, y) * 0.72);
    });
    yield;
  }
  // the plain, its far half moving with the wall, its near half faster
  const plain = (x, y, wide) => {
    const t = clamp((y - 112) / 20);
    let q = mix(hex('#e9ebe2'), hex('#bccacf'), t);
    const n = looped((X) => noise(X / (5 + t * 14) + y, y) * 0.6 + noise(X / 3, y * 1.6) * 0.4, x, wide);
    q = mix(q, hex('#f7f7f0'), smooth(0.52, 0.64, n) * 0.8);
    return mix(q, hex('#96a9b5'), smooth(0.4, 0.3, n) * 0.65);
  };
  A.wall = c.picture();
  yield;
  const cell = Math.max(1, Math.round(k / 2));
  const f = new Layer(L, FIELD_H, k, { cell });
  f.all(0, 0, L, FIELD_H, (x, Y) => (Y > 1.4 - noise(x / 4, 2) * 1.4 ? plain(x, Y + FIELD_Y, 30) : null));
  A.field = f.picture();
  yield;
  const p = new Layer(L, PLAIN_H, k, { cell });
  const lip = (x) => 1.4 + looped((X) => noise(X / 17, 8) * 2.6 + noise(X / 5, 4) * 0.8, x);
  p.all(0, 0, L, PLAIN_H, (x, Y) => {
    const d = Y - lip(x);
    if (d < 0) return null;
    return d < 0.5 ? hex('#fbfbf5') : mix(plain(x + 77, Y + PLAIN_Y, 40), hex('#a9bac3'), smooth(3, 0.5, d) * 0.3);
  });
  A.plain = p.picture();
  yield;
}

function* ground(A, k) {
  const c = new Layer(L, VIEW_H - SNOW_Y, k, { wrap: true });
  const cols = shades(9, '#7d93a2', '#aabbc4', '#e1e7e4', '#fbfaf2');
  const crest = (x) => SNOW - SNOW_Y + 0.4 - looped((X) => noise(X / 26, 3) * 1.5 + noise(X / 8, 5) * 0.7, x);
  c.all(0, 0, L, VIEW_H - SNOW_Y, (x, y, th) => {
    const d = y - crest(x);
    if (d < 0) return null;
    if (d < 0.55) return [255, 255, 252];
    const wave = looped((X) => noise(X / 19 + d * 0.18, d / 3.2) - noise((X + 2) / 19 + d * 0.18, d / 3.2), x);
    return shade(cols, 0.92 - d * 0.06 + wave * 2.6, th);
  });
  A.snow = c.picture();
  yield;
  // what stands on it: half buried, pale with frost, scenery only
  const thing = (w, h, fn) => {
    const q = new Layer(w, h, k);
    const P = (pts, col) => q.poly(pts.map(([x, y]) => [x + w / 2, y + h - 3]), hex(col));
    fn(P, (x0, y0, x1, y1, r, col) => q.line(x0 + w / 2, y0 + h - 3, x1 + w / 2, y1 + h - 3, r, hex(col)), q);
    return { pic: q.picture(), up: h - 3 };
  };
  const drift = (P, x, w) => P([[x - w, 2.6], [x - w * 0.55, 0.4], [x - w * 0.1, -0.4], [x + w * 0.5, 0.5], [x + w, 2.6]], '#f4f6f2');
  A.things = {
    wreck: thing(38, 18, (P) => {
      P([[-16, 2], [-14, -7.4], [-3, -12.6], [11, -10.4], [15.4, -3.4], [13, 2]], '#a7b3bb');
      P([[-14, -7.4], [-3, -12.6], [11, -10.4], [9, -8.6], [-3, -10.2], [-12, -5.8]], '#c9d0d2');
      P([[11, -10.4], [15.4, -3.4], [13, 2], [9.4, 2], [9, -8.6]], '#bfc8cb');
      for (const q of [-7.6, 0.4, 5.6]) P([[q, -10 + Math.abs(q) * 0.12], [q + 0.6, -10.1], [q - 0.4, 2], [q - 1, 2]], '#94a2ab');
      P([[-1.6, -10.2], [0, -10.1], [-1, 2], [-2.6, 2]], '#cfb896');
      P([[-10.4, -2.4], [-6.6, -6.6], [-3.6, -5], [-3.4, -1.4], [-7, 0.4]], '#84929e');
      P([[-9, -2.4], [-6.4, -5.2], [-4.6, -4], [-4.8, -1.8], [-7, -0.8]], '#6f7f8d');
      P([[3, -4.6], [7.6, -5], [7.4, -2], [2.8, -1.8]], '#94a2ab');
      for (const [q, w, u] of [[-9, 5, 0], [1, 7, 2.6], [8, 4, 0]]) P([[q - w, -8.4 - u], [q - w * 0.3, -9.8 - u], [q + w * 0.7, -9.2 - u], [q + w * 0.4, -8.2 - u]], '#fafaf5');
      drift(P, -9, 10);
      drift(P, 9, 9);
    }),
    trap: thing(14, 12, (P, S) => {
      for (const [a, b, e, h] of [[-4, 1, 3.2, -7], [4, 1, -3.2, -7], [-4.6, -2.4, 4.6, -2.6]]) { S(a, b, e, h, 0.7, '#8d9ca7'); S(a + 0.2, b - 0.4, e + 0.2, h - 0.4, 0.2, '#d0d8d9'); }
      P([[-4.4, -7.2], [-4.2, -7.9], [-2.4, -7.9], [-2.2, -7.2]], '#fafaf5');
      P([[2, -7.2], [2.2, -7.9], [4, -7.9], [4.2, -7.2]], '#fafaf5');
      drift(P, 0, 6);
    }),
    bags: thing(28, 10, (P) => {
      for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) {
        const q = -9.4 + row * 1.9 + i * 3.8, y = -0.6 - row * 1.8;
        P([[q, y + 1], [q + 0.4, y - 0.6], [q + 3.2, y - 0.7], [q + 3.6, y + 0.9]], i % 2 ? '#bab4a7' : '#ada89b');
        P([[q + 0.4, y - 0.6], [q + 3.2, y - 0.7], [q + 3.3, y - 0.2], [q + 0.4, y - 0.1]], '#d8d3c6');
      }
      P([[-6, -4.8], [-4, -6], [3, -6.1], [4.6, -4.9]], '#fafaf5');
      drift(P, -6, 8);
      drift(P, 6, 7);
    }),
    crater: thing(26, 7, (P, S, q) => {
      for (const [rx, ry, dy, col] of [[9.6, 2.5, 0, '#fafaf6'], [8.4, 2, 0.15, '#b4c0c7'], [6.4, 1.4, 0.4, '#99a8b2'], [3.6, 0.8, 0.6, '#8696a2']]) {
        q.all(0, 0, 26, 7, (x, y) => (((x - 13) / rx) ** 2 + ((y - 4.2 - dy) / ry) ** 2 < 1 ? hex(col) : null));
      }
    }),
    pole: thing(9, 20, (P, S) => { S(0, 1, 0, -15, 0.25, '#8b99a3'); drift(P, 0, 3.4); }),
  };
  A.deco = [['trap', 40], ['trap', 51], ['wreck', 128], ['crater', 196], ['pole', 236], ['bags', 292], ['trap', 352], ['wreck', 470], ['pole', 522], ['bags', 590], ['crater', 650], ['trap', 712], ['trap', 723], ['pole', 790]]
    .map(([kind, x]) => ({ kind, x, y: SNOW_Y + crest(x % L) }));
  yield;
}
const GROUND_L = L * 2; // (what stands on the snow comes round only every four screens)

export class Fortress {
  constructor() {
    this.t = 0;
    this.r = seeded(404); // (its own dice, never the game's)
    this.slow = new Strips();
    this.x = { cloud: 0, city: 0, wall: 0, plain: 0, ground: 0 };
    this.ships = [];
    this.shipT = 4;
    for (let i = 0; i < 3; i++) this.addShip(30 + i * 72);
    this.tracers = [];
    this.flak = [];
    this.flashes = [];
    this.puffs = [];
    this.gunT = GUNS.map((_, i) => 0.5 + i * 0.6);
    this.shield = 1; // how strongly the shield shows
    this.strike = null;
    this.strikeT = 5;
    this.snow = [];
    for (let i = 0; i < 34; i++) this.snow.push(this.flake(this.r() * VIEW_W));
    fortArt(look.k); // (painted now, as the level starts, if it isn't yet)
  }

  addShip(x = VIEW_W + 6) {
    const r = this.r;
    const n = Math.floor(r() * 3);
    this.ships.push({ n, x, y: 14 + r() * 24 + n * 4, vx: -(2.5 + r() * 3.5) * (1 - n * 0.2), vy: 0.5 + r() * 0.7, hit: false });
  }

  flake(x) {
    const near = this.r();
    return { x, y: HUD_H + this.r() * (VIEW_H - HUD_H), v: 50 + near * 90, len: 2 + near * 7, w: near > 0.72 ? 2 : 1 };
  }

  update(dt) {
    const r = this.r;
    this.t += dt;
    for (const n of ['cloud', 'city', 'wall', 'plain']) this.x[n] = (this.x[n] + SPEED[n] * dt) % L;
    this.x.ground = (this.x.ground + GROUND_SPEED * dt) % GROUND_L;
    // landing ships come down slowly in the distance
    if ((this.shipT -= dt) <= 0) {
      this.shipT = 6 + r() * 5;
      if (this.ships.length < 4) this.addShip();
    }
    for (const s of this.ships) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.hit && r() < dt * 7) this.puffs.push({ x: s.x + 14, y: s.y + 3, r: 0.8, life: 1.5, max: 1.5, vx: 2, vy: -2.5, a: 0.55 });
    }
    this.ships = this.ships.filter((s) => s.x > -30 && s.y < 78);
    // the wall's guns fire bursts at them; flak bursts where they end
    GUNS.forEach(([gx, lean], i) => {
      if ((this.gunT[i] -= dt) > 0) return;
      this.gunT[i] = 1.5 + r() * 2.4;
      const x = (((gx - this.x.wall) % L) + L) % L + lean * 9;
      if (x < 3 || x > VIEW_W - 3) return;
      const near = this.ships.filter((s) => Math.abs(s.x + 10 - x - lean * 60) < 70);
      const at = near.length ? near[Math.floor(r() * near.length)] : null;
      const tx = at ? at.x + 10 + (r() - 0.5) * 12 : x + lean * 90 + (r() - 0.5) * 30;
      const ty = at ? at.y + 5 + (r() - 0.5) * 8 : 16 + r() * 30;
      for (let j = 0; j < 4; j++) this.tracers.push({ x, y: 84, tx, ty, d: -j * 0.09, last: j === 3, ship: at });
      this.flashes.push({ gun: i, t: 0 });
    });
    for (const q of this.tracers) {
      q.d += dt;
      if (q.d < 0) continue;
      q.at = Math.min(1, (q.d * 105) / (Math.hypot(q.tx - q.x, q.ty - q.y) || 1));
      if (q.at < 1) continue;
      q.done = true;
      if (q.last) {
        this.flak.push({ x: q.tx, y: q.ty, t: 0 });
        if (q.ship && r() < 0.1) q.ship.hit = true;
      }
    }
    this.tracers = this.tracers.filter((q) => !q.done);
    for (const f of this.flak) f.t += dt;
    this.flak = this.flak.filter((f) => f.t < 1.3);
    for (const f of this.flashes) f.t += dt;
    this.flashes = this.flashes.filter((f) => f.t < 0.34);
    // the shield: failing, flaring where it's struck
    if ((this.strikeT -= dt) <= 0) {
      this.strikeT = 4 + r() * 5;
      this.strike = { a: -Math.PI * (0.2 + r() * 0.6), t: 0 };
    }
    if (this.strike && (this.strike.t += dt) > 0.9) this.strike = null;
    const want = this.strike ? 1 : 0.62 + 0.2 * Math.sin(this.t * 1.7) - (noise(this.t * 2.2, 4) > 0.72 ? 0.4 : 0);
    this.shield += (want - this.shield) * Math.min(1, dt * 9);
    // smoke off the wrecks
    for (const d of fortArt(look.k).deco) {
      if (d.kind !== 'wreck' || r() >= dt * 4) continue;
      const x = this.onScreen(d.x) - 6;
      if (x > -10 && x < VIEW_W + 10) this.puffs.push({ x, y: d.y - 5, r: 1, life: 2.4, max: 2.4, vx: -2, vy: -6, a: 0.6, ground: true });
    }
    for (const p of this.puffs) {
      p.life -= dt;
      p.x += (p.vx - (p.ground ? GROUND_SPEED : 0)) * dt;
      p.y += p.vy * dt;
      p.r += dt * 1.3;
    }
    this.puffs = this.puffs.filter((p) => p.life > 0);
    for (let i = 0; i < this.snow.length; i++) {
      const f = this.snow[i];
      f.x -= f.v * dt;
      f.y += f.v * 0.18 * dt;
      if (f.x < -8 || f.y > VIEW_H + 2) this.snow[i] = Object.assign(this.flake(VIEW_W + this.r() * 10), { y: HUD_H - 14 + this.r() * (VIEW_H - HUD_H) });
    }
  }

  // Where something standing on the snow is on the screen just now.
  onScreen(x) {
    return ((((x - this.x.ground + 40) % GROUND_L) + GROUND_L) % GROUND_L) - 40;
  }

  // Everything behind the fight. Each picture is copied pixel for pixel from
  // a copy at the screen's own size (canyon2.js's device), only the part of
  // it that's on the screen.
  draw(ctx, snap) {
    const A = fortArt(look.k);
    const m = ctx.getTransform();
    const sc = m.a;
    const mx = Math.round(m.e), my = Math.round(m.f);
    const W = Math.round(VIEW_W * sc);
    const row = (c, from, at, y, x0, y0) => {
      const pic = device(from, sc);
      const s = Math.round((at / L) * pic.width) % pic.width;
      const n = Math.min(W, pic.width - s);
      const Y = y0 + Math.round(y * sc);
      c.drawImage(pic, s, 0, n, pic.height, x0, Y, n, pic.height);
      if (n < W) c.drawImage(pic, 0, 0, W - n, pic.height, x0 + n, Y, W - n, pic.height);
    };
    const one = (c, pic, x, y, x0, y0) => c.drawImage(device(pic, sc), x0 + Math.round(x * sc), y0 + Math.round(y * sc));
    const puff = (c, x, y, rad, a, x0, y0) => {
      if (a < 0.04) return;
      let q = A.puffs[0];
      for (const p of A.puffs) if (Math.abs(p.rad - rad) < Math.abs(q.rad - rad)) q = p;
      c.globalAlpha = Math.min(1, a);
      one(c, q.pic, x - q.pic.width / 2, y - q.pic.width / 2, x0, y0);
      c.globalAlpha = 1;
    };
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    // the storm, the city, its smoke and its shield
    const now = () => ({ cloud: this.x.cloud, city: this.x.city, t: this.t, shield: this.shield, strike: this.strike && { ...this.strike } });
    this.slow.draw(ctx, W, Math.round(114 * sc), mx, my, A, now, (c, s) => {
      c.imageSmoothingEnabled = false;
      // (a strip of it at a time: only what reaches into the strip is drawn)
      const top = -c.getTransform().f / sc, end = top + c.canvas.height / sc;
      const seen = (y0, y1) => y1 > top && y0 < end;
      c.fillStyle = '#eed2a8';
      if (end > 111) c.fillRect(0, Math.floor(111 * sc), W, Math.ceil(4 * sc));
      one(c, A.sky, 0, 0, 0, 0);
      if (seen(0, 44)) row(c, A.deck, s.cloud, 0, 0, 0);
      const X = (x, w) => ((((x - s.city + w) % L) + L) % L) - w; // (something on the city)
      const smoke = (b, i) => {
        const x = X(b.x, 60);
        if (x > VIEW_W + 60) return;
        for (let j = 0; j < 13; j++) {
          const age = (s.t * 0.085 + j / 13 + i * 0.31) % 1;
          const y = b.y - age * 62, rad = 1.6 + b.big * age ** 0.75;
          if (seen(y - rad - 1, y + rad + 1)) puff(c, x + b.lean * age ** 1.5 + Math.sin(j * 2.4 + i) * 3 * age, y, rad, 0.78 * (1 - age ** 2) * smooth(0, 0.08, age), 0, 0);
        }
      };
      BURNING.forEach((b, i) => { if (i % 2 === 0) smoke(b, i); });
      row(c, A.city, s.city, 0, 0, 0);
      BURNING.forEach((b, i) => {
        if (i % 2) smoke(b, i);
        const x = X(b.x, 60);
        if (x > VIEW_W + 60 || !seen(b.y - 20, b.y + 20)) return;
        one(c, A.flames[Math.floor(s.t * 9 + i) % 4], x - 8, b.y - 11, 0, 0);
        one(c, A.flames[Math.floor(s.t * 8 + i + 2) % 4], x - 4, b.y - 9, 0, 0);
        c.globalAlpha = 0.6 + 0.3 * noise(s.t * 7, i);
        one(c, A.glow, x - 17, b.y - 19, 0, 0);
        c.globalAlpha = 1;
      });
      const dx = X(A.domeX, 200);
      if (dx < VIEW_W) {
        if (seen(0, 20)) { c.globalAlpha = 0.55 + 0.4 * Math.sin(s.t * 3); one(c, A.flash, dx - A.domeX + 101, 4, 0, 0); }
        c.globalAlpha = clamp(s.shield, 0.12, 1);
        one(c, A.dome, dx, 4, 0, 0);
        if (s.strike) {
          const at = [dx - A.domeX + DOME.x + Math.cos(s.strike.a) * DOME.r * 0.97, DOME.y + Math.sin(s.strike.a) * DOME.r * 0.97];
          c.globalAlpha = (1 - s.strike.t / 0.9) ** 1.5;
          one(c, A.strike, at[0] - 22, at[1] - 22, 0, 0);
        }
        c.globalAlpha = 1;
      }
    });
    // the invaders coming down, the guns' tracers and flak
    for (const s of this.ships) {
      const im = A.ships[s.n];
      one(ctx, im.canvas, s.x, s.y, mx, my);
      ctx.fillStyle = 'rgba(255,214,146,0.7)';
      for (const x of im.thrusters) ctx.fillRect(mx + Math.round((s.x + x - 0.25) * sc), my + Math.round((s.y + im.thrustY) * sc), Math.max(1, Math.round(0.5 * sc)), Math.round((0.8 + Math.random() * 1.6) * sc));
    }
    for (const p of this.puffs) if (!p.ground) puff(ctx, p.x, p.y, p.r, p.a * (p.life / p.max), mx, my);
    for (const f of this.flak) {
      if (f.t < 0.1) one(ctx, A.flash, f.x - 5, f.y - 5, mx, my);
      puff(ctx, f.x, f.y, 2 + f.t * 2.2, 0.85 * (1 - f.t / 1.3), mx, my);
    }
    if (this.tracers.length) {
      ctx.strokeStyle = '#ffe6ac';
      ctx.lineWidth = Math.max(1, 0.5 * sc);
      ctx.beginPath();
      for (const q of this.tracers) {
        if (q.d < 0 || !q.at) continue;
        const l = Math.hypot(q.tx - q.x, q.ty - q.y) || 1, b = Math.max(0, q.at - 5 / l);
        ctx.moveTo(mx + (q.x + (q.tx - q.x) * b) * sc, my + (q.y + (q.ty - q.y) * b) * sc);
        ctx.lineTo(mx + (q.x + (q.tx - q.x) * q.at) * sc, my + (q.y + (q.ty - q.y) * q.at) * sc);
      }
      ctx.stroke();
    }
    // the wall, fire in its breaches, its guns' flashes
    row(ctx, A.wall, this.x.wall, WALL_Y, mx, my);
    row(ctx, A.field, this.x.wall, FIELD_Y, mx, my);
    const onWall = (x) => ((((x - this.x.wall + 20) % L) + L) % L) - 20;
    BREACHES.forEach((b, i) => {
      const x = onWall(b);
      if (x > VIEW_W + 20) return;
      one(ctx, A.flames[Math.floor(this.t * 9 + i) % 4], x - 9, 97, mx, my);
      one(ctx, A.flames[Math.floor(this.t * 8 + i + 2) % 4], x - 4.5, 99.5, mx, my);
      ctx.globalAlpha = 0.6 + 0.3 * noise(this.t * 7, i + 9);
      one(ctx, A.glow, x - 17, 84, mx, my);
      ctx.globalAlpha = 1;
    });
    for (const f of this.flashes) {
      const [gx, lean] = GUNS[f.gun];
      if (Math.floor(f.t / 0.045) % 2 === 0) one(ctx, A.flash, onWall(gx) + lean * 9 - 5, 79, mx, my);
    }
    // the plain, the snow and what stands on it
    row(ctx, A.plain, this.x.plain, PLAIN_Y, mx, my);
    row(ctx, A.snow, this.x.ground % L, SNOW_Y, mx, my);
    for (const d of A.deco) {
      const x = this.onScreen(d.x);
      const q = A.things[d.kind];
      if (x > VIEW_W + 20) continue;
      one(ctx, q.pic, x - q.pic.width / 2, d.y - q.up, mx, my);
      if (d.kind !== 'pole') continue;
      ctx.fillStyle = '#d3a15c'; // (the defenders' flag, streaming in the wind)
      ctx.beginPath();
      const u = 0.5 * sc;
      for (let i = 0; i < 15; i++) ctx.rect(mx + Math.round((x - 0.25) * sc - (i + 1) * u), my + Math.round((d.y - 15 + Math.sin(i * 0.55 - this.t * 9) * 0.8 * (i / 15)) * sc), Math.ceil(u), Math.round((3.6 - i * 0.08) * sc));
      ctx.fill();
    }
    for (const p of this.puffs) if (p.ground) puff(ctx, p.x, p.y, p.r, p.a * (p.life / p.max), mx, my);
    ctx.restore();
    this.drive(ctx, snap, 0, 24, 'rgba(255,255,255,0.7)');
  }

  // (Background.edges) The ground under the city, at the edges a shake leaves bare.
  edges(ctx, X, Y, ex, ey, sc) {
    const A = fortArt(look.k);
    const W = Math.round(VIEW_W * sc), w = Math.min(W, Math.abs(ex));
    const strip = (from, at, y, x, n, top = 0) => {
      const pic = device(from, sc);
      let s = (Math.round((at / L) * pic.width) + x) % pic.width;
      for (let got = 0; got < n; ) {
        const c = Math.min(n - got, pic.width - s);
        ctx.drawImage(pic, s, top, c, pic.height - top, X + x + got, Y + Math.round(y * sc) + top, c, pic.height - top);
        got += c;
        s = 0;
      }
    };
    const side = ex > 0 ? 0 : W - w;
    if (w) for (const [pic, at, y] of [[A.wall, this.x.wall, WALL_Y], [A.field, this.x.wall, FIELD_Y], [A.plain, this.x.plain, PLAIN_Y], [A.snow, this.x.ground % L, SNOW_Y]]) strip(pic, at, y, side, w);
    if (ey < 0) strip(A.snow, this.x.ground % L, SNOW_Y, 0, W);
  }

  // The snow driving past on the wind, as thin slanting streaks.
  drive(ctx, snap, from, to, col) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 1 / look.k;
    ctx.beginPath();
    for (let i = from; i < to; i++) {
      const f = this.snow[i];
      ctx.moveTo(snap(f.x), snap(f.y));
      ctx.lineTo(snap(f.x + f.len), snap(f.y - f.len * 0.18));
    }
    ctx.stroke();
  }

  drawFront(ctx, snap) {
    this.drive(ctx, snap, 24, 34, 'rgba(255,255,255,0.55)');
  }
}

// The fortress with nothing moving: behind "the front holds" (menu.js).
export function drawStill(ctx, k) {
  const A = fortArt(k);
  ctx.fillStyle = '#eed2a8';
  ctx.fillRect(0, 108, VIEW_W, 8);
  ctx.drawImage(A.sky, 0, 0);
  ctx.drawImage(A.city, 0, 0);
  ctx.drawImage(A.dome, A.domeX, 4);
  ctx.drawImage(A.wall, 0, WALL_Y);
  ctx.drawImage(A.field, 0, FIELD_Y);
  ctx.drawImage(A.plain, 0, PLAIN_Y);
  ctx.drawImage(A.snow, 0, SNOW_Y);
}
