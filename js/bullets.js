import { PAL } from './config.js?v=0.40.1';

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

// ---- Rust Moon's bullets (level 2's redesign, step 2): each Dust Pirate
// shooter fires its own, in their world's materials, a different shape and
// colour each, every one with a dark edge so it shows on the red canyon.
//   sail skiff    a red-hot rivet throwing sparks
//   dust bat      a glob of green venom (it's alive), drips trailing
//   sand galleon  a black iron cannonball with a burning fuse
//   kite glider   a flaming dart: an arrowhead streaming fire
//   harpoon gun   a barbed steel harpoon on a trailing line
//   windmill      a spinning brass cog
//   cliff turret  a pale blue bolt crackling with light (the invaders' gun)
//   dust skimmer  shards of sand fused into glass
//   Rust Raider   a rose-red twin bolt
// (keys: the shooter's sprite, with _rust for the six shared types)
export const RUST_COLOR = {
  drifter_rust: '#ff6a3a',
  weaver_rust: '#9ccf4a',
  gunner_rust: '#ff9a3a',
  seeker_rust: '#ffb04a',
  sniper_rust: '#e8eef8',
  spinner_rust: '#e3b04a',
  turretShut: '#a8c8ff',
  skimmer: '#f3e6c8',
  raider: '#ff7aa0',
};
export const RUST_LIGHT = { drifter_rust: 'red', weaver_rust: 'warm', gunner_rust: 'warm', seeker_rust: 'warm', sniper_rust: 'pale', spinner_rust: 'amber', turretShut: 'cool', skimmer: 'pale', raider: 'red' };

function paintRust(k) {
  return {
    // Sail skiff: a red-hot rivet (a stubby slug, white-hot at its nose),
    // sparks flying off behind it.
    drifter_rust: frames(
      k, 14, HEADINGS,
      (c, i) => {
        c.rotate(turned(i));
        capsule(c, -1.4, 1.2, 1.7 + E, K);
        capsule(c, -1.4, 1.2, 1.7, '#8a2a1a');
        capsule(c, -0.9, 1.2, 1.15, '#ff6a3a');
        oval(c, 1.5, -0.2, 0.95, 0.75, '#ffe0a0');
        c.fillStyle = K;
        c.fillRect(-2.0, -1.0, 0.5, 2.0); // (its flat struck head)
      },
      (c, i) => {
        c.rotate(turned(i));
        for (const [x, y, r] of [[-3.6, -0.9, 0.55], [-5.0, 0.7, 0.5], [-6.4, -0.3, 0.45]]) disc(c, x, y, r, '#ffb04a');
      },
      0.8,
    ),
    // Dust bat: a glob of green venom, wobbling, drips trailing (headings
    // x 2 wobbles, like the manta's acid).
    weaver_rust: frames(k, 14, HEADINGS * 2, (c, j) => {
      const i = j >> 1;
      const w = j & 1 ? 0.35 : -0.25;
      c.rotate(turned(i));
      oval(c, -3.4, -0.7, 0.75 + E, 0.75 + E, K);
      oval(c, -5.2, 0.6, 0.5 + E, 0.5 + E, K);
      oval(c, 0, 0, 2.3 + w + E, 1.95 - w * 0.6 + E, K);
      oval(c, -3.4, -0.7, 0.75, 0.75, '#5e8a2a');
      oval(c, -5.2, 0.6, 0.5, 0.5, '#5e8a2a');
      oval(c, 0, 0, 2.3 + w, 1.95 - w * 0.6, '#4a7424');
      oval(c, 0.3, -0.35, 1.55 + w * 0.6, 1.15, '#9ccf4a');
      oval(c, 0.7, -0.9, 0.65, 0.42, '#eaf8b0');
    }),
    // Sand galleon: a black iron cannonball, its fuse burning (it turns as
    // it flies: 4 frames).
    gunner_rust: frames(k, 12, 4, (c, i) => {
      const a = (i / 4) * Math.PI * 2;
      disc(c, 0, 0, 2.5 + E, '#ffcf8a'); // (a pale rim: an iron ball on a dark canyon)
      disc(c, 0, 0, 2.5, '#2a2622');
      disc(c, -0.6, -0.7, 1.4, '#4a443c');
      disc(c, -0.9, -1.0, 0.55, '#8a8070');
      const fx = Math.cos(a) * 2.3;
      const fy = Math.sin(a) * 2.3;
      disc(c, fx, fy, 0.95, '#ff9a3a');
      disc(c, fx, fy, 0.5, '#fff1cf');
    }),
    // Kite glider: a flaming dart, a cream arrowhead streaming fire.
    seeker_rust: frames(
      k, 16, HEADINGS,
      (c, i) => {
        c.rotate(turned(i));
        const head = (g, col) => poly(c, [3.2 + g * 1.5, 0, -0.6, -2.0 - g, 0.2, 0, -0.6, 2.0 + g], col);
        poly(c, [0.6, -1.1 - E, -4.6 - E, 0, 0.6, 1.1 + E], K);
        head(E, K);
        poly(c, [0.6, -1.1, -4.6, 0, 0.6, 1.1], '#ff8c3a');
        poly(c, [0.4, -0.55, -2.6, 0, 0.4, 0.55], '#ffd27a');
        head(0, '#f3e6c8');
        poly(c, [2.2, 0, 0, -0.9, 0.5, 0, 0, 0.9], '#ffffff');
        disc(c, 0, 0, 1.4, '#ffb04a');
        disc(c, 0.2, 0, 0.7, '#fff1cf');
      },
      (c, i) => {
        c.rotate(turned(i));
        poly(c, [-3.5, -1.3, -8, -0.3, -8, 0.3, -3.5, 1.3], '#ffb04a');
      },
      0.7,
    ),
    // Harpoon gun: a barbed steel harpoon on a trailing line (its aim line
    // stays red: the harpoon itself is steel).
    sniper_rust: frames(
      k, 24, HEADINGS,
      (c, i) => {
        c.rotate(turned(i));
        const head = (g, col) => poly(c, [4.6 + g * 1.6, 0, 1.4, -1.8 - g, 1.8, -0.7, -0.2, -2.0 - g, 0.2, -0.5, -2.0, -0.5, -2.0, 0.5, 0.2, 0.5, -0.2, 2.0 + g, 1.8, 0.7, 1.4, 1.8 + g], col);
        c.fillStyle = K;
        c.fillRect(-10.5, -0.5 - E, 9, 1.0 + E * 2);
        head(E, K);
        c.fillStyle = '#6f7480';
        c.fillRect(-10.5, -0.5, 9, 1.0);
        c.fillStyle = '#c9a26a';
        c.fillRect(-4.5, -0.6, 1.2, 1.2); // (a brass band)
        head(0, '#a6aab4');
        poly(c, [3.6, 0, 1.2, -0.8, 0.2, 0, 1.2, 0.8], '#e8eef8');
        disc(c, 0, 0, 1.5, '#8a8f9a');
        disc(c, 0.3, -0.3, 0.8, '#e8eef8');
      },
      (c, i) => {
        c.rotate(turned(i));
        c.fillStyle = '#b98958';
        c.fillRect(-19, -0.25, 9, 0.5); // (its rope)
      },
      0.75,
    ),
    // Windmill: a spinning brass cog (8 teeth; 4 frames of turn).
    spinner_rust: frames(k, 9, 4, (c, i) => {
      const rot = (i / 4) * (Math.PI / 4);
      const cog = (g, col) => {
        for (let q = 0; q < 8; q++) {
          const a = rot + (q * Math.PI) / 4;
          c.save();
          c.rotate(a);
          c.fillStyle = col;
          c.fillRect(1.6 - g, -0.6 - g, 1.3 + g * 2, 1.2 + g * 2);
          c.restore();
        }
        disc(c, 0, 0, 2.1 + g, col);
      };
      cog(E, K);
      cog(0, '#a8742e');
      disc(c, -0.3, -0.3, 1.5, '#e3b04a');
      disc(c, 0, 0, 0.75, '#3e2414');
      disc(c, -0.5, -0.6, 0.4, '#fff1cf');
    }),
    // Cliff turret: a pale blue bolt, crackling (the invaders' own gun in
    // the rock; 2 frames of crackle per heading).
    turretShut: frames(
      k, 14, HEADINGS * 2,
      (c, j) => {
        c.rotate(turned(j >> 1));
        const z = j & 1 ? 1 : -1;
        poly(c, [-1.0, -1.2 - E, -4.4 - E, 0.5 * z, -1.0, 1.2 + E], K);
        capsule(c, -1.0, 1.4, 1.6 + E, K);
        poly(c, [-1.0, -1.0, -4.0, 0.5 * z, -1.0, 1.0], '#4a6ab8');
        capsule(c, -1.0, 1.4, 1.6, '#4a6ab8');
        capsule(c, -0.8, 1.4, 1.0, '#a8c8ff');
        oval(c, 1.3, 0, 0.8, 0.6, '#ffffff');
        c.fillStyle = '#dfeaff';
        c.fillRect(-2.6, (0.5 * z) - 0.25, 1.6, 0.5); // (a crackle)
      },
    ),
    // Dust skimmer: a shard of sand fused into glass, tumbling (4 frames).
    skimmer: frames(k, 9, 4, (c, i) => {
      c.rotate((i / 4) * Math.PI);
      const shard = (g, col) => poly(c, [2.8 + g, 0, 0.4, -1.8 - g, -2.4 - g, -0.4, -0.6, 1.8 + g], col);
      shard(E, K);
      shard(0, '#b39a78');
      poly(c, [2.2, 0, 0.3, -1.2, -1.4, -0.3, -0.4, 1.2], '#f3e6c8');
      poly(c, [1.2, -0.1, 0.3, -0.8, -0.3, -0.2], '#ffffff');
    }),
    // Rust Raider: a rose-red twin bolt (two slim bolts side by side).
    raider: frames(
      k, 14, HEADINGS,
      (c, i) => {
        c.rotate(turned(i));
        for (const y of [-0.95, 0.95]) capsule(c, -1.8, 1.8, 0.85 + E, K, y);
        for (const y of [-0.95, 0.95]) {
          capsule(c, -1.8, 1.8, 0.85, '#b0304e', y);
          capsule(c, -1.2, 1.8, 0.45, '#ff7aa0', y - 0.1);
          disc(c, 1.9, y - 0.1, 0.45, '#ffe2ea');
        }
      },
      (c, i) => {
        c.rotate(turned(i));
        for (const y of [-0.95, 0.95]) poly(c, [-1.6, y - 0.6, -7, y - 0.15, -7, y + 0.15, -1.6, y + 0.6], '#ff7aa0');
      },
      0.45,
    ),
    // The mortar crawler's shell: a black iron shell with a brass band, its
    // fuse sparking (4 frames of tumble).
    mortarShell: frames(k, 10, 4, (c, i) => {
      c.rotate((i / 4) * Math.PI * 2);
      oval(c, 0, 0, 2.6 + E, 2.1 + E, '#ffcf8a');
      oval(c, 0, 0, 2.6, 2.1, '#2a2622');
      c.fillStyle = '#c98f4a';
      c.fillRect(-0.4, -2.0, 0.8, 4.0);
      oval(c, -1.0, -0.8, 0.9, 0.6, '#5a524a');
      disc(c, 2.5, 0, 0.8, '#ff9a3a');
      disc(c, 2.6, 0, 0.4, '#fff1cf');
    }),
  };
}

const cache = new Map();
// Everything above at fineness k (painted the first time it's asked for).
export function bulletArt(k) {
  let a = cache.get(k);
  if (!a) {
    a = paintAll(k);
    a.glint = Object.fromEntries(Object.entries(BULLET_COLOR).map(([name, col]) => [name, glints(k, col)]));
    a.marker = marker(k);
    a.rust = paintRust(k);
    a.rustGlint = Object.fromEntries(Object.entries(RUST_COLOR).map(([name, col]) => [name, glints(k, col)]));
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

// The mortar's target ring in the new look: a ring of red dashes with a
// dark edge (it closes in as the shell comes down, like today's), a cross
// with a gap in the middle, blinking between red and pale red as today's
// does; it brightens and its dashes close up over the last third of the
// shell's flight. left: 0..1, how much of the flight is still to come.
export function drawMortarRing(ctx, tx, ty, left, t) {
  const r = 7 + 5 * left;
  const on = Math.floor(t * 12) % 2 === 0;
  const late = left < 0.34;
  const col = on ? '#ff6a4a' : '#c8402f';
  ctx.save();
  ctx.lineCap = 'butt';
  const n = 12;
  const gap = late ? 0.12 : 0.3;
  for (const [w, c] of [[1.25, PAL.ink], [0.7, col]]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 + t * 0.8;
      const a1 = a0 + ((1 - gap) * Math.PI * 2) / n;
      ctx.moveTo(tx + Math.cos(a0) * r, ty + Math.sin(a0) * r);
      ctx.arc(tx, ty, r, a0, a1);
    }
    ctx.stroke();
    ctx.beginPath();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.moveTo(tx + dx * 1.2, ty + dy * 1.2);
      ctx.lineTo(tx + dx * 3.2, ty + dy * 3.2);
    }
    ctx.stroke();
  }
  ctx.restore();
}
