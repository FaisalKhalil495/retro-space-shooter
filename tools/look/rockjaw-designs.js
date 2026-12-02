// Three designs for Rockjaw in the new look (step 1 of finishing level 1,
// after v0.38.3), for the owner to choose from. Not loaded by the game:
// tools/look/rockjaw-sheet.mjs draws them beside today's Rockjaw.
//
// Every design keeps what the fight depends on: a body about 27 game pixels
// across the middle (radius 27, the circle that hurts is 25), the mouth on
// the front-left opening like today's (a wedge from his middle), the eye
// above it. Built like the game's models: one unit = one game pixel, y up,
// z towards the camera, the mouth towards -x.
import { Mesh, V } from '../../js/model.js';
import { R, bowl, hash, dir, waves, jawsSteps, cheek, bend, jawAngle, cone, teeth, eye, cracked, RIM, flatRamp, SHARED, rockjawJaws, rockjawMesh, LOOK as FAITHFUL_LOOK, VIEW_SPIN } from '../../js/rockjawart.js';
export { R, VIEW_SPIN };

// (the game builds him a slice at a time; here he's built in one go)
const run = (gen) => {
  let r = gen.next();
  while (!r.done) r = gen.next();
  return r.value;
};
function creature({ radius, skin, cut = 'gum', jaw, extras, lower = (p) => p, upper = (p) => p }) {
  const { up, low } = run(jawsSteps({ radius, skin, cut, extras }));
  const m = cheek();
  m.add(up, (p) => upper(bend(p, -jaw)));
  m.add(low, (p) => lower(bend(p, jaw)));
  return m;
}

// ============================================================ 1 Faithful
// Today's Rockjaw rebuilt as lit stone (the owner's pick: now the game's own
// model, js/rockjawart.js).
function faithful(mouth, damage) {
  return run(rockjawMesh(run(rockjawJaws(damage, true)), mouth));
}

// ============================================================ 2 Deep-sea
// An anglerfish of a rock: blue-black basalt, a jutting underbite with long
// glassy needle teeth, a throat glowing like coals, a pale eye, warm glowing
// spots down his flank and a lure hanging from his brow.
function deepSea(mouth, damage) {
  const lump = waves(4411, 7, 1.5, 5, 0.04);
  const eyeAt = dir(-0.3, 0.5, 0.81);
  const crack = cracked(57, damage);
  const spots = [];
  for (let i = 0; i < 9; i++) spots.push(dir(-0.2 + i * 0.12, -0.25 + Math.sin(i * 1.7) * 0.08, 0.9));
  const radius = (v) => {
    let k = 1 + lump(v);
    // a ridge of fins along the back
    const top = V.dot(v, dir(0.25, 1, 0.1));
    if (top > 0.9) k += (top - 0.9) * 0.9 * (0.5 + 0.5 * Math.sin(v[0] * 22));
    const e = 1 - V.dot(v, eyeAt);
    if (e < 0.02) k -= (1 - e / 0.02) * 0.06;
    if (damage > 1) k -= Math.max(0, 1 - (1 - V.dot(v, dir(0.5, 0.55, 0.65))) / 0.07) ** 2 * 0.12;
    return R * k;
  };
  const skin = (v) => {
    const c = crack(v);
    if (c === 2) return 'lava';
    if (c === 1) return 'lavaEdge';
    for (const s of spots) if (1 - V.dot(v, s) < 0.0011) return 'spot';
    return v[1] < -0.35 ? 'belly' : 'rock';
  };
  const jaw = jawAngle(mouth);
  return creature({
    radius, skin, jaw, cut: 'gumDeep',
    // the lower jaw juts out past the upper (an underbite)
    lower: (p) => (p[0] < 0 ? [p[0] * (1 + Math.min(1, -p[0] / R) * 0.16), p[1], p[2]] : p),
    extras: (up, low) => {
      teeth(up, low, { count: 11, len: 4.6, rad: 0.55, lowerLen: 6.2, mat: 'needle', missing: damage === 0 ? [] : damage === 1 ? [4] : [2, 4, 7, 9], lean: 0.1 });
      eye(up, eyeAt, radius(eyeAt), 2.0, { look: 'eyeDeep', slit: 'none', gone: damage > 0 });
      // coals in the throat
      low.ball([-R * 0.25, 1 - bowl(-R * 0.25, -R * 0.15), -R * 0.15], R * 0.3, 'ember', 'coals', { n: 10, m: 4, squash: [1.4, 0.35, 0.9], from: 0, to: Math.PI / 2 });
      // the lure: a stalk curling forward from the brow, a glowing bulb
      if (damage < 2) {
        const pts = [[-6, 25.5, 6], [-12, 29.5, 6], [-19, 30, 6], [-25, 27, 6], [-28.5, 22.5, 6]];
        for (let i = 0; i < pts.length - 1; i++) {
          const d = V.sub(pts[i + 1], pts[i]);
          cone(up, pts[i], d, Math.hypot(...d) + 0.6, 1.1 - i * 0.1, 'stalk', 'stalk' + i, 6);
        }
        up.ball([-29, 20.5, 6], 2.4, 'bulb', 'bulb', { n: 10, m: 6 });
      }
    },
  });
}
const DEEP_LOOK = {
  ...RIM,
  mats: {
    ...SHARED,
    rock: ['#0d0f17', '#1a1d2a', '#2c3142', '#465066', '#6f7d96'],
    belly: ['#120f16', '#221b24', '#382b33', '#55414a', '#7a5f66'],
    gumDeep: ['#1c0a10', '#341018', '#521a22', '#73282c', '#94403c'],
    needle: ['#4c5660', '#7f8c96', '#b5c2c8', '#dbe6ea', '#f5fbfc'],
    ember: ['#7a2416', '#b5401f', '#e06a2e', '#f59a4e', '#ffcf8a'],
    eyeDeep: flatRamp('#e8dcc0'),
    spot: flatRamp('#f2b25a'),
    stalk: ['#0d0f17', '#1a1d2a', '#2c3142', '#465066', '#6f7d96'],
    bulb: flatRamp('#ffd28a'),
  },
  flat: ['thr0', 'thr1', 'pupil', 'glint', 'lava', 'lavaEdge', 'eyeDeep', 'spot', 'bulb'],
};

// ============================================================ 3 Armoured
// Rock plates like a shell over a dark molten body, glowing seams between
// them, a row of horns along his back, a long crocodile jaw whose teeth show
// even when it's shut, and an amber reptile eye with a slit.
function armoured(mouth, damage) {
  // plates spread evenly over him (a jittered spiral), about 30 of them
  const seeds = [];
  const NP = 30;
  for (let i = 0; i < NP; i++) {
    const yy = 1 - (2 * (i + 0.5)) / NP;
    const rr = Math.sqrt(1 - yy * yy);
    const th = i * 2.39996 + hash(i, 77) * 0.5;
    seeds.push(dir(Math.cos(th) * rr + (hash(i, 78) - 0.5) * 0.15, yy, Math.sin(th) * rr));
  }
  const eyeAt = dir(-0.5, 0.42, 0.75);
  const lost = damage === 0 ? [] : damage === 1 ? [11, 17] : [8, 11, 14, 17, 21];
  const plateOf = (v) => {
    let best = -2;
    let second = -2;
    let id = 0;
    seeds.forEach((s, i) => {
      const d = V.dot(v, s);
      if (d > best) {
        second = best;
        best = d;
        id = i;
      } else if (d > second) second = d;
    });
    return { id, edge: best - second };
  };
  const radius = (v) => {
    const { id, edge } = plateOf(v);
    let k = 0.95;
    if (edge > 0.022 && !lost.includes(id)) k = 1.0 + Math.min(0.04, (edge - 0.022) * 0.5) + hash(id, 5) * 0.03;
    const e = 1 - V.dot(v, eyeAt);
    if (e < 0.025) k = Math.min(k, 0.97);
    return R * k;
  };
  const skin = (v) => {
    const { id, edge } = plateOf(v);
    if (edge <= 0.022 || lost.includes(id)) return damage > 0 && edge < 0.012 ? 'lava' : 'magma';
    return 'plate';
  };
  const jaw = jawAngle(mouth);
  // a longer snout: the front of both jaws stretched forward
  const snout = (p) => (p[0] < -R * 0.2 ? [p[0] + (p[0] + R * 0.2) * 0.13, p[1] * 0.9, p[2]] : p);
  return creature({
    radius, skin, jaw, cut: 'gum', upper: snout, lower: snout,
    extras: (up, low) => {
      // interlocking teeth, long enough to show outside the shut jaw
      teeth(up, low, { count: 8, len: 5.2, rad: 1.1, inset: 0.97, lean: -0.05, missing: damage === 0 ? [] : damage === 1 ? [3] : [1, 3, 6] });
      eye(up, eyeAt, radius(eyeAt), 2.2, { look: 'eyeAmber', slit: 'v', gone: damage > 0 });
      // horns along the back
      if (damage < 2) for (let i = 0; i < 5; i++) {
        const a = 1.15 + i * 0.32;
        const base = [Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92, 2];
        cone(up, base, [Math.cos(a) + 0.5, Math.sin(a), 0], 4.5 - Math.abs(i - 2) * 0.6, 1.5, 'horn', 'horn' + i, 6);
      }
      low.ball([-R * 0.32, 1 - bowl(-R * 0.32, -R * 0.08), -R * 0.08], R * 0.3, 'tongue', 'tongue', { n: 12, m: 4, squash: [1.25, 0.22, 0.75], from: 0, to: Math.PI / 2 });
    },
  });
}
const ARMOUR_LOOK = {
  ...RIM,
  mats: {
    ...SHARED,
    plate: ['#1d1a1c', '#35302f', '#57504a', '#827766', '#b0a088'],
    magma: ['#2a0c08', '#4e1a0e', '#7a2e14', '#a84a1c', '#d9762c'],
    horn: ['#544540', '#857263', '#b5a18a', '#dccbb0', '#f4e9d2'],
    eyeAmber: flatRamp('#f0a640'),
  },
  flat: ['thr0', 'thr1', 'pupil', 'glint', 'lava', 'lavaEdge', 'eyeAmber'],
};

export const DESIGNS = [
  { name: 'FAITHFUL', build: faithful, look: FAITHFUL_LOOK },
  { name: 'DEEP-SEA PREDATOR', build: deepSea, look: DEEP_LOOK },
  { name: 'ARMOURED BEAST', build: armoured, look: ARMOUR_LOOK },
];
