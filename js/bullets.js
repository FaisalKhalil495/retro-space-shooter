import { PAL } from './config.js?v=0.39.0';

// Level 1's bullets and warnings in the new look (finishing level 1's
// redesign, step 2): every enemy fires its own bullet, a different shape
// and colour each (like the White Front's Wolves), with a thin dark edge so
// it shows on the bright clouds as well as on space. Each one's head covers
// the 3-pixel square that hurts. Painted once in sharp pixels at the new
// look's fineness: turned to 16 headings (bullets that point the way they
// fly) or a few frames of spin or wobble.
//   pod       a slim red tracer with a hot nose and a fading tail
//   manta     a wobbling glob of acid (it's alive), drips trailing
//   gunship   a heavy fireball of plasma streaming flame (a teardrop)
//   dart      a violet star spark, spinning
//   sniper    a rail needle: a white-hot head on a long thin streak, edged in
//             red (its aim line's red)
//   spinner   a rose ring with a dark hole, turning
// Warnings: the "about to fire" blink becomes a star of light at the gun in
// that enemy's bullet colour, and the "!" marker a glowing red tag with an
// arrow showing which way the danger comes.

const K = PAL.ink;
const HEADINGS = 16;
const turned = (i) => (i * Math.PI * 2) / HEADINGS;

// Every pixel fully solid or fully clear: crisp pixel art.
function crisp(c, n, m) {
  const d = c.getImageData(0, 0, n, m);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] >= 128 ? 255 : 0;
  c.putImageData(d, 0, 0);
}
// size (game pixels) square pictures; paint(c, i) draws frame i centred on
// (0, 0) in game pixels. faint(c, i): a see-through layer under it (a tail).
function frames(k, size, count, paint, faint = null, alpha = 0.45) {
  const n = Math.round(size * k);
  const layer = (draw, i) => {
    const s = document.createElement('canvas');
    s.width = s.height = n;
    const c = s.getContext('2d');
    c.translate(n / 2, n / 2);
    c.scale(k, k);
    draw(c, i);
    crisp(c, n, n);
    return s;
  };
  return Array.from({ length: count }, (_, i) => {
    const hi = document.createElement('canvas');
    hi.width = hi.height = n;
    const c = hi.getContext('2d');
    if (faint) {
      c.globalAlpha = alpha;
      c.drawImage(layer(faint, i), 0, 0);
      c.globalAlpha = 1;
    }
    c.drawImage(layer(paint, i), 0, 0);
    const lo = document.createElement('canvas');
    lo.width = lo.height = size;
    lo.hi = hi;
    return lo;
  });
}

// ---- shapes (game pixels) ----
const capsule = (c, x0, x1, r, col, y = 0) => {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x0, y - r);
  c.lineTo(x1, y - r);
  c.arc(x1, y, r, -Math.PI / 2, Math.PI / 2);
  c.lineTo(x0, y + r);
  c.arc(x0, y, r, Math.PI / 2, Math.PI * 1.5);
  c.fill();
};
const disc = (c, x, y, r, col) => {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
const oval = (c, x, y, rx, ry, col, rot = 0) => {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fill();
};
const poly = (c, pts, col) => {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
};
const star = (c, n, outer, inner, col, rot = 0) => {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const r = i % 2 ? inner : outer;
    pts.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  poly(c, pts, col);
};
const E = 0.35; // the dark edge's width

// The colours each bullet is known by (its warning glint uses them too).
export const BULLET_COLOR = {
  drifter: '#e0563f',
  weaver: '#a9c95a',
  gunner: '#f2864e',
  seeker: '#b48ae0',
  sniper: '#fff1dc',
  spinner: '#e07c98',
};
// Which light (fx.js) each bullet gives off.
export const BULLET_LIGHT = { drifter: 'red', weaver: 'warm', gunner: 'warm', seeker: 'pale', sniper: 'hot', spinner: 'red' };

function paintAll(k) {
  return {
    // Pod: a slim red tracer, a hot nose, a fading tail.
    drifter: frames(
      k, 16, HEADINGS,
      (c, i) => {
        c.rotate(turned(i));
        capsule(c, -2.0, 2.0, 1.6 + E, K);
        capsule(c, -2.0, 2.0, 1.6, '#a8322a');
        capsule(c, -1.6, 1.9, 0.85, '#e0563f', -0.35);
        oval(c, 2.1, -0.15, 0.9, 0.65, '#ffd9b0');
      },
      (c, i) => {
        c.rotate(turned(i));
        poly(c, [-1.5, -1.0, -9, -0.2, -9, 0.2, -1.5, 1.0], '#e0563f');
      },
    ),
    // Manta: a glob of acid, wobbling, drips trailing behind (headings x 2
    // wobbles: frame = heading * 2 + wobble).
    weaver: frames(k, 14, HEADINGS * 2, (c, j) => {
      const i = j >> 1;
      const w = j & 1 ? 0.35 : -0.25;
      c.rotate(turned(i));
      oval(c, -3.6, 0.8, 0.8 + E, 0.8 + E, K);
      oval(c, -5.4, -0.5, 0.55 + E, 0.55 + E, K);
      oval(c, 0, 0, 2.35 + w + E, 2.0 - w * 0.6 + E, K);
      oval(c, -3.6, 0.8, 0.8, 0.8, '#6f8f34');
      oval(c, -5.4, -0.5, 0.55, 0.55, '#6f8f34');
      oval(c, 0, 0, 2.35 + w, 2.0 - w * 0.6, '#55752a');
      oval(c, 0.3, -0.4, 1.6 + w * 0.6, 1.2, '#8fb04a');
      oval(c, 0.7, -0.9, 0.7, 0.45, '#e4f0a8');
    }),
    // Gunship: a heavy fireball of plasma, a round hot head streaming flame
    // behind it (a teardrop: nothing like the pod's slim tracer).
    gunner: frames(
      k, 16, HEADINGS,
      (c, i) => {
        c.rotate(turned(i));
        const drop = (g, col) => {
          c.fillStyle = col;
          c.beginPath();
          c.arc(0.6, 0, 2.35 + g, -Math.PI / 2, Math.PI / 2);
          c.quadraticCurveTo(-2.4, 2.2 + g, -5.2 - g * 1.5, 0);
          c.quadraticCurveTo(-2.4, -2.2 - g, 0.6, -2.35 - g);
          c.fill();
        };
        drop(E, K);
        drop(0, '#c8402f');
        c.save();
        c.translate(0.5, 0);
        c.scale(0.72, 0.68);
        drop(0, '#f2864e');
        c.restore();
        disc(c, 1.2, -0.2, 1.05, '#ffd28a');
        disc(c, 1.5, -0.4, 0.5, '#fff6e0');
      },
    ),
    // Dart: a violet star spark, spinning.
    seeker: frames(k, 10, 6, (c, i) => {
      const rot = (i / 6) * (Math.PI / 2);
      star(c, 4, 3.4 + E, 1.6 + E, K, rot);
      disc(c, 0, 0, 2.2 + E, K);
      disc(c, 0, 0, 2.2, '#5c3c8a');
      star(c, 4, 3.4, 1.5, '#9a6fd0', rot);
      star(c, 4, 1.9, 0.8, '#d6c0f4', rot);
      disc(c, 0, 0, 0.55, '#ffffff');
    }),
    // Sniper: a rail needle: a sharp white-hot head edged in red on a long
    // thin streak of light.
    sniper: frames(
      k, 24, HEADINGS,
      (c, i) => {
        c.rotate(turned(i));
        const head = (g, col) => poly(c, [4.4 + g * 1.6, 0, 1.2, -1.75 - g, -2.2 - g, -1.75 - g, -1.6 - g, 0, -2.2 - g, 1.75 + g, 1.2, 1.75 + g], col);
        c.fillStyle = K;
        c.fillRect(-11, -0.55 - E, 10, 1.1 + E * 2);
        head(E, K);
        c.fillStyle = '#c8402f';
        c.fillRect(-11, -0.55, 10, 1.1);
        c.fillStyle = '#fff1dc';
        c.fillRect(-9, -0.25, 8, 0.5);
        head(0, '#c8402f');
        poly(c, [3.4, 0, 0.9, -0.85, -1.2, -0.85, -0.8, 0, -1.2, 0.85, 0.9, 0.85], '#fff1dc');
      },
      (c, i) => {
        c.rotate(turned(i));
        poly(c, [-10, -0.6, -18, -0.2, -18, 0.2, -10, 0.6], '#e0563f');
      },
      0.45,
    ),
    // Spinner: a rose ring with a dark hole, turning (its notches show it).
    spinner: frames(k, 8, 4, (c, i) => {
      const rot = (i / 4) * (Math.PI / 2);
      disc(c, 0, 0, 2.55 + E, K);
      disc(c, 0, 0, 2.55, '#b04a68');
      disc(c, -0.3, -0.35, 1.9, '#e07c98');
      disc(c, 0, 0, 1.0, '#3a1424');
      for (let q = 0; q < 4; q++) {
        const a = rot + (q * Math.PI) / 2;
        disc(c, Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0.45, q === 0 ? '#ffe2ea' : '#f4b0c2');
      }
    }),
  };
}

// The "about to fire" glint: a star of light at the gun (3 sizes, pulsing),
// in that enemy's bullet colour, with a white-hot middle.
function glints(k, color) {
  return frames(k, 12, 3, (c, i) => {
    const L = 2.6 + i * 1.3;
    const w = 0.45 + i * 0.08;
    c.fillStyle = color;
    c.fillRect(-L, -w, L * 2, w * 2);
    c.fillRect(-w, -L, w * 2, L * 2);
    star(c, 4, 1.9 + i * 0.3, 0.9, color, Math.PI / 4);
    disc(c, 0, 0, 1.1 + i * 0.2, color);
    disc(c, 0, 0, 0.7 + i * 0.15, '#ffffff');
  });
}

// The "!" warning tag: a red rounded diamond with a dark edge and a cream
// "!", and (4 pictures) an arrow pointing the way the danger comes.
function marker(k) {
  const tag = frames(k, 12, 1, (c) => {
    const body = (g, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0, -4.6 - g);
      c.quadraticCurveTo(0.6 + g, -4.6 - g, 4.1 + g, -0.3);
      c.quadraticCurveTo(4.6 + g, 0.3, 4.1 + g, 0.8);
      c.lineTo(0.6, 4.8 + g);
      c.quadraticCurveTo(0, 5.3 + g, -0.6, 4.8 + g);
      c.lineTo(-4.1 - g, 0.8);
      c.quadraticCurveTo(-4.6 - g, 0.3, -4.1 - g, -0.3);
      c.quadraticCurveTo(-0.6 - g, -4.6 - g, 0, -4.6 - g);
      c.fill();
    };
    body(E + 0.15, K);
    body(0, '#b8382c');
    c.save();
    c.beginPath();
    c.rect(-5, -5, 10, 4.6);
    c.clip();
    body(-0.6, '#e0563f');
    c.restore();
    c.fillStyle = '#fff1dc';
    c.beginPath();
    c.moveTo(-0.85, -3.1);
    c.lineTo(0.85, -3.1);
    c.lineTo(0.45, 1.0);
    c.lineTo(-0.45, 1.0);
    c.closePath();
    c.fill();
    disc(c, 0, 2.4, 0.75, '#fff1dc');
  })[0];
  const arrow = (rot) =>
    frames(k, 6, 1, (c) => {
      c.rotate(rot);
      poly(c, [2.2 + E, 0, -1.4 - E, -2.2 - E, -0.6, 0, -1.4 - E, 2.2 + E], K);
      poly(c, [2.2, 0, -1.4, -2.2, -0.6, 0, -1.4, 2.2], '#e0563f');
    })[0];
  return { tag, down: arrow(Math.PI / 2), up: arrow(-Math.PI / 2), left: arrow(Math.PI), right: arrow(0) };
}

const cache = new Map();
// Everything above at fineness k (painted the first time it's asked for).
export function bulletArt(k) {
  let a = cache.get(k);
  if (!a) {
    a = paintAll(k);
    a.glint = Object.fromEntries(Object.entries(BULLET_COLOR).map(([name, col]) => [name, glints(k, col)]));
    a.marker = marker(k);
    cache.set(k, a);
  }
  return a;
}

// Draws a level 1 bullet in the new look (from: the type of enemy that
// fired it). Returns false if it isn't one.
export function drawBullet(ctx, s, k, snap) {
  const set = bulletArt(k)[s.from];
  if (!set) return false;
  let f;
  if (s.from === 'seeker') f = set[Math.floor(s.t * 18) % set.length];
  else if (s.from === 'spinner') f = set[Math.floor(s.t * 14) % set.length];
  else {
    const h = (Math.round(Math.atan2(s.vy, s.vx) / ((Math.PI * 2) / HEADINGS)) + HEADINGS) % HEADINGS;
    f = s.from === 'weaver' ? set[h * 2 + (Math.floor(s.t * 9) % 2)] : set[h];
  }
  ctx.drawImage(f, snap(s.x) - f.width / 2, snap(s.y) - f.height / 2);
  return true;
}
