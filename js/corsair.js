import { Mesh } from './model.js?v=0.41.0';

// Your ship in the new look: the Corsair (the owner's pick, after five
// rounds of designs: tools/look/ship-designs*.js, round 4's "N"). A dark
// gunmetal fighter with amber light: a hooked armoured nose with a lit
// eye-slit, inverted gull wings (down to a bend, then up and out) with an
// engine slung under each bend, glowing cannon rods along the wingtips,
// an amber band across each wing and a blade on its spine.
// One unit = one game pixel at scale 1 (the game draws it at 0.84), the
// nose towards +x, y up, z towards the camera (the near wing is +z).

export const CORSAIR_MAT = {
  hull: ['#1b1c25', '#32343f', '#525566', '#7f8498', '#b6bbcc'],
  belly: ['#0d0e14', '#191a22', '#262833', '#383b4a', '#4e5264'],
  dark: ['#0b0c12', '#15161e', '#22232e', '#33354a', '#4a4d66'],
  trim: ['#4a2e1a', '#8a5a2e', '#c98f4a', '#e3a857', '#f2cf8a'],
  glass: ['#1a0e10', '#3a1a16', '#6a321e', '#b0602e', '#f2b25a'],
  metal: ['#141824', '#2a2c38', '#46444d', '#6d6a73', '#a7a4ad'],
  glow: ['#c98f4a', '#e3a857', '#f2cf8a', '#f6dcae', '#efe3cf'],
  energy: ['#f2a860', '#f2b870', '#ffd59a', '#ffe9c4', '#fff6e4'],
};
// Where its two engines' flames start (the back of each bell).
export const CORSAIR_ENGINES = [[-10.8, -2.2, -4.0], [-10.8, -2.2, 4.0]];
// Its parts that break away as pieces when it's destroyed: each wing with
// its engine (far, near), the rest is the body.
export const CORSAIR_WING = /^(wIn|wOut|band|eng|pod|rod|rodLit)/;

const mirror = (fn) => [-1, 1].forEach(fn);
const body = (m, st, mat, n = 8, pow = 0.5) => m.lathe(st, n, mat, (r, i, up) => 'b' + r + (up ? 'u' : 'd'), { pow });
// an engine bell pointing back with its glowing core
function engine(m, x, y, z, r, part) {
  m.lathe([[x - 0.15, r * 0.8, r * 0.8, y], [x + 0.7, r, r, y], [x + 2.4, r * 0.92, r * 0.92, y]], 8, 'metal', part, { cz: z });
  m.ball([x - 0.2, y, z], r * 0.68, 'glow', part + 'core', { n: 8, m: 4, squash: [0.35, 1, 1] });
}

export function buildCorsair() {
  const m = new Mesh();
  body(m, [[-10, 1.6, 1.9, 0.6], [-7, 2.3, 2.4, 0.6], [-2, 2.2, 2.2, 0.4], [2.5, 1.7, 1.7, 0.1], [6, 1.1, 1.2, -0.5], [9, 0.45, 0.55, -1.3], [10.9, 0.05, 0.1, -1.95]],
    (r, i, up) => (!up ? 'belly' : r === 4 && (i === 1 || i === 2) ? 'trim' : r === 1 ? 'dark' : 'hull'), 8, 0.6);
  m.lathe([[1, 0.05, 0.9, 1.6], [2.5, 0.5, 1.0, 1.45], [5.2, 0.32, 0.7, 0.82], [6.4, 0.05, 0.2, 0.45]], 6, 'glass', 'eye', { pow: 0.6 });
  mirror((s) => {
    const up = [0, 0.3, 0];
    // inverted gull wing: down to the bend, then up and out
    m.plate([-7, 0.0, 2.1 * s], [0.5, -0.1, 1.9 * s], [-2.8, -1.7, 4.0 * s], [-7.8, -1.7, 4.0 * s], up, 'hull', 'wIn' + s, 'dark');
    m.plate([-7.8, -1.7, 4.0 * s], [-2.8, -1.7, 4.0 * s], [-6.8, -0.4, 9.8 * s], [-9.4, -0.4, 9.8 * s], up, 'hull', 'wOut' + s, 'dark');
    m.plate([-7.9, -1.55, 4.8 * s], [-4.0, -1.55, 4.8 * s], [-4.9, -1.15, 6.2 * s], [-8.3, -1.15, 6.2 * s], [0, 0.34, 0], 'trim', 'band' + s);
    // an engine under each bend
    engine(m, -10.6, -2.2, 4.0 * s, 0.95, 'eng' + s);
    m.lathe([[-8.2, 0.9, 0.9, -2.2], [-3.2, 0.75, 0.75, -2.2], [-2, 0.3, 0.3, -2.2]], 8, 'hull', 'pod' + s, { cz: 4.0 * s });
    // glowing cannon rods along the tips
    m.lathe([[-9.6, 0.32, 0.32, -0.35], [-1.2, 0.26, 0.26, -0.35]], 6, 'metal', 'rod' + s, { cz: 9.9 * s });
    m.box([-6.6, -0.6, 9.9 * s - 0.27], [-1.0, -0.1, 9.9 * s + 0.27], 'energy', 'rodLit' + s);
  });
  m.plate([-8.4, 2.4, 0.15], [-3, 2.1, 0.15], [-7.6, 4.0, 0.15], [-9.4, 4.0, 0.15], [0, 0, -0.3], 'dark', 'spine', 'trim');
  m.ball([-10.1, 0.6, 0], 1.3, 'dark', 'tailCap', { n: 8, m: 4, squash: [0.4, 1, 1.2] });
  return m;
}
