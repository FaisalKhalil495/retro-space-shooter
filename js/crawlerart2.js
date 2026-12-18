import { PAL } from './config.js?v=0.44.0';
import { seeded, fillDisc } from './util.js?v=0.44.0';
import { grit } from './detail.js?v=0.44.0';
import {
  CRAWLER_W, CRAWLER_H, CORE, FLAK_GUNS, DRONE_BAY, MINE_HATCH, SLIT, HOLES,
  hullLeft, inHull, turretHalf, inTurret, inMantlet, inFlak, inMortar, solid,
} from './crawlerart.js?v=0.44.0';

// THE SIEGE CRAWLER IN THE NEW LOOK: today's Siege Crawler (crawlerart.js),
// the very same shapes, painted at the new look's fineness (k pixels a
// game pixel) and cleaner: rounder shading on its turret dome, tidy plate
// seams and rivets, a few rust runs instead of speckle, glowing portholes,
// a warm rim of dusk light down its right-hand edges, and sturdier legs
// with hydraulic rods and clawed feet. Its outline is exactly today's
// (solid() in crawlerart.js), so it hits where it always did.

const BODY_H = 40;
// Gunmetal, darkest to brightest (the same cool blue-grey as today's, in
// more steps), a glint, and the dusk's warm rim light.
export const STEEL = ['#14161f', '#1f2333', '#2e3346', '#41475c', '#575e74', '#737a8f', '#9da2b2', '#cfd2da'];
const RIM = '#c98c5c';
const RIM_DIM = '#8f6448';
const RUST = ['#4e2a1e', '#74402b', '#94563a'];
const STRIPE = ['#5e2a26', '#7a3830']; // the invaders' dull red band
const HOT = ['#120c0e', '#3a2220', '#b5562a', '#e08a3e', '#ffd08a'];

const hex = (h) => {
  const v = parseInt(h.slice(1), 16);
  return (255 << 24) | ((v & 0xff) << 16) | (v & 0xff00) | (v >> 16);
};

// The hull, turret, guns and racks of one damage stage, painted at
// fineness k: a game-size canvas carrying the sharp one as .hi.
function paintBody(stage, k) {
  const W = CRAWLER_W * k, H = BODY_H * k;
  const hi = document.createElement('canvas');
  hi.width = W;
  hi.height = H;
  const c = hi.getContext('2d');
  const img = c.createImageData(W, H);
  const buf = new Uint32Array(img.data.buffer);
  const set = (fx, fy, col) => {
    if (fx >= 0 && fy >= 0 && fx < W && fy < H) buf[fy * W + fx] = typeof col === 'number' ? col : hex(col);
  };
  const S = STEEL.map(hex);
  const at = (f) => (f + 0.5) / k - 0.5; // (the point in today's grid: whole numbers are pixel middles)
  const mask = new Uint8Array(W * H);
  for (let fy = 0; fy < H; fy++) for (let fx = 0; fx < W; fx++) mask[fy * W + fx] = solid(at(fx), at(fy)) ? 1 : 0;
  const on = (fx, fy) => fx >= 0 && fy >= 0 && fx < W && fy < H && mask[fy * W + fx] === 1;
  const o = Math.max(1, Math.round(k / 2)); // outline: half a game pixel
  const e = Math.max(1, Math.round(k / 4)); // edge lights: a quarter
  const rand = seeded(91 + stage);
  // A few rust runs, each from a seam or rivet downwards.
  const runs = [];
  for (let i = 0; i < 7; i++) runs.push({ x: 10 + rand() * 56, y: 21 + rand() * 9, len: 2 + rand() * 4 });
  for (let fy = 0; fy < H; fy++) {
    for (let fx = 0; fx < W; fx++) {
      if (!on(fx, fy)) continue;
      // (the outline)
      let edge = false;
      for (let d = 1; d <= o && !edge; d++) if (!on(fx - d, fy) || !on(fx + d, fy) || !on(fx, fy - d) || !on(fx, fy + d)) edge = true;
      if (edge) {
        buf[fy * W + fx] = hex(PAL.ink);
        continue;
      }
      const x = at(fx), y = at(fy);
      const xi = Math.round(x), yi = Math.round(y);
      const top = !on(fx, fy - o - e), left = !on(fx - o - e, fy);
      const bottom = !on(fx, fy + o + e), right = !on(fx + o + e, fy);
      let s;
      let col = null;
      if (inHull(x, y)) {
        // Deck (lit), the side band, the skirt in shadow; the front slope lit.
        s = y <= 20.25 ? 5 : y <= 25.5 ? 4 : y <= 31.25 ? 3 : 2;
        if (x < hullLeft(y) + 3 && y < 30) s = 5;
        // Plate seams: a dark line with a lit lip on its right.
        for (const sx of [26, 38, 50, 60]) {
          if (y > 20.5) {
            const dx = x - (sx - 0.5);
            if (dx >= 0 && dx < 0.26) s = 1;
            else if (dx >= 0.26 && dx < 0.51) s = Math.min(6, s + 1);
          }
        }
        if (y > 30.5 && y <= 30.76) s = 1;
        else if (y > 30.76 && y <= 31.01) s = Math.min(6, s + 1);
        if (y > 20 && y <= 20.26) s = 2; // (the deck's edge)
        // The dull red band along the skirt.
        if (y > 32.5 && y < 34) col = y < 32.76 ? STRIPE[1] : STRIPE[0];
        // Rivets: a lit dome with its shadow below-right.
        if ((yi === 22 || yi === 36) && xi % 4 === 0 && x > hullLeft(y) + 1.5) {
          const dx = x - xi, dy = y - yi;
          if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3) { s = dx < 0 && dy < 0 ? 7 : 5; col = null; }
          else if (dx > 0 && dx < 0.55 && dy > 0 && dy < 0.55) { s = 1; col = null; }
        }
        // Rust runs, tapering as they go.
        if (!col && s > 1 && s < 6) {
          for (const r of runs) {
            const w = 0.3 * (1 - (y - r.y) / r.len);
            if (y > r.y && y < r.y + r.len && Math.abs(x - r.x) < w) col = RUST[(fy >> 1) % 2 ? 1 : 2];
          }
          if (y > 35.5 && grit(fx, fy, 40 + stage) < 0.35) col = RUST[0]; // (grime along its bottom)
          else if (grit(fx, fy, 77 + stage) < 0.006) col = RUST[1];
        }
      } else if (inTurret(x, y)) {
        // A rounded dome lit from the upper left.
        const hw = turretHalf(yi);
        const nx = (x + 0.5 - 34) / (hw + 0.5);
        const ny = (y - 5) / 13;
        let v = 0.6 - 0.5 * nx - 0.3 * ny;
        if (y > 14.5) v -= 0.12;
        s = Math.max(1, Math.min(6, Math.round(1 + v * 5.5)));
        if (y > 14 && y <= 14.5) s = 1; // its seam
        if (nx > -0.62 && nx < -0.34 && y > 6.2 && y < 8.4) s = 7; // a glint
      } else if (inMantlet(x, y)) {
        s = x < 24 ? 4 : 3;
        if (y > 11.5 && y <= 11.76) s = 1;
      } else if (y < 13.75 && inFlak(x, y) && !(x >= 47.75 && x <= 57.25 && y >= 13.75)) {
        // Flak barrels: round tubes, ribbed.
        const a = x < 52.5 ? 48.75 : 53.75;
        const t = (x - a) / 2.5;
        s = t < 0.3 ? 6 : t < 0.65 ? 4 : 2;
        if (fy % (2 * k) === 0) s -= 1;
      } else if (y < 12.75 && inMortar(x, y)) {
        const a = x < 61 ? 58.75 : x < 64 ? 61.75 : 64.75;
        const t = (x - a) / 1.5;
        s = t < 0.35 ? 6 : t < 0.7 ? 4 : 2;
      } else {
        // The gun mount and the mortar rack: boxes with vertical ribs.
        s = Math.floor(x * 2) % 2 ? 3 : 4;
      }
      // Edge light: lit along the top and left, a shadow along the bottom,
      // the dusk's warm rim down the right.
      if (top || left) s = Math.min(7, s + 2);
      else if (bottom) s = Math.max(1, s - 1);
      if (right && !top) col = y < 31 ? RIM : RIM_DIM;
      buf[fy * W + fx] = col ? hex(col) : S[s];
    }
  }
  // Portholes: a dark ring, a steel bezel, glowing amber glass, a glint.
  const disc = (cx, cy, r, colOf) => {
    for (let fy = Math.floor((cy - r - 1) * k); fy <= (cy + r + 1) * k; fy++) {
      for (let fx = Math.floor((cx - r - 1) * k); fx <= (cx + r + 1) * k; fx++) {
        const dx = (fx + 0.5) / k - cx, dy = (fy + 0.5) / k - cy;
        const d = Math.hypot(dx, dy);
        if (d <= r) { const cc = colOf(d, dx, dy); if (cc) set(fx, fy, cc); }
      }
    }
  };
  const P = (n) => n + 0.5; // (today's pixel middles, as canvas coordinates)
  for (const hx of [30, 42, 54]) {
    disc(P(hx + 1) - 0.5, P(25) - 0.5, 2.25, (d, dx, dy) =>
      d > 1.9 ? PAL.ink : d > 1.45 ? (dx + dy < 0 ? STEEL[6] : STEEL[2]) : d < 0.45 && dx < 0 && dy < 0 ? PAL.cream : dx + dy < -0.6 ? PAL.amberLight : d < 0.9 ? PAL.amberSoft : PAL.amberDark);
  }
  // The turret's vision slit, glowing.
  for (let fy = Math.floor((SLIT.y - 0.5) * k); fy < (SLIT.y + 1.5) * k; fy++) {
    for (let fx = Math.floor((SLIT.x - 0.5) * k); fx < (SLIT.x + SLIT.w + 0.5) * k; fx++) {
      const x = fx / k, y = fy / k;
      const inner = x >= SLIT.x && x < SLIT.x + SLIT.w && y >= SLIT.y && y < SLIT.y + 1;
      set(fx, fy, !inner ? PAL.ink : y < SLIT.y + 0.3 ? PAL.amberLight : PAL.amberSoft);
    }
  }
  // Gun muzzles and mortar tubes: dark mouths.
  const rect = (x, y, w, h, col) => {
    for (let fy = Math.round(y * k); fy < Math.round((y + h) * k); fy++) for (let fx = Math.round(x * k); fx < Math.round((x + w) * k); fx++) set(fx, fy, col);
  };
  for (const g of FLAK_GUNS) rect(g.x, g.y, 1, 1.5, PAL.ink);
  for (const tx of [59, 62, 65]) rect(tx, 9, 1.5, 1, PAL.ink);
  // The drone bay: two doors with a seam, a lit top, a shadow below, and a
  // small warning light.
  const dbx = DRONE_BAY.x - 4.5, dby = DRONE_BAY.y - 2.5;
  rect(dbx, dby, 10, 6, PAL.ink);
  rect(dbx + 0.5, dby + 0.5, 9, 5, STEEL[2]);
  rect(dbx + 0.5, dby + 0.5, 9, 0.5, STEEL[4]);
  rect(dbx + 0.5, dby + 5, 9, 0.5, STEEL[1]);
  rect(DRONE_BAY.x, dby + 0.5, 0.5, 5, PAL.ink);
  for (let i = 0; i < 4; i++) rect(dbx + 1 + i * 2.25, dby + 2.75, 1, 0.25, STEEL[1]); // (vents)
  rect(DRONE_BAY.x - 0.25, dby - 1, 1, 0.5, STEEL[1]);
  rect(DRONE_BAY.x, dby - 0.75, 0.5, 0.25, PAL.amberLight);
  // The mine hatch on the deck.
  rect(MINE_HATCH.x - 3, MINE_HATCH.y + 0.25, 7, 0.25, PAL.ink);
  rect(MINE_HATCH.x - 3, MINE_HATCH.y + 0.5, 7, 0.25, STEEL[6]);
  // The socket the core sits in: a steel rim with eight bolts round it.
  disc(P(CORE.x), P(CORE.y), CORE.r + 0.5, (d, dx, dy) => {
    if (d > CORE.r - 0.25) {
      const a = Math.atan2(dy, dx);
      const bolt = Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) > 0.42 && d < CORE.r + 0.25 && d > CORE.r - 0.05;
      return bolt ? STEEL[7] : dx + dy < 0 ? STEEL[3] : STEEL[1];
    }
    return HOT[0];
  });
  // Battle damage: ragged holes, scorched round their edges, glowing deep
  // inside, a broken pipe across some, soot rising above them.
  for (const [hx, hy, r] of HOLES[stage]) {
    for (let fy = Math.floor((hy - 7) * k); fy < (hy + 5) * k; fy++) {
      for (let fx = Math.floor((hx - 5) * k); fx < (hx + 5) * k; fx++) {
        const x = at(fx), y = at(fy);
        if (!on(fx, fy)) continue;
        const d = Math.hypot(x - hx, y - hy);
        const rr = r + 0.45 * Math.sin(Math.atan2(y - hy, x - hx) * 5 + hx);
        if (d <= rr) {
          const pipe = Math.abs(y - hy - (x - hx) * 0.3) < 0.3 && d < rr - 0.5;
          const ring = d / rr;
          set(fx, fy, pipe ? STEEL[4] : ring < 0.3 ? HOT[4] : ring < 0.5 ? HOT[3] : ring < 0.72 ? HOT[2] : ring < 0.86 ? HOT[1] : HOT[0]);
        } else if (d <= rr + 1.4 && grit(fx, fy, hx) < 0.7) {
          set(fx, fy, STEEL[0]); // scorched edge
        } else if (y < hy - rr && Math.abs(x - hx) < r * 0.8 && hy - y < 6 && grit(fx, fy, hy) < 0.25 * (1 - (hy - y) / 6)) {
          set(fx, fy, STEEL[1]); // soot
        }
      }
    }
  }
  c.putImageData(img, 0, 0);
  const pic = document.createElement('canvas');
  pic.width = CRAWLER_W;
  pic.height = BODY_H;
  pic.hi = hi;
  return pic;
}

const bodies = new Map();
// Its body in damage stage 0..2, painted once at fineness k.
export function crawlerBody(stage, k) {
  const key = stage + '|' + k;
  let p = bodies.get(key);
  if (!p) bodies.set(key, (p = paintBody(stage, k)));
  return p;
}

// (Points snapped to quarter pixels, so moving parts don't shimmer.)
const snapQ = (v) => Math.round(v * 4) / 4;
function line(ctx, x0, y0, x1, y1, w, color, cap = 'square') {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = cap;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
// A strut from (x0, y0) to (x1, y1), w thick: outlined, lit on the side
// facing up-left, shaded on the other, a warm rim on the right.
function strut(ctx, x0, y0, x1, y1, w, tone, far) {
  const ux = x1 - x0, uy = y1 - y0;
  const l = Math.hypot(ux, uy) || 1;
  let nx = -uy / l, ny = ux / l; // (a side)
  if (nx + ny > 0) { nx = -nx; ny = -ny; } // (the side facing up-left)
  line(ctx, x0, y0, x1, y1, w + 1, PAL.ink);
  line(ctx, x0, y0, x1, y1, w, STEEL[tone]);
  const off = w / 2 - 0.375;
  line(ctx, x0 + nx * off, y0 + ny * off, x1 + nx * off, y1 + ny * off, 0.5, STEEL[Math.min(7, tone + 2)]);
  line(ctx, x0 - nx * off, y0 - ny * off, x1 - nx * off, y1 - ny * off, 0.5, far ? STEEL[0] : STEEL[Math.max(0, tone - 2)]);
  if (!far) line(ctx, x0 - nx * (off - 0.5), y0 - ny * (off - 0.5), x1 - nx * (off - 0.5), y1 - ny * (off - 0.5), 0.25, RIM_DIM);
}

// Six legs, as today's (the same joints and walk): the far three darker,
// behind; the near three in front, each a thick thigh with a hydraulic rod,
// a bolted knee and a three-toed foot.
export function drawLegs(ctx, ox, oy, step, walking, front) {
  ctx.save();
  const hips = front ? [16, 36, 56] : [22, 42, 62];
  hips.forEach((hx, i) => {
    const ph = step + i * 2.1 + (front ? 0 : Math.PI);
    const sway = Math.sin(ph) * 3 * walking;
    const lift = Math.max(0, Math.cos(ph)) * 3 * walking;
    const kx = snapQ(ox + hx - 4 + sway);
    const ky = snapQ(oy + 29 - lift);
    const fx = snapQ(ox + hx - 8 + sway * 1.6);
    const fy = snapQ(oy + CRAWLER_H - 1 - lift);
    const hx0 = ox + hx;
    const hy0 = oy + 35;
    if (front) {
      strut(ctx, hx0, hy0, kx, ky, 3.5, 4, false);
      strut(ctx, kx, ky, fx, fy, 3, 5, false);
      // The hydraulic rod: a bright piston beside the shin.
      const rx = (kx + fx) / 2, ry = (ky + fy) / 2;
      line(ctx, kx + 1.75, ky + 0.5, rx + 1.75, ry, 1.5, PAL.ink, 'butt');
      line(ctx, kx + 1.75, ky + 0.5, rx + 1.75, ry, 1, STEEL[3], 'butt');
      line(ctx, rx + 1.75, ry, fx + 1.5, fy - 2.5, 0.5, STEEL[7], 'butt');
      // The knee: a round joint with a lit rim and a bolt.
      ctx.fillStyle = PAL.ink;
      fillDisc(ctx, kx, ky, 2.75);
      ctx.fillStyle = STEEL[3];
      fillDisc(ctx, kx, ky, 2.25);
      ctx.fillStyle = STEEL[5];
      fillDisc(ctx, kx - 0.25, ky - 0.25, 1.5);
      ctx.fillStyle = STEEL[1];
      fillDisc(ctx, kx, ky, 0.75);
      ctx.fillStyle = STEEL[7];
      ctx.fillRect(snapQ(kx - 1.25), snapQ(ky - 1.5), 0.5, 0.25);
      // The foot: three claws spread on the ground.
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(fx - 4, fy - 1.25, 8, 2.25);
      ctx.fillRect(fx - 1.5, fy - 2.25, 3, 1.25);
      ctx.fillStyle = STEEL[3];
      ctx.fillRect(fx - 3.5, fy - 0.75, 7, 1.25);
      ctx.fillRect(fx - 1, fy - 1.75, 2, 1);
      ctx.fillStyle = STEEL[6];
      ctx.fillRect(fx - 3.5, fy - 0.75, 7, 0.25);
      ctx.fillRect(fx - 1, fy - 1.75, 2, 0.25);
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(fx - 1.25, fy - 0.5, 0.25, 1);
      ctx.fillRect(fx + 1, fy - 0.5, 0.25, 1);
    } else {
      strut(ctx, hx0, hy0, kx, ky, 2.5, 2, true);
      strut(ctx, kx, ky, fx, fy, 2, 2, true);
      ctx.fillStyle = PAL.ink;
      fillDisc(ctx, kx, ky, 1.75);
      ctx.fillStyle = STEEL[2];
      fillDisc(ctx, kx, ky, 1.25);
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(fx - 3, fy - 1, 6, 2);
      ctx.fillStyle = STEEL[2];
      ctx.fillRect(fx - 2.5, fy - 0.5, 5, 1);
    }
  });
  ctx.restore();
}

// The cannon, as today's (the same pivot, angle, length and recoil): a
// thick barrel lit along its upper side, two reinforcing bands, and a
// slotted muzzle brake with a dark bore.
export function drawBarrel(ctx, px, py, ang, len, recoil = 0) {
  const ux = Math.cos(ang);
  const uy = Math.sin(ang);
  const x0 = snapQ(px - ux * recoil);
  const y0 = snapQ(py - uy * recoil);
  const x1 = snapQ(x0 + ux * len);
  const y1 = snapQ(y0 + uy * len);
  ctx.save();
  line(ctx, x0, y0, x1, y1, 5, PAL.ink);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x1 - 3.5, y1 - 3.5, 7, 7);
  line(ctx, x0, y0, x1, y1, 4, STEEL[4]);
  const lit = uy - ux > 0 ? 1 : -1;
  const nx = -uy * lit, ny = ux * lit;
  line(ctx, x0 + nx * 1.25, y0 + ny * 1.25, x1 + nx * 1.25, y1 + ny * 1.25, 0.75, STEEL[6]);
  line(ctx, x0 + nx * 0.5, y0 + ny * 0.5, x1 + nx * 0.5, y1 + ny * 0.5, 0.5, STEEL[5]);
  line(ctx, x0 - nx * 1.4, y0 - ny * 1.4, x1 - nx * 1.4, y1 - ny * 1.4, 0.75, STEEL[2]);
  // (two bands round it)
  for (const f of [0.42, 0.72]) {
    const bx = x0 + ux * len * f, by = y0 + uy * len * f;
    line(ctx, bx - nx * 2.6, by - ny * 2.6, bx + nx * 2.6, by + ny * 2.6, 1.5, PAL.ink, 'butt');
    line(ctx, bx - nx * 2.2, by - ny * 2.2, bx + nx * 2.2, by + ny * 2.2, 0.75, STEEL[5], 'butt');
  }
  ctx.restore();
  // The muzzle brake: a heavy block, lit on top, with slots and a bore.
  const mx = x1, my = y1;
  ctx.fillStyle = STEEL[4];
  ctx.fillRect(mx - 3, my - 3, 6, 6);
  ctx.fillStyle = STEEL[6];
  ctx.fillRect(mx - 3, my - 3, 6, 0.5);
  ctx.fillRect(mx - 3, my - 3, 0.5, 6);
  ctx.fillStyle = STEEL[2];
  ctx.fillRect(mx - 3, my + 2.5, 6, 0.5);
  ctx.fillRect(mx + 2.5, my - 3, 0.5, 6);
  ctx.fillStyle = STEEL[1];
  ctx.fillRect(mx - 2.25, my - 2, 1, 0.5);
  ctx.fillRect(mx + 1.25, my - 2, 1, 0.5);
  ctx.fillRect(mx - 2.25, my + 1.5, 1, 0.5);
  ctx.fillRect(mx + 1.25, my + 1.5, 1, 0.5);
  ctx.fillStyle = PAL.ink;
  fillDisc(ctx, mx, my, 1.5);
}

// The core and the two armour plates over it (open: 0 shut .. 1 wide): a
// glowing furnace eye behind plates edged with warning stripes.
export function drawCore(ctx, cx, cy, open, t, hit) {
  const pulse = (Math.sin(t * 9) + 1) / 2;
  const C = hit ? [PAL.cream, PAL.cream, PAL.cream, PAL.cream] : [HOT[2], pulse > 0.5 ? HOT[3] : HOT[2], HOT[3], HOT[4]];
  ctx.fillStyle = C[0];
  fillDisc(ctx, cx + 0.5, cy + 0.5, 4.75);
  ctx.fillStyle = C[1];
  fillDisc(ctx, cx + 0.5, cy + 0.5, 3.5);
  ctx.fillStyle = C[2];
  fillDisc(ctx, cx + 0.5, cy + 0.5, 2.25);
  ctx.fillStyle = C[3];
  fillDisc(ctx, cx + 0.5, cy + 0.5, 1.25);
  if (!hit) {
    ctx.fillStyle = PAL.cream;
    ctx.fillRect(cx - 0.75, cy - 0.75, 0.75, 0.5);
  }
  const plate = Math.round(6 * (1 - open) * 4) / 4;
  if (plate <= 0) return;
  const halfPlate = (y, h, upper) => {
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(cx - 6, y - 0.5, 13, h + 1);
    ctx.fillStyle = STEEL[4];
    ctx.fillRect(cx - 5.5, y, 12, h);
    if (h < 1) return;
    ctx.fillStyle = STEEL[6];
    ctx.fillRect(cx - 5.5, y, 12, 0.5);
    ctx.fillStyle = STEEL[2];
    ctx.fillRect(cx - 5.5, y + h - 0.5, 12, 0.5);
    // warning stripes along the edge where the plates meet
    const ey = upper ? y + h - 1.25 : y + 0.5;
    if (h >= 2.5) {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? PAL.ink : PAL.amberSoft;
        ctx.fillRect(cx - 5.5 + i * 2, ey, 2, 0.75);
      }
    }
    if (h >= 3.5) {
      ctx.fillStyle = STEEL[7];
      for (let bx = -4; bx <= 5; bx += 3) ctx.fillRect(cx + bx, upper ? y + 0.75 : y + h - 1.25, 0.5, 0.5);
    }
  };
  halfPlate(cy - 5.5, plate - 0.5, true);
  halfPlate(cy + 7 - plate, plate - 0.5, false);
}
