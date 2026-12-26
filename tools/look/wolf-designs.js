// The Iron Wolves in the new look (level 4's lift, step 2): the nine enemies
// of the White Front sculpted (sculpt.mjs) as black-iron machines, a cold
// white edge along the top of each so they stand out from the pale grey
// city, burning red eyes, orange hazard bands, fire in their engines. Each
// keeps its shape, size and place for its gun.
// make(open, t): open 0 at rest, 1 about to fire (jaws, tubes, muzzles lit);
// t: 0..1 round whatever turns or flickers.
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

export const WOLVES = {
  // Twin Dart: two long fangs of armour round a gun, square-cut wings
  wolfDart: { name: 'TWIN DART', box: [16, 9], w: 24, h: 14, make: (o, t = 0) => ({ parts: [
    { f: smin(0.8, box(1.6, 0, 0, 3.6, 1.7, 1.9, 0.9), limb([-3.4, 0, 0], [2, 0, 0], 1.1, 1.9)), m: bands([[2.4, 3.5]]) },
    { f: mirror(both2(blade([[-8.6, 0.85], [-3.4, 3.0], [2.2, 3.1], [2.2, 1.5], [-3.0, 1.3]], 0.95, 1.2))), m: 'plate' },
    { f: limb([-6.6, 0, 0.3], [-1, 0, 0.3], 0.42, 0.7), m: 'dark' },
    { f: ball(-6.4, 0, 0.3, o ? 1.05 : 0.5), m: o ? 'hot' : 'steel' },
    { f: mirror(blade([[-3.4, 0.5], [0.0, 1.7], [0.4, 0.7], [-1.6, 0.25]], 0.42, 2.0)), m: 'eye' },
    { f: both2(blade([[-0.6, 2.4], [2.4, 5.2], [6.6, 5.2], [5.0, 1.6]], 0.75)), m: (x, y) => (Math.abs(y) > 4.3 ? 'haz' : 'iron') },
    { f: both2(box(5.6, 1.05, 0, 1.5, 0.85, 1.3, 0.25)), m: 'dark' },
    { ...flame(7.4, 1.05, 0, 0.72, 1.6 + t) }, { ...flame(7.4, -1.05, 0, 0.72, 1.9 - t * 0.4) },
  ], lamps: [[-1.6, 0.9, 2.6, 2.0, '#d8200e', 0.5], [7.4, 0, 0.6, 3.6, '#ff8a34', 1], ...(o ? [[-6.4, 0, 1, 3.6, '#ffb050', 1]] : [])] }) },

  // Needle Wing: a rail gun with a hunter built round it, one tall fin
  needleWing: { name: 'NEEDLE WING', box: [24, 10], w: 30, h: 15, make: (o, t = 0) => ({ parts: [
    { f: both2(box(-6.4, 0.72, 0, 6.2, 0.3, 0.6, 0.1)), m: 'steel' },
    { f: box(-6.2, 0, 0, 5.8, 0.42, 0.4), m: o ? 'hot' : 'dark' },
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
  ], lamps: [[-1.4, 2.3, 1.4, 2.0, '#d8200e', 0.54], [10.5, 0, 0.6, 3.5, '#ff8a34', 1], ...(o ? [[-6, 0, 1.6, 4, '#ffb050', 0.8], [-10, 0, 1.6, 3, '#ffb050', 0.8]] : [])] }) },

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

  // Crest Bomber: a humped vulture, its bomb bay lit from inside
  crestBomber: { name: 'CREST BOMBER', box: [25, 8], w: 31, h: 14, make: (o, t = 0) => ({ parts: [
    { f: smin(1.6, limb([-9.6, 2.2, 0], [-4.2, 0.9, 0], 1.0, 1.7), limb([-4.2, 0.9, 0], [3.4, 0.9, 0], 1.9, 1.9), limb([3.4, 0.9, 0], [8.8, 1.9, 0], 1.7, 1.7)), m: bands([[6.0, 7.1]]) },
    { f: blade([[-12.4, 1.7], [-9.8, 3.4], [-7.6, 3.2], [-8.4, 1.4]], 1.2), m: 'plate' },
    { f: mirror(limb([-11.0, 2.2, 1.0], [-9.2, 2.75, 1.25], 0.3, 0.24)), m: 'eye' },
    { f: blade([[-6.4, 2.0], [-1.4, 4.4], [5.4, 3.6], [3.0, 2.0]], 1.1), m: 'plate' },
    { f: mirror(blade([[-5.4, 0.4], [-1.0, 1.7], [5.0, 1.5], [7.6, 0.2], [1.6, -0.5]], 0.5, 2.1)), m: 'plate' },
    { f: cut(box(0, -2.2, 0, 3.4, 1.7, 1.8, 0.4), box(0, -2.4, 2, 2.6, 1.05, 1.4)), m: 'iron' },
    { f: box(0, -2.3, 0.4, 2.6, 1.0, 0.3), m: o ? 'hot' : 'maw' },
    ...[-1.6, 0, 1.6].map((x) => ({ f: limb([x, -1.5, 1.2], [x, o ? -3.9 : -3.1, 1.2], 0.62, 0.35), m: 'haz' })),
    { f: limb([8.4, 1.9, 0], [11.0, 1.9, 0], 1.9, 1.55), m: 'dark' },
    { f: blade([[7.2, 3.2], [9.6, 5.4], [11.2, 5.4], [10.4, 3.0]], 0.5), m: 'plate' },
    flame(11.5, 1.9, 0, 1.2, 1.8 + t),
  ], lamps: [[-10, 2.4, 2, 2.0, '#d8200e', 0.54], [0, -2.2, 1.9, o ? 4.6 : 3, o ? '#ffb050' : '#ff5a2a', 0.8], [11.5, 1.9, 0.6, 3.8, '#ff8a34', 1]] }) },

  // Wolf Hound: a wolf's head of iron, its jaw dropping on a molten throat
  wolfHound: { name: 'WOLF HOUND', box: [15, 9], w: 22, h: 16, make: (o, t = 0) => {
    const jaw = (f) => spin(f, 0.08 + o * 0.42, 1.4, -0.9);
    return { yaw: 0.22, tilt: 0.16, parts: [
      { f: smin(1.2, ball(1.8, 0.6, 0, 3.4, 2.9, 2.6), limb([-6.0, 0.3, 0], [0, 0.9, 0], 1.05, 2.0)), m: 'iron' },
      { f: blade([[-7.6, 0.5], [-6.2, 1.7], [-2.2, 2.6], [0.8, 4.2], [2.4, 3.2], [-0.6, 1.6], [-4.0, 0.7]], 1.3), m: 'plate' },
      { f: mirror(blade([[0.4, 2.6], [1.4, 7.2], [3.8, 3.0]], 0.7, 1.7)), m: 'plate' },
      { f: mirror(blade([[-2.6, 0.95], [0.6, 2.1], [0.9, 1.2], [-1.2, 0.7]], 0.55, 2.1)), m: 'eye' },
      { f: jaw(smin(0.8, limb([-5.0, -1.4, 0], [1.4, -1.0, 0], 0.65, 1.5), ball(1.4, -0.9, 0, 1.7))), m: 'iron' },
      { f: jaw(blade([[-6.4, -1.6], [-4.8, -0.9], [1.0, -1.2], [0.4, -2.8], [-4.2, -2.5]], 0.95)), m: 'plate' },
      { f: limb([-4.0, -0.55, 0], [1.2, -0.6, 0], 0.45 + o * 0.35, 1.1 + o * 0.3), m: o ? 'hot' : 'maw' },
      ...[-6.0, -4.5, -3.1, -1.8].map((x, i) => ({ f: mirror(blade([[x - 0.55, -0.2], [x + 0.55, -0.1], [x + 0.05, i ? -1.35 : -2.2]], 0.4, 0.95)), m: 'tooth' })),
      ...[-5.2, -3.8, -2.4].map((x) => ({ f: jaw(mirror(blade([[x - 0.5, -1.3], [x + 0.5, -1.3], [x - 0.05, 0.1]], 0.4, 0.8))), m: 'tooth' })),
      { f: mirror(blade([[3.0, 2.8], [7.6, 4.4], [5.6, 1.6]], 0.6, 1.4)), m: 'haz' },
      { f: mirror(blade([[3.4, -0.4], [8.0, -2.6], [6.0, 0.8]], 0.6, 1.4)), m: 'plate' },
      { f: limb([4.2, 0.4, 0], [6.4, 0.4, 0], 1.9, 1.4), m: 'dark' },
      flame(6.8, 0.4, 0, 1.1, 1.8 + t),
    ], lamps: [[-0.6, 1.5, 2.8, 2.1, '#d8200e', 0.60], [-1.6, -1.0, 1.2, 2.6 + o * 2.4, '#ff8a3a', 0.6 + o * 0.4], [7, 0.4, 0.6, 3.5, '#ff8a34', 1]] };
  } },

  // Flak Star: an armoured mine-star, a gun on every corner, one eye
  flakStar: { name: 'FLAK STAR', box: [14, 14], w: 20, h: 20, scale: 0.93, make: (o, t = 0) => ({ yaw: 0, tilt: 0.12, parts: [
    { f: smin(0.4, ball(0, 0, 0, 5.1, 5.1, 2.0), ring(0, 0, 0, 4.4, 1.0)), m: (x, y, z) => { const a = ((Math.atan2(y, x) - t * TAU / 8) / TAU) * 8 + 16.25; const r = Math.hypot(x, y); return r > 3.7 && a % 1 < 0.5 ? 'haz' : 'iron'; } },
    ...Array.from({ length: 8 }, (_, i) => ({ f: spin(limb([4.4, 0, 0], [7.6, 0, 0], 1.15, 0.6), -((i + t) / 8) * TAU), m: 'dark' })),
    ...Array.from({ length: 8 }, (_, i) => ({ f: spin(box(7.6, 0, 0, 0.42, 0.95, 0.8, 0.15), -((i + t) / 8) * TAU), m: o ? 'hot' : 'steel' })),
    { f: ring(0, 0, 1.6, 2.7, 0.62), m: 'plate' },
    { f: ball(0, 0, 1.5, 2.0, 2.0, 1.1), m: o ? 'hot' : 'eye' },
    { f: box(0, 0, 2.6, 0.4, 1.5, 0.4, 0.2), m: 'dark' },
  ], lamps: [[0, 0, 3.2, 4.6, o ? '#ffb050' : '#d8200e', 0.9]] }) },

  // Shelf Skiff: a raked gun-sled on two long runners
  shelfSkiff: { name: 'SHELF SKIFF', box: [22, 8], w: 28, h: 13, make: (o, t = 0) => ({ parts: [
    { f: mirror(smin(0.5, limb([-9.6, -2.2, 2.4], [-7.6, -3.5, 2.4], 0.42), limb([-7.6, -3.5, 2.4], [8.6, -3.5, 2.4], 0.6))), m: 'iron' },
    ...[-4.4, 4.2].map((x) => ({ f: mirror(limb([x, -0.8, 1.4], [x + 0.9, -3.3, 2.4], 0.5, 0.42)), m: 'dark' })),
    { f: smin(1, ball(0.6, 0.2, 0, 7.4, 2.2, 2.6), box(1.2, -0.2, 0, 6.0, 1.3, 2.2, 0.8)), m: bands([[1.4, 2.8]]) },
    { f: blade([[-8.6, -0.5], [-4.6, 1.6], [-1.0, 3.5], [5.6, 3.1], [8.4, 1.2], [2.0, 1.4], [-3.6, 0.2]], 1.6), m: bands([[1.4, 2.8]], 'plate') },
    { f: mirror(limb([-4.2, 0.85, 2.0], [-1.4, 1.7, 2.15], 0.34, 0.3)), m: 'eye' },
    { f: mirror(limb([-11.4, -0.1, 1.3], [-4.4, -0.1, 1.3], 0.55, 0.85)), m: 'dark' },
    { f: mirror(box(-11.4, -0.1, 1.3, 0.6, 0.8, 0.8, 0.15)), m: o ? 'hot' : 'steel' },
    { f: blade([[4.6, 2.4], [8.6, 5.2], [10.4, 5.2], [8.6, 1.6]], 0.55), m: 'haz' },
    { f: limb([7.2, 0.2, 0], [9.6, 0.2, 0], 1.8, 1.5), m: 'dark' },
    flame(10.0, 0.2, 0, 1.15, 1.8 + t),
  ], lamps: [[-2.8, 1.3, 2.9, 2.1, '#d8200e', 0.54], [10, 0.2, 0.6, 3.6, '#ff8a34', 1], ...(o ? [[-10.4, -0.4, 2.2, 3.2, '#ffb050', 1]] : [])] }) },

  // Snow Roller: a great toothed drum in front and a smaller one behind
  // (both crusted with snow, both turning), an armoured engine between them
  snowRoller: { name: 'SNOW ROLLER', box: [22, 11], w: 30, h: 17, make: (o, t = 0) => {
    const drum = (cx, cy, r, half, n, band) => [
      { f: both(limb([cx, cy, -half - 3], [cx, cy, half + 3], r), box(cx, cy, 0, r + 2, r + 2, half)), m: (x, y, z) => { const a = (Math.atan2(y - cy, x - cx) / TAU) * n + n * 2 - t; const q = Math.hypot(x - cx, y - cy); return q < r * 0.78 && z > half - 0.3 ? 'dark' : a % 1 < 0.45 ? 'snow' : 'iron'; } },
      ...Array.from({ length: n }, (_, i) => ({ f: shift(spin(blade([[-0.24 * r, r * 0.86], [-0.17 * r, r * 1.32], [0.17 * r, r * 1.24], [0.24 * r, r * 0.86]], half * 0.86, 0, 1.2), ((i + t) / n) * TAU), cx, cy), m: 'steel' })),
      { f: ring(cx, cy, half, r * 0.58, band), m: 'haz' },
      { f: limb([cx, cy, half - 0.2], [cx, cy, half + 0.9], r * 0.27, r * 0.23), m: 'steel' },
    ];
    return { yaw: 0.1, parts: [
      ...drum(-5.9, -0.8, 4.1, 2.8, 9, 0.4),
      ...drum(8.2, -2.55, 2.75, 2.5, 8, 0.34),
      { f: blade([[-7.0, -1.6], [-6.7, 0.1], [0.4, 2.4], [1.6, -0.6]], 0.6, 3.8), m: 'plate' },
      { f: blade([[4.0, 0.9], [5.0, -0.6], [8.8, -3.2], [9.1, -2.0], [6.4, 0.9]], 0.5, 3.5), m: 'plate' },
      { f: smin(0.8, box(2.4, -0.2, 0, 3.7, 2.1, 2.5, 0.7), box(3.2, 1.6, 0, 3.4, 1.4, 2.0, 0.6)), m: bands([[3.0, 4.2]]) },
      { f: blade([[-2.2, 1.5], [0.4, 3.6], [5.2, 4.0], [9.8, 2.9], [9.4, 1.4], [2.0, 1.6]], 1.9), m: bands([[3.0, 4.2]], 'plate') },
      { f: mirror(blade([[-1.2, 1.5], [1.8, 2.9], [2.1, 2.0], [0.4, 1.4]], 0.4, 2.2)), m: 'eye' },
      { f: limb([-5.6, 5.3, 0.2], [2.4, 4.6, 0.2], 0.62, 0.95), m: 'iron' },
      { f: box(-5.8, 5.3, 0.2, 0.7, 0.85, 0.7, 0.2), m: o ? 'hot' : 'steel' },
      { f: box(3.0, 4.3, 0.2, 1.5, 0.9, 1.1, 0.3), m: 'iron' },
      { f: box(9.8, 1.7, 0, 0.8, 0.9, 1.3, 0.3), m: 'dark' },
      flame(10.9, 1.7, 0, 0.8, 1.3 + t),
    ], lamps: [[0.6, 2.2, 2.8, 1.8, '#d8200e', 0.5], [10.9, 1.7, 0.6, 3, '#ff8a34', 1], ...(o ? [[-5.8, 5.3, 1.4, 3.6, '#ffb050', 1]] : [])] };
  } },

  // Rocket Sled: four tubes raised over a low armoured sled
  rocketSled: { name: 'ROCKET SLED', box: [22, 15], w: 28, h: 21, make: (o, t = 0) => {
    const up = (f) => spin(f, -0.72, 2.4, -0.6);
    return { parts: [
      { f: mirror(smin(0.5, limb([-10.2, -4.6, 2.6], [-8.0, -6.4, 2.6], 0.45), limb([-8.0, -6.4, 2.6], [9.0, -6.4, 2.6], 0.65))), m: 'iron' },
      ...[-5, 4.6].map((x) => ({ f: mirror(limb([x, -3.4, 1.6], [x + 0.8, -6.2, 2.6], 0.55, 0.45)), m: 'dark' })),
      { f: smin(1, ball(0.2, -2.8, 0, 8.6, 2.0, 2.8), box(1.0, -3.2, 0, 7.2, 1.3, 2.4, 0.8)), m: bands([[5.0, 6.4]]) },
      { f: blade([[-9.6, -3.2], [-5.4, -1.6], [-1.4, -0.9], [7.6, -0.7], [9.6, -2.2], [2.0, -1.9], [-4.4, -2.6]], 1.9), m: bands([[5.0, 6.4]], 'plate') },
      { f: mirror(limb([-6.2, -2.5, 2.1], [-3.4, -1.75, 2.35], 0.36, 0.3)), m: 'eye' },
      { f: limb([2.4, -1.4, 0], [2.4, 0.2, 0], 1.5, 1.2), m: 'dark' },
      { f: up(box(-1.0, -0.2, 0, 5.2, 2.2, 2.1, 0.35)), m: (x, y) => { const q = (x - 2.4) * Math.cos(0.72) - (y + 0.6) * Math.sin(0.72); return q > -2.2 && q < -0.9 ? 'haz' : 'iron'; } },
      { f: up(box(-1.0, 2.05, 0, 4.7, 0.3, 1.7, 0.2)), m: 'plate' },
      ...[[1.0, 1.0], [-1.3, 1.0], [1.0, -1.0], [-1.3, -1.0]].flatMap(([y, z]) => [{ f: up(limb([-6.5, y, z], [-5.0, y, z], 0.95)), m: 'steel' }, { f: up(ball(-7.2, y, z, 0.78)), m: o ? 'hot' : 'eye' }]),
      { f: limb([8.4, -3.0, 0], [10.2, -3.0, 0], 1.5, 1.2), m: 'dark' },
      flame(10.6, -3.0, 0, 0.95, 1.4 + t),
    ], lamps: [[-4.8, -2.0, 3, 2.2, '#d8200e', 0.54], [10.6, -3, 0.6, 3.4, '#ff8a34', 1], [-3.6, 5.4, 1.4, o ? 6 : 3, o ? '#ffb050' : '#d8200e', o ? 1 : 0.5]] };
  } },
};
export const drawOf = (id, o = 0, t = 0) => { const W = WOLVES[id]; const { parts, lamps, ...view } = W.make(o, t); return [{ parts, lamps }, { w: W.w, h: W.h, mats: IRON, ...VIEW, ...view }]; };
void flipY;
