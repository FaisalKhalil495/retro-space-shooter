import { Strips } from './strips.js?v=0.65.0';
import { VIEW_W, VIEW_H } from './config.js?v=0.65.0';
import { seeded } from './util.js?v=0.65.0';
import { look } from './look.js?v=0.65.0';
import { newPicture } from './picture.js?v=0.65.0';

// Rust Moon in the new look (level 2's redesign, step 3; the owner's pick
// "A: Dusk canyon" of three concept pictures, tools/look/canyon-concepts.js).
// Layers back to front, each moving at its own speed so the canyon has
// depth:
//   1 a dusk sky, violet high up to orange at the horizon, a few stars,
//     and a low sun on the right with a warm halo (never moves)
//   2 the furthest buttes, almost lost in the haze (barely move)
//   3 far mesas, flat-topped, their rims lit by the sun; on them a wrecked
//     sail ship of the Dust Pirates and the smoke of their camp
//   4 nearer canyon walls, rough and layered, lit on the slopes facing the
//     sun
//   5 bands of dust drifting across
//   6 dust devils spinning along the floor
//   7 in front of everything: a few grains of sand blowing past.
// The floor and the rock spires you can crash into are terrain.js's (their
// new look is there too). Everything is painted once per art fineness and
// only moved after that; the sky and the furthest buttes are painted into
// one screen-sized picture only every sixth frame (they hardly move).

export const DUSK = {
  sky: [[0, '#1c1226'], [0.35, '#361a32'], [0.62, '#6a2c34'], [0.82, '#b2523a'], [1, '#e88e4a']],
  horizon: 112,
  sun: { x: 156, y: 76, r: 11, core: '#ffdca4', mid: '#f2a45c', halo: '#ff9a4a', haloR: 60, haloA: 0.55 },
  far: { col: '#4e2636', haze: '#a2483c', rim: '#f0a060', top: 84, amp: 14 },
  mid: { col: '#30182a', strata: '#26121f', rim: '#d0683e', top: 100, amp: 18 },
  // The rock spires (solid): darkest (their outline) to the lit rim.
  spire: ['#140a12', '#2a1420', '#46202a', '#7a3a2e', '#c4603a', '#f8aa66'],
  floor: { base: '#26141c', mid: '#3e2026', top: '#7a3a2e', lip: '#e0884a', speck: '#a85438' },
  dust: '#f0a060',
};

const L = VIEW_W * 2; // (each moving layer repeats every two screens)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mix(a, b, t) {
  const A = hex(a);
  const B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
// A colour as a pixel value (with its alpha, 0-1).
const pix = (c, a = 1) => {
  const [r, g, b] = hex(c);
  return ((Math.round(a * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
};
const pixCache = new Map();
const px1 = (c) => {
  let v = pixCache.get(c);
  if (v === undefined) pixCache.set(c, (v = pix(c)));
  return v;
};
// A colour from a list of [t, colour] stops: four steps between stops,
// with an ordered dither between neighbouring steps (bx, by: the cell's
// place in the 4 x 4 dither pattern).
export function ramp(stops, t, bx, by) {
  t = Math.max(0, Math.min(1, t));
  let i = 0;
  while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
  const [t0, c0] = stops[i];
  const [t1, c1] = stops[i + 1];
  const q = ((t - t0) / (t1 - t0)) * 4;
  const lo = Math.floor(q);
  const pick = q - lo > (BAYER[by * 4 + bx] + 0.5) / 16 ? lo + 1 : lo;
  return mix(c0, c1, Math.min(4, pick) / 4);
}
// The ramp's colours are worked out once (there are only a few): a table
// per list of stops, 401 steps x the 16 places in the dither pattern.
const rampTables = new WeakMap();
export function rampPix(stops, t, bx, by) {
  let tab = rampTables.get(stops);
  if (!tab) rampTables.set(stops, (tab = new Uint32Array(401 * 16)));
  const i = Math.round(Math.max(0, Math.min(1, t)) * 400) * 16 + by * 4 + bx;
  return tab[i] || (tab[i] = px1(ramp(stops, (i >> 4) / 400, bx, by)));
}

// A picture w x h (game pixels) at fineness k, carrying its sharp version
// as .hi like every new-look picture, painted cell by cell: fn(x, y, bx, by)
// gives a cell's pixel value (0 = clear) for the cell at game (x, y);
// cells are `cell` game pixels (half a pixel for far scenery: chunkier
// than the sprites, as it sits far behind them).
export function paintPic(w, h, k, cell, fn) {
  const hi = newPicture();
  hi.width = Math.round(w * k);
  hi.height = Math.round(h * k);
  const c = newPicture();
  c.width = w;
  c.height = h;
  c.hi = hi;
  const x = hi.getContext('2d');
  const img = x.createImageData(hi.width, hi.height);
  const buf = new Uint32Array(img.data.buffer);
  const n = Math.max(1, Math.round(cell * k));
  for (let py = 0; py < hi.height; py += n) {
    for (let px = 0; px < hi.width; px += n) {
      const v = fn(px / k, py / k, (px / n) & 3, (py / n) & 3);
      if (!v) continue;
      for (let yy = py; yy < Math.min(py + n, hi.height); yy++) {
        const row = yy * hi.width;
        for (let xx = px; xx < Math.min(px + n, hi.width); xx++) buf[row + xx] = v;
      }
    }
  }
  x.putImageData(img, 0, 0);
  return c;
}

// A skyline that repeats every L game pixels: a height (game y) for each x.
// flat: mesas (level tops, sides sloping like scree); otherwise rough walls.
function skyline(seed, top, amp, flat) {
  const r = seeded(seed);
  const B = 40; // (the start is blended into what follows the end: no seam)
  const ys = [];
  let y = top + r() * amp;
  let target = y;
  let run = 0;
  for (let x = 0; x < L + B; x++) {
    if (flat) {
      if (run-- <= 0) {
        run = 8 + Math.floor(r() * 26);
        target = r() < 0.5 ? top + r() * amp : y + (r() - 0.5) * 6;
        target = Math.max(top - 4, Math.min(top + amp + 2, target));
      }
      y += Math.max(-2.2, Math.min(2.2, target - y));
    } else {
      y += (r() - 0.5) * 3 + (top + amp * 0.5 - y) * 0.08;
    }
    ys.push(y);
  }
  const out = [];
  for (let x = 0; x < L; x++) {
    let v = ys[x];
    if (x < B) v = ys[L + x] * (1 - x / B) + v * (x / B);
    if (!flat) v += Math.sin((x / L) * Math.PI * 2 * 19) * 2;
    out.push(flat ? Math.round(v * 2) / 2 : v);
  }
  out.push(out[0]);
  return out;
}

// A copy of a picture at a given screen scale (screen pixels per game
// pixel), made once per scale.
const copied = new Set(); // (every picture with such a copy)
// Lets go of the copies (a new level starts: the last one's scenery was up to
// 25 MB of them). Those still wanted are made again as they're drawn.
export function forgetDevices() {
  for (const pic of copied) pic.dev = null;
  copied.clear();
}
export function device(pic, sc) {
  const key = Math.round(sc * 1000);
  if (!pic.dev || pic.devKey !== key) {
    const c = newPicture();
    c.width = Math.round(pic.width * sc);
    c.height = Math.round(pic.height * sc);
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(pic.hi, 0, 0, c.width, c.height);
    pic.dev = c;
    copied.add(pic);
    pic.devKey = key;
  }
  return pic.dev;
}

const made = new Map();
// Everything the canyon needs at fineness k, painted once.
export function canyonArt(k) {
  while (!made.has(k)) canyonStep(k);
  return made.get(k);
}
// Paints the next layer only (false once they're all done): the canyon is
// painted ahead of time, a layer a frame, during the level-clear screen.
const making = new Map();
export function canyonStep(k) {
  if (made.has(k)) return false;
  if (!making.has(k)) making.set(k, canyonLayers(k));
  if (making.get(k).next().done) making.delete(k);
  return !made.has(k);
}
function* canyonLayers(k) {
  const C = DUSK;
  const r = seeded(7);
  // ---- 1 the sky, stars and the sun ----
  const sky = paintPic(VIEW_W, VIEW_H, k, 0.5, (x, y, bx, by) => rampPix(C.sky, y / C.horizon, bx, by));
  {
    const o = sky.hi.getContext('2d');
    o.scale(k, k);
    for (let i = 0; i < 18; i++) {
      const sx = r() * VIEW_W;
      const sy = r() * C.horizon * 0.62;
      const b = r();
      o.fillStyle = b > 0.85 ? '#fff1dc' : b > 0.5 ? '#b8a8c8' : '#6a5a7a';
      o.fillRect(Math.round(sx * 2) / 2, Math.round(sy * 2) / 2, 0.5, 0.5);
    }
    const s = C.sun;
    const [hr, hg, hb] = hex(s.halo);
    const g = o.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.haloR);
    g.addColorStop(0, `rgba(${hr},${hg},${hb},${s.haloA})`);
    g.addColorStop(0.35, `rgba(${hr},${hg},${hb},${s.haloA * 0.35})`);
    g.addColorStop(1, `rgba(${hr},${hg},${hb},0)`);
    o.fillStyle = g;
    o.fillRect(s.x - s.haloR, s.y - s.haloR, s.haloR * 2, s.haloR * 2);
    for (const [R, col] of [[s.r + 1.5, s.mid], [s.r, s.core]]) {
      o.fillStyle = col;
      o.beginPath();
      o.arc(s.x, s.y, R, 0, Math.PI * 2);
      o.fill();
    }
  }
  yield;
  // ---- 2 the furthest buttes ----
  const vfarTop = C.far.top - 16;
  const vfarLine = skyline(41, vfarTop, C.far.amp + 6, true);
  const vfarCol = mix(C.far.col, C.far.haze, 0.6);
  const vfarRamp = [[0, vfarCol], [1, C.far.haze]];
  const farRamp = [[0, C.far.col], [1, C.far.haze]];
  const VF0 = Math.floor(vfarTop - 2);
  const vfar = paintPic(L, VIEW_H - VF0, k, 0.5, (x, y, bx, by) => {
    const top = vfarLine[Math.floor(x)];
    const Y = y + VF0;
    if (Y < top) return 0;
    return rampPix(vfarRamp, (Y - top) / 30, bx, by);
  });
  yield;
  // ---- 3 far mesas, with the wreck and the camp's smoke ----
  const farLine = skyline(11, C.far.top, C.far.amp, true);
  const F0 = Math.floor(C.far.top - 14);
  const rim = px1(C.far.rim);
  const far = paintPic(L, VIEW_H - F0, k, 0.5, (x, y, bx, by) => {
    const top = farLine[Math.floor(x)];
    const Y = y + F0;
    if (Y < top) return 0;
    if (Y - top < 0.6) return rim;
    return rampPix(farRamp, Math.min(1, (Y - top) / 20) * 0.7, bx, by);
  });
  {
    const o = far.hi.getContext('2d');
    o.scale(k, k);
    o.translate(0, -F0);
    // A sail ship of the Dust Pirates, wrecked on a mesa top (twice round
    // the loop, so it doesn't come by too seldom).
    for (const wx of [46, 262]) {
      const wy = farLine[wx];
      o.fillStyle = mix(C.far.col, '#000000', 0.25);
      o.fillRect(wx - 5, wy - 2, 10, 2);
      o.fillRect(wx - 6, wy - 3, 2, 1.5);
      o.fillRect(wx + 1, wy - 9, 0.5, 7);
      o.beginPath();
      o.moveTo(wx + 1.5, wy - 8.5);
      o.lineTo(wx + 5, wy - 4);
      o.lineTo(wx + 1.5, wy - 3.5);
      o.fill();
      o.fillStyle = mix(C.far.col, C.far.rim, 0.35);
      o.fillRect(wx - 5, wy - 2, 10, 0.5);
    }
  }
  yield;
  // ---- 4 nearer canyon walls ----
  const midLine = skyline(23, C.mid.top, C.mid.amp, false);
  const M0 = Math.floor(C.mid.top - 6);
  const mrim = px1(C.mid.rim);
  const mhalf = px1(mix(C.mid.col, C.mid.rim, 0.35));
  const mcol = px1(C.mid.col);
  const mstr = px1(C.mid.strata);
  const mid = paintPic(L, VIEW_H - M0, k, 0.5, (x, y) => {
    const xi = Math.floor(x);
    const top = midLine[xi];
    const Y = y + M0;
    if (Y < top) return 0;
    // (light from the right: slopes rising to the right face the sun)
    const slope = midLine[Math.min(L, xi + 1)] - midLine[Math.max(0, xi - 1)];
    if (Y - top < 0.6) return slope < -0.3 ? mrim : mhalf;
    if (Y - top < 1.6 && slope < -1) return mhalf;
    const strata = Math.floor((Y + Math.sin((x / L) * Math.PI * 2 * 10) * 1.5) / 3) % 3 === 0;
    return strata ? mstr : mcol;
  });
  yield;
  // ---- 5 bands of dust (thicker in patches, so they're seen to drift) ----
  const D0 = 36;
  const dustPix = new Uint32Array(256);
  const bands = [[52, 0.08], [83, 0.11], [112, 0.1]];
  const dust = paintPic(L, 90, k, 0.5, (x, y, bx, by) => {
    const Y = y + D0;
    const u = (x / L) * Math.PI * 2;
    let a = 0;
    for (const [yc, amt] of bands) {
      const d = (Y - yc - Math.sin(u * 3 + yc) * 3) / 4.5;
      a += amt * Math.exp(-d * d) * (0.55 + 0.45 * Math.sin(u * 5 + yc) * Math.sin(u * 2 + 1.3));
    }
    a = Math.round(a * 40) / 40 + (BAYER[by * 4 + bx] / 16 - 0.5) * 0.02;
    if (a <= 0.012) return 0;
    const q = Math.min(255, Math.round(a * 255));
    return dustPix[q] || (dustPix[q] = pix(C.dust, q / 255));
  });
  yield;
  // ---- 6 a dust devil, in frames as it spins ----
  const devil = [];
  for (let f = 0; f < 8; f++) {
    const c = newPicture();
    c.width = 16;
    c.height = 32;
    c.hi = newPicture();
    c.hi.width = 16 * k;
    c.hi.height = 32 * k;
    const o = c.hi.getContext('2d');
    o.scale(k, k);
    const ph = (f / 8) * Math.PI * 2;
    for (let i = 0; i < 10; i++) {
      o.fillStyle = `rgba(240,160,96,${0.1 + i * 0.014})`;
      o.beginPath();
      o.ellipse(8 + Math.sin(i * 1.3 + ph) * (0.6 + i * 0.12), 30 - i * 3, 1.2 + i * 0.5, 1.1, 0, 0, Math.PI * 2);
      o.fill();
    }
    // grains whirling round it
    o.fillStyle = 'rgba(248,190,120,0.55)';
    for (let i = 0; i < 6; i++) {
      const h = 3 + i * 4.5;
      const R = 1.5 + h * 0.18;
      o.fillRect(Math.round((8 + Math.sin(ph * 2 + i * 2.1) * R) * 2) / 2, 30 - h, 0.5, 0.5);
    }
    devil.push(c);
  }
  // How far down each layer can still be seen: below that the next one in
  // front always hides it, so it isn't copied (v0.48.0).
  const farSeen = Math.max(...farLine) + 2;
  const midSeen = Math.max(...midLine) + 2;
  const art = { sky, vfar, VF0, far, F0, mid, M0, dust, D0, devil, farSeen, midSeen };
  made.set(k, art);
}

export class Canyon2 {
  constructor(floor = 14) {
    this.fy = VIEW_H - floor; // (the floor's top: the dust devils spin along it)
    this.r = seeded(4404);
    this.t = 0;
    this.vfarX = 0;
    this.farX = 0;
    this.midX = 0;
    this.dustX = 0;
    this.devils = [{ x: 150, t: 0 }];
    this.devilT = 4;
    this.grains = [];
    for (let i = 0; i < 12; i++) this.grains.push({ x: this.r() * VIEW_W, y: 20 + this.r() * (VIEW_H - 40), speed: 50 + this.r() * 50, len: 1.5 + this.r() * 3 });
    this.slow = new Strips();
    canyonArt(look.k); // (painted now, as the level starts)
  }

  update(dt) {
    this.t += dt;
    this.vfarX = (this.vfarX + 0.8 * dt) % L;
    this.farX = (this.farX + 3 * dt) % L;
    this.midX = (this.midX + 9 * dt) % L;
    this.dustX = (this.dustX + 1.5 * dt) % L;
    if ((this.devilT -= dt) <= 0) {
      this.devilT = 6 + this.r() * 7;
      this.devils.push({ x: VIEW_W + 10, t: 0 });
    }
    for (const d of this.devils) {
      d.x -= 14 * dt;
      d.t += dt;
    }
    if (this.devils.length && this.devils[0].x < -20) this.devils.shift();
    for (const g of this.grains) {
      g.x -= g.speed * dt;
      if (g.x < -6) {
        g.x = VIEW_W + this.r() * 20;
        g.y = 20 + this.r() * (VIEW_H - 40);
      }
    }
  }

  // The sky, the furthest buttes and the drifting dust: they hardly move,
  // so they're kept as one picture, repainted every sixth frame (strips.js).
  // at: how far the buttes and the dust have drifted.
  paintFar(x, sc, A, at) {
    x.imageSmoothingEnabled = false;
    x.drawImage(A.sky.hi, 0, 0, VIEW_W * sc, VIEW_H * sc);
    for (const [pic, off, y] of [[A.vfar, at[0], A.VF0], [A.dust, at[1], A.D0]]) {
      const ox = -Math.round(off * sc);
      x.drawImage(pic.hi, ox, y * sc, L * sc, pic.height * sc);
      if (ox + L * sc < VIEW_W * sc) x.drawImage(pic.hi, ox + L * sc, y * sc, L * sc, pic.height * sc);
    }
  }

  // A layer that repeats every L pixels, scrolled by `off`: copied from a
  // copy made at the screen's own size, pixel for pixel (stretching a
  // big picture every frame is what slows a phone).
  // Only down to `bottom` (game y): the rest is hidden.
  loop(ctx, pic, off, y, m, bottom) {
    const dev = device(pic, m.a);
    const dx = Math.round(m.e - (off / L) * dev.width);
    const dy = Math.round(m.f + y * m.a);
    const h = Math.min(dev.height, Math.ceil((bottom - y) * m.a));
    ctx.drawImage(dev, 0, 0, dev.width, h, dx, dy, dev.width, h);
    if (dx + dev.width < m.e + VIEW_W * m.a) ctx.drawImage(dev, 0, 0, dev.width, h, dx + dev.width, dy, dev.width, h);
  }

  draw(ctx, snap) {
    const A = canyonArt(look.k);
    const m = ctx.getTransform();
    const sc = m.a; // screen pixels per game pixel
    const seen = Math.min(Math.round(VIEW_H * sc), Math.ceil(A.farSeen * sc));
    this.slow.draw(ctx, Math.round(VIEW_W * sc), seen, Math.round(m.e), Math.round(m.f), A, () => [this.vfarX, this.dustX], (x, at) => this.paintFar(x, sc, A, at));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.loop(ctx, A.far, this.farX, A.F0, m, A.midSeen);
    this.loop(ctx, A.mid, this.midX, A.M0, m, this.fy + 2); // (the floor hides the rest)
    ctx.restore();
    for (const d of this.devils) ctx.drawImage(A.devil[Math.floor(d.t * 14) % 8], snap(d.x - 8), this.fy - 31);
  }

  // (Background.edges) The floor's own dark, at the edges a shake leaves bare.
  edges(ctx, X, Y, ex, ey, sc) {
    const W = Math.round(VIEW_W * sc), H = Math.round(VIEW_H * sc), top = Math.min(this.slow.H, Math.round(this.fy * sc)); // (and the foot of the walls)
    ctx.fillStyle = DUSK.floor.mid;
    if (ex) ctx.fillRect(ex > 0 ? X : X + W + ex, Y + top, Math.abs(ex), H - top);
    if (ey < 0) ctx.fillRect(X, Y + H + ey, W, -ey);
  }

  // What blows past in front of the fight: a few grains of sand.
  drawFront(ctx, snap) {
    ctx.fillStyle = 'rgba(248,190,120,0.28)';
    for (const g of this.grains) ctx.fillRect(snap(g.x), snap(g.y), g.len, 1 / look.k);
  }
}
