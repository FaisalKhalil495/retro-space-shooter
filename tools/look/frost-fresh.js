// Fresh ideas for Frostring's enemies (after the owner turned down four sets
// built on the old sprites: "They all suck. You don't need to copy the
// original"): four new directions, four enemies each, no old shape copied.
//   1  Shatterborn:  splinters of black glass held together by a burning core
//   2  The Abyss:    predators of the deep that swim the ring
//   3  War Masks:    floating bronze idols with fire behind their eyes
//   4  Night Talons: sleek black-and-orange hunters, all claws and engines
import { ball, limb, box, ring, blade, smin, cut, mirror, flipY, spin, shift } from './sculpt.mjs';
const TAU = Math.PI * 2;
const M = (ramp, more = {}) => ({ ramp, ...more });
const FIRE = M(['#ff7a2c', '#ffa64a', '#ffd48a', '#fff2d0'], { lamp: '#ff8a3a' });
const EMBER = M(['#e0481c', '#ff7a2c', '#ffb45a', '#ffe2a4'], { lamp: '#ff7030' });
const RED = M(['#b01c1c', '#e8402c', '#ff8a5a', '#ffd8b4'], { lamp: '#ff4030' });

// =========================================================== 1 SHATTERBORN
const GLASS = {
  glass: M(['#100c1c', '#1e1830', '#322a4a', '#51486e', '#8a82a8', '#d2cce4'], { gloss: 0.75 }),
  dark: M(['#0a0812', '#151022', '#241d36', '#3a3050'], { gloss: 0.5 }),
  core: FIRE,
};
const shatter = {
  mats: GLASS,
  list: [
    ['SPLINTER', 17, 13, () => ({ yaw: -0.3, tilt: 0.25, parts: [
      { f: ball(0.6, 0, 0, 1.5), m: 'core' },
      { f: blade([[-7.4, -0.5], [-1.2, 1.5], [-0.6, 0.2], [-1.4, -1.6]], 1.3), m: 'glass' },
      { f: blade([[-2.2, 2.2], [0.4, 1.9], [6.6, 5.4], [2.4, 4.6]], 1.0, 0.4), m: 'glass' },
      { f: blade([[-2.4, -2.4], [0.4, -2.0], [5.6, -4.8], [1.6, -4.4]], 1.0, 0.4), m: 'glass' },
      { f: blade([[2.6, 0.9], [7.4, 0.5], [2.8, -0.9]], 0.8), m: 'dark' },
    ], lamps: [[0.6, 0, 0.6, 5.5, '#ff8a3a', 1]] })],
    ['MAW', 25, 21, () => ({ yaw: -0.3, tilt: 0.25, parts: [
      { f: ball(0.6, 0, 0, 2.7), m: 'core' },
      { f: blade([[-10.6, 2.6], [-6.6, 1.5], [-3.4, 2.5], [-1.2, 2.2], [1.4, 4.0], [0.4, 7.2], [-4.6, 6.6]], 2.4, 0.8), m: 'glass' },
      { f: blade([[-10.0, -3.0], [-6.2, -1.7], [-3.4, -2.6], [-1.2, -2.3], [1.4, -4.0], [0.2, -7.0], [-4.6, -6.4]], 2.4, 0.8), m: 'glass' },
      { f: blade([[2.2, 3.8], [4.2, 2.2], [10.8, 8.8], [4.6, 7.0]], 1.5, 0.2), m: 'glass' },
      { f: blade([[2.2, -3.8], [4.2, -2.2], [10.2, -8.4], [4.6, -6.8]], 1.5, 0.2), m: 'glass' },
      { f: blade([[4.4, 1.5], [11.4, 0.4], [4.6, -1.5]], 1.4), m: 'dark' },
      { f: blade([[-5.0, 1.0], [-3.8, 1.4], [-3.0, 0.2]], 0.7, 1.4), m: 'dark' }, { f: blade([[-5.0, -1.2], [-3.8, -1.6], [-3.0, -0.3]], 0.7, 1.4), m: 'dark' },
    ], lamps: [[0.4, 0, 0.8, 8.5, '#ff8a3a', 1]] })],
    ['PINWHEEL', 19, 19, () => ({ yaw: 0, tilt: 0.12, parts: [
      { f: ball(0, 0, 0, 2.0), m: 'core' },
      ...Array.from({ length: 6 }, (_, i) => ({ f: spin(blade([[-1.0, 2.8], [1.2, 2.6], [3.4, 5.2], [3.0, 8.6], [0.2, 5.8]], 1.0), (i / 6) * TAU + 0.2), m: i % 2 ? 'glass' : 'dark' })),
    ], lamps: [[0, 0, 1.2, 6.5, '#ff8a3a', 1]] })],
    ['NEEDLE', 30, 11, () => ({ yaw: -0.3, tilt: 0.25, parts: [
      { f: ball(4.4, 0, 0, 1.6), m: 'core' }, { f: box(-3.4, 0, 0, 6.8, 0.22, 0.3), m: 'core' },
      { f: blade([[-13.6, 0.35], [1.6, 0.6], [4.0, 2.4], [1.0, 2.5]], 0.9), m: 'glass' },
      { f: blade([[-12.6, -0.35], [1.6, -0.6], [4.0, -2.4], [1.0, -2.5]], 0.9), m: 'glass' },
      { f: blade([[5.0, 2.2], [6.6, 1.0], [13.4, 4.6], [8.6, 4.4]], 0.9), m: 'glass' }, { f: blade([[5.0, -2.2], [6.6, -1.0], [13.4, -4.6], [8.6, -4.4]], 0.9), m: 'glass' },
      { f: blade([[7.0, 0.6], [11.0, 0], [7.0, -0.6]], 0.6), m: 'dark' },
    ], lamps: [[4.4, 0, 0.8, 5, '#ff8a3a', 1], [-3, 0, 0.6, 3, '#ff8a3a', 0.7]] })],
  ],
};

// ============================================================= 2 THE ABYSS
const SEA = {
  skin: M(['#2a0f1c', '#54182a', '#8c2c36', '#c04c42', '#e88460', '#ffc89a'], { gloss: 0.45 }),
  belly: M(['#5a2c2c', '#96584a', '#d0957a', '#f2cba8', '#ffeed8']),
  dark: M(['#160a16', '#2c1426', '#4a2238', '#72384c', '#a05c64'], { gloss: 0.4 }),
  tooth: M(['#8a7468', '#cdb8a2', '#f6ead4', '#ffffff']),
  mouth: M(['#1a040a', '#3a0a12', '#64141c']),
  shell: M(['#4a2416', '#8a4a28', '#c88248', '#eebc80', '#ffeac4'], { gloss: 0.4 }),
  band: M(['#2a0c14', '#5a1a22', '#902f30', '#c25642', '#e88c68'], { gloss: 0.4 }),
  eye: M(['#ffb43c', '#ffd878', '#fff4c8'], { lamp: '#ffb040' }), pupil: M(['#0a0408', '#1a0a10']),
  lure: FIRE,
};
const eyeAt = (x, y, z, r) => [{ f: ball(x, y, z, r), m: 'eye' }, { f: ball(x - r * 0.4, y - r * 0.1, z + r * 0.72, r * 0.2, r * 0.7, r * 0.4), m: 'pupil' },
  { f: limb([x - r * 1.5, y + r * 0.35, z + r * 0.35], [x + r * 1.3, y + r * 1.15, z + r * 0.2], r * 0.5, r * 0.62), m: 'dark' }];
const abyss = {
  mats: SEA,
  list: [
    ['GULPER', 21, 17, () => {
      const teeth = [];
      for (let i = 0; i < 6; i++) { const t = i / 5; teeth.push({ f: limb([-6.2 + t * 4.4, 1.6 - t * 0.9, 1.0 + t * 1.6], [-6.0 + t * 4.4, -1.2 - t * 0.5, 1.0 + t * 1.6], 0.5, 0.05), m: 'tooth' }, { f: limb([-7.0 + t * 4.8, -3.2 + t * 1.0, 1.0 + t * 1.7], [-6.7 + t * 4.8, -0.2 + t * 0.1, 1.0 + t * 1.6], 0.55, 0.05), m: 'tooth' }); }
      return { parts: [
        { f: cut(smin(1.6, ball(0, 0.4, 0, 5.6, 4.6, 4.0), ball(4.4, 0.2, 0, 3.6, 2.4, 2.0), ball(-3.4, 1.9, 0, 3.6, 2.2, 2.8)), blade([[-12, 1.5], [-1.0, 0.0], [-12, -3.0]], 9, 0, 9)), m: (x, y) => (y < -1.6 ? 'belly' : y > 2.4 && Math.sin(x * 2.2) > 0.3 ? 'dark' : 'skin') },
        { f: smin(1, limb([-7.6, -3.4, 0], [-1.0, -2.8, 0], 1.0, 1.8), limb([-6.8, -3.4, 1.6], [-1.0, -2.6, 2.4], 0.7, 1.2)), m: 'belly' },
        { f: ball(-2.0, -0.8, 0, 3.4, 1.9, 2.4), m: 'mouth' }, ...teeth, ...eyeAt(-2.6, 2.7, 2.2, 1.05),
        { f: blade([[7.0, 0.6], [11.0, 5.0], [9.6, 0.2], [10.6, -4.2], [7.0, -0.6]], 0.45), m: 'skin' },
        { f: blade([[-1.0, 4.4], [2.8, 7.6], [2.6, 5.8], [5.2, 6.0], [4.4, 2.4]], 0.4), m: 'dark' },
        { f: blade([[0.4, -1.4], [4.4, -4.0], [3.4, -1.2], [2.0, 0.0]], 0.35, 4.0), m: 'skin' },
        { f: smin(0.4, limb([-2.6, 4.2, 0], [-5.4, 7.0, 0], 0.3, 0.22), limb([-5.4, 7.0, 0], [-8.4, 6.0, 0], 0.22, 0.16)), m: 'dark' }, { f: ball(-8.8, 5.4, 0, 0.95), m: 'lure' },
      ], lamps: [[-8.8, 5.0, 0.6, 6, '#ffa040', 0.8]] };
    }],
    ['WAR NAUTILUS', 25, 21, () => {
      // a coiled shell, banded, and what lives in it
      const coil = []; const N = 60, g = 0.2, SX = 3.0, SY = 1.4;
      const mid = (i) => { const a = i * g; const r = 0.3 * Math.exp(a * 0.245); return [a, r]; };
      for (let i = 0; i <= N; i++) { const [a, r] = mid(i); const A = -a + (N * g) - 2.35; coil.push(ball(SX + Math.cos(A) * r * 0.92, SY + Math.sin(A) * r * 0.92, 0, r * 0.6, r * 0.6, r * 0.52)); }
      const arms = []; for (let i = 0; i < 6; i++) { const y0 = -2.0 - i * 0.55, s = i % 2 ? 1 : -1, z = (i % 3) * 1.1 - 0.2; const p = [[-3.0, y0, z], [-6.2, y0 - 0.6 + s * 0.5, z + 0.5], [-9.0, y0 - 1.6 + s * 0.3 + i * 0.25, z + 0.3], [-11.2, y0 - 0.6 + s * 0.9 + i * 0.2, z]]; arms.push({ f: smin(0.7, limb(p[0], p[1], 0.95, 0.72), limb(p[1], p[2], 0.72, 0.46), limb(p[2], p[3], 0.46, 0.12)), m: i % 2 ? 'skin' : 'belly' }); }
      return { yaw: 0.3, tilt: 0.12, parts: [
        { f: smin(0.12, ...coil), m: (x, y) => { const a = Math.atan2(y - SY, x - SX), r = Math.hypot(x - SX, y - SY); return Math.sin(a * 8 + r * 0.9) > 0.3 && r > 1.6 ? 'band' : 'shell'; } },
        { f: smin(1.2, ball(-2.8, -2.6, 0, 3.2, 2.7, 2.7), ball(-0.4, -3.6, 0, 3.0, 2.2, 2.6)), m: 'skin' }, ...arms, ...eyeAt(-2.8, -1.8, 2.5, 1.35),
        { f: smin(0.8, limb([-4.6, -0.2, 0], [0.6, 1.0, 0], 0.8, 2.0), limb([-3.9, -0.4, 1.4], [0.2, 0.6, 1.6], 0.6, 1.4)), m: (x) => (Math.sin(x * 2.6) > 0.35 ? 'dark' : 'band') },
      ], lamps: [] };
    }],
    ['BELL MOTHER', 19, 23, () => {
      const t = []; for (let i = 0; i < 7; i++) { const x = -4.4 + i * 1.45, z = i % 2 ? 1.8 : -0.8; const w = i % 2 ? 1 : -1; t.push({ f: smin(0.5, limb([x, 0.6, z], [x + 0.9 * w, -3.4, z], 0.55, 0.42), limb([x + 0.9 * w, -3.4, z], [x + 0.6, -6.6, z], 0.42, 0.28), limb([x + 0.6, -6.6, z], [x + 1.8, -9.4 + (i % 3), z], 0.28, 0.06)), m: i % 2 ? 'belly' : 'skin' }); }
      return { yaw: 0.2, tilt: 0.2, parts: [
        { f: cut(ball(0, 1.6, 0, 7.0, 7.4, 6.2), ball(0, -0.8, 0, 6.2, 5.2, 5.4), box(0, -7, 0, 20, 6.6, 20)), m: (x, y, z) => (Math.sin(Math.atan2(z, x) * 9) > 0.55 || y < 0.4 ? 'dark' : 'skin') },
        { f: ball(0, 1.6, 0, 2.6, 2.4, 2.4), m: 'lure' }, ...t, ...eyeAt(-4.6, 3.6, 4.2, 1.0), ...eyeAt(-1.4, 4.0, 5.2, 1.0),
        { f: smin(0.3, ...Array.from({ length: 12 }, (_, i) => ball(Math.cos((i / 12) * TAU) * 6.6, -0.3, Math.sin((i / 12) * TAU) * 5.8, 1.0, 0.75, 1.0))), m: 'belly' },
      ], lamps: [[0, 0.4, 1, 8, '#ff9040', 0.9]] };
    }],
    ['SPEARFISH', 31, 13, () => ({ parts: [
      { f: smin(1.0, ball(1.4, 0, 0, 6.8, 2.5, 1.9), limb([5.0, 0.1, 0], [11.0, 0.4, 0], 1.4, 0.5), ball(-4.2, -0.1, 0, 3.4, 1.7, 1.5)), m: (x, y) => (y < -0.6 ? 'belly' : Math.sin(x * 1.5 + y) > 0.5 && x > -2 ? 'dark' : 'skin') },
      { f: limb([-6.4, 0.2, 0], [-15, 0.5, 0], 0.7, 0.06), m: 'tooth' }, ...eyeAt(-4.4, 0.6, 1.35, 0.72),
      { f: blade([[-3.6, 1.8], [-1.6, 5.8], [0.6, 5.2], [2.4, 5.6], [4.2, 4.0], [6.6, 1.4]], 0.4), m: (x) => (Math.sin(x * 3.4) > 0.2 ? 'dark' : 'skin') },
      { f: blade([[10.0, 0.6], [14.6, 5.4], [12.6, 0.3], [14.4, -4.8], [10.0, -0.2]], 0.45), m: 'skin' },
      { f: blade([[-2.2, -1.2], [2.4, -5.0], [1.6, -1.2]], 0.35, 1.6), m: 'dark' },
      { f: blade([[-5.4, -1.0], [-2.8, -1.6], [-2.6, -0.8]], 0.5, 1.2), m: 'mouth' },
    ], lamps: [] })],
  ],
};

// ============================================================= 3 WAR MASKS
const IDOL = {
  bronze: M(['#2c160c', '#5a3014', '#925420', '#cc8432', '#f2b858', '#ffe8a8'], { gloss: 0.55 }),
  dark: M(['#140c0c', '#2a1814', '#46281c', '#6a402a'], { gloss: 0.3 }),
  red: M(['#380a10', '#701a1c', '#ac3028', '#dc5a40', '#f89a74'], { gloss: 0.35 }),
  bone: M(['#6a5442', '#ab9074', '#e2cca6', '#fff2d8']),
  fire: EMBER,
};
// A mask looking left and a little at us.
const face = (s, { crown = true, jaw = 0 } = {}) => {
  const v = (f) => (x, y, z) => f(x / s, y / s, z / s) * s;
  const P = [
    { f: v(cut(smin(0.8, ball(0.6, 0.6, 0, 3.6, 4.6, 3.8), ball(-0.6, -2.0, 0, 2.6, 2.6, 2.6)), ball(5.6, 0, 0, 4.0, 6, 5), mirror(ball(-2.6, 0.9, 1.9, 1.5, 0.95, 1.25)), box(-3.2, -2.9 - jaw * 0.5, 0, 2.4, 0.65 + jaw, 1.7, 0.3))), m: 'bronze' },
    { f: v(mirror(ball(-1.7, 0.75, 1.75, 1.0, 0.72, 0.9))), m: 'fire' },
    { f: v(box(-1.6, -2.9 - jaw * 0.5, 0, 1.2, 0.6 + jaw, 1.5)), m: 'fire' },
    { f: v(mirror(limb([-3.4, 1.7, 0.6], [-1.4, 2.6, 3.2], 0.75, 0.5))), m: 'bronze' }, // the scowl
    { f: v(smin(0.4, limb([-2.9, 1.6, 0], [-4.2, -0.8, 0], 0.55, 0.85), ball(-4.0, -1.0, 0, 0.9, 0.7, 1.1))), m: 'bronze' }, // the nose
    { f: v(mirror(blade([[-1.0, -0.6], [1.6, -0.2], [1.2, -1.4], [-0.6, -1.7]], 0.35, 3.0, 9))), m: 'red' },
    ...[-1.05, 1.05].map((z) => ({ f: v(limb([-3.0, -2.2, z], [-3.3, -4.2 - jaw, z * 1.1], 0.42, 0.06)), m: 'bone' })),
  ];
  if (crown) P.push({ f: v(mirror(smin(0.3, limb([-0.4, 4.2, 2.0], [-1.6, 6.8, 3.6], 0.95, 0.6), limb([-1.6, 6.8, 3.6], [-4.4, 7.8, 3.8], 0.6, 0.08)))), m: 'bone' });
  return P;
};
const masks = {
  mats: IDOL,
  list: [
    ['HOWLER', 15, 17, () => ({ yaw: 0.75, tilt: 0.12, parts: [...face(1.0).map((p) => ({ ...p, f: shift(p.f, 0.6, -1.0) })), { f: shift(blade([[2.0, 1.6], [7.0, 3.0], [5.4, 0.6], [7.2, -1.2], [2.0, -1.4]], 0.6), 0.6, -0.6), m: 'red' }], lamps: [[-1.4, -0.3, 1.6, 3, '#ff7030', 0.7]] })],
    ['THE TYRANT', 27, 27, () => ({ yaw: 0.72, tilt: 0.12, parts: [...face(1.5, { crown: false, jaw: 1.0 }).map((p) => ({ ...p, f: shift(p.f, 0, 0) })),
      ...[-0.95, -0.45, 0, 0.45, 0.95].map((a, i) => ({ f: ((h) => limb([1.0, 5.6 - Math.abs(a) * 1.4, a * 5.4], [2.0, 5.6 + h, a * 8.4], 1.15, 0.12))(6.4 - Math.abs(a) * 3.0), m: i % 2 ? 'red' : 'bronze' })),
      { f: smin(0.6, box(-1.6, -6.9, 0, 2.7, 1.1, 3.0, 0.8), mirror(limb([-1.0, -6.6, 2.6], [2.6, -3.4, 4.6], 0.9, 1.1))), m: 'bronze' }, ...[-2.2, -0.8, 0.8, 2.2].map((z) => ({ f: limb([-3.7, -6.0, z], [-3.9, -3.9, z], 0.55, 0.06), m: 'bone' })),
      { f: ball(-3.8, 5.2, 0, 1.5, 1.3, 1.3), m: 'fire' }, { f: mirror(box(1.8, -1.6, 6.6, 1.8, 3.4, 1.3, 0.5)), m: 'red' }, { f: mirror(limb([-1.0, -3.0, 6.9], [-7.4, -3.4, 6.9], 1.0, 0.8)), m: 'dark' }, { f: mirror(ball(-7.6, -3.4, 6.9, 0.75)), m: 'fire' },
    ], lamps: [[-2.2, 1.0, 2.6, 4.5, '#ff7030', 0.8], [-3, -4.6, 0, 5, '#ff7030', 0.8]] })],
    ['SUN FACE', 21, 21, () => ({ yaw: 0.3, tilt: 0.1, parts: [
      ...Array.from({ length: 12 }, (_, i) => ({ f: spin(i % 2 ? blade([[-1.3, 4.8], [1.3, 4.8], [0.9, 7.2], [0, 9.6], [-0.9, 7.2]], 0.8) : blade([[-0.9, 4.8], [0.9, 4.8], [1.4, 6.6], [0.2, 7.8], [-0.4, 6.4]], 0.7), (i / 12) * TAU), m: i % 2 ? 'bronze' : 'red' })),
      { f: cut(ball(0, 0, 0, 5.2, 5.2, 2.6), box(0, 0, -3, 9, 9, 3), ball(-1.9, 1.1, 2.4, 1.25, 0.75, 1.2), ball(1.9, 1.1, 2.4, 1.25, 0.75, 1.2), box(0, -2.2, 2.2, 1.9, 0.75, 1.4, 0.3)), m: 'bronze' },
      { f: ball(-1.9, 1.1, 1.2, 1.1, 0.7, 0.8), m: 'fire' }, { f: ball(1.9, 1.1, 1.2, 1.1, 0.7, 0.8), m: 'fire' }, { f: box(0, -2.2, 0.9, 1.8, 0.65, 0.5), m: 'fire' },
      { f: limb([-3.4, 2.7, 1.7], [-0.6, 1.7, 2.7], 0.42, 0.5), m: 'bronze' }, { f: limb([3.4, 2.7, 1.7], [0.6, 1.7, 2.7], 0.42, 0.5), m: 'bronze' }, { f: limb([0, 1.4, 2.7], [0, -0.7, 3.0], 0.45, 0.75), m: 'bronze' }, { f: ring(0, 0, 0.2, 5.1, 0.55), m: 'dark' },
    ], lamps: [[0, 0, 2.4, 3.6, '#ff7030', 0.5]] })],
    ['LONG FACE', 17, 25, () => ({ yaw: 0.72, tilt: 0.1, parts: [
      { f: cut(smin(0.8, box(0.4, 1, 0, 2.5, 8.4, 2.6, 1.0), ball(-0.6, -6.6, 0, 2.8, 2.6, 2.8)), ball(5.0, 0, 0, 3.0, 14, 5), mirror(ball(-2.6, 3.2, 1.6, 1.3, 1.0, 1.1)), box(-3.0, -5.6, 0, 2.0, 1.5, 1.2, 0.3)), m: (x, y) => (Math.abs(y - 6.6) < 0.5 || Math.abs(y - 8.2) < 0.35 ? 'red' : 'bronze') },
      { f: mirror(ball(-1.7, 3.1, 1.5, 0.85, 0.75, 0.8)), m: 'fire' }, { f: box(-1.6, -5.6, 0, 0.9, 1.4, 1.1), m: 'fire' },
      { f: smin(0.3, limb([-2.4, 3.8, 0], [-3.7, -1.6, 0], 0.6, 0.95)), m: 'bronze' }, { f: mirror(limb([-3.0, 4.3, 0.4], [-1.6, 4.9, 2.8], 0.7, 0.5)), m: 'bronze' },
      { f: mirror(blade([[0.6, 6.0], [3.2, 7.4], [4.6, 1.0], [3.0, -4.6], [0.8, -3.0]], 0.4, 3.2)), m: 'red' }, { f: limb([-2.4, 0, 0], [-2.6, 0.2, 0], 0.1, 0.1), m: 'dark' },
    ], lamps: [[-2.4, 3.0, 1.4, 3, '#ff7030', 0.7], [-3, -5.6, 0, 4, '#ff7030', 0.8]] })],
  ],
};

// ========================================================== 4 NIGHT TALONS
const TALON = {
  hull: M(['#0e0e14', '#1c1d28', '#31333f', '#51545f', '#80838c', '#c4c4c6'], { gloss: 0.5 }),
  dark: M(['#08080c', '#121218', '#1f2029', '#30323e'], { gloss: 0.3 }),
  orange: M(['#4a1a08', '#8c360e', '#cc5a18', '#f08a34', '#ffc07a'], { gloss: 0.35 }),
  glass: M(['#5a0c10', '#a01c1c', '#e8482c', '#ffa07a'], { gloss: 0.8 }),
  jet: FIRE, eye: RED,
};
// A crescent: horns at angles a0 and a1 (0 = towards the right, going up),
// fat in the middle; off: how far the inner circle is moved.
const moon = (cx, cy, R, a0, a1, fat, n = 14, power = 1) => {
  const out = [], inn = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, w = fat * Math.sin(t * Math.PI) ** power; out.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); inn.push([cx + Math.cos(a) * (R - w), cy + Math.sin(a) * (R - w)]); }
  return out.concat(inn.slice(1, -1).reverse());
};
const talons = {
  mats: TALON,
  list: [
    ['CRESCENT', 17, 17, () => ({ yaw: 0.3, tilt: 0.2, parts: [
      { f: blade(moon(-1.4, 0, 7.4, 2.35, -2.35, 4.4), 1.6, 0, 0.55), m: (x, y) => (Math.hypot(x + 1.4, y) < 4.3 && x > -3 ? 'orange' : 'hull') },
      { f: ball(2.4, 0, 0.6, 2.5, 2.1, 2.2), m: 'dark' }, { f: ball(1.0, 0, 1.4, 1.5, 1.3, 1.6), m: 'eye' },
      { f: mirror(limb([4.6, 0, 1.4], [6.6, 0, 1.5], 1.0, 0.8)), m: 'dark' }, { f: mirror(ball(6.9, 0, 1.5, 0.75)), m: 'jet' },
    ], lamps: [[0.4, 0, 2.2, 4, '#ff4030', 0.8], [7.2, 0, 1.5, 3, '#ff8a3a', 0.8]] })],
    ['RIPPER', 27, 23, () => ({ yaw: 0.3, tilt: 0.2, parts: [
      { f: spin(blade(moon(0.5, -7.0, 13.2, 2.62, 0.55, 5.0, 14, 0.8), 1.9, 0, 0.5), -0.3, 10, 0), m: (x, y) => (y < 3.6 - x * 0.32 && x > -8 ? 'orange' : 'hull') },
      { f: flipY(spin(blade(moon(0.5, -7.0, 13.2, 2.62, 0.55, 5.0, 14, 0.8), 1.9, 0, 0.5), -0.3, 10, 0)), m: (x, y) => (-y < 3.6 - x * 0.32 && x > -8 ? 'orange' : 'hull') },
      { f: smin(0.8, ball(1.6, 0, 0, 6.4, 2.3, 2.6), limb([5.0, 0, 0], [9.0, 0, 0], 2.0, 1.4)), m: 'dark' },
      { f: ball(-3.2, 0, 1.0, 2.2, 1.4, 1.9), m: 'eye' }, { f: ball(9.6, 0, 0, 1.4), m: 'jet' },
      ...[0, 1, 2].map((i) => ({ f: limb([0.4 + i * 2, 0.8, 2.3], [0.9 + i * 2, -0.8, 2.3], 0.35, 0.35), m: 'orange' })),
    ], lamps: [[-4.4, 0, 2.6, 5.5, '#ff4030', 0.8], [10, 0, 1, 4, '#ff8a3a', 0.8]] })],
    ['SCYTHE', 21, 21, () => ({ yaw: 0, tilt: 0.1, parts: [
      ...Array.from({ length: 4 }, (_, i) => ({ f: spin(blade(moon(-1.2, 4.2, 5.4, -1.35, 1.75, 2.7, 12, 0.8), 1.1, 0, 0.5), (i / 4) * TAU), m: (x, y) => (Math.hypot(x, y) < 4.6 ? 'orange' : 'hull') })),
      { f: ball(0, 0, 0, 2.7, 2.7, 1.9), m: 'dark' }, { f: ball(0, 0, 1.1, 1.6, 1.6, 1.3), m: 'eye' },
    ], lamps: [[0, 0, 2.4, 5, '#ff4030', 0.7]] })],
    ['FANG', 31, 13, () => ({ yaw: 0.25, tilt: 0.2, parts: [
      { f: blade([[-14.6, -1.4], [-7.0, 1.0], [0.0, 2.6], [5.0, 2.4], [8.4, 0.8], [5.0, -1.2], [-3.0, -0.6]], 1.6, 0, 0.55), m: 'hull' },
      { f: blade(moon(1.6, -4.2, 9.6, 1.75, 0.45, 2.4, 10), 0.8, 0.2), m: 'orange' },
      { f: blade([[-2.0, -0.9], [4.6, -1.4], [7.6, -5.4], [2.4, -3.4]], 0.8, 0.5), m: 'orange' },
      { f: ball(-2.4, 0.7, 0.8, 2.2, 0.75, 1.1), m: 'eye' }, { f: limb([7.0, 0.7, 0], [10.0, 0.7, 0], 1.6, 1.2), m: 'dark' }, { f: ball(10.4, 0.7, 0, 1.1), m: 'jet' },
    ], lamps: [[-3, 0.7, 2.0, 4, '#ff4030', 0.8], [11, 0.8, 0.6, 3.6, '#ff8a3a', 0.8]] })],
  ],
};

export const IDEAS = { 1: { name: 'SHATTERBORN', ...shatter }, 2: { name: 'THE ABYSS', ...abyss }, 3: { name: 'WAR MASKS', ...masks }, 4: { name: 'NIGHT TALONS', ...talons } };
