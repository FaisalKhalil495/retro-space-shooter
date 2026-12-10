// Three looks for Rust Moon's world in the new look (level 2's redesign,
// step 3), for the owner to choose from: a whole game screen each, painted
// in the game's pixel style at fineness k (pixels a game pixel), with the
// level's real new enemies placed on it by tools/look/canyon-sheet.mjs.
//   A  Dusk canyon: a low orange sun, long shadows, rock lit from the right
//   B  Dust storm:  hazy brown air, the sun a pale disc, dust blowing past
//   C  Red night:   a violet sky, stars, a banded gas giant lighting the rock
// Not loaded by the game. Layers back to front: sky, sun / planet, far
// mesas (hazed), nearer canyon walls, dust, the Dust Pirates' far signs
// (a wrecked sail ship, a camp's smoke), the floor, the rock spires (the
// solid ones you can crash into: outlined, lit and sharp, so they never
// look like scenery).

const W = 208;
const H = 144;
const FLOOR = 14;
const FY = H - FLOOR; // the floor's top (game y)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const rnd = (seed) => {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

export const CONCEPTS = {
  A: {
    name: 'DUSK CANYON',
    sky: [[0, '#1c1226'], [0.35, '#361a32'], [0.62, '#6a2c34'], [0.82, '#b2523a'], [1, '#e88e4a']],
    horizon: 112,
    sun: { x: 156, y: 98, r: 12, core: '#fff1cf', mid: '#ffc070', halo: '#ff9a4a', haloR: 60, haloA: 0.55 },
    far: { col: '#4e2636', haze: '#a2483c', rim: '#f0a060', top: 84, amp: 14, flat: true },
    mid: { col: '#30182a', strata: '#26121f', rim: '#d0683e', top: 100, amp: 18 },
    light: 1, // (from the right)
    spire: ['#140a12', '#2a1420', '#46202a', '#7a3a2e', '#c4603a', '#f8aa66'],
    floor: { base: '#26141c', mid: '#3e2026', top: '#7a3a2e', lip: '#e0884a', speck: '#a85438' },
    dust: { col: '#f0a060', a: 0.1, bands: 3 },
    stars: 18,
    shadowLen: -7,
  },
  B: {
    name: 'DUST STORM',
    sky: [[0, '#2e2220'], [0.4, '#5a3e2c'], [0.75, '#8a6240'], [1, '#b08654']],
    horizon: 114,
    sun: { x: 62, y: 38, r: 5.5, core: '#f3e6c8', mid: '#dcc8a2', halo: '#e8c890', haloR: 40, haloA: 0.35 },
    far: { col: '#7a5636', haze: '#a07a50', rim: '#c89c6a', top: 90, amp: 10, flat: true },
    mid: { col: '#5a3a26', strata: '#4a2e20', rim: '#b08654', top: 102, amp: 14 },
    light: -0.4, // (soft, from up and to the left)
    spire: ['#1a100c', '#3a2418', '#5a3a26', '#7e5434', '#a8784a', '#d8aa70'],
    floor: { base: '#3a2418', mid: '#54341f', top: '#8a6240', lip: '#c8a070', speck: '#b08654' },
    dust: { col: '#d8b07a', a: 0.22, bands: 7 },
    stars: 0,
    shadowLen: 3,
  },
  C: {
    name: 'RED NIGHT',
    sky: [[0, '#08071a'], [0.45, '#140f2c'], [0.75, '#251838'], [1, '#3e1e3a']],
    horizon: 112,
    planet: { x: 166, y: 36, r: 27 },
    moon2: { x: 44, y: 26, r: 4 },
    far: { col: '#221430', haze: '#3a1e3a', rim: '#c8683e', top: 88, amp: 13, flat: true },
    mid: { col: '#1a0f22', strata: '#140a1a', rim: '#a8503a', top: 100, amp: 18 },
    light: 0.8,
    spire: ['#0c0712', '#1e1224', '#36182a', '#6a2c2c', '#b0503a', '#ec8a52'],
    floor: { base: '#170d18', mid: '#2a1622', top: '#5a2a2a', lip: '#c8683e', speck: '#7a3a2e' },
    dust: { col: '#c8683e', a: 0.06, bands: 2 },
    stars: 70,
    shadowLen: -5,
  },
};

// A canvas of the whole screen at fineness k, filled by fn(px, py) -> colour
// per cell of `cell` game pixels (a chunky, dithered far layer).
function paintCells(k, cell, fn) {
  const c = document.createElement('canvas');
  c.width = W * k;
  c.height = H * k;
  const x = c.getContext('2d');
  const img = x.createImageData(c.width, c.height);
  const d = img.data;
  const n = Math.round(cell * k);
  for (let py = 0; py < c.height; py += n) {
    for (let px = 0; px < c.width; px += n) {
      const col = fn(px / k, py / k, (px / n) & 3, (py / n) & 3);
      if (!col) continue;
      const [r, g, b, a = 255] = typeof col === 'string' ? hex(col) : col;
      for (let yy = py; yy < Math.min(py + n, c.height); yy++) {
        for (let xx = px; xx < Math.min(px + n, c.width); xx++) {
          const i = (yy * c.width + xx) * 4;
          d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = a;
        }
      }
    }
  }
  x.putImageData(img, 0, 0);
  return c;
}
// A colour from a list of [t, colour] stops, dithered between steps.
function ramp(stops, t, bx, by) {
  t = Math.max(0, Math.min(1, t));
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  const [t0, c0] = stops[i];
  const [t1, c1] = stops[i + 1];
  const f = (t - t0) / (t1 - t0);
  // four in-between shades, then an ordered dither between neighbours
  const q = f * 4;
  const lo = Math.floor(q);
  const pick = q - lo > (BAYER[by * 4 + bx] + 0.5) / 16 ? lo + 1 : lo;
  return mix(c0, c1, Math.min(4, pick) / 4);
}
// A skyline: a height (game y) per game x, flat-topped mesas or rough walls.
function skyline(seed, top, amp, flat) {
  const r = rnd(seed);
  const ys = [];
  let y = top + r() * amp;
  let target = y;
  let run = 0;
  for (let x = 0; x <= W; x++) {
    if (flat) {
      if (run-- <= 0) {
        run = 8 + Math.floor(r() * 26);
        const cliff = r() < 0.5;
        target = cliff ? top + r() * amp : y + (r() - 0.5) * 6;
      }
      // (mesa sides slope down like scree, a couple of pixels a column)
      y += Math.max(-2.2, Math.min(2.2, target - y));
      ys.push(Math.round(y * 2) / 2);
    } else {
      y += (r() - 0.5) * 3 + (top + amp * 0.5 - y) * 0.08;
      ys.push(y + Math.sin(x * 0.21 + seed) * 2);
    }
  }
  return ys;
}

export function paintScene(id, k) {
  const C = CONCEPTS[id];
  const out = document.createElement('canvas');
  out.width = W * k;
  out.height = H * k;
  const o = out.getContext('2d');
  o.imageSmoothingEnabled = false;
  // ---- the sky (and stars) ----
  const r = rnd(7);
  const stars = Array.from({ length: C.stars }, () => [r() * W, r() * C.horizon * 0.7, r()]);
  o.drawImage(paintCells(k, 0.5, (x, y, bx, by) => ramp(C.sky, y / C.horizon, bx, by)), 0, 0);
  for (const [sx, sy, b] of stars) {
    o.fillStyle = b > 0.85 ? '#fff1dc' : b > 0.5 ? '#b8a8c8' : '#6a5a7a';
    o.fillRect(Math.round(sx * 2) / 2 * k, Math.round(sy * 2) / 2 * k, k / 2, k / 2);
  }
  // ---- the sun, or the gas giant ----
  const glow = (x, y, R, col, a) => {
    const g = o.createRadialGradient(x * k, y * k, 0, x * k, y * k, R * k);
    const [cr, cg, cb] = hex(col);
    g.addColorStop(0, `rgba(${cr},${cg},${cb},${a})`);
    g.addColorStop(0.35, `rgba(${cr},${cg},${cb},${a * 0.35})`);
    g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    o.fillStyle = g;
    o.fillRect((x - R) * k, (y - R) * k, R * 2 * k, R * 2 * k);
  };
  const disc = (x, y, R, col) => {
    o.fillStyle = col;
    o.beginPath();
    o.arc(x * k, y * k, R * k, 0, Math.PI * 2);
    o.fill();
  };
  if (C.sun) {
    const s = C.sun;
    glow(s.x, s.y, s.haloR, s.halo, s.haloA);
    disc(s.x, s.y, s.r + 1.5, s.mid);
    disc(s.x, s.y, s.r, s.core);
  }
  if (C.planet) {
    const p = C.planet;
    glow(p.x, p.y, p.r * 1.7, '#c8683e', 0.2);
    // banded, lit from the left (the far sun), its night side dark
    o.drawImage(paintCells(k, 0.5, (x, y, bx, by) => {
      const dx = (x - p.x) / p.r, dy = (y - p.y) / p.r;
      const d = dx * dx + dy * dy;
      if (d > 1) return null;
      const band = Math.sin(dy * 9 + Math.sin(dx * 3) * 0.6);
      const base = band > 0.5 ? '#c8804a' : band > -0.2 ? '#a85a36' : '#86402e'; // (muted: enemies must stand out on it)
      const lit = -dx * 0.75 + 0.35 - dy * 0.2;
      const q = Math.max(0, Math.min(1, (lit + 0.3) * 0.9));
      const dark = ramp([[0, '#1e0f1c'], [0.5, mix(base, '#1e0f1c', 0.5)], [1, base]], q, bx, by);
      return d > 0.92 ? mix(dark, '#ffd9a0', 0.25) : dark;
    }), 0, 0);
    // a thin ring, behind and in front
    o.strokeStyle = 'rgba(232,200,150,0.3)';
    o.lineWidth = 0.5 * k;
    o.beginPath();
    o.ellipse(p.x * k, p.y * k, p.r * 1.7 * k, p.r * 0.32 * k, -0.25, 0, Math.PI * 2);
    o.stroke();
    const m = C.moon2;
    disc(m.x, m.y, m.r, '#d8c8b8');
    disc(m.x + 1.2, m.y - 0.6, m.r * 0.8, '#0c0a1a');
  }
  // ---- the furthest buttes, almost lost in the haze ----
  const vfar = skyline(41, C.far.top - 16, C.far.amp + 6, true);
  o.drawImage(paintCells(k, 0.5, (x, y, bx, by) => {
    if (y < vfar[Math.floor(x)]) return null;
    return ramp([[0, mix(C.far.col, C.far.haze, 0.6)], [1, C.far.haze]], (y - vfar[Math.floor(x)]) / 30, bx, by);
  }), 0, 0);
  // ---- far mesas, hazed towards the horizon ----
  const far = skyline(11, C.far.top, C.far.amp, C.far.flat);
  o.drawImage(paintCells(k, 0.5, (x, y, bx, by) => {
    const top = far[Math.floor(x)];
    if (y < top) return null;
    const t = Math.min(1, (y - top) / 20);
    if (y - top < 0.6) return C.far.rim;
    return ramp([[0, C.far.col], [1, C.far.haze]], t * 0.7, bx, by);
  }), 0, 0);
  // a wrecked sail ship of the Dust Pirates on a far mesa, and a camp's smoke
  const wx = 46;
  const wy = far[wx];
  o.fillStyle = mix(C.far.col, '#000000', 0.25);
  o.fillRect((wx - 5) * k, (wy - 2) * k, 10 * k, 2 * k);
  o.fillRect((wx + 1) * k, (wy - 9) * k, 0.5 * k, 7 * k);
  o.beginPath();
  o.moveTo((wx + 1.5) * k, (wy - 8.5) * k);
  o.lineTo((wx + 5) * k, (wy - 4) * k);
  o.lineTo((wx + 1.5) * k, (wy - 3.5) * k);
  o.fill();
  for (let i = 0; i < 7; i++) {
    o.fillStyle = `rgba(${hex(C.far.haze).join(',')},${0.35 - i * 0.04})`;
    o.beginPath();
    o.arc((112 + i * 2.5) * k, (far[112] - 3 - i * 4.5) * k, (1.2 + i * 0.6) * k, 0, Math.PI * 2);
    o.fill();
  }
  // ---- nearer canyon walls ----
  const mid = skyline(23, C.mid.top, C.mid.amp, false);
  o.drawImage(paintCells(k, 0.5, (x, y, bx, by) => {
    const xi = Math.floor(x);
    const top = mid[xi];
    if (y < top) return null;
    const slope = (mid[Math.min(W, xi + 1)] - mid[Math.max(0, xi - 1)]) * C.light;
    if (y - top < 0.6) return slope < -0.3 ? C.mid.rim : mix(C.mid.col, C.mid.rim, 0.35);
    const strata = Math.floor((y + Math.sin(x * 0.15) * 1.5) / 3) % 3 === 0;
    return strata ? C.mid.strata : C.mid.col;
  }), 0, 0);
  // ---- dust drifting across ----
  const dr = rnd(31);
  for (let i = 0; i < C.dust.bands; i++) {
    const y = 40 + dr() * 80;
    const [cr, cg, cb] = hex(C.dust.col);
    const g = o.createLinearGradient(0, (y - 4) * k, 0, (y + 4) * k);
    g.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
    g.addColorStop(0.5, `rgba(${cr},${cg},${cb},${C.dust.a})`);
    g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    o.fillStyle = g;
    o.fillRect(0, (y - 4) * k, W * k, 8 * k);
  }
  if (id === 'B') {
    // streaks of blowing sand
    o.fillStyle = 'rgba(232,200,150,0.35)';
    for (let i = 0; i < 60; i++) o.fillRect(dr() * W * k, (20 + dr() * 110) * k, (3 + dr() * 9) * k, 0.5 * k);
  }
  // a dust devil far off
  for (let i = 0; i < 9; i++) {
    o.fillStyle = `rgba(${hex(C.dust.col).join(',')},${0.12 + i * 0.015})`;
    o.beginPath();
    o.ellipse((178 + Math.sin(i * 1.3) * 1.5) * k, (FY - 4 - i * 3) * k, (1.2 + i * 0.5) * k, 1.1 * k, 0, 0, Math.PI * 2);
    o.fill();
  }
  // ---- the floor ----
  const F = C.floor;
  o.drawImage(paintCells(k, 0.5, (x, y, bx, by) => {
    if (y < FY) return null;
    const d = y - FY;
    if (d < 0.5) return F.lip;
    if (d < 1.5) return F.top;
    const g = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    const n = g - Math.floor(g);
    if (n > 0.96) return F.speck;
    const ripple = Math.sin(x * 0.7 + Math.floor(d) * 1.7) > 0.85 && d < 6;
    if (ripple) return F.top;
    return ramp([[0, F.mid], [1, F.base]], d / FLOOR, bx, by);
  }), 0, 0);
  // pebbles
  const pr = rnd(5);
  for (let i = 0; i < 26; i++) {
    const x = pr() * W, y = FY + 2 + pr() * (FLOOR - 4), w = 0.8 + pr() * 1.4;
    o.fillStyle = F.base;
    o.fillRect(x * k, (y + 0.5) * k, (w + 0.5) * k, 0.5 * k);
    o.fillStyle = F.top;
    o.fillRect(x * k, y * k, w * k, 0.5 * k);
  }
  return out;
}

// A rock spire (the solid kind), w x h standing on the floor at x, lit from
// the concept's light: outlined, banded, a bright rim on the lit side, a
// cast shadow on the floor away from the light, rubble round its foot.
export function paintSpire(o, id, k, x, w, h, seed) {
  const C = CONCEPTS[id];
  const P = C.spire;
  const r = rnd(seed);
  const rows = [];
  for (let y = 0; y < h; y++) {
    const t = y / h;
    rows.push(Math.max(1.5, (w / 2) * (0.45 + 0.55 * Math.sqrt(t))) + (r() - 0.5) * 1.2);
  }
  const top = FY - h;
  // its shadow along the floor
  o.fillStyle = 'rgba(10,4,10,0.45)';
  o.beginPath();
  o.ellipse((x + w / 2 + C.shadowLen) * k, (FY + 1.2) * k, (w * 0.5 + Math.abs(C.shadowLen)) * k, 1.4 * k, 0, 0, Math.PI * 2);
  o.fill();
  const c = paintCells(k, 0.25, (px, py) => {
    const y = py - top;
    if (y < 0 || y >= h || px < x || px >= x + w) return null;
    const yi = Math.floor(y);
    const half = rows[yi];
    const dx = px + 0.125 - (x + w / 2);
    if (Math.abs(dx) > half) return null;
    if (Math.abs(dx) > half - 0.35 || y < 0.3) return P[0];
    const n = (dx / half) * Math.sign(C.light || 1) * Math.min(1, Math.abs(C.light) + 0.4);
    let s = n > 0.6 ? 4 : n > 0.15 ? 3 : n > -0.35 ? 2 : 1;
    if (n > 0.6 && Math.abs(dx) > half - 1.1) s = 5; // the lit rim
    if (y < 1.6) s = Math.min(5, s + 1); // its lit top
    if (Math.floor(y + Math.sin(px * 0.8) * 0.6) % 5 === 0 && y > 2) s = Math.max(1, s - 1); // strata
    const g = Math.sin(px * 91.7 + py * 47.3) * 43758.5;
    if (g - Math.floor(g) > 0.94) s = Math.max(1, s - 1);
    return P[s];
  });
  o.drawImage(c, 0, 0);
  // rubble at its foot
  for (const dx of [-1.5, w + 0.2, w * 0.2 - 2]) {
    o.fillStyle = P[0];
    o.fillRect((x + dx - 0.25) * k, (FY - 1.25) * k, 2 * k, 1.5 * k);
    o.fillStyle = P[3];
    o.fillRect((x + dx) * k, (FY - 1) * k, 1.5 * k, 0.75 * k);
  }
  return { x, w, h, top };
}
export const GAME = { W, H, FY };
