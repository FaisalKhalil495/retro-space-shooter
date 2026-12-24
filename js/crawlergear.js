import { PAL, VIEW_W } from './config.js?v=0.49.0';
import { look } from './look.js?v=0.49.0';
import { frames, capsule, disc, oval, poly, HEADINGS, bulletArt } from './bullets.js?v=0.49.0';

// What the Siege Crawler throws at you, in the new look, to match its
// "Invader" paint (crawlerart2.js): dark gunmetal, deep red panels, red
// lights, and Rust Moon's dusk colours for the ground it breaks. Only the
// drawing: sizes, speeds, warnings and the areas that hurt are today's.
//   drone    a flat armoured wedge with a red sensor slit, slung between
//            two booms, each with a gun in front and a jet behind
//   bolt     the drone's shot: a red-hot bolt with a tail of sparks
//   mine     a steel ball with eight red-tipped horns, slowly rolling, its
//            light blinking (fast and bright once it's armed)
//   shell    the cannon's shell: a steel round, its nose glowing hot
//   wave     the stomp's rolling bank of dust, lit along its crest
//   spike    the rock bursting out of the floor, hot cracks at its foot
//   crack    the floor splitting open, glowing, under the "!" tag every
//            other warning in the new look uses
// Painted once at the look's fineness k (gear(k)), as Rust Moon starts.

const INK = PAL.ink;
const STEEL = ['#171a24', '#2f3443', '#454c5f', '#666e84', '#949bae', '#d3d7e0'];
const RED = ['#4a191b', '#7d2b2c', '#b04440'];
const EYE = ['#c83c34', '#ff7a58', '#ffe3d2'];
const ROCK = ['#1c0d16', '#54282e', '#7a3a2e', '#b4583a', '#f8aa66'];
const HOT = ['#d8521e', '#ff9a4a', '#ffe0a8'];
const E = 0.4; // the dark edge's width

// A shape with a dark edge all round it.
function edged(c, pts, col, e = E) {
  c.strokeStyle = INK;
  c.lineWidth = e * 2;
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.stroke();
  poly(c, pts, col);
}
const rect = (c, x, y, w, h, col) => {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
};
// The same picture washed pale (just hit).
function pale(pic) {
  const hi = document.createElement('canvas');
  hi.width = pic.hi.width;
  hi.height = pic.hi.height;
  const c = hi.getContext('2d');
  c.drawImage(pic.hi, 0, 0);
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = 0.75;
  c.fillStyle = PAL.cream;
  c.fillRect(0, 0, hi.width, hi.height);
  const lo = document.createElement('canvas');
  lo.width = pic.width;
  lo.height = pic.height;
  lo.hi = hi;
  return lo;
}

const TILT = [-0.22, 0, 0.22];
// (frame = tilt * 4 + eye bright * 2 + jet flicker)
const paintDrone = (c, i) => {
  c.rotate(TILT[i >> 2]);
  const hot = i & 2, jet = i & 1;
  // two jets, one on each boom
  for (const y of [-2.7, 2.7]) {
    poly(c, [4.6, y - 0.75, jet ? 7.8 : 6.8, y, 4.6, y + 0.75], HOT[0]);
    poly(c, [4.6, y - 0.4, jet ? 6.4 : 5.8, y, 4.6, y + 0.4], HOT[2]);
  }
  // struts, then the booms they carry (each a gun in front, a jet behind)
  edged(c, [0.2, -2.8, 2.0, -2.8, 2.6, 2.8, 0.8, 2.8], STEEL[1]);
  for (const y of [-2.7, 2.7]) {
    edged(c, [-5.2, y - 0.3, -2, y - 0.3, -1.4, y - 0.95, 4.3, y - 0.95, 4.8, y - 0.5, 4.8, y + 0.5, 4.3, y + 0.95, -1.4, y + 0.95, -2, y + 0.3, -5.2, y + 0.3], STEEL[2]);
    rect(c, -1.4, y - 0.95, 5.6, 0.45, STEEL[4]);
    rect(c, 1.6, y - 0.5, 1.3, 1.45, RED[2]);
  }
  // the hull between them: a flat armoured wedge with a sensor slit
  edged(c, [-4.2, -0.2, -1.8, -1.5, 3.4, -1.5, 4.0, -0.7, 4.0, 0.9, 3.4, 1.5, -2.4, 1.5, -4.2, 0.6], RED[1]);
  poly(c, [-3.6, -0.5, -1.8, -1.5, 3.4, -1.5, 3.8, -0.9, -2.9, -0.7], RED[2]);
  poly(c, [-4.0, 0.75, 3.9, 0.75, 3.4, 1.5, -2.4, 1.5], STEEL[1]);
  rect(c, -3.5, -0.45, 3.0, 0.95, INK);
  rect(c, -3.3, -0.2, 2.6, 0.5, hot ? EYE[2] : EYE[0]);
  if (!hot) rect(c, -3.3, -0.2, 0.9, 0.5, EYE[1]);
};
// (frame = roll * 2 + its light on)
const paintMine = (c, i) => {
  const on = i & 1;
  c.save();
  c.rotate(((i >> 1) * Math.PI) / 16);
  for (let n = 0; n < 8; n++) {
    c.save();
    c.rotate((n * Math.PI) / 4);
    edged(c, [2.2, -0.75, 4.1, -0.35, 4.1, 0.35, 2.2, 0.75], STEEL[3]);
    poly(c, [3.3, -0.5, 4.3, -0.35, 4.3, 0.35, 3.3, 0.5], RED[2]);
    c.restore();
  }
  c.restore();
  disc(c, 0, 0, 3.0 + E, INK);
  disc(c, 0, 0, 3.0, STEEL[1]);
  oval(c, -0.45, -0.55, 2.35, 2.2, STEEL[2]);
  oval(c, -0.9, -1.2, 1.5, 1.2, STEEL[3]);
  oval(c, -1.4, -1.7, 0.6, 0.45, STEEL[5]);
  disc(c, 0.1, 0.2, 1.5, INK);
  disc(c, 0.1, 0.2, 1.15, on ? EYE[1] : RED[0]);
  if (on) disc(c, -0.1, 0, 0.6, EYE[2]);
};
const heading = (i) => (i * Math.PI * 2) / HEADINGS;
// (turned to its heading, the right way up: its lit side stays on top)
function turnTo(c, i) {
  c.rotate(heading(i));
  if (Math.cos(heading(i)) < -0.01) c.scale(1, -1);
}
const paintShell = (c, i) => {
  turnTo(c, i);
  edged(c, [-4.2, -1.85, 1.2, -1.85, 3.2, -1.1, 4.6, 0, 3.2, 1.1, 1.2, 1.85, -4.2, 1.85], STEEL[3]);
  poly(c, [-4.2, 0.5, 1.8, 0.5, 1.2, 1.85, -4.2, 1.85], STEEL[1]);
  rect(c, -4.2, -1.6, 5.4, 0.6, STEEL[5]);
  rect(c, -2.9, -1.85, 1.2, 3.7, RED[1]);
  rect(c, -2.9, -1.6, 1.2, 0.8, RED[2]);
  rect(c, -4.2, -1.85, 0.6, 3.7, INK);
  poly(c, [1.0, -1.85, 1.2, -1.85, 3.2, -1.1, 4.6, 0, 3.2, 1.1, 1.2, 1.85, 1.0, 1.85], HOT[0]);
  poly(c, [1.7, -1.3, 3.1, -0.9, 4.2, 0, 3.0, 0.5, 1.7, 0.6], HOT[1]);
  oval(c, 2.7, -0.3, 0.8, 0.4, HOT[2]);
};
const shellTail = (c, i) => {
  turnTo(c, i);
  poly(c, [-4, -1.5, -13, -0.3, -13, 0.3, -4, 1.5], HOT[0]);
};
const paintBolt = (c, i) => {
  turnTo(c, i);
  capsule(c, -0.9, 0.9, 1.6 + E, INK);
  capsule(c, -0.9, 0.9, 1.6, RED[2]);
  capsule(c, -0.6, 1.0, 0.95, EYE[1], -0.2);
  oval(c, 1.2, -0.2, 0.7, 0.55, EYE[2]);
};
const boltTail = (c, i) => {
  turnTo(c, i);
  poly(c, [-1.6, -1.2, -7.5, -0.2, -7.5, 0.2, -1.6, 1.2], EYE[1]);
};

// The dust wave, rolling left (frames 0..3) or right (4..7): a breaking
// wave of dust, its front at x 0 of its 24-wide picture and its crest
// leaning over it, trailing off behind in rolls; the floor is at y 20. It's
// taller at every column than the slope that hurts.
function paintWave(k, i) {
  const n = 24 * k;
  const hi = document.createElement('canvas');
  hi.width = hi.height = n;
  const c = hi.getContext('2d');
  const a = ((i % 4) * Math.PI) / 2;
  const height = (u) => 14 * Math.pow(Math.max(0, 1 - u / 13), 1.15) + Math.sin(u * 1.45 - a) * 0.8 * Math.min(1, u / 3);
  // how deep in the dust a point is (its distance under the wave's top);
  // u: behind its front, y: above the floor. Below 0: outside it.
  const depth = (u, y) => {
    const front = -0.35 - 2.4 * (y / 14) ** 3; // (the crest leans forward)
    const d = u - front;
    const top = u < 1 ? 13.7 - (1 - u) ** 2 * 0.22 : height(u);
    return Math.min(d * 1.3, top - y);
  };
  const cell = (x, y) => {
    const u = x - 12;
    const h = 20 - y;
    if (h < 0) return null;
    const d = depth(u, h);
    if (d < 0) {
      // loose dust torn off its crest and its back
      const s = Math.sin(Math.floor(x * 2) * 12.9 + Math.floor(y * 2) * 78.2 + i * 3.7) * 43758.5;
      return d > -1.8 && u > -2 && u < 11 && s - Math.floor(s) < 0.13 ? '#b4683c' : null;
    }
    // bands of dust folding over with the roll
    const fold = Math.sin((h * 0.95 + u * 0.75) - a) * 0.7;
    const v = d + fold;
    if (d < 0.5) return '#ffd6a0';
    if (v < 1.5) return '#e29a5e';
    if (v < 3.2) return '#b4683c';
    if (v < 5.6) return '#8a4630';
    return '#642f2a';
  };
  for (let j = 0; j < n; j++) {
    for (let m = 0; m < n; m++) {
      const col = cell((m + 0.5) / k, (j + 0.5) / k);
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(i >= 4 ? n - 1 - m : m, j, 1, 1);
    }
  }
  const lo = document.createElement('canvas');
  lo.width = lo.height = 24;
  lo.hi = hi;
  return lo;
}

// The rock spike: tall, its foot at the bottom, lit by the dusk sun on its
// right. (w x h game pixels, its tip at the top middle)
export const SPIKE_PIC = { w: 16, h: 26 };
function paintSpike(k) {
  const hi = document.createElement('canvas');
  hi.width = SPIKE_PIC.w * k;
  hi.height = SPIKE_PIC.h * k;
  const c = hi.getContext('2d');
  c.scale(k, k);
  c.translate(SPIKE_PIC.w / 2, 0);
  const shard = (pts, ridge) => {
    // pts: down its left side then back up its right; ridge: its front edge
    edged(c, pts, ROCK[1], 0.45);
    const n = pts.length / 2;
    const right = pts.slice(n);
    poly(c, [...ridge, ...right], ROCK[2]);
  };
  shard([-3.2, 15.5, -5.2, 19, -6.4, 26, -1, 26, -1, 20, -2.6, 15.5], [-2.9, 15.6, -3.8, 26]);
  shard([4.6, 17.5, 3, 20, 2, 26, 6.6, 26, 6.0, 21, 5.0, 17.5], [4.8, 17.6, 4.2, 26]);
  shard([-0.5, 0.4, -1.1, 1, -1.6, 5, -2.6, 9, -3.2, 12.5, -3.6, 18, -4.4, 26, 4.4, 26, 3.7, 18.5, 3.2, 12.5, 2.3, 8, 1.5, 4, 1.1, 1, 0.5, 0.4], [0, 0.6, -0.5, 9, 0.4, 16, -0.6, 26]);
  poly(c, [0.5, 0.4, 1.1, 1, 1.5, 4, 2.3, 8, 3.2, 12.5, 3.7, 18.5, 4.4, 26, 2.6, 26, 2.3, 18, 1.8, 12, 1.0, 6, 0.2, 0.5], ROCK[3]);
  poly(c, [0.5, 0.4, 1.1, 1, 1.5, 4, 2.3, 8, 3.2, 12.5, 3.7, 18.5, 4.4, 26, 3.7, 26, 3.1, 18.5, 2.6, 12.5, 1.7, 8, 0.9, 4, 0.5, 1], ROCK[4]);
  poly(c, [4.6, 17.5, 5.0, 17.5, 6.0, 21, 6.6, 26, 6.0, 26, 5.4, 21], ROCK[4]);
  // rock layers, and cracks still hot from below
  for (const [x, y, w] of [[-2.3, 9.5, 2.2], [-2.9, 14.5, 3.2], [-1.6, 6, 1.4]]) rect(c, x, y, w, 0.3, ROCK[0]);
  const vein = (pts, col, w) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineJoin = 'miter';
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.stroke();
  };
  for (const v of [[-2.6, 26, -1.6, 22.5, -2.3, 20, -1.2, 17], [1.0, 26, 0.6, 23.5, 1.5, 21], [-4.8, 26, -4.4, 23.5]]) {
    vein(v, HOT[0], 0.9);
    vein(v, HOT[1], 0.45);
  }
  const d = c.getImageData(0, 0, hi.width, hi.height);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] >= 128 ? 255 : 0;
  c.putImageData(d, 0, 0);
  const pic = document.createElement('canvas');
  pic.width = SPIKE_PIC.w;
  pic.height = SPIKE_PIC.h;
  pic.hi = hi;
  return pic;
}
// The floor splitting open (0 a hairline .. 3 wide): a jagged split along
// the ground with cracks running down from it, at the middle of a 16-wide
// picture, the floor's top at y 6.
const paintCrack = (c, i) => {
  const L = 2.6 + i * 1.3;
  const w = 0.35 + i * 0.3;
  const zig = [-L, -1.7, -L * 0.72, -1.0, -L * 0.45, -1.6, -L * 0.18, -0.8, L * 0.12, -1.5, L * 0.4, -0.7, L * 0.7, -1.4, L, -1.0];
  const down = [[-L * 0.18, -0.8, -L * 0.3, 0.5, -L * 0.12, 1.4 + i * 0.7], [L * 0.4, -0.7, L * 0.55, 0.6 + i * 0.4]];
  const draw = (pts, col, width) => {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.lineJoin = 'miter';
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let n = 2; n < pts.length; n += 2) c.lineTo(pts[n], pts[n + 1]);
    c.stroke();
  };
  for (const [col, more] of [[ROCK[0], 0.9], [HOT[0], 0], [HOT[1], -0.35], [HOT[2], -0.85]]) {
    if (w + more > 0.2) draw(zig, col, w + more);
    if (i && w * 0.7 + more > 0.2) for (const d of down) draw(d, col, w * 0.7 + more);
  }
};

// A homing missile, nose along its heading: a finned steel body, a red
// warhead. (Its flame is drawn separately: it only burns once lit.)
const paintMissile = (c, i) => {
  turnTo(c, i);
  edged(c, [-3.8, -0.9, -5.0, -2.5, -3.2, -2.5, -1.6, -1.0, -1.6, 1.0, -3.2, 2.5, -5.0, 2.5, -3.8, 0.9], RED[1]);
  edged(c, [-4.0, -1.25, 2.0, -1.25, 2.0, 1.25, -4.0, 1.25], STEEL[3]);
  edged(c, [2.0, -1.25, 3.6, -0.9, 4.8, 0, 3.6, 0.9, 2.0, 1.25], RED[2]);
  poly(c, [-4.0, 0.4, 2.0, 0.4, 2.0, 1.25, -4.0, 1.25], STEEL[1]);
  rect(c, -4.0, -1.05, 6.0, 0.5, STEEL[5]);
  rect(c, 0.2, -1.25, 0.8, 2.5, INK);
  oval(c, 3.0, -0.35, 0.9, 0.35, EYE[2]);
};
const missileFlame = (c, i) => {
  turnTo(c, i >> 1);
  const long = i & 1 ? 1.6 : 0;
  poly(c, [-4.2, -1.3, -8.6 - long, 0, -4.2, 1.3], HOT[0]);
  poly(c, [-4.2, -0.8, -6.8 - long, 0, -4.2, 0.8], HOT[2]);
};

// The furnace beam: how far each side of its middle it reaches, d pixels
// out from the core. (The drawing and what hurts both use this.)
export const beamHalf = (d) => 6 + d * 0.08;
// Its fire, painted once in 4 frames (they stream left): the core at the
// right edge, its middle at y 30; turned to its aim as it's drawn. Long
// enough to reach any corner of the screen.
const BEAM = { w: 220, h: 60, mid: 30 };
function paintBeam(k, f) {
  const hi = document.createElement('canvas');
  hi.width = BEAM.w * k;
  hi.height = BEAM.h * k;
  const c = hi.getContext('2d');
  const img = c.createImageData(hi.width, hi.height);
  const buf = new Uint32Array(img.data.buffer);
  const RAMP = ['#fff6dc', '#ffe0a0', '#ffb95e', '#f5873a', '#d8521e', '#96301a'].map((h) => {
    const v = parseInt(h.slice(1), 16);
    return ((255 << 24) | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0;
  });
  // (blocks of 2 sharp pixels: tongues of fire, not a blur)
  const step = Math.max(1, k >> 1);
  const cyc = (f / 4) * Math.PI * 2;
  for (let j = 0; j < hi.height; j += step) {
    for (let i = 0; i < hi.width; i += step) {
      const d = BEAM.w - (i + step / 2) / k;
      const y = (j + step / 2) / k - BEAM.mid;
      const v = Math.abs(y) / beamHalf(d); // 0 its middle .. 1 its edge
      const wob = Math.sin(d * 0.22 - cyc + y * 0.5) * 0.09 + Math.sin(d * 0.53 - cyc * 2 + y * 0.9) * 0.07 + Math.sin(d * 0.09 - cyc) * 0.05;
      const edge = v + wob * 0.6;
      if (edge > 1.1) continue;
      const heat = v * 1.05 + wob + Math.min(0.12, d * 0.0008);
      const n = heat < 0.2 ? 0 : heat < 0.38 ? 1 : heat < 0.56 ? 2 : heat < 0.75 ? 3 : heat < 0.93 ? 4 : 5;
      for (let b = 0; b < step; b++) for (let a = 0; a < step; a++) buf[(j + b) * hi.width + i + a] = RAMP[n];
    }
  }
  c.putImageData(img, 0, 0);
  const lo = document.createElement('canvas');
  lo.width = BEAM.w;
  lo.height = BEAM.h;
  lo.hi = hi;
  return lo;
}

const cache = new Map();
export function gear(k) {
  let a = cache.get(k);
  if (!a) {
    a = {
      drone: frames(k, 18, 12, paintDrone),
      mine: frames(k, 12, 8, paintMine),
      shell: frames(k, 30, HEADINGS, paintShell, shellTail, 0.4),
      bolt: frames(k, 18, HEADINGS, paintBolt, boltTail, 0.45),
      wave: Array.from({ length: 8 }, (_, i) => paintWave(k, i)),
      crack: frames(k, 16, 4, paintCrack),
      spike: paintSpike(k),
      missile: frames(k, 14, HEADINGS, paintMissile),
      flame: frames(k, 24, HEADINGS * 2, missileFlame),
      beam: [0, 1, 2, 3].map((f) => paintBeam(k, f)),
    };
    a.minePale = a.mine.map(pale);
    cache.set(k, a);
  }
  return a;
}
export const gearPainted = () => cache.size; // (for the tests)

const mid = (ctx, f, x, y) => ctx.drawImage(f, x - f.width / 2, y - f.height / 2);
const headingOf = (s) => (Math.round(Math.atan2(s.vy, s.vx) / ((Math.PI * 2) / HEADINGS)) + HEADINGS) % HEADINGS;

export function drawDrone(ctx, e, g, snap) {
  const aim = e.charge && Math.floor(g.time * 20) % 2 === 0;
  // (it noses down as it dives, up as it climbs; it faces left)
  const tilt = e.vy > 18 ? 0 : e.vy < -18 ? 2 : 1;
  const x = e.x + e.w / 2, y = e.y + e.h / 2;
  mid(ctx, gear(look.k).drone[tilt * 4 + (aim ? 2 : 0) + (Math.floor(g.time * 18) % 2)], snap(x), snap(y));
  g.fx.glow(x + 5.5, y, 5, 'warm', 0.35);
  g.fx.glow(x - 2, y, aim ? 9 : 4, 'red', aim ? 0.75 : 0.3);
  // About to fire: Rust Moon's powder flash at its nose (the small one: it's
  // a small craft).
  if (aim) mid(ctx, bulletArt(look.k).rustGlint.turretShut[0], snap(x - 6), snap(y));
}
export function drawMine(ctx, e, g, snap) {
  const armed = e.fuse < 0.5;
  const on = Math.floor(g.time * (armed ? 16 : 3)) % 2 === 0;
  const A = gear(look.k);
  const x = e.x + e.w / 2, y = e.y + e.h / 2;
  mid(ctx, (e.flash > 0 ? A.minePale : A.mine)[(Math.floor(e.t * 5) % 4) * 2 + (on ? 1 : 0)], snap(x), snap(y));
  if (on) g.fx.glow(x, y, armed ? 12 : 7, 'red', armed ? 0.8 : 0.4);
}
// The cannon's shell and the drone's bolt (Game.draw). False: not one.
export function drawCrawlerShot(ctx, s, g, snap) {
  const A = gear(look.k);
  if (s.kind === 'shell') {
    // smoke strung out behind it (by the shot's own clock: none while paused)
    if (s.t - (s.puffed || 0) > 0.018) {
      s.puffed = s.t;
      const sp = Math.hypot(s.vx, s.vy) || 1;
      g.fx.puff(s.x - (s.vx / sp) * 5, s.y - (s.vy / sp) * 5, -s.vx * 0.3, -s.vy * 0.3);
    }
    mid(ctx, A.shell[headingOf(s)], snap(s.x), snap(s.y));
    return true;
  }
  if (s.from !== 'drone' || s.kind === 'gravel') return false;
  mid(ctx, A.bolt[headingOf(s)], snap(s.x), snap(s.y));
  return true;
}
export function drawWave(ctx, w, g, snap) {
  const f = gear(look.k).wave[(w.vx > 0 ? 4 : 0) + (Math.floor(g.time * 14) % 4)];
  ctx.drawImage(f, snap(w.x) - 12, g.terrain.floorY - 20);
}
// h: how far it has risen (its tip comes up first).
export function drawSpike(ctx, s, h, g, snap) {
  const { w } = SPIKE_PIC;
  ctx.drawImage(gear(look.k).spike, 0, 0, w, h, snap(s.x) - w / 2, g.terrain.floorY - h, w, h);
  g.fx.glow(s.x, g.terrain.floorY - 2, 9, 'warm', 0.4);
}
// open: 0..1, how near it is to bursting.
export function drawCrack(ctx, s, open, g, snap) {
  const f = gear(look.k).crack[Math.min(3, Math.floor(open * 4))];
  ctx.drawImage(f, snap(s.x) - 8, g.terrain.floorY - 6);
  g.fx.glow(s.x, g.terrain.floorY, 5 + open * 8, 'warm', 0.25 + open * 0.4);
}
// The "!" over a crack: the new look's red tag, with an arrow pointing up.
export function drawCrackTag(ctx, x, y, g, snap) {
  const M = bulletArt(look.k).marker;
  mid(ctx, M.tag, snap(x), snap(y));
  mid(ctx, M.up, snap(x), snap(y - 8.5));
  g.fx.glow(x, y, 14, 'red', 0.5);
}

export function drawMissile(ctx, e, lit, g, snap) {
  const A = gear(look.k);
  const x = e.x + e.w / 2, y = e.y + e.h / 2;
  const h = (Math.round(e.ang / ((Math.PI * 2) / HEADINGS)) % HEADINGS + HEADINGS) % HEADINGS;
  if (lit) {
    mid(ctx, A.flame[h * 2 + (Math.floor(g.time * 20) % 2)], snap(x), snap(y));
    if (e.t - (e.puffed || 0) > 0.03) {
      e.puffed = e.t;
      g.fx.puff(x - Math.cos(e.ang) * 7, y - Math.sin(e.ang) * 7, -e.vx * 0.3, -e.vy * 0.3);
    }
    g.fx.glow(x - Math.cos(e.ang) * 5, y - Math.sin(e.ang) * 5, 7, 'warm', 0.5);
  }
  mid(ctx, A.missile[h], snap(x), snap(y));
  const nx = x + Math.cos(e.ang) * 3, ny = y + Math.sin(e.ang) * 3;
  if (e.locked) {
    // (committed: its nose flares, white-hot)
    const r = Math.floor(g.time * 24) % 2 ? 2 : 1.4;
    ctx.fillStyle = HOT[2];
    ctx.fillRect(snap(nx) - r, snap(ny) - 0.4, r * 2, 0.8);
    ctx.fillRect(snap(nx) - 0.4, snap(ny) - r, 0.8, r * 2);
    g.fx.glow(nx, ny, 10, 'hot', 0.7);
  } else g.fx.glow(nx, ny, 4, 'red', 0.35);
}

// Fire drawn into the core before the beam, and dotted lines along the
// edges of what it will fill: they follow you, then lock (F.locked) and
// flash, bright and thicker.
export function drawFurnaceCharge(ctx, cx, cy, F, g) {
  const p = F.t / F.warn;
  const floor = g.terrain.floorY;
  const cos = Math.cos(F.ang), sin = Math.sin(F.ang);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, floor);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(F.ang);
  const on = Math.floor(g.time * (F.locked ? 20 : 12)) % 2 === 0;
  ctx.fillStyle = F.locked ? (on ? '#ffb08a' : '#ff5a3c') : on ? '#ff6a4a' : '#c8402f';
  const th = F.locked ? 1.25 : 0.75;
  for (let d = 10; d < BEAM.w; d += 4) {
    const half = beamHalf(d);
    const x = cx - cos * d, y = cy - sin * d;
    if (x < -30 || y < -30) break;
    ctx.fillRect(-d, -half - th / 2, 2, th);
    ctx.fillRect(-d, half - th / 2, 2, th);
  }
  ctx.restore();
  for (let i = 0; i < 14; i++) {
    const a = (F.t * 1.7 + i * 0.618) % 1;
    const ang = Math.PI + F.ang + (((i * 0.37) % 1) - 0.5) * 2.2;
    const r = (1 - a) * 34 + 5;
    const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r;
    if (y > floor) continue;
    ctx.fillStyle = a > 0.6 ? HOT[2] : HOT[1];
    ctx.fillRect(Math.round(x * 4) / 4, Math.round(y * 4) / 4, 0.75 + a, 0.75);
  }
  g.fx.glow(cx, cy, 10 + p * 18, 'warm', 0.3 + p * 0.5);
}
// The beam itself (F.power: it swells as it starts, thins as it ends).
export function drawFurnace(ctx, cx, cy, F, g) {
  const f = gear(look.k).beam[Math.floor(g.time * 18) % 4];
  const floor = g.terrain.floorY;
  const pw = F.power;
  const cos = Math.cos(F.ang), sin = Math.sin(F.ang);
  ctx.save();
  // (cut off at the ground)
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, floor);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(F.ang);
  ctx.drawImage(f, -BEAM.w, -BEAM.mid * pw, BEAM.w, BEAM.h * pw);
  ctx.restore();
  for (let d = 0; d < BEAM.w; d += 34) {
    const x = cx - cos * d, y = cy - sin * d;
    if (x < -10 || y < -10 || y > floor + 6) break;
    g.fx.glow(x, y, 24, 'warm', 0.45 * pw);
  }
  g.fx.glow(cx, cy, 24, 'hot', 0.8 * pw);
}
// Its shadow while it's crouched, up in the air or coming down (up: 0 on
// the ground .. 1 above the screen), and the marks of where it goes: the
// edges of the column it will fill, dotted.
export function drawLeapShadow(ctx, e, a, up, g) {
  const floor = g.terrain.floorY;
  const mx = e.x + e.w / 2;
  const lock = a.stage === 'lock' || a.stage === 'down';
  const on = Math.floor(g.time * 14) % 2 === 0;
  const half = 33 - up * (lock ? 2 : 11);
  // the ground's shadow, standing a little proud of the floor so the boss's
  // name and bar don't hide it
  ctx.fillStyle = lock ? 'rgba(130, 20, 16, 0.8)' : `rgba(12, 4, 10, ${0.42 + up * 0.35})`;
  const rise = up > 0.05 ? 4 : 1.5;
  for (let dy = 0; dy < rise + 2.5; dy += 0.25) {
    const m = (rise + 2.5) / 2;
    const hw = half * Math.sqrt(Math.max(0, 1 - ((dy - m) / (m + 0.1)) ** 2));
    ctx.fillRect(Math.round((mx - hw) * 4) / 4, floor - rise + dy, Math.round(hw * 8) / 4, 0.25);
  }
  // the column it will fill: faint while its shadow hunts, then bright with
  // a wash of red, thickening as it comes
  const x0 = e.x + 6, x1 = e.x + e.w - 3;
  if (lock) {
    const near = a.stage === 'down' ? 1 : a.s / 0.75;
    ctx.fillStyle = `rgba(214, 60, 40, ${(on ? 0.1 : 0.05) + near * 0.12})`;
    ctx.fillRect(x0, 10, x1 - x0, floor - 10);
  }
  ctx.fillStyle = lock ? (on ? '#ff6a4a' : '#c8402f') : '#8c3a34';
  const bottom = a.stage === 'crouch' ? floor - 56 : floor - 4;
  const w = lock ? 1 : 0.75;
  for (const x of [x0, x1]) for (let y = 12; y < bottom; y += 4) ctx.fillRect(x, y, w, 2);
  if (a.stage === 'up' || a.stage === 'hunt') {
    // (corner marks closing round the shadow as it hunts)
    ctx.fillStyle = on ? '#ff6a4a' : '#c8402f';
    for (const s of [-1, 1]) {
      const cx = mx + s * (half + 4);
      ctx.fillRect(cx - 0.5, floor - 12, 1, 8);
      ctx.fillRect(s < 0 ? cx - 0.5 : cx - 4.5, floor - 12, 5, 1);
    }
  }
  if (lock) g.fx.glow(mx, floor - 4, 34, 'red', on ? 0.7 : 0.4);
}
