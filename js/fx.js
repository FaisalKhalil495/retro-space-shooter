import { look } from './look.js?v=0.59.0';
import { save } from './save.js?v=0.59.0';
import { rgba, crispOf } from './detail.js?v=0.59.0';
import { VIEW_W, VIEW_H } from './config.js?v=0.59.0';
import { CRYSTAL_BITS } from './ice.js?v=0.59.0';
import { newPicture } from './picture.js?v=0.59.0';
// Effects: Low (Options): fewer pieces in blasts, less smoke, only the
// stronger lights. (The game plays exactly the same either way.)
const low = () => save.settings.effects === 'low';

// The new look's effects (the look sample, after v0.37.0): light, staged
// explosions, sparks, wreckage and tumbling wrecks. Nothing here changes
// what happens in the game: it only draws, with its own dice (Math.random).
// (The two looks don't spend the game's dice alike, though: some of today's
// drawing-side effects use them, so a seed replays a run only in the look it
// was played in.)
//
// An explosion goes in stages: a white flash that lights everything near
// it, a fireball of rolling blobs that cool from white through amber to
// deep red and turn into smoke, sparks that streak away, shards of the
// thing that blew up, and (for big ones) a shockwave ring.
// Light is warm and soft, never neon: it's added on top of the picture, so
// a blast really does brighten the ships and rocks beside it.

const SCROLL = 18; // smoke drifts left with the near stars
const FIRE = ['#fff8e6', '#ffe9b0', '#ffd070', '#f6a94a', '#e97f36', '#c9552e', '#8f3326', '#56222a'];
const SMOKE = ['#4a4050', '#383444', '#2a2a3a', '#1f2030'];
const DUST = ['#b9a493', '#8f7a70', '#665558', '#473b42'];
// smoke from your damaged ship: pale enough to show against space
const SHIP_SMOKE = ['#a8a2b0', '#7e788a', '#585466', '#3a3848'];
const ICE = ['#f4fbff', '#cfe6f6', '#9fc4e2', '#6d94bd'];
const SNOW = ['#ffffff', '#e6eef2', '#c3d2dc', '#a3b6c4']; // (thrown up by the White Front's sleds)
const CANYON_DUST = ['#6b4a3a', '#9a6a4a', '#c4a68e']; // (Rust Moon's ground: crawler.js DUST)
export const SHARDS = {
  metal: ['#b3b4d6', '#7775a0', '#4d4b72', '#302e4e'],
  steel: ['#c8d4ec', '#8f9fc4', '#5a6a9a', '#34406a'],
  rock: ['#a28c7f', '#786560', '#524449', '#352b33'],
  flesh: ['#cf7d6c', '#a64942', '#782b30', '#4e1a24'],
  ice: ICE,
  // (Rust Moon's Dust Pirates: splinters of plank and scraps of canvas)
  wood: ['#c99a64', '#936339', '#6c4427', '#3e2414'],
  canvas: ['#f3e6c8', '#dcc8a2', '#b39a78', '#7d6650'],
  // (Frostring's Ice Harvesters: hazard paint and steel; a Prism's rose)
  haz: ['#f8bc48', '#ccd2de', '#7a8090', '#2c2e3a'],
  rose: ['#ffe4d4', '#f6ac98', '#d67070', '#9a3e54'],
  rust: ['#ea985c', '#b4502e', '#7a2a1a', '#3e1a12'],
  // (the White Front's Iron Wolves: black iron, a pale edge, hazard paint)
  iron: ['#ffb654', '#a9b6c6', '#4a566a', '#141822'],
};
const LIGHTS = { warm: '#ffb469', hot: '#fff2d6', red: '#ff5c36', cool: '#8fc0ff', amber: '#ffcf7a', pale: '#dfeaff' };

// Pictures painted once: crisp pixel discs (per size and colour, at the
// art's fineness) and soft round lights.
const discs = new Map(); // fineness -> colour -> [by radius]
function discSprite(r, color, k) {
  let byK = discs.get(k);
  if (!byK) discs.set(k, (byK = new Map()));
  let list = byK.get(color);
  if (!list) byK.set(color, (list = []));
  let c = list[r];
  if (c) return c;
  c = newPicture();
  c.width = c.height = r * 2;
  const x = c.getContext('2d');
  x.fillStyle = color;
  for (let y = -r; y < r; y++) {
    const half = Math.round(Math.sqrt(r * r - (y + 0.5) * (y + 0.5)));
    if (half) x.fillRect(r - half, y + r, half * 2, 1);
  }
  list[r] = c;
  return c;
}
const CROWD = 80; // (this many puffs of fire and smoke at once is a crowd)
// (v0.48.0) The discs blasts, smoke and dust are made of, all in one
// picture: every size up to SHEET_R sharp pixels in every colour the game's
// fire, smoke and dust use. They used to be painted one by one the first
// time each was needed (over 600 during one boss fight, each a small
// hiccup), and drawing them all from one picture is quicker too.
const SHEET_R = 24;
const SHEET_COLORS = [...new Set([...FIRE, ...SMOKE, ...DUST, ...SHIP_SMOKE, ...ICE, ...SNOW, ...CANYON_DUST, ...CRYSTAL_BITS])];
const SHEET_AT = []; // (where each size starts, from the left)
let SHEET_W = 0;
for (let r = 1; r <= SHEET_R; r++) {
  SHEET_AT[r] = SHEET_W;
  SHEET_W += r * 2 + 1;
}
const SHEET_ROW = new Map(SHEET_COLORS.map((c, i) => [c, i * (SHEET_R * 2 + 1)]));
let sheet = null;
function discSheet() {
  if (sheet) return sheet;
  const c = newPicture();
  c.width = SHEET_W;
  c.height = SHEET_COLORS.length * (SHEET_R * 2 + 1);
  const x = c.getContext('2d');
  const img = x.createImageData(c.width, c.height);
  const buf = new Uint32Array(img.data.buffer);
  for (const [color, top] of SHEET_ROW) {
    const v = rgba(color);
    for (let r = 1; r <= SHEET_R; r++) {
      for (let y = -r; y < r; y++) {
        const half = Math.round(Math.sqrt(r * r - (y + 0.5) * (y + 0.5)));
        const from = (top + y + r) * c.width + SHEET_AT[r] + r - half;
        buf.fill(v, from, from + half * 2);
      }
    }
  }
  x.putImageData(img, 0, 0);
  return (sheet = c);
}
// The pictures blasts need, painted as a level starts: the discs, and the
// soft lights at every size but the very biggest.
export function warmFx() {
  const pics = [discSheet()];
  for (const name of Object.keys(LIGHTS)) for (let px = 32; px <= 256; px *= 2) pics.push(lightSprite(name, px));
  for (const name of ['hot', 'warm']) pics.push(lightSprite(name, 512));
  // (the bigger discs that aren't on the sheet: up to a large blast's)
  for (const color of [...FIRE, ...SMOKE]) for (let r = SHEET_R + 4; r <= (SMOKE.includes(color) ? 52 : 40); r += 4) pics.push(discSprite(r, color, look.k));
  return pics;
}
// A soft round light, kept at several sizes (32 to 512 pixels across):
// drawing one at about its own size costs a slow phone far less than
// stretching and smoothing a single picture every frame.
const lightSprites = {};
const LIGHT_STOPS = [[0, 1], [0.12, 0.72], [0.3, 0.36], [0.55, 0.12], [0.8, 0.03], [1, 0]];
export function softLight(hex, S, stops = LIGHT_STOPS, sx = 1, sy = 1) {
  const c = newPicture();
  c.width = Math.max(1, Math.round(S * sx));
  c.height = Math.max(1, Math.round(S * sy));
  const x = c.getContext('2d');
  x.scale(sx, sy);
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
  for (const [stop, a] of stops) g.addColorStop(stop, `rgba(${rgb},${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  return c;
}
function lightSprite(name, px) {
  const set = lightSprites[name] || (lightSprites[name] = []);
  let level = 0;
  while (level < 4 && 32 << level < px) level++;
  return set[level] || (set[level] = softLight(LIGHTS[name], 32 << level));
}
const LIGHT_BUDGET = 0.55; // (screens' worth of fading light at most, a little less with Effects: Low; see drawLights)
// Keep only the items that pass, without making a new list every step.
function keep(list, test) {
  let n = 0;
  for (let i = 0; i < list.length; i++) if (test(list[i])) list[n++] = list[i];
  list.length = n;
}

export class Fx {
  constructor() {
    this.reset();
  }

  // How many pieces a blast gets: fewer on a phone that can't keep up, and
  // half with Effects: Low.
  get share() {
    return this.q * (low() ? 0.5 : 1);
  }

  reset() {
    this.blobs = []; // fire and smoke
    this.sparks = [];
    this.shards = [];
    this.pieces = []; // tumbling wrecks
    this.rings = [];
    this.flashes = []; // lights that fade
    this.frame = []; // lights lit for this frame only
    this.later = [];
    this.stop = 0; // a split-second pause on a huge blast
    this.day = this.day || false; // (is this level in daylight? Game says)
    this.q = this.q || 1; // how much to draw: turned down by itself on a phone that can't keep up
    this.last = 0;
    this.pace = 16;
  }

  // ---- making things ----
  // A light for this frame only (an engine, a shot): call it every frame.
  glow(x, y, r, color = 'warm', power = 0.5) {
    this.frame.push(x, y, r, color, power);
  }

  // A light that fades (a muzzle flash, a hit).
  flash(x, y, r, color = 'hot', power = 0.8, life = 0.1) {
    // A light close to another of its colour that's still bright joins it
    // (the pair grows a little and lights up again) rather than painting a
    // second big soft light over the same place: a bomb wiping out a screen
    // of enemies made dozens of overlapping lights, and painting them all
    // halved the frame rate on a slow phone (after v0.40.0).
    for (const f of this.flashes) {
      if (f.color !== color || f.t > f.life * 0.6) continue;
      const d = Math.hypot(f.x - x, f.y - y);
      if (d > (f.r + r) * 0.45) continue;
      const big = Math.max(f.r, r);
      const w = r / (r + f.r);
      f.x += (x - f.x) * w;
      f.y += (y - f.y) * w;
      f.r = Math.min(big * 1.25, Math.max(big, (d + f.r + r) / 2));
      f.power = Math.max(f.power * (1 - f.t / f.life) ** 2, power);
      f.life = Math.max(f.life - f.t, life);
      f.t = 0;
      return;
    }
    // (fewer at once while the phone is struggling)
    if (this.flashes.length > 6 + Math.round(8 * this.q)) {
      // (a dozen lights at once is plenty: the smallest makes way, so a
      // bomb's own big flash isn't lost to the pops of what it wipes)
      let k = 0;
      for (let i = 1; i < this.flashes.length; i++) if (this.flashes[i].r < this.flashes[k].r) k = i;
      if (this.flashes[k].r > r) return;
      this.flashes.splice(k, 1);
    }
    this.flashes.push({ x, y, r, color, power, life, t: 0 });
  }

  // An explosion. size: about 0.4 for small enemies, 0.8 big, 1.5+ huge.
  // shards: what flies out (a palette from SHARDS), or null.
  explode(x, y, size = 0.6, { shards = SHARDS.metal, delay = 0, vx = 0, vy = 0 } = {}) {
    if (delay > 0) {
      this.later.push({ t: delay, fn: () => this.explode(x, y, size, { shards, vx, vy }) });
      return;
    }
    const R = 4 + size * 7;
    const rnd = Math.random;
    // (in the thick of it, a line of flak or a crowd going up, each small
    // blast gets fewer pieces: they'd only cover each other)
    const Q = this.share * (size < 0.7 && this.blobs.length > CROWD ? 0.55 : 1);
    this.flash(x, y, R * 4.6, 'hot', 0.95, 0.1 + size * 0.05);
    this.flash(x, y, R * 5.6, 'warm', 0.6, 0.45 + size * 0.25);
    // The fireball: blobs thrown outwards that slow, cool and turn to smoke.
    const n = Math.round((10 + size * 13) * Q);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const inner = i < n * 0.4;
      const v = (inner ? 6 + rnd() * 16 : 22 + rnd() * 46) * (0.6 + size * 0.5);
      this.blobs.push({
        x: x + Math.cos(a) * R * 0.15, y: y + Math.sin(a) * R * 0.15,
        vx: Math.cos(a) * v + vx * 0.5, vy: Math.sin(a) * v + vy * 0.5 - 4,
        r: R * (inner ? 0.42 + rnd() * 0.3 : 0.16 + rnd() * 0.24),
        t: -rnd() * 0.05, fire: (inner ? 0.34 : 0.22) + rnd() * 0.2 + size * 0.1, smoke: 0.35 + rnd() * 0.5 + size * 0.2,
        heat: inner ? 0 : 1,
      });
    }
    const sp = Math.round((8 + size * 14) * Q);
    for (let i = 0; i < sp; i++) {
      const a = rnd() * Math.PI * 2;
      const v = (50 + rnd() * 130) * (0.6 + size * 0.4);
      this.sparks.push({ x, y, vx: Math.cos(a) * v + vx, vy: Math.sin(a) * v + vy, t: 0, life: 0.25 + rnd() * 0.55, len: 0.03 + rnd() * 0.03, drag: 2.2 });
    }
    if (shards) this.debris(x, y, Math.round((4 + size * 7) * Q), shards, 40 + size * 50, true);
    if (size >= 0.7) this.rings.push({ x, y, R: R * 3.2, t: 0, life: 0.3 + size * 0.08 });
    // (only the huge ones hold the picture a moment: a boss's blasts, your
    // own ship; a pause on every gunship felt like a stutter)
    if (size >= 1.4) this.stop = Math.max(this.stop, Math.min(0.07, 0.02 + size * 0.02));
  }

  // A puff of exhaust behind a rocket: a lick of fire turning to smoke.
  puff(x, y, vx = 0, vy = 0) {
    const rnd = Math.random;
    this.blobs.push({ x: x + (rnd() - 0.5) * 0.8, y: y + (rnd() - 0.5) * 0.8, vx: vx * 0.15, vy: vy * 0.15, r: 0.9 + rnd() * 0.5, t: 0, fire: 0.05 + rnd() * 0.05, smoke: 0.3 + rnd() * 0.25, heat: 1 });
  }

  // A wisp of smoke trailing from something damaged (fire: how long it
  // burns first, 0 for plain dark smoke).
  smoke(x, y, vx, vy, r = 1, fire = 0) {
    if (this.blobs.length > 260 || (low() && Math.random() < 0.5)) return;
    this.blobs.push({ x, y, vx, vy, r, t: 0, fire, smoke: 0.55 + Math.random() * 0.45, heat: 1, pal: SHIP_SMOKE });
  }

  // A puff of snow thrown up off the ground.
  snow(x, y, vx, vy, r = 1) {
    if (this.blobs.length > 200) return;
    this.blobs.push({ x, y, vx, vy, r, t: 0, fire: 0, smoke: 0.4 + Math.random() * 0.35, pal: SNOW });
  }

  // One spark flying from (x, y).
  spark(x, y, vx, vy, life = 0.3) {
    this.sparks.push({ x, y, vx, vy, t: 0, life, len: 0.03, drag: 2.2 });
  }

  // A shockwave ring on its own (a roar).
  shock(x, y, R, life = 0.5) {
    this.rings.push({ x, y, R, t: 0, life });
  }

  // Shards of something that broke up (smoking: each trails a wisp).
  debris(x, y, n, palette, speed = 60, smoking = false) {
    const rnd = Math.random;
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const v = speed * (0.3 + rnd() * 0.9);
      this.shards.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: rnd() * 6, vr: (rnd() - 0.5) * 22,
        size: 0.7 + rnd() * 1.3, pal: palette, t: 0, life: 0.6 + rnd() * 0.8, smoke: smoking && rnd() < 0.5 ? 0 : -1,
      });
    }
  }

  // A puff of dust (a rock breaking up, a shot stopping on stone or ice).
  dust(x, y, size = 0.6, palette = DUST, light = true) {
    const rnd = Math.random;
    const n = Math.round(5 + size * 7);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const v = (8 + rnd() * 30) * (0.5 + size * 0.6);
      this.blobs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (2 + size * 3) * (0.5 + rnd() * 0.6), t: 0, fire: 0, smoke: 0.45 + rnd() * 0.5, pal: palette });
    }
    if (light) this.flash(x, y, 10 + size * 14, 'pale', 0.35, 0.12);
  }

  // Sparks where a shot lands. kind: 'metal', 'rock', 'ice', 'flesh', 'block'
  // (armour: the shot bounces off).
  hit(x, y, kind = 'metal') {
    const rnd = Math.random;
    if (kind === 'flesh') return;
    if (kind === 'rock' || kind === 'ice') {
      this.debris(x, y, 2, SHARDS[kind], 45);
      this.flash(x, y, 7, 'pale', 0.4, 0.07);
      return;
    }
    const n = kind === 'block' ? 5 : 4;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (rnd() - 0.5) * 2.4; // thrown back the way the shot came
      const v = 40 + rnd() * 90;
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.12 + rnd() * 0.2, len: 0.035, drag: 3, cool: kind === 'block' });
    }
    this.flash(x, y, kind === 'block' ? 9 : 8, kind === 'block' ? 'cool' : 'hot', 0.6, 0.07);
  }

  // A small charge going off (a frost mine throwing its horns): a flash, a
  // ring, a few sparks; nothing that hides what it throws.
  pop(x, y) {
    this.flash(x, y, 15, 'hot', 0.85, 0.1);
    this.flash(x, y, 20, 'warm', 0.5, 0.3);
    this.rings.push({ x, y, R: 15, t: 0, life: 0.22 });
    for (let i = 0; i < Math.ceil(7 * this.share); i++) {
      const a = Math.random() * Math.PI * 2;
      this.spark(x, y, Math.cos(a) * (50 + Math.random() * 60), Math.sin(a) * (50 + Math.random() * 60));
    }
  }

  // A tumbling wreck (or a piece of one). art: { frames, size } from
  // models.js. burn: trails fire and smoke. blast: the explosion it ends in.
  // from: which way up it starts, way: which way it turns (left out: any).
  piece(art, x, y, vx, vy, { life = 0.7, burn = true, blast = 0.4, spin = 14, pull = 60, shards = SHARDS.metal, from = Math.random() * art.frames.length, way = Math.random() < 0.5 ? -1 : 1 } = {}) {
    this.pieces.push({ art, x, y, vx, vy, t: 0, life, burn, blast, spin: spin * way, fr: from, pull, shards, puff: 0 });
  }

  // ---- every step ----
  update(dt) {
    if (this.later.length) {
      for (const l of this.later) l.t -= dt;
      const due = this.later.filter((l) => l.t <= 0);
      this.later = this.later.filter((l) => l.t > 0);
      for (const l of due) l.fn();
    }

    for (const b of this.blobs) {
      b.t += dt;
      if (b.t < 0) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const drag = 1 - Math.min(1, 4.2 * dt);
      b.vx = b.vx * drag - (b.t > b.fire ? SCROLL * dt : 0);
      b.vy = b.vy * drag - (b.t > b.fire ? 5 * dt : 0); // (smoke lifts a little)
    }
    keep(this.blobs, (b) => b.t < b.fire + b.smoke);
    const most = Math.round(110 + 90 * this.q); // (fewer while a phone struggles: the oldest go first)
    if (this.blobs.length > most) this.blobs.splice(0, this.blobs.length - most);

    for (const s of this.sparks) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const d = 1 - Math.min(1, s.drag * dt);
      s.vx *= d;
      s.vy = s.vy * d + 26 * dt;
    }
    keep(this.sparks, (s) => s.t < s.life);
    if (this.sparks.length > 320) this.sparks.splice(0, this.sparks.length - 320);

    for (const s of this.shards) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vr * dt;
      s.vx = s.vx * (1 - 1.2 * dt) - SCROLL * 0.4 * dt;
      s.vy *= 1 - 1.2 * dt;
      if (s.smoke >= 0) {
        s.smoke -= dt;
        if (s.smoke <= 0 && s.t < s.life * 0.7) {
          s.smoke = 0.05;
          this.blobs.push({ x: s.x, y: s.y, vx: 0, vy: 0, r: 0.9, t: 0, fire: 0, smoke: 0.3, pal: SMOKE });
        }
      }
    }
    keep(this.shards, (s) => s.t < s.life);

    for (const p of this.pieces) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.pull * dt;
      p.vx -= SCROLL * 0.5 * dt;
      p.fr += p.spin * dt;
      if (p.burn) {
        p.puff -= dt;
        if (p.puff <= 0) {
          p.puff = 0.035 / this.q / p.burn; // (burn: true, or a share of it for a thinner trail)
          const rnd = Math.random;
          this.blobs.push({ x: p.x + (rnd() - 0.5) * 3, y: p.y + (rnd() - 0.5) * 3, vx: p.vx * 0.2, vy: p.vy * 0.2, r: 1.4 + rnd() * 1.4, t: 0, fire: 0.1 + rnd() * 0.12, smoke: 0.35 + rnd() * 0.3, heat: 2 });
        }
      }
      if (p.t >= p.life && p.blast) this.explode(p.x, p.y, p.blast, { shards: p.shards, vx: p.vx * 0.3, vy: p.vy * 0.3 });
    }
    keep(this.pieces, (p) => p.t < p.life);

    for (const r of this.rings) r.t += dt;
    keep(this.rings, (r) => r.t < r.life);
    for (const f of this.flashes) f.t += dt;
    keep(this.flashes, (f) => f.t < f.life);
  }

  // ---- drawing ----
  // Smoke, fire, wrecks and shards (under shots and your ship).
  draw(ctx, snap) {
    const k = look.k;
    const discs1 = discSheet();
    // (a crowd of puffs: the soft second and third layers are lost in it)
    const thick = this.blobs.length > CROWD;
    const put = (x, y, r, color) => {
      if (x + r < 0 || x - r > VIEW_W || y + r < 0 || y - r > VIEW_H) return; // (off the screen)
      let ri = Math.max(1, Math.round(r * k));
      // (big ones: a size every 4 sharp pixels is plenty; the smallest of
      // those is on the sheet too)
      if (ri > SHEET_R) ri = Math.round(ri / 4) * 4;
      const top = ri <= SHEET_R ? SHEET_ROW.get(color) : undefined;
      if (top !== undefined) {
        const n = ri * 2;
        ctx.drawImage(discs1, SHEET_AT[ri], top, n, n, Math.round(x * k - ri) / k, Math.round(y * k - ri) / k, n / k, n / k);
        return;
      }
      const s = discSprite(ri, color, k);
      ctx.drawImage(s, Math.round(x * k - ri) / k, Math.round(y * k - ri) / k, (ri * 2) / k, (ri * 2) / k);
    };
    // Smoke and dust first (the fire sits on top of them).
    for (const b of this.blobs) {
      if (b.t < b.fire || b.t < 0) continue;
      const q = (b.t - b.fire) / b.smoke;
      const pal = b.pal || SMOKE;
      const r = b.r * (0.75 + q * 0.7);
      const seen = (b.pal ? 0.6 : 0.5) * (1 - q) ** 1.3;
      if (!(seen > 0.05)) continue; // (too thin to see: a sixth of its life)
      ctx.globalAlpha = seen;
      const i = Math.min(pal.length - 2, Math.floor(q * (pal.length - 1)));
      put(b.x, b.y, r, pal[i + 1]);
      if (r > 1.6 && this.q > 0.7 && !thick) put(b.x - r * 0.18, b.y - r * 0.22, r * 0.68, pal[i]);
    }
    ctx.globalAlpha = 1;
    for (const p of this.pieces) {
      const f = p.art.frames.get(((Math.floor(p.fr) % p.art.frames.length) + p.art.frames.length) % p.art.frames.length);
      // (one that doesn't end in a blast fades out, rather than vanishing)
      ctx.globalAlpha = p.blast ? 1 : Math.min(1, Math.max(0, (p.life - p.t) / 0.15));
      ctx.drawImage(f, snap(p.x - f.width / 2), snap(p.y - f.height / 2));
    }
    ctx.globalAlpha = 1;
    // Shards: little tumbling plates in the colours of what broke up.
    const m = this.shards.length ? crispOf(ctx) : null;
    for (const s of this.shards) {
      const c = Math.cos(s.rot);
      const sn = Math.sin(s.rot);
      const w = s.size * (0.4 + 0.6 * Math.abs(Math.cos(s.rot * 0.7)));
      const h = s.size * 0.55;
      ctx.globalAlpha = s.t > s.life - 0.2 ? Math.max(0, (s.life - s.t) / 0.2) : 1;
      ctx.fillStyle = s.pal[Math.abs(Math.floor(s.rot * 1.3)) % s.pal.length];
      // (a turned rectangle: far cheaper for a phone than a four-cornered path)
      ctx.setTransform(m.a * c, m.a * sn, -m.a * sn, m.a * c, m.e + s.x * m.a, m.f + s.y * m.a);
      ctx.fillRect(-w, -h, w * 2, h * 2);
    }
    if (this.shards.length) ctx.setTransform(m.a, 0, 0, m.a, m.e, m.f);
    ctx.globalAlpha = 1;
    // Fire: coolest first, so the white-hot hearts end up on top.
    for (let pass = 2; pass >= 0; pass--) {
      for (const b of this.blobs) {
        if (b.t < 0 || b.t >= b.fire || (b.heat || 0) !== pass) continue;
        const q = b.t / b.fire;
        const swell = Math.min(1, 0.45 + q * 4) * (q > 0.7 ? 1 - (q - 0.7) * 0.9 : 1);
        const r = b.r * swell;
        const i = Math.min(FIRE.length - 2, Math.floor(q * q * (FIRE.length - 1) + (b.heat || 0) * 0.9));
        put(b.x, b.y, r, FIRE[i + 1]);
        if (r > 1 && this.q > 0.55) put(b.x - r * 0.1, b.y - r * 0.14, r * 0.74, FIRE[i]);
        if (r > 1.2 && q < 0.45 && i > 0 && this.q > 0.8 && !thick) put(b.x - r * 0.16, b.y - r * 0.2, r * 0.42, FIRE[i - 1]); // (the extra layers go while a phone struggles)
      }
    }
  }

  // Everything that gives off light, added on top of the finished picture.
  drawLights(ctx) {
    // How the phone is keeping up, judged while a lot is on screen: if
    // frames are coming slowly, later blasts are made of fewer pieces; when
    // it's coping again they fill back out.
    const now = performance.now();
    const gap = Math.min(100, now - this.last);
    this.last = now;
    this.pace += (gap - this.pace) * 0.1;
    if (this.blobs.length > 24) {
      if (this.pace > 21) this.q = Math.max(0.45, this.q - 0.02);
      else if (this.pace < 17.6) this.q = Math.min(1, this.q + 0.004);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sc = ctx.getTransform().a; // screen pixels per game pixel
    // A budget for the fading lights: when they'd cover the screen more
    // than LIGHT_BUDGET times over (a bomb wiping out a crowd: a dozen
    // blasts at once), each is drawn a little smaller so together they stay
    // within it. Painting big soft lights is what slows a phone down (after
    // v0.40.0 a bomb halved the frame rate), and that many overlapping
    // lights wash the screen out anyway.
    // (A single big blast, a boss's, is never shrunk: only a crowd shares.)
    let area = 0;
    let most = 0;
    for (const f of this.flashes) {
      area += f.r * f.r * 4;
      most = Math.max(most, f.r * f.r * 4);
    }
    const budget = Math.max(VIEW_W * VIEW_H * LIGHT_BUDGET * (low() ? 0.6 : 1), most * 1.25);
    const shrink = area > budget ? Math.sqrt(budget / area) : 1;
    const F = this.frame;
    // (In daylight, the White Front, light added to a pale sky and snow only
    // washes them out to white, hiding what blew up: it's fainter there, and a
    // blast lights a smaller patch.)
    const day = this.day ? 0.55 : 1;
    const near = this.day ? 0.75 : 1;
    const faint = low() ? 0.4 : 0; // (Low: the faint lights are left out)
    for (let i = 0; i < F.length; i += 5) {
      if (F[i + 4] < faint) continue;
      ctx.globalAlpha = Math.min(1, F[i + 4] * (this.day ? 0.8 : 1));
      ctx.drawImage(lightSprite(F[i + 3], F[i + 2] * 2 * sc), F[i] - F[i + 2], F[i + 1] - F[i + 2], F[i + 2] * 2, F[i + 2] * 2);
    }
    F.length = 0;
    for (const f of this.flashes) {
      const q = 1 - f.t / f.life;
      const a = f.power * q * q * day;
      if (a < 0.03) continue; // (too faint to see, and the biggest ones cover the screen)
      ctx.globalAlpha = a;
      const r = f.r * (0.7 + 0.3 * q) * shrink * near;
      ctx.drawImage(lightSprite(f.color, r * 2 * sc), f.x - r, f.y - r, r * 2, r * 2);
    }
    // Sparks: bright streaks that cool as they fly.
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 3 && this.sparks.length; pass++) {
      ctx.beginPath();
      for (const s of this.sparks) {
        const q = s.t / s.life;
        if ((q < 0.3 ? 0 : q < 0.65 ? 1 : 2) !== pass) continue;
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * s.len, s.y - s.vy * s.len);
      }
      ctx.globalAlpha = pass === 2 ? 0.7 : 1;
      ctx.strokeStyle = pass === 0 ? '#fff3d0' : pass === 1 ? '#ffb45a' : '#d9532e';
      ctx.lineWidth = pass === 0 ? 0.6 : 0.5;
      ctx.stroke();
    }
    // Shockwave rings.
    for (const r of this.rings) {
      const q = r.t / r.life;
      ctx.globalAlpha = 0.55 * (1 - q) ** 1.5;
      ctx.strokeStyle = '#ffe3b0';
      ctx.lineWidth = 0.4 + 1.6 * (1 - q);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 3 + (r.R - 3) * Math.sqrt(q), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
