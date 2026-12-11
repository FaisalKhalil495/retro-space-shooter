// The Mesa Titan, second design: the owner's pick "2" of four lean designs
// (Google's Nano Banana, art/rust-moon/boss/owner-titan2.jpg, 864 x 1152;
// the owner found the first one, owner-titan.png, too bulky). A hunched
// stalker of canyon stone on a machine skeleton: spiked stone plates along
// its back, a skull-like head thrust forward with glowing eyes and fangs,
// machinery showing through its ribs, a glowing seam in its chest, long
// clawed arms (crystals on the knuckles).
//
// Traced by hand into the parts that move apart in the fight (head, brow,
// body, each arm and hand); what each pixel is made of (stone, machinery,
// glow) and its light and shadow come from the picture, mapped onto the
// game's own colours. Things the fight adds (bigger crystals, the eyes
// blazing, cracks, the heart) are drawn as our own shapes on top.

const ell = (cx, cy, rx, ry) => ({ ell: [cx, cy, rx, ry] });
function crystal(tip, base, w, part) {
  const [tx, ty] = tip;
  const [bx, by] = base;
  const mx = (tx + bx) / 2;
  const my = (ty + by) / 2;
  const l = Math.hypot(by - ty, tx - bx) || 1;
  const nx = ((by - ty) / l) * w;
  const ny = ((tx - bx) / l) * w;
  const L = [mx - nx, my - ny];
  const R = [mx + nx, my + ny];
  return [
    { m: 'crystal', t: 2, poly: [tip, R, base, L], part },
    { m: 'crystal', t: 0, poly: [tip, [mx, my], L], part },
    { m: 'crystal', t: 1, poly: [[mx, my], base, L], part },
  ];
}

// The parts, traced over the picture (later ones are on top).
export const PARTS = {
  body: [[230, 200], [300, 140], [420, 70], [560, 90], [650, 150], [770, 190], [760, 240], [810, 330], [835, 430], [790, 440], [740, 420], [700, 415], [652, 430], [642, 560], [612, 640], [640, 700], [692, 760], [692, 1010], [600, 1010], [560, 880], [440, 870], [382, 980], [342, 1010], [205, 1010], [222, 960], [300, 800], [340, 720], [390, 650], [380, 600], [345, 600], [345, 430], [300, 420], [300, 300], [290, 230]],
  armR: [[650, 430], [700, 418], [740, 445], [762, 465], [802, 455], [818, 560], [792, 602], [772, 700], [762, 800], [740, 812], [692, 800], [652, 700], [642, 600], [662, 560]],
  handR: [[700, 800], [712, 822], [692, 856], [688, 960], [662, 988], [598, 964], [588, 860], [640, 806]],
  armL: [[285, 420], [342, 430], [348, 520], [332, 600], [302, 642], [262, 692], [222, 762], [180, 790], [140, 780], [150, 700], [200, 622], [250, 582], [270, 500]],
  handL: [[180, 772], [228, 800], [232, 880], [218, 962], [150, 968], [98, 905], [92, 830], [130, 780]],
  head: [[100, 300], [130, 250], [180, 213], [232, 188], [292, 228], [302, 300], [302, 392], [262, 432], [200, 447], [150, 442], [128, 402], [104, 352]],
};
// What the picture covers (game pixels = picture pixels x SCALE).
export const FRAME = [88, 60, 840, 1010];
export const SCALE = 0.105;
// Where things are, in the picture: the eyes, the seam (its heart), the
// hands' crystals.
export const SPOTS = { eye: [212, 306], heart: [440, 478], handL: [120, 850], handR: [700, 905] };

// state: { eye: 0..1, crystalsL / crystalsR: [1, 1, 1], stage: 0..2, heart: 0..1 }
export function stalkerShapes(state = {}) {
  const { eye = 0, crystalsL = [1, 1, 1], crystalsR = [1, 1, 1], stage = 0, heart = 0 } = state;
  const S = [];
  const add = (...a) => S.push(...a);
  // the traced parts, filled from the picture
  for (const part of ['body', 'armR', 'handR', 'armL', 'handL', 'head']) add({ m: 'auto', part, poly: PARTS[part] });
  // the brow over its eyes: it lifts as the eyes blaze open
  const lift = eye * 22;
  add({ m: 'auto', part: 'brow', so: [0, lift], poly: [[108, 300 - lift], [150, 262 - lift], [232, 250 - lift], [272, 282 - lift], [252, 298 - lift], [196, 296 - lift], [140, 322 - lift]] });
  // its eyes: glowing slits; open, they blaze wide
  if (eye > 0) add({ m: 'eye', t: 2, part: 'eyes', ...ell(212, 306, 18 + eye * 8, 11 + eye * 7) }, { m: 'eye', t: 0, part: 'eyes', ...ell(212, 306, 8, 5) });
  else add({ m: 'eye', t: 1, part: 'eyes', poly: [[192, 312], [222, 296], [234, 302], [208, 318]] }, { m: 'eye', t: 0, part: 'eyes', poly: [[200, 310], [222, 300], [226, 303], [207, 313]] });
  // stage 2: cracks of light across its stone; stage 3: the heart blazes
  if (stage > 0) for (const [a, b] of [[[340, 470], [400, 520]], [[520, 380], [600, 420]], [[480, 600], [560, 640]], [[600, 200], [680, 250]]]) add({ m: 'glow', t: 1, part: 'body', line: [...a, ...b, 6] });
  if (stage === 2 && heart > 0) add({ m: 'glow', t: 2, part: 'body', ...ell(440, 478, 34 + heart * 10, 44 + heart * 10) }, { m: 'glow', t: 1, part: 'body', ...ell(440, 478, 22 + heart * 6, 30 + heart * 6) }, { m: 'glow', t: 0, part: 'body', ...ell(440, 478, 10 + heart * 4, 14 + heart * 4) });
  // the crystals on its knuckles, bigger than in the picture (its main weak
  // spot): pointing out from each hand; a broken one leaves a dark stub
  const crystals = [
    ['L', [[96, 818], [138, 836]], crystalsL[0]], ['L', [[92, 852], [136, 856]], crystalsL[1]], ['L', [[100, 888], [140, 876]], crystalsL[2]],
    ['R', [[634, 846], [606, 944]], crystalsR[0]], ['R', [[664, 862], [638, 962]], crystalsR[1]], ['R', [[694, 874], [672, 964]], crystalsR[2]],
  ];
  crystals.forEach(([side, [tip, base], whole], i) => {
    const part = 'crystal' + side + (i % 3);
    if (whole >= 1) add(...crystal(tip, base, 15, part));
    else if (whole > 0) add(...crystal([base[0] + (tip[0] - base[0]) * whole * 0.7, base[1] + (tip[1] - base[1]) * whole * 0.7], base, 6 + 6 * whole, part).map((s) => ({ ...s, m: 'dim' })));
    else add({ m: 'mech', t: 3, part, ...ell(base[0], base[1], 8, 7) });
  });
  return S;
}

// ---- painting it as pixel art ----
export const RAMPS = {
  stone: ['#eca878', '#c47a4e', '#874630', '#431f1e'],
  mech: ['#a49e98', '#6c6664', '#423e40', '#1c181c'],
  glow: ['#fff4b0', '#ffc838', '#f28a16', '#b4520e'],
  eye: ['#fff6c0', '#ffd040', '#f29a20', '#b4600e'],
  crystal: ['#fff6c0', '#ffd448', '#f2a428', '#b06c14'],
  dim: ['#9a6a3a', '#6e4626', '#4a2c18', '#2a1810'],
  ink: '#120a12',
};
function inPoly(x, y, pts) {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
function covers(s, x, y) {
  if (s.poly) return inPoly(x, y, s.poly);
  if (s.ell) return ((x - s.ell[0]) / s.ell[2]) ** 2 + ((y - s.ell[1]) / s.ell[3]) ** 2 <= 1;
  if (s.line) {
    const [x0, y0, x1, y1, wd] = s.line;
    const dx = x1 - x0, dy = y1 - y0;
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - x0 - t * dx, y - y0 - t * dy) <= wd / 2;
  }
  return false;
}
function boxOf(s) {
  if (s.poly) {
    const xs = s.poly.map((p) => p[0]);
    const ys = s.poly.map((p) => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  if (s.ell) return [s.ell[0] - s.ell[2], s.ell[1] - s.ell[3], s.ell[0] + s.ell[2], s.ell[1] + s.ell[3]];
  const l = s.line;
  return [Math.min(l[0], l[2]) - l[4], Math.min(l[1], l[3]) - l[4], Math.max(l[0], l[2]) + l[4], Math.max(l[1], l[3]) + l[4]];
}
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const isBack = (c) => c[2] > c[0] + 4 && c[0] < 64; // the picture's dark blue background
// What the picture shows at a spot, in the game's colours: [ramp, shade] or null.
function fromPicture(c) {
  const [r, g, b] = c;
  if (isBack(c)) return null;
  const L = 0.3 * r + 0.59 * g + 0.11 * b;
  if (r > 225 && g > 160 && b < 150) return ['glow', L > 230 ? 0 : 1];
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  if (sat < 34) return ['mech', L > 118 ? 0 : L > 82 ? 1 : L > 46 ? 2 : 3];
  return ['stone', L > 148 ? 0 : L > 108 ? 1 : L > 62 ? 2 : 3];
}
// Paint the shapes (only the parts `only` passes) at fineness k: { w, h, data }.
export function paintStalker(shapes, k, sample, only = () => true, frame = FRAME, scale = SCALE) {
  const [X0, Y0, X1, Y1] = frame;
  const w = Math.round((X1 - X0) * scale * k);
  const h = Math.round((Y1 - Y0) * scale * k);
  const list = shapes.filter((s) => only(s.part));
  const boxes = list.map(boxOf);
  const step = 1 / (scale * k);
  const col = new Array(w * h).fill(null);
  for (let j = 0; j < h; j++) {
    const y = Y0 + (j + 0.5) * step;
    for (let i = 0; i < w; i++) {
      const x = X0 + (i + 0.5) * step;
      for (let n = list.length - 1; n >= 0; n--) {
        const bx = boxes[n];
        if (x < bx[0] || x > bx[2] || y < bx[1] || y > bx[3] || !covers(list[n], x, y)) continue;
        const s = list[n];
        if (s.m === 'auto') {
          const so = s.so || [0, 0];
          // (four samples across the pixel, so the shading isn't speckled)
          const acc = [0, 0, 0];
          for (const [dx, dy] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
            const c = sample(x + so[0] + dx * step, y + so[1] + dy * step);
            acc[0] += c[0] / 4; acc[1] += c[1] / 4; acc[2] += c[2] / 4;
          }
          const got = fromPicture(acc);
          if (!got) break; // (the picture's background: left clear)
          col[j * w + i] = RAMPS[got[0]][got[1]];
        } else col[j * w + i] = RAMPS[s.m][s.t];
        break;
      }
    }
  }
  const data = new Uint8ClampedArray(w * h * 4);
  const ink = hex(RAMPS.ink);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const o = (j * w + i) * 4;
      const c = col[j * w + i];
      if (c) {
        const v = hex(c);
        data[o] = v[0]; data[o + 1] = v[1]; data[o + 2] = v[2]; data[o + 3] = 255;
        continue;
      }
      // a dark outline round the outside
      let near = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + dx, b = j + dy;
        if (a >= 0 && b >= 0 && a < w && b < h && col[b * w + a]) near = true;
      }
      if (near) { data[o] = ink[0]; data[o + 1] = ink[1]; data[o + 2] = ink[2]; data[o + 3] = 255; }
    }
  }
  return { w, h, data };
}
