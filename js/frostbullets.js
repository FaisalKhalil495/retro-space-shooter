import { PAL } from './config.js?v=0.60.0';
import { HEADINGS, frames, capsule, disc, oval, poly } from './bullets.js?v=0.60.0';

// Frostring's bullets and warnings in the new look (level 3's redesign, step
// 3): the Ice Harvesters are miners, so they throw their tools at you (level
// 1's enemies fire glowing energy, level 2's scrap and gunpowder). Each has a
// thin dark edge, and covers the 3-pixel square that hurts. Nothing here looks
// like loose ice or a Prism's rose splinters: those are harmless.
//   drill pod     a stubby drill bit, turning, nose first
//   tunnel grub   a plum gob of slime, stretching (it's alive)
//   ice cutter    a small whirling saw blade
//   rivet dart    a white-hot rivet with a cooling tail
//   core drill    a long red-hot drill rod, a corkscrew of smoke behind
//   saw disc      its own curved teeth, spinning, hot along the edge
//   Rime Guard    sticks of dynamite, tumbling, their fuses sparking
//   Prism halves  a diamond of light with a coral edge
//   frost mine    its own horns, red-hot at the root
const K = PAL.ink;
const E = 0.35; // the dark edge's width
const TAU = Math.PI * 2;
const turned = (i) => (i * TAU) / HEADINGS;

// Which each shooter fires (by its sprite's name), the colour its warning
// sparks have, and the light it gives off (fx.js).
export const FROST_COLOR = { drifter: '#dfe6f2', weaver: '#dc94cc', gunner: '#cdd8ea', seeker: '#ffc070', sniper: '#ff7a55', spinner: '#ffae70', rimeIced: '#ff8a5a', prismShard: '#ffc4b4', frostMine: '#ffae4a' };
export const FROST_LIGHT = { drifter: 'pale', weaver: 'red', gunner: 'pale', seeker: 'warm', sniper: 'red', spinner: 'warm', rimeIced: 'warm', prismShard: 'warm', frostMine: 'warm' };
// How each is drawn: whirling (frames of spin, whatever its heading), or
// pointing the way it flies (16 headings, times flicker frames).
export const FROST_SPUN = { gunner: 4, spinner: 8, rimeIced: 8, prismShard: 4 };
export const FROST_FLICKER = { drifter: 3, weaver: 2, sniper: 2 };

// Each one's pictures at fineness k: functions that paint them, one a bullet.
function painters(k) {
  return {
    drifter: () => frames(k, 16, HEADINGS * 3, (c, j) => {
      c.rotate(turned(Math.floor(j / 3)));
      const cone = (g, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(-1.6, -2.15 - g);
        c.lineTo(0.9, -2.0 - g);
        c.lineTo(5.0 + g * 1.8, 0);
        c.lineTo(0.9, 2.0 + g);
        c.lineTo(-1.6, 2.15 + g);
        c.fill();
      };
      c.fillStyle = K;
      c.fillRect(-4.2 - E, -1.5 - E, 3, 3 + E * 2);
      cone(E, K);
      c.fillStyle = '#e09a2a';
      c.fillRect(-4.2, -1.5, 1.7, 3); // (its yellow shank)
      c.fillStyle = '#ffe08c';
      c.fillRect(-4.2, -1.5, 1.7, 0.8);
      c.fillStyle = '#3a3e4c';
      c.fillRect(-2.5, -2.0, 0.8, 4);
      c.save();
      cone(0, '#8a92a6');
      c.clip();
      // the thread, winding round as it turns
      c.lineWidth = 0.85;
      for (let q = -2; q < 5; q++) {
        const x = q * 1.7 + ((j % 3) / 3) * 1.7;
        c.strokeStyle = '#f2f5fa';
        c.beginPath(); c.moveTo(x - 0.8, 2.4); c.lineTo(x + 0.6, -2.4); c.stroke();
        c.strokeStyle = '#3a3e4c';
        c.lineWidth = 0.5;
        c.beginPath(); c.moveTo(x, 2.4); c.lineTo(x + 1.4, -2.4); c.stroke();
        c.lineWidth = 0.85;
      }
      c.restore();
    }),
    weaver: () => frames(
      k, 16, HEADINGS * 2,
      (c, j) => {
        c.rotate(turned(j >> 1));
        const s = j & 1 ? 1 : 0; // (it stretches and snaps back)
        const gob = (g, col, m = 1) => {
          oval(c, 0.2 + s * 0.3, 0, (2.3 + s * 0.35) * m + g, 2.15 * m + g, col);
          poly(c, [0, -1.7 * m - g, -3.4 - s * 1.4 - g, -0.35 * m - g, -3.4 - s * 1.4 - g, 0.35 * m + g, 0, 1.7 * m + g], col);
          disc(c, -3.6 - s * 1.5, 0, 0.95 * m + g, col);
        };
        gob(E, K);
        gob(0, '#9a4f8c');
        gob(-0.35, '#cf80bd', 0.84);
        oval(c, 0.8, -0.7, 0.95, 0.6, '#fbe2f4', -0.4);
        disc(c, -0.7, 0.7, 0.4, '#7a3a70');
        disc(c, 1.0, 0.9, 0.32, '#7a3a70');
      },
      (c, j) => {
        c.rotate(turned(j >> 1));
        disc(c, -5.9 - (j & 1) * 0.6, 0.5, 0.75, '#cf80bd');
        disc(c, -7.2, -0.4, 0.5, '#cf80bd');
      },
      0.8,
    ),
    gunner: () => frames(k, 12, 4, (c, i) => {
      const n = 8;
      const blade = (R, r, col, shift = 0) => {
        const pts = [];
        for (let q = 0; q < n; q++) {
          const a = ((q + i / 4) / n) * TAU + shift;
          pts.push(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + 0.16) * R, Math.sin(a + 0.16) * R);
        }
        poly(c, pts, col);
      };
      blade(3.75 + E * 1.4, 2.5 + E, K);
      blade(3.75, 2.5, '#e6ecf6');
      disc(c, 0, 0, 2.3, '#8a92a6');
      const a = (i / 4) * (TAU / 8);
      for (let q = 0; q < 4; q++) disc(c, Math.cos(a + (q * TAU) / 4) * 1.65, Math.sin(a + (q * TAU) / 4) * 1.65, 0.36, '#2a2c38');
      disc(c, 0, 0, 1.05, '#e09a2a');
      disc(c, 0, 0, 0.5, K);
    }),
    seeker: () => frames(
      k, 20, HEADINGS,
      (c, i) => {
        c.rotate(turned(i));
        const rivet = (g, a, b) => {
          c.fillStyle = a;
          c.fillRect(-4.6 - g, -1.05 - g, 4.6, 2.1 + g * 2);
          c.fillStyle = b;
          c.beginPath();
          c.moveTo(-1.7 - g, -2.35 - g);
          c.lineTo(0.2, -2.35 - g);
          c.ellipse(0.2, 0, 2.5 + g, 2.35 + g, 0, -Math.PI / 2, Math.PI / 2);
          c.lineTo(-1.7 - g, 2.35 + g);
          c.fill();
        };
        rivet(E, K, K);
        rivet(0, '#e0662e', '#ff9a42');
        rivet(-0.5, '#ffb45a', '#ffe0a0');
        oval(c, 0.9, -0.5, 1.1, 0.85, '#fffaf0');
      },
      (c, i) => {
        c.rotate(turned(i));
        for (const [x, y, r, col] of [[-5.6, 0.2, 0.9, '#ff9a42'], [-7.0, -0.3, 0.7, '#e0662e'], [-8.4, 0.2, 0.5, '#a8402a']]) disc(c, x, y, r, col);
      },
      0.75,
    ),
    sniper: () => frames(
      k, 40, HEADINGS * 2,
      (c, j) => {
        c.rotate(turned(j >> 1));
        c.fillStyle = K;
        c.fillRect(-10.5 - E, -0.95 - E, 11, 1.9 + E * 2);
        const crown = (g, col) => poly(c, [4.4 + g * 1.6, 0, 1.6, -1.9 - g, -1.6 - g, -2.0 - g, -1.6 - g, 2.0 + g, 1.6, 1.9 + g], col);
        crown(E, K);
        disc(c, 0, 0, 2.3, K);
        c.fillStyle = '#e0452c';
        c.fillRect(-10.5, -0.95, 10, 1.9);
        // (the twist along it, turning)
        for (let q = 0; q < 7; q++) {
          const x = -10.4 + q * 1.6 + (j & 1) * 0.8;
          poly(c, [x, 0.95, x + 0.7, 0.95, x + 1.3, -0.95, x + 0.6, -0.95], q > 3 ? '#ffb070' : '#7a1a18');
        }
        disc(c, 0, 0, 1.95, '#ff6a3e');
        crown(0, '#ff6a3e');
        poly(c, [3.6, 0, 1.2, -1.25, -0.9, -1.2, -0.9, 0.9, 1.0, 0.8], '#ffd090');
        poly(c, [3.2, -0.1, 1.2, -0.8, 0.2, -0.3, 1.2, 0.2], '#fffaf0');
      },
      (c, j) => {
        c.rotate(turned(j >> 1));
        c.strokeStyle = '#ff9a7a';
        c.lineWidth = 0.55;
        c.beginPath();
        for (let q = 0; q <= 32; q++) {
          const x = -10.6 - q * 0.27;
          c.lineTo(x, Math.sin(q * 0.62 + (j & 1) * Math.PI) * 1.5 * (1 - q / 50));
        }
        c.stroke();
      },
      0.7,
    ),
    spinner: () => frames(k, 14, 8, (c, i) => {
      c.rotate((i / 8) * TAU);
      // (a thick hooked tooth: its outer edge still hot from the grinding)
      const tooth = (g, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(-2.6 - g, -1.7 - g);
        c.quadraticCurveTo(1.7, -3.9 - g * 1.4, 4.4 + g * 1.6, 1.0 + g * 0.4);
        c.quadraticCurveTo(2.6, 0.9 + g * 1.4, 1.7 + g * 0.4, 1.9 + g);
        c.lineTo(-1.6 - g, 2.2 + g);
        c.closePath();
        c.fill();
      };
      disc(c, 0, 0, 2.3, K);
      tooth(E, K);
      tooth(0, '#ff9a52');
      c.save();
      tooth(0, '#ff9a52');
      c.clip();
      c.translate(-0.35, 1.0);
      tooth(-0.1, '#aab2c4');
      c.translate(-0.3, 0.9);
      tooth(-0.3, '#5a6074');
      c.restore();
      disc(c, -0.5, 0.6, 0.65, K); // (its bolt hole)
    }),
    rimeIced: () => frames(k, 18, 8, (c, i) => {
      c.rotate((i / 8) * TAU);
      const stick = (g, col) => { c.fillStyle = col; c.fillRect(-2.7 - g, -1.8 - g, 5.4 + g * 2, 3.6 + g * 2); };
      c.strokeStyle = K;
      c.lineWidth = 1.1;
      const fuse = () => { c.beginPath(); c.moveTo(2.6, 0); c.quadraticCurveTo(4.0, -0.2, 4.2, -1.5); c.stroke(); };
      fuse();
      stick(E, K);
      stick(0, '#8e2a22');
      c.fillStyle = '#c8482f';
      c.fillRect(-2.7, -1.8, 5.4, 2.4);
      c.fillStyle = '#ee7a54';
      c.fillRect(-2.7, -1.25, 5.4, 0.7);
      // (a paper band with a "!")
      c.fillStyle = '#f2e2c0';
      c.fillRect(-1.1, -1.8, 2.0, 3.6);
      c.fillStyle = K;
      c.fillRect(-0.4, -1.0, 0.6, 1.2);
      c.fillRect(-0.4, 0.6, 0.6, 0.6);
      c.fillStyle = '#5a1614';
      c.fillRect(2.15, -1.8, 0.55, 3.6);
      c.strokeStyle = '#d8c49a';
      c.lineWidth = 0.55;
      fuse();
      // the spark on its fuse
      const r = i % 2 ? 1.5 : 1.0;
      for (let q = 0; q < 4; q++) { const a = (q * TAU) / 4 + (i % 2 ? 0.5 : 0); poly(c, [4.2 + Math.cos(a) * r * 1.5, -1.9 + Math.sin(a) * r * 1.5, 4.2 + Math.cos(a + 1.2) * 0.5, -1.9 + Math.sin(a + 1.2) * 0.5, 4.2 + Math.cos(a - 1.2) * 0.5, -1.9 + Math.sin(a - 1.2) * 0.5], '#ffb04a'); }
      disc(c, 4.2, -1.9, 0.65, '#fffaf0');
    }),
    prismShard: () => frames(k, 14, 4, (c, i) => {
      const g = [0, 0.35, 0.7, 0.35][i];
      const gem = (w, h, col) => poly(c, [0, -h, w, 0, 0, h, -w, 0], col);
      gem(3.5 + E * 1.5, 3.5 + E * 1.5 + g, K);
      gem(3.5, 3.5 + g, '#f0785e');
      gem(2.45, 2.45 + g, '#ffc4b0');
      gem(1.6, 1.6 + g, '#fffdf6');
      // (a glint across it, sweeping as it twinkles)
      c.strokeStyle = '#fffdf6';
      c.lineWidth = 0.45;
      const x = [-1.6, -0.5, 0.6, 1.6][i];
      c.beginPath(); c.moveTo(x - 0.9, 1.4); c.lineTo(x + 0.6, -1.5); c.stroke();
    }),
    frostMine: () => frames(
      k, 16, HEADINGS,
      (c, i) => {
        c.rotate(turned(i));
        const horn = (g, col) => {
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(-1.9 - g, -2.0 - g);
          c.lineTo(0.8, -1.75 - g);
          c.quadraticCurveTo(3.2, -1.3 - g, 5.2 + g * 1.8, 0.3);
          c.quadraticCurveTo(3.0, 1.3 + g, 0.8, 1.8 + g);
          c.lineTo(-1.9 - g, 2.0 + g);
          c.fill();
        };
        disc(c, 0, 0, 2.3, K);
        horn(E, K);
        horn(0, '#c07a1e');
        c.save();
        horn(0, '#c07a1e');
        c.clip();
        c.fillStyle = '#f8bc48';
        c.fillRect(-1, -2, 7, 1.7);
        c.fillStyle = K;
        c.fillRect(0.7, -3, 1.0, 6); // (a black band)
        c.fillStyle = '#ff5a34'; // (its torn root, still glowing)
        c.fillRect(-3, -3, 2.3, 6);
        c.fillStyle = '#ffd090';
        c.fillRect(-3, -3, 1.6, 6);
        c.restore();
      },
      (c, i) => {
        c.rotate(turned(i));
        for (const [x, y, r] of [[-3.2, 0.3, 0.9], [-4.6, -0.3, 0.65], [-5.8, 0.2, 0.45]]) disc(c, x, y, r, '#ff8a4a');
      },
      0.7,
    ),
  };
}

// The Ice Harvesters' "about to fire" warning: a shower of sparks spraying
// off the tool, forward (to the left) and falling, as from a grinder, in its
// bullet's colour (3 sizes; it blinks as fast as the others' do). The grub is
// alive: it drools drops of slime instead (wet); a Prism's halves are tiny,
// so are their sparks.
export function grindSparks(k, color, { wet = false, size = 1 } = {}) {
  return frames(k, 24, 3, (c, i) => {
    c.scale(size, size);
    const g = 0.72 + i * 0.2;
    // [angle up from straight ahead, how far, how long the streak is]
    const S = [[1.5, 3.6, 1.6], [1.05, 6.2, 2.6], [0.7, 8.6, 3.0], [0.42, 6.4, 3.4], [0.18, 10.2, 3.6], [-0.05, 7.4, 3.6], [-0.3, 9.6, 3.2], [-0.55, 6.6, 3.0], [-0.9, 8.0, 2.6], [-1.3, 5.2, 2.2], [2.3, 3.4, 1.4], [-2.2, 3.6, 1.4]];
    const at = (a, d) => [-Math.cos(a) * d * g, (-Math.sin(a) * d + d * d * 0.045) * g];
    c.lineCap = 'round';
    S.forEach(([a0, far, len], q) => {
      const a = a0 + ((q * 7 + i * 5) % 5 - 2) * 0.05;
      const d = far * (0.86 + ((q * 3 + i * 2) % 4) * 0.06);
      if (wet) {
        if (q % 2 && q !== 5) return;
        const [x, y] = at(a, d * 0.8);
        const s = 0.7 + ((q * 5) % 3) * 0.3;
        disc(c, x, y, s + E, K);
        disc(c, x, y, s, color);
        disc(c, x - s * 0.3, y - s * 0.3, s * 0.4, '#fbe2f4');
        return;
      }
      const line = (d0, d1, col, w) => {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        for (let n = 0; n <= 5; n++) c.lineTo(...at(a, d0 + ((d1 - d0) * n) / 5));
        c.stroke();
      };
      line(d - len, d, color, 0.6);
      line(d - len * 0.35, d, '#fffaf0', q % 2 ? 0.6 : 0.8);
    });
    if (wet) {
      disc(c, 0, 0, 2.0 * g + E, K);
      disc(c, 0, 0, 2.0 * g, color);
      oval(c, -0.5 * g, -0.6 * g, 0.9 * g, 0.6 * g, '#fbe2f4', -0.4);
      return;
    }
    // where the tool bites: a ragged hot spot
    const R = [2.6, 1.3, 2.0, 1.2, 2.9, 1.3, 1.9, 1.2, 2.4, 1.2];
    const spot = (m, col) => poly(c, R.flatMap((r, q) => [Math.cos((q / R.length) * TAU + i) * (r * g * m), Math.sin((q / R.length) * TAU + i) * (r * g * m)]), col);
    spot(1.25, K);
    spot(1, color);
    disc(c, 0, 0, 1.1 * g, '#fffaf0');
  });
}

const cache = new Map();
// Everything above at fineness k: { shots, sparks }, each bullet's pictures
// painted the first time they're asked for (all of them as Frostring starts,
// or one at a time during the level-clear screen before it: ahead.js).
export function frostBullets(k) {
  let a = cache.get(k);
  if (a) return a;
  const lazy = (list) => {
    const o = {};
    for (const [name, paint] of list) {
      let set = null;
      Object.defineProperty(o, name, { enumerable: true, get: () => set || (set = paint()) });
    }
    return o;
  };
  a = {
    shots: lazy(Object.entries(painters(k))),
    // (a mine has no sparks: it flashes all over itself)
    sparks: lazy(Object.entries(FROST_COLOR).filter(([n]) => n !== 'frostMine').map(([n, col]) => [n, () => grindSparks(k, col, { wet: n === 'weaver', size: n === 'prismShard' ? 0.62 : 1 })])),
  };
  cache.set(k, a);
  return a;
}
// Paints them all, a set at a time (a generator: it pauses between sets).
export function* frostBulletSteps(k) {
  const a = frostBullets(k);
  for (const list of [a.shots, a.sparks]) {
    for (const name of Object.keys(list)) {
      void list[name];
      yield;
    }
  }
}

// Draws a Frostring bullet in the new look (from: the shooter's sprite).
// Returns false if it isn't one (the Glacier Warden's own shots).
export function drawFrostBullet(ctx, s, k, snap) {
  if (!FROST_COLOR[s.from]) return false;
  const set = frostBullets(k).shots[s.from];
  const spin = FROST_SPUN[s.from];
  let f;
  if (spin) f = set[Math.floor(s.t * 16 + (s.turn ?? (s.turn = Math.random() * spin))) % spin];
  else {
    const fl = FROST_FLICKER[s.from] || 1;
    const h = (Math.round(Math.atan2(s.vy, s.vx) / (TAU / HEADINGS)) + HEADINGS) % HEADINGS;
    f = set[h * fl + (Math.floor(s.t * (s.from === 'weaver' ? 8 : 20)) % fl)];
  }
  ctx.drawImage(f, snap(s.x) - f.width / 2, snap(s.y) - f.height / 2);
  return true;
}
