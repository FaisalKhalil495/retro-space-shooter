import { PAL } from './config.js?v=0.60.0';
import { HEADINGS, frames, disc, oval, poly } from './bullets.js?v=0.60.0';

// The White Front's bullets and warnings in the new look (level 4's lift,
// step 3): an army's shells, in the shapes and colours each Iron Wolf's
// bullet has always had (js/wolves.js), now steel, brass and hot metal.
//   tracer  Twin Dart     a red-hot shell, burning at the back
//   rail    Needle Wing   an icy needle of light, shock rings along it
//   slag    Wolf Hound    a gob of molten metal, its crust cracking
//   flak    Flak Star     an iron ball, an orange band, a blinking fuse
//   shard   (the bomb)    torn pieces of its casing, hot along the tear
//   slug    Shelf Skiff   a brass dart, nose first
//   ice     (the charge)  splinters of blue ice, blown off the ground
//   rocket  Rocket Sled   red nose, orange band, fins, a long flame
// js/wolves.js draws them all while the new look is on (Frostbreaker's
// tracers, ice and target rings too), js/ironwolves.js the flashes.
// It's daylight here, where added light washes out, so each has a dark edge
// and, round that, a thin halo of its own colour instead of a glow.
const K = PAL.ink;
const E = 0.4; // the dark edge's width
const H = 0.6; // how far out the halo reaches
const TAU = Math.PI * 2;
const turned = (i) => (i * TAU) / HEADINGS;

export const WOLF_COLOR = { tracer: '#ff5a3c', rail: '#7cc4f4', slag: '#ff6a2c', flak: '#ffa23c', shard: '#ff8040', slug: '#f0b03c', ice: '#6cb4ea', rocket: '#ff8a3c' };
// How many frames of spin or flicker each has (rocket, tracer, rail, slag and
// slug also point the way they fly).
export const WOLF_SPUN = { flak: 4, shard: 6, ice: 6 };
export const WOLF_FLICKER = { tracer: 2, rail: 2, slag: 2, slug: 1, rocket: 2 };

function painters(k) {
  // fit: how much smaller each is drawn than its shapes below, along and
  // across. (Sizes, tools/look/bullet-sizes.mjs: a little under the other
  // levels' bullets, as this level has the most of them in the air; never
  // smaller than the 3-pixel square that hurts.)
  const headed = (size, fl, fit, paint, halo, alpha = 0.38) => () => {
    const go = (draw) => (c, j) => { c.rotate(turned(Math.floor(j / fl))); c.scale(...fit); draw(c, j % fl); };
    return frames(k, size, HEADINGS * fl, go(paint), go(halo), alpha);
  };
  const spun = (size, n, fit, paint, halo, alpha = 0.38) => () => {
    const go = (draw) => (c, j) => { c.scale(...fit); draw(c, j); };
    return frames(k, size, n, go(paint), go(halo), alpha);
  };
  // Twin Dart: a slim pointed bolt, white-hot at the nose, cooling to dark
  // red at the back.
  const shell = (c, g, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-4.4 - g, -1.0 - g);
    c.lineTo(0.2, -1.75 - g);
    c.quadraticCurveTo(3.2, -1.5 - g, 5.0 + g * 1.8, 0);
    c.quadraticCurveTo(3.2, 1.5 + g, 0.2, 1.75 + g);
    c.lineTo(-4.4 - g, 1.0 + g);
    c.fill();
  };
  // Shelf Skiff: a barbed brass dart.
  const dart = (c, g, col) => poly(c, [5.0 + g * 2, 0, 2.2 + g * 0.6, -1.95 - g, -3.0 - g * 0.9, -2.9 - g * 1.4, -2.2 - g * 0.6, -1.1 - g, -4.6 - g, -0.85 - g, -4.6 - g, 0.85 + g, -2.2 - g * 0.6, 1.1 + g, -3.0 - g * 0.9, 2.9 + g * 1.4, 2.2 + g * 0.6, 1.95 + g], col);
  // The bomb's casing: a curved, torn plate.
  const plate = (c, g, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-3.7 - g * 1.3, 1.4);
    c.quadraticCurveTo(-2.6 - g, -3.4 - g * 1.2, 1.6, -3.3 - g);
    c.lineTo(3.9 + g * 1.4, -1.6 - g * 0.6);
    c.lineTo(2.5 + g, -0.2);
    c.lineTo(3.0 + g * 1.1, 1.7 + g * 0.6);
    c.lineTo(1.1, 1.9 + g);
    c.lineTo(0.4, 3.4 + g * 1.4);
    c.lineTo(-1.3, 2.2 + g);
    c.lineTo(-2.7 - g * 0.6, 3.1 + g);
    c.closePath();
    c.fill();
  };
  const crystal = (c, g, col, m = 1) => {
    const pts = [];
    [4.8, 3.5, 4.4, 3.7].forEach((r, q) => {
      const a = (q * TAU) / 4;
      pts.push(Math.cos(a) * (r * m + g * 1.8), Math.sin(a) * (r * m + g * 1.8), Math.cos(a + 0.62) * (2.55 * m + g), Math.sin(a + 0.62) * (2.55 * m + g), Math.cos(a + 0.95) * (2.55 * m + g), Math.sin(a + 0.95) * (2.55 * m + g));
    });
    poly(c, pts, col);
  };
  const body = (c, g, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-5.0 - g, -1.5 - g);
    c.lineTo(3.0, -1.5 - g);
    c.quadraticCurveTo(5.4, -1.2 - g, 6.6 + g * 1.6, 0);
    c.quadraticCurveTo(5.4, 1.2 + g, 3.0, 1.5 + g);
    c.lineTo(-5.0 - g, 1.5 + g);
    c.fill();
    for (const s of [-1, 1]) poly(c, [-2.0 + g, s * 1.2, -4.6, s * (3.1 + g), -6.2 - g, s * (3.1 + g), -5.2 - g, s * 1.0], col);
  };
  const flame = (c, f, g, col, m = 1) => poly(c, [-5.0, (-1.4 - g) * m, -8.2 - f * 0.8, (-0.9 - g) * m, -10.6 - f * 1.6 - g * 1.6 + (1 - m) * 4, 0, -8.2 - f * 0.8, (0.9 + g) * m, -5.0, (1.4 + g) * m], col);
  return {
    tracer: headed(18, 2, [0.7, 0.96], (c, f) => {
      const tail = (g, col, m = 1) => poly(c, [-3.8, (-1.0 - g) * m, -8.0 - f * 1.8 - g * 2, 0, -3.8, (1.0 + g) * m], col);
      tail(E, K);
      shell(c, E, K);
      tail(0, '#ff7a30');
      tail(0, '#ffe0a0', 0.5);
      shell(c, 0, '#8e1a16');
      c.save(); shell(c, 0, '#8e1a16'); c.clip();
      // (hotter towards the nose, in slanting steps; lit along the top)
      for (const [x, col] of [[-2.8, '#c22a1e'], [-1.2, '#ee4a2c'], [1.0, '#ff8a48'], [2.6, '#ffd090'], [3.5, '#fffaf0']]) poly(c, [x + 0.7, -2, 7, -2, 7, 2, x - 0.5, 2, x + 0.5, 0], col);
      poly(c, [-3.6, -0.9, 0.4, -1.5, 2.8, -1.1, 0.4, -0.75, -3.6, -0.4], '#ffb49a');
      c.restore();
    }, (c) => { shell(c, H, WOLF_COLOR.tracer); poly(c, [-3.8, -1.6, -10.0, 0, -3.8, 1.6], WOLF_COLOR.tracer); }),
    rail: headed(30, 2, [0.76, 0.98], (c, f) => {
      const needle = (g, col, m = 1) => poly(c, [7.4 + g * 2.2, 0, 2.6, (-1.55 - g) * m, -1.6, (-1.7 - g) * m, -10.0 - g * 2, 0, -1.6, (1.7 + g) * m, 2.6, (1.55 + g) * m], col);
      // (light left hanging in its wake, breaking up)
      for (const [x, l, w] of [[-12.4 - f, 1.8, 0.55]]) { poly(c, [x - l - E, 0, x, -w - E, x + l + E, 0, x, w + E], K); poly(c, [x - l, 0, x, -w, x + l, 0, x, w], '#8ed0f8'); }
      needle(E, K);
      needle(0, '#4a9ada');
      needle(0, '#aee0fc', 0.66);
      needle(0, '#ffffff', 0.34);
    }, (c) => { poly(c, [9.0, 0, 3, -2.4, -2, -2.5, -12.5, 0, -2, 2.5, 3, 2.4], WOLF_COLOR.rail); }, 0.45),
    slag: headed(14, 2, [0.8, 0.86], (c, f) => {
      // (a lopsided gob, wobbling; two drips left behind it)
      const R = f ? [3.2, 2.7, 2.5, 2.7, 2.9, 3.4, 2.7, 2.4, 2.6] : [2.9, 2.9, 2.7, 2.4, 3.3, 2.8, 2.9, 2.7, 2.5];
      const gob = (g, col, m = 1, dx = 0, dy = 0) => {
        const P = R.map((r, i) => { const a = (i / R.length) * TAU; return [dx + Math.cos(a) * (r * m + g), dy + Math.sin(a) * (r * m + g) * 0.94]; });
        c.fillStyle = col;
        c.beginPath();
        P.forEach(([x, y], i) => { const [u, w] = P[(i + 1) % P.length]; if (!i) c.moveTo((P[P.length - 1][0] + x) / 2, (P[P.length - 1][1] + y) / 2); c.quadraticCurveTo(x, y, (x + u) / 2, (y + w) / 2); });
        c.fill();
      };
      const drips = [[-4.5 - f * 0.6, 0.7, 0.85]];
      for (const [x, y, q] of drips) disc(c, x, y, q + E, K);
      disc(c, 0, 0, 2.25, K);
      gob(E + 0.1, K);
      for (const [x, y, q] of drips) { disc(c, x, y, q, '#d83c18'); disc(c, x + q * 0.25, y - q * 0.2, q * 0.5, '#ffb850'); }
      gob(0.1, '#7c1a12');
      gob(0, '#e2441a', 0.86, 0.2, -0.1);
      gob(0, '#ff9430', 0.62, 0.45, -0.25);
      gob(0, '#fff0b8', 0.32, 0.8, -0.5);
      // (scraps of crust riding on it)
      poly(c, [-1.9, -0.9, -0.7, -1.9, -0.1, -1.4, -1.2, -0.4], '#3a1512');
      poly(c, [-0.2, 1.1, 1.3, 0.9, 1.0, 1.7, -0.2, 2.0], '#3a1512');
    }, (c) => { oval(c, 0, 0, 3.55, 3.4, WOLF_COLOR.slag); }),
    flak: spun(12, 4, [0.8, 0.8], (c, i) => {
      // (cast iron cut into blocks, fire showing in the cuts, a lit fuse)
      const lit = i % 2;
      const fuse = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(1.3, -2.0); c.quadraticCurveTo(2.2, -3.4, 3.3, -3.1); c.stroke(); };
      fuse(1.3, K);
      disc(c, 0, 0, 2.8 + E, K);
      disc(c, 0, 0, 2.8, '#2a303e');
      disc(c, -0.35, -0.4, 2.3, '#566074');
      disc(c, -0.75, -0.85, 1.45, '#93a0b4');
      c.save();
      c.beginPath(); c.arc(0, 0, 2.8, 0, TAU); c.clip();
      for (const [w, col] of [[1.05, '#161a24'], [0.55, lit ? '#ffd070' : '#f07a24']]) {
        c.strokeStyle = col; c.lineWidth = w;
        c.beginPath();
        c.ellipse(0, 0.2, 3.4, 0.9, -0.25, 0, TAU / 2);
        c.moveTo(-1.6, -2.6); c.quadraticCurveTo(-0.2, 0, -1.0, 2.9);
        c.moveTo(1.2, -2.8); c.quadraticCurveTo(2.0, 0, 1.0, 2.9);
        c.stroke();
      }
      c.restore();
      fuse(0.6, '#e8c898');
      const m = lit ? 1.7 : 1.1;
      poly(c, Array.from({ length: 8 }, (_, q) => { const a = (q * TAU) / 8 + i * 0.4, d = (q % 2 ? 0.5 : 1.2) * m + E * 0.6; return [3.5 + Math.cos(a) * d, -3.1 + Math.sin(a) * d]; }).flat(), K);
      poly(c, Array.from({ length: 8 }, (_, q) => { const a = (q * TAU) / 8 + i * 0.4, d = (q % 2 ? 0.5 : 1.2) * m; return [3.5 + Math.cos(a) * d, -3.1 + Math.sin(a) * d]; }).flat(), lit ? '#fff0b0' : '#ff9a30');
    }, (c) => disc(c, 0, 0, 2.8 + H, WOLF_COLOR.flak)),
    shard: spun(12, 6, [0.8, 0.8], (c, i) => {
      c.rotate((i / 6) * TAU);
      disc(c, 0, 0, 2.25, K);
      c.scale(0.86, 0.86);
      plate(c, E, K);
      plate(c, 0, '#ff7a30'); // (the tear, still hot)
      c.save();
      plate(c, 0, '#ff7a30');
      c.clip();
      c.translate(-0.55, -0.75);
      plate(c, -0.05, '#ffd088');
      c.translate(-0.3, -0.45);
      plate(c, -0.15, '#3a4252');
      c.translate(-0.2, -0.6);
      plate(c, -0.4, '#8894a8');
      c.restore();
      poly(c, [-2.7, 0.2, -1.9, -1.5, -0.9, -0.9, -1.6, 0.6], '#ffb046'); // (a scrap of its orange paint)
    }, (c, i) => { c.rotate((i / 6) * TAU); c.scale(0.86, 0.86); plate(c, H, WOLF_COLOR.shard); }),
    slug: headed(14, 1, [0.72, 0.8], (c) => {
      disc(c, 0, 0, 2.2, K);
      dart(c, E, K);
      dart(c, 0, '#9a5e16');
      c.save();
      dart(c, 0, '#9a5e16');
      c.clip();
      c.fillStyle = '#f0b03c'; c.fillRect(-6, -4, 12, 4); // (its lit side)
      poly(c, [4.2, -0.25, 1.8, -1.45, -2.4, -2.45, -1.9, -1.5, 1.4, -0.4], '#ffe498');
      c.fillStyle = '#5a3208'; c.fillRect(-3.8, -1.2, 0.6, 2.4);
      poly(c, [5.2, 0, 2.3, -1.6, 2.7, 0], '#f2f6fa'); // (a steel tip)
      poly(c, [5.2, 0, 2.3, 1.6, 2.7, 0], '#8794a6');
      c.restore();
    }, (c) => { dart(c, H, WOLF_COLOR.slug); }),
    ice: spun(14, 6, [0.76, 0.76], (c, i) => {
      c.rotate((i / 6) * (TAU / 4));
      disc(c, 0, 0, 2.3, K);
      crystal(c, E, K);
      crystal(c, 0, '#2f76b8');
      // (each point cut in two: a lit side and a dark one)
      [4.8, 3.5, 4.4, 3.7].forEach((r, q) => { const a = (q * TAU) / 4; poly(c, [Math.cos(a) * r, Math.sin(a) * r, 0, 0, Math.cos(a - 0.62) * 2.1, Math.sin(a - 0.62) * 2.1], q < 2 ? '#a4dafa' : '#6ab6ec'); });
      crystal(c, 0, '#e8f8ff', 0.44);
      disc(c, 0, 0, 0.7, '#ffffff');
    }, (c, i) => { c.rotate((i / 6) * (TAU / 4)); crystal(c, H * 0.9, WOLF_COLOR.ice); }),
    rocket: headed(24, 2, [0.78, 0.86], (c, f) => {
      flame(c, f, E, K);
      body(c, E, K);
      flame(c, f, 0, '#f0641e');
      flame(c, f, 0, '#ffb850', 0.7);
      flame(c, f, 0, '#fff4d0', 0.4);
      body(c, 0, '#4a5466');
      c.fillStyle = '#c4ced8'; c.fillRect(-4.8, -1.3, 7.8, 0.8);
      c.fillStyle = '#7e8a9c'; c.fillRect(-4.8, -0.5, 7.8, 0.8);
      c.fillStyle = K; c.fillRect(-1.9, -1.5, 2.6, 3);
      c.fillStyle = '#ffa63c'; c.fillRect(-1.6, -1.5, 2.0, 3);
      c.fillStyle = '#c8641a'; c.fillRect(-1.6, 0.4, 2.0, 1.1);
      c.fillStyle = K; c.fillRect(2.6, -1.5, 0.4, 3);
      poly(c, [3.0, -1.45, 5.0, -1.15, 6.5, 0, 5.0, 1.15, 3.0, 1.45], '#c8281a');
      poly(c, [3.0, -1.2, 4.9, -0.9, 6.0, -0.1, 3.0, -0.1], '#ff6a48');
    }, (c, f) => { body(c, H * 0.8, WOLF_COLOR.rocket); flame(c, f, H * 0.9, WOLF_COLOR.rocket); }),
  };
}

// ---- "about to fire" ----
// Each Wolf's own flash, at its weapon, three pictures (small, then two big
// ones it blinks between), a dark edge round each so it shows by day.
const flare = (c, x, y, pts, col, core, g = E) => {
  // pts: [angle, how far] round it, a thin waist between
  const n = pts.length;
  const star = (m, out, cl) => poly(c, pts.flatMap(([a, r], i) => {
    const b = a + (((pts[(i + 1) % n][0] - a + TAU) % TAU) || TAU) / 2;
    return [x + Math.cos(a) * (r * m + out * 1.8), y + Math.sin(a) * (r * m + out * 1.8), x + Math.cos(b) * (1.35 * m + out), y + Math.sin(b) * (1.35 * m + out)];
  }), cl);
  star(1, g, K);
  star(1, 0, col);
  star(0.55, 0, core);
};
const round = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => [turn + (i * TAU) / n, Array.isArray(r) ? r[i % r.length] : r]);
function warnings(k) {
  const pic = (size, paint) => () => frames(k, size, 3, (c, i) => paint(c, [0.6, 1, 0.9][i], i));
  return {
    // a red star between its fangs
    wolfDart: pic(18, (c, m, i) => flare(c, 0, 0, round(8, [6.4 * m, 3.0 * m], i === 2 ? 0.39 : 0), '#ff4a30', '#fff0d0')),
    // light running down the gun into its muzzle, a ring closing on it
    needleWing: pic(26, (c, m, i) => {
      const r = [5.6, 4.0, 2.6][i];
      for (const [w, col] of [[1.5, K], [0.75, '#5eb2ee']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
      flare(c, 0, 0, [[0, 8.5 * m], [Math.PI / 2, 3.4 * m], [Math.PI, 10.5 * m], [Math.PI * 1.5, 3.4 * m]], '#6cc0f8', '#ffffff');
    }),
    // its engine roaring up behind it (it's about to dash)
    wakeHunter: pic(34, (c, m, i) => {
      const L = (13 + (i === 2 ? -1.6 : 0)) * m;
      const jet = (g, col, q) => { c.fillStyle = col; c.beginPath(); c.moveTo(-0.6, (-1.5 - g) * q); c.quadraticCurveTo(L * 0.3, (-3.1 - g) * q, L * (0.4 + q * 0.6) + g * 3, 0); c.quadraticCurveTo(L * 0.3, (3.1 + g) * q, -0.6, (1.5 + g) * q); c.fill(); };
      jet(E, K, 1); jet(0, '#f0641e', 1); jet(0, '#ffb850', 0.7); jet(0, '#fff6d8', 0.42);
    }),
    // an amber light on the bomb it's about to drop, arrows under it
    crestBomber: pic(26, (c, m, i) => {
      flare(c, 0, 0, round(8, [5.2 * m, 2.7 * m], i === 2 ? 0.39 : 0), '#ffa030', '#fff4d0');
      for (const q of [0, 1]) for (const [g, col] of [[E, K], [0, q === (i & 1) ? '#ffe08a' : '#f08a28']]) { const y = 6.4 + q * 2.6; poly(c, [-2.5 - g, y - 1.2 - g, 0, y + 0.5 - g * 0.4, 2.5 + g, y - 1.2 - g, 2.5 + g, y + 0.1 + g * 0.6, 0, y + 1.9 + g * 1.2, -2.5 - g, y + 0.1 + g * 0.6], col); }
    }),
    // molten metal spitting out of its open jaws
    wolfHound: pic(22, (c, m, i) => {
      for (const [a, d, r] of [[3.0, 6.0, 1.1], [2.45, 5.0, 0.8], [3.55, 5.4, 0.7], [2.75, 8.2, 0.7], [3.3, 8.6, 0.55], [2.0, 4.2, 0.6]]) {
        const w = d * m * (i === 2 ? 0.86 : 1), x = Math.cos(a) * w, y = Math.sin(a) * w + w * w * 0.03;
        disc(c, x, y, r + E, K); disc(c, x, y, r, '#ff7a28'); disc(c, x - r * 0.25, y - r * 0.25, r * 0.45, '#fff0b8');
      }
      flare(c, 0, 0, round(7, [3.6 * m, 2.6 * m, 3.2 * m], i), '#ff6a20', '#fff2b0');
    }),
    // a spark in every barrel
    flakStar: pic(34, (c, m, i) => { for (let q = 0; q < 8; q++) { const a = (q * TAU) / 8; flare(c, Math.cos(a) * 9.4, Math.sin(a) * 9.4, [[a, 3.9 * m], [a + 1.9, 1.8 * m], [a - 1.9, 1.8 * m]], (q + i) % 2 ? '#ff9a30' : '#ffc85c', '#fff6dc', E * 0.8); } }),
    // brass sparks from both muzzles
    shelfSkiff: pic(20, (c, m, i) => { for (const y of i === 2 ? [0.9, -0.9] : [-0.9, 0.9]) flare(c, y * 0.6, y, [[Math.PI, 6.4 * m], [Math.PI * 0.68, 3.8 * m], [Math.PI * 1.32, 3.8 * m], [Math.PI * 0.4, 2.2 * m], [Math.PI * 1.6, 2.2 * m]], '#f0aa30', '#fff8dc', E * 0.8); }),
    // the charge glowing, needles of sparks spitting up off it
    snowRoller: pic(28, (c, m, i) => {
      const S = [[1.25, 10.5], [1.75, 8.4], [2.15, 11.2], [2.6, 8.0], [0.75, 8.2], [3.0, 10.2], [1.5, 6.8]];
      for (const [g, col, q] of [[E, K, 1], [0, '#ff9a34', 1], [0, '#fff4d0', 0.55]]) S.forEach(([a, d], n) => {
        const b = a + (((n * 3 + i * 2) % 5) - 2) * 0.08, R = d * m * (0.88 + ((n + i) % 3) * 0.07), r0 = 4.2 * m, w = (0.75 * q + g);
        const at = (d1, o) => [Math.cos(b) * d1 - Math.sin(b) * o, -Math.sin(b) * d1 - Math.cos(b) * o];
        poly(c, [...at(r0 - g, 0), ...at(r0 + 1.6, -w), ...at(R * (0.6 + 0.4 * q) + g * 2.4, 0), ...at(r0 + 1.6, w)], col);
      });
    }),
    // fire and smoke starting out of its tubes
    rocketSled: pic(28, (c, m, i) => {
      for (const [x, y, r] of [[-3.4, -5.6, 2.2], [-1.2, -7.2, 2.5], [1.6, -5.4, 2.0], [-5.4, -3.0, 1.5]]) { const s = r * m * (i === 2 ? 1.12 : 1); disc(c, x * m, y * m, s + E, K); disc(c, x * m, y * m, s, '#707886'); disc(c, x * m - s * 0.25, y * m - s * 0.3, s * 0.62, '#b4bcc6'); }
      flare(c, 0, 0, [[-2.02, 7.6 * m], [-1.2, 4.6 * m], [-2.8, 4.6 * m], [0.2, 2.4 * m], [2.2, 2.4 * m]], '#ff7a28', '#fff0c0');
    }),
  };
}

// ---- where it will land ----
// A dashed line, ring or column in red with a dark edge, so it shows on snow
// and sky alike; lit: blinking bright.
const RED = '#e0402a', LIT = '#ffb45c';
export function wolfAim(ctx, x, y, angle, lit, faint = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  for (const [w, col, a] of [[1.25, K, faint ? 0.3 : 0.75], [0.75, lit ? LIT : RED, faint ? 0.6 : 1]]) {
    ctx.globalAlpha = a;
    ctx.fillStyle = col;
    ctx.beginPath();
    const g = w > 1 ? 0.3 : 0;
    for (let d = 4; d < 260; d += 4) ctx.rect(d - g, -w / 2, 2.2 + g * 2, w);
    ctx.fill();
  }
  ctx.restore();
}
export function wolfRing(ctx, x, y, r, ry, lit, turn = 0) {
  ctx.lineCap = 'butt';
  for (const [w, col, g] of [[1.75, K, 0.05], [1, lit ? LIT : RED, 0]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let q = 0; q < 4; q++) { const a = turn + (q * TAU) / 4 + 0.25; ctx.moveTo(x + Math.cos(a - g) * r, y + Math.sin(a - g) * ry); for (let n = 0; n <= 6; n++) { const b = a - g + ((1.07 + g * 2) * n) / 6; ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * ry); } }
    if (ry > r * 0.6) for (let q = 0; q < 4; q++) { const a = (q * TAU) / 4; ctx.moveTo(x + Math.cos(a) * 1.4, y + Math.sin(a) * 1.4); ctx.lineTo(x + Math.cos(a) * (3.4 + g * 6), y + Math.sin(a) * (3.4 + g * 6)); }
    ctx.stroke();
  }
}
// The column a rocket will come down: arrows running down it.
export function wolfColumn(ctx, x, top, bottom, lit, run, power = 1) {
  for (const [g, col, a] of [[0.35, K, 0.55], [0, lit ? LIT : RED, 1]]) {
    ctx.globalAlpha = a * power;
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let y = top + 1 + ((run * 7) % 7); y < bottom - 5; y += 7) {
      ctx.moveTo(x - 2.1 - g, y - g); ctx.lineTo(x, y + 1.5 - g * 0.3); ctx.lineTo(x + 2.1 + g, y - g); ctx.lineTo(x + 2.1 + g, y + 1.1 + g * 0.6); ctx.lineTo(x, y + 2.7 + g * 1.2); ctx.lineTo(x - 2.1 - g, y + 1.1 + g * 0.6);
      ctx.closePath();
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

const cache = new Map();
// { shots, warn } at fineness k, each set painted when first asked for.
export function wolfBullets(k) {
  let a = cache.get(k);
  if (a) return a;
  const lazy = (list) => {
    const o = {};
    for (const [name, paint] of Object.entries(list)) {
      let set = null;
      Object.defineProperty(o, name, { enumerable: true, get: () => set || (set = paint()) });
    }
    return o;
  };
  a = { shots: lazy(painters(k)), warn: lazy(warnings(k)) };
  cache.set(k, a);
  return a;
}
// Paints them all, a set at a time (a generator: it pauses between sets).
export function* wolfBulletSteps(k) {
  const a = wolfBullets(k);
  for (const list of [a.shots, a.warn]) {
    for (const name of Object.keys(list)) {
      void list[name];
      yield;
    }
  }
}
export const forgetWolfBullets = () => cache.clear();
// One bullet's picture: flying at `angle`, `t` seconds old.
export function wolfShot(k, kind, angle, t) {
  const set = wolfBullets(k).shots[kind];
  const n = WOLF_SPUN[kind];
  if (n) return set[Math.floor(t * (kind === 'flak' ? 12 : 16)) % n];
  const fl = WOLF_FLICKER[kind];
  const h = (Math.round(angle / (TAU / HEADINGS)) + HEADINGS * 2) % HEADINGS;
  return set[h * fl + (Math.floor(t * 18) % fl)];
}
