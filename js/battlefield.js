import { VIEW_W, VIEW_H } from './config.js?v=0.57.0';
import { seeded } from './util.js?v=0.57.0';
import { newPicture } from './picture.js?v=0.57.0';

// The White Front in the new look (level 4's lift, step 1): the same battle
// on the same frozen plain, painted twice as finely and lit by its low cold
// sun, everything far off paler and hazier so the grey Iron Wolves stand out.
// The sun is up on the right: slopes facing right are lit, the rest blue.
export const SUN = { x: 148, y: 25 };
export const FAR_L = 416; // (the far view repeats every two screens)
export const FOOT = 107; // where the glacier meets the frozen lake (game y)
export const SNOW = 131; // the top of the snowfield
export const GROUND_L = 832; // (the snowfield repeats every four)
export const GROUND_TOP = 107; // the ground strip's top edge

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
// Smooth noise that repeats every `per` steps across (so a layer joins up).
const noise = (x, y, per = 1e9) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const x0 = ((xi % per) + per) % per, x1 = (x0 + 1) % per;
  return (hash(x0, yi) * (1 - a) + hash(x1, yi) * a) * (1 - b) + (hash(x0, yi + 1) * (1 - a) + hash(x1, yi + 1) * a) * b;
};
const ridge = (x, y, per) => 1 - Math.abs(noise(x, y, per) * 2 - 1);
// Makes any pattern join up where a layer repeats: near its right end it
// melts into what comes before its left end.
const looped = (f, x, len, over = 30) => {
  const t = smooth(len - over, len, x);
  return t <= 0 ? f(x) : f(x) * (1 - t) + f(x - len) * t;
};
const ramp = (stops, t) => {
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  return mix(stops[i][1], stops[i + 1][1], clamp((t - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
};
const C = Object.fromEntries(Object.entries({
  high: '#5f86ba', mid: '#93b6da', low: '#cfe0ee', glow: '#fbeedd', ring: '#f2f6fc', cloud: '#f6fafd', cloudLow: '#b4c9df',
  snowLit: '#fdfaf3', snow: '#e6eff7', snowBlue: '#b3cbe3', shade: '#86a6cb', deep: '#6388b6', rock: '#6f86a8', rockLit: '#a9b6c8',
  iceLit: '#f4fbfd', ice: '#c3def0', iceBlue: '#8fbcdf', iceDeep: '#5a8fc2', crevasse: '#3f74aa', lake: '#c2d9ea', lakeFar: '#dfeaf3', lakeNear: '#a5c5de',
}).map(([n, c]) => [n, hex(c)]));
const SKY = [[0, C.high], [0.45, C.mid], [0.85, C.low], [1, C.low]];

const pic = (w, h, k) => {
  const c = newPicture(w, h);
  c.hi = newPicture(w * k, h * k);
  return c;
};
// Paints a picture pixel by pixel, a band at a time. fn(x, y, th): [r, g, b]
// or [r, g, b, alpha] at a game position (th: the dither's threshold there,
// for shades held to a few steps), or null. cell: sharp pixels per dot.
function* paint(c, y0, y1, k, cell, fn) {
  const W = c.hi.width;
  const o = c.hi.getContext('2d');
  for (let top = y0; top < y1; top += 8) {
    const h = Math.min(8, y1 - top) * k;
    const img = o.getImageData(0, top * k, W, h);
    const buf = new Uint32Array(img.data.buffer);
    for (let py = 0; py < h; py += cell) {
      const y = top + (py + cell / 2) / k;
      const row = (((top * k + py) / cell) & 3) * 4;
      for (let px = 0; px < W; px += cell) {
        const col = fn((px + cell / 2) / k, y, BAYER[row + ((px / cell) & 3)]);
        if (!col) continue;
        const a = col.length > 3 ? col[3] : 1;
        if (a <= 0) continue;
        for (let yy = py; yy < py + cell; yy++) {
          for (let xx = px; xx < px + cell; xx++) {
            const p = yy * W + xx, old = buf[p];
            if (a >= 1 || !(old >>> 24)) buf[p] = ((Math.round(Math.min(1, a) * 255) << 24) | (col[2] << 16) | (col[1] << 8) | col[0]) >>> 0;
            else buf[p] = ((255 << 24) | (((old >> 16) & 255) * (1 - a) + col[2] * a) << 16 | (((old >> 8) & 255) * (1 - a) + col[1] * a) << 8 | ((old & 255) * (1 - a) + col[0] * a)) >>> 0;
          }
        }
      }
    }
    o.putImageData(img, 0, top * k);
    yield;
  }
}
// A shade from a list, 0 (dark) to 1 (light), dithered between steps.
const shade = (list, v, th) => list[clamp(Math.floor(v * list.length - 0.5 + th), 0, list.length - 1)];
const shades = (stops, n) => Array.from({ length: n }, (_, i) => ramp(stops, i / (n - 1)));

// where the defenders' bunkers stand along the glacier
const LINE = [[30, 'aa'], [78, 'light'], [130, 'aa'], [174, 'mast'], [238, 'aa'], [286, 'aa'], [338, 'light'], [380, 'aa']];

const made = new Map();
const making = new Map();
export function battleArt(k) {
  while (!made.has(k)) battleStep(k);
  return made.get(k);
}
export function battleStep(k) {
  if (made.has(k)) return false;
  if (!making.has(k)) making.set(k, layers(k));
  if (making.get(k).next().done) making.delete(k);
  return !made.has(k);
}

function* layers(k) {
  const half = Math.max(1, Math.round(k / 2));
  const A = {};

  // ---- the sky: cold blue, warm low down round the sun, thin high cloud,
  // the ring you freed arching over it, the sun in its halo of ice ----
  const sky = (A.sky = pic(VIEW_W, VIEW_H, k));
  const skyAt = (x, y) => {
    const d = Math.hypot((x - SUN.x) * 0.8, y - SUN.y);
    return mix(ramp(SKY, clamp(y / 92)), C.glow, Math.exp(-d / 34) * 0.6 + smooth(60, 100, y) * 0.22);
  };
  yield* paint(sky, 0, VIEW_H, k, half, (x, y, th) => {
    let c = skyAt(x, y);
    // the ring
    const u = Math.hypot((x - 78) / 190, (y - 134) / 112);
    if (u > 0.86 && u < 1.04) {
      const band = noise(u * 90, 1) * 0.6 + noise(u * 31, 5) * 0.4;
      const gap = Math.abs(u - 0.965) < 0.008 ? 0 : 1;
      c = mix(c, C.ring, band * gap * smooth(0.86, 0.9, u) * smooth(1.04, 1.0, u) * 0.75 * smooth(88, 40, y));
    }
    // high cloud, combed by the wind
    const w = noise(x / 34 + y / 60, y / 4.2 + x / 90) * 0.6 + noise(x / 11, y / 1.6 + x / 40) * 0.4;
    c = mix(c, C.cloud, smooth(0.52, 0.86, w) * 0.5 * smooth(2, 16, y) * smooth(92, 62, y));
    const n = 5;
    return [0, 1, 2].map((i) => Math.min(255, Math.floor(c[i] / n + th) * n));
  });
  {
    const o = sky.hi.getContext('2d');
    const light = (r, col, a, sx = 1, sy = 1) => {
      o.save();
      o.translate(SUN.x * k, SUN.y * k);
      o.scale(sx, sy);
      const g = o.createRadialGradient(0, 0, 0, 0, 0, r * k);
      for (const [t, q] of [[0, 1], [0.2, 0.55], [0.5, 0.18], [1, 0]]) g.addColorStop(t, `rgba(${col},${a * q})`);
      o.fillStyle = g;
      o.fillRect(-r * k, -r * k, 2 * r * k, 2 * r * k);
      o.restore();
    };
    light(46, '255,246,228', 0.75);
    light(60, '255,250,240', 0.5, 0.07, 1); // the pillar
    light(70, '255,250,240', 0.35, 1, 0.05);
    for (const [r, w, col] of [[22.6, 0.75, 'rgba(232,170,130,0.35)'], [23.4, 0.9, 'rgba(255,246,226,0.55)'], [24.3, 0.6, 'rgba(190,214,240,0.35)']]) {
      o.strokeStyle = col;
      o.lineWidth = w * k;
      o.beginPath();
      o.arc(SUN.x * k, SUN.y * k, r * k, 0, 7);
      o.stroke();
    }
    for (const s of [-23.4, 23.4]) {
      o.save();
      o.translate((SUN.x + s) * k, SUN.y * k);
      o.scale(1.5, 1);
      const g = o.createRadialGradient(0, 0, 0, 0, 0, 5 * k);
      g.addColorStop(0, 'rgba(255,240,214,0.95)');
      g.addColorStop(0.4, 'rgba(255,236,206,0.4)');
      g.addColorStop(1, 'rgba(255,236,206,0)');
      o.fillStyle = g;
      o.fillRect(-5 * k, -5 * k, 10 * k, 10 * k);
      o.restore();
    }
    o.fillStyle = '#fffdf6';
    o.beginPath();
    o.arc(SUN.x * k, SUN.y * k, 4.4 * k, 0, 7);
    o.fill();
    yield;
  }

  // ---- the mountains: two ranges, snow on every ledge, gullies running
  // down from the ridges, rock in the steep shade ----
  const range = function* (c, base, seed, height, scale, haze) {
    const per = (n) => Math.round(FAR_L / n);
    const top = new Float32Array(FAR_L * k + 1);
    for (let i = 0; i < top.length; i++) {
      const x = i / k;
      const big = ridge(x / scale, seed, per(scale));
      const mid = ridge((x * 2.6) / scale + 0.4, seed + 9, Math.round((FAR_L * 2.6) / scale));
      const fine = noise(x / 2, seed + 20, per(2));
      top[i] = base - height * (0.25 + big ** 1.6 * 0.6 + mid * 0.24 * (0.4 + big)) - fine * 1.1;
    }
    const lit = shades([[0, C.deep], [0.3, C.shade], [0.55, C.snowBlue], [0.8, C.snow], [1, C.snowLit]], 7);
    const g = scale / 7;
    const Pg = Math.round(FAR_L / g), Ph = Math.round((FAR_L * 2.3) / g);
    // the face as a surface: gullies leaning away from the nearest ridge
    const face = (x, y, dep) => {
      const lean = noise(x / scale, seed + 3, per(scale)) - 0.5;
      const X = x + dep * lean * 1.5;
      return ridge(X / g, dep / (g * 5) + seed, Pg) * 1.0 + ridge((X * 2.3) / g + 5, dep / (g * 2) + seed, Ph) * 0.5;
    };
    yield* paint(c, 40, FOOT, k, 1, (x, y, th) => {
      const i = Math.min(top.length - 1, Math.floor(x * k));
      const dep = y - top[i];
      if (dep < 0) return null;
      const e = 0.5;
      const f0 = face(x, y, dep);
      const slope = (face(x + e, y, dep) - f0) / e; // (rising to the right: turned from the sun)
      const side = (top[Math.min(top.length - 1, i + k * 2)] - top[Math.max(0, i - k * 2)]) / 4;
      let v = 0.56 - slope * g * 0.42 + clamp(side, -1.4, 1.4) * 0.17 + (f0 - 0.9) * 0.12;
      if (dep < 0.5) v = side > 0 ? 1 : 0.8; // a lit edge along the ridge
      let col = shade(lit, clamp(v, 0, 0.999), th);
      // bare rock where it's steep and in shade
      if (v < 0.4 && noise(x * 1.7, y * 0.9 + seed) > 0.52 + dep / 140) col = mix(col, C.rock, 0.5);
      // mist lying at its foot, and the air between
      const m = clamp(haze + smooth(base - 26, base + 4, y) * 0.62);
      return mix(col, mix(skyAt(x % VIEW_W, 84), C.lakeFar, 0.4), Math.floor(m * 14 + th * 0.9) / 14);
    });
  };
  A.far = pic(FAR_L, FOOT, k);
  yield* range(A.far, 97, 11, 50, 52, 0.42);
  yield* range(A.far, 104, 41, 36, 35, 0.2);

  // ---- the glacier: a broken cliff of ice, each block leaning its own way,
  // snow on top, blue light deep in the cracks ----
  const gl = (A.glacier = pic(FAR_L, 40, k)); // (its picture starts at y 71)
  const G0 = 71;
  const r = seeded(29);
  const blocks = [];
  for (let x = 0; x < FAR_L; ) {
    let w = 4.5 + r() * r() * 13 + r() * 3;
    if (FAR_L - (x + w) < 4.5) w = FAR_L - x;
    const tall = noise(x / 26, 71, 16);
    blocks.push({ x, w, top: 88 - tall * 14 - r() * 5, tilt: (r() - 0.5) * 0.5, turn: r(), lean: (r() - 0.5) * 0.18, step: r() < 0.4 ? 0.3 + r() * 0.4 : 0, drop: 2 + r() * 5, id: blocks.length });
    x += w;
  }
  // (each bunker gets a level shelf of ice)
  for (const [at] of LINE) {
    const under = blocks.filter((b) => b.x < at + 9 && b.x + b.w > at - 9);
    const level = Math.min(...under.map((b) => b.top));
    for (const b of under) Object.assign(b, { top: level, tilt: 0, step: 0 });
  }
  const topAt = (b, x) => b.top + (x - b.x - b.w / 2) * b.tilt + (b.step && (x - b.x) / b.w > b.step ? b.drop : 0);
  const cliff = shades([[0, C.crevasse], [0.22, C.iceDeep], [0.45, C.iceBlue], [0.7, C.ice], [1, C.iceLit]], 8);
  const mist = mix(C.lakeFar, C.snow, 0.3);
  A.gTop = new Float32Array(FAR_L).fill(90);
  for (let x = 0; x < FAR_L; x++) {
    const b = blocks.find((q) => x + 0.5 >= q.x && x + 0.5 < q.x + q.w) || blocks[0];
    A.gTop[x] = topAt(b, x + 0.5);
  }
  let hint = 0;
  yield* paint(gl, 0, 40, k, 1, (x, yy, th) => {
    const y = yy + G0;
    if (y > FOOT + 1.5) return null;
    // (which block, its edges wandering as they go down)
    const wob = (noise(x / 3, y / 5, 139) - 0.5) * 1.1;
    const X = (((x + wob) % FAR_L) + FAR_L) % FAR_L;
    while (blocks[hint].x > X || blocks[hint].x + blocks[hint].w <= X) hint = (hint + 1) % blocks.length;
    const b = blocks[hint];
    const t = topAt(b, X);
    const d = y - t;
    if (d < -0.8 - noise(x / 1.5, 3, 277) * 1.4) return null;
    const u = (X - b.x) / b.w;
    if (d < 1.0 + noise(x / 2.2, 8, 189) * 1.6) return u > 0.93 ? C.snowBlue : d < 0 ? C.snowLit : C.snow; // its cap of snow
    // two faces to a block: the one turned right catches the sun
    const split = 0.25 + b.turn * 0.5 + (y - 95) * 0.006 * (b.turn - 0.5);
    const right = u > split;
    const down = d / Math.max(6, FOOT - t);
    let v = right ? 0.84 : 0.56;
    v -= down * 0.26;
    const crack = Math.min(X - b.x, b.x + b.w - X);
    if (crack < 0.3 + down * 0.35) v = 0.12 + (1 - down) * 0.14;
    else if (crack < 0.9 && X - b.x < 1) v += 0.16; // (an edge lit through)
    if (Math.abs(u - split) * b.w < 0.22) v += 0.2;
    // layers of old snow in the ice, bent a little in every block
    const s = y + b.lean * (X - b.x) * 2 + b.id * 0.7 + noise(x / 5, y / 5, 83) * 1.2;
    const band = s % 3.4;
    if (band < 0.35) v -= 0.1;
    else if (band < 0.7) v += 0.07;
    v += (noise(x * 0.9, y * 0.5, 374) - 0.5) * 0.14;
    // thin cracks down the bigger faces
    if (b.w > 7 && Math.abs(u - split + 0.22 + Math.sin(y * 0.9 + b.id) * 0.03) * b.w < 0.14 && d > 4) v -= 0.22;
    let col = shade(cliff, clamp(v, 0, 0.999), th);
    if (right && down < 0.35 && v > 0.8) col = mix(col, C.glow, 0.35);
    const m = 0.24 + smooth(95, 108, y) * 0.46;
    return mix(col, mist, Math.floor(m * 12 + th * 0.9) / 12);
  });
  A.glacierY = G0;

  // ---- the frozen lake: smooth ice running up to the cliff, the cliff's
  // light in it, long cracks, wind-blown snow lying in streaks ----
  const lake = (A.lake = pic(FAR_L, 28, k)); // (from FOOT)
  yield* paint(lake, 0, 28, k, 1, (x, yy, th) => {
    const t = clamp(yy / 25);
    const y = yy + FOOT;
    let c = mix(C.lakeFar, C.lakeNear, t ** 0.8);
    const refl = A.gTop[Math.floor(x + Math.sin(y * 2.2) * 0.7 + FAR_L) % FAR_L];
    const deep = smooth(0.02, 0.12, t) * smooth(0.75, 0.15, t);
    c = mix(c, C.iceBlue, deep * clamp((96 - refl) / 14) * 0.5);
    const sn = looped((X) => noise(X / (5 + t * 9), y * 1.1 + 40) * 0.55 + noise(X / 2.4, y * 1.9) * 0.45, x, FAR_L);
    const lying = smooth(0.55 - t * 0.05, 0.66, sn);
    c = mix(c, C.snow, lying * 0.85);
    const n = 5;
    return [0, 1, 2].map((i) => Math.min(255, Math.floor(c[i] / n + th) * n));
  });
  {
    const o = lake.hi.getContext('2d');
    const q = seeded(83);
    // cracks: flat to the eye, forking, a bright lip under each
    for (let i = 0; i < 26; i++) {
      let x = q() * FAR_L, y = 3 + q() * 19;
      const dir = q() < 0.5 ? -1 : 1;
      const far = y / 25;
      const pts = [[x, y]];
      for (let s = 0; s < 6; s++) {
        x += dir * (2 + q() * 7) * (0.5 + far);
        y += (q() - 0.45) * 2.2 * far;
        pts.push([x, y]);
      }
      for (const [dy, col, w] of [[0.45, 'rgba(250,253,255,0.7)', 0.35], [0, 'rgba(78,124,172,0.62)', 0.25 + far * 0.3]]) {
        o.strokeStyle = col;
        o.lineWidth = w * k;
        for (const off of [0, -FAR_L, FAR_L]) {
          o.beginPath();
          pts.forEach(([a, b], n) => o[n ? 'lineTo' : 'moveTo']((a + off) * k, (b + dy) * k));
          o.stroke();
        }
      }
    }
    yield;
    // ice spires standing in it: split shards, each with its lit side
    const shadow = (x, base, h, w) => {
      const poly = (pts, col) => {
        o.fillStyle = col;
        o.beginPath();
        pts.forEach(([a, b], n) => o[n ? 'lineTo' : 'moveTo']((x + a * w) * k, (base - FOOT + b) * k));
        o.fill();
      };
      poly([[-1.5, 0.5], [1.6, 0.5], [1.1, 1.4], [-1.1, 1.4]], 'rgba(96,142,190,0.35)');
    };
    A.spires = [[18, 118, 23, 4], [24, 119, 14, 3], [166, 116, 26, 4.5], [173, 118, 15, 3], [70, 115, 11, 2.5], [260, 117, 20, 3.5], [350, 118, 17, 3.5], [356, 119, 10, 2.5]];
    for (const s of A.spires) shadow(...s);
  }
  // (the spires reach up over the cliff's foot: a picture of their own)
  A.spire = [[26, 9, 3], [15, 7, 11]].map(([h, w, seed]) => {
    const c = pic(w + 2, h + 1, k);
    const lean = seed % 2 ? 0.12 : -0.1;
    const g = paint(c, 0, h + 1, k, 1, (x, y, th) => {
      const t = (h - y) / h; // 0 at the foot, 1 at the tip
      if (t < 0 || t > 1) return null;
      const mid = (w + 2) / 2 + (t - 0.3) * lean * w;
      const wide = (w / 2) * (1 - t) ** 0.85 * (0.85 + noise(t * 9, seed) * 0.35);
      const d = (x - mid) / Math.max(0.01, wide);
      if (Math.abs(d) > 1) return null;
      const cut = 0.1 + Math.sin(t * 5 + seed) * 0.16;
      let v = d > cut ? 0.92 - (d - cut) * 0.22 : 0.42 + (d + 1) * 0.1;
      if (Math.abs(d - cut) * wide < 0.2) v = 1;
      if (d < -0.62) v -= 0.16;
      v += (noise(x * 1.3, y * 0.8 + seed) - 0.5) * 0.2 - (1 - t) * 0.08;
      return mix(shade(cliff, clamp(v, 0, 0.999), th), mist, 0.1);
    });
    for (const _ of g);
    return c;
  });
  yield;

  yield* standing(A, k);
  yield* ground(A, k);
  made.set(k, A);
}

// ---------------------------------------------------------------- the defenders' line and the invaders' ships
// Drawn with a tiny set of shapes, lit from the right, then hazed with the
// sky's colour: they must never look like something to dodge.
function shapes(c, k, haze, a) {
  const o = c.hi.getContext('2d');
  o.imageSmoothingEnabled = false;
  return {
    o,
    P: (pts, col) => {
      o.fillStyle = col;
      o.beginPath();
      pts.forEach(([x, y], i) => o[i ? 'lineTo' : 'moveTo'](x * k, y * k));
      o.fill();
    },
    R: (x, y, w, h, col) => {
      o.fillStyle = col;
      o.fillRect(Math.round(x * k), Math.round(y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
    },
    L: (x0, y0, x1, y1, w, col) => {
      o.strokeStyle = col;
      o.lineWidth = w * k;
      o.beginPath();
      o.moveTo(x0 * k, y0 * k);
      o.lineTo(x1 * k, y1 * k);
      o.stroke();
    },
    done: () => {
      // (hard edges: no half-clear pixels; then the air in front of it)
      const img = o.getImageData(0, 0, c.hi.width, c.hi.height);
      const d = img.data;
      const h = hex(haze);
      for (let i = 0; i < d.length; i += 4) {
        d[i + 3] = d[i + 3] > 110 ? 255 : 0;
        for (let j = 0; j < 3; j++) d[i + j] += (h[j] - d[i + j]) * a;
      }
      o.putImageData(img, 0, 0);
      return c;
    },
  };
}
function* standing(A, k) {
  // bunkers: low concrete works under snow, a slit, sandbags; one with twin
  // guns, one with a searchlight, one with a mast
  const bunker = (kind) => {
    const c = pic(26, 24, k);
    const S = shapes(c, k, '#bcd2e6', 0.5);
    const y = 22;
    S.P([[1, y], [3.5, y - 5.2], [15.5, y - 5.6], [18.5, y]], '#5c6a7e');
    S.P([[3.2, y - 4.6], [3.5, y - 5.2], [15.5, y - 5.6], [16.4, y - 3.8]], '#8b99ab');
    S.P([[14.2, y], [15.5, y - 5.6], [18.5, y]], '#a4b0bf'); // the side in the sun
    S.R(5, y - 3.2, 8, 1, '#1f2a3a'); // the firing slit
    S.R(5, y - 2.2, 8, 0.5, '#9aa7b7');
    for (let i = 0; i < 4; i++) S.R(4.4 + i * 2.6, y - 1.1, 2.1, 0.8, i % 2 ? '#7d8798' : '#8d97a6');
    S.P([[2.6, y - 4.9], [4.4, y - 6.4], [14, y - 7], [16.6, y - 5.2], [15.2, y - 4.9], [12, y - 5.4], [8, y - 5], [5, y - 5.3]], '#f7fafc');
    S.P([[0, y + 1.4], [2, y - 0.6], [17.8, y - 0.5], [20, y + 1.4]], '#eef4f9');
    if (kind === 'aa') {
      S.P([[7, y - 6.6], [8, y - 9.2], [12, y - 9.4], [13, y - 6.8]], '#66748a');
      S.P([[11, y - 6.9], [12, y - 9.4], [13, y - 6.8]], '#a9b5c4');
      for (const d of [0, 1.5]) {
        S.L(11, y - 8.6 - d, 16.6, y - 13 - d, 0.75, '#45536a');
        S.L(11.2, y - 8.9 - d, 16.4, y - 13.1 - d, 0.25, '#b8c3d0');
      }
    } else if (kind === 'light') {
      S.R(8.4, y - 8.2, 1.6, 1.8, '#57657a');
      S.P([[7, y - 10.6], [11.4, y - 11.4], [12.2, y - 9], [8, y - 7.8]], '#66748a');
      S.P([[11.2, y - 11.5], [12.4, y - 11.3], [13, y - 9.2], [12, y - 8.8]], '#fff6da');
    } else {
      S.L(7, y - 6, 7, y - 21, 0.5, '#57657a');
      for (let i = 0; i < 4; i++) S.L(5 + i * 0.4, y - 19 + i * 3, 9 - i * 0.4, y - 19 + i * 3, 0.3, '#57657a');
      S.R(7.4, y - 20.6, 4.2, 2.6, '#cf9650');
      S.R(7.4, y - 20.6, 4.2, 0.7, '#edb96f');
    }
    return S.done();
  };
  A.bunkers = { aa: bunker('aa'), light: bunker('light'), mast: bunker('mast') };
  A.line = LINE.map(([x, kind]) => ({ x, kind, y: Math.round(A.gTop[x] - 22) }));
  yield;
  // the invaders' landing ships: heavy flat-bellied boxes on four engines
  A.ships = [[0.66, 0.5], [0.5, 0.62], [0.35, 0.74]].map(([s, haze]) => {
    const w = Math.ceil(34 * s) + 2, h = Math.ceil(17 * s) + 2;
    const c = pic(w, h, k);
    const S = shapes(c, k, '#a9c2dc', haze);
    const f = (pts) => pts.map(([x, y]) => [(x + 17) * s + 1, (y + 8) * s + 1]);
    for (const x of [-9, -3, 4, 10]) {
      S.P(f([[x - 1.6, 3], [x + 1.6, 3], [x + 1.2, 6], [x - 1.2, 6]]), '#333d4c');
      S.P(f([[x + 0.4, 3], [x + 1.6, 3], [x + 1.2, 6], [x + 0.4, 6]]), '#6a7688');
    }
    S.P(f([[-15.5, 1], [-11, -5.6], [9, -6.6], [15.6, -2.4], [14.6, 3.6], [-12, 4]]), '#3d4756');
    S.P(f([[-11, -5.6], [9, -6.6], [11.5, -5], [-9, -3.6]]), '#8e9aab'); // the deck in the sun
    S.P(f([[9, -6.6], [15.6, -2.4], [14.6, 3.6], [10.2, 3.7], [11, -4.6]]), '#76839a');
    S.P(f([[-15.5, 1], [-11, -5.6], [-9, -3.6], [-11.6, 1.4]]), '#2f3947');
    for (const x of [-5.6, 1.4]) S.P(f([[x, -4.2], [x + 0.8, -4.2], [x + 0.6, 3.8], [x - 0.2, 3.8]]), '#2f3947');
    S.P(f([[-2.6, -4.1], [-0.6, -4.2], [-0.8, 3.8], [-2.8, 3.8]]), '#c98f4a'); // its hazard band
    S.P(f([[3.4, -1.4], [9.2, -1.6], [9, 2.4], [3.2, 2.5]]), '#2f3947'); // the ramp
    for (let i = 0; i < 3; i++) S.P(f([[3.8, -0.6 + i], [8.8, -0.7 + i], [8.8, -0.4 + i], [3.8, -0.3 + i]]), '#66738a');
    S.P(f([[-12, -1.4], [-9, -1.6], [-9.2, -0.6], [-11.8, -0.4]]), '#e0633f');
    S.P(f([[-6, -5.9], [-5.4, -9], [-4.8, -9], [-4.8, -6]]), '#4b566a');
    S.done();
    return { canvas: c, s, thrusters: [-9, -3, 4, 10].map((x) => (x + 17) * s + 1), thrustY: 14 * s + 1 };
  });
  yield;
  // a puff of smoke: a soft-edged billow, lit on its sunny side (one
  // picture a size, faded as it goes)
  A.puffs = [2, 3, 4.5, 6.5, 9].map((rad, n) => {
    const w = Math.ceil(rad * 2) + 2;
    const c = pic(w, w, k);
    for (const _ of paint(c, 0, w, k, 1, (x, y, th) => {
      const dx = (x - w / 2) / rad, dy = (y - w / 2) / rad;
      const d = Math.hypot(dx, dy) + (noise(x * (3 / rad) + n * 7, y * (3 / rad)) - 0.5) * 0.7;
      if (d > 0.96) return null;
      const v = 0.5 + dx * 0.3 - dy * 0.45 + (noise(x * (4 / rad), y * (4 / rad) + 9) - 0.5) * 0.5;
      const col = shade([hex('#6d7a90'), hex('#8794a8'), hex('#a3afc0'), hex('#c2ccd8')], clamp(v, 0, 0.999), th);
      return d > 0.7 && (1 - d) * 3.3 < th ? null : col;
    }));
    return c;
  });
  yield;
}

// ---------------------------------------------------------------- the snowfield you fly over
function* ground(A, k) {
  const H = VIEW_H - GROUND_TOP;
  const c = (A.ground = pic(GROUND_L, H, k));
  const y0 = SNOW - GROUND_TOP;
  const top = (x) => y0 + 0.5 - noise(x / 26, 3, 32) * 1.6 - noise(x / 8, 5, 104) * 0.7;
  const list = shades([[0, C.deep], [0.25, C.shade], [0.5, C.snowBlue], [0.75, C.snow], [1, C.snowLit]], 9);
  yield* paint(c, y0 - 3, H, k, 1, (x, y, th) => {
    const d = y - top(x);
    if (d < 0) return null;
    if (d < 0.45) return C.snowLit;
    // drifts rolling away under you, their far sides in blue shade
    const drifts = looped((X) => {
      const wave = noise(X / 21 + d * 0.16, d / 3.4) - noise((X + 2.2) / 21 + d * 0.16, d / 3.4);
      const rip = Math.sin(X * 0.55 + noise(X / 9, d / 2) * 7 + d * 1.7);
      return wave * 2.6 + rip * 0.05 * smooth(0.5, 3, d);
    }, x, GROUND_L);
    let v = 0.9 - d * 0.055 + drifts;
    if (hash(Math.floor(x * 2), Math.floor(y * 2)) > 0.988) v = 1;
    return shade(list, clamp(v, 0, 0.999), th);
  });
  // what stands on it, half buried and pale with frost: scenery only
  const S = shapes(c, k, '#ccdbe9', 0);
  const drift = (x, w, y = y0) => S.P([[x - w, y + 2.6], [x - w * 0.55, y + 0.4], [x - w * 0.1, y - 0.4], [x + w * 0.5, y + 0.5], [x + w, y + 2.6]], '#eef4fa');
  A.deco = [];
  const at = (x) => { const g = top(x); return (pts) => pts.map(([a, b]) => [x + a, g + b]); };
  const wreck = (x) => {
    const f = at(x);
    S.P(f([[-16, 2], [-14, -7.4], [-3, -12.6], [11, -10.4], [15.4, -3.4], [13, 2]]), '#a3b0c0');
    S.P(f([[-14, -7.4], [-3, -12.6], [11, -10.4], [9, -8.6], [-3, -10.2], [-12, -5.8]]), '#c5cedb');
    S.P(f([[11, -10.4], [15.4, -3.4], [13, 2], [9.4, 2], [9, -8.6]]), '#b9c4d2');
    for (const q of [-7.6, 0.4, 5.6]) S.P(f([[q, -10 + Math.abs(q) * 0.12], [q + 0.6, -10.1], [q - 0.4, 2], [q - 1, 2]]), '#8d9bae');
    S.P(f([[-1.6, -10.2], [0, -10.1], [-1, 2], [-2.6, 2]]), '#cdb290');
    S.P(f([[-10.4, -2.4], [-6.6, -6.6], [-3.6, -5], [-3.4, -1.4], [-7, 0.4]]), '#76859b'); // torn open
    S.P(f([[-9, -2.4], [-6.4, -5.2], [-4.6, -4], [-4.8, -1.8], [-7, -0.8]]), '#5d6d86');
    S.P(f([[3, -4.6], [7.6, -5], [7.4, -2], [2.8, -1.8]]), '#8d9bae');
    for (const [q, w] of [[-9, 5], [1, 7], [8, 4]]) S.P(f([[q - w, -8.4 - (q === 1 ? 2.6 : 0)], [q - w * 0.3, -9.8 - (q === 1 ? 2.8 : 0)], [q + w * 0.7, -9.2 - (q === 1 ? 2.4 : 0)], [q + w * 0.4, -8.2 - (q === 1 ? 2.6 : 0)]]), '#f6fafd');
    drift(x - 9, 10, top(x));
    drift(x + 9, 9, top(x) + 0.3);
    A.deco.push({ kind: 'smoke', x: x - 6.5, y: GROUND_TOP + top(x) - 6 });
  };
  const trap = (x) => {
    const g = top(x);
    for (const [a, b, e, h] of [[-4, 1, 3.2, -7], [4, 1, -3.2, -7], [-4.6, -2.4, 4.6, -2.6]]) {
      S.L(x + a, g + b, x + e, g + h, 1.4, '#7d8ca1');
      S.L(x + a + 0.2, g + b - 0.4, x + e + 0.2, g + h - 0.4, 0.4, '#bcc8d6');
    }
    S.R(x - 4.4, g - 7.8, 2.2, 0.7, '#f6fafd');
    S.R(x + 2, g - 7.8, 2.2, 0.7, '#f6fafd');
    S.R(x - 1, g - 3.7, 2.4, 0.6, '#f6fafd');
    drift(x, 6, g + 0.3);
  };
  const bags = (x) => {
    const g = top(x);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5 - row; i++) {
        const q = x - 9.4 + row * 1.9 + i * 3.8;
        const y = g - 0.6 - row * 1.8;
        S.P([[q, y + 1], [q + 0.4, y - 0.6], [q + 3.2, y - 0.7], [q + 3.6, y + 0.9]], i % 2 ? '#b3ac9f' : '#a59f94');
        S.P([[q + 0.4, y - 0.6], [q + 3.2, y - 0.7], [q + 3.3, y - 0.2], [q + 0.4, y - 0.1]], '#d0cabd');
      }
    }
    S.P([[x - 6, g - 4.8], [x - 4, g - 6], [x + 3, g - 6.1], [x + 4.6, g - 4.9]], '#f8fbfd');
    drift(x - 6, 8, g + 0.6);
    drift(x + 7, 7, g + 0.7);
  };
  const crater = (x) => {
    const g = top(x) + 1.6;
    const o = S.o;
    for (const [rx, ry, dy, col] of [[9.6, 2.5, 0, '#f8fbfd'], [8.4, 2, 0.15, '#9fb4cc'], [6.4, 1.4, 0.4, '#7f97b5'], [3.6, 0.8, 0.6, '#6a83a5']]) {
      o.fillStyle = col;
      o.beginPath();
      o.ellipse(x * k, (g + dy) * k, rx * k, ry * k, 0, 0, 7);
      o.fill();
    }
    for (const [dx, dy] of [[-12, -0.6], [11.4, 0], [-8.4, -1.8], [9, -1.4]]) S.R(x + dx, g + dy, 1, 0.5, '#8d9fb8');
  };
  const flag = (x) => {
    const g = top(x);
    S.R(x, g - 15, 0.5, 15.5, '#7a889c');
    S.R(x + 0.5, g - 15, 0.25, 15.5, '#c3ceda');
    A.deco.push({ kind: 'flag', x: x + 0.75, y: GROUND_TOP + g - 15 });
    drift(x, 3.4, g + 0.4);
  };
  wreck(150);
  for (const x of [230, 241]) trap(x);
  bags(300);
  crater(362);
  flag(420);
  wreck(520);
  bags(610);
  trap(668);
  crater(716);
  flag(770);
  for (const x of [806, 817]) trap(x);
  yield;
}
