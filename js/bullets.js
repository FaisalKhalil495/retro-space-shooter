import { PAL } from './config.js?v=0.51.0';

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
export const HEADINGS = 16;
const turned = (i) => (i * Math.PI * 2) / HEADINGS;

// Every pixel fully solid or fully clear: crisp pixel art.
function crisp(c, n, m) {
  const d = c.getImageData(0, 0, n, m);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] >= 128 ? 255 : 0;
  c.putImageData(d, 0, 0);
}
// size (game pixels) square pictures; paint(c, i) draws frame i centred on
// (0, 0) in game pixels. faint(c, i): a see-through layer under it (a tail).
export function frames(k, size, count, paint, faint = null, alpha = 0.45) {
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
export const capsule = (c, x0, x1, r, col, y = 0) => {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(x0, y - r);
  c.lineTo(x1, y - r);
  c.arc(x1, y, r, -Math.PI / 2, Math.PI / 2);
  c.lineTo(x0, y + r);
  c.arc(x0, y, r, Math.PI / 2, Math.PI * 1.5);
  c.fill();
};
export const disc = (c, x, y, r, col) => {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
export const oval = (c, x, y, rx, ry, col, rot = 0) => {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fill();
};
export const poly = (c, pts, col) => {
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

// ---- Rust Moon's bullets (level 2's redesign, step 2): "scrap and
// gunpowder". Level 1's invaders fire sleek glowing bolts of energy; the
// Dust Pirates throw crude, real things that tumble and smoke (the owner
// found a first set, glows and globs in new colours, "too similar to stage
// 1"). Dark iron is edged in pale warm light so it shows on the canyon.
//   sail skiff    a red-hot iron bolt, tumbling end over end
//   dust bat      a spat clot of dust and grit (it's alive), tumbling
//   sand galleon  chain shot: two iron balls on a chain, whirling
//   kite glider   a fire arrow: a burning rag lashed behind an iron head
//   harpoon gun   a barbed steel harpoon on a trailing rope
//   windmill      a two-bladed tin propeller, spinning
//   cliff turret  a chunk of molten slag, cracks glowing
//   dust skimmer  shards of sand fused into glass, tumbling
//   Rust Raider   a scrap rocket, sputtering flame and smoke
// The "about to fire" warning is a ragged powder flash with puffs of smoke
// (not level 1's star of light), in that shooter's colour.
// (keys: the shooter's sprite, with _rust for the six shared types)
export const RUST_COLOR = {
  drifter_rust: '#ff7a4a',
  weaver_rust: '#d8b07a',
  gunner_rust: '#ff9a3a',
  seeker_rust: '#ffc04a',
  sniper_rust: '#e8eef8',
  spinner_rust: '#c8ced8',
  turretShut: '#ffe07a',
  skimmer: '#f3e6c8',
  raider: '#ff5a5a',
};
export const RUST_LIGHT = { drifter_rust: 'red', weaver_rust: 'warm', gunner_rust: 'warm', seeker_rust: 'warm', sniper_rust: 'pale', spinner_rust: 'pale', turretShut: 'amber', skimmer: 'pale', raider: 'red' };
// How each is drawn: tumbling (frames of spin, any heading) or pointing the
// way it flies (16 headings, times flicker frames).
export const RUST_SPUN = { drifter_rust: 8, weaver_rust: 4, gunner_rust: 8, spinner_rust: 4, turretShut: 4, skimmer: 4, mortarShell: 4 };
export const RUST_FLICKER = { seeker_rust: 2, raider: 2, sniper_rust: 1 };

const RIM = '#ffcf8a'; // (pale warm edge round dark iron)
const SMOKE = '#8a7a6e';
// A ragged outline round (0, 0): radii by angle (a fixed lumpy shape).
const lumpy = (c, radii, grow, col, rot = 0) => {
  const pts = [];
  radii.forEach((r, q) => {
    const a = rot + (q / radii.length) * Math.PI * 2;
    pts.push(Math.cos(a) * (r + grow), Math.sin(a) * (r + grow));
  });
  poly(c, pts, col);
};

function paintRust(k) {
  return {
    // Sail skiff: a red-hot iron bolt (a hex head and a threaded shank),
    // tumbling end over end; its glowing head is where it hurts.
    drifter_rust: frames(k, 14, 8, (c, i) => {
      c.rotate((i / 8) * Math.PI * 2);
      const hex = (r, col) => poly(c, Array.from({ length: 12 }, (_, q) => (q % 2 ? Math.sin : Math.cos)((Math.floor(q / 2) / 6) * Math.PI * 2 + Math.PI / 6) * r), col);
      c.fillStyle = K;
      c.fillRect(1.0, -0.95, 4.6, 1.9);
      hex(2.25 + E, K);
      c.fillStyle = '#4a4d58';
      c.fillRect(1.0, -0.6, 4.3, 1.2);
      c.fillStyle = '#a6aab4';
      for (let x = 1.8; x < 5.2; x += 0.9) c.fillRect(x, -0.6, 0.35, 1.2); // (its thread)
      hex(2.25, '#a8321a');
      hex(1.55, '#ff7a4a');
      disc(c, -0.3, -0.3, 0.7, '#ffe0a0');
    }),
    // Dust bat: a spat clot of dust and grit, tumbling (it's alive: no fire).
    weaver_rust: frames(k, 10, 4, (c, i) => {
      const rot = (i / 4) * Math.PI * 2;
      const R = [2.7, 2.3, 2.9, 2.4, 2.8, 2.2, 2.6, 2.9, 2.3, 2.6];
      lumpy(c, R, E, K, rot);
      lumpy(c, R, 0, '#7a5230', rot);
      lumpy(c, R, -0.8, '#a8763e', rot);
      c.rotate(rot);
      for (const [x, y, r, col] of [[0.8, -0.9, 0.5, '#e8c890'], [-1.0, 0.6, 0.45, '#e8c890'], [0.2, 1.2, 0.35, '#3e2414'], [-0.9, -1.1, 0.35, '#3e2414'], [1.4, 0.6, 0.3, '#d8b07a']]) disc(c, x, y, r, col);
    }),
    // Sand galleon: chain shot, two iron balls on a chain round an iron
    // shackle, whirling (8 frames of half a turn).
    gunner_rust: frames(k, 14, 8, (c, i) => {
      c.rotate((i / 8) * Math.PI);
      for (const sx of [-1, 1]) {
        for (const x of [1.9, 2.7]) oval(c, x * sx, 0, 0.5, 0.35, K);
        disc(c, 4.1 * sx, 0, 1.55 + E, RIM);
      }
      disc(c, 0, 0, 1.95 + E, RIM);
      for (const sx of [-1, 1]) {
        for (const x of [1.9, 2.7]) oval(c, x * sx, 0, 0.42, 0.28, '#8a8070');
        disc(c, 4.1 * sx, 0, 1.55, '#2a2622');
        disc(c, 3.7 * sx, -0.5, 0.6, '#6a6258');
      }
      disc(c, 0, 0, 1.95, '#2a2622');
      disc(c, 0, 0, 1.05, '#ff9a3a'); // (a glowing shackle pin)
      disc(c, -0.2, -0.2, 0.5, '#fff1cf');
    }),
    // Kite glider: a fire arrow, a burning rag lashed behind an iron head,
    // fletching at its tail (16 headings x 2 flickers).
    seeker_rust: frames(
      k, 20, HEADINGS * 2,
      (c, j) => {
        c.rotate(turned(j >> 1));
        const f = j & 1 ? 0.35 : -0.2;
        c.fillStyle = K;
        c.fillRect(-7.2, -0.55, 8, 1.1);
        poly(c, [-6.8, -0.4, -8.2, -1.8, -9.0, -1.8, -7.8, -0.2, -7.8, 0.2, -9.0, 1.8, -8.2, 1.8, -6.8, 0.4], K);
        poly(c, [4.6, 0, 1.8, -1.5, 2.3, 0, 1.8, 1.5], K);
        c.fillStyle = '#b98958';
        c.fillRect(-7.0, -0.3, 7.6, 0.6);
        poly(c, [-6.9, -0.3, -8.0, -1.4, -8.6, -1.4, -7.6, -0.1, -7.6, 0.1, -8.6, 1.4, -8.0, 1.4, -6.9, 0.3], '#f3e6c8');
        poly(c, [4.1, 0, 2.0, -1.15, 2.4, 0, 2.0, 1.15], '#a6aab4');
        // the burning rag: a flame wrapped round the shaft, tongues blown back
        disc(c, 0, 0, 1.95 + E, K);
        poly(c, [1.6, -1.9 - E, -2.6 - f, -1.2, -3.8, -0.2 - f, -2.4, 0.4, -3.2 - f, 1.6, 1.6, 2.0 + E], K);
        disc(c, 0, 0, 1.95, '#e0562a');
        poly(c, [1.4, -1.8, -2.4 - f, -1.1, -3.5, -0.2 - f, -2.2, 0.4, -3.0 - f, 1.5, 1.4, 1.9], '#e0562a');
        oval(c, 0.2, 0, 1.75, 1.6, '#ff9a3a');
        oval(c, 0.5, -0.2, 1.0, 0.85, '#ffd27a');
        disc(c, 0.7, -0.3, 0.4, '#fff1cf');
      },
      (c, j) => {
        c.rotate(turned(j >> 1));
        for (const [x, y, r] of [[-4.6, -0.6, 0.9], [-6.2, 0.4, 0.8], [-7.6, -0.3, 0.7]]) disc(c, x, y, r, SMOKE);
      },
      0.55,
    ),
    // Harpoon gun: a barbed steel harpoon on a trailing rope (its aim line
    // stays red: the harpoon itself is steel).
    sniper_rust: frames(
      k, 40, HEADINGS,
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
        disc(c, 0, 0, 1.95 + E, K);
        head(0, '#a6aab4');
        poly(c, [3.6, 0, 1.2, -0.8, 0.2, 0, 1.2, 0.8], '#e8eef8');
        disc(c, 0, 0, 1.95, '#8a8f9a'); // (a steel collar: the part that hurts)
        disc(c, 0.3, -0.3, 0.9, '#e8eef8');
      },
      (c, i) => {
        c.rotate(turned(i));
        c.fillStyle = '#b98958';
        c.fillRect(-19, -0.25, 9, 0.5); // (its rope)
      },
      0.75,
    ),
    // Windmill: a two-bladed tin propeller torn off a mill, spinning, its
    // tips painted red (4 frames of half a turn).
    spinner_rust: frames(k, 12, 4, (c, i) => {
      c.rotate((i / 4) * Math.PI);
      const blade = (sx, g, col) => poly(c, [1.2 * sx, -1.0 - g, (5.0 + g) * sx, -1.2 - g, (5.4 + g) * sx, 0.6 + g, 1.2 * sx, 1.0 + g], col);
      for (const sx of [-1, 1]) blade(sx, E, K);
      disc(c, 0, 0, 2.0 + E, K);
      for (const sx of [-1, 1]) {
        blade(sx, 0, '#8a8f9a');
        poly(c, [1.4 * sx, -0.9, 4.8 * sx, -1.05, 4.9 * sx, -0.2, 1.4 * sx, -0.1], '#c8ced8');
        poly(c, [3.9 * sx, -1.15, 5.0 * sx, -1.2, 5.4 * sx, 0.6, 4.1 * sx, 0.75], '#c8402f'); // (red tips)
      }
      disc(c, 0, 0, 2.0, '#5a5f6a');
      disc(c, 0, 0, 1.0, '#c98f4a');
      disc(c, -0.3, -0.3, 0.4, '#f2cf8a');
    }),
    // Cliff turret: a chunk of molten slag, black crust split by glowing
    // cracks, tumbling.
    turretShut: frames(k, 10, 4, (c, i) => {
      const rot = (i / 4) * Math.PI * 2;
      const R = [2.6, 2.9, 2.3, 2.8, 2.5, 3.0, 2.4, 2.7];
      lumpy(c, R, E + 0.15, '#ff9a3a', rot);
      lumpy(c, R, 0, '#2a1a14', rot);
      c.rotate(rot);
      c.strokeStyle = '#ffd25a';
      c.lineWidth = 0.55;
      c.beginPath();
      c.moveTo(-2.0, -0.8); c.lineTo(-0.4, -0.2); c.lineTo(0.6, -1.6);
      c.moveTo(-0.4, -0.2); c.lineTo(0.4, 1.2); c.lineTo(2.0, 0.9);
      c.stroke();
      disc(c, -0.4, -0.2, 0.75, '#ffe07a');
      disc(c, -0.4, -0.2, 0.35, '#fff6e0');
    }),
    // Dust skimmer: a shard of sand fused into glass, tumbling.
    skimmer: frames(k, 9, 4, (c, i) => {
      c.rotate((i / 4) * Math.PI);
      const shard = (g, col) => poly(c, [2.8 + g, 0, 0.4, -1.8 - g, -2.4 - g, -0.4, -0.6, 1.8 + g], col);
      shard(E, K);
      disc(c, 0, 0, 1.95 + E, K);
      shard(0, '#b39a78');
      disc(c, 0, 0, 1.95, '#b39a78');
      poly(c, [2.2, 0, 0.3, -1.2, -1.4, -0.3, -0.4, 1.2], '#f3e6c8');
      poly(c, [1.2, -0.1, 0.3, -0.8, -0.3, -0.2], '#ffffff');
    }),
    // Rust Raider: a scrap rocket, a rust-red tube with a grey nose and
    // fins, sputtering flame, smoke behind (16 headings x 2 flickers).
    raider: frames(
      k, 20, HEADINGS * 2,
      (c, j) => {
        c.rotate(turned(j >> 1));
        const f = j & 1 ? 1.0 : 0.6;
        poly(c, [-2.6, -0.8, -2.6 - 2.6 * f, 0, -2.6, 0.8], '#ff9a3a');
        poly(c, [-2.6, -0.4, -2.6 - 1.4 * f, 0, -2.6, 0.4], '#fff1cf');
        for (const sy of [-1, 1]) poly(c, [-0.8, 1.2 * sy, -2.8, (2.6 + E) * sy, -3.0, 1.2 * sy], K);
        capsule(c, -2.4, 1.6, 1.6 + E, K);
        poly(c, [1.6, -1.6 - E, 4.6 + E, 0, 1.6, 1.6 + E], K);
        for (const sy of [-1, 1]) poly(c, [-1.0, 1.1 * sy, -2.6, 2.4 * sy, -2.8, 1.1 * sy], '#6f7480');
        capsule(c, -2.4, 1.6, 1.6, '#a8402a');
        capsule(c, -2.0, 1.6, 0.9, '#d8703e', -0.4);
        c.fillStyle = '#f2cf8a';
        c.fillRect(-0.6, -1.6, 0.6, 3.2); // (a painted band)
        poly(c, [1.6, -1.6, 4.4, 0, 1.6, 1.6], '#8a8f9a');
        poly(c, [1.8, -1.0, 3.6, -0.1, 1.8, -0.1], '#c8ced8');
      },
      (c, j) => {
        c.rotate(turned(j >> 1));
        for (const [x, y, r] of [[-5.4, -0.4, 1.0], [-7.0, 0.5, 0.9], [-8.4, -0.2, 0.8]]) disc(c, x, y, r, SMOKE);
      },
      0.6,
    ),
    // The mortar crawler's shell: a finned iron bomb with a brass band, its
    // fuse sparking at the nose (4 frames of tumble).
    mortarShell: frames(k, 14, 4, (c, i) => {
      c.rotate((i / 4) * Math.PI * 2);
      const body = (g, col) => {
        disc(c, 0, 0, 2.6 + g, col); // (round enough to cover its 4 x 4 box: a test checks)
        poly(c, [-1.6, -0.9 - g, -3.3 - g, -1.7 - g, -3.3 - g, 1.7 + g, -1.6, 0.9 + g], col);
      };
      body(E, RIM);
      body(0, '#2a2622');
      c.fillStyle = '#c98f4a';
      c.fillRect(-0.6, -2.55, 0.8, 5.1);
      oval(c, 0.8, -1.0, 1.0, 0.6, '#5a524a');
      disc(c, 2.8, 0, 0.8, '#ff9a3a');
      disc(c, 2.9, 0, 0.4, '#fff1cf');
    }),
  };
}

// The Dust Pirates' "about to fire" warning: a ragged powder flash in that
// shooter's colour with puffs of smoke round it (3 sizes, pulsing; it
// blinks as fast as level 1's star).
function powderFlash(k, color) {
  return frames(k, 18, 3, (c, i) => {
    const g = 0.8 + i * 0.35;
    for (const [a, d] of [[0.6, 3.6], [2.4, 3.9], [4.2, 3.4]]) disc(c, Math.cos(a) * d * g, Math.sin(a) * d * g, 1.1 + i * 0.2, '#7a6a5e');
    const R = [3.2, 1.6, 2.6, 1.4, 3.6, 1.7, 2.4, 1.5, 3.0, 1.4, 2.8, 1.6].map((r) => r * g);
    lumpy(c, R, E, K);
    lumpy(c, R, 0, color);
    disc(c, 0, 0, 1.2 + i * 0.25, '#fff6e0');
  });
}

const cache = new Map();
// Everything above at fineness k (painted the first time it's asked for).
export function bulletArt(k) {
  let a = cache.get(k);
  if (!a) {
    a = paintAll(k);
    a.glint = Object.fromEntries(Object.entries(BULLET_COLOR).map(([name, col]) => [name, glints(k, col)]));
    a.marker = marker(k);
    // (Rust Moon's are painted the first time they're asked for: Game asks
    // as level 2 starts, so other levels never paint them)
    let rust = null;
    let rustGlint = null;
    Object.defineProperty(a, 'rust', { get: () => rust || (rust = paintRust(k)) });
    Object.defineProperty(a, 'rustGlint', {
      get: () => {
        if (!rustGlint) {
          rustGlint = Object.fromEntries(Object.entries(RUST_COLOR).map(([name, col]) => [name, powderFlash(k, col)]));
          rustGlint.crawler = powderFlash(k, '#ffb04a'); // (the mortar crawler's tube)
        }
        return rustGlint;
      },
    });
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

// Rust Moon's shooters (by sprite) and their bullets' keys.
export const RUST_KEY = { drifter: 'drifter_rust', weaver: 'weaver_rust', gunner: 'gunner_rust', seeker: 'seeker_rust', sniper: 'sniper_rust', spinner: 'spinner_rust', turretShut: 'turretShut', skimmer: 'skimmer', raider: 'raider' };
// Draws a Rust Moon bullet in the new look (from: the shooter's sprite).
// Returns false if it isn't one. Tumbling ones spin at their own rate (each
// starts at its own turn); the rest point the way they fly.
export function drawRustBullet(ctx, s, k, snap) {
  const key = RUST_KEY[s.from];
  const set = key && bulletArt(k).rust[key];
  if (!set) return false;
  let f;
  const spin = RUST_SPUN[key];
  if (spin) f = set[Math.floor(s.t * 16 + (s.turn ?? (s.turn = Math.random() * spin))) % spin];
  else {
    const fl = RUST_FLICKER[key] || 1;
    const h = (Math.round(Math.atan2(s.vy, s.vx) / ((Math.PI * 2) / HEADINGS)) + HEADINGS) % HEADINGS;
    f = set[h * fl + (Math.floor(s.t * 12) % fl)];
  }
  ctx.drawImage(f, snap(s.x) - f.width / 2, snap(s.y) - f.height / 2);
  return true;
}
// The mortar's shell in the new look (e: the shell, centred in its box).
export function drawRustShell(ctx, e, k, snap) {
  const set = bulletArt(k).rust.mortarShell;
  const f = set[Math.floor(e.t * 10) % set.length];
  ctx.drawImage(f, snap(e.x + e.w / 2) - f.width / 2, snap(e.y + e.h / 2) - f.height / 2);
  if (e.flash > 0) {
    // (hit: washed pale, like today's)
    ctx.fillStyle = PAL.cream;
    ctx.beginPath();
    ctx.arc(snap(e.x + e.w / 2), snap(e.y + e.h / 2), 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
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
