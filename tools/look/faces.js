// The story's people (STORY.md) as sculpted portraits, lit like the rest of
// the new look: tools/look/faces-sheet.mjs bakes them (not loaded by the game).
// A head is about 20 units tall, its middle at (0, 0), y up, z towards us.
import { ball, limb, box, ring, both, smin, sculpt } from './sculpt.mjs';

const M = (ramp, more = {}) => ({ ramp, ...more });
const C = (ramp, more = {}) => M(ramp, { soak: 0.35, ...more }); // (cloth: little of the lamplight)
// (a hollow that melts into the shape round it)
const carve = (f, g, k = 0.8) => (x, y, z) => {
  const a = f(x, y, z), b = -g(x, y, z);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};
const two = (f) => (x, y, z) => f(Math.abs(x), y, z); // (the same on both sides)
const any = (...fs) => (x, y, z) => { let d = 1e9; for (const f of fs) { const v = f(x, y, z); if (v < d) d = v; } return d; };
const above = (y0, tip = 0) => (x, y) => y0 + tip * Math.abs(x) - y; // (inside: higher than y0)

// Skin from dark to light.
const SKINS = {
  olive: ['#2c1518', '#4e2826', '#7d4636', '#ab6a4c', '#cf9066', '#e9b688', '#f8d8b0'],
  deep: ['#170d12', '#2c171a', '#4a2824', '#6d3f32', '#925a42', '#b57a58', '#d6a079'],
  brown: ['#1d0f13', '#3a1e1e', '#5f352a', '#885039', '#ad704c', '#cc9466', '#e8bd90'],
  pale: ['#33191f', '#5a3033', '#8a5148', '#b87a66', '#daa389', '#f0c8ac', '#fce6d2'],
};

// f: what makes this face this face (see PEOPLE).
function head(f) {
  const w = f.wide ?? 1, jw = f.jaw ?? 1, ey = 0.5, ex = f.eyes ?? 2.9, er = f.eye ?? 1.5;
  const open = f.open ?? 0.75; // how far the eyes are open
  const skull = smin(2.4,
    ball(0, 2.8, -0.8, 6.7 * w, 7.4, 7.5),
    ball(0, -3.6, 1.2, 5.1 * w * jw, 5.4, 5.6),
    two(ball(3.9 * w, -1.6, 3.9, 2.3, 2.0 * (f.cheek ?? 1), 2.2)),
    ball(0, -7.4 + (f.chinUp ?? 0), 4.0, 2.1 * jw, 1.7, 2.0));
  const brow = two(limb([0.9, 2.1, 6.7], [4.2, 2.0 + (f.browTip ?? 0) * 0.4, 5.2], 0.75 * (f.ridge ?? 1), 0.6));
  let face = smin(1.5, skull, brow);
  face = carve(face, two(ball(ex, ey, 7.5, 2.0, 1.35, 1.9)), 1.3);
  const nl = f.nose ?? 1, nw = f.noseW ?? 1;
  face = smin(1.0, face, limb([0, 1.6, 6.4], [0, -1.9 * nl, 8.2 + 0.4 * nl], 0.55 * nw, 0.95 * nw), two(ball(1.0 * nw, -2.2 * nl, 7.5, 0.75 * nw, 0.6, 0.8)));
  // the mouth: two lips and the line between them; smile lifts its corners
  const my = -4.7 + (f.mouthY ?? 0), mw = (f.mouth ?? 2.3), sm = f.smile ?? 0, gape = f.gape ?? 0, lip = f.lip ?? 1;
  const curl = (x) => my + sm * (x / mw) ** 2 * 0.9 + (f.smirk ?? 0) * (x / mw);
  const zAt = (x) => 6.75 - (x * x) * 0.13;
  const lips = (x, y, z) => {
    const cx = Math.max(-mw, Math.min(mw, x)), t = 1 - (cx / mw) ** 2;
    const up = Math.hypot(x - cx, (y - curl(cx) - 0.42 * lip - gape * 0.5 * t) * 1.1, z - zAt(cx)) - (0.22 + 0.34 * t) * lip;
    const lo = Math.hypot(x - cx, (y - curl(cx) + 0.5 * lip + gape * 0.9 * t) * 1.0, z - zAt(cx)) - (0.24 + 0.42 * t) * lip;
    return Math.min(up, lo) * 0.85;
  };
  face = smin(0.7, face, lips);
  const slit = (x, y, z) => { const cx = Math.max(-mw * 1.02, Math.min(mw * 1.02, x)), t = Math.max(0, 1 - (cx / mw) ** 2); return (Math.hypot(x - cx, Math.max(0, Math.abs(y - curl(cx) + gape * 0.2 * t) - gape * 0.75 * t), (z - zAt(cx) - 0.3) * 0.45) - 0.17) * 0.8; };
  face = carve(face, slit, 0.15);
  face = smin(1.2, face, two(ball(6.7 * w, -0.2, -0.6, 0.9, 2.1, 1.5)));
  const neck = limb([0, -5, -1.2], [0, -16, -2.2], 3.4 * (f.neck ?? 1), 4.0 * (f.neck ?? 1));
  const skin = smin(1.6, face, neck);

  const inLips = (x, y, z) => z > 4.5 && Math.abs(x) < mw * 1.05 && Math.abs(y - curl(x)) < (0.95 + gape) * lip * Math.sqrt(Math.max(0, 1.08 - (x / mw) ** 2));
  const browLine = (x, y, z) => {
    const a = Math.abs(x), u = (a - 1.25) / 3.6;
    if (z < 2 || u < 0 || u > 1) return false;
    const lift = (x < 0 ? f.browL : f.browR) ?? 0;
    const mid = 2.55 + (f.browUp ?? 0) + lift + (f.browTip ?? 0) * (u - 0.4) * 2 + Math.sin(u * 2.6) * 0.45;
    return Math.abs(y - mid) < (f.browFat ?? 0.42) * (1.1 - u * 0.65);
  };
  const skinM = (x, y, z) => {
    if (z > 3 && Math.hypot(x, (y - curl(x) + gape * 0.2) * 1.0) < 9 && slit(x, y, z) < 0.12) {
      return gape > 0.3 && y > curl(x) + gape * 0.15 ? (f.tooth && f.tooth(x) ? 'gold' : 'teeth') : 'mouth';
    }
    if (inLips(x, y, z)) return 'lip';
    if (f.brow !== false && browLine(x, y, z)) return 'browc';
    const m = f.marks && f.marks(x, y, z);
    if (m) return m;
    if (z > 1) for (const [x0, y0, x1, y1, side, mat = 'crease', fat = 0.17] of f.lines || []) { // (wrinkles and scars)
      const X = side ? x : Math.abs(x);
      const t = Math.max(0, Math.min(1, ((X - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2)));
      if (Math.hypot(X - x0 - (x1 - x0) * t, y - y0 - (y1 - y0) * t) < fat * (1.2 - Math.abs(t - 0.5))) return mat;
    }
    return 'skin';
  };
  // eyes: a white ball, a coloured ring that looks where it's told, a lid
  const [lx, ly] = f.look ?? [0, 0];
  const eyeM = (x, y, z) => {
    const s = x < 0 ? -1 : 1, dx = x - s * ex - lx * 0.55, dy = y - ey - ly * 0.45 + 0.05;
    const r = Math.hypot(dx, dy);
    if (Math.hypot(dx - 0.28, dy - 0.3) < 0.2) return 'glint';
    return r < 0.34 ? 'pupil' : r < 0.78 ? 'iris' : 'white';
  };
  const eyeballs = two(ball(ex, ey, 5.35, er, er, er));
  const lid = two(both(ball(ex, ey, 5.35, er + 0.24, er + 0.2, er + 0.26), above(ey + (open - 0.35) * 1.5, f.lidTip ?? 0)));
  const under = two(both(ball(ex, ey, 5.35, er + 0.2, er + 0.16, er + 0.2), (x, y) => y - (ey - 0.55 * open - 0.28)));
  const lash = two(both(ball(ex, ey, 5.35, er + 0.3, er + 0.26, er + 0.34), both(above(ey + (open - 0.35) * 1.5 - 0.02, f.lidTip ?? 0), (x, y) => y - (ey + (open - 0.35) * 1.5 + (f.lash ?? 0.2) + (f.lidTip ?? 0) * Math.abs(x)))));
  return [{ f: skin, m: skinM }, { f: eyeballs, m: eyeM }, { f: lid, m: 'skin' }, { f: under, m: 'skin' }, { f: lash, m: 'lash' }];
}
// Locks of hair: each [from, to, thick at the root, thick at the tip].
const locks = (list, k = 0.6) => smin(k, ...list.map(([a, b, r0, r1]) => limb(a, b, r0, r1)));

const BASE = {
  white: M(['#6a5a5c', '#a89a94', '#d8cec0', '#f4eee0']), pupil: M(['#08060a', '#0e0a10', '#140e16']), glint: M(['#fff4dc', '#fffaf0'], { lamp: '#fff4dc' }),
  mouth: M(['#1a0a10', '#260f16', '#34151c']), teeth: M(['#9a8c84', '#cfc4b4', '#f0e8d8']), gold: M(['#8a5a18', '#e0a83c', '#ffe08a'], { gloss: 0.6 }),
  steel: M(['#12141c', '#262a36', '#434959', '#697080', '#98a0b0', '#cdd3de'], { gloss: 0.4 }), dark: M(['#0a0a10', '#15161e', '#24262f', '#383b47', '#52566a']),
  amber: M(['#c87a2c', '#f0a848', '#ffd888', '#fff2cc'], { lamp: '#ffb050' }), red: M(['#a02c20', '#e0503a', '#ffa080'], { lamp: '#ff5a40' }),
};


// A feather from a to b, widest past the middle.
const blade3 = (a, b, w) => (x, y, z) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (l * l))); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, (z - a[2] - d[2] * t) * 2.2) - w * Math.sin(Math.min(1, t * 1.06 + 0.06) * Math.PI) ** 0.7 - 0.1; };
const ring3 = (cx, cy, cz, R, r) => (x, y, z) => Math.hypot(Math.hypot(x - cx, z - cz) - R, y - cy) - r; // (a hoop lying flat)
const bumpy = (f, a = 0.35, q = 2.1) => (x, y, z) => f(x, y, z) - a * Math.sin(x * q + z) * Math.sin(y * q * 1.1 + x) * Math.sin(z * q + y); // (fur, wool)
// Coats and collars.
const shoulders = (y = -17.4, w = 12.5, r = 4.6) => smin(2.5, limb([-w, y, -1.5], [w, y, -1.5], r), ball(0, y - 2, 0, 9.5, 6, 5.2));
const collarV = (r = 1.5, y = -12.6, out = 7.4, front = -16.2, z = 5.4) => any(limb([-out, y, -0.5], [-1.4, front, z], r, r * 0.85), limb([out, y, -0.5], [1.4, front, z], r, r * 0.85), limb([-out, y, -2.5], [out, y, -2.5], r));
const standUp = (r, y0, y1) => (x, y, z) => { const q = Math.hypot(x, (z + 1.4) * 1.05) - r - (y - y0) * 0.12; return Math.max(Math.abs(q) - 0.7, y0 - y, y - y1 - z * 0.12) * 0.8; };
const scalp = (up = 0, line = 2.6, slope = 0.72, grow = 0.75, w = 1) => both(ball(0, 3.0 + up, -1.1, (6.75 + grow) * w, 7.3 + grow, 7.4 + grow), (x, y, z) => line - y + Math.max(0, z - 1) * slope);
const HAIR = { brown: ['#0d080b', '#1c1216', '#30201f', '#4a3230', '#6b4a3a', '#906a4e'], black: ['#060509', '#0e0c13', '#1a1820', '#2a2832', '#40404e', '#5e6072'], silver: ['#24252e', '#474a56', '#747884', '#a2a7b0', '#cdd1d6', '#f0f2f2'], white: ['#3a3438', '#6c6468', '#a09898', '#cdc6c0', '#ebe6dc', '#fbf8f0'], ginger: ['#200c0a', '#421a10', '#6e2f18', '#9c4a22', '#c86c34', '#e89a5a'] };
const CLOTH = { navy: ['#080a12', '#111625', '#1c243a', '#2b3754', '#40507a', '#6076a4'], olive: ['#0e100a', '#1d2014', '#30341f', '#484e30', '#666c46', '#8c9266'], rust: ['#180a0a', '#341413', '#58221b', '#823626', '#ae5236', '#d47c54'], sand: ['#241a12', '#46341f', '#705433', '#9c7a4c', '#c6a270', '#e6cb9c'], coal: ['#07070b', '#101117', '#1c1e26', '#2c2f3a', '#424653', '#626774'], teal: ['#0a1414', '#142626', '#213e3c', '#325a55', '#4c7d74', '#74a598'], violet: ['#0e0a16', '#1c1428', '#302340', '#48365c', '#66507c', '#8c76a2'] };
const strands = (n, a) => (x, y, z) => Math.sin(x * n + Math.sin(z * 1.3 + y * 0.6) * 1.2) * a;
const comb = (f, n = 3.4, a = 0.12) => { const s = strands(n, a); return (x, y, z) => f(x, y, z) + s(x, y, z); };

export const PEOPLE = {
  // Jonah Pike: untidy hair, tired eyes, a patched flight jacket.
  drift: {
    say: 'DRIFT',
    face: { look: [0.25, 0], open: 0.62, browTip: -0.12, browFat: 0.56, browUp: -0.25, smirk: 0.14, jaw: 1.14, nose: 1.04, noseW: 1.0, lip: 0.56, mouth: 2.05, ridge: 1.15, neck: 1.12,
      lines: [[1.7, -1.5, 3.4, -1.9]],
      marks: (x, y, z) => (z > 1.5 && y < -2.9 && y > -9.5 && Math.hypot(x, (y + 4.6) * 1.1) > 2.5 && Math.abs(x) < 5.4 && (Math.floor(x * 3.6 + 90) + Math.floor(y * 3.6 + 90)) % 2 === 0 ? 'stubble' : null) },
    mats: { skin: M(SKINS.olive), stubble: M(['#22141a', '#392324', '#573630', '#7c4e3e', '#9c6c52', '#b88a6a', '#ccaa86']), hair: M(HAIR.brown), jacket: C(CLOTH.navy), fur: C(['#201814', '#3e3026', '#66543e', '#907a5a', '#b8a27c', '#d8c8a4']), patch: M(['#4a2410', '#8a4a1c', '#c47a34', '#eaa85a']) },
    more: () => [
      { f: comb(smin(0.9, scalp(0.2, 2.4), locks([
        [[-4.4, 8.6, 2], [-7.4, 5.0, 4.0], 2.1, 0.4], [[-2.6, 9.4, 2.6], [-5.4, 4.4, 6.7], 2.1, 0.3], [[-0.6, 9.8, 2.6], [-3.0, 4.6, 8.0], 2.0, 0.25], [[1.4, 9.8, 2.6], [-0.2, 5.4, 8.5], 2.0, 0.25], [[3.2, 9.4, 2.4], [3.4, 5.4, 7.6], 2.0, 0.3],
        [[4.8, 8.6, 1.4], [6.8, 4.4, 4.6], 2.0, 0.3], [[-1.6, 9.8, -1], [-4.8, 12.6, 0.8], 2, 0.3], [[1.6, 10.2, -1], [1.8, 13.2, 1.0], 2.1, 0.3], [[4.4, 9, -1], [7.8, 11.4, 0.2], 2, 0.3], [[-4.4, 9, -1], [-8.4, 9.8, 0.4], 2, 0.3],
        [[6.2, 5, -1], [7.5, 0.4, 1.8], 1.5, 0.3], [[-6.2, 5, -1], [-7.5, 0.4, 1.8], 1.5, 0.3]], 0.5))), m: 'hair' },
      { f: comb(bumpy(collarV(2.0, -11.8, 7.8, -15.6, 5.0), 0.22, 3.6), 5.2, 0.2), m: 'fur' },
      { f: shoulders(), m: (x, y, z) => (x > 5 && x < 9.4 && y < -15.4 && y > -18.8 && z > 0 ? 'patch' : 'jacket') },
      { f: limb([-7.0, 0.2, -0.4], [-7.7, 0.2, -0.4], 1.9), m: 'dark' }, { f: limb([-7.6, -1.2, 0.2], [-4.4, -6.0, 7.4], 0.25), m: 'steel' }, { f: ball(-4.1, -6.1, 7.5, 0.7, 0.5, 0.5), m: 'dark' }],
  },
  // Dagny Oyelaran: shaved sides, locs, a gold tooth and a cocky brow.
  magpie: {
    say: 'MAGPIE',
    face: { look: [0.3, 0.05], open: 0.62, lash: 0.42, lidTip: 0.05, browTip: 0.12, browFat: 0.36, browUp: 0.15, browL: 0.55, browR: -0.1, smirk: 0.55, smile: 0.35, gape: 0.42, jaw: 0.9, cheek: 1.1, nose: 0.88, noseW: 1.12, lip: 1.05, mouth: 2.3, ridge: 0.7, tooth: (x) => x > 0.2 && x < 0.95 },
    mats: { skin: M(SKINS.deep, { gloss: 0.12 }), hair: M(HAIR.black), fuzz: M(['#120b10', '#22161a', '#38241f', '#50342a', '#6a4836', '#866048', '#a07a5c']), suit: C(CLOTH.coal), white: C(['#4c484e', '#7a7476', '#a8a09c', '#cfc8be', '#ebe4d8']), feather: M(['#0c0c12', '#1c1d28', '#343848', '#565e78']), feath2: M(['#8a8890', '#c4c2c4', '#f2f0ea']) },
    more: () => [
      { f: scalp(0, 2.0, 0.95, 0.18), m: 'fuzz' },
      { f: locks([
        [[-1.5, 10.2, 3], [-2.6, 8.4, 6.6], 1.7, 1.0], [[1.0, 10.6, 3], [2.6, 7.8, 6.8], 1.7, 0.9], [[0, 10.6, 0], [0, 10.4, -5], 2.5, 2.2],
        [[1.6, 11, 1.5], [6.6, 9.2, 4.6], 1.4, 1.1], [[6.6, 9.2, 4.6], [8.8, 3.6, 4.4], 1.1, 0.9], [[8.8, 3.6, 4.4], [8.6, -3.4, 4.0], 0.9, 0.55],
        [[2.2, 11.2, 0], [8.2, 9.4, 1.6], 1.4, 1.1], [[8.2, 9.4, 1.6], [10.4, 3.0, 1.8], 1.1, 0.95], [[10.4, 3.0, 1.8], [10.4, -5.4, 1.4], 0.95, 0.55],
        [[2.2, 11, -2], [8.6, 9.0, -1.4], 1.4, 1.1], [[8.6, 9.0, -1.4], [11.2, 1.0, -1.2], 1.1, 0.9], [[11.2, 1.0, -1.2], [11, -7, -1], 0.9, 0.5], [[-1.5, 11, 1], [-4.2, 11.4, 1.4], 1.6, 0.8]], 0.35), m: (x, y) => (Math.abs(((y + 40) % 5.5) - 1) < 0.35 && x > 6 && y < 6 ? 'gold' : 'hair') },
      { f: any(ring(-7.4, -2.6, 0.2, 1.0, 0.22), ring(7.4, -2.6, 0.2, 1.0, 0.22)), m: 'gold' },
      { f: any(blade3([-6.6, 2.4, 1.0], [-9.6, 9.4, 0.2], 0.95), blade3([-6.8, 1.8, 0.4], [-11.2, 6.4, -0.4], 0.85)), m: (x, y) => (x < -9.0 || y > 8 ? 'feath2' : 'feather') },
      { f: collarV(1.35, -12.4, 7.0, -16.4, 5.0), m: 'white' }, { f: shoulders(), m: (x, y, z) => (Math.abs(x) > 8.6 && Math.abs(x) < 9.8 ? 'white' : 'suit') }],
  },
  // Captain Halima Stroud: silver hair, a high collar, an old burn.
  stroud: {
    say: 'STROUD',
    face: { look: [0.1, 0], open: 0.6, browTip: 0.1, browFat: 0.34, browUp: -0.15, smile: -0.35, jaw: 0.94, cheek: 1.12, nose: 1.02, noseW: 0.88, lip: 0.58, mouth: 1.95, ridge: 0.85,
      lines: [[1.75, -2.6, 2.7, -4.6], [4.5, 0.4, 5.7, 0.9], [4.5, -0.2, 5.6, -0.4], [1.5, -1.45, 3.4, -1.65], [0.5, 2.0, 0.62, 3.3]],
      marks: (x, y, z) => (x > 0.8 && y < -8.6 && y > -14 && Math.sin(x * 1.7 + y) + Math.sin(y * 2.1) * 0.7 > -0.2 ? 'burn' : null) },
    mats: { skin: M(SKINS.brown), crease: M(['#1d0f13', '#34191a', '#523026', '#734533', '#94603f', '#b07c54']), burn: M(['#2a1012', '#4c1f1e', '#7c382e', '#a85646', '#c87864', '#dc9a84']), hair: M(HAIR.silver), browc: M(['#4a4a54', '#7c7e88', '#a8aab0']), coat: C(CLOTH.navy), bar: M(['#8a5a1c', '#d8993c', '#ffd27a'], { gloss: 0.4 }), iris: M(['#1c140e', '#3a281a', '#5c4026']), lip: M(['#2e1418', '#54282a', '#7c4238', '#9c5c4a', '#b47660']) },
    more: () => [
      { f: comb(smin(1.0, scalp(0.2, 2.6, 0.95, 0.7), locks([[[-2.5, 10, 3], [-7.0, 6.6, 3.8], 2.0, 0.9], [[-1, 10.2, 3.5], [4.4, 8.6, 5.0], 2.0, 1.0], [[3, 10, 2.6], [7.3, 5.4, 2.8], 2.0, 0.8], [[6.6, 6, 0], [7.2, 1.0, 1.4], 1.4, 0.5], [[-6.6, 6, 0], [-7.2, 1.0, 1.4], 1.4, 0.5], [[-3, 9.6, 3.8], [0.6, 9.2, 5.4], 1.6, 0.8]], 0.8)), 4.2, 0.13), m: 'hair' },
      { f: standUp(5.2, -16.5, -10.6), m: (x, y, z) => (z > 1 && Math.abs(Math.abs(x) - 2.4) < 1.0 && y > -14.6 && y < -11.6 && Math.floor(y * 1.5 + 60) % 2 ? 'bar' : 'coat') },
      { f: shoulders(-18.4), m: (x) => (Math.abs(x) > 7.6 && Math.abs(x) < 8.5 ? 'bar' : 'coat') }],
  },
  // Oskar Pell: huge, grey beard, goggles, earplugs.
  pell: {
    say: 'PELL',
    face: { wide: 1.12, jaw: 1.2, look: [0.15, -0.05], open: 0.62, eye: 1.35, eyes: 3.1, browTip: -0.3, browFat: 0.72, browUp: -0.05, nose: 1.08, noseW: 1.5, mouth: 1.7, lip: 0.6, ridge: 1.25, neck: 1.4, smirk: 0.1,
      lines: [[4.8, 0.5, 6.2, 1.1], [4.8, -0.2, 6.2, -0.4], [1.7, -1.4, 3.8, -1.7], [0.6, 4.4, 4.2, 4.7], [0.6, 5.5, 3.6, 5.8]] },
    mats: { skin: M(['#30161a', '#582a2a', '#8a4840', '#b87058', '#d8957a', '#eeb898', '#fad8bc']), crease: M(['#2a1216', '#4a2224', '#743a34', '#9c5a48', '#bc7a60', '#d09a7c']), hair: M(HAIR.silver), browc: M(['#54565e', '#8a8c92', '#bcbec0']), lens: M(['#3a1c08', '#a85a18', '#f0a040', '#ffe0a0'], { gloss: 0.8 }), strap: M(['#1c120e', '#342218', '#523826', '#745236']), plug: M(['#a03c14', '#e8702c', '#ffa868']), overall: C(CLOTH.olive), shirt: C(CLOTH.rust), iris: M(['#1c2a34', '#365060', '#5c8090']) },
    more: () => [
      { f: comb(bumpy(smin(1.6, ball(0, -8.4, 4.0, 5.6, 4.0, 4.0), two(limb([6.9, 0.2, 0.6], [4.8, -6.6, 3.2], 1.2, 2.4)), ball(0, -11.4, 4.2, 3.6, 3.0, 2.8)), 0.25, 2.2), 3.0, 0.2), m: 'hair' },
      { f: comb(two(limb([0.5, -3.7, 8.3], [3.9, -4.8, 6.7], 0.95, 0.45)), 4, 0.1), m: 'hair' },
      { f: two(limb([7.7, 3.0, -1.0], [7.9, 0.8, -1.8], 1.3, 0.9)), m: 'hair' },
      { f: two(ring(3.1, 6.4, 6.4, 2.0, 0.62)), m: 'steel' }, { f: two(ball(3.1, 6.4, 6.1, 1.8, 1.8, 0.8)), m: 'lens' }, { f: limb([-1.2, 6.5, 7.3], [1.2, 6.5, 7.3], 0.45), m: 'steel' },
      { f: both(ball(0, 2.9, -0.8, 7.9, 7.9, 8.0), (x, y) => Math.abs(y - 6.1) - 0.8), m: 'strap' },
      { f: two(ball(8.0, -0.2, 0.1, 0.8, 0.75, 0.8)), m: 'plug' },
      { f: shoulders(-18, 14.5, 5.4), m: (x, y, z) => (Math.abs(Math.abs(x) - 5.6) < 1.7 && z > 0 ? 'overall' : 'shirt') }],
  },
  // Zuri Baptiste: big headphones, two puffs of hair, never sleeps.
  minnow: {
    say: 'MINNOW',
    face: { wide: 1.0, jaw: 0.94, look: [0.2, 0.15], open: 0.98, eye: 1.72, eyes: 3.0, lash: 0.3, browTip: 0.05, browFat: 0.36, browUp: 0.75, nose: 0.78, noseW: 0.98, smile: 0.85, gape: 0.62, mouth: 2.2, lip: 0.72, ridge: 0.45, cheek: 1.12, chinUp: 0.4, neck: 0.86,
      marks: (x, y, z) => (z > 4 && y < -0.7 && y > -2.4 && [[1.9, -1.3], [2.7, -1.7], [3.5, -1.2], [2.3, -2.1], [0.4, -1.1]].some(([a, b]) => Math.hypot(Math.abs(x) - a, y - b) < 0.2) ? 'crease' : null) },
    mats: { skin: M(SKINS.brown), crease: M(['#2a1512', '#472820', '#6a3e2c', '#865238', '#a0683e']), hair: M(['#0a0608', '#1a1012', '#2e1c1a', '#462c24', '#644232', '#846048']), can: M(['#2a1410', '#5a2c1c', '#96502c', '#cc7c44', '#eeaa6e'], { gloss: 0.3 }), hood: C(CLOTH.teal), string: M(['#a8a090', '#e0d8c4', '#fbf6e6']) },
    more: () => [
      { f: bumpy(smin(1.2, scalp(0.3, 2.8, 0.75, 0.8), locks([[[-3, 9.4, 3], [-5.6, 5.8, 5.4], 1.8, 0.8], [[1.5, 9.8, 3.6], [-1.6, 6.8, 7.2], 1.8, 0.8], [[3.6, 9.2, 3], [5.8, 5.8, 5.2], 1.8, 0.8]], 0.8)), 0.3, 2.4), m: 'hair' },
      { f: bumpy(any(ball(-7.6, 10.2, -1.4, 4.2, 4.0, 4.0), ball(7.6, 10.2, -1.4, 4.2, 4.0, 4.0)), 0.5, 2.0), m: 'hair' },
      { f: (x, y, z) => Math.max(Math.abs(Math.hypot(x, y - 2.0) - 9.1) - 0.55, Math.abs(z + 0.6) - 1.1, 1 - y) * 0.85, m: 'dark' },
      { f: two(limb([7.2, 0, -0.4], [9.2, 0, -0.4], 2.9)), m: 'can' }, { f: two(limb([9.2, 0, -0.4], [10.4, 0, -0.4], 1.6)), m: 'amber' },
      { f: limb([-9, -2, 0.6], [-4.4, -6.4, 7.2], 0.25), m: 'steel' }, { f: ball(-4.1, -6.5, 7.4, 0.75, 0.55, 0.55), m: 'dark' },
      { f: bumpy(collarV(2.1, -12.0, 7.6, -15.6, 4.6), 0.12, 1.6), m: 'hood' }, { f: shoulders(-18, 11), m: 'hood' }, { f: any(limb([-1.5, -15.4, 6.6], [-1.9, -20, 6.4], 0.3), limb([1.5, -15.4, 6.6], [1.9, -20, 6.4], 0.3)), m: 'string' }],
    view: { mid: [0, 0.4] },
  },
  // Anselm Crane, the Voice: gaunt, polite, amber light under his skin.
  crane: {
    say: 'CRANE',
    face: { wide: 0.94, jaw: 0.84, look: [0.1, 0], open: 0.7, eye: 1.42, browTip: -0.35, browFat: 0.26, browUp: 0.2, nose: 1.14, noseW: 0.82, cheek: 0.55, lip: 0.45, mouth: 1.95, smile: 0.4, ridge: 1.25, neck: 0.78,
      lines: [[1.7, -1.9, 2.9, -4.4], [4.0, -0.9, 3.2, -5.6], [0.6, 4.6, 3.6, 4.5], [4.4, 0.5, 5.6, 1.0],
        [2.2, 9.2, 3.6, 6.2, 1, 'vein', 0.2], [3.6, 6.2, 3.0, 4.4, 1, 'vein', 0.18], [3.6, 6.2, 5.2, 3.6, 1, 'vein', 0.2], [5.2, 3.6, 5.4, 0.6, 1, 'vein', 0.18], [5.4, 0.6, 4.4, -2.6, 1, 'vein', 0.18], [4.4, -2.6, 4.6, -5.6, 1, 'vein', 0.16], [2.4, -9.6, 3.0, -13.5, 1, 'vein', 0.22], [3, -13.5, 1.6, -17, 1, 'vein', 0.2]] },
    mats: { skin: M(['#1c1720', '#352a34', '#574650', '#7e6a70', '#a6938f', '#c8b8ac', '#e6dccc']), crease: M(['#17131b', '#2a212b', '#453842', '#64535a', '#867472', '#a59590']), hair: M(HAIR.white), browc: M(['#8a8284', '#bab2ae', '#dcd6cc']), iris: M(['#e08a30', '#ffb858', '#ffe09a'], { lamp: '#ffb050' }), pupil: M(['#7a3410', '#8a4014'], { lamp: '#a04a18' }), vein: M(['#d8782a', '#ffb050', '#ffdc90'], { lamp: '#ffa040' }), robe: C(CLOTH.coal), trim: M(['#5a3414', '#a4682a', '#e0a04c'], { gloss: 0.4 }), ember: M(['#5e2408', '#9c4414', '#d87a28', '#f6a848', '#ffd07c', '#fff0c4'], { gloss: 0.5, soak: 0.5 }) },
    more: () => [
      { f: comb(any(two(limb([6.4, 5.4, -2.2], [7.6, -5.6, -1.4], 1.5, 0.9)), two(limb([7.0, 3.4, -3], [8.8, -9.6, -1.6], 1.4, 0.4)), two(limb([5.6, 7, -3], [7.4, 0, -2], 1.6, 1.2)), limb([0, 7, -7], [0, -8, -6.4], 5.4, 4.0)), 3.6, 0.16), m: 'hair' },
      { f: any(limb([5.9, 6.6, 2.4], [8.4, 11.0, 2.4], 0.95, 0.1), limb([6.2, 5.4, 2.6], [10.2, 7.8, 3.0], 0.85, 0.1), limb([5.2, 8.0, 1.8], [5.8, 12.4, 1.2], 0.8, 0.1)), m: 'ember' },
      { f: standUp(6.0, -17, -9.4), m: (x, y) => (y > -10.4 ? 'trim' : 'robe') }, { f: shoulders(-18.6, 12), m: 'robe' }],
    lamps: [[-2, -15, 14, 21, '#ff9a3c', 0.75], [7.5, 8.5, 5, 7, '#ffa040', 0.5]],
  },
  // Grice, pirate king of Rust Moon: vain, funny, his moustache waxed.
  grice: {
    say: 'GRICE',
    face: { wide: 1.03, jaw: 1.02, look: [0.35, 0.1], open: 0.6, browTip: 0.3, browFat: 0.5, browUp: 0.15, browL: 0.7, nose: 1.22, noseW: 1.12, mouth: 1.9, smirk: 0.3, smile: 0.5, gape: 0.35, lip: 0.6, cheek: 1.1, tooth: (x) => x < -0.3 && x > -1.1,
      lines: [[4.6, 0.6, 5.8, 1.2], [4.6, 0, 5.8, 0], [1.8, -1.9, 3.2, -4.0], [2.6, -0.4, 4.6, -3.6, 1, 'scar', 0.2]] },
    mats: { skin: M(SKINS.olive.map((c, i) => ['#2e1414', '#54271f', '#86472f', '#b46c42', '#d6925c', '#ecb67c', '#f8d6a6'][i])), scar: M(['#5a2c28', '#9a5c4c', '#d49c80', '#f4ccb0']), hair: M(HAIR.black), scarf: C(CLOTH.rust.map((c, i) => ['#1c080a', '#401014', '#6e1c1c', '#9c302a', '#c64c3a', '#e27a5c'][i]), { soak: 0.5 }), scarf2: M(['#6a4a1c', '#b8843a', '#ecc070']), coat: C(CLOTH.sand), brass: M(['#5a3410', '#a86e26', '#e4b050', '#ffe4a0'], { gloss: 0.6 }) },
    more: () => [
      { f: smin(0.8, both(ball(0, 3.4, -1, 7.9, 8.2, 8.4), (x, y, z) => 3.6 - y + Math.max(0, z - 2) * 0.12 - Math.abs(x) * 0.12), (x, y, z) => (Math.hypot((Math.hypot(x, z + 0.6) - 7.6), (y - 4.3 + Math.abs(x) * 0.14)) - 0.95) * 0.9, limb([6.8, 3.6, -3], [11.4, -1.0, -2.0], 1.5, 0.9), limb([7, 3.4, -3.6], [12.4, 2.0, -3.4], 1.4, 0.7)), m: (x, y, z) => (Math.sin(x * 1.5 + 0.6) * Math.sin(y * 1.5) * Math.sin(z * 1.5 + 0.9) > 0.42 ? 'scarf2' : 'scarf') },
      { f: comb(two(any(limb([0.3, -3.5, 8.4], [2.6, -3.9, 7.4], 0.72, 0.5), limb([2.6, -3.9, 7.4], [4.6, -3.0, 6.9], 0.5, 0.3), limb([4.6, -3.0, 6.9], [5.0, -1.7, 7.2], 0.3, 0.16), limb([5.0, -1.7, 7.2], [4.2, -1.3, 7.7], 0.16, 0.1))), 4, 0.05), m: 'hair' },
      { f: smin(0.5, limb([0, -6.6, 6.7], [0, -10.2, 7.2], 1.0, 0.15)), m: 'hair' }, { f: two(limb([6.7, 2.8, 0.6], [6.4, -2.6, 1.6], 1.0, 0.3)), m: 'hair' },
      { f: any(ring(-7.5, -2.8, 0.2, 1.25, 0.26)), m: 'gold' },
      { f: comb(collarV(2.3, -11.6, 9.4, -15.8, 4.8), 1.2, 0.1), m: 'coat' }, { f: shoulders(-18), m: (x, y) => (Math.abs(x) > 7.4 && Math.abs(x) < 10.8 && Math.floor(x * 1.2 + 60) % 2 ? 'brass' : 'coat') }],
  },
  // Teague, the foreman: gaunt, one eye, frost-scarred.
  teague: {
    say: 'TEAGUE',
    face: { wide: 0.99, jaw: 1.06, look: [0.2, 0], open: 0.55, browTip: 0.45, browFat: 0.55, browUp: -0.45, nose: 1.1, noseW: 1.25, cheek: 0.7, mouth: 2.1, smile: -0.6, lip: 0.5, ridge: 1.4, neck: 1.1,
      lines: [[1.8, -1.8, 3.0, -4.6], [4.0, -1.4, 3.6, -5.4], [0.4, 1.9, 0.6, 3.2], [-4.6, 3.6, -1.6, -3.4, 1, 'frost', 0.24], [-3.0, 0.2, -5.0, -2.4, 1, 'frost', 0.2], [-2.0, -2.2, -4.4, -4.6, 1, 'frost', 0.18]],
      marks: (x, y, z) => (z > 1 && y < -3 && y > -9.8 && Math.hypot(x, (y + 4.7) * 1.1) > 2.5 && (Math.floor(x * 3.6 + 90) + Math.floor(y * 3.6 + 90)) % 2 === 0 ? 'stubble' : null) },
    mats: { skin: M(['#231a24', '#43323c', '#6e525a', '#9a7876', '#c09e94', '#dcc2b2', '#f2e2d2']), crease: M(['#1c151e', '#33262f', '#543e46', '#775b5c', '#977a74', '#b09488']), stubble: M(['#262028', '#443a42', '#665860', '#8a7c7e', '#a89c98', '#c4bab0']), frost: M(['#4a6a8a', '#8ab4cc', '#c8e4ee', '#f2fafc']), hair: M(HAIR.ginger), hat: M(['#4a2a08', '#8a5614', '#c88a24', '#f0b83c', '#ffdc84'], { gloss: 0.35 }), stripe: M(['#0a0a0e', '#1a1a20', '#2c2c34']), patch: M(['#0c0a0c', '#1c1819', '#302a2a', '#4a4040']), coat: C(CLOTH.coal), hi: C(['#4a2808', '#8a5210', '#cc8420', '#eeb040']), iris: M(['#2c4654', '#5a8494', '#9ac4cc']) },
    more: () => [
      { f: smin(0.5, both(ball(0, 4.0, -1, 8.1, 8.0, 8.5), (x, y) => 4.0 - y), (x, y, z) => { const q = Math.hypot(x / 8.6, (z + 0.2) / 10.2); return Math.max((q - 1) * 8.6, Math.abs(y - 4.1) - 0.45) * 0.8; }, limb([0, 11.8, -1], [0, 9.6, 5.6], 1.0, 0.8)), m: (x, y, z) => (y > 4.9 && y < 6.5 && z > 1 && Math.floor((x + y) / 1.3 + 60) % 2 ? 'stripe' : 'hat') },
      { f: limb([0, 7.4, 6.4], [0, 7.5, 7.2], 1.9, 1.9), m: 'steel' }, { f: ball(0, 7.5, 8.9, 1.5, 1.5, 0.7), m: 'amber' },
      { f: both(ball(-2.9, 0.4, 5.5, 2.5, 2.2, 1.95), (x, y) => y - 2.1), m: 'patch' }, { f: limb([-4.8, 1.6, 5.6], [-7.2, 3.8, 0], 0.3), m: 'patch' }, { f: limb([-1.0, 1.6, 7.0], [4.4, 4.2, 5.6], 0.28), m: 'patch' },
      { f: two(limb([6.9, 3.4, -0.4], [7.0, -2.8, 0.8], 1.15, 0.5)), m: 'hair' }, { f: comb(smin(0.4, limb([-1.4, -6.9, 6.2], [-1.2, -9.8, 6.0], 1.0, 0.2), limb([0, -7.2, 6.6], [0.2, -10.8, 6.6], 1.1, 0.2), limb([1.4, -6.9, 6.2], [1.6, -9.6, 6.0], 1.0, 0.2)), 3, 0.1), m: 'hair' },
      { f: standUp(6.4, -17, -12.2), m: 'coat' }, { f: shoulders(-18.2, 13.5, 5), m: (x) => (Math.abs(x) > 5.4 && Math.abs(x) < 7.6 ? 'hi' : 'coat') }],
    lamps: [[-2, -15, 14, 21, '#6aa8d8', 0.45]],
  },
  // General Holt of the Iron Wolves: upright, grey, honourable.
  holt: {
    say: 'HOLT',
    face: { wide: 1.02, jaw: 1.1, look: [0.05, 0], open: 0.58, browTip: 0.12, browFat: 0.55, browUp: -0.3, nose: 1.1, noseW: 1.15, mouth: 1.7, smile: -0.15, lip: 0.5, ridge: 1.2, neck: 1.15,
      lines: [[1.9, -1.9, 3.2, -4.4], [4.6, 0.4, 5.9, 0.9], [4.6, -0.3, 5.9, -0.5], [0.45, 1.9, 0.6, 3.2]] },
    mats: { skin: M(SKINS.deep.map((c, i) => ['#180f14', '#30201f', '#523429', '#7a5040', '#a07258', '#c0957a', '#dcb89e'][i])), crease: M(['#140c11', '#251818', '#402821', '#5e3d32', '#7c5744', '#96705c']), hair: M(HAIR.silver), browc: M(['#54565e', '#8a8c92', '#bcbec0']), cap: C(['#08090d', '#13151c', '#22252f', '#363b48', '#505666', '#727a8c'], { gloss: 0.2 }), band: M(['#5a2608', '#a84c14', '#e47c2a', '#ffae5c']), peak: M(['#060609', '#101118', '#1e2029', '#3a3e4c', '#767e92'], { gloss: 0.7 }), coat: C(CLOTH.coal), red: BASE.red },
    more: () => [
      { f: any((x, y, z) => Math.max((Math.hypot(x / 8.0, (z + 0.7) / 8.4) - 1) * 8, Math.abs(y - 5.4) - 1.5) * 0.85, both(ball(0, 7.7 , -0.2, 10.4, 2.7, 10.0), (x, y, z) => 6.6 - y - z * 0.05)), m: (x, y, z) => (y < 6.6 && y > 4.6 ? 'band' : 'cap') },
      { f: (x, y, z) => { const q = Math.hypot(x / 7.2, (z - 2.6) / 7.6); return Math.max((q - 1) * 7, Math.abs(y - 4.0 + (z - 5) * 0.42) - 0.4, 5.6 - z) * 0.7; }, m: 'peak' },
      { f: any(blade3([-3.0, 7.4, 8.4], [0, 5.4, 8.9], 0.7), blade3([3.0, 7.4, 8.4], [0, 5.4, 8.9], 0.7), ball(0, 5.7, 8.6, 1.0, 1.2, 0.7)), m: 'steel' },
      { f: comb(two(limb([0.3, -3.6, 8.2], [3.3, -4.6, 6.8], 0.8, 0.35)), 4.4, 0.08), m: 'hair' }, { f: two(limb([6.9, 3.0, -0.4], [6.9, -1.6, 1.0], 1.05, 0.5)), m: 'hair' }, { f: comb(ball(0, -7.9, 5.4, 1.7, 1.5, 1.1), 4, 0.1), m: 'hair' },
      { f: standUp(6.2, -17, -11.0), m: (x, y, z) => (z > 1 && Math.abs(Math.abs(x) - 3.2) < 1.1 && y > -15 && y < -12.6 ? 'band' : 'coat') }, { f: shoulders(-18.4, 13.5, 5), m: (x) => (Math.abs(x) > 8 && Math.abs(x) < 9.2 ? 'band' : 'coat') }],
    lamps: [[-2, -15, 14, 21, '#ff8a3c', 0.4]],
    view: { mid: [0, -0.6] },
  },
  // The Overseer: Goodlight's machine manager, a smile on a screen.
  overseer: {
    say: 'OVERSEER', machine: true,
    mats: { skin: M(CLOTH.coal), hair: M(HAIR.black), shell: C(['#1e1a16', '#4a4238', '#7c705e', '#aca08a', '#d8ccb4', '#f2ead8'], { gloss: 0.3 }), glass: M(['#0e0a06', '#1c140a', '#2a1e0e'], { lamp: '#ffb050' }), smile: M(['#ffb850', '#ffd480', '#ffeab8'], { lamp: '#ffb850' }), logo: M(['#8a4a14', '#d88a30', '#ffc068']) },
    more: () => {
      const face = (x, y) => { const a = Math.abs(x); if (Math.hypot((a - 3.0) / 0.95, (y - 2.6) / 1.7) < 1) return true; const q = Math.hypot(x, y - 1.6); return q > 4.6 && q < 5.9 && y < -0.6; };
      return [
        { f: box(0, 0.6, 0, 8.6, 8.0, 5.4, 1.6), m: 'shell' },
        { f: box(0, 0.9, 5.2, 6.9, 6.1, 0.9, 0.7), m: (x, y) => (face(x, y) ? 'smile' : 'glass') },
        { f: any(limb([-6.8, -6.3, 5.4], [-5.2, -6.3, 5.4], 0.35), ball(6.4, -6.3, 5.4, 0.5, 0.5, 0.4)), m: 'red' },
        { f: any(limb([3.8, 8, -1], [6.4, 12.2, -1.6], 0.35), ball(6.4, 12.4, -1.6, 0.8)), m: 'steel' }, { f: any(limb([-9, 1, -1], [-10.4, 1, -1], 2.6, 2.2), limb([9, 1, -1], [10.4, 1, -1], 2.6, 2.2)), m: 'dark' },
        { f: any(...[-9.0, -10.6, -12.2, -13.8].map((y) => ring3(0, y, -1, 2.0, 0.85))), m: 'steel' },
        { f: smin(1.2, limb([-10, -18, -1], [10, -18, -1], 3.6), ball(0, -19, 0, 7, 5, 5)), m: 'shell' }, { f: ball(5.4, -16.6, 3.2, 1.6, 1.6, 0.9), m: 'logo' }];
    },
    lamps: [],
  },
  // Bram Oyelaran, the Scrap King: Magpie's brother, half of him wreckage.
  bram: {
    say: 'BRAM',
    face: { wide: 1.02, jaw: 1.12, look: [0.3, 0.1], open: 1.12, eye: 1.55, browTip: -0.25, browFat: 0.5, browUp: 0.35, nose: 0.98, noseW: 1.3, cheek: 0.72, mouth: 2.2, smile: -0.25, gape: 0.35, lip: 0.85, ridge: 1.1, neck: 1.15,
      lines: [[1.8, -1.9, 3.0, -4.6], [2.2, -1.0, 4.0, -1.5], [0.7, 4.4, 3.8, 4.8]] },
    mats: { skin: M(SKINS.deep), crease: M(['#120a0f', '#221416', '#3a1f1d', '#563128', '#754835', '#926047']), hair: M(['#08070a', '#141218', '#25222a', '#3c3840', '#5c585e', '#86828a']), plate: M(['#14100f', '#2c2320', '#4c3c34', '#70594a', '#987c66', '#c4aa90'], { gloss: 0.3 }), plate2: M(['#10141a', '#212a34', '#384654', '#566878', '#7e92a0', '#b0c0ca'], { gloss: 0.3 }), rust: M(['#241008', '#4e2210', '#84401c', '#b8642e', '#e09250']), cloth: C(CLOTH.coal) },
    more: () => [
      { f: comb(bumpy(smin(1.0, scalp(0.2, 3.0, 0.8, 0.9), locks([[[-4, 9, 2], [-8.6, 7.4, 3.0], 1.8, 0.4], [[-2, 10, 2], [-5.0, 12.2, 3.4], 1.8, 0.4], [[1, 10.4, 2], [0.4, 13.2, 3.0], 1.8, 0.3], [[-6.6, 5, 0], [-8.8, 1.2, 1.6], 1.5, 0.4], [[-1.4, 9.8, 3.8], [-3.6, 6.4, 7.4], 1.6, 0.4]], 0.6)), 0.25, 2.6), 3.2, 0.15), m: 'hair' },
      { f: comb(bumpy(smin(1.0, ball(0, -8.4, 4.0, 4.7, 2.7, 3.4), two(limb([6.4, 0, 0.8], [4.4, -6.8, 3.2], 0.9, 1.7)), two(limb([0.5, -3.6, 7.9], [2.9, -5.6, 6.6], 0.6, 0.6)), limb([-1, -9, 5], [-1.6, -13.2, 5.4], 1.9, 0.3), limb([1.4, -9, 5], [1.8, -12.6, 5.4], 1.8, 0.3)), 0.25, 2.8), 3.4, 0.18), m: 'hair' },
      { f: both(ball(0.1, 2.0, -0.4, 7.5, 9.0, 8.3), (x, y, z) => Math.max(1.0 + Math.sin(y * 0.9) * 0.45 - x, -y - 3.4, (x - 1) * -0.1)), m: (x, y, z) => (Math.hypot((x - 2.9) * 1, y - 0.5) < 2.2 ? 'plate2' : y > 5.2 + Math.sin(x) * 0.5 ? 'plate2' : (Math.sin(x * 1.3 + y * 0.7) > 0.72 ? 'rust' : 'plate')) },
      { f: ring(2.9, 0.5, 7.4, 1.75, 0.5), m: 'steel' }, { f: ball(2.9, 0.5, 7.2, 1.35, 1.35, 0.8), m: 'red' },
      { f: any(...[[1.9, 7.4, 6.2], [1.5, 4.0, 7.5], [5.6, 4.2, 5.0], [6.3, -1.6, 3.6], [1.9, -2.6, 7.6], [5.0, 7.6, 3.8]].map(([x, y, z]) => ball(x, y, z, 0.42, 0.42, 0.42))), m: 'steel' },
      { f: any(limb([6.8, 4.6, -1], [10.6, 11.4, -2], 0.4, 0.25), limb([7.4, 2, -1], [9.2, 2.2, -1], 1.7, 1.3)), m: 'steel' },
      { f: any(limb([5.4, -3.2, 5.0], [8.4, -13, 3.4], 0.5, 0.5), limb([4.4, -3.4, 5.6], [6.4, -14, 5.2], 0.42, 0.42)), m: 'rust' },
      { f: any(limb([-9, -13.6, 0], [-1, -17.6, 5], 1.8, 1.5), limb([10, -12.6, 0], [2.0, -17.6, 5], 2.4, 1.6)), m: (x) => (x > 0 ? 'plate' : 'cloth') }, { f: shoulders(-18), m: (x) => (x > 3 ? 'plate2' : 'cloth') }],
    lamps: [[-2, -15, 14, 19, '#ff7a3c', 0.35], [2.9, 0.5, 10.5, 7, '#ff4a30', 0.7]],
  },
};
// How a face changes with what's said (added to the face's own numbers).
export const MOODS = { // (`to`: exactly this, whatever the face's own is)
  calm: {},
  smile: { smile: 0.75, browUp: 0.25, open: -0.06 },
  shock: { open: 0.42, browUp: 0.95, mouth: -0.55, to: { gape: 1.05, smile: -0.1, smirk: 0 } },
  angry: { browTip: 0.55, browUp: -0.45, open: -0.06, to: { gape: 0.42, smile: -0.45, smirk: 0.05 } },
  sad: { browTip: -0.6, browUp: 0.25, open: -0.14, to: { gape: 0, smile: -0.5, smirk: 0 }, lookDown: 1 },
};
export function portrait(name, { size = 34, k = 4, mood = 'calm', over = {} } = {}) {
  const p = PEOPLE[name];
  const f = { ...p.face };
  const { to, lookDown, ...more } = MOODS[mood];
  for (const [q, v] of Object.entries(more)) f[q] = (f[q] ?? { open: 0.75, mouth: 2.3 }[q] ?? 0) + v;
  if (lookDown) f.look = [f.look?.[0] ?? 0, -0.75];
  Object.assign(f, to);
  Object.assign(f, over);
  const mats = { ...BASE, ...p.mats };
  mats.crease ??= M(mats.skin.ramp.slice(0, -1)); mats.browc ??= M(mats.hair.ramp.slice(0, 4)); mats.lash ??= M(['#0a0608', '#140c0e']); mats.iris ??= M(['#3a2410', '#7a4e1e', '#b8803a']);
  mats.lip ??= M(mats.skin.ramp.map((c) => '#' + [1, 3, 5].map((i, n) => Math.round(parseInt(c.slice(i, i + 2), 16) * [0.86, 0.66, 0.66][n]).toString(16).padStart(2, '0')).join('')));
  return sculpt({ parts: [...(p.machine ? [] : head(f)), ...p.more(f)], lamps: p.lamps ?? [[-2, -15, 14, 21, '#ff9a3c', 0.6]] },
    { w: size, h: size, k, scale: size / 29, mats, yaw: -0.46, tilt: 0.05, sun: [-0.72, 0.5, 0.42], base: 0.07, rim: '#8fb4e6', rimAt: [0.92, 0.2, -0.25], rimMix: 0.55, rimFrom: 0.55, rimZ: 0.5, mid: [0, -1.2], crease: 1.1, ...p.view });
}
