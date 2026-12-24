import { Strips } from './strips.js?v=0.55.0';
import { VIEW_W, VIEW_H } from './config.js?v=0.55.0';
import { seeded } from './util.js?v=0.55.0';
import { look } from './look.js?v=0.55.0';
import { bergPicture, splinterArt } from './ice.js?v=0.55.0';
import { device } from './canyon2.js?v=0.55.0';

// Frostring in the new look (level 3's redesign; the owner's pick "A: Ring
// of Ice" of four concept pictures, tools/look/frost-concepts.js): you fly
// low over a giant planet's rings as a small cold sun comes up behind it.
// Layers back to front:
//   1 the sky, the far side of the rings arching over it, the planet's dark
//     limb with its thin bright edge of air, the sun, and the ring's plain
//     running away to the horizon, the sun's path glittering on it (one
//     picture: none of it moves)
//   2 glints on the sun's path, twinkling
//   3 the plain's loose bergs in rows, the further the slower
//   4 now and then a far-off tug of the Ice Harvesters, towing a berg along
//     the horizon, its lamp blinking
//   5 in front of everything: a few flakes of ice drifting past.
// The crystals you can crash into are terrain.js's (painted by ice.js).

const HZ = 92; // the horizon (game y)
const SUN = { x: 150, y: 74 };
const PLANET = { x: 92, y: 190, r: 142 }; // (only its lit edge shows)
const L = VIEW_W * 2; // (each row of bergs repeats every two screens)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hash = (x, y) => {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const u = x - xi, v = y - yi;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(xi, yi) * (1 - a) + hash(xi + 1, yi) * a) * (1 - b) + (hash(xi, yi + 1) * (1 - a) + hash(xi + 1, yi + 1) * a) * b;
};
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.15;
const SKY = [[0, hex('#070c1c')], [0.45, hex('#0f1a34')], [0.7, hex('#26365e')], [0.9, hex('#5a668e')], [1, hex('#a8a4bc')]];
const ramp = (stops, t) => {
  t = clamp(t);
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  return mix3(stops[i][1], stops[i + 1][1], clamp((t - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
};
const C = Object.fromEntries(Object.entries({
  archCold: '#53688e', archWarm: '#e6dce8', air: '#5a94c4', airHot: '#fff0e0', night: '#0e1a34', night2: '#25365c',
  limb: '#4f8cc0', limbHot: '#e8dcec', deep: '#0c1830', band: '#3b5a86', path: '#b8bcd8', mist: '#9aa4c8',
}).map(([n, c]) => [n, hex(c)]));

// The rows of bergs, far to near: how far down the plain (0 the horizon, 1
// the bottom of the screen), how many, how fast.
const ROWS = [[0.05, 46, 1.2], [0.12, 40, 2], [0.22, 32, 3.2], [0.36, 26, 5], [0.54, 20, 7.5], [0.76, 15, 10.5], [0.97, 11, 14]];

const SLOW = 3; // (the furthest rows hardly move: they're kept in one picture with the sky, repainted a strip a frame, see strips.js)

const made = new Map();
export function ringArt(k) {
  while (!made.has(k)) ringStep(k);
  return made.get(k);
}
// Paints the next part only (false once it's all done): see ahead.js.
const making = new Map();
export function ringStep(k) {
  if (made.has(k)) return false;
  if (!making.has(k)) making.set(k, layers(k));
  if (making.get(k).next().done) making.delete(k);
  return !made.has(k);
}

function* layers(k) {
  const sky = document.createElement('canvas');
  sky.width = VIEW_W;
  sky.height = VIEW_H;
  sky.hi = document.createElement('canvas');
  sky.hi.width = VIEW_W * k;
  sky.hi.height = VIEW_H * k;
  const o = sky.hi.getContext('2d', { alpha: false });
  // Paints rows y0..y1 in half-pixel cells, shades held to a few steps with
  // an ordered dither between them. fn(x, y): [r, g, b] or with an alpha.
  function* cells(y0, y1, fn, step = 14) {
    const n = Math.max(1, Math.round(k / 2));
    const W = VIEW_W * k;
    const band = 12; // (game pixels painted at a time)
    for (let top = y0; top < y1; top += band) {
      const h = Math.min(band, y1 - top) * k;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = h;
      const x2 = c.getContext('2d');
      const img = x2.createImageData(W, h);
      const buf = new Uint32Array(img.data.buffer);
      for (let py = 0; py < h; py += n) {
        const y = top + (py + n / 2) / k;
        const by = ((top * k + py) / n) & 3;
        for (let px = 0; px < W; px += n) {
          const col = fn((px + n / 2) / k, y);
          if (!col) continue;
          const th = (BAYER[by * 4 + ((px / n) & 3)] + 0.5) / 16;
          const q = (v) => Math.min(255, Math.floor(v / step + th) * step);
          const a = col.length > 3 ? Math.round((Math.floor(clamp(col[3]) * 12 + th) / 12) * 255) : 255;
          const v = ((Math.min(255, a) << 24) | (q(col[2]) << 16) | (q(col[1]) << 8) | q(col[0])) >>> 0;
          for (let yy = py; yy < Math.min(h, py + n); yy++) for (let xx = px; xx < Math.min(W, px + n); xx++) buf[yy * W + xx] = v;
        }
      }
      x2.putImageData(img, 0, 0);
      o.drawImage(c, 0, top * k);
      yield;
    }
  }
  const glow = (x, y, rad, color, a, sx = 1, sy = 1) => {
    o.save();
    o.globalCompositeOperation = 'lighter';
    o.translate(x * k, y * k);
    o.scale(sx, sy);
    const g = o.createRadialGradient(0, 0, 0, 0, 0, rad * k);
    const [r, gg, b] = hex(color);
    for (const [t, q] of [[0, 1], [0.15, 0.6], [0.4, 0.22], [0.7, 0.06], [1, 0]]) g.addColorStop(t, `rgba(${r},${gg},${b},${a * q})`);
    o.fillStyle = g;
    o.fillRect(-rad * k, -rad * k, rad * 2 * k, rad * 2 * k);
    o.restore();
  };
  // ---- the sky and its stars ----
  yield* cells(0, HZ + 1, (x, y) => {
    const d = Math.hypot((x - SUN.x) * 0.7, (y - SUN.y) * 1.25);
    return ramp(SKY, clamp(0.98 - d / 92) * 0.75 + clamp(y / HZ) * 0.25);
  });
  const r = seeded(5);
  for (let i = 0; i < 130; i++) {
    const x = Math.floor(r() * VIEW_W * 2) / 2, y = Math.floor(r() * 62 * 2) / 2, b = r();
    o.fillStyle = b > 0.9 ? '#e8eefc' : b > 0.55 ? '#7f8fb4' : '#3a4668';
    o.fillRect(x * k, y * k, k / 2, k / 2);
    if (b > 0.96) {
      o.fillRect((x - 0.5) * k, y * k, 1.5 * k, k / 2);
      o.fillRect(x * k, (y - 0.5) * k, k / 2, 1.5 * k);
    }
  }
  // ---- the far side of the rings, arching over the sky ----
  yield* cells(10, HZ, (x, y) => {
    const q = Math.hypot((x - PLANET.x) / 176, (y - 104) / 92);
    if (q < 0.72 || q > 1 || Math.abs(q - 0.9) < 0.008) return null;
    const band = noise(q * 60, 2) * 0.6 + noise(q * 19, 8) * 0.4;
    const warm = clamp(1 - Math.abs(x - SUN.x) / 120);
    return [...mix3(C.archCold, C.archWarm, warm * 0.7), (0.1 + band * 0.42) * (0.4 + warm * 0.45)];
  });
  // ---- the planet's limb ----
  yield* cells(42, HZ, (x, y) => {
    const d = PLANET.r - Math.hypot(x - PLANET.x, y - PLANET.y);
    if (d < -5) return null;
    const near = clamp(1 - Math.hypot(x - SUN.x, y - SUN.y) / 100);
    if (d < 0) return [...mix3(C.air, C.airHot, near), (0.35 + near * 0.6) * (1 + d / 5) ** 2];
    const b = fbm(x / 30, (PLANET.r - d) / 5) * 0.5;
    return mix3(mix3(C.night, C.night2, b + near * 0.25), mix3(C.limb, C.limbHot, near), Math.exp(-d / 4) * (0.4 + near * 0.5));
  });
  glow(SUN.x, SUN.y, 70, '#8c9ce0', 0.5, 1.5, 0.8);
  glow(SUN.x, SUN.y, 24, '#fff0dc', 0.85);
  glow(SUN.x, SUN.y, 90, '#dce0ff', 0.5, 1.6, 0.05);
  o.fillStyle = '#fff6e0';
  o.beginPath();
  o.arc(SUN.x * k, SUN.y * k, 4 * k, 0, 7);
  o.fill();
  yield;
  // ---- the ring's plain, in perspective ----
  yield* cells(HZ, VIEW_H, (x, y) => {
    const t = (y - HZ + 0.6) / (VIEW_H - HZ);
    const z = 1 / t;
    const wx = (x - 104) * z * 0.12;
    const band = noise(z * 6 + wx * 0.02, 3) * 0.55 + noise(z * 17, 9) * 0.3;
    const path = Math.exp(-(((x - SUN.x) / (7 + t * 62)) ** 2));
    const g = fbm(wx * 1.5, z * 9);
    let c = mix3(C.deep, C.band, clamp(band * 0.75 + (g - 0.5) * 0.7 - t * 0.25));
    c = mix3(c, C.path, path * (0.62 - t * 0.35) * (0.45 + g));
    return mix3(c, C.mist, Math.exp(-t * 14) * 0.65);
  });
  // ---- the rows of bergs ----
  const rows = [];
  let seed = 40;
  for (const [t, n, speed] of ROWS) {
    const size = 0.7 + t * 9;
    const h = Math.ceil(size * 1.3 + 3);
    const y = Math.round(HZ + 0.5 + t * (VIEW_H - HZ) - h * 0.62);
    const pic = document.createElement('canvas');
    pic.width = L;
    pic.height = h;
    pic.hi = document.createElement('canvas');
    pic.hi.width = L * k;
    pic.hi.height = h * k;
    const c = pic.hi.getContext('2d');
    for (let i = 0; i < n; i++) {
      const s = size * (0.45 + r() * 0.75);
      const w = Math.max(0.5, s * 1.9), bh = Math.max(0.5, s * 1.05);
      const x = Math.round(((i + r() * 0.8) / n) * L * 2) / 2;
      const by = Math.round((h - bh) * (0.25 + r() * 0.75) * 2) / 2;
      if (s < 1.6) {
        // (the furthest: a pale fleck with a dark underside)
        for (const at of [x, x - L]) {
          c.fillStyle = r() < 0.25 ? '#aab8d4' : r() < 0.5 ? '#6480aa' : '#3e5680';
          c.fillRect(at * k, by * k, Math.max(1, Math.round(w * 2) / 2) * k, k / 2);
          c.fillStyle = '#0f1c38';
          c.fillRect(at * k, (by + 0.5) * k, Math.max(1, Math.round(w * 2) / 2) * k, k / 2);
        }
        continue;
      }
      const p = bergPicture(Math.max(2, Math.round(w)), Math.max(2, Math.round(bh)), seed++, k, ['#16264a', 0.74 - t * 0.12]);
      for (const at of [x, x - L]) c.drawImage(p.hi, Math.round(at * k), Math.round(by * k)); // (twice: it joins up where it repeats)
      if (i % 5 === 4) yield;
    }
    rows.push({ pic, y, speed });
    yield;
  }
  // ---- the tug, far off, a berg on its line ----
  const tug = document.createElement('canvas');
  tug.width = 26;
  tug.height = 8;
  tug.hi = document.createElement('canvas');
  tug.hi.width = 26 * k;
  tug.hi.height = 8 * k;
  const g = tug.hi.getContext('2d');
  const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x * k, y * k, w * k, h * k); };
  box(0, 3.5, 6, 2, '#1c2238');
  box(1, 2.5, 3, 1, '#1c2238');
  box(1.5, 1, 0.5, 1.5, '#1c2238');
  box(0, 3.5, 6, 0.5, '#6c6a78');
  box(3.5, 4, 1.5, 0.5, '#a88440');
  box(6, 4.5, 8, 0.25, '#2a3452');
  g.drawImage(bergPicture(11, 7, 900, k, ['#2c3c66', 0.68]).hi, 14 * k, k);
  yield;
  splinterArt(k); // (what a cluster of crystals bursts into)
  made.set(k, { sky, rows, tug });
}

export class IceRing {
  constructor() {
    this.t = 0;
    this.slow = new Strips();
    this.r = seeded(3303);
    this.x = ROWS.map(() => 0);
    this.tug = null;
    this.tugT = 7;
    this.flakes = [];
    for (let i = 0; i < 16; i++) this.flakes.push({ x: this.r() * VIEW_W, y: this.r() * VIEW_H, vx: 24 + this.r() * 46, vy: 1 + this.r() * 5, len: 0.5 + this.r() * 1.6 });
    ringArt(look.k); // (painted now, as the level starts, if it isn't yet)
  }

  update(dt) {
    this.t += dt;
    for (let i = 0; i < ROWS.length; i++) this.x[i] = (this.x[i] + ROWS[i][2] * dt) % L;
    if (this.tug) {
      this.tug.x -= 5 * dt;
      if (this.tug.x < -30) this.tug = null;
    } else if ((this.tugT -= dt) <= 0) {
      this.tugT = 14 + this.r() * 12;
      this.tug = { x: VIEW_W + 4 };
    }
    for (const f of this.flakes) {
      f.x -= f.vx * dt;
      f.y += f.vy * dt;
      if (f.x < -4 || f.y > VIEW_H + 2) {
        f.x = VIEW_W + this.r() * 12;
        f.y = this.r() * VIEW_H;
      }
    }
  }

  // Everything behind the fight. (Each layer is copied pixel for pixel from
  // a copy at the screen's own size, like the canyon's.)
  draw(ctx, snap) {
    const A = ringArt(look.k);
    const m = ctx.getTransform();
    const sc = m.a;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const W = Math.round(VIEW_W * sc);
    const mx = Math.round(m.e), my = Math.round(m.f);
    // A row's copy, from x0 on (only the part on the screen: handing a phone
    // the whole two screens' worth every frame cost it a third of its speed).
    const row = (c, i, at, x0, y0) => {
      const pic = device(A.rows[i].pic, sc);
      const y = y0 + Math.round(A.rows[i].y * sc);
      const from = Math.round((at / L) * pic.width) % pic.width;
      const n = Math.min(W, pic.width - from);
      c.drawImage(pic, from, 0, n, pic.height, x0, y, n, pic.height);
      if (n < W) c.drawImage(pic, 0, 0, W - n, pic.height, x0 + n, y, W - n, pic.height);
    };
    this.slow.draw(ctx, W, Math.round(VIEW_H * sc), mx, my, A, () => this.x.slice(0, SLOW), (c, at) => {
      c.imageSmoothingEnabled = false;
      c.drawImage(device(A.sky, sc), 0, 0);
      for (let i = 0; i < SLOW; i++) row(c, i, at[i], 0, 0);
    });
    // the sun's path glitters
    for (let i = 0; i < 12; i++) {
      const n = Math.floor(this.t * 3 + i * 0.37);
      const t = 0.03 + hash(i, n) ** 2 * 0.75;
      const x = SUN.x + (hash(n, i + 40) - 0.5) * (12 + t * 90);
      ctx.fillStyle = t < 0.25 ? '#f4f0f6' : '#c4cfe6';
      ctx.fillRect(Math.round(m.e + x * sc), Math.round(m.f + (HZ + t * (VIEW_H - HZ)) * sc), Math.round((0.5 + t * 2) * sc), Math.max(1, Math.round(0.5 * sc)));
    }
    if (this.tug) {
      const x = Math.round(m.e + this.tug.x * sc), y = Math.round(m.f + (HZ - 5) * sc);
      ctx.drawImage(device(A.tug, sc), x, y);
      if (Math.floor(this.t * 1.6) % 2 === 0) {
        ctx.fillStyle = '#ff7a5a';
        ctx.fillRect(x + Math.round(1.5 * sc), y + Math.round(0.5 * sc), Math.round(0.5 * sc), Math.round(0.5 * sc));
      }
    }
    for (let i = SLOW; i < A.rows.length; i++) row(ctx, i, this.x[i], mx, my);
    ctx.restore();
  }

  drawFront(ctx, snap) {
    ctx.fillStyle = 'rgba(214,228,250,0.45)';
    for (const f of this.flakes) ctx.fillRect(snap(f.x), snap(f.y), f.len, 1 / look.k);
  }
}
