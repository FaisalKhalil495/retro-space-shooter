import { STALKER_K, STALKER_PAL, STALKER_GRID, STALKER_PLACES, STALKER_MARKS, STALKER_ROWS } from './stalkerart.js?v=0.43.0';

// The Mesa Titan's pictures (the new look): its pieces, baked from the
// owner's painting (js/stalkerart.js, 4 pixels a game pixel), painted at
// the look's fineness and turned about their pivots as they're drawn.
//
// Places are in game pixels from the picture's own origin (the painting's
// top-left corner, scaled to the game); the fight moves the whole Titan by
// where it stands.

const B = STALKER_K;
const RGB = STALKER_PAL.map((h) => {
  const v = parseInt(h.slice(1), 16);
  // (in the byte order canvas pixel data uses)
  return (255 << 24) | ((v & 0xff) << 16) | (v & 0xff00) | (v >> 16);
});
const GLOW = [8, 9, 10, 11]; // the glow colours in STALKER_PAL
const g = (p) => ({ x: p[0] / B, y: p[1] / B });

// Places on it, in game pixels.
export const PLACE = Object.fromEntries(Object.entries(STALKER_PLACES).map(([n, P]) => [n, { pivot: g(P.pivot), to: P.to ? g(P.to) : null }]));
export const MARK = {
  eye: g(STALKER_MARKS.eye),
  heart: g(STALKER_MARKS.heart),
  crystalsF: STALKER_MARKS.crystalsF.map(([t, b]) => ({ tip: g(t), base: g(b) })),
  crystalsB: STALKER_MARKS.crystalsB.map(([t, b]) => ({ tip: g(t), base: g(b) })),
};
// Its outline box (game pixels), from the pieces as they stand.
export const BOX = (() => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const n of Object.keys(PLACE)) {
    const G = STALKER_GRID[n];
    x0 = Math.min(x0, G.gx / B);
    y0 = Math.min(y0, G.gy / B);
    x1 = Math.max(x1, (G.gx + G.w) / B);
    y1 = Math.max(y1, (G.gy + G.h) / B);
  }
  return { x0, y0, x1, y1 };
})();

// The baked grids, unpacked: 0 clear, else 1 + a colour in STALKER_PAL.
const grids = {};
function grid(name) {
  if (grids[name]) return grids[name];
  const G = STALKER_GRID[name];
  const v = new Uint8Array(G.w * G.h);
  const rows = STALKER_ROWS[name].split('/');
  for (let j = 0; j < G.h; j++) {
    const r = rows[j];
    let i = 0;
    for (let p = 0; p < r.length; ) {
      const ch = r[p++];
      let n = 0;
      while (p < r.length && r.charCodeAt(p) >= 48 && r.charCodeAt(p) <= 57) n = n * 10 + (r.charCodeAt(p++) - 48);
      n = n || 1;
      const c = ch === '.' ? 0 : ch.charCodeAt(0) - 64;
      v.fill(c, j * G.w + i, j * G.w + i + n);
      i += n;
    }
  }
  grids[name] = { ...G, v };
  return grids[name];
}
// Its body with the cracks of each stage: 1 cracks of light across it, 2
// more and wider (drawn into the baked grid, only on its stone).
function torsoGrid(stage) {
  const key = 'torso' + stage;
  if (grids[key]) return grids[key];
  const T = grid('torso');
  const v = T.v.slice();
  const lines = [...STALKER_MARKS.cracks, ...(stage > 1 ? STALKER_MARKS.cracks3 : [])];
  const wide = stage > 1 ? 1.6 : 1.2; // (half widths, in baked pixels)
  for (const line of lines) {
    for (let s = 0; s < line.length - 1; s++) {
      const [ax, ay] = line[s];
      const [bx, by] = line[s + 1];
      const len = Math.hypot(bx - ax, by - ay);
      for (let t = 0; t <= len; t += 0.5) {
        const x = ax + ((bx - ax) * t) / len - T.gx;
        const y = ay + ((by - ay) * t) / len - T.gy;
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const i = Math.floor(x + dx), j = Math.floor(y + dy);
            if (i < 0 || j < 0 || i >= T.w || j >= T.h) continue;
            const o = j * T.w + i;
            if (!v[o] || v[o] === 13) continue; // (clear, or its outline)
            const d = Math.hypot(dx, dy);
            const lit = v[o] - 1 >= GLOW[0]; // (already glowing)
            if (d <= wide * 0.5) v[o] = 1 + GLOW[0];
            else if (d <= wide) {
              if (v[o] !== 1 + GLOW[0]) v[o] = 1 + GLOW[1];
            } else if (d <= wide + 1.2 && !lit) v[o] = 1 + GLOW[3];
          }
        }
      }
    }
  }
  grids[key] = { ...T, v };
  return grids[key];
}

// A piece's picture at fineness k (its .hi the sharp one; look: the body's
// stage cracks), and where its top-left corner is from its pivot (game
// pixels). The fight turns it about its pivot as it draws it: each of its
// pixels is a quarter of a game pixel, under two screen pixels on a phone,
// so the screen's nearest-pixel turning keeps it crisp, at any angle, with
// nothing more to paint or keep.
const cache = new Map();
export function piece(name, k, look = 0) {
  const key = name + '|' + k + '|' + look;
  let pic = cache.get(key);
  if (pic) return pic;
  const G = name === 'torso' && look ? torsoGrid(look) : grid(name);
  const P = pivotOf(name);
  const f = k / B; // (its pixels per baked pixel)
  const W = Math.ceil(G.w / B) * k; // (whole game pixels, so its normal-size picture fits exactly)
  const H = Math.ceil(G.h / B) * k;
  const hi = document.createElement('canvas');
  hi.width = W;
  hi.height = H;
  const ctx = hi.getContext('2d');
  const img = ctx.createImageData(W, H);
  const buf = new Uint32Array(img.data.buffer);
  for (let j = 0; j < H; j++) {
    const by = Math.floor((j + 0.5) / f);
    if (by >= G.h) break;
    for (let i = 0; i < W; i++) {
      const bx = Math.floor((i + 0.5) / f);
      if (bx >= G.w) break;
      const c = G.v[by * G.w + bx];
      if (c) buf[j * W + i] = RGB[c - 1];
    }
  }
  ctx.putImageData(img, 0, 0);
  pic = document.createElement('canvas');
  pic.width = W / k;
  pic.height = H / k;
  pic.hi = hi;
  pic.ox = (G.gx - P[0]) / B;
  pic.oy = (G.gy - P[1]) / B;
  cache.set(key, pic);
  return pic;
}
// The same piece already turned by angle a (clockwise, about its pivot),
// painted pixel by pixel (each takes the nearest pixel of the piece as
// baked): drawn without turning, it costs a slow phone far less than the
// screen turning a big picture every frame. For the pieces that hold one
// angle for long (its body and head at a stage's lean).
export function turned(name, a, k, look = 0) {
  const key = 'turned|' + name + '|' + a.toFixed(4) + '|' + k + '|' + look;
  let pic = cache.get(key);
  if (pic) return pic;
  const G = name === 'torso' && look ? torsoGrid(look) : grid(name);
  const P = pivotOf(name);
  const cs = Math.cos(a), sn = Math.sin(a);
  const cx = [G.gx, G.gx + G.w, G.gx, G.gx + G.w].map((x) => (x - P[0]) / B);
  const cy = [G.gy, G.gy, G.gy + G.h, G.gy + G.h].map((y) => (y - P[1]) / B);
  const rx = cx.map((x, i) => x * cs - cy[i] * sn);
  const ry = cx.map((x, i) => x * sn + cy[i] * cs);
  const ox = Math.floor(Math.min(...rx)) - 1;
  const oy = Math.floor(Math.min(...ry)) - 1;
  const W = (Math.ceil(Math.max(...rx)) + 1 - ox) * k;
  const H = (Math.ceil(Math.max(...ry)) + 1 - oy) * k;
  const hi = document.createElement('canvas');
  hi.width = W;
  hi.height = H;
  const ctx = hi.getContext('2d');
  const img = ctx.createImageData(W, H);
  const buf = new Uint32Array(img.data.buffer);
  for (let j = 0; j < H; j++) {
    const v = oy + (j + 0.5) / k;
    for (let i = 0; i < W; i++) {
      const u = ox + (i + 0.5) / k;
      const bx = Math.floor((u * cs + v * sn) * B + P[0] - G.gx);
      const by = Math.floor((-u * sn + v * cs) * B + P[1] - G.gy);
      if (bx < 0 || by < 0 || bx >= G.w || by >= G.h) continue;
      const c = G.v[by * G.w + bx];
      if (c) buf[j * W + i] = RGB[c - 1];
    }
  }
  ctx.putImageData(img, 0, 0);
  pic = document.createElement('canvas');
  pic.width = W / k;
  pic.height = H / k;
  pic.hi = hi;
  pic.ox = ox;
  pic.oy = oy;
  cache.set(key, pic);
  return pic;
}
const pivotOf = (name) => (STALKER_PLACES[name] || STALKER_PLACES.head).pivot; // (the brow turns with the head)
// Is a point (game pixels from the pivot, the piece turned by an angle
// whose cosine and sine are cs, sn) on the piece's solid pixels? (Its hit
// area: the baked piece itself.)
export function solidAt(name, cs, sn, x, y, look = 0) {
  const G = name === 'torso' && look ? torsoGrid(look) : grid(name);
  const P = pivotOf(name);
  const u = x * B, v = y * B;
  const bx = Math.floor(u * cs + v * sn + P[0] - G.gx);
  const by = Math.floor(-u * sn + v * cs + P[1] - G.gy);
  if (bx < 0 || by < 0 || bx >= G.w || by >= G.h) return false;
  return G.v[by * G.w + bx] > 0;
}
// Turns a point (game pixels from a pivot) by angle a (clockwise).
export function turnPt(x, y, a) {
  const cs = Math.cos(a), sn = Math.sin(a);
  return { x: x * cs - y * sn, y: x * sn + y * cs };
}
// ---- the things the fight adds, painted by code ----
const INK = '#120a12';
const hexRGB = (h) => {
  const v = parseInt(h.slice(1), 16);
  return (255 << 24) | ((v & 0xff) << 16) | (v & 0xff00) | (v >> 16);
};
const inPoly = (x, y, pts) => {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
};
// Paints shapes (game pixels: { poly, col } or { ell: [cx, cy, rx, ry], col },
// later ones on top) at fineness k with a thin dark outline round them all;
// the picture's .ox, .oy is its top-left corner in the shapes' own units.
function shapes(list, k, outline = true) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const s of list) {
    const pts = s.poly || [[s.ell[0] - s.ell[2], s.ell[1] - s.ell[3]], [s.ell[0] + s.ell[2], s.ell[1] + s.ell[3]]];
    for (const [x, y] of pts) {
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  const ox = Math.floor(x0) - 1, oy = Math.floor(y0) - 1;
  const W = (Math.ceil(x1) + 1 - ox) * k, H = (Math.ceil(y1) + 1 - oy) * k;
  const hi = document.createElement('canvas');
  hi.width = W;
  hi.height = H;
  const ctx = hi.getContext('2d');
  const img = ctx.createImageData(W, H);
  const buf = new Uint32Array(img.data.buffer);
  const cols = list.map((s) => hexRGB(s.col));
  for (let j = 0; j < H; j++) {
    const y = oy + (j + 0.5) / k;
    for (let i = 0; i < W; i++) {
      const x = ox + (i + 0.5) / k;
      for (let n = list.length - 1; n >= 0; n--) {
        const s = list[n];
        const on = s.poly ? inPoly(x, y, s.poly) : ((x - s.ell[0]) / s.ell[2]) ** 2 + ((y - s.ell[1]) / s.ell[3]) ** 2 <= 1;
        if (on) {
          buf[j * W + i] = cols[n];
          break;
        }
      }
    }
  }
  if (outline) {
    const ink = hexRGB(INK);
    const solid = Uint8Array.from(buf, (v) => (v ? 1 : 0));
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        if (solid[j * W + i]) continue;
        if ((i > 0 && solid[j * W + i - 1]) || (i < W - 1 && solid[j * W + i + 1]) || (j > 0 && solid[(j - 1) * W + i]) || (j < H - 1 && solid[(j + 1) * W + i])) buf[j * W + i] = ink;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const pic = document.createElement('canvas');
  pic.width = W / k;
  pic.height = H / k;
  pic.hi = hi;
  pic.ox = ox;
  pic.oy = oy;
  return pic;
}
function kept(key, make) {
  let pic = cache.get(key);
  if (!pic) {
    pic = make();
    cache.set(key, pic);
  }
  return pic;
}
// The knuckles' crystals: a diamond lying along +x from its base (0, 0) to
// its tip (len, 0), half as wide as `w`. How: 'whole', 'hot' (charging a
// spray), 'pale' (just hit), 'grow' (growing back: g 1..4, its glow
// creeping in), 'stub' (broken off).
export const CRYSTAL_RAMP = ['#fff6c0', '#ffd448', '#f2a428', '#b06c14'];
const DIM = ['#9a6a3a', '#6e4626', '#4a2c18', '#2a1810'];
export function crystalPic(len, w, how, k, g = 4) {
  return kept(['crystal', len, w, how, g, k].join('|'), () => {
    if (how === 'stub') return shapes([{ ell: [0.4, 0, 1.2, 1.1], col: DIM[2] }, { ell: [0.2, -0.3, 0.6, 0.5], col: DIM[1] }], k);
    const L = how === 'grow' ? len * (0.25 + 0.75 * (g / 4)) : len;
    const R = how === 'grow' ? DIM : CRYSTAL_RAMP;
    const hot = how === 'hot', pale = how === 'pale';
    const c = (i) => (pale ? '#fffbe8' : hot ? CRYSTAL_RAMP[Math.max(0, i - 1)] : R[i]);
    const list = [
      { poly: [[0, 0], [L * 0.45, -w], [L, 0], [L * 0.45, w]], col: c(2) },
      { poly: [[L * 0.45, -w], [L, 0], [L * 0.45, 0]], col: c(0) },
      { poly: [[0, 0], [L * 0.45, -w], [L * 0.45, 0]], col: c(1) },
      { poly: [[0, 0], [L * 0.45, w * 0.9], [L * 0.2, w * 0.3]], col: c(3) },
    ];
    if (how === 'grow') list.push({ poly: [[L * 0.15, 0], [L * 0.45, -w * 0.4 * (g / 4)], [L * 0.8, 0], [L * 0.45, w * 0.4 * (g / 4)]], col: CRYSTAL_RAMP[1] });
    return shapes(list, k);
  });
}
// A splinter of crystal it flicks at you (pointing along +x, its middle at
// (0, 0); it covers the 3-pixel square that hurts).
export function shardPic(k) {
  return kept('shard|' + k, () =>
    shapes([
      { poly: [[-2.6, 0], [-0.4, -1.7], [2.8, 0], [-0.4, 1.7]], col: CRYSTAL_RAMP[2] },
      { poly: [[-0.4, -1.7], [2.8, 0], [-0.4, 0]], col: CRYSTAL_RAMP[0] },
      { poly: [[-2.6, 0], [-0.4, -1.7], [-0.4, 0]], col: CRYSTAL_RAMP[1] },
    ], k),
  );
}
// Its eye open (o 1..3: how wide), its middle at (0, 0).
export function eyePic(o, k, pale = false) {
  return kept(['eye', o, k, pale].join('|'), () => {
    const rx = 1.4 + o * 0.6, ry = 0.9 + o * 0.45;
    return shapes([
      { ell: [0, 0, rx, ry], col: pale ? '#fffbe8' : '#f29a20' },
      { ell: [0, -0.1, rx * 0.72, ry * 0.7], col: pale ? '#ffffff' : '#ffd040' },
      { ell: [0, 0, rx * 0.35, ry * 0.55], col: '#fff6c0' },
    ], k);
  });
}
// The crystal heart in its chest (stage 3), open (o 1..3) and glowing; its
// middle at (0, 0).
export function heartPic(o, k, pale = false) {
  return kept(['heart', o, k, pale].join('|'), () => {
    const rx = 2.2 + o * 0.7, ry = 3 + o * 0.8;
    const c = pale ? ['#ffffff', '#fffbe8', '#fff6c0'] : ['#f2a428', '#ffd448', '#fff6c0'];
    return shapes([
      { poly: [[0, -ry], [rx, -ry * 0.1], [0, ry], [-rx, -ry * 0.1]], col: c[0] },
      { poly: [[0, -ry * 0.75], [rx * 0.7, -ry * 0.1], [0, ry * 0.7], [-rx * 0.45, -ry * 0.15]], col: c[1] },
      { poly: [[0, -ry * 0.5], [rx * 0.3, -ry * 0.1], [0, ry * 0.3], [-rx * 0.2, -ry * 0.1]], col: c[2] },
    ], k);
  });
}
// A tube of its telescoping forearm (n 0 widest .. 2), lying along +x from
// (0, 0), PISTON_LEN long: dark machinery lit along its top, amber bands.
export const PISTON_LEN = 60;
const TUBE_W = [1.5, 1.2, 0.95];
export function pistonPic(n, k) {
  return kept(['piston', n, k].join('|'), () => {
    const w = TUBE_W[n];
    const list = [
      { poly: [[0, -w], [PISTON_LEN, -w], [PISTON_LEN, w], [0, w]], col: '#423e40' },
      { poly: [[0, -w], [PISTON_LEN, -w], [PISTON_LEN, -w * 0.25], [0, -w * 0.25]], col: '#6c6664' },
      { poly: [[0, -w], [PISTON_LEN, -w], [PISTON_LEN, -w * 0.7], [0, -w * 0.7]], col: '#a49e98' },
    ];
    for (let x = 6; x < PISTON_LEN; x += 9) list.push({ poly: [[x, -w * 0.25], [x + 1, -w * 0.25], [x + 1, w], [x, w]], col: n ? '#f28a16' : '#1c181c' });
    return shapes(list, k);
  });
}
// A slab of canyon rock for its rock wall, falling rocks and the tower it
// throws: a rough lump w x h lit from the top-left (seed: its shape).
export function rockPic(w, h, seed, k) {
  return kept(['rock', w, h, seed, k].join('|'), () => {
    let r = seed * 9301 + 49297;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    const n = 9;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const f = 0.78 + rnd() * 0.22;
      pts.push([Math.cos(a) * (w / 2) * f, Math.sin(a) * (h / 2) * f]);
    }
    const lit = pts.map(([x, y]) => [x * 0.8 - w * 0.08, y * 0.75 - h * 0.1]);
    const top = pts.map(([x, y]) => [x * 0.45 - w * 0.16, y * 0.4 - h * 0.22]);
    const list = [
      { poly: pts, col: '#431f1e' },
      { poly: lit, col: '#874630' },
      { poly: top, col: '#c47a4e' },
    ];
    for (let i = 0; i < 3; i++) {
      const cx = (rnd() - 0.5) * w * 0.6, cy = (rnd() - 0.3) * h * 0.5;
      list.push({ poly: [[cx, cy], [cx + w * 0.14, cy + h * 0.05], [cx + w * 0.05, cy + h * 0.1]], col: '#431f1e' });
    }
    list.push({ poly: [[-w * 0.3, -h * 0.34], [-w * 0.05, -h * 0.4], [-w * 0.12, -h * 0.3]], col: '#eca878' });
    return shapes(list, k);
  });
}
// Every picture painted so far (for the tests), and forgetting them all
// (another level).
export const stalkerPictures = () => [...cache.values()];
export function forgetStalker() {
  cache.clear();
}
