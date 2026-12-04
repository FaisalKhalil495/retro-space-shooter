// Rust Moon's enemies in the new look (after v0.39.0): the "Dust Pirates"
// (the owner's pick for level 2, v0.16.0) rebuilt as lit 3D models, the
// way level 1's Slate Raiders were. Desert raiders who patch their craft
// together from canvas, planks and rust-red metal, with brass lanterns.
// Not loaded by the game yet: tools/look/rust-sheet.mjs draws them for the
// owner. Each model is built like the game's (js/models.js): one unit =
// one game pixel, nose towards +x, y up, z towards the camera.
import { Mesh, turn, V } from '../../js/model.js';

export const DUST = {
  rust: ['#34120d', '#682418', '#9c3a22', '#c85e34', '#ea985c'],
  steel: ['#16171d', '#2c2e37', '#4a4d58', '#727682', '#a6aab4'],
  plank: ['#24150e', '#462a19', '#6c4427', '#936339', '#b98958'],
  canvas: ['#4a3a2c', '#7d6650', '#b39a78', '#dcc8a2', '#f3e6c8'],
  patch: ['#3e2414', '#6a3e20', '#9a6230', '#c88c4c', '#e8b878'],
  brass: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  glass: ['#3a2410', '#7a4a1c', '#c0802e', '#eab25a', '#fbe2a4'],
  glow: ['#cf5136', '#f2864e', '#ffb46a', '#ffd9a0', '#fff1cf'],
  port: ['#9e4a24', '#c86a30', '#e8954a', '#f6bd6e', '#ffdc9a'],
  sight: ['#7a1414', '#b02020', '#e04030', '#ff7050', '#ffb090'],
  // the dust bat (a living thing)
  hide: ['#24150f', '#45291c', '#6e442d', '#9a6643', '#c48e64'],
  skin: ['#1e100c', '#3d1f17', '#633222', '#8c4a32', '#b56e4e'],
  bone: ['#544540', '#857263', '#b5a18a', '#dccbb0', '#f4e9d2'],
  eye: ['#e3a857', '#f2cf8a', '#f6dcae', '#fff1cf', '#fff8e6'],
  maw: ['#1a0606', '#3a0c0c', '#5e1414', '#7e2020', '#9e3030'],
};
// Rust Moon's light: a pale sun low over the mesas, so the light comes
// more from the side than level 1's, with a warm dusty rim.
export const DUST_LOOK = {
  mats: DUST,
  light: [0.45, 0.5, 0.74],
  rim: [0.85, 0.25, -0.45],
  rimColor: '#ffd29a',
  flat: ['glow', 'eye', 'port', 'sight'],
  ink: '#120808',
  base: 1.15,
};

// A rod (a leg, a spar, a mast) from a to b, r thick, with n sides.
export function rod(m, a, b, r, mat, part, n = 4) {
  const d = V.sub(b, a);
  const len = Math.hypot(d[0], d[1], d[2]) || 1;
  const x = V.norm(d);
  const helper = Math.abs(x[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const z = V.norm(V.cross(x, helper));
  const y = V.cross(z, x);
  const piece = new Mesh().lathe([[0, r, r], [len, r, r]], n, mat, part, { pow: 1 });
  return m.add(piece, (p) => V.add(a, V.add(V.mul(x, p[0]), V.add(V.mul(y, p[1]), V.mul(z, p[2])))));
}
// A point on a four-cornered sail (u along, v up), for patches and seams.
const on = (a, b, c, d, u, v) => V.mix(V.mix(a, d, u), V.mix(b, c, u), v);
// A patch sewn onto a sail, a little in front of it.
export function patch(m, a, b, c, d, u0, u1, v0, v1, part, dz = 0.24) {
  const s = (u, v) => V.add(on(a, b, c, d, u, v), [0, 0, dz]);
  m.plate(s(u0, v0), s(u0, v1), s(u1, v1), s(u1, v0), [0, 0, 0.05], 'patch', part);
}
// A propeller of `blades` planks turning about x at `at`.
export function prop(m, at, r, blades, spin, part) {
  for (let i = 0; i < blades; i++) {
    const blade = new Mesh().plate([0, 0.4, -0.35], [0, 0.4, 0.35], [0, r, 0.55], [0, r, -0.2], [0.25, 0, 0], 'plank', part + i, 'brass');
    m.add(blade, (p) => V.add(turn(p, 'x', spin + (i * Math.PI * 2) / blades), at));
  }
  m.ball(at, 0.45, 'brass', part + 'hub', { n: 6, m: 3 });
}

// ---- Sail skiff (level 1's pod): a patched hull under a canvas sail, a
// lantern at the bow, a gun under it and a plank propeller at the stern.
export function sailSkiff(spin = 0) {
  const m = new Mesh();
  m.lathe([[-4.6, 0.9, 1.4, -1.6], [-3.6, 1.6, 2.0, -1.6], [1.5, 1.7, 2.1, -1.6], [3.8, 1.1, 1.5, -1.4], [4.9, 0.3, 0.5, -1.0]], 10, 'rust', (r, i, up) => 'h' + r + (up ? 'u' : 'd'), { pow: 0.7 });
  m.box([-4.0, -0.3, -1.6], [3.4, 0.15, 1.6], 'plank', 'deck');
  for (const x of [-2.2, 0.6]) m.box([x, -2.2, 2.0], [x + 0.9, -1.4, 2.25], 'brass', 'rivets' + x);
  rod(m, [0.5, 0, 0], [0.5, 5.3, 0], 0.28, 'plank', 'mast');
  const a = [0.85, 0.7, 0], b = [0.85, 5.0, 0], c = [-1.3, 3.7, 0.7], d = [-3.7, 0.9, 0.4];
  m.plate(a, b, c, d, [0, 0, 0.2], 'canvas', 'sail', 'canvas');
  patch(m, a, b, c, d, 0.32, 0.62, 0.18, 0.46, 'sailPatch');
  m.plate([0.6, 5.3, 0], [0.6, 4.8, 0], [-1.3, 4.7, 0.3], [-1.6, 5.1, 0.3], [0, 0, 0.12], 'rust', 'pennant');
  m.ball([4.7, -0.5, 0], 0.62, 'glow', 'lantern', { n: 6, m: 3 });
  m.box([4.2, 0.1, -0.2], [4.9, 0.3, 0.2], 'brass', 'hook');
  m.lathe([[1.5, 0.42, 0.42, -3.1], [5.5, 0.36, 0.36, -3.1]], 6, 'steel', 'gun');
  m.box([1.8, -3.0, -0.3], [2.6, -2.2, 0.3], 'steel', 'gunMount');
  prop(m, [-5.0, -1.6, 0], 1.9, 3, spin, 'prop');
  return m;
}

// ---- Dust bat (level 1's manta): a native creature with ragged wings on
// finger bones, big ears, a glowing eye and a snapping jaw.
export function dustBat(flap = 0, bite = 0) {
  const m = new Mesh();
  m.lathe([[-3.0, 0.5, 0.6], [-1.8, 1.3, 1.4], [0.6, 1.6, 1.7], [2.4, 1.4, 1.4], [3.4, 1.0, 1.0]], 8, (r, i, up) => (up ? 'hide' : 'skin'), (r, i, up) => 'body' + (up ? 'u' : 'd'));
  m.ball([3.9, 0.3, 0], 1.55, 'hide', 'head', { n: 8, m: 4, squash: [1.2, 1, 1] });
  // the jaw drops as it bites
  const jaw = (p) => V.add(turn(V.sub(p, [3.4, -0.4, 0]), 'z', -bite * 0.55), [3.4, -0.4, 0]);
  const lower = new Mesh();
  lower.plate([3.4, -0.9, -0.7], [3.4, -0.9, 0.7], [5.6, -0.7, 0.35], [5.6, -0.7, -0.35], [0, 0.45, 0], 'skin', 'jaw');
  for (const x of [4.2, 4.8, 5.3]) lower.tri([x, -0.45, 0.45], [x + 0.3, -0.45, 0.45], [x + 0.15, 0.05, 0.45], 'bone', 'tooth');
  m.add(lower, jaw);
  m.box([3.6, -0.75, -0.6], [5.4, -0.45, 0.6], 'maw', 'mouth');
  for (const x of [4.4, 5.0]) m.tri([x, -0.4, 0.62], [x + 0.3, -0.4, 0.62], [x + 0.15, -0.95, 0.62], 'bone', 'fang');
  for (const s of [-1, 1]) {
    m.ball([4.6, 0.75, 0.75 * s], 0.42, 'eye', 'eye' + s, { n: 6, m: 3 });
    m.plate([3.2, 1.3, 0.6 * s], [4.2, 1.4, 0.6 * s], [2.9, 4.0, 0.8 * s], [2.2, 3.5, 0.8 * s], [0, 0, 0.15 * s], 'skin', 'ear' + s, 'hide');
    // A wing: an arm to the wrist, three finger bones, skin stretched
    // between them (ragged at the trailing edge). The outer half beats
    // further than the inner.
    const lift = Math.sin(flap) * 0.6;
    const tipLift = Math.sin(flap - 0.7) * 1.0;
    const hinge = (p, ang, zr) => {
      const q = [p[0], p[1], p[2] - zr * s];
      const t = turn(q, 'x', -ang * s);
      return [t[0], t[1], t[2] + zr * s];
    };
    const outer = (p) => {
      const w = hinge(p, lift, 1.5);
      const base = hinge([1.2, 0.3, 4.6 * s], lift, 1.5);
      return V.add(base, V.sub(hinge(V.add(V.sub(w, base), [1.2, 0.3, 4.6 * s]), tipLift - lift, 4.6), [1.2, 0.3, 4.6 * s]));
    };
    const sh = [1.0, 0.4, 1.4 * s];
    const wr = hinge([1.2, 0.3, 4.6 * s], lift, 1.5);
    const f1 = outer([2.6, 0.3, 8.0 * s]);
    const f2 = outer([-0.9, 0.3, 8.6 * s]);
    const f3 = outer([-3.6, 0.3, 6.8 * s]);
    const n1 = outer([0.6, 0.3, 7.1 * s]); // ragged notches between fingers
    const n2 = outer([-2.0, 0.3, 6.6 * s]);
    const back = [-2.4, 0.3, 1.4 * s];
    const kneeIn = hinge([-1.6, 0.3, 4.0 * s], lift, 1.5);
    const skin = (p, q, r, nm) => {
      const up = [0, 0.2, 0];
      m.tri(p, q, r, 'skin', nm).tri(V.add(p, up), V.add(q, up), V.add(r, up), 'skin', nm);
    };
    skin(sh, wr, back, 'webIn' + s);
    skin(back, wr, kneeIn, 'webIn' + s);
    skin(wr, f1, n1, 'webA' + s);
    skin(wr, n1, f2, 'webB' + s);
    skin(wr, f2, n2, 'webC' + s);
    skin(wr, n2, f3, 'webD' + s);
    skin(wr, f3, kneeIn, 'webE' + s);
    rod(m, sh, wr, 0.32, 'bone', 'arm' + s);
    for (const [f, nm] of [[f1, 'f1'], [f2, 'f2'], [f3, 'f3']]) rod(m, V.add(wr, [0, 0.12, 0]), V.add(f, [0, 0.12, 0]), 0.16, 'bone', nm + s);
    m.ball(V.add(wr, [0, 0.15, 0]), 0.35, 'bone', 'thumb' + s, { n: 6, m: 3 });
    // hooked feet tucked under it
    m.tri([-1.4, -1.2, 0.6 * s], [-0.8, -1.2, 0.6 * s], [-1.6, -2.1, 0.7 * s], 'bone', 'claw' + s);
  }
  m.plate([-2.9, -0.2, -0.25], [-2.9, 0.3, 0.25], [-5.0, 0.0, 0.15], [-5.0, -0.3, -0.15], [0, 0.35, 0], 'skin', 'tail');
  return m;
}

// ---- Sand galleon (level 1's gunship): a heavy patched hull with a plank
// deck and keel, two lateen sails, glowing portholes, twin steel cannons
// under the bow (they kick back) and a lantern and exhaust at the stern.
export function sandGalleon(recoil = 0) {
  const m = new Mesh();
  m.lathe([[-6.4, 1.2, 2.4, -1.6], [-5.6, 2.4, 3.6, -1.6], [-1.0, 2.8, 4.0, -1.6], [3.4, 2.4, 3.4, -1.6], [5.6, 1.4, 2.2, -1.4], [6.8, 0.4, 0.8, -1.0]], 10, 'rust', (r, i, up) => 'h' + r + (up ? 'u' : 'd'), { pow: 0.75 });
  m.box([-5.6, 0.7, -3.3], [4.6, 1.25, 3.3], 'plank', 'deck');
  m.box([-5.0, -1.25, 3.85], [4.0, -0.75, 4.15], 'plank', 'wale');
  m.box([-4.4, -4.8, -0.45], [4.2, -3.9, 0.45], 'plank', 'keel');
  for (const x of [-3.4, -0.9, 1.6]) m.box([x, -2.75, 3.75], [x + 1.0, -1.85, 4.1], 'port', 'port' + x);
  for (const [x, top, nm] of [[-2.9, 7.0, 'A'], [1.7, 6.2, 'B']]) {
    rod(m, [x, 1.0, 0], [x, top, 0], 0.3, 'plank', 'mast' + nm);
    const a = [x + 0.35, 1.8, 0], b = [x + 0.35, top - 0.2, 0], c = [x - 2.0, top - 1.6, 0.8], d = [x - 4.2, 2.0, 0.45];
    m.plate(a, b, c, d, [0, 0, 0.2], 'canvas', 'sail' + nm, 'canvas');
    patch(m, a, b, c, d, nm === 'A' ? 0.5 : 0.2, nm === 'A' ? 0.8 : 0.48, 0.3, 0.55, 'patch' + nm);
  }
  m.plate([-2.6, 7.0, 0], [-2.6, 6.4, 0], [-4.8, 6.3, 0.4], [-5.2, 6.8, 0.4], [0, 0, 0.12], 'rust', 'pennant');
  for (const s of [-1, 1]) {
    const x0 = 0.6 - recoil;
    m.lathe([[x0, 0.72, 0.72, -2.9], [x0 + 6.0, 0.58, 0.58, -2.9]], 6, 'steel', 'gun' + s, { cz: 2.2 * s });
    m.lathe([[x0 + 6.0, 0.85, 0.85, -2.9], [x0 + 7.0, 0.85, 0.85, -2.9]], 6, 'brass', 'muzzle' + s, { cz: 2.2 * s });
    m.box([-0.6, -3.6, 1.6 * s - 0.6], [2.2, -2.2, 1.6 * s + 0.6], 'plank', 'carriage' + s);
  }
  m.ball([-6.8, 0.3, 0], 0.7, 'glow', 'lantern', { n: 6, m: 3 });
  m.lathe([[-6.3, 0.75, 0.75, 1.5], [-4.9, 0.6, 0.6, 1.5]], 6, 'brass', 'stack', { cz: 0 });
  m.ball([-6.4, 1.5, 0], 0.55, 'glow', 'burn', { n: 6, m: 3 });
  return m;
}

// ---- Kite glider (level 1's dart): a slim plank body with a lamp for a
// nose and four canvas kite vanes on wooden spars, rolling as it flies.
export function kiteGlider(roll = 0) {
  const m = new Mesh();
  m.lathe([[-4.4, 0.6, 0.6], [-3.0, 1.0, 1.0], [1.5, 1.0, 1.0], [3.8, 0.55, 0.55]], 6, (r) => (r === 1 ? 'rust' : 'plank'), (r) => 'b' + r);
  m.ball([4.2, 0, 0], 0.68, 'glow', 'nose', { n: 6, m: 3 });
  m.ball([-4.5, 0, 0], 0.55, 'brass', 'tailcap', { n: 6, m: 3 });
  for (let f = 0; f < 4; f++) {
    const a = roll + Math.PI / 4 + (f * Math.PI) / 2;
    const v = new Mesh();
    const p0 = [1.6, 0.8, -0.06], p1 = [-0.5, 3.7, -0.06], p2 = [-3.9, 1.0, -0.06], p3 = [-1.4, 0.8, -0.06];
    v.plate(p0, p1, p2, p3, [0, 0, 0.12], f % 2 ? 'patch' : 'canvas', 'vane' + f, 'canvas');
    rod(v, [1.6, 0.85, 0.05], [-0.5, 3.75, 0.05], 0.13, 'plank', 'spar' + f);
    rod(v, [-0.5, 3.75, 0.05], [-3.9, 1.05, 0.05], 0.13, 'plank', 'sparB' + f);
    m.add(v, (p) => turn(p, 'x', a));
  }
  // a ribbon tail
  m.plate([-4.6, -0.1, 0], [-4.6, 0.25, 0], [-6.2, 0.5, 0.3], [-6.2, 0.15, 0.3], [0, 0, 0.1], 'rust', 'ribbon');
  return m;
}

// ---- Harpoon gun (level 1's sniper): a barbed harpoon on a long steel
// shaft, slung from a small patched hull with a scrap of sail, a red sight.
export function harpoonGun() {
  const m = new Mesh();
  m.lathe([[-6.4, 0.8, 1.0, -0.2], [-5.4, 1.5, 1.8, -0.2], [-1.0, 1.6, 1.9, -0.2], [1.2, 0.9, 1.1, -0.2]], 8, 'rust', (r, i, up) => 'h' + r + (up ? 'u' : 'd'), { pow: 0.7 });
  m.box([-5.6, 1.15, -1.3], [0.6, 1.5, 1.3], 'plank', 'deck');
  m.lathe([[-3.0, 0.38, 0.38, -1.9], [6.2, 0.34, 0.34, -1.9]], 6, 'steel', 'shaft');
  m.lathe([[6.0, 0.62, 0.62, -1.9], [7.6, 0.04, 0.04, -1.9]], 6, 'steel', 'head');
  for (const s of [-1, 1]) m.plate([6.3, -1.9, 0.0], [6.9, -1.9, 0.0], [5.6, -1.9 + 1.25 * s, 0.0], [5.3, -1.9 + 1.0 * s, 0.0], [0, 0, 0.18], 'steel', 'barb' + s);
  m.lathe([[-2.2, 0.55, 0.55, -1.9], [-1.2, 0.55, 0.55, -1.9]], 6, 'brass', 'band');
  m.box([-1.2, -1.6, -0.4], [0.6, -0.5, 0.4], 'plank', 'sling');
  m.box([-0.4, 1.5, -0.35], [1.6, 2.1, 0.35], 'steel', 'scope');
  m.ball([1.8, 1.8, 0], 0.48, 'sight', 'sight', { n: 6, m: 3 });
  rod(m, [-3.6, 1.4, 0], [-3.6, 4.6, 0], 0.22, 'plank', 'mast');
  const a = [-3.3, 1.8, 0], b = [-3.3, 4.4, 0], c = [-4.6, 3.6, 0.5], d = [-6.2, 2.0, 0.3];
  m.plate(a, b, c, d, [0, 0, 0.18], 'canvas', 'sail', 'canvas');
  patch(m, a, b, c, d, 0.3, 0.7, 0.3, 0.6, 'sailPatch');
  m.ball([-6.6, -0.2, 0], 0.5, 'glow', 'lantern', { n: 6, m: 3 });
  return m;
}

// ---- Windmill (level 1's spinner): four framed canvas sails on wooden
// arms round a rust hub with a lamp, turning to face you as it spins.
export function windmill(spin = 0) {
  const m = new Mesh();
  m.ball([0, 0, 0], 1.7, 'rust', 'hub', { n: 10, m: 5, squash: [1, 1, 0.7] });
  m.ball([0, 0, 0.9], 0.85, 'glow', 'core', { n: 8, m: 3 });
  m.lathe([[-0.3, 2.0, 2.0], [0.3, 2.0, 2.0]], 12, 'brass', 'ring', { caps: false });
  for (let i = 0; i < 4; i++) {
    const s = new Mesh();
    rod(s, [1.2, 0, 0.2], [5.6, 0, 0.2], 0.3, 'plank', 'arm' + i);
    // the sail sits on one side of its arm, framed in plank
    s.plate([1.6, 0.25, 0.0], [5.4, 0.25, 0.0], [5.4, 2.9, 0.1], [1.6, 2.0, 0.1], [0, 0, 0.12], i % 2 ? 'patch' : 'canvas', 'sail' + i, 'plank');
    rod(s, [5.4, 0.25, 0.25], [5.4, 2.9, 0.3], 0.16, 'plank', 'frameT' + i);
    rod(s, [1.6, 2.0, 0.25], [5.4, 2.9, 0.3], 0.16, 'plank', 'frameE' + i);
    rod(s, [3.5, 0.25, 0.27], [3.5, 2.45, 0.3], 0.11, 'plank', 'frameM' + i);
    m.add(s, (p) => turn(p, 'z', spin + (i * Math.PI) / 2));
  }
  return m;
}

// ---- Cliff turret: an armoured rust dome on a striped steel base. `open`
// (0..1) tips the dome back on its hinge, showing the glowing core and
// pushing the barrel out (only now can it be hurt).
export function cliffTurret(open = 0) {
  const m = new Mesh();
  for (let i = 0; i < 6; i++) {
    const x0 = -5.4 + i * 1.8;
    m.box([x0, -3.5, -2.8], [x0 + 1.8, -1.6, 2.8], i % 2 ? 'brass' : 'rust', 'stripe' + i);
  }
  m.box([-5.6, -1.6, -3.0], [5.6, -0.9, 3.0], 'steel', 'lip');
  m.box([-5.6, -3.9, -3.0], [5.6, -3.5, 3.0], 'plank', 'footing');
  // inside: the core and the barrel (slid in when shut)
  m.ball([0.4, -0.5, 0], 1.9, 'glow', 'core', { n: 8, m: 4 });
  const bx = -3.2 + open * 3.6;
  m.lathe([[bx, 0.55, 0.55, -0.2], [bx + 4.4, 0.48, 0.48, -0.2]], 6, 'steel', 'barrel');
  m.lathe([[bx + 4.4, 0.7, 0.7, -0.2], [bx + 5.2, 0.7, 0.7, -0.2]], 6, 'brass', 'muzzle');
  // the dome, hinged at its back
  const hinge = [-3.6, -0.9, 0];
  const lid = (p) => V.add(turn(V.sub(p, hinge), 'z', open * 1.15), hinge);
  const dome = new Mesh();
  dome.ball([0, -0.9, 0], 3.7, 'rust', 'dome', { n: 12, m: 5, squash: [1.05, 0.95, 0.85], to: Math.PI / 2 });
  dome.box([1.6, 0.6, -1.1], [3.4, 1.1, 1.1], 'steel', 'slit');
  dome.ball([0, 2.55, 0], 0.5, 'brass', 'cap', { n: 6, m: 3 });
  for (const a of [-0.6, 0.6]) dome.box([-0.25 + Math.sin(a) * 3, -0.9, Math.cos(a) * 3.0 - 0.25], [0.25 + Math.sin(a) * 3, 1.2, Math.cos(a) * 3.0 + 0.25], 'brass', 'strap' + a);
  m.add(dome, lid);
  return m;
}

// ---- Dust skimmer: a low, smooth rust hull on plank runners, an amber
// canopy, a lamp for a nose, a canvas tail fin and a hot exhaust.
export function dustSkimmer() {
  const m = new Mesh();
  m.lathe([[-5.8, 0.8, 1.6, -0.4], [-4.6, 1.3, 2.4, -0.4], [0.0, 1.5, 2.6, -0.4], [3.8, 1.1, 1.9, -0.5], [5.8, 0.45, 0.8, -0.7]], 10, 'rust', (r, i, up) => 'h' + r + (up ? 'u' : 'd'));
  m.ball([1.4, 0.7, 0], 1.6, 'glass', 'canopy', { n: 10, m: 4, squash: [1.7, 0.85, 0.9], to: Math.PI / 2 });
  m.lathe([[-2.0, 1.25, 2.45, -0.4], [-1.4, 1.25, 2.45, -0.4]], 10, 'brass', 'band', { caps: false });
  m.ball([5.9, -0.7, 0], 0.55, 'glow', 'nose', { n: 6, m: 3 });
  for (const s of [-1, 1]) {
    m.box([-4.6, -2.6, 1.7 * s - 0.35], [4.2, -2.25, 1.7 * s + 0.35], 'plank', 'runner' + s);
    m.box([4.2, -2.4, 1.7 * s - 0.35], [5.0, -2.0, 1.7 * s + 0.35], 'plank', 'tip' + s);
    for (const x of [-3.0, 2.2]) m.box([x, -2.3, 1.7 * s - 0.2], [x + 0.5, -1.4, 1.7 * s + 0.2], 'steel', 'strut' + s + x);
  }
  m.plate([-5.7, 0.4, -0.1], [-3.3, 0.4, -0.1], [-4.7, 3.0, -0.1], [-6.3, 3.0, -0.1], [0, 0, 0.2], 'canvas', 'fin', 'plank');
  m.ball([-6.0, -0.4, 0], 0.75, 'glow', 'burn', { n: 6, m: 3 });
  return m;
}

// ---- Mortar crawler: a boxy rust tank on six jointed steel legs, plank
// armour on its back and a fat mortar tube pointing up and forward (it
// glows inside). `step` walks the legs (three at a time).
export function mortarCrawler(step = 0) {
  const m = new Mesh();
  m.lathe([[-5.4, 1.2, 2.4, 0.4], [-4.6, 1.9, 3.1, 0.4], [3.4, 1.9, 3.1, 0.4], [5.0, 1.0, 2.0, 0.4]], 8, 'rust', (r, i, up) => 'h' + r + (up ? 'u' : 'd'), { pow: 0.5 });
  m.box([-4.2, 2.1, -2.4], [2.6, 2.6, 2.4], 'plank', 'armour');
  for (const x of [-3.0, -0.4, 2.0]) m.box([x, 2.6, -2.5], [x + 0.4, 2.75, 2.5], 'brass', 'strap' + x);
  m.box([3.6, -0.3, -1.0], [5.2, 0.5, 1.0], 'steel', 'face');
  m.ball([5.2, 0.1, 0], 0.4, 'glow', 'eye', { n: 6, m: 3 });
  // the mortar tube
  const tube = new Mesh();
  tube.lathe([[0, 1.15, 1.15], [3.4, 1.0, 1.0]], 8, 'steel', 'tube', { caps: false });
  tube.lathe([[2.9, 1.2, 1.2], [3.5, 1.2, 1.2]], 8, 'brass', 'lip', { caps: false });
  tube.ball([3.2, 0, 0], 0.75, 'glow', 'bore', { n: 6, m: 3 });
  tube.lathe([[0.9, 1.22, 1.22], [1.4, 1.22, 1.22]], 8, 'rust', 'tubeBand', { caps: false });
  m.add(tube, (p) => V.add(turn(p, 'z', 0.95), [0.8, 2.4, 0]));
  m.box([-0.6, 1.9, -1.4], [1.8, 2.9, 1.4], 'steel', 'mount');
  // legs: hip, knee up and out, foot on the ground
  for (const s of [-1, 1]) {
    [-3.9, 0, 3.6].forEach((x, i) => {
      const ph = step + (i % 2 ? Math.PI : 0) + (s > 0 ? 0 : Math.PI);
      const spread = (i - 1) * 1.4;
      const fx = x + spread + Math.sin(ph) * 0.9;
      const lift = Math.max(0, Math.cos(ph)) * 0.9;
      const hip = [x, -0.6, 2.6 * s];
      const knee = [x + spread * 0.9 + 0.4 * Math.sign(spread || 1), 2.9 + lift * 0.5, 3.8 * s];
      const foot = [fx + spread * 0.5, -4.0 + lift, 4.6 * s];
      rod(m, hip, knee, 0.32, 'steel', 'thigh' + s + i);
      rod(m, knee, foot, 0.26, 'steel', 'shin' + s + i);
      m.ball(knee, 0.36, 'brass', 'knee' + s + i, { n: 6, m: 3 });
    });
  }
  return m;
}

// ---- Rust Raider: a small armed fighter, a rust-red hull, swept-back
// steel wings with a rust stripe, an amber cockpit and a glowing nose gun.
export function rustRaider() {
  const m = new Mesh();
  m.lathe([[-5.6, 0.8, 1.0], [-4.4, 1.3, 1.5], [0.5, 1.5, 1.7], [3.6, 1.0, 1.15], [5.4, 0.35, 0.45]], 8, (r, i, up) => (r === 0 && up ? 'plank' : 'rust'), (r, i, up) => 'h' + r + (up ? 'u' : 'd'), { pow: 0.8 });
  m.ball([1.2, 0.9, 0], 1.25, 'glass', 'canopy', { n: 10, m: 4, squash: [1.7, 0.8, 0.85], to: Math.PI / 2 });
  m.lathe([[3.6, 0.32, 0.32, -0.6], [6.6, 0.28, 0.28, -0.6]], 6, 'steel', 'gun');
  m.ball([6.7, -0.6, 0], 0.42, 'glow', 'muzzle', { n: 6, m: 3 });
  for (const s of [-1, 1]) {
    m.plate([1.2, -0.3, 1.3 * s], [-3.4, -0.3, 1.3 * s], [-6.2, 0.2, 6.0 * s], [-4.6, 0.2, 6.4 * s], [0, 0.35, 0], 'steel', 'wing' + s, 'steel');
    m.plate([-1.0, 0.06, 2.6 * s], [-2.4, 0.06, 2.6 * s], [-4.9, 0.4, 5.2 * s], [-3.9, 0.4, 5.4 * s], [0, 0.05, 0], 'rust', 'stripe' + s);
  }
  m.plate([-5.2, 0.8, -0.15], [-2.8, 0.8, -0.15], [-4.6, 3.4, -0.15], [-6.0, 3.4, -0.15], [0, 0, 0.3], 'steel', 'fin', 'rust');
  m.ball([-5.8, 0, 0], 0.75, 'glow', 'burn', { n: 6, m: 3 });
  return m;
}

// What the sheet shows: [label, the game sprite it replaces, its box
// (w, h, pad), tilt, scale, a builder for frame i of n].
export const ROWS = [
  ['SAIL SKIFF', 'drifter_rust', [10, 8, 3], 0.38, 1.0, 8, (i, n) => sailSkiff((i / n) * ((Math.PI * 2) / 3))],
  ['DUST BAT', 'weaver_rust', [11, 9, 4], 0.6, 0.95, 10, (i, n) => dustBat((i / n) * Math.PI * 2, i % 5 === 2 ? 1 : 0)],
  ['SAND GALLEON', 'gunner_rust', [14, 11, 4], 0.38, 0.93, 2, (i) => sandGalleon(i ? 1.4 : 0)],
  ['KITE GLIDER', 'seeker_rust', [10, 7, 3], 0.38, 1.05, 6, (i, n) => kiteGlider((i / n) * (Math.PI / 2))],
  ['HARPOON GUN', 'sniper_rust', [14, 7, 3], 0.38, 0.97, 1, () => harpoonGun()],
  ['WINDMILL', 'spinner_rust', [11, 11, 2], 0.25, 0.98, 8, (i, n) => windmill((i / n) * (Math.PI / 2))],
  ['CLIFF TURRET', 'turretShut', [11, 7, 3], 0.3, 1.0, 4, (i) => cliffTurret(i / 3)],
  ['DUST SKIMMER', 'skimmer', [12, 6, 3], 0.38, 1.0, 1, () => dustSkimmer()],
  ['MORTAR CRAWLER', 'crawler', [14, 9, 3], 0.42, 0.95, 6, (i, n) => mortarCrawler((i / n) * Math.PI * 2)],
  ['RUST RAIDER', 'raider', [13, 9, 3], 0.62, 0.97, 1, () => rustRaider()],
];
