import { Mesh, rockMesh, renderModel, turn, V } from './model.js?v=0.58.0';
import { buildCorsair, CORSAIR_MAT, CORSAIR_ENGINES, CORSAIR_WING } from './corsair.js?v=0.58.0';
import { DUST, DUST_LOOK, sailSkiff, dustBat, sandGalleon, kiteGlider, harpoonGun, windmill, cliffTurret, dustSkimmer, mortarCrawler, rustRaider } from './rustmodels.js?v=0.58.0';
import { FROST, FROST_LOOK, FROST_WRECKS, drillPod, tunnelGrub, iceCutter, rivetDart, coreDrill, sawDisc, rimeGuard, oreHauler, frostMine, prism, gemBit } from './frostmodels.js?v=0.58.0';
import { crystalShape, IcePicture } from './ice.js?v=0.58.0';
import { newPicture } from './picture.js?v=0.58.0';

// The new look's models (the look sample: your ship and level 1's enemies).
// Each is built in "game pixels" (one unit = one game pixel), nose towards
// +x, y up, z towards the camera; enemies are flipped to face left when
// drawn. Models with moving parts take the part's angle, so each frame of
// an animation is the same model with something turned a little further.

// ---- materials: five shades each, dark to light ----
const INVADER = {
  // the invaders' ships: slate-violet armour, dark machinery, red-lit glass
  hull: ['#211f3a', '#3d3b64', '#62608f', '#9391bd', '#cdcee9'],
  dark: ['#141528', '#272a44', '#3d415e', '#5a5f7e', '#8086a4'],
  mech: ['#12141c', '#262832', '#40434f', '#666974', '#989ba2'],
  glass: ['#2a0d12', '#5c1d20', '#9e3328', '#d9603a', '#f8b074'],
  accent: ['#3a1418', '#6a2222', '#9e2f2f', '#c8553f', '#e8926a'],
  glow: ['#cf5136', '#f2864e', '#ffb46a', '#ffd9a0', '#fff1cf'],
  eye: ['#e3a857', '#f2cf8a', '#f6dcae', '#fff1cf', '#fff8e6'],
  // the manta (a living thing)
  flesh: ['#2c0f18', '#5a1f28', '#8c3436', '#bb564a', '#e09480'],
  wing: ['#210c15', '#4a1a22', '#742a2e', '#a04540', '#c9776a'],
  bone: ['#544540', '#857263', '#b5a18a', '#dccbb0', '#f4e9d2'],
  // cargo pods: plain steel with brass straps
  crate: ['#1a2032', '#333c56', '#566284', '#8792b4', '#c2cbe0'],
  brass: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  window: ['#0b0d18', '#0b0d18', '#0b0d18', '#0b0d18', '#0b0d18'],
  // asteroids
  rock: ['#231b20', '#40312f', '#66503f', '#94775a', '#c4a57c'],
};
// Level 1's light: the amber sun is up and to the right, a little behind.
export const BELT_LIGHT = {
  mats: INVADER,
  light: [0.3, 0.62, 0.72],
  rim: [0.8, 0.5, -0.33],
  rimColor: '#ffcf8a',
  flat: ['glow', 'eye', 'window'],
  ink: '#090a14',
};
const SHIP_LOOK = { ...BELT_LIGHT, mats: CORSAIR_MAT, light: [0.2, 0.66, 0.72], flat: ['glow', 'energy'] };
const ROCK_LOOK = { ...BELT_LIGHT, light: [0.55, 0.7, 0.45], faceted: true, dither: 0.5, floor: 0, base: 0.4, gain: 4.4 };

const TILT = 0.38; // every craft is seen a little from above
// Your ship's tilt in each of its seven bank frames (diving 0 .. climbing 6).
const bankTilt = (i) => TILT + (i - 3) * 0.17;
// Where your ship's engine flames start in bank frame i, from the top-left
// of its box in the game (the frame is drawn pad 4 up and left of it, its
// model centred 0.3 past the middle of the 26 x 19 frame, at scale 0.84).
// (worked out once: the game asks every frame)
const ENGINE_AT = Array.from({ length: 7 }, (_, i) => {
  const t = bankTilt(i);
  return CORSAIR_ENGINES.map(([x, y, z]) => [-4 + 13.3 + x * 0.84, -4 + 9.8 - (y * Math.cos(t) - z * Math.sin(t)) * 0.84, z]);
});
export const playerEngines = (i) => ENGINE_AT[i];
// Any point on your ship (model units) in bank frame i, the same way
// (for effects: the fire on a damaged wing).
export function playerAt(i, [x, y, z]) {
  const t = bankTilt(i);
  return [-4 + 13.3 + x * 0.84, -4 + 9.8 - (y * Math.cos(t) - z * Math.sin(t)) * 0.84];
}

// ---- the models ----
// A pod: a round cockpit with a red-lit canopy, swept fins, a gun under its
// nose and a three-bladed stabiliser spinning behind it.
function pod(spin = 0) {
  const m = new Mesh();
  m.lathe([[-4.2, 1.5, 1.6], [-3.2, 2.7, 2.9], [-0.8, 3.3, 3.6], [1.8, 3.1, 3.3], [3.6, 2.0, 2.2], [4.6, 0.8, 0.9]], 10,
    (r) => (r === 1 ? 'dark' : 'hull'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'));
  // (a red-lit canopy bulging from its front, a visor lamp under it)
  m.ball([1.5, 1.3, 0], 2.9, 'glass', 'canopy', { n: 10, m: 5, squash: [1.15, 0.95, 0.95], to: Math.PI * 0.62 });
  m.box([3.6, -0.5, -1.2], [4.5, 0.1, 1.2], 'glow', 'visor');
  m.lathe([[-1.2, 3.45, 3.75], [-0.4, 3.45, 3.75]], 10, 'accent', 'band', { caps: false });
  for (const s of [-1, 1]) {
    m.plate([-3.4, -0.6, 2.6 * s], [1.2, -0.6, 2.9 * s], [-2.4, -1.6, 6.6 * s], [-4.6, -1.6, 6.6 * s], [0, 0.5, 0], 'hull', 'fin' + s, 'accent');
    m.box([-4.2, -1.9, 5.9 * s], [-2.2, -1.0, 7.0 * s], 'accent', 'tip' + s);
  }
  m.lathe([[1.5, 0.5, 0.5, -3.0], [5.8, 0.42, 0.42, -3.0]], 6, 'mech', 'gun');
  m.lathe([[-5.1, 1.4, 1.4], [-4.1, 1.8, 1.8]], 8, 'mech', 'nozzle', { caps: false });
  m.ball([-4.8, 0, 0], 1.15, 'glow', 'core', { n: 6, m: 3 });
  for (let b = 0; b < 3; b++) {
    const a = spin + (b * Math.PI * 2) / 3;
    const blade = new Mesh().plate([-5.0, 1.7, -0.7], [-4.0, 1.7, 0.7], [-4.2, 5.0, 1.1], [-5.2, 5.0, -0.5], [0.3, 0, 0], 'hull', 'blade' + b, 'accent');
    m.add(blade, (p) => turn(p, 'x', a));
  }
  return m;
}

// A manta: a living thing, all muscle and ribbed wings that beat.
function manta(flap = 0, sway = 0) {
  const m = new Mesh();
  m.lathe([[-3.6, 0.5, 0.6], [-2.2, 1.3, 1.7], [0.2, 1.8, 2.4], [2.6, 1.6, 2.1], [4.2, 1.0, 1.4], [5.0, 0.35, 0.6]], 8, (r, i, up) => (up ? 'flesh' : 'wing'), (r, i, up) => 'body' + (up ? 'u' : 'd'));
  for (const s of [-1, 1]) {
    m.ball([4.0, 0.75, 1.0 * s], 0.62, 'eye', 'eye' + s, { n: 6, m: 3 });
    // A wing in two joints: the outer half beats further than the inner.
    const lift = Math.sin(flap) * 0.55;
    const tipLift = Math.sin(flap - 0.7) * 0.95;
    const hinge = (p, ang, zr) => {
      const q = [p[0], p[1], p[2] - zr * s];
      const t = turn(q, 'x', -ang * s);
      return [t[0], t[1], t[2] + zr * s];
    };
    const r0 = [-2.4, 0.3, 1.8 * s];
    const r1 = [3.2, 0.3, 1.8 * s];
    const m0 = hinge([-3.4, 0.3, 4.6 * s], lift, 1.8);
    const m1 = hinge([1.6, 0.3, 4.8 * s], lift, 1.8);
    const t0 = V.add(m0, V.sub(hinge([-4.6, 0.3, 7.6 * s], tipLift, 4.6), [-3.4, 0.3, 4.6 * s]));
    const t1 = V.add(m1, V.sub(hinge([-1.6, 0.3, 7.9 * s], tipLift, 4.8), [1.6, 0.3, 4.8 * s]));
    m.plate(r0, r1, m1, m0, [0, 0.3, 0], 'wing', 'wingIn' + s, 'flesh');
    m.plate(m0, m1, t1, t0, [0, 0.25, 0], 'wing', 'wingOut' + s, 'flesh');
    // ribs along the wing
    for (const f of [0.2, 0.55, 0.9]) {
      const a = V.mix(r0, r1, f);
      const b = V.mix(m0, m1, f);
      const c = V.mix(t0, t1, f);
      m.plate(V.add(a, [-0.25, 0.3, 0]), V.add(a, [0.25, 0.3, 0]), V.add(b, [0.2, 0.3, 0]), V.add(b, [-0.2, 0.3, 0]), [0, 0.12, 0], 'bone', 'rib' + s + f);
      m.plate(V.add(b, [-0.2, 0.25, 0]), V.add(b, [0.2, 0.25, 0]), V.add(c, [0.15, 0.25, 0]), V.add(c, [-0.15, 0.25, 0]), [0, 0.12, 0], 'bone', 'ribO' + s + f);
    }
  }
  // a whip tail that sways
  let prev = [-3.4, 0, 0];
  for (let i = 1; i <= 4; i++) {
    const next = [-3.4 - i * 1.3, 0, Math.sin(sway + i * 0.9) * 0.45 * i];
    const r = 0.5 - i * 0.09;
    m.plate(V.add(prev, [0, -r, -r]), V.add(prev, [0, -r, r]), V.add(next, [0, -r * 0.8, r * 0.8]), V.add(next, [0, -r * 0.8, -r * 0.8]), [0, r * 2, 0], 'flesh', 'tail' + i);
    prev = next;
  }
  return m;
}

// A dart: a slim hull with a lamp for a nose and four fins that turn as it
// flies (it rolls like a drill).
function dart(roll = 0) {
  const m = new Mesh();
  m.lathe([[-4.6, 0.9, 0.9], [-3.4, 1.5, 1.5], [0.6, 1.45, 1.45], [3.2, 0.95, 0.95], [4.4, 0.45, 0.45]], 8,
    (r, i) => (r === 1 && i % 2 ? 'accent' : r === 2 ? 'dark' : 'hull'), (r, i) => 'b' + r + (r === 1 ? i % 2 : ''));
  m.ball([4.5, 0, 0], 0.62, 'glow', 'nose', { n: 6, m: 3 });
  m.ball([-4.7, 0, 0], 0.8, 'glow', 'core', { n: 6, m: 3 });
  for (let f = 0; f < 4; f++) {
    const a = roll + Math.PI / 4 + (f * Math.PI) / 2;
    const fin = new Mesh().plate([-4.6, 1.2, -0.2], [-1.0, 1.2, -0.2], [-3.2, 3.6, -0.2], [-5.2, 3.6, -0.2], [0, 0, 0.4], 'hull', 'fin' + f, 'accent');
    m.add(fin, (p) => turn(p, 'x', a));
  }
  return m;
}

// A gunship: a heavy hull, a red-lit dome, twin cannons under its nose
// (they kick back when they fire) and an engine pod each side.
function gunship(recoil = 0) {
  const m = new Mesh();
  m.lathe([[-6.2, 1.5, 2.0], [-5.2, 2.9, 3.6], [-1.2, 3.6, 4.4], [2.8, 3.1, 3.8], [5.2, 1.9, 2.5], [6.6, 0.8, 1.1]], 10,
    (r, i, up) => (r === 2 && !up ? 'dark' : r === 1 ? 'dark' : r === 3 && up ? 'accent' : 'hull'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'));
  m.ball([0.2, 2.9, 0], 2.7, 'glass', 'dome', { n: 10, m: 4, to: Math.PI / 2 });
  m.lathe([[-2.6, 0.5, 2.9, 3.0], [3.0, 0.5, 2.9, 3.0]], 10, 'mech', 'collar', { pow: 1 });
  m.plate([-5.6, 3.0, -0.3], [-2.6, 3.0, -0.3], [-4.4, 6.2, -0.3], [-6.4, 6.2, -0.3], [0, 0, 0.6], 'hull', 'tail', 'accent');
  for (const s of [-1, 1]) {
    // cannons
    const x0 = 0.5 - recoil;
    m.lathe([[x0, 0.75, 0.75, -2.6], [x0 + 6.2, 0.6, 0.6, -2.6]], 6, 'mech', 'gun' + s, { cz: 2.6 * s });
    m.lathe([[x0 + 6.2, 0.9, 0.9, -2.6], [x0 + 7.4, 0.9, 0.9, -2.6]], 6, 'dark', 'muzzle' + s, { cz: 2.6 * s });
    m.box([-1.5, -3.5, 1.7 * s - 0.9], [2.2, -1.9, 1.7 * s + 0.9 + 0.9 * s], 'dark', 'mount' + s);
    // engine pods
    m.lathe([[-7.2, 1.2, 1.2, 0.2], [-6.2, 1.7, 1.7, 0.2], [-2.2, 1.6, 1.6, 0.2], [-0.8, 0.7, 0.7, 0.2]], 8, (r) => (r === 1 ? 'hull' : 'mech'), 'pod' + s, { cz: 5.3 * s });
    m.ball([-7.1, 0.2, 5.3 * s], 0.95, 'glow', 'burn' + s, { n: 6, m: 3 });
    m.box([-4.6, -0.2, 3.6 * s], [-2.6, 0.6, 4.6 * s], 'dark', 'strut' + s);
  }
  return m;
}

// A sniper: a long rail gun slung under a narrow hull, a red sight on top.
function sniper() {
  const m = new Mesh();
  m.lathe([[-6.4, 0.9, 1.2], [-5.2, 1.7, 2.1], [-0.5, 1.9, 2.3], [3.0, 1.3, 1.6], [4.6, 0.5, 0.7]], 8, (r, i, up) => (r === 1 && up ? 'accent' : r === 2 ? 'hull' : 'dark'), (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow: 0.7 });
  m.lathe([[-2.5, 0.55, 0.55, -1.9], [6.9, 0.45, 0.45, -1.9]], 6, 'mech', 'rail');
  m.lathe([[5.9, 0.85, 0.85, -1.9], [7.0, 0.85, 0.85, -1.9]], 6, 'dark', 'muzzle');
  m.box([-1.6, -1.6, -0.5], [1.4, -0.8, 0.5], 'dark', 'sling');
  m.box([-0.5, 1.7, -0.5], [2.4, 2.5, 0.5], 'mech', 'scope');
  m.ball([2.6, 2.1, 0], 0.62, 'glow', 'sight', { n: 6, m: 3 });
  m.ball([-6.5, 0, 0], 0.85, 'glow', 'core', { n: 6, m: 3 });
  for (const s of [-1, 1]) m.plate([-6.0, 0.2, 1.6 * s], [-2.8, 0.2, 1.9 * s], [-4.6, 0.9, 4.4 * s], [-6.4, 0.9, 4.4 * s], [0, 0.4, 0], 'hull', 'fin' + s, 'accent');
  return m;
}

// A spinner: a disc that turns to face you, eight spikes round its rim, a
// lamp at its hub.
function disc(spin = 0) {
  const m = new Mesh();
  const face = (p) => turn(turn(p, 'y', -Math.PI / 2), 'z', spin); // (its axis points at the camera)
  const body = new Mesh();
  body.lathe([[-1.3, 2.2, 2.2], [-0.7, 4.3, 4.3], [0.7, 4.3, 4.3], [1.3, 2.6, 2.6]], 16, (r, i) => (r === 1 ? (i % 2 ? 'accent' : 'dark') : 'hull'), (r, i) => 'd' + r + (r === 1 ? i : ''), { pow: 1 });
  body.ball([1.3, 0, 0], 1.5, 'glow', 'hub', { n: 8, m: 3 });
  m.add(body, face);
  for (let i = 0; i < 8; i++) {
    const a = spin + (i * Math.PI) / 4;
    // (panels on its face, so you can see it turn)
    const panel = new Mesh().plate([2.0, -0.45, 1.3], [2.0, 0.45, 1.3], [3.7, 0.85, 0.8], [3.7, -0.85, 0.8], [0, 0, 0.25], i % 2 ? 'accent' : 'dark', 'panel' + i);
    m.add(panel, (p) => turn(p, 'z', a + Math.PI / 8));
    const spike = new Mesh().plate([3.9, -0.7, -0.5], [3.9, 0.7, -0.5], [5.9, 0.12, -0.2], [5.9, -0.12, -0.2], [0, 0, 0.9], 'mech', 'spike' + i, 'hull');
    m.add(spike, (p) => turn(p, 'z', a));
  }
  return m;
}

// A cargo pod: a riveted steel capsule with brass straps and a window for
// its light.
function cargo() {
  const m = new Mesh();
  m.lathe([[-6.2, 2.2, 2.2], [-5.4, 3.5, 3.5], [5.4, 3.5, 3.5], [6.2, 2.2, 2.2]], 8, 'crate', (r, i) => 'c' + r + i, { pow: 0.45 });
  for (const x of [-3.9, 3.1]) m.lathe([[x, 3.75, 3.75], [x + 0.9, 3.75, 3.75]], 8, 'brass', 'strap' + x, { pow: 0.45, caps: false });
  for (const s of [-1, 1]) m.box([-2.9, -0.7, 3.4 * s], [2.9, 1.3, 3.75 * s], 'window', 'window' + s);
  m.box([-6.9, -0.6, -0.6], [-6.1, 0.6, 0.6], 'mech', 'hitch');
  return m;
}

// ---- baking: each model drawn once per frame of its animation ----
// k: how fine (2 = today's double detail, 4 = twice as fine again).
// Every entry: { w, h } of the game's own sprite (the enemy's size, which
// never changes), and the frames drawn on a slightly bigger canvas centred
// on it (pad pixels each side), so wings and fins can reach past the box.
//
// A set of frames paints each picture the first time it's asked for
// (get(i)), and warm() paints the ones not asked for yet a few at a time,
// in the order a level will need them: painting hundreds of pictures the
// moment an enemy first appears or dies made the game stutter (v0.38.1).
export class Frames {
  constructor(n, make) {
    this.length = n;
    this.make = make;
    this.pics = new Array(n);
  }

  get(i) {
    return this.pics[i] || (this.pics[i] = this.make(i));
  }

  all() {
    return Array.from({ length: this.length }, (_, i) => this.get(i));
  }
}
const baked = new Map();
const frame = (mesh, k, w, h, pad, spin, opts = {}) => {
  const view = { w: w + pad * 2, h: h + pad * 2, k, scale: opts.scale || 1, cx: (w + pad * 2) / 2 + (opts.dx || 0), cy: (h + pad * 2) / 2 + (opts.dy || 0), spin, flip: opts.flip !== false };
  return renderModel(mesh, view, opts.look || BELT_LIGHT);
};
// (a mesh built once, the first time a frame needs it)
const once = (build) => {
  let m = null;
  return () => m || (m = build());
};

const BAKERS = {
  // Your ship (the Corsair, js/corsair.js): seven frames of bank, from
  // diving (0) to climbing (6).
  player: (k) => {
    const mesh = once(buildCorsair);
    return { pad: 4, frames: new Frames(7, (i) => frame(mesh(), k, 18, 11, 4, [['x', bankTilt(i)]], { scale: 0.84, flip: false, look: SHIP_LOOK, dx: 0.3, dy: 0.3 })) };
  },
  drifter: (k) => ({ pad: 3, frames: new Frames(8, (i) => frame(pod((i / 8) * ((Math.PI * 2) / 3)), k, 10, 8, 3, [['x', TILT]], { scale: 0.98 })) }),
  weaver: (k) => ({ pad: 4, frames: new Frames(10, (i) => frame(manta((i / 10) * Math.PI * 2, (i / 10) * Math.PI * 2), k, 11, 9, 4, [['x', 0.95]], { scale: 0.92 })) }),
  seeker: (k) => ({ pad: 3, frames: new Frames(6, (i) => frame(dart((i / 6) * (Math.PI / 2)), k, 10, 7, 3, [['x', TILT]], { scale: 1.0 })) }),
  // The gunship: five frames of bank, each with its cannons out and kicked back.
  gunner: (k) => ({ pad: 4, frames: new Frames(10, (j) => frame(gunship(j < 5 ? 0 : 1.6), k, 14, 11, 4, [['x', TILT + ((j % 5) - 2) * 0.2]], { scale: 0.94, dy: 0.6 })) }),
  sniper: (k) => ({ pad: 3, frames: new Frames(1, () => frame(sniper(), k, 14, 7, 3, [['x', TILT]], { scale: 0.98, dy: -0.3 })) }),
  spinner: (k) => ({ pad: 2, frames: new Frames(8, (i) => frame(disc((i / 8) * (Math.PI / 4)), k, 11, 11, 2, [['x', 0.25]], { scale: 0.95, flip: false })) }),
  carrier: (k) => ({ pad: 2, frames: new Frames(1, () => frame(cargo(), k, 13, 9, 2, [['x', 0.3]], { scale: 0.98 })) }),
  // ---- Rust Moon's Dust Pirates (js/rustmodels.js), in the boxes of
  // today's level 2 sprites ----
  drifter_rust: (k) => ({ pad: 3, frames: new Frames(8, (i) => frame(sailSkiff((i / 8) * ((Math.PI * 2) / 3)), k, 10, 8, 3, [['x', TILT]], { scale: 1.0, look: DUST_LOOK })) }),
  // The dust bat: ten frames of its wings beating, then the same ten with
  // its jaw dropped (it's about to spit).
  weaver_rust: (k) => ({ pad: 4, frames: new Frames(20, (i) => frame(dustBat(((i % 10) / 10) * Math.PI * 2, i >= 10 ? 1 : 0), k, 11, 9, 4, [['x', 0.6]], { scale: 0.95, look: DUST_LOOK })) }),
  gunner_rust: (k) => ({ pad: 4, frames: new Frames(10, (j) => frame(sandGalleon(j < 5 ? 0 : 1.4), k, 14, 11, 4, [['x', TILT + ((j % 5) - 2) * 0.2]], { scale: 0.93, look: DUST_LOOK })) }),
  seeker_rust: (k) => ({ pad: 3, frames: new Frames(6, (i) => frame(kiteGlider((i / 6) * (Math.PI / 2)), k, 10, 7, 3, [['x', TILT]], { scale: 1.05, look: DUST_LOOK })) }),
  sniper_rust: (k) => ({ pad: 3, frames: new Frames(1, () => frame(harpoonGun(), k, 14, 7, 3, [['x', TILT]], { scale: 0.97, look: DUST_LOOK })) }),
  spinner_rust: (k) => ({ pad: 2, frames: new Frames(8, (i) => frame(windmill((i / 8) * (Math.PI / 2)), k, 11, 11, 2, [['x', 0.25]], { scale: 0.98, flip: false, look: DUST_LOOK })) }),
  // The cliff turret: shut (0), its lid swinging back (1, 2), open (3).
  turret: (k) => ({ pad: 3, frames: new Frames(4, (i) => frame(cliffTurret(i / 3), k, 11, 7, 3, [['x', 0.3]], { scale: 1.0, look: DUST_LOOK })) }),
  // The skimmer and the raider: diving (0), level (1), climbing (2).
  skimmer: (k) => ({ pad: 3, frames: new Frames(3, (j) => frame(dustSkimmer(), k, 12, 6, 3, [['x', TILT + (j - 1) * 0.2]], { scale: 1.0, look: DUST_LOOK })) }),
  crawler: (k) => ({ pad: 3, frames: new Frames(6, (i) => frame(mortarCrawler((i / 6) * Math.PI * 2), k, 14, 9, 3, [['x', 0.42]], { scale: 0.95, dy: 0.6, look: DUST_LOOK })) }),
  raider: (k) => ({ pad: 3, frames: new Frames(3, (j) => frame(rustRaider(), k, 13, 9, 3, [['x', 0.62 + (j - 1) * 0.18]], { scale: 0.97, look: DUST_LOOK })) }),
  // ---- Frostring's Ice Harvesters (js/frostmodels.js), in the boxes of
  // today's level 3 sprites ----
  drifter_frost: (k) => ({ pad: 3, frames: new Frames(8, (i) => frame(drillPod((i / 8) * Math.PI), k, 10, 8, 3, [['x', 0.35]], { scale: 0.95, look: FROST_LOOK })) }),
  // The grub: ten frames of it squirming, then the same ten with its mouth
  // half open, then wide open (it's about to spit).
  weaver_frost: (k) => ({ pad: 4, frames: new Frames(30, (i) => frame(tunnelGrub(((i % 10) / 10) * Math.PI * 2, Math.floor(i / 10) / 2), k, 11, 9, 4, [['x', 0.3]], { scale: 0.92, look: FROST_LOOK })) }),
  // The ice cutter: diving, level, climbing; each with its guns out and
  // kicked back; each with three steps of its saw turning.
  gunner_frost: (k) => ({ pad: 4, frames: new Frames(18, (i) => frame(iceCutter(i % 6 < 3 ? 0 : 1.6, ((i % 3) / 3) * (Math.PI / 5)), k, 14, 11, 4, [['x', 0.3 + (Math.floor(i / 6) - 1) * 0.22]], { scale: 0.98, look: FROST_LOOK })) }),
  seeker_frost: (k) => ({ pad: 3, frames: new Frames(8, (i) => frame(rivetDart((i / 8) * Math.PI), k, 10, 7, 3, [['x', 0.35]], { scale: 0.95, look: FROST_LOOK })) }),
  // The core drill: its bit turning, then the same with its sight lit.
  sniper_frost: (k) => ({ pad: 3, frames: new Frames(12, (i) => frame(coreDrill(((i % 6) / 6) * Math.PI, i >= 6 ? 1 : 0), k, 14, 7, 3, [['x', 0.3]], { scale: 0.98, look: FROST_LOOK })) }),
  spinner_frost: (k) => ({ pad: 2, frames: new Frames(8, (i) => frame(sawDisc((i / 8) * (Math.PI / 3)), k, 11, 11, 2, [['x', 0.2]], { scale: 0.98, flip: false, look: FROST_LOOK })) }),
  // The Rime Guard: level, diving, climbing; each with its guns out and
  // kicked back.
  rimeGuard: (k) => ({ pad: 3, frames: new Frames(6, (i) => frame(rimeGuard((i % 2) * 1.5), k, 12, 8, 3, [['x', 0.35 + [0, -0.22, 0.22][i >> 1]]], { scale: 0.98, look: FROST_LOOK })) }),
  rimeIced: (k) => ({ pad: 1, frames: new Frames(4, (i) => icedGuard(k, i)) }),
  // The ore hauler: a mine in its claws, just let go, the next one coming.
  cryoLayer: (k) => ({ pad: 3, frames: new Frames(3, (i) => frame(oreHauler(i ? 0 : 1, i === 2 ? 1 : 0), k, 16, 9, 3, [['x', 0.3]], { scale: 0.95, look: FROST_LOOK })) }),
  // The frost mine, turning slowly; then the same, armed.
  frostMine: (k) => ({ pad: 1, frames: new Frames(8, (i) => frame(frostMine(i >= 4 ? 1 : 0, ((i % 4) / 4) * (Math.PI / 4)), k, 6, 6, 1, [['x', 0.2]], { scale: 0.95, flip: false, look: FROST_LOOK })) }),
  prism: (k) => ({ pad: 2, frames: new Frames(8, (i) => frame(prism((i / 8) * (Math.PI / 3)), k, 9, 9, 2, [['x', 0.25]], { scale: 0.98, flip: false, look: FROST_LOOK })) }),
  // Its two halves: the upper one's frames, then the lower one's.
  prismShard: (k) => ({ pad: 2, frames: new Frames(8, (i) => frame(prism(((i % 4) / 4) * (Math.PI / 3), i < 4 ? 1 : -1), k, 5, 5, 2, [['x', 0.25]], { scale: 0.95, flip: false, look: FROST_LOOK })) }),
  gemBit: (k) => ({ pad: 0, sets: [2.0, 3.0].map((long) => new Frames(8, (i) => frame(gemBit(long), k, 7, 7, 0, [['x', 0.5], ['z', (i / 8) * Math.PI * 2]], { flip: false, look: FROST_LOOK }))) }),
};

// A Rime Guard frozen in its crystal (14 x 12, a pixel of ragged edge
// outside that), after `hits` shots have cracked it.
const ICE_SPLITS = [[[0.5, 4], [4, 5.5], [5.5, 5], [8, 7]], [[15.5, 10], [12, 8.5], [10.5, 9.5], [8, 7]], [[10, 0.3], [10.5, 3], [9, 4.5], [8, 7], [6.5, 9], [7, 12], [6, 13.7]]];
function icedGuard(k, hits) {
  const key = 'rimeIce@' + k;
  if (!baked.has(key)) baked.set(key, new IcePicture(crystalShape(16, 14, 5), k).all().hi);
  const ice = baked.get(key);
  const guard = art('rimeGuard', k).frames.get(0).hi;
  const make = () => {
    const c = newPicture();
    c.width = ice.width;
    c.height = ice.height;
    return c;
  };
  const wrap = (hi) => {
    const c = newPicture();
    c.width = 16;
    c.height = 14;
    c.hi = hi;
    return c;
  };
  const hi = make();
  const x = hi.getContext('2d');
  x.drawImage(ice, 0, 0);
  x.globalAlpha = 0.95;
  x.drawImage(guard, Math.round((hi.width - guard.width) / 2), Math.round((hi.height - guard.height) / 2));
  x.globalAlpha = 0.38; // (the ice in front of it)
  x.drawImage(ice, 0, 0);
  x.globalAlpha = 1;
  // The cracks: dark splits with a pale lip.
  for (const [off, color] of [[1, '#fafeff'], [0, '#0d2440']]) {
    x.fillStyle = color;
    for (const line of ICE_SPLITS.slice(0, hits)) {
      for (let i = 1; i < line.length; i++) {
        const [ax, ay] = line[i - 1];
        const [bx, by] = line[i];
        const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * k);
        for (let q = 0; q <= n; q++) x.fillRect(Math.round((ax + ((bx - ax) * q) / n) * k) + off, Math.round((ay + ((by - ay) * q) / n) * k) + off, 1, 1);
      }
    }
  }
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(ice, 0, 0);
  const pale = make();
  const p = pale.getContext('2d');
  p.drawImage(ice, 0, 0);
  p.globalCompositeOperation = 'source-in';
  p.fillStyle = '#fff3dc';
  p.fillRect(0, 0, pale.width, pale.height);
  const out = wrap(hi);
  out.flash = wrap(pale);
  return out;
}
// Which model draws each sprite on a level in the new look.
export const LEVEL_MODELS = {
  2: { drifter: 'drifter_rust', weaver: 'weaver_rust', gunner: 'gunner_rust', seeker: 'seeker_rust', sniper: 'sniper_rust', spinner: 'spinner_rust', turretShut: 'turret', skimmer: 'skimmer', crawler: 'crawler', raider: 'raider', carrier: 'carrier' },
  3: { drifter: 'drifter_frost', weaver: 'weaver_frost', gunner: 'gunner_frost', seeker: 'seeker_frost', sniper: 'sniper_frost', spinner: 'spinner_frost', rimeIced: 'rimeIced', cryoLayer: 'cryoLayer', frostMine: 'frostMine', prism: 'prism', prismShard: 'prismShard', carrier: 'carrier' },
};

// Tumbling asteroids: `n` frames of a rock turning about a tilted axis.
function rockFrames(k, seed, size, r, n) {
  const mesh = once(() => rockMesh(seed, r, size > 20 ? 2 : 1));
  const axis = (seed * 0.77) % 1.2;
  return new Frames(n, (i) => renderModel(mesh(), { w: size, h: size, k, scale: 1, cx: size / 2, cy: size / 2, spin: [['z', (i / n) * Math.PI * 2], ['x', axis], ['y', axis * 0.6]] }, ROCK_LOOK));
}
BAKERS.rockBig = (k) => ({ pad: 0, sets: [11, 23, 37].map((s) => rockFrames(k, s, 29, 9.9, 24)) });
BAKERS.rockSmall = (k) => ({ pad: 0, sets: [3, 14, 29, 41].map((s) => rockFrames(k, s, 17, 5.7, 16)) });
BAKERS.rockBit = (k) => ({ pad: 0, sets: [5, 9, 13].map((s) => rockFrames(k, s, 9, 3.3, 12)) });
// Gravel (Rockjaw's spray, a burst rock's pebbles): tiny chips of stone.
BAKERS.gravel = (k) => ({ pad: 0, sets: [7, 19].map((s) => rockFrames(k, s, 6, 2.0, 8)) });

// A wreck: a model (or just some of its parts) tumbling, in `n` frames.
const WRECKS = {
  drifter: () => [pod(0.4)],
  seeker: () => [dart(0.3)],
  gunner: () => [gunship(0).only((p) => /^b[3-5]|gun|muzzle|mount|dome|collar/.test(p)), gunship(0).only((p) => /^b[0-2]|tail|pod|burn|strut/.test(p))],
  weaver: () => [manta(1.2, 0).only((p) => /wing(In|Out)-1|rib(O)?-1/.test(p)), manta(1.2, 0).only((p) => /wing(In|Out)1|rib(O)?1/.test(p)), manta(0, 0).only((p) => /body|eye|tail/.test(p))],
  carrier: () => [cargo()],
  sniper: () => [sniper()],
  spinner: () => [disc(0).only((p) => !/spike[0-3]/.test(p)), disc(0).only((p) => /spike[0-3]/.test(p))],
  // Rust Moon's: the galleon breaks in two (bow and guns, stern and
  // sails), the windmill loses two sails, the turret's lid blows off, the
  // crawler loses its legs, the raider its wings.
  drifter_rust: () => [sailSkiff(0.4)],
  seeker_rust: () => [kiteGlider(0.3)],
  sniper_rust: () => [harpoonGun()],
  skimmer: () => [dustSkimmer()],
  weaver_rust: () => {
    const wing = (side) => (p) => /^(web|arm|f[123]|thumb)/.test(p) && (side < 0 ? p.endsWith('-1') : !p.endsWith('-1'));
    return [dustBat(1.2).only(wing(-1)), dustBat(1.2).only(wing(1)), dustBat(0).only((p) => !/^(web|arm|f[123]|thumb)/.test(p))];
  },
  gunner_rust: () => [sandGalleon(0).only((p) => /^h[3-5]|gun|muzzle|carriage|port/.test(p)), sandGalleon(0).only((p) => /^h[0-2]|deck|wale|keel|mast|sail|patch|pennant|lantern|stack|burn/.test(p))],
  spinner_rust: () => [windmill(0).only((p) => /[02]$|hub|core|ring/.test(p)), windmill(0).only((p) => /(arm|sail|frame[TEM])[13]$/.test(p))],
  turret: () => [cliffTurret(0).only((p) => /dome|slit|cap|strap/.test(p)), cliffTurret(0).only((p) => !/dome|slit|cap|strap/.test(p))],
  crawler: () => {
    const legs = /^(thigh|shin|knee)/;
    return [mortarCrawler(0).only((p) => !legs.test(p)), mortarCrawler(0).only((p) => legs.test(p) && /^[a-z]+1/.test(p)), mortarCrawler(0).only((p) => legs.test(p) && /^[a-z]+-1/.test(p))];
  },
  raider: () => [rustRaider().only((p) => /^(wing|stripe)-1/.test(p)), rustRaider().only((p) => /^(wing|stripe)1/.test(p)), rustRaider().only((p) => !/^(wing|stripe)/.test(p))],
  player: () => {
    const m = buildCorsair();
    const wing = (p) => CORSAIR_WING.test(p);
    return [m.only((p) => wing(p) && /-1/.test(p)), m.only((p) => wing(p) && !/-1/.test(p)), m.only((p) => !wing(p))];
  },
  ...FROST_WRECKS,
};
const DUST_PARTS = new Set(['drifter_rust', 'weaver_rust', 'gunner_rust', 'seeker_rust', 'sniper_rust', 'spinner_rust', 'turret', 'skimmer', 'crawler', 'raider']);
const char = (mats) => Object.fromEntries(Object.entries(mats).map(([name, ramp]) => [name, name === 'glow' || name === 'eye' ? ['#3a1418', '#6a2222', '#9e2f2f', '#c8553f', '#f2864e'] : ramp.map((c, i) => ramp[Math.max(0, i - 1)])]));
const CHARRED = { invader: char(INVADER), ship: char(CORSAIR_MAT), dust: char(DUST), frost: char(FROST) };
function wreckFrames(name, k, n = 12) {
  const size = name === 'gunner' || name === 'gunner_rust' || name === 'gunner_frost' || name === 'cryoLayer' || name === 'player' ? 22 : name === 'crawler' ? 18 : 16;
  const parts = once(() => WRECKS[name]().map((mesh) => {
    // (each piece turns about its own middle)
    let c = [0, 0, 0];
    for (const t of mesh.tris) c = V.add(c, V.mul(V.add(V.add(t[0], t[1]), t[2]), 1 / 3));
    c = V.mul(c, 1 / Math.max(1, mesh.tris.length));
    return new Mesh().add(mesh, (p) => V.sub(p, c));
  }));
  const count = { drifter: 1, seeker: 1, gunner: 2, weaver: 3, carrier: 1, sniper: 1, spinner: 2, player: 3 }[name] ?? parts().length;
  const alive = name === 'weaver' || name === 'weaver_rust' || name === 'weaver_frost';
  const dust = DUST_PARTS.has(name);
  const frost = name in FROST_WRECKS;
  const looks = { ...(frost ? FROST_LOOK : dust ? DUST_LOOK : BELT_LIGHT), mats: frost ? (alive ? FROST : CHARRED.frost) : name === 'player' ? CHARRED.ship : name === 'weaver' ? INVADER : name === 'weaver_rust' ? DUST : dust ? CHARRED.dust : CHARRED.invader, flat: alive ? ['eye', 'tooth'] : [] };
  const out = [];
  for (let pi = 0; pi < count; pi++) {
    out.push({ size, frames: new Frames(n, (i) => renderModel(parts()[pi], { w: size, h: size, k, scale: name === 'player' ? 0.84 : 0.95, cx: size / 2, cy: size / 2, spin: [['x', TILT + pi], ['z', (i / n) * Math.PI * 2]], flip: name !== 'player', noFlash: true }, looks)) // (a wreck never blinks: no pale copy)
    });
  }
  return out;
}

// The baked pictures for a model at fineness k (made the first time they're
// asked for, then kept).
export function art(name, k) {
  let set = baked.get(k);
  if (!set) baked.set(k, (set = {}));
  return set[name] || (set[name] = BAKERS[name](k));
}
// Your ship small, for the lives in the score bar (12 x 8).
export function lifeShip(k) {
  const key = 'life@' + k;
  if (!baked.has(key)) {
    const m = buildCorsair();
    // seen a little more from above than in play (so its wings show),
    // with a dark outline so it reads at this size
    const pic = frame(m, k, 12, 8, 0, [['x', 0.6]], { scale: 0.55, flip: false, look: SHIP_LOOK, dx: 0.2, dy: 0.2 });
    const hi = pic.hi;
    const ink = newPicture();
    ink.width = hi.width;
    ink.height = hi.height;
    const c = ink.getContext('2d');
    c.drawImage(hi, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#0e1222';
    c.fillRect(0, 0, ink.width, ink.height);
    const out = newPicture();
    out.width = hi.width;
    out.height = hi.height;
    const o = out.getContext('2d');
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) o.drawImage(ink, dx, dy);
    o.drawImage(hi, 0, 0);
    pic.hi = out;
    baked.set(key, pic);
  }
  return baked.get(key);
}
export function wreckArt(name, k) {
  const key = 'wreck:' + name + '@' + k;
  if (!baked.has(key)) baked.set(key, wreckFrames(name, k));
  return baked.get(key);
}
// Paints pictures that will be needed soon, for at most `ms` milliseconds
// (always at least one), in the order the level (1 to 3) brings things on.
// Call it once a frame; returns how many are still to paint.
const WARM_ORDER = {
  1: ['player', 'drifter', 'weaver', '!drifter', '!weaver', 'rockSmall', 'rockBit', 'seeker', '!seeker', 'gunner', '!gunner', 'carrier', '!carrier', 'rockBig', 'sniper', '!sniper', 'spinner', '!spinner', '!player', 'gravel'],
  2: ['player', 'drifter_rust', '!drifter_rust', 'turret', 'raider', '!turret', '!raider', 'weaver_rust', '!weaver_rust', 'gunner_rust', '!gunner_rust', 'carrier', '!carrier', 'skimmer', '!skimmer', 'seeker_rust', '!seeker_rust', 'crawler', '!crawler', '!player', 'sniper_rust', '!sniper_rust', 'spinner_rust', '!spinner_rust'],
  3: ['player', 'drifter_frost', '!drifter_frost', 'weaver_frost', '!weaver_frost', 'rimeGuard', 'rimeIced', '!rimeGuard', 'carrier', '!carrier', 'seeker_frost', '!seeker_frost', 'prism', 'prismShard', 'gemBit', 'cryoLayer', 'frostMine', '!cryoLayer', '!player', 'sniper_frost', '!sniper_frost', 'gunner_frost', '!gunner_frost', 'spinner_frost', '!spinner_frost'],
  boss: ['player', 'carrier', '!carrier', '!player'],
  boss3: ['player', 'carrier', '!carrier', 'frostMine', '!player'],
};
const queues = new Map();
// Lets go of the enemies (and their wrecks) of every level but this one
// (v0.57.0): playing on from level 1 kept them all, 37 MB of them by level 4,
// and a phone short of memory is what gets its graphics chip reset. They're
// painted again if you go back.
export function forgetModels(level) {
  const lists = (n) => [...(WARM_ORDER[n] || []), ...(WARM_ORDER['boss' + (n === 2 ? '' : n)] || [])];
  const keep = new Set([...(level <= 3 ? lists(level) : []), 'player', '!player', 'carrier', '!carrier', 'gravel']); // (every level's)
  for (const n of [1, 2, 3]) {
    if (n === level) continue;
    for (const name of lists(n)) {
      if (keep.has(name)) continue;
      for (const [key, set] of baked) {
        if (name[0] === '!') {
          if (typeof key === 'string' && key.startsWith('wreck:' + name.slice(1) + '@')) baked.delete(key);
        } else if (typeof key === 'number') delete set[name];
      }
    }
  }
  queues.clear(); // (they hold on to the pictures; what's painted already is passed over quickly)
}
// (for the tests: the names of the models in memory)
export const modelsHeld = () => [...baked].flatMap(([key, set]) => (typeof key === 'number' ? Object.keys(set) : [key]));
export function warm(k, ms, level = 1) {
  const key = k + ':' + level;
  let q = queues.get(key);
  if (!q) {
    q = { list: [], at: 0 };
    for (const name of WARM_ORDER[level] || []) {
      const sets = name[0] === '!' ? wreckArt(name.slice(1), k).map((p) => p.frames) : art(name, k).sets || [art(name, k).frames];
      for (const f of sets) for (let i = 0; i < f.length; i++) q.list.push(f, i);
    }
    queues.set(key, q);
  }
  if (q.at >= q.list.length) return 0;
  const until = performance.now() + ms;
  do {
    q.list[q.at].get(q.list[q.at + 1]);
    q.at += 2;
  } while (q.at < q.list.length && performance.now() < until);
  return (q.list.length - q.at) / 2;
}
export const MODEL_NAMES = Object.keys(BAKERS);
export const hasModel = (name) => !!BAKERS[name];
export const hasWreck = (name) => !!WRECKS[name];
