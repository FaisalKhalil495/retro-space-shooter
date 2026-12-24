import { VIEW_W, VIEW_H, HUD_H } from './config.js?v=0.55.1';
import { seeded } from './util.js?v=0.55.1';
import { DETAIL, FINE, detailCanvas, pixels, grit } from './detail.js?v=0.55.1';
import { look, isNew } from './look.js?v=0.55.1';
import { DUSK, paintPic, rampPix, mix } from './canyon2.js?v=0.55.1';
import { crystalShape, IcePicture, CRYSTAL, CRYSTAL_BITS } from './ice.js?v=0.55.1';

// Solid things in the way, for levels that have them:
//   - Rust Moon (and later the Ember Mines' tunnels): a floor strip along the
//     bottom (you can't fly into it; it doesn't hurt) and rock spires standing
//     on it, which scroll with the ground, cost 2 health blocks if you crash
//     into one, and stop shots.
//   - Frostring: drifting slabs of ice (see addSlab), which work like spires
//     but float, and break: your shots crack them until they shatter.
// Everything here moves at GROUND_SPEED, the same speed as pickups drift,
// so the ground, spires, the turrets on them and anything else standing on
// the ground all move together.

export const GROUND_SPEED = 20;
// The tallest a spire can be. (On levels with ground, cargo pods fly above
// it, so a spire can never get in the way of one.)
export const MAX_SPIRE = 74;
// Spires this tall or less count as "short": they only fill the bottom third
// of the screen. Ambushes from behind wait for a stretch of short spires.
export const SHORT_SPIRE = 44;
// How far flying things keep above a spire's top: enough to clear a cliff
// turret sitting on it too.
export const ROCK_CLEARANCE = 10;

// There's always at least this much open space to fly through, top to bottom,
// across any stretch of the screen SLAB_WINDOW wide (so slabs can't wall you in
// or make a staircase you can't squeeze through).
const SLAB_GAP = 30;
const SLAB_WINDOW = 44;
const SLAB_DROP = 32; // how fast a slab drifting in from above or below moves into place
// What a shot stopping on the White Front's snow throws up.
export const SNOW_DUST = ['#a8c7e2', '#dde8f1', '#ffffff'];
export const ICE_COLORS = ['#2a3a58', '#4d6890', '#7f9cc0', '#b8cde3', '#e6eef7'];

const FLOOR_COLORS = ['#3a2224', '#57302a', '#7a4632', '#9a6a4a'];
const SPIRE_COLORS = ['#2e1c1f', '#4a2a27', '#6b3d2e', '#8c5a3e', '#a8785a'];

// A spire is a tapering column of layered rock, painted once when it's made
// (each spire keeps its own picture; nothing is kept after it scrolls away).
// Double detail (v0.22.0): painted in half-pixel steps with the same shape
// as before, plus thin dark strata lines, a lit left edge and grit.
export function spireImage(w, h, seed) {
  const { canvas } = detailCanvas(w, h);
  const px = pixels(canvas);
  const r = seeded(seed);
  const rows = [];
  for (let y = 0; y < h; y++) {
    // Narrow at the top, widest at the base, with a slightly ragged edge.
    const k = y / h;
    rows.push(Math.max(1.5, (w / 2) * (0.45 + 0.55 * Math.sqrt(k))) + (r() - 0.5) * 1.2);
  }
  const bands = [];
  for (let y = 0; y < h; y++) bands.push(Math.floor((y + Math.floor(r() * 2)) / 4) % 3); // rock strata
  for (let fy = 0; fy < h * DETAIL; fy++) {
    const y = Math.floor(fy / DETAIL);
    // The edge runs smoothly from one row's width to the next.
    const t = (fy % DETAIL) / DETAIL;
    const half = rows[y] * (1 - t) + rows[Math.min(h - 1, y + 1)] * t;
    const band = bands[y];
    for (let fx = 0; fx < w * DETAIL; fx++) {
      const dx = (fx + 0.5) / DETAIL - w / 2;
      if (Math.abs(dx) > half) continue;
      const edge = Math.abs(dx) > half - 0.5 || fy === 0;
      let shade = dx < -half * 0.3 ? 3 : dx < half * 0.35 ? 2 : 1;
      if (band === 1) shade = Math.max(1, shade - 1);
      if (y < 2) shade = Math.min(4, shade + 1);
      if (!edge && dx < 0 && Math.abs(dx) > half - 1) shade = Math.min(4, shade + 1); // lit left edge
      if (fy % (4 * DETAIL) === 0 && fy > 0) shade = Math.max(1, shade - 1); // a thin dark stratum line
      const g = grit(fx, fy, seed);
      if (g < 0.05) shade = Math.max(1, shade - 1);
      else if (g > 0.97) shade = Math.min(4, shade + 1);
      px.set(fx, fy, edge ? SPIRE_COLORS[0] : SPIRE_COLORS[shade]);
    }
  }
  px.done();
  return canvas;
}

// The canyon floor: layered ground with pebbles, a pattern that repeats
// every 16 pixels, painted once at double detail as one strip a screen and
// a tile wide (drawn in one piece, so no seams show between tiles).
const FLOOR_TILE = 16;
const floorTiles = new Map();
export function floorTile(h) {
  if (floorTiles.has(h)) return floorTiles.get(h);
  const { canvas, ctx: c } = detailCanvas(VIEW_W + FLOOR_TILE * 2, h);
  for (let x0 = 0; x0 < VIEW_W + FLOOR_TILE * 2; x0 += FLOOR_TILE) {
    c.save();
    c.translate(x0, 0);
    paintFloorTile(c, h);
    c.restore();
  }
  floorTiles.set(h, canvas);
  return canvas;
}
function paintFloorTile(c, h) {
  c.fillStyle = FLOOR_COLORS[0];
  c.fillRect(0, 0, 16, h);
  c.fillStyle = FLOOR_COLORS[2];
  c.fillRect(0, 0, 16, 1);
  c.fillStyle = FLOOR_COLORS[3];
  c.fillRect(0, 0, 16, 0.5); // the lit lip of the ground
  c.fillStyle = FLOOR_COLORS[1];
  c.fillRect(0, 1, 16, 2);
  // Pebbles (lit on top) and layers of grit.
  const pebble = (x, y, w) => {
    c.fillStyle = FLOOR_COLORS[0];
    c.fillRect(x - 0.5, y + 0.5, w + 1, 1);
    c.fillStyle = FLOOR_COLORS[2];
    c.fillRect(x, y, w, 1);
    c.fillStyle = FLOOR_COLORS[3];
    c.fillRect(x, y, w, 0.5);
  };
  c.fillStyle = FLOOR_COLORS[1];
  c.fillRect(3, 5, 5, 0.5);
  c.fillRect(10, 9, 4, 0.5);
  c.fillRect(1.5, 12.5, 4, 0.5);
  pebble(6, 3, 2);
  pebble(13, 7, 1);
  pebble(1, 10.5, 2.5);
  c.fillStyle = FLOOR_COLORS[3];
  c.fillRect(9.5, 5.5, 0.5, 0.5);
  c.fillRect(4.5, 8, 0.5, 0.5);
  c.fillRect(12, 11.5, 0.5, 0.5);
}

// ---- Rust Moon in the new look (the dusk canyon, js/canyon2.js) ----
// A spire lit by the low sun on the right: the same outline as today's
// (the same rows from the same dice, so it hits exactly where it shows),
// a dark outline so it never looks like scenery, shades by how it faces
// the sun, a bright rim down its lit side, a lit top, strata and grit.
// Painted at the look's fineness, once, as the spire appears.
export function duskSpireImage(w, h, seed, k = look.k) {
  const r = seeded(seed);
  const rows = [];
  for (let y = 0; y < h; y++) {
    const t = y / h;
    rows.push(Math.max(1.5, (w / 2) * (0.45 + 0.55 * Math.sqrt(t))) + (r() - 0.5) * 1.2);
  }
  const P = DUSK.spire.map((c) => {
    const n = parseInt(c.slice(1), 16);
    return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
  });
  const hi = document.createElement('canvas');
  hi.width = w * k;
  hi.height = h * k;
  const pic = document.createElement('canvas');
  pic.width = w;
  pic.height = h;
  pic.hi = hi;
  pic.k = k;
  const x2 = hi.getContext('2d');
  const img = x2.createImageData(hi.width, hi.height);
  const buf = new Uint32Array(img.data.buffer);
  const W = hi.width;
  // (per column: where it is, its half-pixel cell, the strata's wobble)
  const colX = new Float32Array(W);
  const cellX = new Float32Array(W);
  const wob = new Float32Array(W);
  for (let i = 0; i < W; i++) {
    colX[i] = (i + 0.5) / k - w / 2;
    cellX[i] = Math.abs((Math.floor((i / k) * DETAIL) + 0.5) / DETAIL - w / 2);
    wob[i] = Math.sin((i / k) * 0.8) * 0.6;
  }
  let hash = (seed * 2654435761) >>> 0;
  for (let j = 0; j < hi.height; j++) {
    const y = j / k;
    // (the outline is worked out on today's half-pixel grid, exactly as
    // today's spire; the shading inside at the look's own fineness)
    const fy = Math.floor(y * DETAIL);
    const yi = Math.floor(fy / DETAIL);
    const f = (fy % DETAIL) / DETAIL;
    const half = rows[yi] * (1 - f) + rows[Math.min(h - 1, yi + 1)] * f;
    const top = y < 1.6;
    const row = j * W;
    for (let i = 0; i < W; i++) {
      hash = (hash * 1664525 + 1013904223) >>> 0;
      const cx = cellX[i];
      if (cx > half) continue;
      if (cx > half - 0.5 || fy === 0) {
        buf[row + i] = P[0];
        continue;
      }
      const dx = colX[i];
      const n = dx / half;
      let s = n > 0.6 ? 4 : n > 0.15 ? 3 : n > -0.35 ? 2 : 1;
      if (n > 0.6 && Math.abs(dx) > half - 1.1) s = 5; // the lit rim
      if (top && s < 5) s++; // its lit top
      if (y > 2 && Math.floor(y + wob[i]) % 5 === 0 && s > 1) s--; // strata
      if (hash < 0.06 * 4294967296 && s > 1) s--; // grit
      buf[row + i] = P[s];
    }
  }
  x2.putImageData(img, 0, 0);
  return pic;
}
// What a spire throws on the floor in front of it, drawn after the floor:
// its long shadow, cast to the left away from the sun, and rubble round
// its foot. One picture per width (FOOT_L to the left of the spire).
const FOOT_L = 16;
const feet = new Map();
export function spireFoot(w, k = look.k) {
  const key = w + ':' + k;
  if (feet.has(key)) return feet.get(key);
  const c = document.createElement('canvas');
  c.width = w + FOOT_L + 4;
  c.height = 4;
  c.hi = document.createElement('canvas');
  c.hi.width = c.width * k;
  c.hi.height = c.height * k;
  const o = c.hi.getContext('2d');
  o.scale(k, k);
  o.translate(FOOT_L, 1.5); // (x 0 = the spire's left side, y 0 = the floor's top)
  o.fillStyle = 'rgba(10,4,10,0.45)';
  o.beginPath();
  o.ellipse(w / 2 - 7, 1.2, w * 0.5 + 7, 1.4, 0, 0, Math.PI * 2);
  o.fill();
  const P = DUSK.spire;
  for (const dx of [-1.5, w + 0.2, w * 0.2 - 2]) {
    o.fillStyle = P[0];
    o.fillRect(dx - 0.25, -1.25, 2, 1.5);
    o.fillStyle = P[3];
    o.fillRect(dx, -1, 1.5, 0.75);
  }
  feet.set(key, c);
  return c;
}
// The canyon floor at dusk: a lit lip, ripples of sand, specks and
// pebbles, darkening downwards; a strip a screen and two tiles wide whose
// pattern repeats every DUSK_TILE pixels.
const DUSK_TILE = 32;
const DUSK_DUST = ['#7a3a2e', '#c4603a', '#f0a060'];
const duskFloors = new Map();
export function duskFloorTile(h, k = look.k) {
  const key = h + ':' + k;
  if (duskFloors.has(key)) return duskFloors.get(key);
  const F = DUSK.floor;
  const floorRamp = [[0, F.mid], [1, F.base]];
  const W = VIEW_W + DUSK_TILE * 2;
  const tops = {};
  const val = (c) => tops[c] || (tops[c] = (() => {
    const n = parseInt(c.slice(1), 16);
    return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
  })());
  const pic = paintPic(W, h, k, 0.5, (x, d, bx, by) => {
    const u = x % DUSK_TILE;
    if (d < 0.5) return val(F.lip);
    if (d < 1.5) return val(F.top);
    const g = Math.sin(Math.floor(u * 2) * 12.9898 + Math.floor(d * 2) * 78.233) * 43758.5453;
    if (g - Math.floor(g) > 0.965) return val(F.speck);
    if (d < 6 && Math.sin((u / DUSK_TILE) * Math.PI * 2 * 4 + Math.floor(d) * 1.7) > 0.88) return val(F.top);
    return rampPix(floorRamp, d / h, bx, by);
  });
  // pebbles, lit on top (the same in every tile)
  const o = pic.hi.getContext('2d');
  o.scale(k, k);
  const pr = seeded(5);
  const pebbles = [];
  for (let i = 0; i < 5; i++) pebbles.push([pr() * (DUSK_TILE - 3), 2 + pr() * (h - 4), 0.8 + pr() * 1.4]);
  for (let t = 0; t < W; t += DUSK_TILE) {
    for (const [x, y, w] of pebbles) {
      o.fillStyle = F.base;
      o.fillRect(t + x, y + 0.5, w + 0.5, 0.5);
      o.fillStyle = mix(F.top, F.lip, 0.2);
      o.fillRect(t + x, y, w, 0.5);
    }
  }
  duskFloors.set(key, pic);
  return pic;
}

// A slab of ice, painted once at double detail: a pale block with clipped
// corners, a deep blue rim (so it shows against anything), a lit bevel on
// the upper left, a few facet lines and frost specks.
export function slabImage(w, h, seed) {
  const { canvas } = detailCanvas(w, h);
  const px = pixels(canvas);
  const r = seeded(seed);
  const cut = Math.min(3, Math.floor(Math.min(w, h) / 4)); // clipped corners
  const inside = (X, Y) => X > 0 && Y > 0 && X < w && Y < h && Math.min(X, w - X) + Math.min(Y, h - Y) >= cut + 1;
  // Facet lines: short diagonals running down to the right.
  const facets = [];
  for (let i = 0; i < Math.max(1, Math.floor(w / 12)); i++) {
    facets.push({ x: 2 + r() * (w - 6), y: 1.5 + r() * Math.max(0, h / 3 - 1.5), len: Math.min(h - 3, 4 + r() * 5) });
  }
  const W2 = w * DETAIL;
  const H2 = h * DETAIL;
  // (The shape tested once at each half pixel; edges read from that.)
  const mask = new Uint8Array(W2 * H2);
  for (let fy = 0; fy < H2; fy++) {
    for (let fx = 0; fx < W2; fx++) if (inside((fx + 0.5) / DETAIL, (fy + 0.5) / DETAIL)) mask[fy * W2 + fx] = 1;
  }
  const m = (fx, fy) => fx >= 0 && fy >= 0 && fx < W2 && fy < H2 && mask[fy * W2 + fx] === 1;
  for (let fy = 0; fy < H2; fy++) {
    for (let fx = 0; fx < W2; fx++) {
      if (!m(fx, fy)) continue;
      const X = (fx + 0.5) / DETAIL;
      const Y = (fy + 0.5) / DETAIL;
      const lower = X + Y > (w + h) / 2; // the lower-right half of the block
      let c;
      if (!m(fx + 1, fy) || !m(fx, fy + 1)) c = 0; // dark rim, lower right
      else if (!m(fx - 1, fy) || !m(fx, fy - 1)) c = 1; // deep blue rim, upper left
      else if (!m(fx - 2, fy) || !m(fx, fy - 2)) c = lower ? 2 : 4; // the bevel
      else if (!m(fx + 2, fy) || !m(fx, fy + 2)) c = 1;
      else {
        c = X + Y < (w + h) * 0.3 ? 4 : X + Y > (w + h) * 0.72 ? 2 : 3;
        for (const f of facets) {
          const t = Y - f.y;
          if (t < 0 || t > f.len) continue;
          const d = X - (f.x + t / 2);
          if (d >= 0 && d < FINE) c = 4;
          else if (d >= FINE && d < FINE * 2) c = 2;
        }
        const g = grit(fx, fy, seed);
        if (g < 0.025) c = 2;
        else if (g > 0.99) c = 4;
      }
      px.set(fx, fy, ICE_COLORS[c]);
    }
  }
  px.done();
  return canvas;
}

// Where a slab will crack: a few jagged lines spreading from a point, as a
// list of half pixels in the order they appear (more show as the slab
// weakens).
function slabCracks(w, h, seed) {
  const r = seeded(seed * 7 + 3);
  const px = [];
  const W2 = w * DETAIL;
  const H2 = h * DETAIL;
  const ox = Math.floor(W2 * (0.3 + r() * 0.4));
  const oy = Math.floor(H2 * (0.3 + r() * 0.4));
  const arms = 3 + Math.floor(r() * 2);
  for (let a = 0; a < arms; a++) {
    let x = ox;
    let y = oy;
    const ang = (a / arms) * Math.PI * 2 + r() * 0.8;
    const len = Math.max(W2, H2) * (0.35 + r() * 0.3);
    for (let i = 0; i < len; i++) {
      x += Math.cos(ang) + (r() - 0.5) * 0.9;
      y += Math.sin(ang) + (r() - 0.5) * 0.9;
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (ix < 2 || iy < 2 || ix > W2 - 3 || iy > H2 - 3) break;
      px.push([ix, iy, i / len]);
    }
  }
  // Inner cracks first, then the outer reaches.
  return px.sort((p, q) => p[2] - q[2]);
}

// The cracks showing on a slab right now, kept as a picture and repainted
// only when they change (when it's hit), not drawn dot by dot every frame.
function slabCrackImage(s, shown) {
  const flash = s.flash > 0;
  const key = shown * 2 + (flash ? 1 : 0);
  if (s.crackKey === key) return s.crackImg;
  if (!s.crackImg) s.crackImg = detailCanvas(s.w, s.h);
  const px = pixels(s.crackImg.canvas); // (starts blank: the old cracks go)
  const W2 = s.w * DETAIL;
  const on = new Set();
  for (let i = 0; i < shown; i++) on.add(s.cracks[i][1] * W2 + s.cracks[i][0]);
  // (Never out past the clipped corners or onto the rim.)
  const cut = Math.min(3, Math.floor(Math.min(s.w, s.h) / 4));
  const inIce = (fx, fy) => {
    const X = (fx + 0.5) / DETAIL;
    const Y = (fy + 0.5) / DETAIL;
    return Math.min(X, s.w - X) + Math.min(Y, s.h - Y) >= cut + 2;
  };
  for (let i = 0; i < shown; i++) {
    const [fx, fy] = s.cracks[i];
    if (!inIce(fx, fy)) continue;
    px.set(fx, fy, flash ? ICE_COLORS[4] : ICE_COLORS[0]);
    // A pale lip along each crack, so it reads as a split in the ice.
    if (!flash && !on.has((fy + 1) * W2 + fx + 1)) px.set(fx + 1, fy + 1, ICE_COLORS[4]);
  }
  px.done();
  s.crackKey = key;
  return s.crackImg;
}

export class Terrain {
  // floor: height of the floor strip in game pixels (0 = no ground).
  // snow: the White Front's snowfield, which the background draws itself
  // (only its solid line is here), and shots stopping on it throw up snow.
  constructor(floor = 0, { snow = false, canyon = false, frost = false } = {}) {
    this.floor = floor;
    this.snow = snow;
    this.canyon = canyon; // (Rust Moon: in the new look, the dusk canyon's rock)
    this.frost = frost; // (Frostring: in the new look, its ice is clusters of crystals)
    this.spires = [];
    this.slabs = [];
    this.scroll = 0;
  }

  // Paint a slab nobody sees, as an icy level starts: the first slabs
  // painted take several times longer than later ones (the browser is
  // still getting the painting code up to speed), and that's best done
  // before play begins.
  warmUp() {
    if (this.crystals) for (let i = 1; i < 4; i++) new IcePicture(crystalShape(30, 30, i), look.k).all();
    else for (let i = 0; i < 6; i++) slabImage(44, 44, i);
  }

  // What a shot stopping on the ground throws up (null: the usual dust).
  get dust() {
    return this.snow ? SNOW_DUST : this.duskNow ? DUSK_DUST : null;
  }

  // Is the canyon drawn in the new look just now?
  get duskNow() {
    return this.canyon && isNew();
  }

  // Is its ice crystals (the new look) just now?
  get crystals() {
    return this.frost && isNew();
  }

  // The colours of what flies off its ice, dark to pale.
  get iceBits() {
    return this.crystals ? CRYSTAL_BITS : ICE_COLORS.slice(1);
  }

  get floorY() {
    return VIEW_H - this.floor;
  }

  // Stand a spire on the floor just off the right edge. Returns it so a
  // turret can be mounted on top.
  addSpire(h, w = 12, seed = 1) {
    h = Math.min(h, MAX_SPIRE);
    const s = { x: VIEW_W + 4, w, h, top: this.floorY - h, seed, img: null, dusk: null };
    // (Only the picture for the look being shown is painted now; the
    // other, if the look is switched while playing, when it's first drawn.)
    if (this.duskNow) s.dusk = duskSpireImage(w, h, seed);
    else s.img = spireImage(w, h, seed);
    this.spires.push(s);
    return s;
  }

  // A slab of ice w x h. from: 'right' (drifts in from the right edge at
  // height y), or 'top' / 'bottom' (drifts in from that edge, at column x,
  // and settles at height y before drifting on). speed: how fast it drifts
  // left. Returns the slab, or null if it would wall off the way through
  // (the caller can try again later).
  addSlab({ w, h, y, x = VIEW_W + 4, from = 'right', speed = 22, seed = 1, wait = 0 }) {
    y = Math.max(HUD_H, Math.min(this.floorY - h, y));
    if (!this.canPlace({ x, w, y, h, from })) return null;
    const hp = Math.max(4, Math.min(14, Math.round(Math.sqrt(w * h) / 2.6)));
    const s = {
      x,
      y: from === 'top' ? HUD_H - h : from === 'bottom' ? VIEW_H : y,
      w,
      h,
      ty: y,
      from,
      wait, // (a slab coming from above or below waits off screen while its warning shows)
      vx: speed,
      hp,
      maxHp: hp,
      flash: 0,
      seed,
      img: null, // (painted soon, at most one slab a frame: see update)
      cracks: slabCracks(w, h, seed),
      t: 0,
      sudden: from === 'right' && x + w < VIEW_W, // (made in full view: see drawCrystal)
      shape: null, // (the new look: which of its pixels are ice)
      ice: null, // (the new look: its picture, painted a few columns a frame)
    };
    if (this.crystals) s.shape = crystalShape(w, h, seed);
    this.slabs.push(s);
    return s;
  }

  // Would a slab here (and everywhere it sweeps through on its way in)
  // still leave a way through? pieces: other slabs placed at the same time.
  canPlace(slab, pieces = []) {
    const { x, w } = slab;
    // Never on top of another slab (or where one is still drifting in)...
    const [y0, y1] = this.span(slab);
    for (const s of this.slabs) {
      const [a0, a1] = this.span(s);
      if (!s.dead && x < s.x + s.w + 3 && x + w > s.x - 3 && y0 < a1 + 2 && y1 > a0 - 2) return false;
    }
    // ...and always leaving a way through.
    return this.freeBand(x - SLAB_WINDOW, x + w + SLAB_WINDOW, [slab, ...pieces]) >= SLAB_GAP;
  }

  // The stretch of height a slab blocks: where it is, or, while it's still
  // waiting or drifting in from above or below, everything it will sweep
  // through on its way to where it settles.
  span(s) {
    const ty = s.ty ?? s.y; // where it settles (a planned slab is already there)
    const coming = s.ty === undefined || s.y !== s.ty;
    if (coming && s.from === 'top') return [HUD_H, ty + s.h];
    if (coming && s.from === 'bottom') return [ty, this.floorY];
    return [s.y, s.y + s.h];
  }

  // The tallest open stretch, top to bottom of the play area, across the
  // columns x0..x1 (counting `extra` slabs as if they were there too).
  freeBand(x0, x1, extra = []) {
    const spans = [];
    for (const s of [...this.slabs, ...extra]) {
      if (s.dead || s.x >= x1 || s.x + s.w <= x0) continue;
      spans.push(this.span(s));
    }
    for (const s of this.spires) if (s.x < x1 && s.x + s.w > x0) spans.push([s.top, this.floorY]);
    spans.sort((a, b) => a[0] - b[0]);
    let best = 0;
    let y = HUD_H;
    for (const [a, b] of spans) {
      best = Math.max(best, a - y);
      y = Math.max(y, b);
    }
    return Math.max(best, this.floorY - y);
  }

  update(dt) {
    // Paint at most one new slab of ice a step, rather than every slab of
    // a wall in the same frame (painting one takes a few milliseconds on a
    // phone). They come in from off screen, so they're ready in time.
    const unpainted = !this.crystals && this.slabs.find((s) => !s.img);
    if (unpainted) unpainted.img = slabImage(unpainted.w, unpainted.h, unpainted.seed);
    this.scroll += GROUND_SPEED * dt;
    for (const s of this.spires) s.x -= GROUND_SPEED * dt;
    this.spires = this.spires.filter((s) => s.x > -s.w - 4);
    // Slabs drift left (settling into place first if they came from above or
    // below). A faster slab never closes the way through: if catching up with
    // a slower one would leave too little room between them, it slows to
    // match it instead.
    this.slabs.sort((a, b) => a.x - b.x);
    for (let i = 0; i < this.slabs.length; i++) {
      const s = this.slabs[i];
      s.flash = Math.max(0, s.flash - dt);
      s.t += dt;
      // (While its warning shows, a slab due in from above or below drifts
      // along out of sight, so it comes in right where the warning was.)
      if (s.wait > 0) s.wait -= dt;
      else if (s.y !== s.ty) s.y = s.y < s.ty ? Math.min(s.ty, s.y + SLAB_DROP * dt) : Math.max(s.ty, s.y - SLAB_DROP * dt);
      for (let j = 0; j < i; j++) {
        const a = this.slabs[j];
        if (a.vx >= s.vx || s.x - (a.x + a.w) > SLAB_WINDOW + 2) continue;
        if (this.freeBand(a.x - SLAB_WINDOW, s.x + s.w + SLAB_WINDOW, [{ ...s, x: a.x }]) < SLAB_GAP) s.vx = a.vx;
        // (Ice never drifts through ice: one that would bump into a slower
        // slab at the same height slows down behind it.)
        const [s0, s1] = this.span(s);
        const [a0, a1] = this.span(a);
        if (s.x - (a.x + a.w) < 3 && s0 < a1 + 2 && s1 > a0 - 2) s.vx = a.vx;
      }
      s.x -= s.vx * dt;
    }
    this.slabs = this.slabs.filter((s) => !s.dead && s.x > -s.w - 4);
  }

  // The slab (if any) a rectangle touches. (A pixel inside the drawing's
  // edge, so grazing a corner isn't a crash.)
  slabAt(x, y, w, h) {
    for (const s of this.slabs) {
      if (!s.dead && x < s.x + s.w - 1 && x + w > s.x + 1 && y < s.y + s.h - 1 && y + h > s.y + 1 && (!s.shape || !this.crystals || this.inCrystal(s, x, y, w, h))) return s;
    }
    return null;
  }

  // Is there ice (not just a gap between two crystals) in this rectangle?
  inCrystal(s, x, y, w, h) {
    const { mask: m, w: W, h: H } = s.shape;
    const x0 = Math.max(0, Math.floor(x - s.x + 0.5)), x1 = Math.min(W - 1, Math.ceil(x + w - s.x - 0.5) - 1);
    const y0 = Math.max(0, Math.floor(y - s.y + 0.5)), y1 = Math.min(H - 1, Math.ceil(y + h - s.y - 0.5) - 1);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (m[j * W + i]) return true;
    return false;
  }

  // Move a box of height h, at x..x+w, out of any slab: the nearest height
  // at or near y that's clear of every slab around it (by `clear` pixels).
  // (If there's no such height on screen, it stays where it is: see freeY.)
  clearOfIce(x, w, y, h, clear = 2) {
    return this.freeY(x, w, y, h, clear) ?? y;
  }

  // The nearest height to y where a box of height h fits at x..x+w, clear of
  // every slab by `clear` pixels; null if there's nowhere on screen.
  freeY(x, w, y, h, clear = 2) {
    const blocked = [];
    for (const s of this.slabs) {
      if (!s.dead && x < s.x + s.w && x + w > s.x) blocked.push([s.y - clear - h, s.y + s.h + clear]);
    }
    if (!blocked.length) return y;
    blocked.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const b of blocked) {
      const last = merged[merged.length - 1];
      if (last && b[0] <= last[1]) last[1] = Math.max(last[1], b[1]);
      else merged.push([...b]);
    }
    const lo = HUD_H + 1;
    const hi = this.floorY - h - 1;
    for (const [a, b] of merged) {
      if (y <= a || y >= b) continue;
      // Inside this blocked stretch: go to whichever free edge is nearer
      // (and on screen).
      const up = a >= lo ? a : null;
      const down = b <= hi ? b : null;
      if (up === null) return down;
      if (down === null) return up;
      return y - up <= down - y ? up : down;
    }
    return y;
  }

  // Does a rectangle touch solid rock? Spires use a slightly smaller box
  // than their drawing (the tapered top and ragged edges don't count), so
  // near-misses really are misses.
  hits(x, y, w, h) {
    for (const s of this.spires) {
      if (x < s.x + s.w - 2 && x + w > s.x + 2 && y + h > s.top + 3 && y < this.floorY) return s;
    }
    return this.slabAt(x, y, w, h);
  }

  // The top of the ground under a strip from x to x + w: the floor, or the
  // top of the tallest spire there. (Flying enemies lift over spires;
  // dropped items float above them.)
  groundTop(x, w) {
    let top = this.floorY;
    for (const s of this.spires) {
      if (x < s.x + s.w - 2 && x + w > s.x + 2) top = Math.min(top, s.top);
    }
    return top;
  }

  // How much open ground there is at the right edge of the screen: the gap
  // between the newest spire and the edge (negative while one is still
  // coming in; Infinity with no spires at all).
  openAtEdge() {
    let right = -Infinity;
    for (const s of this.spires) right = Math.max(right, s.x + s.w);
    return VIEW_W - right;
  }

  // The tallest spire on screen right now (0 if none).
  tallestOnScreen() {
    let h = 0;
    for (const s of this.spires) if (s.x < VIEW_W && s.x + s.w > 0) h = Math.max(h, s.h);
    return h;
  }

  // How tall a spire (or mound) carrying a turret must be so that no spire
  // on screen can stand between your ship and the turret: at least as tall
  // as every one of them. (They're all to its left, as it's the newest.)
  turretPerch(h) {
    for (const s of this.spires) if (s.x + s.w > 0) h = Math.max(h, s.h);
    return Math.min(h, MAX_SPIRE);
  }

  // Does a shot (or anything small) touch rock: a spire or the floor?
  // Levels without ground have no floor, so nothing stops at the bottom edge.
  solid(x, y, w, h) {
    return !!this.hits(x, y, w, h) || (this.floor > 0 && y + h > this.floorY);
  }

  draw(ctx, snap) {
    for (const s of this.slabs) {
      const x = snap(s.x);
      const y = snap(s.y);
      if (this.crystals) {
        this.drawCrystal(s, ctx, x, y);
        continue;
      }
      if (!s.img) s.img = slabImage(s.w, s.h, s.seed); // (not painted yet: now)
      ctx.drawImage(s.img, x, y);
      // Cracks spread as it weakens; it flashes pale for a moment when hit.
      const shown = Math.floor(s.cracks.length * (1 - s.hp / s.maxHp));
      if (shown > 0) ctx.drawImage(slabCrackImage(s, shown).canvas, x, y);
    }
    if (!this.floor) return;
    const y0 = this.floorY;
    if (this.duskNow) {
      // The new look's canyon: lit spires, the floor at dusk, and each
      // spire's shadow and rubble on it.
      for (const s of this.spires) {
        if (!s.dusk || s.dusk.k !== look.k) s.dusk = duskSpireImage(s.w, s.h, s.seed);
        ctx.drawImage(s.dusk, snap(s.x), snap(s.top));
      }
      ctx.drawImage(duskFloorTile(this.floor), -snap(this.scroll % DUSK_TILE), y0);
      for (const s of this.spires) ctx.drawImage(spireFoot(s.w), snap(s.x) - FOOT_L, y0 - 1.5);
      return;
    }
    for (const s of this.spires) {
      if (!s.img) s.img = spireImage(s.w, s.h, s.seed);
      ctx.drawImage(s.img, snap(s.x), snap(s.top));
    }
    if (this.snow) return;
    // The floor: a strip of layered ground with pebbles, scrolling along
    // (a tile painted once, repeated).
    // (Snapped like the spires, so they don't slide about on it.)
    const off = snap(this.scroll % FLOOR_TILE);
    ctx.drawImage(floorTile(this.floor), -off, y0);
  }

  // A cluster of crystals (the new look). Its picture is painted from the
  // left a few columns a frame as it comes in from off screen: always as far
  // as can be seen, and a little further. (A wall the Glacier Warden raises
  // out of nothing grows across in a few frames instead.)
  drawCrystal(s, ctx, x, y) {
    const k = look.k;
    if (!s.ice || s.ice.k !== k) {
      s.ice = new IcePicture(s.shape || (s.shape = crystalShape(s.w, s.h, s.seed)), k);
      s.crackKey = null;
    }
    if (!s.ice.done) {
      const seen = s.y <= HUD_H - s.h || s.y >= VIEW_H ? 0 : s.sudden ? s.w * Math.min(1, s.t / 0.13) : VIEW_W + 1 - s.x;
      s.ice.step(Math.max(2 * k, Math.ceil(seen * k) - s.ice.col));
    }
    ctx.drawImage(s.ice.pic, x, y);
    const shown = Math.floor(s.cracks.length * (1 - s.hp / s.maxHp));
    if (shown > 0 && s.ice.done) ctx.drawImage(crystalCracks(s, shown, k), x, y);
  }
}

// The cracks showing on a crystal, as a picture (only where there's ice):
// dark splits with a pale lip, all pale for a moment as a shot lands.
function crystalCracks(s, shown, k) {
  const flash = s.flash > 0;
  const key = k * 1000 + shown * 2 + (flash ? 1 : 0);
  if (s.crackKey === key) return s.crackPic;
  const ice = s.ice.pic;
  if (!s.crackPic || s.crackPic.hi.width !== ice.hi.width) {
    const c = document.createElement('canvas');
    c.width = ice.width;
    c.height = ice.height;
    c.hi = document.createElement('canvas');
    c.hi.width = ice.hi.width;
    c.hi.height = ice.hi.height;
    s.crackPic = c;
  }
  const o = s.crackPic.hi.getContext('2d');
  o.globalCompositeOperation = 'source-over';
  o.clearRect(0, 0, ice.hi.width, ice.hi.height);
  const d = k / DETAIL;
  o.fillStyle = '#fafeff';
  for (let i = 0; i < shown; i++) o.fillRect((s.cracks[i][0] + 0.6) * d, (s.cracks[i][1] + 0.6) * d, d, d);
  o.fillStyle = flash ? '#fafeff' : CRYSTAL.ink;
  for (let i = 0; i < shown; i++) o.fillRect(s.cracks[i][0] * d, s.cracks[i][1] * d, d, d);
  o.globalCompositeOperation = 'destination-in';
  o.drawImage(ice.hi, 0, 0);
  s.crackKey = key;
  return s.crackPic;
}
