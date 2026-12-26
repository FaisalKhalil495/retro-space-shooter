// The Iron Wolves in the new look (level 4's lift, step 2): the nine enemies
// of the White Front sculpted (sculpt.mjs) as black-iron machines, a cold
// white edge along the top of each so they stand out from the pale grey
// city, burning red eyes, orange hazard bands, fire in their engines. Each
// keeps its shape, size and place for its gun.
// make(open, t): open 0 at rest, 1 about to fire (jaws, tubes, muzzles lit),
// 2 just fired; t: 0..1 round whatever turns or flickers.
// Every weapon is drawn for what it really does in the game (wolves.js):
// gun: where on the model its shot leaves; at: that same place in its box, in
// game pixels from the box's top left (where the game starts the shot).
// Nothing of its own may stand in the shot's way.
import { ball, limb, box, ring, blade, smin, cut, both, mirror, flipY, spin, shift } from './sculpt.mjs';
const TAU = Math.PI * 2;
const M = (ramp, more = {}) => ({ ramp, ...more });
export const IRON = {
  iron: M(['#0a0c13', '#141822', '#232a38', '#3a4456', '#606d82', '#a9b6c6'], { gloss: 0.6 }),
  plate: M(['#1a1f2b', '#323b4c', '#566277', '#8693a7', '#bcc7d4', '#f0f5f9'], { gloss: 0.5 }),
  dark: M(['#06070c', '#0e1018', '#1a1e29', '#2a303e', '#444c5e'], { gloss: 0.35 }),
  steel: M(['#2c3342', '#5a667a', '#929fb2', '#ccd6e0', '#ffffff'], { gloss: 0.8 }),
  haz: M(['#6e2f0c', '#b4581a', '#ea8a2c', '#ffb654', '#ffdf9c'], { gloss: 0.3 }),
  snow: M(['#7f95a8', '#b2c4d0', '#dde7ec', '#ffffff']),
  maw: M(['#3a0808', '#7a1810', '#c83a1c'], { lamp: '#ff5a2a' }),
  eye: M(['#c01410', '#ee2614', '#ff4a24', '#ff7a3c'], { lamp: '#ff3a24' }),
  hot: M(['#ff7a2c', '#ffb050', '#ffe09a', '#fffbe8'], { lamp: '#ff9a40' }),
  fire: M(['#e8501c', '#ff8a30', '#ffc866', '#fff4d0'], { lamp: '#ff8a34' }),
  tooth: M(['#8a93a2', '#d2dae2', '#ffffff']),
};
const VIEW = { yaw: 0.28, tilt: 0.3, ink: '#05060b', sun: [-0.25, 0.85, 0.5], rim: '#f4faff', rimAt: [0.1, 1, -0.15], rimMix: 0.7, rimFrom: 0.55 };
const flame = (x, y, z, r, l) => ({ f: smin(0.6, ball(x, y, z, r), limb([x, y, z], [x + l, y, z], r * 0.8, 0.12)), m: 'fire' });
const bands = (list, mat = 'iron') => (x) => (list.some(([a, b]) => x > a && x < b) ? 'haz' : mat);
const both2 = (f) => (x, y, z) => Math.min(f(x, y, z), f(x, -y, z));

// The Snow Roller's charge: a spiked iron ball, glowing once it's armed.
const charge = (x, y, z, r, lit, turn = 0.3) => [
  { f: ball(x, y, z, r * 0.74), m: lit ? 'hot' : 'iron' },
  { f: ring(x, y, z, r * 0.72, r * 0.16), m: 'haz' },
  ...Array.from({ length: 8 }, (_, i) => { const a = turn + (i / 8) * TAU; return { f: limb([x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, z], [x + Math.cos(a) * r * 1.08, y + Math.sin(a) * r * 1.08, z], r * 0.2, 0.06), m: 'steel' }; }),
  { f: ball(x, y, z + r * 0.62, r * 0.3), m: lit ? 'hot' : 'eye' },
];
const bomb = (x, y, z, lit) => [
  { f: smin(0.5, limb([x, y + 0.9, z], [x, y - 1.0, z], 1.35, 1.3), ball(x, y - 1.8, z, 1.0)), m: (q, v) => (v > y - 0.3 && v < y + 0.4 ? 'dark' : lit ? 'hot' : 'haz') },
  { f: box(x, y + 2.2, z, 1.3, 0.55, 1.3, 0.1), m: 'steel' },
];

export const WOLVES = {
  // Twin Dart: two long fangs of armour round a gun, square-cut wings
  wolfDart: { name: 'TWIN DART', box: [16, 9], w: 24, h: 14, make: (o, t = 0) => ({ parts: [
    { f: smin(0.8, box(1.6, 0, 0, 3.6, 1.7, 1.9, 0.9), limb([-3.4, 0, 0], [2, 0, 0], 1.1, 1.9)), m: bands([[2.4, 3.5]]) },
    { f: mirror(both2(blade([[-8.6, 0.85], [-3.4, 3.0], [2.2, 3.1], [2.2, 1.5], [-3.0, 1.3]], 0.95, 1.2))), m: 'plate' },
    { f: limb([-6.6, 0, 0.3], [-1, 0, 0.3], 0.42, 0.7), m: 'dark' },
    { f: ball(-6.4, 0, 0.3, o ? 1.05 : 0.5), m: o === 1 ? 'hot' : 'steel' },
    { f: mirror(blade([[-3.4, 0.5], [0.0, 1.7], [0.4, 0.7], [-1.6, 0.25]], 0.42, 2.0)), m: 'eye' },
    { f: both2(blade([[-0.6, 2.4], [2.4, 5.2], [6.6, 5.2], [5.0, 1.6]], 0.75)), m: (x, y) => (Math.abs(y) > 4.3 ? 'haz' : 'iron') },
    { f: both2(box(5.6, 1.05, 0, 1.5, 0.85, 1.3, 0.25)), m: 'dark' },
    { ...flame(7.4, 1.05, 0, 0.72, 1.6 + t) }, { ...flame(7.4, -1.05, 0, 0.72, 1.9 - t * 0.4) },
  ], lamps: [[-1.6, 0.9, 2.6, 2.0, '#d8200e', 0.5], [7.4, 0, 0.6, 3.6, '#ff8a34', 1], ...(o === 1 ? [[-6.4, 0, 1, 3.6, '#ffb050', 1]] : [])] }) },

  // Needle Wing: a rail gun with a hunter built round it, one tall fin
  needleWing: { name: 'NEEDLE WING', box: [24, 10], w: 30, h: 15, make: (o, t = 0) => ({ parts: [
    { f: both2(box(-6.4, 0.72, 0, 6.2, 0.3, 0.6, 0.1)), m: 'steel' },
    { f: box(-6.2, 0, 0, 5.8, 0.42, 0.4), m: o === 1 ? 'hot' : 'dark' },
    ...[-10.6, -7.4, -4.2].map((x) => ({ f: box(x, 0, 0, 0.5, 1.25, 0.95, 0.2), m: x < -10 ? 'haz' : 'iron' })),
    { f: smin(1.2, ball(4.0, 0, 0, 5.4, 2.2, 2.3), limb([-1.6, 0, 0], [3, 0, 0], 1.2, 1.8)), m: bands([[2.2, 3.4]]) },
    { f: blade([[2.6, 1.4], [6.8, 6.6], [9.2, 6.9], [8.4, 1.2]], 0.75), m: (x, y) => (y > 5.2 ? 'haz' : 'plate') },
    { f: blade([[3.6, -1.6], [6.4, -4.6], [8.0, -4.6], [7.2, -1.2]], 0.6), m: 'plate' },
    { f: mirror(blade([[-0.6, -0.4], [6.4, -2.4], [9.0, -2.2], [5.0, 0.4]], 0.5, 2.2)), m: 'plate' },
    { f: limb([-0.8, 2.3, 0.6], [2.0, 2.5, 0.6], 0.75, 0.85), m: 'dark' },
    { f: ball(-1.0, 2.3, 0.7, 0.5), m: 'eye' },
    { f: mirror(limb([-0.8, 0.5, 1.75], [1.4, 0.95, 2.25], 0.3, 0.22)), m: 'eye' },
    { f: limb([8.2, 0, 0], [10.0, 0, 0], 1.7, 1.3), m: 'dark' },
    flame(10.5, 0, 0, 1.0, 2 + t),
  ], lamps: [[-1.4, 2.3, 1.4, 2.0, '#d8200e', 0.54], [10.5, 0, 0.6, 3.5, '#ff8a34', 1], ...(o === 1 ? [[-6, 0, 1.6, 4, '#ffb050', 0.8], [-10, 0, 1.6, 3, '#ffb050', 0.8]] : [])] }) },

  // Wake Hunter: a beaked hunter slung between two crescent blades
  wakeHunter: { name: 'WAKE HUNTER', box: [23, 12], w: 30, h: 19, make: (o, t = 0) => ({ parts: [
    { f: smin(1, ball(-0.4, 0, 0, 5.0, 2.3, 2.4), limb([-12.0, -0.5, 0], [-3, 0, 0], 0.2, 1.7)), m: bands([[0.2, 1.4]]) },
    { f: both2(blade([[-6.0, 1.2], [-4.4, 4.0], [-0.6, 6.8], [5.0, 8.0], [12.6, 6.2], [6.4, 6.2], [2.0, 4.6], [0.2, 1.4]], 1.1)), m: 'plate' },
    { f: both2(blade([[0.4, 2.2], [2.6, 4.4], [7.0, 5.6], [11.6, 5.95], [6.4, 5.0], [3.4, 2.8]], 0.5, 0.9)), m: o ? 'hot' : 'haz' },
    { f: mirror(blade([[-6.0, -0.15], [-2.6, 1.4], [-2.0, 0.6], [-4.0, -0.2]], 0.45, 1.75)), m: 'eye' },
    { f: both2(blade([[-1.8, 1.2], [1.6, 3.0], [5.2, 2.2], [3.0, 0.9]], 0.6, 1.8)), m: 'iron' },
    { f: limb([3.6, 0, 0], [6.2, 0, 0], 2.0, 1.5), m: 'dark' },
    { f: ring(6.0, 0, 0, 0.1, 1.5), m: 'dark' },
    flame(6.6, 0, 0, 1.25, o ? 5.5 + t : 2 + t),
  ], lamps: [[-4, 0.6, 2.6, 2.2, '#d8200e', 0.54], [7, 0, 0.6, o ? 7 : 4.5, '#ff8a34', 1]] }) },

  // Crest Bomber: a humped vulture carrying its bombs in the open, hanging
  // nose down from a rack under its belly with nothing below them; the middle
  // one lowers, lights and drops
  crestBomber: { name: 'CREST BOMBER', box: [25, 8], w: 31, h: 19, gun: [0, -3.9, 0], at: [12.5, 8], make: (o, t = 0) => ({ parts: [
    { f: smin(1.6, limb([-9.6, 2.2, 0], [-4.2, 1.2, 0], 1.0, 1.7), limb([-4.2, 1.2, 0], [3.4, 1.2, 0], 1.9, 1.9), limb([3.4, 1.2, 0], [8.8, 1.9, 0], 1.7, 1.7)), m: bands([[6.0, 7.1]]) },
    { f: blade([[-12.4, 1.7], [-9.8, 3.4], [-7.6, 3.2], [-8.4, 1.4]], 1.2), m: 'plate' },
    { f: mirror(limb([-11.0, 2.2, 1.0], [-9.2, 2.75, 1.25], 0.3, 0.24)), m: 'eye' },
    { f: blade([[-6.4, 2.3], [-1.4, 4.7], [5.4, 3.9], [3.0, 2.3]], 1.1), m: 'plate' },
    { f: mirror(blade([[-5.4, 0.9], [-1.0, 2.0], [5.0, 1.8], [7.6, 0.4], [1.6, 0.1]], 0.5, 2.1)), m: 'plate' },
    { f: box(0, -0.75, 0, 5.4, 0.45, 1.3, 0.15), m: 'steel' }, // the rack
    ...[-3.9, 3.9].flatMap((x) => bomb(x, -3.7, 0.3, false)),
    ...(o === 2 ? [] : bomb(0, o ? -4.6 : -3.7, 0.3, o === 1)),
    ...(o ? [{ f: limb([0, -0.9, 0.3], [0, o === 2 ? -1.6 : -2.2, 0.3], 0.3), m: 'dark' }] : []),
    { f: limb([8.4, 1.9, 0], [11.0, 1.9, 0], 1.9, 1.55), m: 'dark' },
    { f: blade([[7.2, 3.2], [9.6, 5.4], [11.2, 5.4], [10.4, 3.0]], 0.5), m: 'plate' },
    flame(11.5, 1.9, 0, 1.2, 1.8 + t),
  ], lamps: [[-10, 2.4, 2, 2, '#d8200e', 0.5], ...(o === 1 ? [[0, -3.6, 1.6, 4, '#ffb050', 0.9]] : []), [11.5, 1.9, 0.6, 3.8, '#ff8a34', 1]] }) },

  // Wolf Hound: a wolf's head of iron, its jaw dropping on a molten throat
  wolfHound: { name: 'WOLF HOUND', box: [15, 9], w: 22, h: 16, make: (o, t = 0) => {
    const jaw = (f) => spin(f, 0.08 + (o ? 0.42 : 0), 1.4, -0.9);
    return { yaw: 0.22, tilt: 0.16, parts: [
      { f: smin(1.2, ball(1.8, 0.6, 0, 3.4, 2.9, 2.6), limb([-6.0, 0.3, 0], [0, 0.9, 0], 1.05, 2.0)), m: 'iron' },
      { f: blade([[-7.6, 0.5], [-6.2, 1.7], [-2.2, 2.6], [0.8, 4.2], [2.4, 3.2], [-0.6, 1.6], [-4.0, 0.7]], 1.3), m: 'plate' },
      { f: mirror(blade([[0.4, 2.6], [1.4, 7.2], [3.8, 3.0]], 0.7, 1.7)), m: 'plate' },
      { f: mirror(blade([[-2.6, 0.95], [0.6, 2.1], [0.9, 1.2], [-1.2, 0.7]], 0.55, 2.1)), m: 'eye' },
      { f: jaw(smin(0.8, limb([-5.0, -1.4, 0], [1.4, -1.0, 0], 0.65, 1.5), ball(1.4, -0.9, 0, 1.7))), m: 'iron' },
      { f: jaw(blade([[-6.4, -1.6], [-4.8, -0.9], [1.0, -1.2], [0.4, -2.8], [-4.2, -2.5]], 0.95)), m: 'plate' },
      { f: limb([-4.0, -0.55, 0], [1.2, -0.6, 0], 0.45 + (o ? 0.35 : 0), 1.1 + (o ? 0.3 : 0)), m: o ? 'hot' : 'maw' },
      ...[-6.0, -4.5, -3.1, -1.8].map((x, i) => ({ f: mirror(blade([[x - 0.55, -0.2], [x + 0.55, -0.1], [x + 0.05, i ? -1.35 : -2.2]], 0.4, 0.95)), m: 'tooth' })),
      ...[-5.2, -3.8, -2.4].map((x) => ({ f: jaw(mirror(blade([[x - 0.5, -1.3], [x + 0.5, -1.3], [x - 0.05, 0.1]], 0.4, 0.8))), m: 'tooth' })),
      { f: mirror(blade([[3.0, 2.8], [7.6, 4.4], [5.6, 1.6]], 0.6, 1.4)), m: 'haz' },
      { f: mirror(blade([[3.4, -0.4], [8.0, -2.6], [6.0, 0.8]], 0.6, 1.4)), m: 'plate' },
      { f: limb([4.2, 0.4, 0], [6.4, 0.4, 0], 1.9, 1.4), m: 'dark' },
      flame(6.8, 0.4, 0, 1.1, 1.8 + t),
    ], lamps: [[-0.6, 1.5, 2.8, 2.1, '#d8200e', 0.60], [-1.6, -1.0, 1.2, o ? 5 : 2.6, '#ff8a3a', o ? 1 : 0.6], [7, 0.4, 0.6, 3.5, '#ff8a34', 1]] };
  } },

  // Flak Star: an armoured mine-star, a gun on every corner, one eye
  flakStar: { name: 'FLAK STAR', box: [14, 14], w: 20, h: 20, scale: 0.93, make: (o, t = 0) => ({ yaw: 0, tilt: 0.12, parts: [
    { f: smin(0.4, ball(0, 0, 0, 5.1, 5.1, 2.0), ring(0, 0, 0, 4.4, 1.0)), m: (x, y, z) => { const a = ((Math.atan2(y, x) - t * TAU / 8) / TAU) * 8 + 16.25; const r = Math.hypot(x, y); return r > 3.7 && a % 1 < 0.5 ? 'haz' : 'iron'; } },
    ...Array.from({ length: 8 }, (_, i) => ({ f: spin(limb([4.4, 0, 0], [7.6, 0, 0], 1.15, 0.6), -((i + t) / 8) * TAU), m: 'dark' })),
    ...Array.from({ length: 8 }, (_, i) => ({ f: spin(box(7.6, 0, 0, 0.42, 0.95, 0.8, 0.15), -((i + t) / 8) * TAU), m: o === 1 ? 'hot' : 'steel' })),
    { f: ring(0, 0, 1.6, 2.7, 0.62), m: 'plate' },
    { f: ball(0, 0, 1.5, 2.0, 2.0, 1.1), m: o === 1 ? 'hot' : 'eye' },
    { f: box(0, 0, 2.6, 0.4, 1.5, 0.4, 0.2), m: 'dark' },
  ], lamps: [[0, 0, 3.2, 4.6, o ? '#ffb050' : '#d8200e', 0.9]] }) },

  // Shelf Skiff: a gun sled; its twin guns ride in a turret on the foredeck,
  // well above its runners, with nothing ahead of them
  shelfSkiff: { name: 'SHELF SKIFF', box: [22, 8], w: 30, h: 14, gun: [-11.4, 1.2, 0], at: [1, 3], make: (o, t = 0, aim = 0) => { const aimed = (f) => spin(f, -aim, -2.8, 1.2); return { yaw: 0.2, parts: [
    { f: mirror(smin(0.5, limb([-8.6, -2.1, 2.4], [-7.2, -2.95, 2.4], 0.4), limb([-7.2, -2.95, 2.4], [8.8, -2.95, 2.4], 0.6))), m: 'iron' },
    ...[-4.6, 4.4].map((x) => ({ f: mirror(limb([x, -1.4, 1.4], [x + 0.7, -2.8, 2.4], 0.5, 0.42)), m: 'dark' })),
    { f: smin(0.8, box(1.0, -0.9, 0, 7.2, 1.1, 2.3, 0.8), limb([-7.4, -1.6, 0], [0, -0.9, 0], 0.6, 1.4)), m: bands([[3.6, 4.9]]) },
    { f: blade([[-8.0, -1.7], [-5.6, -0.4], [-2.2, 0.1], [0.4, 0.2], [2.0, 2.9], [6.6, 2.8], [8.8, 0.4], [2.0, -0.6]], 1.7), m: bands([[3.6, 4.9]], 'plate') },
    { f: mirror(blade([[0.7, 0.7], [1.9, 2.5], [2.7, 2.4], [2.0, 0.9]], 0.4, 1.7)), m: 'eye' },
    // the turret, its shield, and the guns with their muzzle brakes
    { f: limb([-3.2, 0.0, 0], [-3.2, 0.9, 0], 1.7, 1.5), m: 'dark' },
    { f: box(-2.8, 1.3, 0, 1.5, 0.95, 1.9, 0.4), m: 'iron' },
    { f: aimed(blade([[-4.9, 0.2], [-4.3, 2.6], [-3.6, 2.6], [-3.9, 0.2]], 2.0)), m: 'haz' },
    { f: aimed(mirror(limb([-10.4, 1.2, 0.95], [-4.0, 1.2, 0.95], 0.42, 0.6))), m: 'steel' },
    { f: aimed(mirror(box(-10.9, 1.2, 0.95, 0.75, 0.68, 0.62, 0.12))), m: o === 1 ? 'hot' : 'dark' },
    { f: blade([[5.4, 2.6], [8.4, 4.9], [10.2, 4.9], [8.6, 1.4]], 0.55), m: 'plate' },
    { f: limb([7.6, -0.6, 0], [9.8, -0.6, 0], 1.6, 1.35), m: 'dark' },
    flame(10.2, -0.6, 0, 1.0, 1.8 + t),
  ], lamps: [[2, 1.8, 2.4, 1.8, '#d8200e', 0.5], [10.2, -0.6, 0.6, 3.6, '#ff8a34', 1], ...(o === 1 ? [[-10.8, 1.5, 1.8, 3.4, '#ffb050', 1]] : [])] }; } },

  // Snow Roller: it has no gun. It carries a spiked charge in a claw held out
  // in front of its big toothed drum, just off the snow; the charge lights,
  // the claw opens and lets it roll at you. The next ones ride on its back.
  snowRoller: { name: 'SNOW ROLLER', box: [22, 11], w: 38, h: 18, gun: [-12.0, -1.9, 0], at: [-1, 7], make: (o, t = 0) => {
    const drum = (cx, cy, r, half, n, band) => [
      { f: both(limb([cx, cy, -half - 3], [cx, cy, half + 3], r), box(cx, cy, 0, r + 2, r + 2, half)), m: (x, y, z) => { const a = (Math.atan2(y - cy, x - cx) / TAU) * n + n * 2 - t; const q = Math.hypot(x - cx, y - cy); return q < r * 0.78 && z > half - 0.3 ? 'dark' : a % 1 < 0.45 ? 'snow' : 'iron'; } },
      ...Array.from({ length: n }, (_, i) => ({ f: shift(spin(blade([[-0.24 * r, r * 0.86], [-0.17 * r, r * 1.3], [0.17 * r, r * 1.22], [0.24 * r, r * 0.86]], half * 0.86, 0, 1.2), ((i + t) / n) * TAU), cx, cy), m: 'steel' })),
      { f: ring(cx, cy, half, r * 0.58, band), m: 'haz' },
      { f: limb([cx, cy, half - 0.2], [cx, cy, half + 0.9], r * 0.27, r * 0.23), m: 'steel' },
    ];
    const grip = o === 2 ? 0.75 : o === 1 ? 0.25 : 0; // how far the claw has opened
    const claw = (f) => spin(f, -grip, -7.4, 2.7);
    return { yaw: 0.1, tilt: 0.22, parts: [
      ...drum(-3.0, -1.6, 3.55, 2.6, 9, 0.36),
      ...drum(8.3, -2.5, 2.65, 2.4, 8, 0.32),
      // the hull, riding high between the drums
      { f: smin(0.8, box(3.6, 0.7, 0, 3.5, 1.7, 2.3, 0.7), box(4.6, 2.0, 0, 4.4, 1.2, 1.9, 0.6)), m: bands([[2.4, 3.6]]) },
      { f: blade([[-2.6, 2.4], [-0.6, 4.0], [3.4, 4.3], [9.8, 3.2], [9.4, 1.6], [2.0, 2.0]], 1.9), m: bands([[2.4, 3.6]], 'plate') },
      { f: mirror(blade([[-1.7, 2.4], [0.7, 3.5], [1.2, 2.6], [0.2, 2.2]], 0.4, 2.1)), m: 'eye' },
      { f: blade([[4.4, 0.9], [5.4, -0.6], [8.9, -3.2], [9.2, -2.0], [6.8, 0.9]], 0.5, 3.4), m: 'plate' },
      // the arm: from the hull, over the drum, down to the claw
      { f: mirror(limb([1.0, 2.6, 2.6], [-6.4, 4.4, 2.2], 0.75, 0.6)), m: 'steel' },
      { f: mirror(limb([-6.4, 4.4, 2.2], [-7.4, 2.7, 1.6], 0.62, 0.6)), m: 'haz' },
      { f: limb([-7.4, 2.7, -1.7], [-7.4, 2.7, 1.9], 0.9), m: 'dark' },
      { f: mirror(limb([-0.6, 1.4, 2.9], [-4.8, 3.9, 2.7], 0.34, 0.26)), m: 'steel' }, // (its ram)
      // the claw's two hooks, before and behind the charge
      { f: claw(blade([[-7.2, 3.3], [-12.6, 3.3], [-16.5, 0.2], [-16.4, -2.9], [-15.2, -0.4], [-12.2, 2.1], [-7.2, 2.1]], 0.8, 1.0)), m: 'plate' },
      { f: blade([[-8.4, 2.6], [-6.9, 2.6], [-7.3, 0.6], [-8.6, -0.4]], 0.7, 1.0), m: 'plate' },
      ...(o === 2 ? [] : charge(-12.0, -1.9, 0, 3.4, o === 1)),
      // the charges it has left, racked on its back
      ...charge(4.4, 5.3, 0, 1.75, false, 0.1), ...charge(8.0, 4.7, 0, 1.75, false, 0.5),
      { f: mirror(limb([2.4, 4.2, 1.5], [9.8, 3.7, 1.5], 0.4)), m: 'dark' },
      { f: box(9.9, 1.5, 0, 0.8, 0.9, 1.3, 0.3), m: 'dark' },
      flame(11.0, 1.5, 0, 0.8, 1.3 + t),
    ], lamps: [[-0.2, 3.0, 2.7, 1.8, '#d8200e', 0.5], [11, 1.5, 0.6, 3, '#ff8a34', 1], ...(o === 1 ? [[-12.0, -1.9, 2, 6, '#ffb050', 1]] : [])] };
  } },

  // Rocket Sled: four tubes pointing steeply up, the way its rockets go,
  // on a cradle; a sloped shield behind them takes the blast off its deck
  rocketSled: { name: 'ROCKET SLED', box: [22, 15], w: 30, h: 24, gun: [-3.6, 7.0, 0], at: [7, 1], make: (o, t = 0) => {
    const A = -1.12; // (64 degrees up)
    const px = 0.6, py = -0.4;
    const up = (f) => spin(f, A, px, py);
    const along = (x, y) => (x - px) * Math.cos(A) + (y - py) * Math.sin(A);
    return { yaw: 0.2, parts: [
      { f: mirror(smin(0.5, limb([-10.4, -5.2, 2.6], [-8.6, -6.4, 2.6], 0.45), limb([-8.6, -6.4, 2.6], [9.0, -6.4, 2.6], 0.65))), m: 'iron' },
      ...[-5, 5.4].map((x) => ({ f: mirror(limb([x, -4.0, 1.6], [x + 0.7, -6.2, 2.6], 0.55, 0.45)), m: 'dark' })),
      { f: smin(0.8, box(0.8, -3.6, 0, 7.6, 1.3, 2.4, 0.8), limb([-9.0, -4.2, 0], [0, -3.6, 0], 0.7, 1.6)), m: bands([[-3.4, -2.2]]) },
      { f: blade([[-9.6, -4.3], [-6.4, -2.5], [-4.0, -1.5], [-1.6, -1.9], [8.4, -2.0], [9.4, -3.2], [2.0, -3.4], [-4.4, -3.6]], 1.9), m: bands([[-3.4, -2.2]], 'plate') },
      { f: mirror(blade([[-7.2, -3.3], [-4.6, -1.9], [-4.0, -2.6], [-5.2, -3.3]], 0.4, 2.0)), m: 'eye' },
      // the cradle and the tubes, their mouths open to the sky
      { f: mirror(blade([[-1.8, -2.2], [-0.6, 0.6], [0.8, 0.8], [3.0, -2.2]], 0.45, 2.5)), m: 'haz' },
      { f: up(box(-2.8, 0, 0, 4.3, 1.95, 1.95, 0.35)), m: (x, y) => { const q = along(x, y); return q > -2.6 && q < -1.4 ? 'haz' : 'iron'; } },
      { f: up(box(-2.8, -2.0, 0, 3.7, 0.3, 1.5, 0.2)), m: 'plate' },
      ...[[0.95, 0.95], [-0.95, 0.95], [0.95, -0.95], [-0.95, -0.95]].flatMap(([y, z]) => [
        { f: up(cut(limb([-7.6, y, z], [-6.4, y, z], 0.98), limb([-9.4, y, z], [-6.0, y, z], 0.66))), m: 'steel' },
        ...(o === 2 && y < 0 ? [] : [{ f: up(limb([-9.2, y, z], [-7.2, y, z], 0.2, 0.72)), m: o === 1 ? 'hot' : 'eye' }]),
      ]),
      // the blast shield behind the tubes' lower end
      { f: blade([[2.6, -1.9], [5.6, 1.4], [6.5, 1.3], [7.4, -1.9]], 2.2), m: 'plate' },
      { f: limb([8.0, -3.6, 0], [10.0, -3.6, 0], 1.5, 1.2), m: 'dark' },
      flame(10.4, -3.6, 0, 0.95, 1.4 + t),
    ], lamps: [[-5.2, -2.5, 3, 1.8, '#d8200e', 0.5], [10.4, -3.6, 0.6, 3.4, '#ff8a34', 1], ...(o === 1 ? [[-3.6, 7.6, 1.6, 5, '#ffb050', 1]] : [])] };
  } },
};
// The rest already fire from the right place: a gun, a mouth or a nose with
// nothing ahead of it (gun and at as above).
Object.assign(WOLVES.wolfDart, { gun: [-6.6, 0, 0.3], at: [1, 4.5] });
Object.assign(WOLVES.needleWing, { gun: [-12.4, 0, 0], at: [1, 5] });
Object.assign(WOLVES.wakeHunter, { gun: [-11.6, -0.5, 0], at: [1, 6] });
Object.assign(WOLVES.wolfHound, { gun: [-5.4, -1.0, 0], at: [1, 5.5] });
Object.assign(WOLVES.flakStar, { gun: [0, 0, 0], at: [7, 7] });
// Where a design's picture goes, from its enemy's top left corner: its gun
// where the game's shot starts (ground machines: their feet on the snow).
export function placeOf(id, picBottom = null) {
  const W = WOLVES[id];
  const v = { ...VIEW, ...W.make(0, 0) };
  const [x, y, z] = W.gun, c = Math.cos(v.yaw), q = -Math.sin(v.yaw), s = v.scale || 1;
  const x1 = x * c - z * q, z1 = x * q + z * c, y1 = y * Math.cos(v.tilt) - z1 * Math.sin(v.tilt);
  const gx = W.w / 2 + x1 * s, gy = W.h / 2 - y1 * s;
  return [W.at[0] - gx, picBottom === null ? W.at[1] - gy : W.box[1] - picBottom, gy];
}
export const drawOf = (id, o = 0, t = 0, aim = 0) => { const W = WOLVES[id]; const { parts, lamps, ...view } = W.make(o, t, aim); return [{ parts, lamps }, { w: W.w, h: W.h, mats: IRON, ...VIEW, ...view }]; };
void flipY;
