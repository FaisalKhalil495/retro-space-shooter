import { PAL } from './config.js?v=0.52.0';
import { seeded, fillDisc } from './util.js?v=0.52.0';
import { grit } from './detail.js?v=0.52.0';
import {
  CRAWLER_W, CRAWLER_H, CORE, FLAK_GUNS, DRONE_BAY, MINE_HATCH, HOLES,
  hullLeft, hullRight, inHull,
} from './crawlerart.js?v=0.52.0';

// THE SIEGE CRAWLER IN THE NEW LOOK: today's Siege Crawler (crawlerart.js),
// the very same machine (outline, turret, cannon, core, guns, legs, so it
// fights and is hit exactly as today), painted at the new look's fineness
// (k pixels a game pixel), in three takes for the owner to choose from:
//   'A' Armoured: armour slabs bolted on its sides, caps over its hips, a
//       hatch on its turret and an aerial;
//   'B' Invader: dark gunmetal with the invaders' deep red panels, a cluster
//       of red sensor eyes, red running lights, spines along its back;
//   'C' Industrial: smoking exhaust stacks, a pipe along its hull, hazard
//       stripes on its nose and legs, a searchlight.

const BODY_H = 40;
const TAKES = {
  A: {
    steel: ['#14161f', '#1f2333', '#2e3346', '#41475c', '#575e74', '#737a8f', '#9da2b2', '#cfd2da'],
    port: [PAL.amberDark, PAL.amberSoft, PAL.amberLight],
    stripe: ['#5e2a26', '#7a3830'],
  },
  B: {
    steel: ['#0e1016', '#171a24', '#222633', '#2f3443', '#3f4557', '#565d71', '#7b8296', '#b9bdca'],
    red: ['#3a1416', '#561d20', '#74282a', '#963834', '#b8504a'],
    port: ['#6e1c1c', '#c83c34', '#ff8a6a'],
    stripe: null,
  },
  C: {
    steel: ['#15161c', '#22242e', '#33363f', '#474a53', '#5f626a', '#7c7f86', '#a3a5aa', '#d6d6d6'],
    port: [PAL.amberDark, PAL.amberSoft, PAL.amberLight],
    stripe: null,
    hazard: ['#c8902e', '#e2ac48'],
    paint: ['#5a3a22', '#7a5030', '#93663c'],
  },
};
export const TAKE_NAMES = { A: 'ARMOURED', B: 'INVADER', C: 'INDUSTRIAL' };
const RIM = '#c98c5c';
const RIM_DIM = '#8f6448';
const RUST = ['#4e2a1e', '#74402b', '#94563a'];
const HOT = ['#120c0e', '#3a2220', '#b5562a', '#e08a3e', '#ffd08a'];

const hex = (h) => {
  const v = parseInt(h.slice(1), 16);
  return (255 << 24) | ((v & 0xff) << 16) | (v & 0xff00) | (v >> 16);
};

// Its turret in the new look: a low, angular tank turret (sloped front,
// flat top, a bustle at the back) instead of today's round dome, inside the
// same armour box (crawler.js ARMOUR), and a heavy gun mantlet round the
// cannon's pivot. The periscope (VISOR) sits on its roof.
const TURRET = [[23.5, 11], [27.5, 6.25], [41.5, 6.25], [45, 9], [45, 15.5], [43.5, 17.75], [26, 17.75], [23.5, 14.5]];
export const VISOR = { x: 29, y: 4.75, w: 3.5 };
function inPoly(x, y, pts) {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
const inTurret2 = (x, y) => inPoly(x, y, TURRET);
function inMantlet2(x, y) {
  if (x < 20.75 || x > 27.25 || y < 8.75 || y > 15.25) return false;
  const cx = Math.max(22.25, Math.min(25.75, x)), cy = Math.max(10.25, Math.min(13.75, y));
  return Math.hypot(x - cx, y - cy) <= 1.6;
}
// The back deck: a twin anti-aircraft gun on an armoured mount (its
// muzzles where today's flak guns are, FLAK_GUNS) and a box launcher for
// its mortar shells (the rack, MORTAR_RACK), instead of today's thin rods.
const FLAK_MOUNT = [[47.75, 18.25], [47.75, 15], [49, 13.5], [56, 13.5], [57.25, 15], [57.25, 18.25]];
const FLAK_X = FLAK_GUNS.map((g) => g.x + 1.5);
const flakTilt = (y) => (y - 7) * 0.22; // (barrels raked forward, up and to the left)
function inFlak2(x, y) {
  if (inPoly(x, y, FLAK_MOUNT)) return true;
  for (const g0 of FLAK_X) {
    const gx = g0 + flakTilt(y);
    if (y >= 6.75 && y <= 14 && Math.abs(x - gx) <= 0.9) return true;
    if (y >= 6.75 && y <= 8 && Math.abs(x - gx) <= 1.3) return true; // (muzzle)
    if (y >= 11 && y <= 12.25 && Math.abs(x - gx) <= 1.15) return true; // (cooling sleeve)
  }
  return false;
}
const LAUNCHER = [[57.75, 18.25], [57.75, 11], [59.25, 8.75], [67.25, 8.75], [67.25, 18.25]];
const inMortar2 = (x, y) => inPoly(x, y, LAUNCHER);
export function solid2(x, y) {
  return inHull(x, y) || inTurret2(x, y) || inMantlet2(x, y) || inFlak2(x, y) || inMortar2(x, y);
}
// The tone of a point on an angular shape: its sloped faces (within bev of
// an edge) lit by how much they face the upper left, its flat side s.
function faceTone(pts, x, y, bev, s) {
  let best = 1e9, tone = s;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dy = by - ay;
    const l = Math.hypot(dx, dy);
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l)));
    const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
    if (d < bev && d < best) {
      best = d;
      const nx = dy / l, ny = -dx / l;
      tone = Math.max(1, Math.min(6, 4 + Math.round((nx * -0.6 + ny * -0.8) * 2.5)));
    }
  }
  return tone;
}

// A picture painted pixel by pixel at fineness k, in today's grid (whole
// numbers are the middles of today's pixels), with outlined, edge-lit
// layers on top of each other.
function painter(w, h, k) {
  const W = w * k, H = h * k;
  const hi = document.createElement('canvas');
  hi.width = W;
  hi.height = H;
  const c = hi.getContext('2d');
  const img = c.createImageData(W, H);
  const buf = new Uint32Array(img.data.buffer);
  const at = (f) => (f + 0.5) / k - 0.5;
  const fOf = (x) => Math.round((x + 0.5) * k - 0.5);
  const o = Math.max(1, Math.round(k / 2)); // outline: half a game pixel
  const e = Math.max(1, Math.round(k / 4)); // edge light: a quarter
  const P = {
    k, W, H, buf, at,
    set(fx, fy, col) {
      if (fx >= 0 && fy >= 0 && fx < W && fy < H) buf[fy * W + fx] = typeof col === 'number' ? col : hex(col);
    },
    get(fx, fy) {
      return fx >= 0 && fy >= 0 && fx < W && fy < H ? buf[fy * W + fx] : 0;
    },
    // A layer: inside(x, y) says where it is (within the box x0..x1,
    // y0..y1), shade(x, y, edge) its colour (or null to leave what's there);
    // edge says which of its sides a pixel is near (top, left, bottom,
    // right). It gets a dark outline unless ink is false.
    layer(x0, y0, x1, y1, inside, shade, ink = true) {
      const fx0 = Math.max(0, fOf(x0) - o - 2), fx1 = Math.min(W - 1, fOf(x1) + o + 2);
      const fy0 = Math.max(0, fOf(y0) - o - 2), fy1 = Math.min(H - 1, fOf(y1) + o + 2);
      const bw = fx1 - fx0 + 1, bh = fy1 - fy0 + 1;
      const m = new Uint8Array(bw * bh);
      for (let fy = fy0; fy <= fy1; fy++) for (let fx = fx0; fx <= fx1; fx++) m[(fy - fy0) * bw + fx - fx0] = inside(at(fx), at(fy)) ? 1 : 0;
      const isIn = (fx, fy) => fx >= fx0 && fy >= fy0 && fx <= fx1 && fy <= fy1 && m[(fy - fy0) * bw + fx - fx0] === 1;
      for (let fy = fy0; fy <= fy1; fy++) {
        for (let fx = fx0; fx <= fx1; fx++) {
          if (!isIn(fx, fy)) continue;
          let edge = false;
          if (ink) for (let d = 1; d <= o && !edge; d++) if (!isIn(fx - d, fy) || !isIn(fx + d, fy) || !isIn(fx, fy - d) || !isIn(fx, fy + d)) edge = true;
          if (edge) {
            buf[fy * W + fx] = hex(PAL.ink);
            continue;
          }
          const r = ink ? o + e : e;
          const col = shade(at(fx), at(fy), {
            top: !isIn(fx, fy - r), left: !isIn(fx - r, fy), bottom: !isIn(fx, fy + r), right: !isIn(fx + r, fy), fx, fy,
          });
          if (col != null) buf[fy * W + fx] = typeof col === 'number' ? col : hex(col);
        }
      }
    },
    rect(x, y, w, h, col) {
      for (let fy = Math.round(y * k); fy < Math.round((y + h) * k); fy++) for (let fx = Math.round(x * k); fx < Math.round((x + w) * k); fx++) P.set(fx, fy, col);
    },
    disc(cx, cy, r, colOf) {
      for (let fy = Math.floor((cy - r - 1) * k); fy <= (cy + r + 1) * k; fy++) {
        for (let fx = Math.floor((cx - r - 1) * k); fx <= (cx + r + 1) * k; fx++) {
          const dx = (fx + 0.5) / k - cx, dy = (fy + 0.5) / k - cy;
          const d = Math.hypot(dx, dy);
          if (d <= r) {
            const cc = colOf(d, dx, dy);
            if (cc) P.set(fx, fy, cc);
          }
        }
      }
    },
    done(gw, gh) {
      c.putImageData(img, 0, 0);
      const pic = document.createElement('canvas');
      pic.width = gw;
      pic.height = gh;
      pic.hi = hi;
      return pic;
    },
  };
  return P;
}
// (a lit-from-the-upper-left tone for a layer's pixel: base s, brighter
// along its top and left, darker along its bottom)
const lit = (s, edge, max = 7) => (edge.top || edge.left ? Math.min(max, s + 2) : edge.bottom ? Math.max(1, s - 1) : s);

// The hull, turret, guns and racks of one damage stage in one take.
function paintBody(stage, k, take) {
  const T = TAKES[take];
  const ST = T.steel;
  const S = ST.map(hex);
  const P = painter(CRAWLER_W, BODY_H, k);
  const rand = seeded(91 + stage);
  const runs = [];
  for (let i = 0; i < 7; i++) runs.push({ x: 10 + rand() * 56, y: 21 + rand() * 9, len: 2 + rand() * 4 });
  // C's exhaust stacks stand behind the turret: painted first.
  if (take === 'C') {
    for (const [a, b, top] of [[41.75, 43.75, 6.75], [44.25, 46.25, 8.75]]) {
      P.layer(a, top, b, 18, (x, y) => x >= a && x <= b && y >= top && y <= 18, (x, y, ed) => {
        if (y < top + 0.8) return ST[0]; // (sooty mouth)
        if (Math.abs(y - (top + 2.5)) < 0.3 || Math.abs(y - (top + 6)) < 0.3) return ST[1]; // (bands)
        const t = (x - a) / (b - a);
        return ST[t < 0.3 ? 6 : t < 0.65 ? 4 : 2];
      });
    }
  }
  // The machine itself: today's outline, shaded.
  P.layer(0, 0, CRAWLER_W, BODY_H, solid2, (x, y, ed) => {
    const xi = Math.round(x), yi = Math.round(y);
    let s;
    let col = null;
    if (inHull(x, y)) {
      s = y <= 20.25 ? 5 : y <= 25.5 ? 4 : y <= 31.25 ? 3 : 2;
      const nose = x < hullLeft(y) + 3 && y < 30;
      if (nose) s = 5;
      let seam = false;
      for (const sx of [26, 38, 50, 60]) {
        if (y > 20.5) {
          const dx = x - (sx - 0.5);
          if (dx >= 0 && dx < 0.26) { s = 1; seam = true; } else if (dx >= 0.26 && dx < 0.51) s = Math.min(6, s + 1);
        }
      }
      if (y > 30.5 && y <= 30.76) { s = 1; seam = true; } else if (y > 30.76 && y <= 31.01) s = Math.min(6, s + 1);
      if (y > 20 && y <= 20.26) s = 2;
      // B: the invaders' red panels along the side band.
      if (take === 'B' && !seam && y > 21 && y < 30.5 && !nose) col = T.red[Math.max(0, Math.min(4, s - 2 + (y < 22 ? 1 : 0)))];
      // C: hazard stripes on its nose; brown paint on two plates.
      if (take === 'C' && nose && y > 21 && y < 29.5) col = Math.floor((x + y) * 0.8) % 2 ? PAL.ink : T.hazard[y < 23 ? 1 : 0];
      if (take === 'C' && !seam && y > 21 && y < 30.5 && ((x > 38.5 && x < 49.5) || (x > 60.5 && x < 66))) col = T.paint[Math.max(0, Math.min(2, s - 2))];
      if (T.stripe && y > 32.5 && y < 34) col = y < 32.76 ? T.stripe[1] : T.stripe[0];
      if ((yi === 22 || yi === 36) && xi % 4 === 0 && x > hullLeft(y) + 1.5) {
        const dx = x - xi, dy = y - yi;
        if (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3) { s = dx < 0 && dy < 0 ? 7 : 5; col = null; } else if (dx > 0 && dx < 0.55 && dy > 0 && dy < 0.55) { s = 1; col = null; }
      }
      if (!col && s > 1 && s < 6 && take !== 'B') {
        for (const r of runs) {
          const w = 0.3 * (1 - (y - r.y) / r.len);
          if (y > r.y && y < r.y + r.len && Math.abs(x - r.x) < w) col = RUST[(ed.fy >> 1) % 2 ? 1 : 2];
        }
        if (y > 35.5 && grit(ed.fx, ed.fy, 40 + stage) < 0.35) col = RUST[0];
      }
    } else if (inTurret2(x, y)) {
      // Flat armour sides, sloped faces round its edges, a seam across it
      // and a row of bolts along its foot.
      s = faceTone(TURRET, x, y, 1.6, y < 12.25 ? 4 : 3);
      if (y > 12.25 && y <= 12.5 && x > 25.5 && x < 44) s = 1;
      else if (y > 12.5 && y <= 12.75 && x > 25.5 && x < 44) s = 5;
      if (Math.abs(y - 16) < 0.3 && x > 27 && x < 43 && Math.abs(x - Math.round(x / 3) * 3) < 0.3) s = 6;
      if (take === 'B' && y > 13 && y < 15.5 && s >= 3) col = T.red[Math.max(0, Math.min(4, s - 1))];
    } else if (inMantlet2(x, y)) {
      // The gun mantlet: a heavy rounded block, lit on top.
      s = y < 10.5 ? 6 : y < 12.5 ? 5 : y < 14 ? 3 : 2;
      if (x > 26) s = Math.max(1, s - 1);
    } else if (inFlak2(x, y) && !inPoly(x, y, FLAK_MOUNT)) {
      // The twin gun's barrels: round tubes, lit on their left.
      const gx = (x - flakTilt(y) < 54 ? FLAK_X[0] : FLAK_X[1]) + flakTilt(y);
      const t = (x - gx) / 2 + 0.5;
      s = t < 0.35 ? 6 : t < 0.6 ? 4 : 2;
      if (y > 11 && y < 12.25) s = Math.max(1, s - 1);
    } else if (inFlak2(x, y)) {
      s = faceTone(FLAK_MOUNT, x, y, 1.3, 3);
      if (take === 'B' && y > 15.5 && y < 17) col = T.red[2];
    } else if (inMortar2(x, y)) {
      s = faceTone(LAUNCHER, x, y, 1.3, y < 13.5 ? 4 : 3);
      if (Math.abs(y - 13.5) < 0.15) s = 1;
      if (take === 'C' && y > 15 && y < 17.25) col = Math.floor(x * 0.8 + y * 0.8) % 2 ? PAL.ink : T.hazard[0];
      if (take === 'B' && y > 15 && y < 17.25) col = T.red[2];
    } else {
      s = 3;
    }
    if (col) return ed.top || ed.left ? (take === 'B' ? T.red[4] : col) : col;
    s = lit(s, ed);
    if (ed.right && !ed.top) return y < 31 ? RIM : RIM_DIM;
    return S[s];
  });
  // ---- each take's own additions ----
  if (take === 'A') {
    // Armour slabs bolted along its side, each casting a shadow below it.
    const slabs = [[15.5, 37], [39, 49], [51, 59], [61, 66.5]];
    for (const [a, b] of slabs) {
      P.rect(a + 0.25, 30.25, b - a - 0.5, 0.5, ST[0]);
      P.layer(a, 21.25, b, 29.75, (x, y) => x >= a && x <= b && y >= 21.25 && y <= 29.75 && x - a + (y - 21.25) * 0.0 >= 0 && !(x < a + 1 && y > 28.75) && !(x > b - 1 && y < 22.25), (x, y, ed) => {
        let s = y < 24 ? 5 : 4;
        if (y > 27.5) s = 3;
        if ((Math.abs(x - (a + 1.25)) < 0.3 || Math.abs(x - (b - 1.25)) < 0.3) && (Math.abs(y - 22.5) < 0.3 || Math.abs(y - 28.5) < 0.3)) return ST[7];
        if (ed.right && !ed.top) return RIM;
        return ST[lit(s, ed)];
      });
    }
    // A lower armour skirt.
    P.layer(6, 31.75, 69, 35.25, (x, y) => y >= 31.75 && y <= 35.25 && x >= hullLeft(y) + 1.5 && x <= hullRight(y) - 0.5, (x, y, ed) => {
      if (y > 32.6 && y < 33.9) return y < 32.85 ? T.stripe[1] : T.stripe[0];
      if (Math.round(x) % 6 === 0 && Math.abs(y - 34.4) < 0.3 && Math.abs(x - Math.round(x)) < 0.3) return ST[7];
      if (ed.right && !ed.top) return RIM_DIM;
      return ST[lit(2, ed)];
    });
  }
  // The invaders' mark on its rear plate: three chevrons pointing ahead
  // (A: stencilled pale; B: black on its red; C: a hazard sign instead).
  if (take === 'C') {
    P.layer(61, 21.75, 66.5, 27, (x, y) => y >= 21.75 && y <= 27 && Math.abs(x - 63.75) <= (y - 21.75) * 0.55 + 0.2, (x, y) => (Math.abs(x - 63.75) < 0.35 && (y < 25.3 || (y > 25.8 && y < 26.4)) ? PAL.ink : T.hazard[y < 23.5 ? 1 : 0]));
  } else {
    for (let i = 0; i < 3; i++) {
      const cx = 62 + i * 1.6;
      P.layer(cx - 1, 22.5, cx + 1, 27.5, (x, y) => y >= 22.5 && y <= 27.5 && Math.abs(x - (cx + Math.abs(y - 25) * 0.55)) < 0.4, () => (take === 'B' ? ST[0] : ST[6]), false);
    }
  }
  if (take === 'C') {
    // A pipe along the hull on brackets.
    P.layer(12, 31.5, 67, 33, (x, y) => y >= 31.5 && y <= 33 && x >= hullLeft(y) + 2 && x <= hullRight(y) - 1, (x, y, ed) => {
      if (Math.round(x) % 8 === 0 && Math.abs(x - Math.round(x)) < 0.4) return ST[1];
      return ST[y < 31.9 ? 6 : y < 32.5 ? 4 : 2];
    });
  }
  // Portholes: a dark ring, a steel bezel, glowing glass, a glint.
  const [pd, ps, pl] = T.port;
  for (const hx of [30, 42, 54]) {
    P.disc(hx + 1, 25.5, 2.25, (d, dx, dy) => (d > 1.9 ? PAL.ink : d > 1.45 ? (dx + dy < 0 ? ST[6] : ST[2]) : d < 0.45 && dx < 0 && dy < 0 ? PAL.cream : dx + dy < -0.6 ? pl : d < 0.9 ? ps : pd));
  }
  // On the turret's roof: a commander's hatch, and a periscope (B: a red
  // sensor lens; C: a searchlight instead).
  P.layer(35, 4.5, 40.5, 6.5, (x, y) => y >= 4.5 && y <= 6.5 && x >= 35 + (6.5 - y) * 0.4 && x <= 40.5 - (6.5 - y) * 0.4, (x, y, ed) => ST[lit(x < 37.5 ? 5 : 3, ed)]);
  if (take === 'C') {
    P.layer(28.5, 3.5, 33, 6.5, (x, y) => x >= 28.5 && x <= 33 && y >= 3.5 && y <= 6.5, (x, y, ed) => (x < 29.5 ? (y < 5 ? PAL.cream : PAL.amberLight) : ST[lit(3, ed)]));
  } else {
    P.layer(VISOR.x, VISOR.y, VISOR.x + VISOR.w, 6.5, (x, y) => x >= VISOR.x && x <= VISOR.x + VISOR.w && y >= VISOR.y && y <= 6.5, (x, y, ed) => {
      if (x < VISOR.x + 1.1 && y < 6) return take === 'B' ? (y < 5.4 ? T.port[2] : T.port[1]) : y < 5.4 ? PAL.amberLight : PAL.amberSoft;
      return ST[lit(3, ed)];
    });
  }
  for (const gx of FLAK_X) P.rect(gx - 0.5, 7.25, 1, 0.5, PAL.ink);
  for (const tx of [60.5, 63.25, 66]) P.disc(tx, 8.9, 1.05, (d, dx, dy) => (d > 0.75 ? ST[5] : PAL.ink));
  // The drone bay: two doors with vents and a warning light.
  const dbx = DRONE_BAY.x - 4.5, dby = DRONE_BAY.y - 2.5;
  P.rect(dbx, dby, 10, 6, PAL.ink);
  P.rect(dbx + 0.5, dby + 0.5, 9, 5, ST[2]);
  P.rect(dbx + 0.5, dby + 0.5, 9, 0.5, ST[4]);
  P.rect(dbx + 0.5, dby + 5, 9, 0.5, ST[1]);
  P.rect(DRONE_BAY.x, dby + 0.5, 0.5, 5, PAL.ink);
  for (let i = 0; i < 4; i++) P.rect(dbx + 1 + i * 2.25, dby + 2.75, 1, 0.25, ST[1]);
  if (take === 'C') for (let i = 0; i < 9; i++) P.rect(dbx + 0.5 + i, dby + 4.25, 1, 0.75, i % 2 ? PAL.ink : T.hazard[0]);
  P.rect(MINE_HATCH.x - 3, MINE_HATCH.y + 0.25, 7, 0.25, PAL.ink);
  P.rect(MINE_HATCH.x - 3, MINE_HATCH.y + 0.5, 7, 0.25, ST[6]);
  // B: red running lights along its skirt.
  if (take === 'B') for (let lx = 14; lx < 66; lx += 8) P.disc(lx + 0.5, 33.5, 0.6, (d) => (d < 0.3 ? '#ffb8a0' : T.port[1]));
  // The core's socket: a steel rim with eight bolts.
  P.disc(CORE.x + 0.5, CORE.y + 0.5, CORE.r + 0.5, (d, dx, dy) => {
    if (d > CORE.r - 0.25) {
      const a = Math.atan2(dy, dx);
      const bolt = Math.abs((((a / (Math.PI / 4)) % 1) + 1) % 1 - 0.5) > 0.42 && d < CORE.r + 0.25 && d > CORE.r - 0.05;
      return bolt ? ST[7] : dx + dy < 0 ? ST[3] : ST[1];
    }
    return HOT[0];
  });
  // Battle damage: ragged holes glowing deep inside, soot above them.
  for (const [hx, hy, r] of HOLES[stage]) {
    for (let fy = Math.floor((hy - 7) * k); fy < (hy + 5) * k; fy++) {
      for (let fx = Math.floor((hx - 5) * k); fx < (hx + 5) * k; fx++) {
        const x = P.at(fx), y = P.at(fy);
        if (!solid2(x, y)) continue;
        const d = Math.hypot(x - hx, y - hy);
        const rr = r + 0.45 * Math.sin(Math.atan2(y - hy, x - hx) * 5 + hx);
        if (d <= rr) {
          const pipe = Math.abs(y - hy - (x - hx) * 0.3) < 0.3 && d < rr - 0.5;
          const ring = d / rr;
          P.set(fx, fy, pipe ? ST[4] : ring < 0.3 ? HOT[4] : ring < 0.5 ? HOT[3] : ring < 0.72 ? HOT[2] : ring < 0.86 ? HOT[1] : HOT[0]);
        } else if (d <= rr + 1.4 && grit(fx, fy, hx) < 0.7) {
          P.set(fx, fy, ST[0]);
        } else if (y < hy - rr && Math.abs(x - hx) < r * 0.8 && hy - y < 6 && grit(fx, fy, hy) < 0.25 * (1 - (hy - y) / 6)) {
          P.set(fx, fy, ST[1]);
        }
      }
    }
  }
  return P.done(CRAWLER_W, BODY_H);
}

// What's drawn in front of its near legs: take A's armour caps over its
// hips (a picture the size of its box, mostly empty).
function paintFront(k, take) {
  const P = painter(CRAWLER_W, BODY_H, k);
  const ST = TAKES[take].steel;
  if (take === 'A') {
    for (const hx of [16, 36, 56]) {
      P.layer(hx - 4, 32, hx + 4, 37.5, (x, y) => ((x - hx) / 4) ** 2 + ((y - 37.5) / 5.5) ** 2 <= 1 && y <= 37.5, (x, y, ed) => {
        if (Math.hypot(x - hx, y - 35.5) < 0.55) return ST[7];
        const v = 0.6 - 0.45 * ((x - hx) / 4) - 0.4 * ((y - 32) / 5.5);
        if (ed.right && !ed.top) return RIM;
        return ST[lit(Math.max(1, Math.min(6, Math.round(1 + v * 5.5))), ed)];
      });
    }
  }
  return P.done(CRAWLER_W, BODY_H);
}

const pics = new Map();
export const crawler2Pictures = () => pics.size; // (for the tests)
// Its body in damage stage 0..2, painted once at fineness k.
export function crawlerBody(stage, k, take = 'A') {
  const key = 'b|' + stage + '|' + k + '|' + take;
  let p = pics.get(key);
  if (!p) pics.set(key, (p = paintBody(stage, k, take)));
  return p;
}
export function crawlerFront(k, take = 'A') {
  const key = 'f|' + k + '|' + take;
  let p = pics.get(key);
  if (!p) pics.set(key, (p = paintFront(k, take)));
  return p;
}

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
function strut(ctx, ST, x0, y0, x1, y1, w, tone, far) {
  const ux = x1 - x0, uy = y1 - y0;
  const l = Math.hypot(ux, uy) || 1;
  let nx = -uy / l, ny = ux / l;
  if (nx + ny > 0) { nx = -nx; ny = -ny; }
  line(ctx, x0, y0, x1, y1, w + 1, PAL.ink);
  line(ctx, x0, y0, x1, y1, w, ST[tone]);
  const off = w / 2 - 0.375;
  line(ctx, x0 + nx * off, y0 + ny * off, x1 + nx * off, y1 + ny * off, 0.5, ST[Math.min(7, tone + 2)]);
  line(ctx, x0 - nx * off, y0 - ny * off, x1 - nx * off, y1 - ny * off, 0.5, far ? ST[0] : ST[Math.max(0, tone - 2)]);
  if (!far) line(ctx, x0 - nx * (off - 0.5), y0 - ny * (off - 0.5), x1 - nx * (off - 0.5), y1 - ny * (off - 0.5), 0.25, RIM_DIM);
}

// Six legs, as today's (the same joints and walk): the far three darker,
// behind; the near three in front, each a thick thigh, a shin with a
// hydraulic rod, a bolted knee and a three-toed foot.
const HIPS = { near: [16, 36, 56], far: [22, 42, 62] };
export function drawLegs(ctx, ox, oy, step, walking, front, take = 'A') {
  ctx.save();
  (front ? HIPS.near : HIPS.far).forEach((hx, i) => drawLeg(ctx, ox, oy, hx, step + i * 2.1 + (front ? 0 : Math.PI), walking, front, take));
  ctx.restore();
}
// One leg from its hip at hx, at point ph of its stride.
function drawLeg(ctx, ox, oy, hx, ph, walking, front, take) {
  const T = TAKES[take];
  const ST = T.steel;
  {
    const sway = Math.sin(ph) * 3 * walking;
    const lift = Math.max(0, Math.cos(ph)) * 3 * walking;
    const kx = snapQ(ox + hx - 4 + sway);
    const ky = snapQ(oy + 29 - lift);
    const fx = snapQ(ox + hx - 8 + sway * 1.6);
    const fy = snapQ(oy + CRAWLER_H - 1 - lift);
    const hx0 = ox + hx;
    const hy0 = oy + 35;
    if (front) {
      strut(ctx, ST, hx0, hy0, kx, ky, take === 'A' ? 4 : 3.5, 4, false);
      strut(ctx, ST, kx, ky, fx, fy, 3, 5, false);
      if (take === 'C') {
        // hazard bands round the shin
        for (const f of [0.55, 0.7]) {
          const bx = kx + (fx - kx) * f, by = ky + (fy - ky) * f;
          ctx.fillStyle = PAL.ink;
          ctx.fillRect(snapQ(bx - 1.75), snapQ(by - 0.5), 3.5, 1);
          ctx.fillStyle = T.hazard[f < 0.6 ? 1 : 0];
          ctx.fillRect(snapQ(bx - 1.5), snapQ(by - 0.25), 3, 0.5);
        }
      }
      const rx = (kx + fx) / 2, ry = (ky + fy) / 2;
      line(ctx, kx + 1.75, ky + 0.5, rx + 1.75, ry, 1.5, PAL.ink, 'butt');
      line(ctx, kx + 1.75, ky + 0.5, rx + 1.75, ry, 1, ST[3], 'butt');
      line(ctx, rx + 1.75, ry, fx + 1.5, fy - 2.5, 0.5, ST[7], 'butt');
      ctx.fillStyle = PAL.ink;
      fillDisc(ctx, kx, ky, 2.75);
      ctx.fillStyle = ST[3];
      fillDisc(ctx, kx, ky, 2.25);
      ctx.fillStyle = ST[5];
      fillDisc(ctx, kx - 0.25, ky - 0.25, 1.5);
      ctx.fillStyle = take === 'B' ? T.port[1] : ST[1];
      fillDisc(ctx, kx, ky, 0.75);
      ctx.fillStyle = ST[7];
      ctx.fillRect(snapQ(kx - 1.25), snapQ(ky - 1.5), 0.5, 0.25);
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(fx - 4, fy - 1.25, 8, 2.25);
      ctx.fillRect(fx - 1.5, fy - 2.25, 3, 1.25);
      ctx.fillStyle = ST[3];
      ctx.fillRect(fx - 3.5, fy - 0.75, 7, 1.25);
      ctx.fillRect(fx - 1, fy - 1.75, 2, 1);
      ctx.fillStyle = ST[6];
      ctx.fillRect(fx - 3.5, fy - 0.75, 7, 0.25);
      ctx.fillRect(fx - 1, fy - 1.75, 2, 0.25);
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(fx - 1.25, fy - 0.5, 0.25, 1);
      ctx.fillRect(fx + 1, fy - 0.5, 0.25, 1);
    } else {
      strut(ctx, ST, hx0, hy0, kx, ky, 2.5, 2, true);
      strut(ctx, ST, kx, ky, fx, fy, 2, 2, true);
      ctx.fillStyle = PAL.ink;
      fillDisc(ctx, kx, ky, 1.75);
      ctx.fillStyle = ST[2];
      fillDisc(ctx, kx, ky, 1.25);
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(fx - 3, fy - 1, 6, 2);
      ctx.fillStyle = ST[2];
      ctx.fillRect(fx - 2.5, fy - 0.5, 5, 1);
    }
  }
}

// Its shadow on the ground under it (groundY: the floor's top).
export function drawShadow(ctx, ox, groundY) {
  ctx.fillStyle = 'rgba(16, 6, 12, 0.42)';
  for (let dy = 0; dy < 2.5; dy += 0.25) {
    const hw = 33 * Math.sqrt(1 - ((dy - 1.25) / 1.35) ** 2);
    ctx.fillRect(snapQ(ox + 36 - hw), groundY - 1.25 + dy, snapQ(hw * 2), 0.25);
  }
}

// Moving extras: A's aerial with a blinking tip, C's exhaust smoke. t is
// the time; drawn after the body (Math.random only, never the game's dice).
export function drawExtras(ctx, ox, oy, t, take = 'A') {
  if (take === 'A') {
    const bx = ox + 39.5, by = oy + 5;
    const sway = Math.sin(t * 2.3) * 0.5;
    line(ctx, bx, by, snapQ(bx + 2 + sway), oy - 6, 0.5, PAL.ink, 'butt');
    if (Math.floor(t * 2) % 2 === 0) {
      ctx.fillStyle = '#e8584a';
      ctx.fillRect(snapQ(bx + 2 + sway) - 0.5, oy - 6.5, 1, 1);
    }
  }
  if (take === 'C') {
    const SM = ['#3a2f31', '#4d4245', '#615457'];
    for (const [sx, sy] of [[ox + 42.75, oy + 6.5], [ox + 45.25, oy + 8.5]]) {
      for (let i = 0; i < 4; i++) {
        const a = ((t * 0.7 + i / 4 + sx * 0.13) % 1);
        const r = 0.8 + a * 2.2;
        ctx.fillStyle = SM[Math.min(2, Math.floor(a * 3))];
        fillDisc(ctx, snapQ(sx + a * 5), snapQ(sy - a * 9), r);
      }
    }
  }
}

// The cannon (the same pivot, angle, length and recoil as today's, so its
// shells leave from the same place): a heavy gun, thick at its root, a
// fume extractor bulging halfway, and a slotted muzzle brake at its end,
// drawn along its own length and lit on the side facing the upper left.
export function drawBarrel(ctx, px, py, ang, len, recoil = 0, take = 'A') {
  const ux = Math.cos(ang), uy = Math.sin(ang);
  ctx.save();
  ctx.translate(snapQ(px - ux * recoil), snapQ(py - uy * recoil));
  ctx.rotate(ang);
  paintBarrel(ctx, len, uy - ux > 0 ? 1 : -1, take);
  ctx.restore();
}
// The gun lying along x from its pivot at 0 (litY: which side of it, along
// it, faces the light).
function paintBarrel(ctx, len, litY, take) {
  const ST = TAKES[take].steel;
  const segs = [[0, 4.5, 2.5], [4, len - 4, 1.6], [len * 0.5 - 1.75, len * 0.5 + 1.75, 2.2], [len - 4.5, len + 0.5, 2.5]];
  ctx.fillStyle = PAL.ink;
  for (const [a, b, h] of segs) ctx.fillRect(a - 0.5, -h - 0.5, b - a + 1, 2 * h + 1);
  segs.forEach(([a, b, h], i) => {
    ctx.fillStyle = ST[4];
    ctx.fillRect(a, -h, b - a, 2 * h);
    ctx.fillStyle = ST[6];
    ctx.fillRect(a, litY > 0 ? h - 0.75 : -h, b - a, 0.75);
    ctx.fillStyle = ST[5];
    ctx.fillRect(a, litY > 0 ? h - 1.25 : -h + 0.75, b - a, 0.5);
    ctx.fillStyle = ST[2];
    ctx.fillRect(a, litY > 0 ? -h : h - 0.75, b - a, 0.75);
    if (i !== 1) {
      ctx.fillStyle = ST[2];
      ctx.fillRect(b - 0.5, -h, 0.5, 2 * h);
      ctx.fillStyle = ST[6];
      ctx.fillRect(a, -h, 0.5, 2 * h);
    }
  });
  // (a coloured band behind the brake, and the brake's slots)
  ctx.fillStyle = take === 'B' ? TAKES.B.red[3] : take === 'C' ? TAKES.C.hazard[0] : ST[5];
  ctx.fillRect(len - 6, -1.6, 1, 3.2);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(len - 3.25, -2.5, 0.75, 5);
  ctx.fillRect(len - 1.5, -2.5, 0.75, 5);
}

// The core and the two armour plates over it (open: 0 shut .. 1 wide): a
// glowing furnace eye behind plates edged with warning stripes.
export function drawCore(ctx, cx, cy, open, t, hit, take = 'A') {
  drawEye(ctx, cx, cy, t, hit);
  const plate = Math.round(6 * (1 - open) * 4) / 4;
  if (plate > 0) drawPlates(ctx, cx, cy, plate, take);
}
function drawEye(ctx, cx, cy, t, hit) {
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
}
// (plate: how far each has slid over it, 0 to 6 game pixels)
function drawPlates(ctx, cx, cy, plate, take) {
  const ST = TAKES[take].steel;
  const half = (y, h, upper) => {
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(cx - 6, y - 0.5, 13, h + 1);
    ctx.fillStyle = ST[4];
    ctx.fillRect(cx - 5.5, y, 12, h);
    if (h < 1) return;
    ctx.fillStyle = ST[6];
    ctx.fillRect(cx - 5.5, y, 12, 0.5);
    ctx.fillStyle = ST[2];
    ctx.fillRect(cx - 5.5, y + h - 0.5, 12, 0.5);
    const ey = upper ? y + h - 1.25 : y + 0.5;
    if (h >= 2.5) {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? PAL.ink : take === 'B' ? TAKES.B.red[3] : PAL.amberSoft;
        ctx.fillRect(cx - 5.5 + i * 2, ey, 2, 0.75);
      }
    }
    if (h >= 3.5) {
      ctx.fillStyle = ST[7];
      for (let bx = -4; bx <= 5; bx += 3) ctx.fillRect(cx + bx, upper ? y + 0.75 : y + h - 1.25, 0.5, 0.5);
    }
  };
  half(cy - 5.5, plate - 0.5, true);
  half(cy + 7 - plate, plate - 0.5, false);
}

// ---------------------------------------------------------------- in the game
// (v0.48.0) Drawn from scratch every frame, its legs, core, cannon and
// shadow took 325 of the fight's 590 drawing calls. The game copies them
// from pictures painted once instead: movingParts(k) paints them as Rust
// Moon starts, and the pic... functions below draw them.
//   legs    each leg in 40 points of its stride at full walk, 20 at one and
//           two thirds of it (as it stops), and standing
//   core    the furnace eye in its three looks, its plates at every opening
//   barrel  the gun lying flat, lit from above and from below; turned as
//           it's drawn
const LEG = { left: 18, top: 22, w: 23, h: 31, cols: 9 };
const STRIDE = [1, 20, 20, 40]; // points of the stride at each third of a full walk
const FIRST = [0, 1, 21, 41]; // (where each begins in the sheet)
const CORE_BOX = { x: 7, y: 7, w: 15, h: 16 };
const GUN = { left: 2, half: 4, w: 24 };
// A blank picture w x h game pixels with n sharp pixels each, and its
// context scaled to game pixels.
function blank(w, h, n) {
  const lo = document.createElement('canvas');
  lo.width = w;
  lo.height = h;
  const hi = document.createElement('canvas');
  hi.width = w * n;
  hi.height = h * n;
  lo.hi = hi;
  const c = hi.getContext('2d');
  c.scale(n, n);
  return [lo, c];
}
function legSheet(k, front, take) {
  const n = FIRST[3] + STRIDE[3];
  const [pic, c] = blank(LEG.w * LEG.cols, LEG.h * Math.ceil(n / LEG.cols), k);
  for (let third = 0; third < 4; third++) {
    for (let i = 0; i < STRIDE[third]; i++) {
      const at = FIRST[third] + i;
      const x = (at % LEG.cols) * LEG.w, y = Math.floor(at / LEG.cols) * LEG.h;
      drawLeg(c, x + LEG.left, y - LEG.top, 0, (i / STRIDE[third]) * Math.PI * 2, third / 3, front, take);
    }
  }
  return pic;
}
const parts = new Map();
export function movingParts(k, take = 'B') {
  const key = k + '|' + take;
  let P = parts.get(key);
  if (P) return P;
  const small = (w, h, n, paint) => {
    const [pic, c] = blank(w, h, n);
    paint(c);
    return pic;
  };
  P = {
    near: legSheet(k, true, take),
    far: legSheet(k, false, take),
    // (its eye dim, bright, hit)
    eye: [[0, false], [Math.PI / 18, false], [0, true]].map(([t, hit]) => small(CORE_BOX.w, CORE_BOX.h, k, (c) => drawEye(c, CORE_BOX.x, CORE_BOX.y, t, hit))),
    // (its plates 0.25, 0.5 .. 6 game pixels shut)
    plates: Array.from({ length: 24 }, (_, i) => small(CORE_BOX.w, CORE_BOX.h, k, (c) => drawPlates(c, CORE_BOX.x, CORE_BOX.y, (i + 1) / 4, take))),
    // (finer, as it's turned to any angle)
    barrel: [-1, 1].map((lit) => small(GUN.w, GUN.half * 2, k * 2, (c) => {
      c.translate(GUN.left, GUN.half);
      paintBarrel(c, 18, lit, take);
    })),
    // (the hole in its turret, growing open in 4 steps: dim, bright, hit;
    // then the ring that marks it)
    breach: [0, 1, 2].map((look) => [1, 2, 3, 4].map((n) => small(16, 16, k, (c) => paintBreach(c, n / 4, look)))),
    ring: small(20, 20, k, (c) => {
      c.strokeStyle = PAL.ink;
      c.lineWidth = 1.5;
      for (const [w, col] of [[1.75, PAL.ink], [0.75, PAL.amberLight]]) {
        c.lineWidth = w;
        c.strokeStyle = col;
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.arc(10, 10, 7.5, (i + 0.18) * (Math.PI / 2), (i + 0.82) * (Math.PI / 2));
          c.stroke();
        }
      }
    }),
    shadow: small(72, 4, k, (c) => drawShadow(c, 0, 1.5)),
  };
  parts.set(key, P);
  return P;
}
export const partsPainted = () => parts.size; // (for the tests)
export function picLegs(ctx, ox, oy, step, walking, front, k) {
  const sheet = movingParts(k)[front ? 'near' : 'far'];
  const third = Math.round(Math.max(0, Math.min(1, walking)) * 3);
  const n = STRIDE[third];
  const hips = front ? HIPS.near : HIPS.far;
  for (let i = 0; i < 3; i++) {
    const turn = (step + i * 2.1 + (front ? 0 : Math.PI)) / (Math.PI * 2);
    const at = FIRST[third] + (((Math.round(turn * n) % n) + n) % n);
    ctx.drawImage(sheet, (at % LEG.cols) * LEG.w, Math.floor(at / LEG.cols) * LEG.h, LEG.w, LEG.h, ox + hips[i] - LEG.left, oy + LEG.top, LEG.w, LEG.h);
  }
}
export function picCore(ctx, cx, cy, open, t, hit, k) {
  const P = movingParts(k);
  const plate = Math.round(24 * (1 - open));
  if (plate < 24 || hit) ctx.drawImage(P.eye[hit ? 2 : Math.sin(t * 9) > 0 ? 1 : 0], cx - CORE_BOX.x, cy - CORE_BOX.y);
  if (plate > 0) ctx.drawImage(P.plates[plate - 1], cx - CORE_BOX.x, cy - CORE_BOX.y);
}
// The hole burnt through its turret (open: 0..1), fire inside a ragged edge
// of torn, glowing metal, in a 16 x 16 box.
function paintBreach(c, open, look) {
  const C = look === 2 ? [PAL.ink, PAL.cream, PAL.cream, PAL.cream, PAL.cream] : [PAL.ink, '#7a2a1a', HOT[2], look ? HOT[4] : HOT[3], look ? PAL.cream : HOT[4]];
  [5.4, 4.5, 3.6, 2.4, 1.2].forEach((r, i) => {
    c.fillStyle = C[i];
    c.beginPath();
    for (let n = 0; n < 14; n++) {
      const a = (n / 14) * Math.PI * 2;
      const q = r * open * (n % 2 ? 0.8 : 1.08 + 0.12 * Math.sin(n * 2.4));
      c.lineTo(8 + Math.cos(a) * q, 8 + Math.sin(a) * q * 0.95);
    }
    c.closePath();
    c.fill();
  });
}
export function picBreach(ctx, cx, cy, open, t, hit, k) {
  const P = movingParts(k);
  const n = Math.max(0, Math.min(3, Math.ceil(open * 4) - 1));
  ctx.drawImage(P.breach[hit ? 2 : Math.sin(t * 9) > 0 ? 1 : 0][n], cx - 8, cy - 8);
  if (open > 0.5 && Math.floor(t * 6) % 2 === 0) ctx.drawImage(P.ring, cx - 10, cy - 10);
}
export function picBarrel(ctx, px, py, ang, recoil, k) {
  const ux = Math.cos(ang), uy = Math.sin(ang);
  ctx.save();
  ctx.translate(snapQ(px - ux * recoil), snapQ(py - uy * recoil));
  ctx.rotate(ang);
  ctx.imageSmoothingEnabled = true; // (turned: smooth edges, as when it was drawn by lines)
  ctx.drawImage(movingParts(k).barrel[uy - ux > 0 ? 1 : 0], -GUN.left, -GUN.half);
  ctx.restore();
}
export function picShadow(ctx, ox, groundY, k) {
  ctx.drawImage(movingParts(k).shadow, ox, groundY - 1.5);
}
