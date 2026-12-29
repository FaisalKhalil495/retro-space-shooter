import { look, isNew } from './look.js?v=0.62.1';
import { HUD_H, VIEW_W } from './config.js?v=0.62.1';
import { FLAG_K, FLAG_SIZE, FLAG_AIMS, FLAG_TURNS, FLAG_PIVOT, FLAG_LAMP, FLAG_TURRETS, FLAG_MAP, FLAG_LISTS, FLAG_BITS } from './frostmap.js?v=0.62.1';
import { wolfAim, wolfRing } from './wolfbullets.js?v=0.62.1';
import { newPicture } from './picture.js?v=0.62.1';
import { clamp } from './util.js?v=0.62.1';

// FROSTBREAKER IN THE NEW LOOK (level 4's lift, step 4, v0.61.0): the owner's
// own painting sculpted, in its olive and cream. Only how it looks:
// frostbreaker.js still moves it, aims it, fires, and says what your shots
// hit (on today's outline), exactly as before.
//
// The ship is one picture, img/frostbreaker.png, made by
// tools/look/bake-frostbreaker.mjs from tools/look/frostbreaker-design.js: its
// hull in each stage, its cannon at every angle (cold, and firing), its
// armour plates, its searchlight and the two guns beside it, and the pieces
// that fly off it. What it throws about (steam, the wall of snow, flames,
// cinders, its drill shells) is painted here, on one sheet, as level 4 starts.

const TAU = Math.PI * 2;
export const flagship = { pic: null, bits: {} };
let loading = null;
let again = 0; // (a download that failed is tried again a few seconds later)
export function loadFlagship() {
  if (loading || performance.now() < again) return loading;
  const img = new Image();
  img.src = 'img/frostbreaker.png?v=0.62.1';
  const mine = (loading = img.decode().then(() => {
    if (loading !== mine) return; // (another level started meanwhile)
    const [w, h] = FLAG_SIZE;
    const c = newPicture(w, h);
    c.getContext('2d').drawImage(img, 0, 0);
    for (const [id, { size, frames }] of Object.entries(FLAG_BITS)) {
      const list = frames.map(([x, y, fw, fh, x0, y0]) => {
        const lo = newPicture(size, size);
        lo.hi = newPicture(size * FLAG_K, size * FLAG_K);
        lo.hi.getContext('2d').drawImage(img, x, y, fw, fh, x0, y0, fw, fh);
        return lo;
      });
      flagship.bits[id] = { size, frames: { length: list.length, get: (i) => list[i] } };
    }
    flagship.pic = c;
  }, () => {
    again = performance.now() + 4000;
    if (loading === mine) loading = null; // (no signal just now: till it's here, today's Frostbreaker is drawn)
  }));
  return loading;
}
export function forgetFlagship() {
  loading = flagship.pic = null;
  flagship.bits = {};
  sheet = null;
}
// Is the new Frostbreaker being drawn? (Not until its picture is here.)
export const fresh = () => isNew() && (!!flagship.pic || (loadFlagship(), false));

// ---------------------------------------------------------------- what it throws
const hash = (a, b) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
// Soft lumps of light and dark; py: it repeats every py down the page.
function noise(a, b, py = 0) {
  const i = Math.floor(a);
  const j = Math.floor(b);
  const f = a - i;
  const h = b - j;
  const j0 = py ? ((j % py) + py) % py : j;
  const j1 = py ? (j0 + 1) % py : j + 1;
  const u = f * f * (3 - 2 * f);
  const w = h * h * (3 - 2 * h);
  return (hash(i, j0) * (1 - u) + hash(i + 1, j0) * u) * (1 - w) + (hash(i, j1) * (1 - u) + hash(i + 1, j1) * u) * w;
}
const rgb = {};
const hex = (c) => (rgb[c] ??= [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const SNOW = ['#8fa8bd', '#b9cad8', '#dfe8ee', '#ffffff'];
const HEADINGS = 16;
const STEAM_LOOP = 40; // (how far up it runs before it repeats)
const STEAMS = 4;
export const BLAST_W = 9; // (how wide a jet hurts: frostbreaker.js JET_W; the steam always covers it)

// Every picture on the sheet: its box in game pixels (from the point it's
// placed by), and the colour of each of its dots: nothing, a colour, or
// [a colour, how solid].
function pictures() {
  const P = [];
  const add = (name, x0, y0, x1, y1, fn) => P.push({ name, x0, y0, w: x1 - x0, h: y1 - y0, fn });
  // Steam: billows racing up a column, spreading a little as they leave the
  // valve: its foot, and a length above it that repeats.
  for (let f = 0; f < STEAMS; f++) {
    const up = (f * STEAM_LOOP) / STEAMS;
    const billow = (u, v) => {
      const d = -v;
      const run = v + up;
      const lump = noise(u * 0.4, run * 0.3, STEAM_LOOP * 0.3) - 0.3;
      const w = Math.min(BLAST_W / 2, 2.6 + d * 0.3) + Math.max(0, lump) * Math.min(2.6, d * 0.2);
      const c = u / w;
      if (Math.abs(c) > 1) return null;
      const q = 0.75 - c * 0.42 - Math.abs(c) * 0.5 + (noise(u * 0.75, run * 0.15, STEAM_LOOP * 0.15) - 0.5) * 0.75;
      return [q > 0.62 ? '#ffffff' : q > 0.38 ? '#eaf1f5' : q > 0.14 ? '#c6d5e0' : '#9db3c4', Math.abs(c) > 0.85 ? 0.75 : 0.96];
    };
    add('steam' + f, -7, -STEAM_LOOP, 7, 0, billow);
    add('steamUp' + f, -7, -STEAM_LOOP, 7, 0, (u, v) => billow(u, v - STEAM_LOOP));
  }
  // The wall of snow its plough pushes: a wave breaking ahead of it.
  // (placed by its nose, at the snow)
  for (let f = 0; f < 3; f++) {
    add('wall' + f, -24, -22, 14, 0.5, (u, v) => {
      const h = -v;
      const wob = (noise(u * 0.8 + f * 9, v * 0.8 + f * 5) - 0.5) * 2.4;
      const curl = -13 + Math.sin(Math.min(1, h / 15) * Math.PI * 0.95) * 3.2 - (h > 10 ? (h - 10) * 0.9 : 0);
      const top = 15 * Math.min(1, (10 - u) / 9 + 0.15) + noise(u * 0.7 + f * 3, 3) * 3 - 1;
      if (h < top + wob && u > curl + wob && u < 7) {
        const q = (u - curl) / 19 + (15 - h) / 30 + (noise(u * 0.9 + 7 + f * 4, v * 1.3 + u * 0.5) - 0.5) * 1.1;
        return SNOW[clamp(3 - Math.floor(q * 3), 0, 3)];
      }
      return h > 4 && h < 21 && u < 3 && hash(Math.floor(u * 2) + f * 31, Math.floor(v * 2)) > 0.95 ? SNOW[3] : null;
    });
  }
  // Flames licking out of its holes (small, bigger) and its hot stacks.
  for (const [name, tall, wide] of [['small', 3.6, 1.7], ['mid', 5.2, 1.7], ['tall', 7, 2]]) {
    for (let f = 0; f < 4; f++) {
      const sd = f * 5.3 + tall;
      add(name + f, -wide - 1, -tall - 1, wide + 2, 0.5, (u, v) => {
        const d = -v / tall;
        const c = Math.abs(u - d * d * 1.6 - (noise(sd, v * 0.9) - 0.5) * 1.6 * d) / (wide * (1 - d) * (0.65 + noise(u * 1.1 + sd, v * 0.7) * 0.7));
        if (d < 0 || d > 1 || c > 1) return null;
        const q = c + d * 0.7;
        return q < 0.5 ? '#fff3c4' : q < 0.95 ? '#ffbe58' : q < 1.3 ? '#f2782a' : '#b03a18';
      });
    }
  }
  // Its stern engine at full power.
  for (let f = 0; f < 3; f++) {
    const len = 17 + (f - 1) * 1.6;
    add('jet' + f, -1, -5, 20, 5, (u, v) => {
      const d = u / len;
      const c = Math.abs(v) / (2.6 * (1 - d) + noise(u * 1.3 + f * 7, v * 1.6) * 0.9);
      if (d < 0 || d > 1 || c > 1) return null;
      const q = c + d;
      return c + d * 0.8 < 0.55 ? '#fffbe0' : q < 0.95 ? '#ffc866' : q < 1.35 ? '#ff8a30' : '#d8481c';
    });
  }
  // A cinder: a lump of burning slag, a tail of flame behind it.
  for (let i = 0; i < HEADINGS; i++) {
    const ux = Math.cos((i / HEADINGS) * TAU);
    const uy = Math.sin((i / HEADINGS) * TAU);
    for (let f = 0; f < 2; f++) {
      add(`cinder${i}_${f}`, -11, -11, 11, 11, (u, v) => {
        // (a little longer than it's wide: it covers the 3 x 5 that hurts)
        const r = Math.hypot((u * ux + v * uy) / 1.35, v * ux - u * uy);
        const lump = 2.4 + noise(u * 1.9 + 3, v * 1.9) * 0.5;
        if (r < lump) return r > lump - 0.45 ? '#2a0e08' : noise(u * 1.6 + 5, v * 1.6 + f * 3) > 0.52 ? '#ffe9b0' : r < 1 ? '#ffb450' : '#c8441a';
        const d = -(u * ux + v * uy);
        const c = Math.abs(v * ux - u * uy) / (2.1 * (1 - d / 10) * (0.7 + noise(u * 1.2 + f * 8, v * 1.2) * 0.6));
        if (d < 0 || d > 10 || c > 1) return null;
        const q = c + d / 10;
        return q < 0.5 ? '#fff0c0' : q < 0.95 ? '#ffb450' : q < 1.4 ? '#ee6a22' : '#a83418';
      });
    }
    // Its drill shell: a fat steel drill bit, a copper thread winding round
    // it, its tip glowing hot.
    for (let f = 0; f < 3; f++) {
      const half = (a) => (a < -5.6 || a > 6 ? 0 : a < 1.5 ? 2.35 : (2.35 * (6 - a)) / 4.5);
      add(`drill${i}_${f}`, -7.5, -7.5, 7.5, 7.5, (u, v) => {
        const a = u * ux + v * uy;
        const b = v * ux - u * uy;
        const w = half(a);
        if (Math.abs(b) >= w) {
          for (const [p, q] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
            const a1 = (u + p) * ux + (v + q) * uy;
            if (Math.abs((v + q) * ux - (u + p) * uy) < half(a1)) return '#0a0b10';
          }
          return null;
        }
        const n = b / 2.35;
        const l = -(n * ux) * 0.75 + n * uy * 0.4 + 0.35 * Math.sqrt(Math.max(0, 1 - n * n)); // (lit from above)
        const s = clamp(Math.floor((l + 0.75) * 2.6), 0, 3);
        if (a > 4) return a > 4.8 ? '#fff6dc' : '#ffc266';
        if (a < -4.7) return ['#14171d', '#262b34', '#3c4450', '#5b6572'][s];
        const t = (((a + b * 0.75 + f) % 3) + 3) % 3;
        return t < 1 ? ['#4e2412', '#8a4a20', '#c98242', '#f2bd7a'][s] : ['#2c343c', '#56616b', '#8f9aa3', '#dbe2e6'][s];
      });
    }
  }
  // A broadside's shell: a fat brass round with a steel tip.
  for (let i = 0; i < HEADINGS * 2; i++) {
    const c = Math.cos((i / HEADINGS / 2) * TAU);
    const n = Math.sin((i / HEADINGS / 2) * TAU);
    add('brass' + i, -5, -5, 5, 5, (u, v) => {
      const d = u * c + v * n;
      const w = v * c - u * n;
      const half = d > 3.6 || d < -3 ? 0 : d > 0.8 ? 1.8 * Math.sqrt((3.6 - d) / 2.8) : 1.8;
      const lit = -(w * c) * 0.8 + w * n * 0.4; // (from above)
      if (Math.abs(w) < half) return d > 1 ? (lit > 0 ? '#ffffff' : '#a9b4be') : d > 0.3 ? '#5a2614' : d < -2.2 ? '#ffe9a8' : lit > 0.45 ? '#ffdf9a' : lit > -0.6 ? '#e8a23e' : '#a85f1e';
      const edge = d > 4.1 || d < -3.45 ? 0 : d > 0.8 ? 1.8 * Math.sqrt(Math.max(0, (4.05 - d) / 3.2)) : 1.8;
      return edge && Math.abs(w) - 0.45 < edge ? '#1a1014' : null;
    });
  }
  // A drill torpedo: its nose out of the snow (left, right), the broken snow
  // it leaves, the ice and snow it throws up, and the arrows where it will rise.
  for (let f = 0; f < 3; f++) {
    for (const way of [-1, 1]) {
      add(`nose${way}_${f}`, -9, -6, 9, 2, (u, v) => {
        const d = (u * way + 1) / 9; // (0 where it leaves the snow, 1 its tip)
        const w = 2.7 * Math.min(1, (1 - d) * 1.5);
        const a = v + 1.6;
        if (d < 0 || d > 1.04) return null;
        if (Math.abs(a) < w && d < 1) return d > 0.72 ? '#ffe9a8' : ((((u * way + a * 0.8) * 0.6 + f / 3) % 1) + 1) % 1 < 0.4 ? '#c98242' : a < -0.4 ? '#dbe2e6' : '#56616b';
        return Math.abs(a) < w + 0.4 ? '#0a0b10' : null;
      });
    }
    add('heap' + f, -8, -11, 8, 1.5, (u, v) => {
      const top = 8.5 * (1 - Math.abs(u / 7) ** 1.5) * (0.6 + noise(u * 0.8 + f * 6, 3) * 0.7);
      const h = 1 - v;
      if (h < top) return SNOW[clamp(3 - Math.floor(((top - h) / 8 + u * 0.04 + (noise(u * 1.1 + f * 4, v * 0.9) - 0.5) * 0.9) * 3.4 + 0.4), 0, 3)];
      return h < 12 && hash(Math.floor(u * 2) + f * 17, Math.floor(v * 2)) > 0.965 ? SNOW[3] : null;
    });
  }
  for (let q = 0; q < 4; q++) {
    add('furrow' + q, -3.5, -5, 3.5, 2.5, (u, v) => {
      const h = 1.5 - v;
      const top = (4.2 * (0.62 + noise(u * 0.9 + q * 7, 5) * 0.6)) * Math.min(1, (3.6 - Math.abs(u)) * 1.6);
      if (h > top || h < -0.7) return null;
      if (Math.abs(h - top * 0.42 - (noise(u * 0.7 + q * 7, 9) - 0.5) * 2) < 0.42) return '#33506e';
      return SNOW[clamp(3 - Math.floor(((top - h) / 5 + (noise(u * 1.2 + q * 3, v * 1.2) - 0.5) * 0.9 + 0.1) * 3), 0, 3)];
    });
  }
  const SPIKES = [[-11, -0.42, 16, 2.6], [10, 0.42, 17, 2.8], [-6, -0.24, 23, 3.2], [6, 0.22, 21, 3.2], [0, -0.04, 18, 3]];
  add('spikes', -20, -25, 20, 1, (u, v) => {
    let c = null;
    for (const [dx, lean, len, w] of SPIKES) {
      const h = 1 - v;
      const a = u - dx - lean * h;
      const t = h / len;
      const half = w * (1 - t);
      if (t > 1 || Math.abs(a) > half + 0.3) continue;
      c = Math.abs(a) > half ? c || '#1c3450' : a < -half * 0.35 ? '#f4fbff' : a < half * 0.3 ? '#b9dbee' : '#6fa3c8';
    }
    return c;
  });
  for (let f = 0; f < 2; f++) {
    add('plume' + f, -7, -128, 7, 1, (u, v) => {
      const d = -v;
      const w = Math.max(3, 5.4 - d * 0.03) + (noise(u * 0.6 + f * 5, v * 0.4 + f * 9) - 0.35) * 1.8;
      const c = Math.abs(u) / w;
      if (c > 1) return null;
      const q = c * 0.9 + u * 0.05 + (noise(u * 1.1 + f * 3, v * 0.35) - 0.5) * 0.9;
      return [q < 0.35 ? '#ffffff' : q < 0.7 ? '#e2ebf1' : '#b9cbd9', 0.95];
    });
  }
  ['#e8442c', '#ffd27a'].forEach((col, i) => add('up' + i, -1.9, -2.9, 1.9, 0, (u, v) => {
    const w = 1.35 + v * 0.5;
    const c = Math.abs(u);
    return c < w ? col : c < w + 0.4 ? ['#2a0c08', 0.65] : null;
  }));
  // Where a cinder will fall: an arrow, plain and lit.
  ['#e8702c', '#ffd27a'].forEach((col, i) => add('arrow' + i, -1.75, 0, 1.75, 2.75, (u, v) => {
    const w = 1.3 - v * 0.58;
    const c = Math.abs(u);
    return c < w ? col : c < w + 0.35 ? ['#2a1408', 0.6] : null;
  }));
  // Its shadow, and the drift it smashes through as it arrives.
  add('shadow', 2, -1.75, 118, 1.5, (u, v, i, j) => (Math.hypot((u - 60) / 57, v / 1.6) < 1 && (i + j) % 2 ? ['#30486a', 0.5] : null));
  add('drift', -1, -18, 33, 1, (u, v) => {
    const s = Math.sin(clamp(u / 32, 0, 1) * Math.PI) ** 0.7;
    const top = s * 14.5 * (0.88 + noise(u * 0.35, 2) * 0.24) + noise(u * 1.4, 9) * s;
    const h = -v;
    if (u < 0 || u > 32 || h > top) return null;
    const q = (top - h) / 15 + u / 60 + (noise(u * 0.6, v * 0.9) - 0.5) * 0.7;
    return top - h < 0.6 ? SNOW[3] : SNOW[clamp(3 - Math.floor(q * 2.6), 0, 3)];
  });
  // Warm light round something open to your shots, in steps, and the ring
  // round it.
  for (const [name, r, a] of [['haloStacks', 10, 0.75], ['haloCore', 5.5, 0.8], ['haloHole', 5, 1.15], ['haloLamp', 6, 0.6]]) {
    add(name, -r, -r, r, r, (u, v, i, j) => {
      const d = Math.hypot(u, v) / r;
      if (d > 1) return null;
      const q = Math.floor((1 - d) * 6 + ((i + j) % 2) * 0.5) / 6;
      return q ? [q > 0.6 ? '#ffd68c' : '#ff9a44', Math.min(1, q * a)] : null;
    });
  }
  for (const [name, r] of [['ringStacks', 7.5], ['ringLamp', 5.6], ['ringCore', 5.4]]) {
    add(name, -r - 1, -r - 1, r + 1, r + 1, (u, v) => {
      const d = Math.abs(Math.hypot(u, v) - r);
      return d < 0.28 ? '#ffd27a' : d < 0.55 ? ['#2a1408', 0.6] : null;
    });
  }
  return P;
}
let sheet = null; // { k, pic, at: name -> its place, todo }
function newSheet(k) {
  const list = pictures();
  const S = 1000;
  const at = {};
  let x = 0;
  let y = 0;
  let row = 0;
  for (const p of [...list].sort((a, b) => b.h - a.h)) {
    p.W = Math.ceil(p.w * k);
    p.H = Math.ceil(p.h * k);
    if (x + p.W > S) {
      x = 0;
      y += row + 2;
      row = 0;
    }
    p.x = x;
    p.y = y;
    at[p.name] = p;
    x += p.W + 2;
    row = Math.max(row, p.H);
  }
  return { k, pic: newPicture(S, y + row), at, todo: list };
}
// Paints the next picture of the sheet; false once they're all done.
export function flagStep(k) {
  if (!sheet || sheet.k !== k) {
    sheet = newSheet(k);
    return true;
  }
  const p = sheet.todo.pop();
  if (!p) return false;
  const im = new ImageData(p.W, p.H);
  for (let j = 0; j < p.H; j++) {
    for (let i = 0; i < p.W; i++) {
      let c = p.fn(p.x0 + (i + 0.5) / k, p.y0 + (j + 0.5) / k, i, j);
      if (!c) continue;
      let a = 255;
      if (typeof c !== 'string') {
        a = c[1] * 255;
        c = c[0];
      }
      const q = (j * p.W + i) * 4;
      const v = hex(c);
      im.data[q] = v[0];
      im.data[q + 1] = v[1];
      im.data[q + 2] = v[2];
      im.data[q + 3] = a;
    }
  }
  sheet.pic.getContext('2d').putImageData(im, p.x, p.y);
  return true;
}
function ready() {
  if (!sheet || sheet.k !== look.k || sheet.todo.length) while (flagStep(look.k));
  return sheet;
}
// (for the tests, and handed to the graphics chip before it arrives)
export const flagReady = () => !!flagship.pic && !!sheet && sheet.k === look.k && !sheet.todo.length;
export const flagPictures = () => (flagship.pic ? [flagship.pic, ready().pic] : []);
export const flagSheet = () => ready();

// Draws a picture of the sheet, the point it's placed by at (x, y).
// (low: sunk this far down, what's below its foot cut off; off: this much of
// its top left out)
function stick(ctx, name, x, y, low = 0, off = 0) {
  const s = ready();
  const p = s.at[name];
  const k = s.k;
  const cut = Math.round(off * k);
  const H = p.H - Math.round(low * k) - cut;
  if (H <= 0) return;
  ctx.drawImage(s.pic, p.x, p.y + cut, p.W, H, Math.round((x + p.x0) * k) / k, Math.round((y + p.y0 + low + off) * k) / k, p.W / k, H / k);
}
// Draws a piece of the ship, the ship's corner at (x, y).
function put(ctx, m, x, y) {
  ctx.drawImage(flagship.pic, m[0], m[1], m[2], m[3], x + m[4] / FLAG_K, y + m[5] / FLAG_K, m[2] / FLAG_K, m[3] / FLAG_K);
}
let spare = null;
function putPale(ctx, m, x, y) {
  if (!spare) spare = newPicture(64, 64);
  const c = spare.getContext('2d');
  c.globalCompositeOperation = 'copy';
  c.globalAlpha = 1;
  c.drawImage(flagship.pic, m[0], m[1], m[2], m[3], 0, 0, m[2], m[3]);
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = 0.8;
  c.fillStyle = '#fffaf0';
  c.fillRect(0, 0, 64, 64);
  ctx.drawImage(spare, 0, 0, m[2], m[3], x + m[4] / FLAG_K, y + m[5] / FLAG_K, m[2] / FLAG_K, m[3] / FLAG_K);
}

// ---------------------------------------------------------------- the ship
// An angle on the screen as how far up from straight ahead (left) it is.
export const lift = (ang) => Math.atan2(-Math.sin(ang), -Math.cos(ang));
const towards = (a, b, step) => a + clamp(b - a, -step, step);
const nearest = (list, a) => clamp(Math.round((a - list[0]) / (list[1] - list[0])), 0, list.length - 1);
// Where a broadside's four guns fire from, and the way each of them points: its
// foredeck turret, the searchlight's guns, and the two turrets behind.
export const BROADSIDE_AT = [-0.02, 0.66, 1.34, 2.02];
export const BROADSIDE_MUZZLES = [FLAG_TURRETS[0], FLAG_LAMP, FLAG_TURRETS[1], FLAG_TURRETS[2]].map(([bx, by], i) => [bx - Math.cos(BROADSIDE_AT[i]) * 5.4, by - Math.sin(BROADSIDE_AT[i]) * 5.4]);
const HOLES = [[23.5, 15], [41, 19], [50.5, 15], [76.5, 19.5], [88.5, 15], [106.5, 20], [63.5, 14]]; // (where they are on the picture; the first 3 from stage 2)
const STACKS = [[97.5, 5], [102, 4]];

// Everything about the ship as it is just now, its corner at (x, y).
// at: { fy: the snow, jets: where its steam rises, steamTop, stage }.
export function drawFlagship(e, ctx, x, y, snap, g, { fy, jets, stage }) {
  const fx = g.fx;
  const dt = clamp(e.t - (e.drawnAt ?? e.t), 0, 0.1);
  e.drawnAt = e.t;
  const t = g.time;
  const pulse = Math.floor(t * 6) % 2 === 0;
  const flick = Math.floor(t * 12);
  throwing(e, fx, dt, stage, fy);
  if (e.drift) stick(ctx, 'drift', snap(e.drift.x) - 1, fy);
  stick(ctx, 'shadow', x, fy);
  if (e.beamA && e.beamA.on) drawBeam(ctx, x + FLAG_LAMP[0], y + FLAG_LAMP[1], e.beamA.ang, e.beamA.hot);
  if (e.glowStacks) stick(ctx, 'haloStacks', x + 100, y + 4);
  const roar = e.charging || e.shudder === 1;
  if (e.charging) stick(ctx, 'jet' + (flick % 3), x + 115, y + 23);

  // Its hull, and what's lit or open on it.
  put(ctx, FLAG_MAP['hull' + stage], x, y);
  if (roar) put(ctx, FLAG_MAP['thrust' + stage], x, y);
  if (e.glowStacks && stage > 1) put(ctx, FLAG_MAP['stacks' + stage], x, y);
  if (stage === 3) {
    if (e.jets || e.steamGuide) put(ctx, FLAG_MAP.valves, x, y);
    if (e.overheat) put(ctx, FLAG_MAP.hot, x, y);
  }
  if (e.bay && stage > 1) put(ctx, FLAG_LISTS['bay' + stage][e.bay < 0.4 ? 0 : e.bay < 0.85 ? 1 : 2], x, y);
  const hot = e.coreOpen ? 1 : 0;
  if (hot) {
    put(ctx, FLAG_MAP['core' + stage], x, y);
    stick(ctx, 'haloCore', x + 13, y + FLAG_PIVOT[1]); // (behind its cannon, so the steel stays steel)
  }

  // Its cannon swings round to where it aims, and settles again afterwards.
  if (e.gunUp === undefined) e.gunUp = 0;
  if (e.aim) e.gunUp = towards(e.gunUp, lift(e.aim.ang), dt * 9);
  else if (e.tip) e.gunUp = towards(e.gunUp, e.tip, dt * 6);
  else if (!hot) e.gunUp = towards(e.gunUp, 0, dt * 2);
  const i = nearest(FLAG_AIMS, e.gunUp);
  const back = e.recoil > 0 ? Math.round((e.recoil / 0.25) * 6) / 4 : 0; // (it kicks back into its housing)
  put(ctx, FLAG_LISTS[`gun${stage}${hot}`][i], x + Math.cos(e.gunUp) * back, y + Math.sin(e.gunUp) * back);
  // Its two armour plates, washed pale for a moment when they're hit.
  e.blades.forEach((B, n) => {
    if (B.hp > 0) (B.flash > 0 ? putPale : put)(ctx, FLAG_MAP[`blade${n}${hot}`], x, y);
  });

  // Its searchlight, and the two guns that swing round just behind the light.
  if (!e.lampGone) {
    if (e.lampUp === undefined) e.lampUp = e.gunsUp = 0.12;
    const a = e.beamA ? lift(e.beamA.ang) : 0.12;
    e.lampUp = e.beamA ? towards(e.lampUp, a < -1.6 ? a + TAU : a, dt * 14) : towards(e.lampUp, 0.12, dt * 2.5);
    const b = e.gunA === null || e.gunA === undefined ? null : lift(e.gunA);
    e.gunsUp = b === null ? towards(e.gunsUp, 0.12, dt * 2.5) : towards(e.gunsUp, b < -1.6 ? b + TAU : b, dt * 14);
    const q = nearest(FLAG_TURNS, e.gunsUp);
    if (e.searchOpen) stick(ctx, 'haloLamp', x + FLAG_LAMP[0], y + FLAG_LAMP[1]);
    put(ctx, FLAG_LISTS.far[q], x, y);
    put(ctx, FLAG_LISTS[e.searchOpen && !(e.beamA && !e.beamA.on) ? 'lamp1' : 'lamp0'][nearest(FLAG_TURNS, e.lampUp)], x, y);
    put(ctx, FLAG_LISTS.near[q], x, y);
  }

  // A broadside: its deck turrets, up out of the hull, each pointing where its
  // shells go (and kicking back as they leave).
  if (e.turrets > 0) {
    const [ax, ay] = FLAG_TURRETS[0];
    const sink = Math.round((1 - e.turrets) * 7 * FLAG_K);
    FLAG_TURRETS.forEach(([tx, ty], n) => {
      const l = BROADSIDE_AT[n ? n + 1 : 0];
      const m = FLAG_LISTS.turret[nearest(FLAG_TURNS, l)];
      const h = m[3] - sink;
      if (h <= 0) return;
      const kick = e.kick > 0 ? 0.75 : 0;
      ctx.drawImage(flagship.pic, m[0], m[1], m[2], h, x + tx - ax + m[4] / FLAG_K + Math.cos(l) * kick, y + ty - ay + (m[5] + sink) / FLAG_K + Math.sin(l) * kick, m[2] / FLAG_K, h / FLAG_K);
    });
  }

  // Fire in its holes, and out of its stacks while they're hot.
  if (e.overheat) for (const [hx, hy] of HOLES) stick(ctx, 'haloHole', x + hx, y + hy);
  else if (stage > 1) for (let n = 0; n < (stage === 2 ? 3 : 7); n++) if (!(e.bay && (n === 3 || n === 4))) stick(ctx, (stage === 2 ? 'small' : 'mid') + ((flick + n * 3) % 4), x + HOLES[n][0], y + HOLES[n][1] + 0.5);
  if (e.glowStacks) for (let n = 0; n < 2; n++) stick(ctx, 'tall' + ((flick + n * 2) % 4), x + STACKS[n][0], y + STACKS[n][1]);

  // What's open to your shots glows, and a ring blinks round it.
  if (e.glowStacks && pulse) stick(ctx, 'ringStacks', x + 100, y + 5);
  if (e.searchOpen && pulse) stick(ctx, 'ringLamp', x + FLAG_LAMP[0], y + FLAG_LAMP[1]);
  if (hot && pulse && e.blades.some((B) => B.hp <= 0)) stick(ctx, 'ringCore', x + 13, y + FLAG_PIVOT[1]);

  if (e.wall) stick(ctx, 'wall' + (flick % 3), x, fy);
  // The steam: dotted lines first, up both sides of each column, then the jets.
  if (e.lane) drawFlagLane(ctx, e.lane, t);
  if (e.ice) drawFlagIce(ctx, e.ice, fy, t);
  if (e.jetLean !== undefined) {
    if (e.jets || e.steamGuide) drawFlagSteam(e, ctx, x, y, jets, t);
  } else if (e.steamGuide && Math.floor(t * 14) % 2 === 0) {
    for (const [grow, col] of [[0.25, 'rgba(20, 28, 40, 0.7)'], [0, '#ffffff']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      for (const jx of jets) for (const side of [-BLAST_W / 2, BLAST_W / 2 - 1]) for (let yy = HUD_H + 4; yy < y + 14; yy += 4) ctx.rect(x + jx + side - grow, yy - grow, 1 + grow * 2, 2 + grow * 2);
      ctx.fill();
    }
  }
  if (e.jets && e.jetLean === undefined) for (const jx of jets) column(ctx, x + jx, y + 15.5, 0, t);

  // Its aim line, from its muzzle.
  if (e.aim) {
    const off = Math.floor(t * 14) % 2 !== 0;
    const c = Math.cos(e.aim.ang);
    const s = Math.sin(e.aim.ang);
    wolfAim(ctx, x + FLAG_PIVOT[0] + c * 4, y + FLAG_PIVOT[1] + s * 4, e.aim.ang, e.aim.lit && off, !e.aim.lit && off);
  }
}

// A jet of steam from (x, y), leaning over by `lean` (0: straight up).
function column(ctx, x, y, lean, t) {
  const f = Math.floor(t * 16) % STEAMS;
  if (!lean) {
    for (let i = 2; i > 0; i--) stick(ctx, 'steamUp' + f, x, y - i * STEAM_LOOP);
    stick(ctx, 'steam' + f, x, y);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-lean);
  for (let i = 4; i > 0; i--) stick(ctx, 'steamUp' + f, 0, -i * STEAM_LOOP);
  stick(ctx, 'steam' + f, 0, 0);
  ctx.restore();
}
// Its swinging jets: first dotted lines straight up and where each will stop,
// arrows between them the way they'll swing; then the steam.
export function drawFlagSteam(e, ctx, x, y, jets, t) {
  const oy = y + 15.5;
  if (e.jets) {
    for (const jx of jets) column(ctx, x + jx, oy, e.jetLean, t);
    return;
  }
  const off = Math.floor(t * 14) % 2;
  const way = Math.sign(e.jetTo);
  const lead = way > 0 ? jets[0] : jets[jets.length - 1]; // (the jet that swings furthest)
  for (const [grow, col] of [[0.3, 'rgba(20, 28, 40, 0.7)'], [0, off ? '#ffffff' : '#ff9a5a']]) {
    ctx.fillStyle = col;
    for (const jx of jets) {
      for (const l of jx === lead ? [0, e.jetTo] : [0]) {
        ctx.save();
        ctx.translate(x + jx, oy);
        ctx.rotate(-l);
        ctx.beginPath();
        const side = l ? (way * -BLAST_W) / 2 : -0.4; // (one line where they stop: beyond it you're safe)
        for (let d = 8; d < 190; d += 5) ctx.rect(side - grow, -d - grow, 0.75 + grow * 2, 2.4 + grow * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    {
      // (an arc of arrowheads: the way they'll swing)
      const jx = lead;
      ctx.beginPath();
      for (let q = 1; q < 6; q++) {
        const l = (e.jetTo * q) / 6;
        const px = x + jx - Math.sin(l) * 46;
        const py = oy - Math.cos(l) * 46;
        const c = Math.cos(l);
        const n = Math.sin(l);
        const put3 = (a, b) => [px - way * a * c - b * n, py + way * a * n - b * c];
        const g2 = grow * 1.4;
        ctx.moveTo(...put3(2.2 + g2, 0));
        ctx.lineTo(...put3(-1.4 - g2, 2 + g2));
        ctx.lineTo(...put3(-1.4 - g2, -2 - g2));
        ctx.closePath();
      }
      ctx.fill();
    }
  }
}
// The blades of ice growing at its plough, each pointing the way it will fly;
// once they're locked they blink, and dashes run on ahead of them.
export function drawFlagIce(ctx, I, fy, t) {
  const blink = I.locked && Math.floor(t * 16) % 2;
  const shape = (grow, from, tip, half) => {
    ctx.beginPath();
    for (const ang of I.angles) {
      const c = Math.cos(ang), s = Math.sin(ang);
      const put2 = (d, w) => [I.x + c * d - s * w, Math.min(fy, I.y + s * d + c * w)];
      ctx.moveTo(...put2(from - grow, 0));
      ctx.lineTo(...put2(from + (tip - from) * 0.45, half + grow));
      ctx.lineTo(...put2(tip + grow * 2, 0));
      ctx.lineTo(...put2(from + (tip - from) * 0.45, -half - grow));
      ctx.closePath();
    }
    ctx.fill();
  };
  const tip = I.r + 2;
  ctx.fillStyle = '#173a66';
  shape(0.4, 2, tip, 1.1);
  ctx.fillStyle = blink ? '#ffd27a' : '#5fb0e8';
  shape(0, 2, tip, 1.1);
  ctx.fillStyle = '#ffffff';
  shape(0, tip * 0.4, tip - 0.5, 0.4);
  if (!I.locked) return;
  for (const [grow, col] of [[0.3, 'rgba(20, 32, 46, 0.7)'], [0, blink ? '#ffd27a' : '#ffffff']]) {
    ctx.fillStyle = col;
    for (const ang of I.angles) {
      ctx.save();
      ctx.translate(I.x, I.y);
      ctx.rotate(ang);
      for (let d = tip + 3; d < tip + 18; d += 5) if (I.y + Math.sin(ang) * d < fy - 1) ctx.fillRect(d - grow, -0.35 - grow, 2 + grow * 2, 0.7 + grow * 2);
      ctx.restore();
    }
  }
}

// The gap in a broadside's next wall: two white dashed lines to be between
// (they blink just before it's fired).
export function drawFlagLane(ctx, L, t) {
  const off = L.soon && Math.floor(t * 16) % 2;
  const edge = Math.min(200, L.out - 8); // (just behind the wall on its way out)
  for (const [grow, col] of [[0.35, 'rgba(20, 32, 46, 0.75)'], [0, off ? '#ffd27a' : '#ffffff']]) {
    ctx.fillStyle = col;
    for (const [gap, from, to] of [[L.gap, 15, edge], [L.last, Math.max(15, edge), 200]]) {
      if (gap === undefined) continue; // (none before the first wall, nor after the last)
      for (const side of [-L.half, L.half]) {
        ctx.save();
        ctx.translate(L.x, L.y);
        ctx.rotate(gap + side);
        ctx.beginPath();
        for (let d = 15; d < to; d += 5) if (d >= from) ctx.rect(-d - grow, -0.45 - grow, 2.5 + grow * 2, 0.9 + grow * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

// Smoke from its stacks (and its holes), and snow off its runners: only for
// show, on their own dice.
function throwing(e, fx, dt, stage, fy) {
  const r = Math.random;
  const often = (n) => r() < dt * n * fx.share;
  if (e.mode === 'dying') return;
  const busy = e.glowStacks || e.shudder || e.charging;
  if (often(busy ? 34 : 13)) {
    const [sx, sy] = STACKS[r() < 0.5 ? 0 : 1];
    if (e.x + sx < VIEW_W + 8) fx.smoke(e.x + sx, e.y + sy - 2, (e.charging ? 40 : 14) + r() * 12, -15 - r() * 10, 1.3 + r() * 1.3);
  }
  if (stage > 1 && often(5 * stage)) {
    const h = HOLES[Math.floor(r() * (stage === 2 ? 3 : 7))];
    fx.smoke(e.x + h[0], e.y + h[1] - 3, 8 + r() * 8, -14 - r() * 10, 0.7 + r() * 0.8);
  }
  if (Math.abs(e.vx) > 4 && often(e.charging ? 90 : 26)) {
    const sx = e.x + [16, 66, 97][Math.floor(r() * 3)] + r() * 14;
    fx.snow(sx, fy - 0.5, 20 + r() * 40, -8 - r() * (e.charging ? 34 : 14), 0.7 + r() * 1.1);
  }
  if (e.dig && often(110)) fx.snow(e.x - 2 + r() * 22, fy - 1, -40 + r() * 60, -30 - r() * 50, 0.9 + r() * 1.5);
}

// The searchlight's beam: three shafts of pale light, one inside another.
function drawBeam(ctx, x, y, ang, hot) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const L = 250;
  for (const [w0, w1, a] of [[1.7, 19, 0.17], [1.2, 12, 0.2], [0.6, 5, 0.3]]) {
    ctx.fillStyle = hot ? `rgba(255, 190, 96, ${a * 1.25})` : `rgba(255, 242, 200, ${a})`; // (amber once it has you)
    ctx.beginPath();
    ctx.moveTo(x - s * w0, y + c * w0);
    ctx.lineTo(x + c * L - s * w1, y + s * L + c * w1);
    ctx.lineTo(x + c * L + s * w1, y + s * L - c * w1);
    ctx.lineTo(x + s * w0, y - c * w0);
    ctx.closePath();
    ctx.fill();
  }
}

// ---------------------------------------------------------------- what flies off
// Where each piece goes: [sideways, up or down, seconds, the blast it ends in,
// how fast it turns].
const OFF = {
  blade0: [-46, -62, 0.9, 0, 11],
  blade1: [-58, -30, 0.8, 0, 13],
  plate: [-34, -78, 1.1, 0.4, 6],
  shoulder: [-10, -84, 1.2, 0.45, 5],
  mast: [26, -46, 1.1, 0, 5],
  lamp: [-22, -92, 1.2, 0.5, 9],
};
export function flingOff(e, id, g) {
  const b = flagship.bits[id];
  if (!b) return;
  const [dx, dy, life, blast, spin] = OFF[id];
  const [ax, ay] = FLAG_BITS[id].at;
  const r = () => 0.8 + Math.random() * 0.4;
  g.fx.piece(b, e.x + ax, e.y + ay, dx * r(), dy * r(), { life, blast, burn: blast ? 0.8 : 0.3, spin, pull: 150, shards: CREAM, from: 0 });
}
const CREAM = ['#fbf6e2', '#d9d4b8', '#a39d83', '#4c473a'];
const HOT = ['#ffe9b0', '#ffb450', '#e8632a', '#8a2a18'];

// What the fight throws (snow, sparks, steam, scraps: all thrown with the
// game's dice, as ever) turned into the new look's own.
const KIND = new Map();
export function kindOf(kind, colors) {
  for (const c of colors) KIND.set(c, kind);
}
export function restyle(g, from) {
  const fx = g.fx;
  const r = Math.random;
  for (const p of g.particles.splice(from)) {
    const kind = KIND.get(p.color);
    if (kind === 'snow') fx.snow(p.x, p.y, p.vx, p.vy, 0.7 + r() * 1.1);
    else if (kind === 'steam') fx.snow(p.x, p.y, p.vx * 0.6, p.vy * 0.6 - 14, 0.9 + r() * 1.2);
    else if (kind === 'smoke') continue; // (it smokes by itself: throwing())
    else if (kind === 'cream') fx.debris(p.x, p.y, 1, CREAM, 70);
    else fx.spark(p.x, p.y, p.vx * 1.4, p.vy * 1.4, p.life * 0.7);
  }
}
export function scraps(g, x, y, n, kind, speed) {
  g.fx.debris(x, y, Math.ceil(n * 0.6 * g.fx.share), kind === 'hot' ? HOT : kind === 'cream' ? CREAM : SCRAP, speed * 0.8, kind === 'hot');
}
const SCRAP = ['#c4ca8c', '#879250', '#76808c', '#22262f'];

// ---------------------------------------------------------------- its shots
const heading = (vx, vy) => (Math.round(Math.atan2(vy, vx) / (TAU / HEADINGS)) + HEADINGS) % HEADINGS;
export function drawFlagDrill(ctx, s) {
  stick(ctx, `drill${heading(s.vx, s.vy)}_${Math.floor(s.t * 24) % 3}`, s.x, s.y);
}
export function drawFlagShell(ctx, s) {
  const n = HEADINGS * 2;
  stick(ctx, 'brass' + ((Math.round(Math.atan2(s.vy, s.vx) / (TAU / n)) + n) % n), s.x, s.y);
}
// A drill torpedo tunnelling, about to rise, and bursting up.
export function drawFlagMole(e, ctx, snap, g) {
  const fy = g.terrain.floorY;
  const x = snap(e.cx);
  for (const q of e.trail) stick(ctx, 'furrow' + q.r, q.x, fy);
  if (e.mode === 'rise') {
    const t = e.timer;
    const sink = t > 0.36 ? (t - 0.36) * 70 : 0; // (the ice falls back into the snow)
    if (t < 0.5) {
      ctx.globalAlpha = t > 0.4 ? (0.5 - t) * 10 : 1;
      const top = Math.max(0, 128 - (fy - e.cy)); // (only as high as the drill has got)
      stick(ctx, 'plume' + (Math.floor(t * 20) % 2), x, fy, 0, top);
      ctx.globalAlpha = 1;
    }
    stick(ctx, 'spikes', x, fy, sink);
    stick(ctx, 'heap' + (Math.floor(t * 12) % 3), x - 7, fy, sink * 0.5);
    stick(ctx, 'heap' + (Math.floor(t * 12 + 1) % 3), x + 7, fy, sink * 0.5);
    if (e.cy > -10) stick(ctx, 'drill12_' + (Math.floor(e.t * 24) % 3), x, e.cy);
    return;
  }
  const locked = e.mode === 'lock';
  const lit = locked && Math.floor(e.t * 16) % 2 === 0;
  const tx = snap(e.tx);
  const run = (e.t * (locked ? 40 : 18)) % 5;
  ctx.globalAlpha = locked ? 1 : 0.85;
  for (let y = fy - 6 - run; y > HUD_H + 3; y -= 5) stick(ctx, lit ? 'up1' : 'up0', tx, y);
  ctx.globalAlpha = 1;
  wolfRing(ctx, tx, fy, locked ? 9 : 11, locked ? 3 : 3.7, lit);
  const way = e.v < 0 ? -1 : 1;
  const f = Math.floor(e.t * 18) % 3;
  if (!locked) stick(ctx, `nose${way}_${f}`, x + way * 4, fy);
  stick(ctx, 'heap' + f, x - way * 2 + (locked ? (Math.random() - 0.5) * 0.75 : 0), fy);
  if (Math.random() < 0.7 * g.fx.share) g.fx.snow(e.cx - way * 2, fy - 3, -way * (10 + Math.random() * 40), -20 - Math.random() * 40, 0.7 + Math.random());
}
export function drawFlagCinder(e, ctx, snap) {
  const f = Math.min(1, e.t / (e.up + e.fall));
  const lit = f > 0.6 && Math.floor(e.t * 12) % 2 === 0;
  const x = snap(e.tx);
  const run = (e.t * 14) % 5;
  ctx.globalAlpha = f > 0.6 ? 1 : 0.8;
  for (let y = HUD_H + 1 + run; y < e.gy - 5; y += 5) stick(ctx, lit ? 'arrow1' : 'arrow0', x, y);
  ctx.globalAlpha = 1;
  wolfRing(ctx, x, e.gy, 6 + 4 * (1 - f), 2 + 1.5 * (1 - f), lit);
  if (e.cy < -8) return;
  const rising = e.t < e.up;
  const vx = rising ? (e.tx - e.sx) / e.up : 0;
  const vy = rising ? (2 * (e.top - e.sy) * (1 - e.t / e.up)) / e.up : 1;
  stick(ctx, `cinder${heading(vx, vy)}_${Math.floor(e.t * 14) % 2}`, e.cx, e.cy);
}
// Its burnt-out wreck, small fires still in it.
export function drawFlagWreck(e, ctx, x, y, g) {
  put(ctx, FLAG_MAP.wreck, x, y);
  const flick = Math.floor(g.time * 12);
  for (let n = 0; n < 7; n++) stick(ctx, (n % 2 ? 'mid' : 'tall') + ((flick + n * 3) % 4), x + HOLES[n][0], y + HOLES[n][1] + 0.5);
  if (Math.random() < 0.3 * g.fx.share) {
    const h = HOLES[Math.floor(Math.random() * 7)];
    g.fx.smoke(e.x + h[0], e.y + h[1] - 3, 6 + Math.random() * 8, -16 - Math.random() * 12, 1.2 + Math.random() * 1.4);
  }
}
