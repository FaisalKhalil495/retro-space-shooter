import { PAL } from './config.js?v=0.56.2';
import { Mesh, renderModel } from './model.js?v=0.56.2';
import { MAT as SHIP_MAT } from './shipmodel.js?v=0.56.2';
import { CORSAIR_MAT } from './corsair.js?v=0.56.2';
import { softLight } from './fx.js?v=0.56.2';
import { drawText } from './font.js?v=0.56.2';
import { newPicture } from './picture.js?v=0.56.2';

// Pickups, power-ups and special weapons in the new look (finishing level
// 1's redesign, step 3). The rules stay as they are: power-ups are ROUND
// orbs (they work as you fly through them), special weapons come in SQUARE
// capsules with their letter; same sizes (9 x 9), same places.
//   orbs      glass spheres lit from the level's sun, the icon embossed in
//             cream, a soft halo of their colour
//   capsules  metal cartridges: a steel bevel round a coloured panel with
//             its letter, a light strip along the top
//   shield    a bubble of faint hexagon cells round your ship, bright where
//             the sun catches it, its hits left as three lights on the rim
//   wingman   a small 3D drone in your ship's paint (the Corsair's), its
//             engine glowing
//   rockets   slim 3D missiles (steel body, red nose, fins) trailing fire
//             and smoke
//   bomb      a shockwave of light: a white-hot edge over a warm band,
//             sparks riding it
//   laser     a beam of layered light: a white-hot core in a blue sheath,
//             pulses running along it, a star at the muzzle

const K = PAL.ink;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const LIGHT = [0.42, -0.62, 0.66]; // (x right, y down, z towards you) the sun: up and to the right

// A picture size x size game pixels, painted at fineness k; `paint` gets
// the sharp canvas's context, scaled so 1 unit = 1 game pixel.
function picture(k, w, h, paint, sharpen = false) {
  const hi = newPicture();
  hi.width = Math.round(w * k);
  hi.height = Math.round(h * k);
  const c = hi.getContext('2d');
  paint(c, hi);
  if (sharpen) crisp(hi);
  const lo = newPicture();
  lo.width = w;
  lo.height = h;
  lo.hi = hi;
  return lo;
}
// Every pixel fully solid or fully clear (crisp pixel art).
function crisp(hi) {
  const c = hi.getContext('2d');
  const d = c.getImageData(0, 0, hi.width, hi.height);
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] >= 128 ? 255 : 0;
  c.putImageData(d, 0, 0);
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// ---- orbs ----
export const ORB_RAMP = {
  shield: ['#1a2440', '#2c3d6a', '#4a66a0', '#7f9fd0', '#c6d8f2'],
  repair: ['#3a0f14', '#6a1f24', '#a8322a', '#d9604a', '#f2a58a'],
  spread: ['#4a2a10', '#8a5a20', '#c98f3a', '#e8b860', '#f8e0a8'],
  rapid: ['#3e1608', '#7a2e14', '#c0542a', '#ec8a4a', '#fcc490'],
  wingman: ['#20283a', '#3a4660', '#5f7090', '#93a6c4', '#d4deec'],
};
export const ORB_LIGHT = { shield: 'cool', repair: 'red', spread: 'amber', rapid: 'warm', wingman: 'pale' };
const ICONS = {
  shield: { d: 'M5 1 L8.8 2.4 L8.4 5.8 Q7.6 8.4 5 9.4 Q2.4 8.4 1.6 5.8 L1.2 2.4 Z', fill: false },
  repair: { d: 'M5 1 L5 9 M1 5 L9 5', fill: false },
  spread: { d: 'M1.2 5 L9 5 M1.2 5 L8.6 1.4 M1.2 5 L8.6 8.6', fill: false },
  rapid: { d: 'M6.6 0.6 L2.2 5.6 L5.2 5.6 L3.4 9.6 L8.2 4 L5.2 4 Z', fill: true },
  wingman: { d: 'M1 1.2 L9.4 5 L1 8.8 L3.2 5 Z', fill: true },
};
// A glass sphere, 9 x 9: shaded pixel by pixel as a ball lit by the sun
// (five shades with a dither, like the models), a white glint, a warm rim
// on the sun's side, the icon embossed (an ink shadow under cream). Two
// frames: steady, and lit up (the old blink).
function orb(k, kind, lit) {
  const ramp = ORB_RAMP[kind].map(hex);
  return picture(k, 9, 9, (c, hi) => {
    const W = hi.width;
    const img = c.createImageData(W, W);
    const R = 4.5 * k;
    const put = (i, [r, g, b]) => {
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    };
    for (let y = 0; y < W; y++) {
      for (let x = 0; x < W; x++) {
        const dx = (x + 0.5 - W / 2) / R;
        const dy = (y + 0.5 - W / 2) / R;
        const d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        const i = (y * W + x) * 4;
        if (d2 > 0.84) {
          put(i, hex(K)); // its dark edge
          continue;
        }
        const nz = Math.sqrt(1 - d2);
        const shade = Math.max(0, dx * LIGHT[0] + dy * LIGHT[1] + nz * LIGHT[2]);
        const dither = BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47;
        let level = Math.max(0, Math.min(4, Math.floor(0.6 + shade * 3.6 + dither * 0.5 + (lit ? 0.9 : 0))));
        // (a warm rim where the sun catches its edge)
        if (d2 > 0.6 && dx * LIGHT[0] + dy * LIGHT[1] > 0.35) {
          put(i, hex('#ffcf8a'));
          continue;
        }
        // (the glint)
        if ((dx - 0.32) ** 2 + (dy + 0.4) ** 2 < 0.035) {
          put(i, hex('#ffffff'));
          continue;
        }
        put(i, ramp[level]);
      }
    }
    c.putImageData(img, 0, 0);
    // The icon, embossed: an ink shadow, then cream.
    const icon = ICONS[kind];
    const path = new Path2D(icon.d);
    for (const [off, col] of [[0.35, K], [0, '#fff4e0']]) {
      c.save();
      c.scale(k, k);
      c.translate(2 + off, 2 + off);
      c.scale(0.5, 0.5);
      if (icon.fill) {
        c.fillStyle = col;
        c.fill(path);
      } else {
        c.strokeStyle = col;
        c.lineWidth = 2;
        c.lineJoin = 'round';
        c.lineCap = 'round';
        c.stroke(path);
      }
      c.restore();
    }
    crisp(hi);
  });
}

// ---- capsules ----
export const CAP_COLOR = {
  bomb: ['#5e1b22', '#a8322a', '#d9604a', '#f2a58a'],
  rockets: ['#5a3414', '#a8662a', '#e3a857', '#f8d89a'],
  laser: ['#1d2a4a', '#3a5a94', '#6f94cc', '#c6d8f2'],
  ammo: ['#5a3a1a', '#a87a3a', '#e8b860', '#f8e0a8'],
  life: ['#4a4438', '#9a907c', '#e8dcc4', '#fff8ea'],
};
export const CAP_LIGHT = { bomb: 'red', rockets: 'amber', laser: 'cool', ammo: 'amber', life: 'hot' };
const CAP_LABEL = { bomb: 'B', rockets: 'R', laser: 'L', ammo: 'A', life: '+' };
const STEEL = ['#1d2030', '#3a3e52', '#6a7088', '#a4abc2', '#dfe4f0'];
// A metal cartridge, 9 x 9: a dark edge, a steel bevel (lit top-left, dark
// bottom-right), the coloured panel shaded top to bottom with its letter,
// and a light strip across the top (bright in the "lit" frame).
function capsule(k, kind, lit) {
  const col = CAP_COLOR[kind];
  return picture(k, 9, 9, (c) => {
    c.scale(k, k);
    const rr = (x, y, w, h, r, fill) => {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
    };
    rr(0, 0, 9, 9, 1.4, K);
    // the bevel: light from the top-left, shadow bottom-right
    rr(0.4, 0.4, 8.2, 8.2, 1.1, STEEL[1]);
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(9, 0);
    c.lineTo(0, 9);
    c.closePath();
    c.clip();
    rr(0.4, 0.4, 8.2, 8.2, 1.1, STEEL[3]);
    c.restore();
    rr(0.9, 0.9, 7.2, 7.2, 0.8, STEEL[2]);
    // the panel
    rr(1.5, 2.4, 6, 5.1, 0.5, col[lit ? 2 : 1]);
    rr(1.5, 2.4, 6, 2.0, 0.5, col[lit ? 3 : 2]);
    // the light strip
    rr(2.0, 1.05, 5, 0.9, 0.4, lit ? '#fff8ea' : col[3]);
    // rivets
    c.fillStyle = STEEL[4];
    c.fillRect(1.0, 7.6, 0.5, 0.5);
    c.fillRect(7.5, 7.6, 0.5, 0.5);
    drawText(c, CAP_LABEL[kind], 2.25, 2.6, K);
  }, true);
}

// ---- the shield: a hexagon bubble (painted once), lit live ----
function bubble(k) {
  const S = 28;
  return picture(k, S, S, (c) => {
    c.scale(k, k);
    c.translate(S / 2, S / 2);
    c.save();
    c.beginPath();
    c.arc(0, 0, 11.6, 0, Math.PI * 2);
    c.clip();
    // faint cells
    c.strokeStyle = '#8fb4e8';
    c.lineWidth = 0.3;
    const r = 2.6;
    for (let row = -6; row <= 6; row++) {
      for (let col = -6; col <= 6; col++) {
        const x = col * r * 1.5;
        const y = row * r * Math.sqrt(3) + (col & 1 ? (r * Math.sqrt(3)) / 2 : 0);
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
        }
        c.closePath();
        c.stroke();
      }
    }
    c.restore();
  });
}
// Draws the shield round your ship. hits: how many it can still take (its
// rim lights); flash: it just took one; t: the time (for the shimmer).
export function drawShield(ctx, k, cx, cy, t, flash, hits) {
  const A = gearArt(k);
  const S = A.bubble;
  ctx.globalAlpha = flash > 0 ? 0.75 : 0.32 + Math.sin(t * 3) * 0.06;
  ctx.drawImage(S, Math.round((cx - 14) * k) / k, Math.round((cy - 14) * k) / k);
  ctx.globalAlpha = 1;
  // the rim: pale all round, bright on the sun's side
  ctx.strokeStyle = flash > 0 ? '#ffffff' : '#9fc0ec';
  ctx.lineWidth = flash > 0 ? 1 : 0.5;
  ctx.globalAlpha = flash > 0 ? 1 : 0.75;
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#e6f0ff';
  ctx.lineWidth = 0.75;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(cx, cy, 12, -1.45, -0.35);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // its hits left: lights on the rim, turning slowly
  for (let i = 0; i < hits; i++) {
    const a = t * 0.8 + (i * Math.PI * 2) / 3;
    const x = cx + Math.cos(a) * 12;
    const y = cy + Math.sin(a) * 12;
    ctx.fillStyle = K;
    ctx.fillRect(Math.round((x - 1) * k) / k, Math.round((y - 1) * k) / k, 2, 2);
    ctx.fillStyle = '#dfeaff';
    ctx.fillRect(Math.round((x - 0.6) * k) / k, Math.round((y - 0.6) * k) / k, 1.2, 1.2);
  }
}

// ---- 3D bits: the wingman drone and the rocket ----
const GEAR_LOOK = {
  mats: { ...SHIP_MAT, red: ['#3a0f14', '#6a1f24', '#a8322a', '#d9604a', '#f2a58a'] },
  light: [0.2, 0.66, 0.72],
  rim: [0.8, 0.5, -0.33],
  rimColor: '#ffcf8a',
  flat: ['glow'],
  ink: '#090a14',
};
// the wingman drone wears your ship's paint (the Corsair's gunmetal and amber)
const DRONE_LOOK = { ...GEAR_LOOK, mats: { ...CORSAIR_MAT, amber: CORSAIR_MAT.trim } };
function droneMesh() {
  const m = new Mesh();
  m.lathe([[-3.2, 0.9, 1.0], [-2.2, 1.7, 1.8], [0.6, 1.9, 2.0], [2.6, 1.3, 1.3], [3.6, 0.5, 0.5]], 8, (r) => (r === 0 ? 'metal' : 'hull'), 'body');
  m.ball([0.9, 0.9, 0], 1.3, 'glass', 'eye', { n: 8, m: 4, squash: [1.3, 0.8, 1], to: Math.PI * 0.55 });
  for (const s of [-1, 1]) m.plate([-2.4, -0.2, 1.4 * s], [0.6, -0.2, 1.6 * s], [-0.6, -0.4, 4.0 * s], [-2.8, -0.4, 4.0 * s], [0, 0.35, 0], 'hull', 'fin' + s, 'amber');
  m.ball([-3.4, 0, 0], 0.8, 'glow', 'engine', { n: 6, m: 3 });
  m.lathe([[2.0, 0.3, 0.3, -1.2], [4.4, 0.28, 0.28, -1.2]], 5, 'metal', 'gun');
  return m;
}
function rocketMesh() {
  const m = new Mesh();
  m.lathe([[-3.2, 0.55, 0.55], [-2.6, 0.75, 0.75], [1.4, 0.75, 0.75], [2.6, 0.45, 0.45], [3.4, 0.05, 0.05]], 6, (r) => (r >= 2 ? 'red' : 'hull'), 'body');
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const p = (x, r) => [x, Math.cos(a) * r, Math.sin(a) * r];
    m.plate(p(-3.2, 0.6), p(-1.6, 0.6), p(-2.6, 1.9), p(-3.6, 1.9), [0.15, 0, 0], 'amber', 'fin' + i);
  }
  return m;
}

const cache = new Map();
// Everything above at fineness k (painted once, the first time it's asked
// for: as a level starts).
export function gearArt(k) {
  let a = cache.get(k);
  if (a) return a;
  const drone = droneMesh();
  const rocket = rocketMesh();
  a = {
    orb: Object.fromEntries(Object.keys(ORB_RAMP).map((kind) => [kind, [orb(k, kind, false), orb(k, kind, true)]])),
    capsule: Object.fromEntries(Object.keys(CAP_COLOR).map((kind) => [kind, [capsule(k, kind, false), capsule(k, kind, true)]])),
    bubble: bubble(k),
    // the drone, faced right, banking a little either way (3 frames)
    drone: [-1, 0, 1].map((b) => renderModel(drone, { w: 12, h: 10, k, scale: 1.15, cx: 6, cy: 5, spin: [['x', 0.4 + b * 0.25]], flip: false }, DRONE_LOOK)),
    // the rocket, turned to 16 headings
    rocket: Array.from({ length: 16 }, (_, i) => renderModel(rocket, { w: 9, h: 9, k, scale: 0.95, cx: 4.5, cy: 4.5, spin: [['x', (i * 0.7) % 3], ['z', (-i * Math.PI * 2) / 16]], flip: false, noFlash: true }, GEAR_LOOK)),
  };
  cache.set(k, a);
  return a;
}

// ---- light-made weapons ----
const lights = new Map();
const light = (hexc, size) => {
  const key = hexc + size;
  if (!lights.has(key)) lights.set(key, softLight(hexc, size));
  return lights.get(key);
};
// The bomb's shockwave at radius r (it fades as it spreads to `max`): a
// warm band of light, a white-hot leading edge, sparks riding it.
export function drawBomb(ctx, x, y, r, max, t) {
  const f = Math.max(0, 1 - r / max);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [w, col, a] of [[9, '#c8553f', 0.22], [5, '#f2864e', 0.35], [2.2, '#ffd9a0', 0.7], [0.8, '#ffffff', 0.9]]) {
    ctx.strokeStyle = col;
    ctx.globalAlpha = a * f;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.1, r - w * 0.3), 0, Math.PI * 2);
    ctx.stroke();
  }
  // a soft glow filling the middle as it leaves
  if (r < 50) {
    ctx.globalAlpha = 0.5 * (1 - r / 50);
    // (a light picture about the size it's drawn at on screen, so it's
    // never stretched blurry: 32 to 512 pixels across)
    const px = r * 2.4 * ctx.getTransform().a;
    let S = 32;
    while (S < 512 && S < px) S *= 2;
    ctx.drawImage(light('#ffcf8a', S), x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
  }
  ctx.globalAlpha = f;
  ctx.fillStyle = '#fff1cf';
  for (let i = 0; i < 24; i++) {
    const a = i * 0.2618 + t * 0.6 + (i & 1) * 0.12;
    const rr = r + ((i * 7) % 5) - 2;
    ctx.fillRect(x + Math.cos(a) * rr - 0.5, y + Math.sin(a) * rr - 0.5, 1, 1);
  }
  ctx.restore();
}
// The laser from (x0, y) to the right edge (w): layered light, pulses
// running along it, a star at its muzzle. t: how long it's been firing;
// life: how long it lasts (it narrows as it ends).
export function drawLaser(ctx, x0, y, w, t, life) {
  const end = t > life - 0.15 ? Math.max(0.2, (life - t) / 0.15) : 1;
  const flick = 0.85 + Math.sin(t * 90) * 0.15;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [h, col, a] of [[7, '#3a5a94', 0.35], [4.4, '#6f94cc', 0.55], [2.6, '#c6d8f2', 0.8], [1.1, '#ffffff', 1]]) {
    ctx.globalAlpha = a * flick;
    ctx.fillStyle = col;
    const hh = h * end;
    ctx.fillRect(x0, y - hh / 2, w - x0, hh);
  }
  // pulses running out along the beam
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = '#ffffff';
  for (let px = x0 + ((t * 320) % 14); px < w; px += 14) ctx.fillRect(px, y - 1.25 * end, 3, 2.5 * end);
  // the muzzle star
  ctx.globalAlpha = 1;
  const L = light('#c6d8f2', 64);
  ctx.drawImage(L, x0 - 9, y - 9, 18, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x0 - 4, y - 0.4, 8, 0.8);
  ctx.fillRect(x0 - 0.4, y - 4 * end, 0.8, 8 * end);
  ctx.restore();
}
