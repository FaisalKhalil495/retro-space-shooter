// Four looks for Frostring's world in the new look (level 3's redesign,
// step 1), for the owner to choose from: a whole game screen each, painted
// in the game's pixel style at fineness k (pixels a game pixel).
//   A  Ring of ice:   flying low over the planet's rings at sunrise
//   B  Comet's tail:  inside the tail of a great comet
//   C  Frozen heart:  inside a shattered moon, light falling through it
//   D  Harvest yard:  the invaders' mining yard, floodlights and furnaces
// Not loaded by the game. The icebergs (the solid things you fly round) are
// real broken shapes: flat facets cut by random planes, thin edges pale and
// thick middles deep, the far side showing faintly through.

const W = 208;
const H = 144;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = (seed) => {
  let s = (seed * 9301 + 49297) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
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
const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.28 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.15 + noise(x * 9 + 4, y * 9) * 0.07;

// Paints the whole screen in cells of `cell` game pixels: fn(x, y) gives a
// colour [r, g, b] or [r, g, b, alpha], or null; shades are held to a few
// steps with an ordered dither between them (the game's pixel look).
function paint(o, k, cell, fn, step = 14) {
  const c = document.createElement('canvas');
  c.width = W * k;
  c.height = H * k;
  const x = c.getContext('2d');
  const img = x.createImageData(c.width, c.height);
  const d = img.data;
  const n = Math.round(cell * k);
  for (let py = 0; py < c.height; py += n) {
    for (let px = 0; px < c.width; px += n) {
      const col = fn(px / k + cell / 2, py / k + cell / 2);
      if (!col) continue;
      const th = (BAYER[((py / n) & 3) * 4 + ((px / n) & 3)] + 0.5) / 16;
      const q = (v) => Math.floor(v / step + th) * step;
      const R = q(col[0]), G = q(col[1]), B = q(col[2]);
      const a = col.length > 3 ? (Math.floor(col[3] * 12 + th) / 12) * 255 : 255;
      for (let yy = py; yy < py + n; yy++) for (let xx = px; xx < px + n; xx++) {
        const i = (yy * c.width + xx) * 4;
        d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = a;
      }
    }
  }
  x.putImageData(img, 0, 0);
  o.drawImage(c, 0, 0);
}
const ramp = (stops, t) => {
  t = clamp(t);
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  return mix3(stops[i][1], stops[i + 1][1], clamp((t - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
};
const R = (...s) => s.map(([t, c]) => [t, hex(c)]);

// ---- an iceberg ----
// ICE: how it's coloured in each world: deep (thick, in shade) -> pale
// (thin, lit); snow on top; the light's direction and colour.
export const ICE = {
  A: { light: [0.62, 0.5, 0.6], deep: '#1b3558', body: '#3f73a0', lit: '#b8dcee', spark: '#fffaf2', warm: '#ffe2d0', warmth: 0.5, ink: '#0a1424' },
  B: { light: [0.75, 0.3, 0.58], deep: '#1d3a4c', body: '#4a8a96', lit: '#d2f0ea', spark: '#fafffc', warm: '#e6f4e8', warmth: 0.2, ink: '#08141c' },
  C: { light: [0.1, 0.85, 0.5], deep: '#2a6298', body: '#6cb0d8', lit: '#dcf4fc', spark: '#f0fbff', warm: '#c8f0ff', warmth: 0.3, ink: '#050e20' },
  D: { light: [-0.5, 0.65, 0.57], deep: '#1c3a60', body: '#4a82ae', lit: '#b4dcf0', spark: '#ffffff', warm: '#ffb066', warmth: 0.12, under: [0.3, -0.85, 0.4], ink: '#080c16' },
};
// Each world's ice breaks its own way. A piece: [x, y, z, half width, half
// height, half depth, lean, cuts, how rough] in parts of the berg's box.
const KINDS = {
  // a jagged berg: a heavy body, peaks leaning out of it
  A: (r) => [[0, -0.34, 0, 0.84, 0.5, 0.8, 0, 13, 0.16], [-0.34 + r() * 0.16, 0.2, 0.05, 0.34, 0.72, 0.5, 0.16, 8, 0.1], [0.3 + r() * 0.2, 0.02, 0.2, 0.3, 0.62, 0.5, -0.24, 8, 0.12], [0.02, -0.5, 0.3, 0.46, 0.36, 0.5, 0.15, 8, 0.12]],
  // splinters, blown to a point downstream
  B: (r) => [[0.34, 0.02, 0, 0.56, 0.8, 0.8, 0, 14, 0.18], [-0.24, 0.32, 0.1, 0.66, 0.32, 0.4, -0.16 - r() * 0.12, 8, 0.08], [-0.2, -0.32, 0.2, 0.7, 0.3, 0.4, 0.1 + r() * 0.12, 8, 0.08], [-0.36, 0, 0.05, 0.58, 0.24, 0.4, 0, 8, 0.08]],
  // a cluster of crystals, growing out of one another
  C: (r) => [[0, 0, -0.1, 0.62, 0.62, 0.6, 0.2, 14, 0.15], ...[0.1, 1.25, 2.2, 3.35, 4.4, 5.45].map((t, i) => { const a = t + (r() - 0.5) * 0.5; return [Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0.1 + (i % 3) * 0.12, 0.27 + r() * 0.08, 0.62, 0.3, Math.PI / 2 - a, 'crystal', 0]; })],
  // blocks sawn out of the moon
  D: (r) => [[0, 0, 0, 0.84, 0.84, 0.8, (r() < 0.5 ? -1 : 1) * (0.07 + r() * 0.08), 'block', 0.1]],
};
export function iceberg(o, id, k, cx, cy, w, h, seed, { far = 0, haze = null, cuts = 0, jag = 0.24, mark = false } = {}) {
  const C = ICE[id];
  const r = rnd(seed);
  const a = w / 2, b = h / 2, dep = Math.min(a, b) * 0.95;
  const L = C.light, U = C.under;
  const flip = r() < 0.5 && id !== 'B' ? -1 : 1; // (B's always point downstream)
  const parts = cuts ? [[0, 0, 0, 1, 1, 1, 0, cuts, jag]] : KINDS[id](r);
  const P = []; // every cutting plane: [nx, ny, nz, distance]
  const pieces = parts.map(([px0, py0, pz, pw0, ph0, pd, lean, kind, rough]) => {
    const A2 = a * pw0, B2 = b * ph0, D2 = dep * pd;
    const from = P.length;
    const add = (n, d) => {
      const l = Math.hypot(...n);
      n = n.map((v) => v / l);
      const co = Math.cos(lean * flip), si = Math.sin(lean * flip);
      P.push([n[0] * co + n[1] * si, n[1] * co - n[0] * si, n[2], d / l]);
    };
    if (kind === 'crystal') {
      // six sides and a slanting point
      const R0 = Math.min(a, b) * pw0 * 1.05, len = Math.min(a, b) * ph0 * 1.15 * (Math.abs(Math.sin(lean)) > 0.7 ? a : b) / Math.min(a, b);
      const t0 = r() * 1;
      for (let i = 0; i < 6; i++) add([Math.cos(t0 + i * 1.0472), 0, Math.sin(t0 + i * 1.0472)], R0 * (0.8 + r() * 0.2));
      for (let i = 0; i < 3; i++) add([Math.cos(t0 + i * 2.1) * 1.1, 1, Math.sin(t0 + i * 2.1) * 1.1], len * (0.85 + r() * 0.2));
      add([0, -1, 0], len);
    } else if (kind === 'block') {
      for (const n of [[1, 0, 0.12], [-1, 0, 0.12], [0, 1, 0.3], [0, -1, 0.16], [0.03, 0.02, 1], [0, 0, -1]]) add(n, Math.abs(n[0]) * A2 + Math.abs(n[1]) * B2 + Math.abs(n[2]) * D2 * 0.9);
      // (a corner or two broken off)
      for (let i = 0; i < 3; i++) { const t = 0.5 + r() * 5.5; const n = [Math.cos(t), Math.sin(t), 0.5]; add(n, (Math.abs(n[0]) * A2 + Math.abs(n[1]) * B2 + 0.5 * D2) * (0.68 + r() * 0.14)); }
    } else {
      // evenly spread directions, jittered; between a ball's reach and a
      // block's, so it fills its box well
      for (let i = 0; i < kind; i++) {
        const z = 1 - (2 * (i + 0.5)) / kind;
        const s1 = Math.sqrt(1 - z * z);
        const t = i * 2.39996 + seed + (r() - 0.5) * 0.7;
        const n = [s1 * Math.cos(t), z + (r() - 0.5) * 0.35, s1 * Math.sin(t)];
        const ball = Math.hypot(n[0] * A2, n[1] * B2, n[2] * D2);
        const block = Math.abs(n[0]) * A2 + Math.abs(n[1]) * B2 + Math.abs(n[2]) * D2;
        add(n, (ball * 0.62 + block * 0.38) * (1 - r() * rough));
      }
    }
    return [px0 * a * flip, py0 * b, pz * dep, from, P.length];
  });
  const pw = Math.ceil(w * k) + 4, ph = Math.ceil(h * k) + 4;
  const id0 = new Int16Array(pw * ph).fill(-1);
  const thick = new Float32Array(pw * ph);
  const back = new Int16Array(pw * ph);
  const piece = new Int8Array(pw * ph);
  for (let j = 0; j < ph; j++) {
    for (let i = 0; i < pw; i++) {
      const x0 = (i + 0.5 - pw / 2) / k, y0 = -(j + 0.5 - ph / 2) / k;
      if (Math.abs(x0) > a || Math.abs(y0) > b) continue;
      const m = j * pw + i;
      let top = -1e9;
      pieces.forEach(([ox, oy, oz, from, to], pi) => {
        const x = x0 - ox, y = y0 - oy;
        let zf = 1e9, zb = -1e9, f = -1, g = -1;
        for (let q = from; q < to; q++) {
          const [nx, ny, nz, dd] = P[q];
          const v = dd - nx * x - ny * y;
          if (Math.abs(nz) < 0.02) { if (v < 0) return; continue; }
          if (nz > 0) { if (v / nz < zf) { zf = v / nz; f = q; } } else if (v / nz > zb) { zb = v / nz; g = q; }
        }
        if (zf <= zb || f < 0) return;
        thick[m] = Math.max(thick[m], zf - zb);
        if (zf + oz > top) { top = zf + oz; id0[m] = f; back[m] = Math.max(0, g); piece[m] = pi; }
      });
    }
  }
  const lit = (n, l) => Math.max(0, n[0] * l[0] + n[1] * l[1] + n[2] * l[2]);
  const deep = hex(C.deep), body = hex(C.body), pale = hex(C.lit), spark = hex(C.spark), warm = hex(C.warm), ink = hex(C.ink);
  const hz = haze && hex(haze);
  const c = document.createElement('canvas');
  c.width = pw;
  c.height = ph;
  const x2 = c.getContext('2d');
  const img = x2.createImageData(pw, ph);
  const at = (i, j) => (i < 0 || j < 0 || i >= pw || j >= ph ? -1 : id0[j * pw + i]);
  const fr = P.map(() => 0.86 + r() * 0.28); // (each facet a little lighter or darker)
  for (let j = 0; j < ph; j++) {
    for (let i = 0; i < pw; i++) {
      const m = j * pw + i;
      const f = id0[m];
      if (f < 0) continue;
      const n = P[f];
      const edge = at(i + 1, j) < 0 || at(i - 1, j) < 0 || at(i, j + 1) < 0 || at(i, j - 1) < 0;
      const th = (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16;
      let col;
      if (edge) col = far ? mix3(deep, body, 0.3 + lit(n, L)) : ink;
      else {
        const l = lit(n, L) * fr[f];
        // light soaked up by the ice: thin parts pale, the middle deep
        const t = clamp(thick[m] / (dep * 2));
        let v = l * 1.12 + (1 - t) * 0.4 - 0.1;
        v += lit(P[back[m]].map((q) => -q), L) * 0.16; // the far side's facets, faintly
        v += (fbm(i / k / 3 + seed, j / k / 3) - 0.5) * 0.22; // cloudy inside
        const s = Math.floor(clamp(v, 0, 1.18) * 7 + th * 0.8) / 7;
        col = s < 0.45 ? mix3(deep, body, s / 0.45) : mix3(body, pale, (s - 0.45) / 0.6);
        if (l > 0.55) col = mix3(col, warm, (l - 0.55) * C.warmth);
        if (U) col = mix3(col, warm, Math.floor(lit(n, U) * 5 + th) / 5 * 0.5); // (a furnace's glow from below)
        // snow lies on what faces up
        if (n[1] > 0.62 && fbm(i / k / 2, j / k / 2 + seed) > 0.42) col = mix3(col, spark, 0.55);
        // edges between facets catch the light
        // (a piece in front throws a line of shade on the one behind)
        if (j > 1 && at(i, j - 2) >= 0 && piece[m] !== piece[m - pw * 2]) col = mix3(col, deep, 0.5);
        const nb = [at(i + 1, j), at(i, j - 1)];
        for (const q of nb) if (q >= 0 && q !== f) col = mix3(col, lit(P[q], L) + l > 0.75 ? spark : pale, 0.6);
        if (hash(i >> 1, (j >> 1) + seed * 31) > 0.988) col = mix3(col, spark, 0.7); // bubbles and grit
      }
      if (mark && !edge) {
        // (cut faces: the harvesters' saw lines)
        const y = j / k;
        if (n[2] > 0.8 && Math.floor(y * 2) % 11 === 0) col = mix3(col, deep, 0.4);
        if (n[2] > 0.8 && Math.floor(y * 2) % 11 === 1) col = mix3(col, spark, 0.35);
        // a hazard band clamped round it, for the tugs to pull
        const X = (i - pw / 2) / k / a;
        if (X > 0.3 && X < 0.3 + 3.2 / a) col = hex(Math.floor((i / k + y) / 1.5) % 2 ? '#c8943c' : '#1c1a22');
        if (X > 0.3 && X < 0.3 + 0.5 / a) col = hex('#f0c878');
      }
      if (far) col = mix3(col, hz, far);
      const p = m * 4;
      img.data[p] = col[0]; img.data[p + 1] = col[1]; img.data[p + 2] = col[2]; img.data[p + 3] = 255;
    }
  }
  x2.putImageData(img, 0, 0);
  o.drawImage(c, Math.round(cx * k - pw / 2), Math.round(cy * k - ph / 2));
}

// ---- helpers for the scenes ----
function glow(o, k, x, y, rad, color, a, sx = 1, sy = 1) {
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
}
function stars(o, k, n, seed, cols, ok = () => true) {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * W * 2) / 2, y = Math.floor(r() * H * 2) / 2, b = r();
    if (!ok(x, y)) continue;
    o.fillStyle = cols[b > 0.9 ? 2 : b > 0.55 ? 1 : 0];
    o.fillRect(x * k, y * k, k / 2, k / 2);
    if (b > 0.97) { o.fillRect((x - 0.5) * k, y * k, 1.5 * k, k / 2); o.fillRect(x * k, (y - 0.5) * k, k / 2, 1.5 * k); }
  }
}
function flakes(o, k, n, seed, color, len, slant = 0) {
  const r = rnd(seed);
  o.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, l = len * (0.4 + r());
    for (let q = 0; q < l; q += 0.5) o.fillRect(Math.round((x + q) * k), Math.round((y + q * slant) * k), Math.ceil(k / 2), Math.ceil(k / 4));
  }
}

export const CONCEPTS = {
  A: { name: 'RING OF ICE' },
  B: { name: "COMET'S TAIL" },
  C: { name: 'FROZEN HEART' },
  D: { name: 'HARVEST YARD' },
};

const SCENES = {
  // Low over the planet's rings as the sun comes up behind it: a sea of ice
  // running away to the horizon, the rings' far side arching over the sky.
  A(o, k) {
    const sun = { x: 150, y: 74 };
    const P = { x: 92, y: 190, r: 142 }; // (only its lit edge shows)
    const HZ = 92; // the rings' horizon
    const sky = R([0, '#070c1c'], [0.45, '#0f1a34'], [0.7, '#26365e'], [0.9, '#5a668e'], [1, '#a8a4bc']);
    paint(o, k, 0.5, (x, y) => {
      const d = Math.hypot((x - sun.x) * 0.7, (y - sun.y) * 1.25);
      return ramp(sky, clamp(0.98 - d / 92) * 0.75 + clamp(y / HZ) * 0.25);
    });
    stars(o, k, 120, 5, ['#3a4668', '#7f8fb4', '#e8eefc'], (x, y) => y < 60);
    // the far side of the rings, arching across the sky behind the planet
    paint(o, k, 0.5, (x, y) => {
      const u = (x - P.x) / 176, v = (y - 104) / 92;
      const q = Math.hypot(u, v);
      if (y > HZ || q < 0.72 || q > 1) return null;
      const band = noise(q * 60, 2) * 0.6 + noise(q * 19, 8) * 0.4;
      if (Math.abs(q - 0.9) < 0.008) return null;
      const warm = clamp(1 - Math.abs(x - sun.x) / 120);
      const c = mix3(hex('#53688e'), hex('#e6dce8'), warm * 0.7);
      return [...c, (0.1 + band * 0.42) * (0.4 + warm * 0.45)];
    });
    // the planet: a dark limb with a thin bright edge of air
    paint(o, k, 0.5, (x, y) => {
      const d = P.r - Math.hypot(x - P.x, y - P.y);
      if (y > HZ || d < -5) return null;
      const near = clamp(1 - Math.hypot(x - sun.x, y - sun.y) / 100);
      if (d < 0) return [...mix3(hex('#5a94c4'), hex('#fff0e0'), near), (0.35 + near * 0.6) * (1 + d / 5) ** 2];
      const b = fbm(x / 30, (P.r - d) / 5) * 0.5;
      const base = mix3(hex('#0e1a34'), hex('#25365c'), b + near * 0.25);
      return mix3(base, mix3(hex('#4f8cc0'), hex('#e8dcec'), near), Math.exp(-d / 4) * (0.4 + near * 0.5));
    });
    glow(o, k, sun.x, sun.y, 70, '#8c9ce0', 0.5, 1.5, 0.8);
    glow(o, k, sun.x, sun.y, 26, '#fff0dc', 0.95);
    glow(o, k, sun.x, sun.y, 90, '#dce0ff', 0.55, 1.6, 0.05);
    o.fillStyle = '#fff6e0';
    o.beginPath(); o.arc(sun.x * k, sun.y * k, 4.2 * k, 0, 7); o.fill();
    // the rings, near side: a glittering plain in perspective
    paint(o, k, 0.5, (x, y) => {
      if (y < HZ) return null;
      const t = (y - HZ + 0.6) / (H - HZ);
      const z = 1 / t;
      const wx = (x - 104) * z * 0.12;
      const band = noise(z * 6 + wx * 0.02, 3) * 0.55 + noise(z * 17, 9) * 0.3;
      const path = Math.exp(-(((x - sun.x) / (7 + t * 62)) ** 2)); // the sun's path on the ice
      const g = fbm(wx * 1.5, z * 9);
      let c = mix3(hex('#0c1830'), hex('#3b5a86'), clamp(band * 0.75 + (g - 0.5) * 0.7 - t * 0.25));
      c = mix3(c, hex('#b8bcd8'), path * (0.62 - t * 0.35) * (0.45 + g));
      return mix3(c, hex('#9aa4c8'), Math.exp(-t * 14) * 0.65);
    });
    // its pieces: rows of small bergs growing nearer, lit from the sun's side
    const r = rnd(11);
    for (let i = 0; i < 230; i++) {
      const t = (i / 230) ** 1.8;
      const y = HZ + 1.5 + t * 46, x = r() * W, s = 0.6 + t * 6 * (0.5 + r());
      const near = clamp(1 - Math.abs(x - sun.x) / 90);
      if (s < 2.2) {
        o.fillStyle = near > 0.4 && r() < 0.7 ? '#f4f0f6' : r() < 0.5 ? '#7fa0c4' : '#4c6c96';
        o.fillRect(Math.round(x * 2) / 2 * k, Math.round(y * 2) / 2 * k, Math.max(0.5, Math.round(s) / 2) * 2 * k / 2, k / 2);
        o.fillStyle = '#0c1830';
        o.fillRect(Math.round(x * 2) / 2 * k, (Math.round(y * 2) / 2 + 0.5) * k, Math.max(0.5, Math.round(s) / 2) * k, k / 2);
      } else iceberg(o, 'A', k, x, y, s * 1.9, s * 1.05, 40 + i, { far: 0.66 - t * 0.12, haze: '#16264a', cuts: 12 });
    }
    flakes(o, k, 26, 3, 'rgba(226,234,255,0.5)', 1.5);
  },

  // Inside the tail of a great comet: its burning head far ahead, streams of
  // ice and gas pouring past you.
  B(o, k) {
    const N = { x: 172, y: 42 };
    paint(o, k, 0.5, (x, y) => {
      // the streams run back from the head, spreading as they go
      const dx = N.x + 6 - x, dy = y - N.y;
      const warp = (noise(x / 46 + 3, y / 34) - 0.5) * smooth(10, 130, dx) * 0.36;
      const ang = Math.atan2(dy - dx * 0.22 - (dx * dx) / 900, Math.max(4, dx + 16)) + warp;
      const along = Math.hypot(dx, dy);
      const st = fbm(ang * 13 + 5, along / 150) * 0.65 + noise(ang * 46, along / 60) * 0.35;
      const inside = Math.exp(-((ang / 0.72) ** 2)) * smooth(-14, 30, dx);
      const v = inside * (0.25 + smooth(0.32, 0.78, st) * 1.05) * (1 - along / 420);
      const base = mix3(hex('#070d18'), hex('#101c2c'), fbm(x / 60, y / 40));
      const gas = mix3(hex('#1d4a56'), hex('#8ac0b8'), clamp(v * 1.25 - 0.3));
      const dust = mix3(hex('#4a3444'), hex('#e0b48c'), clamp(v * 1.2 - 0.3)); // (the dust tail, curving lower)
      const low = smooth(-0.02, 0.34, ang);
      return mix3(base, mix3(gas, dust, low), clamp(v * 0.95));
    });
    stars(o, k, 90, 9, ['#2c4050', '#6f8c98', '#eafaf4']);
    glow(o, k, N.x, N.y, 74, '#5fa8a0', 0.5);
    glow(o, k, N.x, N.y, 34, '#c8ece0', 0.75);
    // the head: a tumbling mountain of dirty ice, jets bursting off it
    const r = rnd(4);
    for (let i = 0; i < 9; i++) {
      const a = 2.3 + (i / 8) * 1.9, l = 16 + r() * 20;
      o.save();
      o.globalCompositeOperation = 'lighter';
      const g = o.createLinearGradient(N.x * k, N.y * k, (N.x + Math.cos(a) * l) * k, (N.y - Math.sin(a) * l) * k);
      g.addColorStop(0, 'rgba(210,244,232,0.5)');
      g.addColorStop(1, 'rgba(120,190,180,0)');
      o.fillStyle = g;
      o.beginPath();
      o.moveTo(N.x * k, N.y * k);
      o.lineTo((N.x + Math.cos(a - 0.09) * l) * k, (N.y - Math.sin(a - 0.09) * l) * k);
      o.lineTo((N.x + Math.cos(a + 0.09) * l) * k, (N.y - Math.sin(a + 0.09) * l) * k);
      o.fill();
      o.restore();
    }
    iceberg(o, 'B', k, N.x, N.y, 34, 25, 77, { far: 0.42, haze: '#c4e8de', cuts: 34, jag: 0.2 });
    // what it sheds, far off, strung out along the streams
    for (let i = 0; i < 46; i++) {
      const d = 14 + r() * 170, a = (r() - 0.42) * 0.8, t = r();
      const x = N.x - d, y = N.y + d * 0.22 + Math.tan(a) * d * 0.8;
      iceberg(o, 'B', k, x, y, 2 + t * t * 13, 1.6 + t * t * 8, 200 + i, { far: 0.62 - t * 0.12, haze: '#2c5660', cuts: 14 });
    }
    flakes(o, k, 90, 8, 'rgba(214,240,232,0.42)', 7, -0.1);
    flakes(o, k, 26, 18, 'rgba(244,255,250,0.7)', 11, -0.1);
  },

  // Inside a moon the invaders split open: walls of blue ice above and below
  // in the distance, light falling through the crack, the planet beyond it.
  C(o, k) {
    const gap = (x) => 58 + Math.sin(x / 47) * 7 + (noise(x / 9, 1) - 0.5) * 8;
    paint(o, k, 0.5, (x, y) => {
      const c = ramp(R([0, '#081432'], [0.5, '#123458'], [1, '#3f86a8']), clamp(1.05 - Math.hypot((x - 128) / 118, (y - 56) / 54)));
      return c;
    });
    glow(o, k, 128, 54, 84, '#6fbcd8', 0.36, 1.2, 0.8);
    // the planet, seen through the crack
    paint(o, k, 0.5, (x, y) => {
      const dx = (x - 134) / 23, dy = (y - 52) / 23, d = Math.hypot(dx, dy);
      if (d > 1) return null;
      const l = clamp(-dx * 0.5 - dy * 0.6 + 0.55);
      return [...mix3(mix3(hex('#245a84'), hex('#a4d0e0'), l), hex('#5c9cbc'), 0.3 + 0.2 * Math.sin(dy * 14 + dx * 2)), 0.85];
    });
    // the walls, layer behind layer, their edges catching the light
    const layers = [
      { up: 34, dn: 78, amp: 16, col: '#1f5484', rim: '#7cc4dc', f: 13, s: 3 },
      { up: 22, dn: 94, amp: 20, col: '#123664', rim: '#4a94bc', f: 17, s: 11 },
      { up: 8, dn: 112, amp: 22, col: '#0a2046', rim: '#2c6494', f: 21, s: 23 },
    ];
    for (const G of layers) {
      // (jagged: hanging and standing blades of ice, each its own height)
      const edge = (x, up) => {
        let best = up ? -99 : 999;
        const c0 = Math.floor(x / G.f);
        for (let c = c0 - 2; c <= c0 + 2; c++) {
          const h = hash(c, G.s + (up ? 0 : 50)), h2 = hash(c, G.s + 7 + (up ? 0 : 50));
          const mid = (c + 0.2 + h2 * 0.6) * G.f, len = G.amp * (0.25 + h * 1.0), half = G.f * (0.45 + h2 * 0.5);
          const e = len * (1 - Math.abs(x - mid) / half) * 1.25;
          if (up) best = Math.max(best, G.up - G.amp * 0.5 + e); else best = Math.min(best, G.dn + G.amp * 0.5 - e);
        }
        return best;
      };
      paint(o, k, 0.5, (x, y) => {
        const u = edge(x, true), d = edge(x, false);
        const inU = y < u, inD = y > d;
        if (!inU && !inD) return null;
        const e = inU ? u - y : y - d;
        const slope = inU ? edge(x + 1, true) - edge(x - 1, true) : edge(x + 1, false) - edge(x - 1, false);
        const face = clamp(0.5 + (inU ? -slope : slope) * 0.16 * (x < 128 ? 1 : -1)); // the side facing the light
        let c = mix3(hex(G.col), hex('#081634'), clamp(e / 46) * 0.8);
        c = mix3(c, hex(G.rim), Math.exp(-e / 5) * 0.55 * face + face * 0.12);
        if (e < 0.8) c = mix3(c, hex(G.rim), 0.45 + face * 0.55);
        // cracks and layers frozen into it
        const q1 = (x * 0.9 + (inU ? y : -y) * 0.55 + G.s * 5) / 17, q2 = (x * 0.7 - (inU ? y : -y) * 0.8 + G.s * 3) / 23;
        const fc = hash(Math.floor(q1), Math.floor(q2) + G.s); // (big flat facets, each its own shade)
        c = mix3(c, hex(fc > 0.5 ? G.rim : '#081634'), Math.abs(fc - 0.5) * 0.34);
        if (e > 3 && (q1 - Math.floor(q1) < 0.03 || q2 - Math.floor(q2) < 0.022) && fc > 0.35) c = mix3(c, hex(G.rim), 0.3);
        return c;
      });
      // shafts of light between the layers
      if (G === layers[2]) continue;
      o.save();
      o.globalCompositeOperation = 'lighter';
      for (const [x0, w, len, a] of [[84, 9, -44, 0.13], [112, 16, -20, 0.16], [142, 8, 12, 0.13], [160, 13, 40, 0.12]]) {
        const g = o.createLinearGradient(0, 18 * k, 0, 136 * k);
        g.addColorStop(0, `rgba(190,236,250,${a})`);
        g.addColorStop(1, 'rgba(120,200,235,0)');
        o.fillStyle = g;
        o.beginPath();
        o.moveTo(x0 * k, 10 * k);
        o.lineTo((x0 + w) * k, 10 * k);
        o.lineTo((x0 + w * 1.9 + len) * k, H * k);
        o.lineTo((x0 + len) * k, H * k);
        o.fill();
      }
      o.restore();
    }
    void gap;
    flakes(o, k, 55, 6, 'rgba(206,240,250,0.55)', 0.8);
    flakes(o, k, 18, 16, 'rgba(240,252,255,0.85)', 0.5);
  },

  // The Ice Harvesters' yard: a small moon half cut away in terraces, drill
  // rigs and gantries on it, floodlights in the ice dust, furnaces melting
  // it down.
  D(o, k) {
    paint(o, k, 0.5, (x, y) => mix3(mix3(hex('#080c18'), hex('#1a2238'), clamp(y / H * 0.8 + fbm(x / 50, y / 26) * 0.5 - 0.15)), hex('#6a3c30'), 0.7 * Math.exp(-(((x - 58) / 70) ** 2) - ((y - 138) / 34) ** 2)));
    stars(o, k, 90, 15, ['#36405c', '#7884a4', '#eef2ff'], (x, y) => y < 90);
    // the moon they're cutting up: whole on the right, terraces on the left
    const M = { x: 150, y: 66, r: 47 };
    const cut = (y) => M.x - 12 + Math.floor((y - 24) / 9) * -5.5 + 14; // (each terrace steps out)
    paint(o, k, 0.5, (x, y) => {
      const dx = (x - M.x) / M.r, dy = (y - M.y) / M.r, d = Math.hypot(dx, dy);
      if (d > 1) return null;
      const c0 = cut(y);
      if (x < c0) return null;
      const ter = (y - 24) / 9 - Math.floor((y - 24) / 9);
      const z = Math.sqrt(1 - d * d);
      if (x < c0 + 20 && y > 24 && y < 112) {
        // a cut face: flat, scored, brighter
        const l = 0.62 - (x - c0) / 34;
        let c = mix3(hex('#3a5272'), hex('#b8d0e2'), clamp(l + (fbm(x / 4, y / 2) - 0.5) * 0.35));
        if (ter < 0.12) c = mix3(c, hex('#e8f2fa'), 0.6);
        if (ter > 0.82) c = mix3(c, hex('#141e34'), 0.6);
        if (Math.floor(y * 2) % 4 === 0) c = mix3(c, hex('#1c2a44'), 0.3);
        return mix3(c, hex('#c87848'), clamp((y - 70) / 60) * 0.35);
      }
      let v = clamp(-dx * 0.45 - dy * 0.55 + z * 0.35) * 0.8 + (fbm(x / 9, y / 9) - 0.5) * 0.45;
      for (const [cx, cy, cr] of [[176, 44, 6], [166, 74, 8], [184, 82, 4.5], [160, 32, 4], [172, 98, 5]]) {
        const q = Math.hypot(x - cx, y - cy) / cr;
        if (q < 1) v += (x - cx + y - cy) / cr * 0.16 - 0.1; else if (q < 1.18) v += 0.1;
      }
      return mix3(hex('#141e36'), hex('#86a4c2'), clamp(v * 1.25));
    }, 11);
    // blocks being hauled off, far away
    const r = rnd(8);
    for (let i = 0; i < 17; i++) iceberg(o, 'D', k, r() * 112, 30 + r() * 88, 3 + r() * 8, 3 + r() * 6, 500 + i, { far: 0.55, haze: '#1c2640', cuts: 9, jag: 0.12 });
    // gantries and rigs against it
    const line = (x0, y0, x1, y1, w, c) => { o.strokeStyle = c; o.lineWidth = w * k; o.beginPath(); o.moveTo(x0 * k, y0 * k); o.lineTo(x1 * k, y1 * k); o.stroke(); };
    const box = (x, y, w, h, c) => { o.fillStyle = c; o.fillRect(x * k, y * k, w * k, h * k); };
    const truss = (x0, y0, x1, y1, h, c, lit) => {
      const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 4));
      line(x0, y0, x1, y1, 0.75, lit); line(x0, y0 + h, x1, y1 + h, 0.75, c);
      for (let i = 0; i < n; i++) { const a = i / n, b2 = (i + 1) / n; const X = (t) => x0 + (x1 - x0) * t, Y = (t) => y0 + (y1 - y0) * t; line(X(a), Y(a) + (i % 2 ? h : 0), X(b2), Y(b2) + (i % 2 ? 0 : h), 0.4, c); }
    };
    const hazard = (x, y, w, h) => { box(x, y, w, h, '#a87c30'); for (let i = 0; i < w; i += 2) for (let q = 0; q < h; q += 0.5) if (((i + q) % 2) < 1) box(x + i + q % 2 * 0.5, y + q, Math.min(1, w - i), 0.5, '#15141c'); };
    truss(10, 54, 122, 40, 5, '#2c3044', '#66708c');
    for (const [x, y, h] of [[34, 56, 52], [92, 48, 48]]) { truss(x, y, x + 0.01, y + h, 0, '#2c3044', '#4a526c'); line(x - 2, y, x - 4, y + h, 0.75, '#3a4058'); line(x + 2, y, x + 4, y + h, 0.75, '#3a4058'); for (let q = 4; q < h; q += 6) line(x - 2 - q / h * 2, y + q, x + 2 + q / h * 2, y + q + 5, 0.4, '#2c3044'); }
    // the great saw at the cut
    const S = { x: 122, y: 58, r: 15 };
    o.fillStyle = '#10121c';
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; o.beginPath(); o.moveTo((S.x + Math.cos(a) * S.r) * k, (S.y + Math.sin(a) * S.r) * k); o.lineTo((S.x + Math.cos(a + 0.12) * (S.r + 2.4)) * k, (S.y + Math.sin(a + 0.12) * (S.r + 2.4)) * k); o.lineTo((S.x + Math.cos(a + 0.3) * S.r) * k, (S.y + Math.sin(a + 0.3) * S.r) * k); o.fill(); }
    paint(o, k, 0.5, (x, y) => {
      const dx = x - S.x, dy = y - S.y, d = Math.hypot(dx, dy);
      if (d > S.r) return null;
      const a = Math.atan2(dy, dx);
      if (d < 3) return hex('#c08c3c');
      if (d > 5 && d < 10.5 && ((a * 6 / Math.PI / 2 + 6) % 1) < 0.5) return hex('#171a28');
      return mix3(hex('#343a4e'), hex('#9aa4b8'), clamp(0.45 + Math.cos(a * 2 + 1) * 0.4 + (d > S.r - 1 ? 0.3 : 0)));
    });
    hazard(100, 42, 20, 4);
    hazard(26, 50, 14, 4);
    truss(108, 46, 120, 56, 3, '#3a3e50', '#8a7040');
    // the furnaces, low on the left, glowing, their steam lit from below
    for (const [x, y, w] of [[14, 118, 26], [58, 122, 32]]) {
      box(x, y, w, 26, '#1a1e2e');
      box(x, y, w, 1, '#5a6480');
      hazard(x, y + 2, w, 2.5);
      for (let i = 2; i < w - 4; i += 6) { box(x + i, y + 8, 4, 5, '#ff9c4a'); box(x + i, y + 8, 4, 1.5, '#ffe0a0'); }
      box(x + w * 0.3, y - 10, 3, 10, '#262b3e'); box(x + w * 0.7, y - 14, 3, 14, '#262b3e'); box(x + w * 0.3, y - 10, 0.5, 10, '#5a6480'); box(x + w * 0.7, y - 14, 0.5, 14, '#5a6480');
      glow(o, k, x + w / 2, y + 9, 34, '#ff8a3c', 0.55, 1.2, 0.8);
    }
    paint(o, k, 0.5, (x, y) => {
      let a = 0;
      for (const [sx, sy] of [[23, 108], [33, 104], [69, 112], [82, 108]]) {
        const up = sy - y; if (up < 0 || up > 74) continue;
        const cx = sx - up * 0.25 + Math.sin(up / 7 + sx) * 2.5, w = 1.5 + up * 0.15;
        a = Math.max(a, Math.exp(-(((x - cx) / w) ** 2)) * (1 - up / 74) * (0.45 + fbm(x / 4, y / 4 + sx)) * 0.6);
      }
      return a < 0.05 ? null : [...mix3(hex('#6c7a98'), hex('#e09868'), clamp((y - 70) / 45)), a];
    });
    // floodlights cutting through the ice dust
    o.save();
    o.globalCompositeOperation = 'lighter';
    for (const [x, y, a, l, w, s] of [[34, 50, 0.38, 104, 0.1, 0.26], [92, 44, 0.05, 80, 0.13, 0.28], [92, 44, 2.72, 76, 0.1, 0.17]]) {
      const g = o.createRadialGradient(x * k, y * k, 0, x * k, y * k, l * k);
      g.addColorStop(0, `rgba(255,240,206,${s * 1.7})`); g.addColorStop(0.4, `rgba(230,226,210,${s * 0.6})`); g.addColorStop(1, 'rgba(200,210,230,0)');
      o.fillStyle = g;
      o.beginPath(); o.moveTo(x * k, y * k); o.lineTo((x + Math.cos(a - w) * l) * k, (y + Math.sin(a - w) * l) * k); o.lineTo((x + Math.cos(a + w) * l) * k, (y + Math.sin(a + w) * l) * k); o.fill();
    }
    o.restore();
    for (const [x, y] of [[34, 50], [92, 44]]) { glow(o, k, x, y, 12, '#fff0c8', 0.9); box(x - 1, y - 1, 2, 2, '#fffbe8'); }
    for (const [x, y] of [[10, 53], [121, 39], [71, 107], [150, 18]]) { glow(o, k, x, y, 7, '#ff5c36', 0.7); box(x - 0.5, y - 0.5, 1, 1, '#ffd0b0'); }
    // sparks of ice where the saw bites
    const s = rnd(3);
    for (let i = 0; i < 60; i++) { const a = -1.2 + s() * 2.1, d = 12 + s() * 24; box(S.x + 5 + Math.cos(a + 1.2) * d * -0.6, S.y - 4 + Math.sin(a) * d, 0.5, 0.5, s() < 0.4 ? '#ffffff' : '#a8c4dc'); }
    flakes(o, k, 40, 12, 'rgba(210,222,240,0.5)', 1);
  },
};

export function paintScene(id, k) {
  const c = document.createElement('canvas');
  c.width = W * k;
  c.height = H * k;
  const o = c.getContext('2d');
  o.imageSmoothingEnabled = false;
  SCENES[id](o, k);
  return c;
}
export const GAME = { W, H };
