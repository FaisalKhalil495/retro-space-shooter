// Three really different battlefields for the White Front (the owner found the
// first new picture "exactly the same" as today's). Each is one still screen,
// 208 x 144 game pixels at k sharp ones.   A Dawn Assault, B The Last
// Fortress, C The Frozen Sea.   Sheet: front-concepts-sheet.mjs
const W = 208, H = 144, SNOW = 131;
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
const ridge = (x, y) => 1 - Math.abs(noise(x, y) * 2 - 1);
const ramp = (stops, t) => {
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  return mix(stops[i][1], stops[i + 1][1], clamp((t - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
};
const R = (...s) => s.map(([t, c]) => [t, hex(c)]);

// A screenful of colour to paint on, in game pixels.
class Scene {
  constructor(k) {
    this.k = k;
    this.w = W * k;
    this.h = H * k;
    this.d = new Float32Array(this.w * this.h * 3);
  }
  put(i, c, a = 1) {
    const d = this.d;
    for (let j = 0; j < 3; j++) d[i + j] += (c[j] - d[i + j]) * a;
  }
  // fn(x, y, th) -> [r, g, b] or [r, g, b, a] or null
  all(y0, y1, fn, x0 = 0, x1 = W) {
    const { k, w } = this;
    for (let py = Math.max(0, Math.floor(y0 * k)); py < Math.min(this.h, y1 * k); py++) {
      for (let px = Math.max(0, Math.floor(x0 * k)); px < Math.min(w, x1 * k); px++) {
        const c = fn((px + 0.5) / k, (py + 0.5) / k, BAYER[(py & 3) * 4 + (px & 3)]);
        if (c) this.put((py * w + px) * 3, c, c.length > 3 ? c[3] : 1);
      }
    }
  }
  poly(pts, col, a = 1) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const fn = typeof col === 'function' ? col : () => col;
    this.all(Math.min(...ys), Math.max(...ys) + 1, (x, y, th) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (!inside) return null;
      const c = fn(x, y, th);
      return c && (a < 1 ? [c[0], c[1], c[2], a * (c[3] ?? 1)] : c);
    }, Math.min(...xs), Math.max(...xs) + 1);
  }
  rect(x, y, w, h, col, a = 1) { this.all(y, y + h, typeof col === 'function' ? col : () => [col[0], col[1], col[2], a], x, x + w); }
  line(x0, y0, x1, y1, r, col, a = 1) {
    const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1;
    this.all(Math.min(y0, y1) - r, Math.max(y0, y1) + r, (x, y) => {
      const t = clamp(((x - x0) * dx + (y - y0) * dy) / l);
      return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) < r ? [col[0], col[1], col[2], a] : null;
    }, Math.min(x0, x1) - r, Math.max(x0, x1) + r);
  }
  glow(x, y, r, col, a, sy = 1) {
    this.all(y - r * sy, y + r * sy, (X, Y) => {
      const d = Math.hypot(X - x, (Y - y) / sy) / r;
      if (d >= 1) return null;
      const q = a * (1 - d) ** 2.2;
      const i = (Math.floor(Y * this.k) * this.w + Math.floor(X * this.k)) * 3;
      const o = this.d;
      return [Math.min(255, o[i] + col[0] * q), Math.min(255, o[i + 1] + col[1] * q), Math.min(255, o[i + 2] + col[2] * q)];
    }, x - r, x + r);
  }
  // a leaning column of smoke
  smoke(x, y, h, lean, wide, dark, light, a) {
    this.all(y - h, y + 1, (X, Y) => {
      const t = (y - Y) / h; // 0 at the fire, 1 at the top
      if (t < 0) return null;
      const mid = x + lean * t ** 1.4 + (noise(Y / 7, x) - 0.5) * 5 * t;
      const half = wide * (0.18 + t ** 0.7);
      const d = (X - mid) / half;
      const n = fbm(X / 4.5 + x, (Y + t * 9) / 4.5);
      const e = Math.abs(d) + (n - 0.5) * 1.3;
      if (e > 1) return null;
      const lit = clamp(0.5 + d * 0.4 + (n - 0.5) * 1.6);
      return [...mix(dark, light, Math.floor(lit * 4) / 3.2), a * smooth(1, 0.72, e) * (1 - t ** 2)];
    });
  }
  canvas(step = 6) {
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    const o = c.getContext('2d');
    const img = o.createImageData(this.w, this.h);
    for (let i = 0, p = 0; p < img.data.length; p += 4, i += 3) {
      const n = p / 4, th = BAYER[(Math.floor(n / this.w) & 3) * 4 + ((n % this.w) & 3)];
      for (let j = 0; j < 3; j++) img.data[p + j] = Math.floor(this.d[i + j] / step + th) * step;
      img.data[p + 3] = 255;
    }
    o.putImageData(img, 0, 0);
    return c;
  }
}

// Mountains: a ridge line and gullies running from it, lit from (sx).
function range(S, base, seed, height, scale, sx, lit, haze, hazeCol, floor = base) {
  const top = (x) => base - height * (0.2 + ridge(x / scale, seed) ** 1.7 * 0.65 + ridge((x * 2.7) / scale, seed + 9) * 0.22 * (0.3 + ridge(x / scale, seed))) - noise(x / 1.8, seed + 20) * 1.2;
  const g = scale / 7;
  const face = (x, y, d) => {
    const X = x + d * (noise(x / scale, seed + 3) - 0.5) * 1.6;
    return ridge(X / g, d / (g * 5) + seed) + ridge((X * 2.3) / g + 5, d / (g * 2) + seed) * 0.5;
  };
  S.all(base - height * 1.3, floor, (x, y, th) => {
    const t = top(x), d = y - t;
    if (d < 0) return null;
    const dir = x < sx ? 1 : -1; // (which way the light comes from)
    const slope = (face(x + 0.5, y, d) - face(x, y, d)) * 2;
    const side = (top(x + 0.6) - top(x - 0.6)) / 1.2;
    let v = 0.5 - dir * slope * g * 0.42 + dir * clamp(side, -1.4, 1.4) * 0.22;
    if (d < 0.6 && dir * side > -0.1) v = 1;
    const c = ramp(lit, clamp(Math.floor(clamp(v) * 6 + th) / 6));
    return mix(c, hazeCol, clamp(haze + smooth(base - height * 0.55, base + 2, y) * 0.6));
  });
}
// The flat snow you fly over: lit crest, drifts, long shadows.
function snowfield(S, stops, crest) {
  const top = (x) => SNOW + 0.4 - noise(x / 26, 3) * 1.5 - noise(x / 8, 5) * 0.7;
  S.all(SNOW - 2, H, (x, y, th) => {
    const d = y - top(x);
    if (d < 0) return null;
    if (d < 0.55) return crest;
    const wave = noise(x / 19 + d * 0.18, d / 3.2) - noise((x + 2) / 19 + d * 0.18, d / 3.2);
    return ramp(stops, clamp(Math.floor(clamp(0.92 - d * 0.06 + wave * 2.6) * 8 + th) / 8));
  });
  return top;
}
const landing = (S, x, y, s, body, light, trail) => {
  const p = (pts, c) => S.poly(pts.map(([a, b]) => [x + a * s, y + b * s]), c);
  if (trail) S.line(x + 9 * s, y - 5 * s, x + 46 * s, y - 34 * s, 0.5 * s, trail, 0.55);
  p([[-10, 1], [-7, -4], [6, -4.6], [10, -1.6], [9, 2.6], [-8, 2.8]], body);
  p([[-7, -4], [6, -4.6], [10, -1.6], [8.6, -1.4], [5.4, -3.4], [-6, -2.8]], light);
};

// ---------------------------------------------------------------- A. Dawn Assault
// Sunrise over the snow: rose, lilac and gold. The invaders' mothership hangs
// over the mountains, raining landing ships.
function dawn(k) {
  const S = new Scene(k);
  const sun = [150, 88];
  const sky = R([0, '#4f5f9e'], [0.28, '#8a7fba'], [0.55, '#d897b0'], [0.78, '#f7b89c'], [1, '#ffe0ac']);
  const skyAt = (x, y) => mix(ramp(sky, clamp(y / 104)), hex('#fff0c8'), Math.exp(-Math.hypot((x - sun[0]) * 0.7, y - sun[1]) / 26) * 0.9);
  S.all(0, H, (x, y) => {
    let c = skyAt(x, y);
    const w = fbm(x / 38 + y / 50, y / 3.6 + x / 120);
    const under = smooth(20, 80, y);
    c = mix(c, mix(hex('#c9a3cf'), hex('#ffe3b8'), under), smooth(0.5, 0.72, w) * 0.65 * smooth(4, 22, y));
    c = mix(c, hex('#7a6aa6'), smooth(0.56, 0.75, fbm(x / 30 + 9, y / 3 + 4)) * 0.4 * smooth(70, 30, y));
    return c;
  });
  // sun rays, the sun
  S.all(0, 104, (x, y) => {
    const a = Math.atan2(y - sun[1], x - sun[0]);
    const r = Math.hypot(x - sun[0], y - sun[1]);
    const q = smooth(0.5, 0.8, noise(a * 9, 2)) * smooth(110, 14, r) * 0.32;
    return q > 0.01 ? [255, 238, 196, q] : null;
  });
  S.all(70, 106, (x, y) => (Math.hypot(x - sun[0], y - sun[1]) < 12 ? hex('#fffbe8') : null));
  // the mothership: a broad armoured hull in tiers, a crown of towers on it,
  // hangars open along its belly
  const X0 = 4, Y0 = 8;
  const plate = (v, seam = 1) => (x, y, th) => {
    let q = v + (hash(Math.floor((x - X0) / 5.5), Math.floor((y - Y0) / 3.2)) - 0.5) * 0.16;
    if (seam && (((x - X0) / 5.5) % 1 < 0.06 || ((y - Y0) / 3.2) % 1 < 0.1)) q -= 0.14;
    q += (x - 60) * 0.0016;
    return mix(ramp(R([0, '#39406f'], [0.4, '#68679b'], [0.7, '#b08db0'], [1, '#ffd7b8']), clamp(Math.floor(clamp(q) * 9 + th) / 9)), skyAt(x, y), 0.16);
  };
  const m = (pts, v, seam) => S.poly(pts.map(([a, b]) => [a + X0, b + Y0]), plate(v, seam));
  // towers
  for (const [x, w, h] of [[44, 5, 11], [52, 9, 17], [64, 6, 13], [73, 4, 8]]) {
    m([[x, 20], [x + 0.6, 20 - h], [x + w - 1.4, 19 - h], [x + w, 20]], 0.26);
    m([[x + w * 0.66, 20], [x + w * 0.66, 19.4 - h], [x + w - 1.4, 19 - h], [x + w, 20]], 0.85, 0);
    S.line(x + X0 + w / 2, 20 - h + Y0, x + X0 + w / 2, 14 - h + Y0, 0.25, hex('#4a4c7c'));
  }
  m([[20, 22], [32, 17], [88, 16.4], [106, 21], [100, 25], [24, 26]], 0.2); // the upper deck
  m([[88, 16.4], [106, 21], [100, 25], [90, 24]], 0.8);
  m([[0, 30], [12, 24], [104, 22], [128, 28], [134, 32.5], [120, 38], [8, 38.6]], 0.36); // the main hull
  m([[104, 22], [128, 28], [134, 32.5], [120, 38], [112, 37.6], [114, 29]], 0.88);
  m([[0, 30], [12, 24], [104, 22], [107, 23], [14, 25.4], [3, 31]], 0.95, 0);
  m([[14, 38.4], [114, 37.8], [104, 42.6], [24, 43.2]], 0.72); // its belly, lit from below by the sunrise
  m([[10, 30.6], [106, 29], [106, 30.2], [10, 31.8]], 0.02, 0); // a dark trench along it
  for (let i = 0; i < 30; i++) S.rect(X0 + 12 + i * 3.1, Y0 + 30.7 - i * 0.052, 1.1, 0.5, hex(hash(i, 3) > 0.3 ? '#ffe2a8' : '#c98a8a'));
  for (const x of [30, 53, 76, 97]) {
    m([[x - 5, 36], [x + 5, 36], [x + 4, 45], [x - 4, 45]], 0.3);
    m([[x + 2, 36], [x + 5, 36], [x + 4, 45], [x + 1.6, 45]], 0.92, 0);
    S.poly([[x - 3 + X0, 38 + Y0], [x + 1.4 + X0, 38 + Y0], [x + 1.2 + X0, 44 + Y0], [x - 2.8 + X0, 44 + Y0]], hex('#ffd392'));
    S.glow(x - 1 + X0, 46 + Y0, 10, [255, 180, 110], 0.75);
    S.poly([[x - 3 + X0, 45 + Y0], [x + 2 + X0, 45 + Y0], [x + 9 + X0, 66 + Y0], [x - 10 + X0, 66 + Y0]], (q, y) => [255, 226, 178, 0.32 * (1 - (y - 53) / 21)]);
  }
  range(S, 104, 23, 38, 46, sun[0], R([0, '#6f6ba6'], [0.4, '#9d8dbd'], [0.7, '#eeb0ac'], [1, '#fff0d0']), 0.3, hex('#f6c0a6'));
  range(S, 110, 52, 26, 27, sun[0], R([0, '#5a63a0'], [0.4, '#8c86bb'], [0.7, '#e9b3b4'], [1, '#fff2d8']), 0.1, hex('#eeb9ae'));
  // the plain: snow with the sun's path on it, the defenders' trenches
  S.all(107, SNOW + 2, (x, y, th) => {
    const t = (y - 107) / 25;
    let c = mix(hex('#eec3bb'), hex('#a9a6d2'), t ** 0.7);
    const n = noise(x / (6 + t * 16) + y, y * 0.9) * 0.6 + noise(x / 3, y * 1.7) * 0.4;
    c = mix(c, hex('#f9dccb'), smooth(0.5, 0.62, n) * 0.75);
    c = mix(c, hex('#8088c0'), smooth(0.4, 0.28, n) * 0.55);
    const path = Math.abs(x - sun[0] - (y - 107) * 0.1) / (5 + t * 22);
    if (path < 1 && n > 0.42 + path * 0.3) c = mix(c, hex('#fff6d6'), 0.85);
    void th;
    return c;
  });
  for (const [x, y, s] of [[22, 111, 0.8], [66, 113, 1], [112, 111, 0.8], [190, 113, 1]]) {
    S.poly([[x - 9 * s, y + 2 * s], [x - 6 * s, y - 3.6 * s], [x + 5 * s, y - 3.8 * s], [x + 9 * s, y + 2 * s]], hex('#8a84b2'));
    S.poly([[x + 1 * s, y - 3.8 * s], [x + 5 * s, y - 3.8 * s], [x + 9 * s, y + 2 * s], [x + 5 * s, y + 2 * s]], hex('#efbcae'));
    S.poly([[x - 6.6 * s, y - 3.2 * s], [x - 4 * s, y - 4.8 * s], [x + 4 * s, y - 5 * s], [x + 5.4 * s, y - 3.4 * s]], hex('#fff0dc'));
    S.line(x, y - 5 * s, x + 6 * s, y - 11 * s, 0.4 * s, hex('#7d78a8'));
    S.rect(x - 4 * s, y - 2 * s, 5 * s, 0.8 * s, hex('#4b4a7c'));
    S.poly([[x - 9 * s, y + 2 * s], [x + 9 * s, y + 2 * s], [x - 14 * s, y + 5 * s], [x - 30 * s, y + 5 * s]], hex('#7d83bd'), 0.5); // its long shadow
  }
  for (const [x, y, s] of [[34, 70, 0.7], [62, 78, 0.8], [88, 66, 0.6], [118, 74, 0.55]]) landing(S, x, y, s, hex('#8480ae'), hex('#f3bfae'), hex('#ffe2b4'));
  S.smoke(66, 108, 40, 24, 6, hex('#8a7fae'), hex('#f0bcae'), 0.6);
  S.smoke(196, 110, 52, 16, 7, hex('#8a7fae'), hex('#f0bcae'), 0.6);
  S.glow(66, 109, 9, [255, 150, 70], 0.8);
  snowfield(S, R([0, '#5d68aa'], [0.4, '#9795cb'], [0.72, '#e4bcc8'], [1, '#ffe9d6']), hex('#fff6e2'));
  return S.canvas();
}

// ---------------------------------------------------------------- B. The Last Fortress
// The defenders' last stronghold fills the horizon under a pale storm: walls,
// towers and a citadel, its shield failing, fires burning behind the walls.
function fortress(k) {
  const S = new Scene(k);
  const sky = R([0, '#6d8390'], [0.35, '#93a8ae'], [0.7, '#c8cfc8'], [1, '#f0d2a4']);
  S.all(0, H, (x, y) => {
    let c = ramp(sky, clamp(y / 104));
    // storm clouds wheeling round the citadel
    const a = Math.atan2((y - 8) * 2.6, x - 104), r = Math.hypot((x - 104) * 0.5, (y - 8) * 1.5);
    const n = fbm(a * 2.4 + r / 16, r / 7 - a * 0.7);
    c = mix(c, hex('#56697a'), smooth(0.46, 0.66, n) * 0.75 * smooth(78, 20, y));
    c = mix(c, hex('#e6ebe4'), smooth(0.5, 0.36, n) * 0.55 * smooth(86, 30, y));
    c = mix(c, hex('#f7c98c'), Math.exp(-(((y - 100) / 20) ** 2)) * (0.35 + 0.5 * noise(x / 24, 3)));
    return c;
  });
  // the citadel and its towers: armour plate and light, back to front, hazed
  const armour = (x0, x1, haze, lit = 0) => (x, y, th) => {
    const u = (x - x0) / (x1 - x0);
    let v = (u < 0.58 ? 0.42 : 0.8) + lit + (hash(Math.floor(x / 6.2), Math.floor(y / 7 + (Math.floor(x / 6.2) & 1) * 0.5)) - 0.5) * 0.14;
    if (Math.abs(u - 0.58) * (x1 - x0) < 0.3) v += 0.2;
    if ((x / 6.2) % 1 < 0.05 || (y / 7 + (Math.floor(x / 6.2) & 1) * 0.5) % 1 < 0.05) v -= 0.16;
    const c = ramp(R([0, '#3f566e'], [0.5, '#7089a0'], [1, '#d3dcdc']), clamp(Math.floor(clamp(v) * 8 + th) / 8));
    return mix(c, y > 84 ? hex('#ecc596') : hex('#b9c5c8'), haze + smooth(70, 112, y) * 0.3);
  };
  const cap = hex('#f3f5f0');
  const slab = (pts, haze, lit) => S.poly(pts, armour(Math.min(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[0])), haze, lit));
  const tower = (x, w, top, base, haze, broken) => {
    const c = x + w / 2;
    // flaring foot, slanted head, a fin up its back
    slab([[x + w * 0.62, top - w * 0.9], [x + w * 0.84, top - w * 0.7], [x + w * 0.9, top + 14], [x + w * 0.6, top + 14]], haze, 0.1);
    slab([[x - w * 0.22, base], [x, top + w * 0.55], [x + w * 0.16, top + w * 0.1], [x + w * 0.86, top - w * 0.16], [x + w, top + w * 0.4], [x + w * 1.22, base]], haze);
    S.poly([[x + w * 0.16, top + w * 0.1], [x + w * 0.86, top - w * 0.16], [x + w * 0.9, top + 0.6], [x + w * 0.14, top + w * 0.1 + 1.4]], cap);
    // a gun deck round its neck
    const d = top + (base - top) * 0.3;
    slab([[x - w * 0.34, d], [x + w * 1.3, d], [x + w * 1.16, d + 3.4], [x - w * 0.2, d + 3.4]], haze, 0.08);
    S.rect(x - w * 0.34, d - 0.5, w * 1.64, 0.7, cap);
    if (broken) S.poly([[c - 1, top - w], [x + w * 1.4, top - w], [x + w * 1.4, d - 1], [x + w * 0.8, d - 5], [c + 1, d - 3], [c, d - 9]], (X, Y) => ramp(sky, clamp(Y / 104)));
    else S.line(x + w * 0.73, top - w * 0.8, x + w * 0.73, top - w * 0.8 - 7, 0.25, hex('#6d8494'));
    // bands of lit windows
    for (let y = top + w * 0.7; y < base - 10; y += 6.4) {
      if (Math.abs(y - d - 1) < 4) continue;
      const l = 0.35 + hash(x, y) * 0.35;
      S.rect(x + w * 0.14, y, w * l, 0.9, hex('#ffcf82'));
      for (let q = x + w * 0.14 + 1.6; q < x + w * (0.14 + l); q += 2.1) S.rect(q, y, 0.4, 0.9, hex('#8a8a80'));
    }
  };
  tower(22, 9, 70, 108, 0.44);
  tower(180, 9, 66, 108, 0.44);
  tower(50, 10, 58, 108, 0.34);
  tower(150, 11, 56, 108, 0.34, true);
  tower(73, 13, 46, 108, 0.24);
  tower(124, 13, 49, 108, 0.24);
  // the citadel: three great slabs leaning on one another, a beacon on top
  slab([[86, 108], [90, 56], [96, 48], [116, 46], [122, 57], [126, 108]], 0.14);
  slab([[93, 60], [97, 36], [101, 31], [112, 29], [115, 38], [118, 60]], 0.12, 0.05);
  slab([[100, 36], [102, 20], [108, 18.6], [110.6, 36]], 0.12, 0.1);
  for (const [a, b, w] of [[96, 48, 20], [101, 31, 11], [102, 20, 6]]) S.poly([[a - 1, b + 0.6], [a + w, b - 1.4], [a + w + 0.4, b - 0.2], [a - 1.4, b + 1.8]], cap);
  S.line(106, 19, 106, 9, 0.35, hex('#7d929e'));
  S.glow(106, 9, 9, [255, 226, 160], 0.9);
  S.poly([[103.4, 62], [108.6, 62], [110, 96], [102, 96]], hex('#ffd592')); // its great lit gate-shaft
  for (let y = 65; y < 96; y += 4) S.rect(101, y, 10, 0.8, hex('#8fa0a8'));
  S.glow(106, 80, 16, [255, 190, 110], 0.5, 1.6);
  for (let y = 41; y < 104; y += 5.6) for (const [x, w] of [[92, 8], [113, 5]]) if (y > 60 || x === 92 ? y > 62 : true) S.rect(x + (y < 60 ? -1 : 0), y, w * (0.5 + hash(x, y) * 0.5), 0.9, hex('#ffcf82'));
  // its shield: a dome of light, holed where the smoke pours out
  S.all(4, 104, (x, y) => {
    const u = (x - 104) / 92, v = (y - 104) / 92;
    const d = Math.hypot(u, v);
    if (d > 1.012 || y > 104) return null;
    const rim = smooth(0.8, 1, d) * 0.4 + (d > 0.985 ? 0.5 : 0);
    const hx = Math.abs(((x + y * 0.5) / 7) % 1 - 0.5) < 0.04 || Math.abs(((x - y * 0.5) / 7 + 100) % 1 - 0.5) < 0.04 ? 0.22 * smooth(0.6, 1, d) : 0;
    const hole = smooth(0.42, 0.55, noise(x / 15 + 3.3, y / 15 + 1));
    return [226, 246, 244, clamp((rim + hx) * (0.25 + hole * 0.8), 0, 0.9)];
  });
  S.smoke(54, 62, 58, -26, 11, hex('#5b6470'), hex('#c4b7a6'), 0.72);
  S.smoke(156, 60, 60, 30, 12, hex('#5b6470'), hex('#c4b7a6'), 0.72);
  for (const [x, y, r] of [[54, 60, 10], [156, 60, 12], [32, 96, 14], [92, 96, 12], [172, 97, 16]]) S.glow(x, y, r, [255, 150, 60], 0.75);
  // the great outer wall
  const wallTop = (x) => 91 + smooth(0.2, 0.26, ((x + 6) / 26) % 1) * 2.4;
  S.all(88, 114, (x, y, th) => {
    const gap = Math.abs(x - 134) + (noise(y / 2.2, 4) - 0.5) * 4;
    const broken = gap < 6 ? 112 - noise(x / 1.6, 6) * 6 : 91 + smooth(12, 6, gap) * 9 * noise(x / 1.8, 4);
    const t = Math.max(wallTop(x), broken);
    if (y < t) return null;
    const pier = ((x + 6) / 26) % 1;
    let v = pier < 0.2 ? 0.86 : pier < 0.27 ? 0.12 : 0.5;
    if (Math.abs(y - 99) < 0.25 || Math.abs(y - 106) < 0.25) v -= 0.2;
    if (pier > 0.27 && Math.abs(y - 96.2) < 0.55 && ((x + 6) / 2.6) % 1 < 0.7) return hex('#ffcf82');
    v += y < 99 ? 0.14 : y < 106 ? 0 : -0.08; // (it slopes back in three great steps)
    v += (noise(x * 0.35, y * 0.3) - 0.5) * 0.16;
    if (y - t < 0.8) return cap;
    const c = ramp(R([0, '#4d6278'], [0.5, '#8398aa'], [1, '#d5dedf']), clamp(Math.floor(clamp(v) * 7 + th) / 7));
    return mix(c, hex('#e6ebe6'), smooth(102, 114, y) * 0.75);
  });
  S.glow(134, 100, 15, [255, 160, 70], 0.9);
  // wall guns firing up
  for (const [x, dx, dy] of [[21, 34, -60], [73, 18, -66], [177, -30, -62]]) {
    S.poly([[x - 4, 91], [x - 3, 87.4], [x + 3, 87.4], [x + 4, 91]], hex('#72869a'));
    S.line(x, 88, x + dx * 0.12, 88 + dy * 0.12, 0.9, hex('#72869a'));
    for (const [a, b] of [[0.2, 0.32], [0.46, 0.56], [0.72, 0.8]]) S.line(x + dx * a, 88 + dy * a, x + dx * b, 88 + dy * b, 0.4, hex('#ffe2a0'), 0.95);
    S.glow(x + dx * 0.14, 88 + dy * 0.14, 6, [255, 210, 130], 0.9);
  }
  // the churned plain in front, blowing snow
  S.all(112, SNOW + 2, (x, y) => {
    const t = (y - 112) / 20;
    let c = mix(hex('#e9ebe2'), hex('#b7c6cb'), t);
    const n = noise(x / (5 + t * 14) + y, y) * 0.6 + noise(x / 3, y * 1.6) * 0.4;
    c = mix(c, hex('#f7f7f0'), smooth(0.52, 0.64, n) * 0.8);
    return mix(c, hex('#8ea3b0'), smooth(0.4, 0.3, n) * 0.7);
  });
  for (const x of [16, 60, 100, 168, 190]) for (const [a, b] of [[-3, 3], [3, -3]]) S.line(x + a, 122, x + b, 115, 0.6, hex('#8598a6'));
  for (const [x, y, s] of [[30, 30, 0.8], [182, 34, 0.9], [150, 20, 0.5]]) landing(S, x, y, s, hex('#7e909e'), hex('#cdd6d6'));
  snowfield(S, R([0, '#6f8696'], [0.4, '#a5b7c0'], [0.75, '#dfe5e2'], [1, '#fbfaf2']), hex('#ffffff'));
  for (let i = 0; i < 60; i++) { const x = hash(i, 1) * W, y = hash(i, 2) * H, l = 3 + hash(i, 3) * 9; S.line(x, y, x + l, y - l * 0.18, 0.18, [255, 255, 255], 0.55); }
  return S.canvas();
}

// ---------------------------------------------------------------- C. The Frozen Sea
// An ocean frozen in mid-storm: waves as tall as towers, the low sun shining
// green through them, the giant ringed planet on the horizon.
function sea(k) {
  const S = new Scene(k);
  const sun = [116, 62];
  const sky = R([0, '#3f8f9f'], [0.35, '#7cc0be'], [0.7, '#c8e6d2'], [1, '#fdf3cf']);
  const skyAt = (x, y) => mix(ramp(sky, clamp(y / 100)), hex('#fffbe0'), Math.exp(-Math.hypot((x - sun[0]) * 0.8, y - sun[1]) / 24) * 0.85);
  S.all(0, H, (x, y) => {
    let c = skyAt(x, y);
    const n = fbm(x / 30 - y / 30, y / 4 + x / 60);
    return mix(c, hex('#f4fbf0'), smooth(0.54, 0.78, n) * 0.5 * smooth(3, 20, y));
  });
  // the giant planet and its rings
  const [px, py, pr] = [44, 50, 34];
  const rings = (front) => S.all(20, 84, (x, y) => {
    const X = x - px, Y = y - py;
    const a = X * 0.94 - Y * 0.34, b = X * 0.34 + Y * 0.94;
    const r = Math.hypot(a, b / 0.2);
    if (r < pr * 1.25 || r > pr * 2.05 || b > 0 !== front) return null;
    const u = r / pr;
    if (Math.abs(u - 1.68) < 0.03) return null;
    return [...mix(hex('#fff6da'), hex('#a8cdbf'), noise(u * 26, 2)), 0.4 + noise(u * 14, 7) * 0.45];
  }, 0, 124);
  rings(false);
  S.all(py - pr, py + pr, (x, y) => {
    const u = (x - px) / pr, v = (y - py) / pr, d = Math.hypot(u, v);
    if (d > 1) return null;
    const z = Math.sqrt(1 - d * d);
    const l = clamp(u * 0.75 + v * 0.1 + z * 0.55);
    const band = fbm((v * 0.94 + u * 0.34) * 7 + 3, 1 + u * 0.7);
    const c = mix(ramp(R([0, '#5aa0a6'], [0.5, '#a9d3c2'], [1, '#fff3d2']), l), hex('#7fb9ae'), smooth(0.42, 0.6, band) * 0.45);
    return mix(c, skyAt(x, y), 0.32 + (1 - l) * 0.35);
  }, px - pr, px + pr);
  rings(true);
  S.all(40, 90, (x, y) => (Math.hypot(x - sun[0], y - sun[1]) < 7.5 ? hex('#fffef2') : null));
  // far chop: rows of small frozen waves, each with a lit crest
  for (let row = 0; row < 5; row++) {
    const base = 98 + row * 3.2, tall = 9 - row * 0.9, len = 13 + row * 6;
    S.all(base - tall * 1.2, 113, (x, y, th) => {
      const u = x / len + row * 0.37 + noise(x / 20, row) * 0.6;
      const f = u - Math.floor(u);
      const hgt = tall * (0.45 + hash(Math.floor(u), row) * 0.6);
      const t = base - hgt * (f < 0.68 ? (f / 0.68) ** 2.2 : ((1 - f) / 0.32) ** 0.8);
      const d = y - t;
      if (d < 0) return null;
      let v = d < 0.7 ? 1 : (f < 0.68 ? 0.62 : 0.3) - d * 0.03 + (noise(x / 3 + d, d / 1.4) - 0.5) * 0.3;
      v = clamp(Math.floor(clamp(v) * 6 + th) / 6);
      return mix(ramp(R([0, '#3f93a6'], [0.5, '#86c8c3'], [1, '#f6fdec']), v), hex('#e6f2d8'), 0.5 - row * 0.07);
    });
  }
  // a great wave, frozen as it curled over towards the left (dir -1) or right
  const wave = (cx, base, h, dir, haze, seed) => {
    const r = h * 0.31, ox = h * 0.36, oy = -h * 0.5; // the hollow under its lip
    S.all(base - h * 1.1, base + 1, (x, y, th) => {
      const X = (x - cx) * dir, Y = y - base;
      const wob = (noise(x / 3.2, y / 3.2 + seed) - 0.5) * h * 0.03;
      const top = -h * (0.98 + noise(x / 6, seed) * 0.05);
      const l = X < -h * 0.1 ? Math.exp(-(((X + h * 0.1) / (h * 1.05)) ** 2)) : Math.sqrt(clamp(1 - ((X + h * 0.1) / (h * 0.96)) ** 2));
      const back = top * l;
      if (Y < back + wob * 0.5) return null;
      const hx = X - ox, hy = Y - oy, d = Math.hypot(hx, hy) + wob;
      const open = d < r || (hx > 0 && Y > oy - Math.sqrt(Math.max(0, r * r - hx * hx)) && Y < oy + r + hx * 0.45) || X > ox + r * 0.86;
      if (open && Y < -h * 0.05 - noise(x / 4, seed + 5) * h * 0.05) return null;
      const deep = open ? 0 : d - r; // into the ice from the hollow
      const skin = Y - back; // down from its back
      const up = clamp(-Y / h);
      // sun through it: bright where it's thin (the lip) and high, deep below
      let v = 0.1 + up * 0.42 + smooth(h * 0.2, 0, Math.min(deep, skin)) * 0.34 * smooth(0.2, 0.6, up);
      // the water's lines, sweeping up its face and over into the lip
      const turn = Math.atan2(hy, hx);
      const s = X < ox ? noise(d / (h * 0.045), turn * 1.6 + seed) : noise(d / (h * 0.045), seed + 3);
      v += (s - 0.5) * 0.44;
      if (!open && deep < 0.7) v += 0.45;
      let c = ramp(R([0, '#17627b'], [0.28, '#2f8fa3'], [0.55, '#6fc6bf'], [0.8, '#c9efd0'], [1, '#fdfff0']), clamp(Math.floor(clamp(v) * 9 + th) / 9));
      if (skin < 1 + noise(x / 2.4, seed + 2) * h * 0.08) c = skin < 0.6 + noise(x / 2.4, seed + 2) * h * 0.045 ? hex('#ffffff') : hex('#d8efe4');
      if (Y > -h * 0.09) c = mix(c, hex('#f2fbf2'), smooth(-h * 0.09, 0, Y) * 0.8);
      return mix(c, hex('#e2f1da'), haze);
    });
    // icicles hanging from the lip
    const n = Math.round(h / 4);
    for (let i = 0; i < n; i++) {
      const X = ox - r * 0.5 + (i / (n - 1)) * r * 1.34;
      const Y = oy - Math.sqrt(Math.max(0, r * r - (X - ox) ** 2));
      const l = h * (0.05 + hash(i, seed) * 0.17), w = 0.35 + h * 0.012;
      const x = cx + X * dir, y = base + Y - 0.7;
      S.poly([[x - w, y], [x + w, y], [x, y + l]], (q) => mix(q < x ? hex('#8fd2c8') : hex('#fbfff2'), hex('#e2f1da'), haze));
    }
    // frozen spray thrown off the crest
    for (let i = 0; i < 26; i++) {
      const X = h * (0.1 + hash(i, seed + 1) * 0.75), Y = -h * (0.92 + hash(i, seed + 2) * 0.22) + X * 0.34;
      S.rect(cx + X * dir, base + Y, 0.5 + hash(i, 7) * 0.6, 0.5 + hash(i, 8) * 0.5, mix(hex('#ffffff'), hex('#e2f1da'), haze));
    }
  };
  wave(92, 110, 30, 1, 0.34, 15);
  wave(6, 113, 62, 1, 0.2, 8);
  // a defenders' ship frozen into the ice
  const hull = (pts, c) => S.poly(pts, (x, y) => mix(hex(c), hex('#d5ebdc'), 0.34 + smooth(98, 116, y) * 0.4));
  hull([[128, 116], [122, 95], [150, 86], [164, 116]], '#6e8f99');
  hull([[122, 95], [150, 86], [152, 90], [124, 99]], '#e6ddbe');
  hull([[134, 91], [136, 80], [144, 77.4], [147, 87]], '#7d9ca4');
  hull([[143, 77.6], [144, 77.4], [147, 87], [150, 86], [164, 116], [157, 116]], '#eadfbd');
  hull([[138, 78], [136.6, 64], [137.6, 63.8], [139.6, 78]], '#6e8f99');
  for (let i = 0; i < 6; i++) S.rect(128 + i * 4, 103 - i * 1.3, 1.6, 1.2, hex('#4f7f8c'));
  wave(205, 119, 84, -1, 0.08, 21);
  // the frozen surface: plates of sea ice, deep green cracks between
  S.all(111, SNOW + 2, (x, y, th) => {
    const t = (y - 111) / 21;
    const X = (x - 104) / (0.35 + t), Y = 9 / (0.12 + t);
    let best = 9, next = 9, id = 0;
    const gx = Math.floor(X / 30), gy = Math.floor(Y / 6);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const q = gx + i, w = gy + j;
      const dd = Math.hypot(X / 30 - q - hash(q, w), Y / 6 - w - hash(q + 40, w));
      if (dd < best) { next = best; best = dd; id = hash(q, w + 90); } else if (dd < next) next = dd;
    }
    const n = noise(x / 5, y * 1.3);
    if (next - best < 0.05) return hex('#2f8494');
    if (next - best < 0.09) return hex('#f8fff2');
    let c = mix(hex('#dcf0da'), hex('#9fd4cb'), clamp(t * 0.7 + id * 0.45));
    c = mix(c, hex('#fbfff4'), smooth(0.5, 0.64, n) * 0.8);
    const path = Math.abs(x - sun[0]) / (4 + t * 18);
    if (path < 1 && n > 0.35 + path * 0.35) c = hex('#fffbe0');
    void th;
    return c;
  });
  for (const [x, y, s] of [[150, 30, 0.7], [178, 22, 0.5], [92, 24, 0.5]]) landing(S, x, y, s, hex('#6fa3a8'), hex('#eef3d4'));
  snowfield(S, R([0, '#2f8a9b'], [0.4, '#7cc2c0'], [0.72, '#cfeadb'], [1, '#fdfff4']), hex('#ffffff'));
  return S.canvas();
}

export const CONCEPTS = [
  { id: 'A', name: 'Dawn Assault', paint: dawn },
  { id: 'B', name: 'The Last Fortress', paint: fortress },
  { id: 'C', name: 'The Frozen Sea', paint: sea },
];
