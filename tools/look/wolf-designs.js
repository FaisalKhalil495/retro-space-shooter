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
  needleWing: { name: 'NEEDLE WING', box: [24, 10], w: 30, h: 24, make: (o, t = 0) => ({ parts: [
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
  wakeHunter: { name: 'WAKE HUNTER', box: [23, 12], w: 30, h: 22, make: (o, t = 0) => ({ parts: [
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
    const wide = Math.min(1, o); // (0 shut, 0.5 half open, 1 wide)
    const jaw = (f) => spin(f, 0.08 + wide * 0.42, 1.4, -0.9);
    return { yaw: 0.22, tilt: 0.16, parts: [
      { f: smin(1.2, ball(1.8, 0.6, 0, 3.4, 2.9, 2.6), limb([-6.0, 0.3, 0], [0, 0.9, 0], 1.05, 2.0)), m: 'iron' },
      { f: blade([[-7.6, 0.5], [-6.2, 1.7], [-2.2, 2.6], [0.8, 4.2], [2.4, 3.2], [-0.6, 1.6], [-4.0, 0.7]], 1.3), m: 'plate' },
      { f: mirror(blade([[0.4, 2.6], [1.4, 7.2], [3.8, 3.0]], 0.7, 1.7)), m: 'plate' },
      { f: mirror(blade([[-2.6, 0.95], [0.6, 2.1], [0.9, 1.2], [-1.2, 0.7]], 0.55, 2.1)), m: 'eye' },
      { g: 'jaw', f: jaw(smin(0.8, limb([-5.0, -1.4, 0], [1.4, -1.0, 0], 0.65, 1.5), ball(1.4, -0.9, 0, 1.7))), m: 'iron' },
      { g: 'jaw', f: jaw(blade([[-6.4, -1.6], [-4.8, -0.9], [1.0, -1.2], [0.4, -2.8], [-4.2, -2.5]], 0.95)), m: 'plate' },
      { f: limb([-4.0, -0.55, 0], [1.2, -0.6, 0], 0.45 + wide * 0.35, 1.1 + wide * 0.3), m: o >= 1 ? 'hot' : 'maw' },
      ...[-6.0, -4.5, -3.1, -1.8].map((x, i) => ({ f: mirror(blade([[x - 0.55, -0.2], [x + 0.55, -0.1], [x + 0.05, i ? -1.35 : -2.2]], 0.4, 0.95)), m: 'tooth' })),
      ...[-5.2, -3.8, -2.4].map((x) => ({ g: 'jaw', f: jaw(mirror(blade([[x - 0.5, -1.3], [x + 0.5, -1.3], [x - 0.05, 0.1]], 0.4, 0.8))), m: 'tooth' })),
      { f: mirror(blade([[3.0, 2.8], [7.6, 4.4], [5.6, 1.6]], 0.6, 1.4)), m: 'haz' },
      { f: mirror(blade([[3.4, -0.4], [8.0, -2.6], [6.0, 0.8]], 0.6, 1.4)), m: 'plate' },
      { f: limb([4.2, 0.4, 0], [6.4, 0.4, 0], 1.9, 1.4), m: 'dark' },
      flame(6.8, 0.4, 0, 1.1, 1.8 + t),
    ], lamps: [[-0.6, 1.5, 2.8, 2.1, '#d8200e', 0.60], [-1.6, -1.0, 1.2, 2.6 + wide * 2.4, '#ff8a3a', 0.6 + wide * 0.4], [7, 0.4, 0.6, 3.5, '#ff8a34', 1]] };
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
  shelfSkiff: { name: 'SHELF SKIFF', box: [22, 8], w: 30, h: 14, gun: [-11.4, 1.2, 0], at: [1, 3], make: (o, t = 0, aim = 0) => { const aimed = (f) => spin(f, -aim, -4.4, 1.2); return { yaw: 0.2, parts: [
    { f: mirror(smin(0.5, limb([-8.6, -2.1, 2.4], [-7.2, -2.95, 2.4], 0.4), limb([-7.2, -2.95, 2.4], [8.8, -2.95, 2.4], 0.6))), m: 'iron' },
    ...[-4.6, 4.4].map((x) => ({ f: mirror(limb([x, -1.4, 1.4], [x + 0.7, -2.8, 2.4], 0.5, 0.42)), m: 'dark' })),
    { f: smin(0.8, box(1.0, -0.9, 0, 7.2, 1.1, 2.3, 0.8), limb([-7.4, -1.6, 0], [0, -0.9, 0], 0.6, 1.4)), m: bands([[3.6, 4.9]]) },
    { f: blade([[-8.0, -1.7], [-5.6, -0.4], [-2.2, 0.1], [0.4, 0.2], [2.0, 2.9], [6.6, 2.8], [8.8, 0.4], [2.0, -0.6]], 1.7), m: bands([[3.6, 4.9]], 'plate') },
    { f: mirror(blade([[0.7, 0.7], [1.9, 2.5], [2.7, 2.4], [2.0, 0.9]], 0.4, 1.7)), m: 'eye' },
    // the turret, its shield, and the guns with their muzzle brakes
    { g: 'guns', f: limb([-3.2, 0.0, 0], [-3.2, 0.9, 0], 1.7, 1.5), m: 'dark' },
    { g: 'guns', f: box(-2.8, 1.3, 0, 1.5, 0.95, 1.9, 0.4), m: 'iron' },
    { g: 'guns', f: aimed(blade([[-4.9, 0.2], [-4.3, 2.6], [-3.6, 2.6], [-3.9, 0.2]], 2.0)), m: 'haz' },
    { g: 'guns', f: aimed(mirror(limb([-10.4, 1.2, 0.95], [-4.0, 1.2, 0.95], 0.42, 0.6))), m: 'steel' },
    { g: 'guns', f: aimed(mirror(box(-10.9, 1.2, 0.95, 0.75, 0.68, 0.62, 0.12))), m: o === 1 ? 'hot' : 'dark' },
    { f: blade([[5.4, 2.6], [8.4, 4.9], [10.2, 4.9], [8.6, 1.4]], 0.55), m: 'plate' },
    { f: limb([7.6, -0.6, 0], [9.8, -0.6, 0], 1.6, 1.35), m: 'dark' },
    flame(10.2, -0.6, 0, 1.0, 1.8 + t),
  ], lamps: [[2, 1.8, 2.4, 1.8, '#d8200e', 0.5], [10.2, -0.6, 0.6, 3.6, '#ff8a34', 1], ...(o === 1 ? [[-10.8, 1.5, 1.8, 3.4, '#ffb050', 1]] : [])] }; } },

  // Snow Roller: it has no gun. It carries a spiked charge in a claw held out
  // in front of its big toothed drum, just off the snow; the charge lights,
  // the claw opens and lets it roll at you. The next ones ride on its back.
  snowRoller: { name: 'SNOW ROLLER', box: [22, 11], w: 38, h: 18, gun: [-12.0, -1.9, 0], at: [-1, 7], make: (o, t = 0, left = 2) => { // (o 3: the claw taking its next charge; left: how many ride on its back)
    const drum = (cx, cy, r, half, n, band) => [
      { f: both(limb([cx, cy, -half - 3], [cx, cy, half + 3], r), box(cx, cy, 0, r + 2, r + 2, half)), m: (x, y, z) => { const a = (Math.atan2(y - cy, x - cx) / TAU) * n + n * 2 - t; const q = Math.hypot(x - cx, y - cy); return q < r * 0.78 && z > half - 0.3 ? 'dark' : a % 1 < 0.45 ? 'snow' : 'iron'; } },
      ...Array.from({ length: n }, (_, i) => ({ f: shift(spin(blade([[-0.24 * r, r * 0.86], [-0.17 * r, r * 1.3], [0.17 * r, r * 1.22], [0.24 * r, r * 0.86]], half * 0.86, 0, 1.2), ((i + t) / n) * TAU), cx, cy), m: 'steel' })),
      { f: ring(cx, cy, half, r * 0.58, band), m: 'haz' },
      { f: limb([cx, cy, half - 0.2], [cx, cy, half + 0.9], r * 0.27, r * 0.23), m: 'steel' },
    ];
    const grip = [0, 0.25, 0.75, 0.45][o]; // how far the claw has opened
    const claw = (f) => spin(f, -grip, -7.4, 2.7);
    return { yaw: 0.1, tilt: 0.22, parts: [
      ...drum(-3.0, -1.6, 3.55, 2.6, 9, 0.36).map((p) => ({ ...p, g: 'drum' })),
      ...drum(8.3, -2.5, 2.65, 2.4, 8, 0.32).map((p) => ({ ...p, g: 'rear' })),
      // the hull, riding high between the drums
      { f: smin(0.8, box(3.6, 0.7, 0, 3.5, 1.7, 2.3, 0.7), box(4.6, 2.0, 0, 4.4, 1.2, 1.9, 0.6)), m: bands([[2.4, 3.6]]) },
      { f: blade([[-2.6, 2.4], [-0.6, 4.0], [3.4, 4.3], [9.8, 3.2], [9.4, 1.6], [2.0, 2.0]], 1.9), m: bands([[2.4, 3.6]], 'plate') },
      { f: mirror(blade([[-1.7, 2.4], [0.7, 3.5], [1.2, 2.6], [0.2, 2.2]], 0.4, 2.1)), m: 'eye' },
      { f: blade([[4.4, 0.9], [5.4, -0.6], [8.9, -3.2], [9.2, -2.0], [6.8, 0.9]], 0.5, 3.4), m: 'plate' },
      // the arm: from the hull, over the drum, down to the claw
      { g: 'arm', f: mirror(limb([1.0, 2.6, 2.6], [-6.4, 4.4, 2.2], 0.75, 0.6)), m: 'steel' },
      { g: 'arm', f: mirror(limb([-6.4, 4.4, 2.2], [-7.4, 2.7, 1.6], 0.62, 0.6)), m: 'haz' },
      { g: 'arm', f: limb([-7.4, 2.7, -1.7], [-7.4, 2.7, 1.9], 0.9), m: 'dark' },
      { g: 'arm', f: mirror(limb([-0.6, 1.4, 2.9], [-4.8, 3.9, 2.7], 0.34, 0.26)), m: 'steel' }, // (its ram)
      // the claw's two hooks, before and behind the charge
      { g: 'arm', f: claw(blade([[-7.2, 3.3], [-12.6, 3.3], [-16.5, 0.2], [-16.4, -2.9], [-15.2, -0.4], [-12.2, 2.1], [-7.2, 2.1]], 0.8, 1.0)), m: 'plate' },
      { g: 'arm', f: blade([[-8.4, 2.6], [-6.9, 2.6], [-7.3, 0.6], [-8.6, -0.4]], 0.7, 1.0), m: 'plate' },
      ...(o === 2 ? [] : o === 3 ? charge(-11.2, 0.4, 0, 2.6, false) : charge(-12.0, -1.9, 0, 3.4, o === 1)),
      // the charges it has left, racked on its back
      ...(left > 0 ? charge(8.0, 4.7, 0, 1.75, false, 0.5) : []), ...(left > 1 ? charge(4.4, 5.3, 0, 1.75, false, 0.1) : []),
      { f: mirror(limb([2.4, 4.2, 1.5], [9.8, 3.7, 1.5], 0.4)), m: 'dark' },
      { f: box(9.9, 1.5, 0, 0.8, 0.9, 1.3, 0.3), m: 'dark' },
      flame(11.0, 1.5, 0, 0.8, 1.3 + t),
    ], lamps: [[-0.2, 3.0, 2.7, 1.8, '#d8200e', 0.5], [11, 1.5, 0.6, 3, '#ff8a34', 1], ...(o === 1 ? [[-12.0, -1.9, 2, 6, '#ffb050', 1]] : [])] };
  } },

  // Rocket Sled: five tubes (one for each rocket of a salvo) pointing steeply up, the way its rockets go,
  // on a cradle; a sloped shield behind them takes the blast off its deck
  rocketSled: { name: 'ROCKET SLED', box: [22, 15], w: 30, h: 24, gun: [-3.6, 7.0, 0], at: [7, 1], make: (o, t = 0, loaded = o === 2 ? 3 : 5) => {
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
      { g: 'tubes', f: up(box(-2.8, 0, 0, 4.3, 1.95, 1.95, 0.35)), m: (x, y) => { const q = along(x, y); return q > -2.6 && q < -1.4 ? 'haz' : 'iron'; } },
      { g: 'tubes', f: up(box(-2.8, -2.0, 0, 3.7, 0.3, 1.5, 0.2)), m: 'plate' },
      ...[[0, 0], [1.08, -1.08], [-1.08, -1.08], [1.08, 1.08], [-1.08, 1.08]].flatMap(([y, z], i) => [
        { g: 'tubes', f: up(cut(limb([-7.6, y, z], [-6.4, y, z], 0.86), limb([-9.4, y, z], [-6.0, y, z], 0.6))), m: 'steel' },
        ...(i < 5 - loaded ? [] : [{ g: 'tubes', f: up(limb([-9.1, y, z], [-7.2, y, z], 0.18, 0.66)), m: o === 1 ? 'hot' : 'eye' }]),
      ]),
      // the blast shield behind the tubes' lower end
      { f: blade([[2.6, -1.9], [5.6, 1.4], [6.5, 1.3], [7.4, -1.9]], 2.2), m: 'plate' },
      { f: limb([8.0, -3.6, 0], [10.0, -3.6, 0], 1.5, 1.2), m: 'dark' },
      flame(10.4, -3.6, 0, 0.95, 1.4 + t),
    ], lamps: [[-5.2, -2.5, 3, 1.8, '#d8200e', 0.5], [10.4, -3.6, 0.6, 3.4, '#ff8a34', 1], ...(o === 1 && loaded ? [[-3.6, 7.6, 1.6, 5, '#ffb050', 1]] : [])] };
  } },
};
// What they let go of: the Bomber's bomb (its fins sprung open once it's
// falling) and the Roller's charge, as big as the boxes that hurt.
WOLVES.wolfBomb = { name: 'BOMB', box: [5, 8], w: 9, h: 12, gun: [0, 0, 0], at: [2.5, 4], make: (o) => ({ yaw: 0.15, tilt: 0.15, parts: [
  { f: smin(0.5, limb([0, 0.9, 0], [0, -1.2, 0], 1.9, 1.8), ball(0, -2.3, 0, 1.35)), m: (x, y) => (y > -0.2 && y < 0.6 ? 'dark' : o ? 'hot' : 'haz') },
  { f: limb([0, 1.4, 0], [0, 3.4, 0], 1.0, 0.8), m: 'dark' },
  { f: mirror(blade([[-0.6, 1.6], [-2.5, 3.6], [-2.4, 4.1], [2.4, 4.1], [2.5, 3.6], [0.6, 1.6]], 0.35, 0)), m: 'steel' },
  { f: spin(box(0, 3.0, 0, 0.3, 1.0, 2.0, 0.1), 0), m: 'steel' },
], lamps: o ? [[0, -1, 2.5, 3.4, '#ffb050', 0.8]] : [] }) };
WOLVES.wolfCharge = { name: 'CHARGE', box: [8, 8], w: 12, h: 12, gun: [0, 0, 0], at: [4, 4], make: (o, t = 0) => ({ yaw: 0.1, tilt: 0.12, parts: charge(0, 0, 0, 3.75, o === 1, 0.3), lamps: o ? [[0, 0, 2, 6, '#ffb050', 0.9]] : [], roll: (t * TAU) / 8 }) };

// ---- the pictures the game loads (bake-wolves-new.mjs) ----
// Each enemy's frames, in the order js/ironwolves.js counts them in:
// [o, t, aim (or charges on its back, or rockets loaded), lean, pivot].
const each = (...lists) => lists.reduce((all, l) => all.flatMap((a) => l.map((b) => [...a, b])), [[]]);
export const LEANS = { wolfDart: [-0.16, 0, 0.16], needleWing: [-0.22, -0.11, 0, 0.11, 0.22], wakeHunter: [-0.3, -0.15, 0, 0.15, 0.3], wolfHound: [-0.14, 0, 0.14] };
export const SKIFF_AIMS = [0, 0.2, 0.4, 0.6];
export const FRAMES = {
  wolfDart: each(LEANS.wolfDart, [0, 1], [0, 1]).map(([a, o, t]) => [o, t, undefined, a, [0, 0]]),
  needleWing: each(LEANS.needleWing, [0, 1], [0, 1]).map(([a, o, t]) => [o, t, undefined, a, [-5, 0]]),
  wakeHunter: each(LEANS.wakeHunter, [[0, 0.5], [1, 0], [1, 1]]).map(([a, [o, t]]) => [o, t, undefined, a, [0, 0]]),
  crestBomber: each([0, 1, 2], [0, 1]).map(([o, t]) => [o, t]),
  wolfHound: each(LEANS.wolfHound, [0, 0.5, 1], [0, 1]).map(([a, o, t]) => [o, t, undefined, a, [0, 0]]),
  flakStar: each([0, 1], [0, 1, 2, 3, 4, 5, 6, 7]).map(([o, t]) => [o, t / 8]),
  shelfSkiff: each(SKIFF_AIMS, [0, 1], [0, 1]).map(([a, o, t]) => [o, t, a]),
  snowRoller: each([[0, 2], [1, 2], [2, 2], [3, 1], [0, 1], [1, 1], [2, 1]], [0, 1, 2, 3]).map(([[o, left], t]) => [o, t / 4, left]),
  rocketSled: each([[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5]], [0, 1]).map(([[o, n], t]) => [o, t, n]),
  wolfBomb: [[0, 0], [1, 0]],
  wolfCharge: each([0, 1], [0, 1, 2, 3]).map(([o, t]) => [o, t / 4]),
};
// What each breaks into: a part of it (by the parts' `g`), or a piece torn
// off along a ragged line, its torn edge still glowing. mid: the piece's
// middle; size: its picture.
const rag = (v) => Math.abs(((v * 0.9) % 1 + 1) % 1 - 0.5) * 0.9;
const torn = (nx, ny, c) => (x, y) => x * nx + y * ny - c + rag(x * ny - y * nx);
export const WRECKS = {
  wolfDart: [{ keep: torn(1, 0, -0.2), mid: [-3.8, 0.2], size: 13 }, { keep: torn(-1, 0, 0.2), mid: [3.4, 0], size: 14 }],
  needleWing: [{ keep: torn(1, 0, -1.6), mid: [-6.6, 0], size: 14 }, { keep: torn(-1, 0, 1.6), mid: [4.2, 1], size: 19 }],
  wakeHunter: [{ keep: torn(0, -1, -2.0), mid: [2.6, 4.6], size: 21 }, { keep: torn(0, 1, -2.0), mid: [2.6, -4.6], size: 21 }, { keep: (x, y) => Math.max(torn(0, 1, 2.0)(x, y), torn(0, -1, 2.0)(x, y)), mid: [-2, 0], size: 21 }],
  crestBomber: [{ o: 2, keep: (x, y) => Math.max(torn(1, 0, 0.4)(x, y), -0.9 - y), mid: [-5.6, 1.8], size: 16 }, { o: 2, keep: (x, y) => Math.max(torn(-1, 0, -0.4)(x, y), -0.9 - y), mid: [5.8, 2.4], size: 16 }],
  wolfHound: [{ g: 'jaw', mid: [-2, -1.6], size: 12 }, { not: 'jaw', mid: [0.4, 1.4], size: 19 }],
  flakStar: [{ keep: (x, y) => Math.hypot(x, y) - 5.2 + rag(Math.atan2(y, x) * 4) * 0.6, mid: [0, 0], size: 13 }, { keep: (x, y) => Math.max(4.6 - x, Math.abs(y) - 1.5), mid: [6.4, 0], size: 7 }],
  shelfSkiff: [{ g: 'guns', mid: [-6.4, 1.2], size: 14 }, { not: 'guns', mid: [0.8, -0.2], size: 23 }],
  snowRoller: [{ g: 'arm', mid: [-7.5, 2], size: 23 }, { g: 'drum', mid: [-3, -1.6], size: 12 }, { g: 'rear', mid: [8.3, -2.5], size: 10 }, { not: 'arm drum rear', o: 2, mid: [4.2, 2.4], size: 19 }],
  rocketSled: [{ g: 'tubes', n: 0, mid: [-1.6, 3.6], size: 16 }, { not: 'tubes', mid: [0.4, -3.9], size: 25 }],
};
export const WRECK_TURNS = 8;
const burnt = (m) => ({ ...m, ramp: m.ramp.map((c, i) => m.ramp[Math.max(0, i - 1)]) });
const CHARRED = { ...Object.fromEntries(Object.entries(IRON).map(([n, m]) => [n, m.lamp ? m : burnt(m)])), eye: IRON.dark, tooth: burnt(IRON.tooth) };
// A frame's sculpture and view (for sculpt).
export function frameOf(id, [o, t, aim, roll = 0, pivot = [0, 0]]) {
  const [a, v] = drawOf(id, o, t, aim);
  return [a, v.roll ? v : { ...v, roll, pivot, mid: pivot }];
}
export function wreckOf(id, i, turn) {
  const q = WRECKS[id][i];
  const [{ parts }, v] = drawOf(id, q.o || 0, 0, q.n);
  const has = (list, p) => list.split(' ').includes(p.g);
  const mine = parts.filter((p) => p.m !== 'fire' && (!q.g || has(q.g, p)) && !(q.not && has(q.not, p)));
  const own = q.keep ? mine.map((p) => ({ f: both(p.f, q.keep), m: (x, y, z) => (q.keep(x, y, z) > -0.3 ? 'maw' : typeof p.m === 'function' ? p.m(x, y, z) : p.m) })) : mine;
  const c = Math.cos(v.yaw);
  return [{ parts: own }, { ...v, w: q.size, h: q.size, mats: CHARRED, roll: turn, pivot: [0, 0], mid: [q.mid[0] * c, q.mid[1] * Math.cos(v.tilt)] }];
}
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
export const drawOf = (id, o = 0, t = 0, aim) => { const W = WOLVES[id]; const { parts, lamps, ...view } = W.make(o, t, aim); return [{ parts, lamps }, { w: W.w, h: W.h, mats: IRON, ...VIEW, ...view }]; };
void flipY;
