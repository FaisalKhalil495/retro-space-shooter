import { look, isNew } from './look.js?v=0.57.0';
import { PAL } from './config.js?v=0.57.0';
import { HUB, NOSE, SECTOR, PLATE_HP, toothTips } from './wardenart.js?v=0.57.0';
import { HEADINGS, frames, disc, poly } from './bullets.js?v=0.57.0';
import { FURNACE_K, FURNACE_MAP, FURNACE_SIZE } from './furnacemap.js?v=0.57.0';
import { newPicture } from './picture.js?v=0.57.0';

// THE GLACIER WARDEN IN THE NEW LOOK: "the Furnace Eye" (the owner's pick of
// three takes, tools/look/warden-designs.js; looks only: its fight, its
// outline and what your shots hit are wardenart.js's and warden.js's, as
// ever). Black steel, hooked teeth hot along the edge, and a burning eye
// that follows your ship from behind the turning ice.
//
// Its hull, ring, eye and blades are one picture (img/furnace-eye.png, made
// by tools/look/bake-warden.mjs), loaded well before it arrives; the plates
// of ice, its spears and its warnings are painted here as Frostring starts.

const TAU = Math.PI * 2;
export const RING_STEPS = 8; // the ring's pictures between one tooth and the next
const BLADE_STEPS = 8;

// ---- its picture ----
export const furnace = { pic: null, wreckRing: null, wreckBody: null };
let loading = null;
export function loadFurnace() {
  if (loading) return loading;
  const img = new Image();
  img.src = 'img/furnace-eye.png?v=0.57.0';
  loading = img.decode().then(() => {
    const c = newPicture();
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    furnace.wreckRing = cutOut(c, 'ring0');
    furnace.wreckBody = cutOut(c, 'body2');
    furnace.pic = c;
  }, () => {
    loading = null; // (no signal just now: tried again next time it's asked for; till then today's Warden is drawn)
  });
  return loading;
}
if (isNew() && /[?&]level=3\b/.test(location.search)) loadFurnace(); // (a test link straight to Frostring)
// A piece on its own (for the wreck that flies apart).
function cutOut(from, name) {
  const [x, y, w, h] = FURNACE_MAP[name];
  const c = newPicture();
  c.width = w / FURNACE_K;
  c.height = h / FURNACE_K;
  c.hi = newPicture();
  c.hi.width = w;
  c.hi.height = h;
  c.hi.getContext('2d').drawImage(from, x, y, w, h, 0, 0, w, h);
  return c;
}
// Draws a piece where it goes when the boss's box is at (x, y).
function put(ctx, name, x, y) {
  const m = FURNACE_MAP[name];
  ctx.drawImage(sheet ? sheet.pic : furnace.pic, m[0], m[1], m[2], m[3], x + m[4], y + m[5], m[2] / FURNACE_K, m[3] / FURNACE_K);
}
// Everything the fight draws of the boss, on ONE sheet: its picture with the
// plates, spears, blades and warnings painted here in rows underneath. A
// phone's graphics chip draws dozens of pieces of one picture in one go, but
// has to stop and swap for every new picture.
let sheet = null; // { k, pic, at: picture -> [x, y] on the sheet }
function buildSheet(k) {
  const [S, H] = FURNACE_SIZE;
  const all = Object.values(furnaceArt(k)).flat(2);
  const at = new Map();
  let x = 2, y = H + 2, row = 0;
  for (const f of [...all].sort((a, b) => b.hi.height - a.hi.height)) {
    if (x + f.hi.width + 2 > S) {
      x = 2;
      y += row + 2;
      row = 0;
    }
    at.set(f, [x, y]);
    x += f.hi.width + 2;
    row = Math.max(row, f.hi.height);
  }
  const pic = newPicture();
  pic.width = S;
  pic.height = y + row + 2;
  const c = pic.getContext('2d');
  c.drawImage(furnace.pic, 0, 0, S, H, 0, 0, S, H);
  for (const [f, [px, py]] of at) c.drawImage(f.hi, px, py);
  sheet = { k, pic, at };
  furnace.pic = pic; // (its own picture is the top of the sheet: one copy is enough)
}
// Draws one of the pictures painted here, from the sheet, with its corner at
// (x, y) (whole sharp pixels, unless the drawing is turned).
function stick(ctx, f, x, y) {
  const at = sheet && sheet.at.get(f);
  if (!at) ctx.drawImage(f, x, y);
  else ctx.drawImage(sheet.pic, at[0], at[1], f.hi.width, f.hi.height, x, y, f.width, f.height);
}

// ---- the plates: real crystals growing out from the middle ----
// A plate is one picture of a wedge (from straight right round to 60
// degrees, clockwise), its corner at the hub's middle, turned as it's drawn.
// Three designs, each whole, cracked, badly cracked, pale (hit) and in six
// steps of freezing over.
const RAMP = ['#17375c', '#2a5f98', '#4f90c4', '#8cc6e6', '#d2eefa', '#fafeff'];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const hash = (a, b) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const WW = 18, WH = 16; // the wedge's picture, in game pixels (the hub's middle 1 in from its corner)
const DESIGNS = 3, FROSTS = 6;
const REACH = 16.5;
// Each crystal: [how far round, where it starts and ends, half its width, height, lean]
const BARS = [[0.5, 2.2, 15.6, 2.5, 4.2, 0], [0.22, 4.5, 16.3, 1.9, 3.3, 0.1], [0.79, 4.0, 15.9, 1.9, 3.4, -0.1], [0.36, 9.5, 16.4, 1.35, 3.9, -0.16], [0.64, 9.0, 16.2, 1.35, 3.7, 0.18], [0.08, 9.0, 15.4, 1.3, 2.7, 0.05], [0.93, 8.2, 15.0, 1.3, 2.8, -0.05]];
// Which face is on top at every pixel (worked out once a design).
function faces(n, k) {
  const W = WW * k, H = WH * k;
  const bars = BARS.map(([t, r0, r1, wd, top, lean], q) => {
    const a = (t + (hash(n, q) - 0.5) * 0.09) * SECTOR, b = a + lean + (hash(n, q + 20) - 0.5) * 0.16;
    return { x: Math.cos(a) * r0, y: Math.sin(a) * r0, c: Math.cos(b), s: Math.sin(b), len: (r1 - r0) * (0.88 + hash(n, q + 40) * 0.14), wd: wd * (0.85 + hash(n, q + 60) * 0.3), top: top + hash(n, q + 80) * 0.7, flat: 0.25 + hash(n, q + 30) * 0.3, tilt: (hash(n, q + 50) - 0.5) * 0.5 };
  });
  const bed = Array.from({ length: 9 }, (_, q) => { const r = 3 + hash(n, q + 100) * 13, a = hash(n, q + 120) * SECTOR; return [Math.cos(a) * r, Math.sin(a) * r, (hash(n, q + 140) - 0.5) * 1.1, (hash(n, q + 160) - 0.5) * 1.1]; });
  const F = { W, H, id: new Int16Array(W * H).fill(-1), top: new Float32Array(W * H), nx: new Float32Array(W * H), ny: new Float32Array(W * H), d: new Float32Array(W * H), w: new Float32Array(W * H) };
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = (i + 0.5) / k - 1, y = (j + 0.5) / k - 1;
      const d = Math.hypot(x, y), w = Math.atan2(y, x);
      if (d > REACH || w < 0 || w > SECTOR) continue;
      const p = j * W + i;
      F.d[p] = d;
      F.w[p] = w;
      if (Math.min(w, SECTOR - w) * d < 0.3 && d > 1) {
        F.id[p] = 999; // (the joint, the furnace's light leaking out)
        continue;
      }
      let top = 0.6, id = 90, nx = 0, ny = 0, near = 1e9;
      bed.forEach(([bx, by, u, v], q) => {
        const e = (x - bx) ** 2 + (y - by) ** 2;
        if (e < near) { near = e; id = 90 + q; nx = u; ny = v; }
      });
      bars.forEach((h, q) => {
        const dx = x - h.x, dy = y - h.y;
        const u = dx * h.c + dy * h.s, v = dy * h.c - dx * h.s;
        if (u < -h.wd || u > h.len) return;
        const point = h.len - h.wd * 1.5;
        if (Math.abs(v) > (u > point ? (h.len - u) / 1.5 : h.wd)) return;
        const flat = h.wd * h.flat, off = v - h.tilt;
        let z = h.top - Math.max(0, Math.abs(off) - flat) * 1.5, f = off < -flat ? 1 : off > flat ? 2 : 0;
        const tip = h.top - Math.max(0, u - point) * 1.25 + 0.4;
        if (tip < z) { z = tip; f = 3; }
        if (z <= top) return;
        top = z;
        id = q * 10 + f;
        const [lu, lv] = f === 1 ? [0.05, -1.25] : f === 2 ? [0.05, 1.25] : f === 3 ? [1.2, h.tilt] : [-0.12 + h.tilt * 0.3, h.tilt * 0.6];
        nx = lu * h.c - lv * h.s;
        ny = lu * h.s + lv * h.c;
      });
      F.id[p] = id;
      F.top[p] = top;
      F.nx[p] = nx;
      F.ny[p] = ny;
    }
  }
  return F;
}
// what: 0 whole, 1 cracked, 2 badly cracked, 3 pale, 4.. freezing over
function wedge(n, F, k, what) {
  const { W, H } = F;
  const hi = newPicture();
  hi.width = W;
  hi.height = H;
  const c2 = hi.getContext('2d');
  const img = c2.createImageData(W, H);
  const out = img.data;
  const HOT = rgb('#ff8a34'), DIM = rgb('#3a1408'), INK = rgb('#081326'), WHITE = rgb('#fafeff'), PALE = rgb('#fff3dc');
  const ramp = RAMP.map(rgb);
  const grow = what >= 4 ? (what - 3.4) / FROSTS : 1;
  const there = (p) => F.id[p] >= 0 && (what < 4 || F.d[p] + hash(Math.floor(F.w[p] * 24), n) * 3 >= 16.4 * (1 - grow) + 1);
  const L = [0.3, 0.42, 0.86]; // (it turns, so it's lit mostly from the front)
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const p = j * W + i;
      if (!there(p)) continue;
      const d = F.d[p];
      const put = (c, a = 255) => { out[p * 4] = c[0]; out[p * 4 + 1] = c[1]; out[p * 4 + 2] = c[2]; out[p * 4 + 3] = a; };
      if (F.id[p] === 999) {
        if (what < 4) put(what === 3 ? PALE : lerp(DIM, HOT, clamp(1.15 - d / 15)));
        continue;
      }
      if (what === 3) { put(PALE); continue; }
      const nb = [i + 1 < W ? p + 1 : -1, j + 1 < H ? p + W : -1, i ? p - 1 : -1, j ? p - W : -1];
      if (d > REACH - 0.3 || nb.some((q) => q >= 0 && !there(q) && F.d[q] > 1.2)) { put(INK); continue; }
      const id = F.id[p], bar = id >= 90 ? 9 : Math.floor(id / 10);
      const l = Math.hypot(F.nx[p], F.ny[p], 1);
      const th = (BAYER[(j & 3) * 4 + (i & 3)] + 0.5) / 16;
      const lit = clamp((F.nx[p] * L[0] - F.ny[p] * L[1] + L[2]) / l) * 0.98 - 0.12 + (hash(n * 100 + id, 5) - 0.5) * 0.3 - (bar >= 9 ? 0.24 : 0);
      let c = ramp[Math.max(0, Math.min(5, Math.floor(lit * 5.6 + th * 0.45)))];
      // the furnace glowing through
      const glow = clamp(1 - d / 12.5) * 0.3 + (bar >= 9 ? clamp(1.2 - d / 16) * 0.55 : 0);
      c = lerp(c, HOT, Math.floor(clamp(glow) * 6 + th * 0.8) / 6);
      // (faces meet in a bright edge; a crystal in front leaves a dark one)
      const near = nb.filter((q) => q >= 0 && F.id[q] >= 0 && F.id[q] !== 999);
      const barOf = (q) => (F.id[q] >= 90 ? 9 : Math.floor(F.id[q] / 10));
      if (near.some((q) => barOf(q) !== bar && F.top[q] > F.top[p] + 0.5)) c = lerp(c, INK, 0.5);
      else if (bar < 9 && nb.slice(0, 2).some((q) => near.includes(q) && F.id[q] !== id && barOf(q) === bar)) c = lerp(c, WHITE, 0.7);
      // cracks, spreading as it's hit; the light comes through the big ones
      if (what === 1 || what === 2) {
        for (const o of what === 2 ? [-0.18, 0.12, 0.3] : [0.02]) {
          const m = SECTOR * (0.5 + o) + 0.1 * Math.sin(d * 1.5 + n * 2 + o * 9) + 0.05 * Math.sin(d * 3.7 + n);
          const v = (F.w[p] - m) * d;
          if (Math.abs(v) < 0.22) c = what === 2 ? lerp(HOT, INK, 0.25) : INK;
          else if (v > 0 && v < 0.48) c = WHITE;
        }
      }
      if (what >= 4) c = lerp(c, WHITE, 0.45); // (fresh frost)
      // (clear in the middle: the eye shows through)
      const clear = what < 4 ? (Math.floor(clamp((9.6 - d) / 2.4) * 5 + th * 0.6) / 5) * 0.84 : 0;
      put(c, Math.round(255 * (1 - Math.min(0.84, clear))));
    }
  }
  c2.putImageData(img, 0, 0);
  const lo = newPicture();
  lo.width = WW;
  lo.height = WH;
  lo.hi = hi;
  return lo;
}

// ---- its ammunition and warnings, painted once ----
const E = 0.35;
// A spear of its ice: a black-blue heart in a cold bright shell (loose bits
// of ice are plain pale blue and harmless; this is neither). 16 headings.
const spears = (k) => frames(
  k, 22, HEADINGS,
  (c, i) => {
    c.rotate((i * TAU) / HEADINGS);
    const s = (g, col) => poly(c, [6.6 + g * 1.7, 0, 2.6, -1.9 - g, -1.8, -2.05 - g, -6.4 - g, -0.75, -7.6 - g * 1.5, 0.15, -5.6, 0.85 + g * 0.6, -1.8, 2.05 + g, 2.6, 1.9 + g], col);
    s(E, '#050a16');
    s(0, '#7cc8ee');
    poly(c, [6.0, -0.1, 2.5, -1.75, -1.8, -1.9, -6.0, -0.65, 0, -0.9], '#e8f8ff'); // (its lit side)
    poly(c, [4.4, 0, 2.0, -0.95, -1.6, -1.05, -5.2, 0, -1.6, 1.05, 2.0, 0.95], '#0d2a52');
    poly(c, [2.9, 0, 1.2, -0.45, -1.8, -0.5, -1.8, 0.45, 1.2, 0.45], '#06122a');
    poly(c, [6.3, 0, 4.2, -0.75, 4.2, 0.75], '#ffffff');
  },
  (c, i) => {
    c.rotate((i * TAU) / HEADINGS);
    for (const [x, y, r] of [[-8.6, 0.5, 0.75], [-9.8, -0.4, 0.5], [-7.4, -0.9, 0.45]]) disc(c, x, y, r, '#a8dcf4');
  },
  0.6,
);
// Cold gathering at its front before it fires (3 sizes): an eight-pointed
// star of frost.
const chill = (k) => frames(k, 20, 3, (c, i) => {
  const g = 0.75 + i * 0.3;
  const star = (n, R, r, col, rot = 0) => poly(c, Array.from({ length: n * 2 }, (_, q) => { const a = rot + (q * Math.PI) / n, d = q % 2 ? r : R; return [Math.cos(a) * d, Math.sin(a) * d]; }).flat(), col);
  star(8, 6.6 * g + E, 1.5 * g + E, '#0a2348', i * 0.2);
  star(8, 6.4 * g, 1.35 * g, '#7cc8ee', i * 0.2);
  star(4, 4.8 * g, 1.3 * g, '#e8f8ff', i * 0.2);
  disc(c, 0, 0, 1.5 * g, '#ffffff');
});
// A saw blade off its ring: a red-hot steel disc with eight hooked teeth,
// white along their edges, a cold dark middle bolted on (the frost mine is
// a dark ball with horns: never mistaken for this).
const SAW_TEETH = 8;
const saw = (k) => frames(k, 16, BLADE_STEPS, (c, i) => {
  c.rotate((i / BLADE_STEPS) * (TAU / SAW_TEETH));
  const teeth = (g, col, r0 = 3.6, tip = 6.6) => {
    for (let n = 0; n < SAW_TEETH; n++) {
      const a = (n * TAU) / SAW_TEETH;
      const q = (r, t) => [Math.cos(a + t) * r, Math.sin(a + t) * r];
      poly(c, [...q(r0, -0.42 - g * 0.1), ...q(tip + g, 0.3 + g * 0.05), ...q(r0 + 0.5, 0.36 + g * 0.1)], col);
    }
  };
  teeth(E, K);
  disc(c, 0, 0, 4.75 + E, K);
  teeth(0, '#ffb255');
  teeth(0, '#fff0c4', 5.0, 6.6);
  disc(c, 0, 0, 4.75, '#e8571f');
  disc(c, -0.25, -0.25, 4.2, '#ff8a34');
  disc(c, 0, 0, 3.0, '#c23f16');
  for (let n = 0; n < SAW_TEETH; n += 2) {
    // (slits cut in from the rim, as in any circular saw)
    const a = ((n + 0.75) * TAU) / SAW_TEETH;
    poly(c, [Math.cos(a) * 4.8, Math.sin(a) * 4.8, Math.cos(a - 0.35) * 2.5, Math.sin(a - 0.35) * 2.5, Math.cos(a + 0.2) * 4.8, Math.sin(a + 0.2) * 4.8], '#4a1208');
  }
  disc(c, 0, 0, 1.9, K);
  disc(c, -0.1, -0.1, 1.45, '#6c7080');
  disc(c, -0.4, -0.4, 0.6, '#d8dce8');
}, null, 0.6);
const glint = (k) => frames(k, 7, 2, (c, i) => {
  const L = i ? 3.2 : 2.3;
  c.fillStyle = '#fff3d0';
  c.fillRect(-L, -0.25, L * 2, 0.5);
  c.fillRect(-0.25, -L, 0.5, L * 2);
  disc(c, 0, 0, i ? 1.2 : 0.9, '#ffffff');
});
const hatchLamp = (k) => frames(k, 6, 1, (c) => { disc(c, 0, 0, 2.2, K); disc(c, 0, 0, 1.8, '#ff6a3a'); disc(c, -0.3, -0.3, 0.9, '#ffe2b0'); });
const K = PAL.ink;

const made = new Map();
const making = new Map();
export function furnaceArt(k) {
  while (!made.has(k)) furnaceStep(k);
  return made.get(k);
}
// Paints the next part only (false once it's all done): see ahead.js.
export function furnaceStep(k) {
  if (made.has(k)) return false;
  if (!making.has(k)) making.set(k, parts(k));
  if (making.get(k).next().done) making.delete(k);
  return !made.has(k);
}
function* parts(k) {
  const A = { plates: [] };
  for (let n = 0; n < DESIGNS; n++) {
    const F = faces(n, k);
    yield;
    const set = [];
    for (let w = 0; w < 4 + FROSTS; w++) {
      set.push(wedge(n, F, k, w));
      yield;
    }
    A.plates.push(set);
  }
  A.spear = spears(k);
  yield;
  A.chill = chill(k);
  A.glint = glint(k);
  A.saw = saw(k);
  A.lamp = hatchLamp(k);
  made.set(k, A);
}
// Everything the fight is about to need, handed to the graphics chip while
// its warning shows (see Game.handOver).
export function furnacePictures(k) {
  if (!furnace.pic) return [];
  if (!sheet || sheet.k !== k) buildSheet(k);
  return [sheet.pic];
}

// ---------------------------------------------------------------- drawing it
// The boss at (x, y) (its box's corner). rayEnd: warden.js's.
export function drawFurnace(e, ctx, x, y, snap, g, rayEnd) {
  const A = furnaceArt(look.k);
  if (!sheet || sheet.k !== look.k) buildSheet(look.k);
  const fx = g.fx;
  const dying = e.mode === 'dying';
  const stage = dying ? 2 : e.phase - 1;
  put(ctx, 'body' + stage, x, y);
  const hx = x + HUB.x, hy = y + HUB.y;
  if (!e.ringGone) {
    // (its engines)
    fx.glow(x + 79, y + HUB.y, 8 + Math.random(), 'warm', 0.5);
    const step = TAU / 18;
    put(ctx, 'ring' + (Math.floor((((e.ringAng / step) % 1) + 1) % 1 * RING_STEPS) % RING_STEPS), x, y);
    put(ctx, 'socket', x, y);
    drawEye(e, ctx, x, y, snap, g, dying);
    // The plates, each turned to where it is now.
    let open = 0;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(e.hubAng);
    for (let n = 0; n < e.plates.length; n++) {
      const P = e.plates[n];
      let w = -1;
      if (P.hp > 0) w = P.flash > 0 ? 3 : P.hp <= PLATE_HP * 0.34 ? 2 : P.hp <= PLATE_HP * 0.67 ? 1 : 0;
      else if (P.grow > 0) w = P.flash > 0 ? 3 : 4 + Math.min(FROSTS - 1, Math.floor(P.grow * FROSTS));
      if (w >= 0) stick(ctx, A.plates[n % DESIGNS][w], -1, -1);
      if (w < 0) open++;
      ctx.rotate(SECTOR);
    }
    ctx.restore();
    // (no bigger than its hub: soft lights are what costs a phone the most)
    if (open || e.flash > 0) fx.glow(hx, hy, 11 + open * 0.6, e.flash > 0 ? 'hot' : 'warm', (e.flash > 0 ? 0.75 : 0.25 + open * 0.06) * (dying ? Math.random() : 1));
  }
  const blink = Math.floor(g.time * 16) % 2 === 0;
  const nx = x + NOSE.x + 0.5, ny = y + NOSE.y + 0.5;
  // Cold gathering at its front before it fires (spears, beam, wall).
  if (e.glow) {
    if (blink) {
      const f = A.chill[1 + (Math.floor(g.time * 10) % 2)];
      stick(ctx, f, snap(nx - f.width / 2), snap(ny - f.height / 2));
    }
    if (blink) fx.glow(nx, ny, 10, 'cool', 0.8);
  }
  // Its teeth flash white-hot before it throws blades.
  if (e.glint && blink) {
    const f = A.glint[Math.floor(g.time * 24) % 2];
    for (const t of toothTips(e.ringAng)) stick(ctx, f, snap(x + t.x - 3.5), snap(y + t.y - 3.5));
  }
  // A hatch blinking: mines are coming.
  if (e.lightT > 0 && blink) {
    stick(ctx, A.lamp[0], snap(nx - 3), snap(ny + 7));
    fx.glow(nx, ny + 10, 8, 'red', 0.7);
  }
  if (e.beamGuide && Math.floor(g.time * 14) % 2 === 0) drawGuides(e, ctx, g, rayEnd);
  if (e.beam) drawBeam(e.beam, ctx, g, A);
  if (e.wind > 0) drawBlizzard(e.wind, ctx, snap, g);
}

// The eye: dead in the middle of the ring, glancing up and down after your
// ship (never sideways: your ship is always to its left, so it sat off
// centre for the whole fight; the owner, v0.56.1). Its slit narrows and
// blazes while it's attacking, it blinks now and then, and it goes dark as
// the Warden dies.
const GLANCE = 0.75; // (at most, in game pixels)
function drawEye(e, ctx, x, y, snap, g, dying) {
  const dy = g.playerCenter().y - e.y - HUB.y;
  const s = e.sight || (e.sight = { y: 0, t: g.time, blink: g.time + 2 });
  const k = Math.min(1, Math.max(0, g.time - s.t) * 9); // (it turns quickly, not at once)
  s.t = g.time;
  s.y += (Math.max(-1, Math.min(1, dy / 50)) * GLANCE - s.y) * k;
  const angry = e.glow || e.glint || e.beam || e.beamGuide || e.wind > 0 || e.lightT > 0 || e.mode === 'transition' || e.mode === 'intro';
  const iris = dying ? (e.timer > 0.9 || Math.random() < 0.4 ? 'iris2' : 'iris1') : e.flash > 0 || angry ? 'iris1' : 'iris0';
  put(ctx, iris, x, snap(y + s.y));
  if (g.time > s.blink + 0.1) s.blink = g.time + 1.6 + Math.random() * 3;
  const shut = (!angry && !dying && g.time > s.blink) || (e.mode === 'transition' && e.timer < 0.25);
  put(ctx, shut ? 'lid1' : 'lid0', x, y);
}

// The slice the beam is about to sweep: dotted lines, the bright one where
// it starts, the dimmer one where it stops.
function drawGuides(e, ctx, g, rayEnd) {
  const mx = e.x + NOSE.x - 1, my = e.y + NOSE.y;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 2]);
  for (const [ang, col] of [[e.beamGuide.from, '#eafaff'], [e.beamGuide.to, '#7cc0e8']]) {
    const end = rayEnd(g, mx, my, ang);
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.moveTo(mx + Math.cos(ang) * 6, my + Math.sin(ang) * 6);
    ctx.lineTo(mx + Math.cos(ang) * end.len, my + Math.sin(ang) * end.len);
    ctx.stroke();
  }
  ctx.restore();
}

// The frost beam: a white-hot (white-cold) thread in a pale shaft with a
// deep blue edge, light round it, glints racing along it and a bloom of
// frost where it lands. (Its shaft is as thick as what hurts.)
function drawBeam(b, ctx, g, A) {
  const ux = Math.cos(b.ang), uy = Math.sin(b.ang);
  const ex = b.x + ux * b.len, ey = b.y + uy * b.len;
  const flick = Math.floor(g.time * 30) % 2;
  ctx.save();
  ctx.lineCap = 'round';
  for (const [col, w] of [['#1d5a9a', 5 + flick * 0.6], ['#8fd2f2', 3.2], ['#ffffff', 1.3 + flick * 0.5]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(b.x + ux * 2, b.y + uy * 2);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
  // (glints, all one path)
  ctx.fillStyle = '#eafaff';
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const s = ((g.time * 260 + i * 41) % Math.max(20, b.len)) + 3;
    const off = Math.sin(i * 2.4 + g.time * 9) * 3.6;
    const px = b.x + ux * s - uy * off, py = b.y + uy * s + ux * off;
    ctx.moveTo(px - 1.2, py);
    ctx.lineTo(px, py - 1.2);
    ctx.lineTo(px + 1.2, py);
    ctx.lineTo(px, py + 1.2);
  }
  ctx.fill();
  ctx.restore();
  const f = A.chill[flick ? 2 : 1];
  stick(ctx, f, ex - f.width / 2, ey - f.height / 2);
  g.fx.glow(ex, ey, 10, 'cool', 0.7);
  g.fx.glow(b.x, b.y, 9, 'cool', 0.8);
}

// The blizzard: snow streaking past, thicker as it blows (as many streaks
// and as thick as ever: they're its warning), drawn in three goes.
function drawBlizzard(wind, ctx, snap, g) {
  const n = Math.round(60 * wind);
  for (let pass = 0; pass < 3; pass++) {
    ctx.fillStyle = pass === 0 ? '#9fc4e2' : pass === 1 ? '#cfe6f6' : '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      if (pass < 2 && (i % 3 ? 0 : 1) !== pass) continue;
      const seed = i * 97.31;
      const sy = snap(12 + ((seed * 7.7) % 132));
      const sx = snap(208 - ((g.time * (260 + (i % 5) * 40) + seed * 13) % 238));
      if (pass < 2) ctx.rect(sx, sy, 5 + (i % 3) * 3, 1);
      else ctx.rect(sx, sy, 1.25, 1);
    }
    ctx.fill();
  }
}

// Its spears of ice (the fan's and the hail's), pointing the way they fly.
export function drawSpear(ctx, s, snap) {
  const set = furnaceArt(look.k).spear;
  const f = set[(Math.round(Math.atan2(s.vy, s.vx) / (TAU / HEADINGS)) + HEADINGS) % HEADINGS];
  stick(ctx, f, snap(s.x) - f.width / 2, snap(s.y) - f.height / 2);
}

// A thrown saw blade, with a streak of itself behind it.
export function drawThrown(e, ctx, snap, g) {
  const set = furnaceArt(look.k).saw;
  const f = set[((Math.floor(e.spinA / (TAU / SAW_TEETH / BLADE_STEPS)) % BLADE_STEPS) + BLADE_STEPS) % BLADE_STEPS];
  const cx = e.x + 4.5, cy = e.y + 4.5, half = f.width / 2;
  ctx.globalAlpha = 0.3;
  stick(ctx, f, snap(cx - half - e.vx * 0.035), snap(cy - half - e.vy * 0.035));
  ctx.globalAlpha = 1;
  stick(ctx, f, snap(cx - half), snap(cy - half));
  g.fx.glow(cx, cy, 8, 'red', 0.5);
}
