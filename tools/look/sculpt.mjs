// Sculpted pixel art: a shape described by distances (smooth bodies that
// melt together, bevelled blades cut from an outline), looked at pixel by
// pixel, lit in a few flat tones with a rim of light, a dark outline, and
// lamps that light what's round them. Far too slow for a phone: pictures
// made with it are baked into a file (tools only).
// Nose towards -x (left, the way enemies face), y up, z towards the viewer.
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

// ---- shapes: functions of (x, y, z) giving how far away the surface is ----
export const ball = (cx, cy, cz, rx, ry = rx, rz = rx) => (x, y, z) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz;
  const k = Math.hypot(a, b, c);
  const g = Math.hypot(a / rx, b / ry, c / rz);
  return g < 1e-6 ? -Math.min(rx, ry, rz) : (k * (k - 1)) / g;
};
// A limb from a to b, r0 thick at a and r1 at b.
export const limb = (a, b, r0, r1 = r0) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1;
  return (x, y, z) => {
    const t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l2);
    return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - (r0 + (r1 - r0) * t);
  };
};
export const box = (cx, cy, cz, hx, hy, hz, round = 0) => (x, y, z) => {
  const a = Math.abs(x - cx) - hx + round, b = Math.abs(y - cy) - hy + round, c = Math.abs(z - cz) - hz + round;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - round;
};
export const ring = (cx, cy, cz, R, r) => (x, y, z) => Math.hypot(Math.hypot(x - cx, y - cy) - R, z - cz) - r;
// How far a point is from a flat outline (negative inside).
const poly2 = (pts) => (x, y) => {
  let d = 1e9;
  let s = 1;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[j];
    const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey));
    d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d);
};
// A blade: an outline in the x-y plane, `t` thick in the middle and bevelled
// down to a sharp edge all round (steep: how quickly), centred at z.
export const blade = (pts, t, z0 = 0, steep = 0.7) => {
  const p = poly2(pts);
  return (x, y, z) => { const d = p(x, y), a = Math.abs(z - z0); return Math.max(d * 0.95, (a + d * steep) / Math.hypot(1, steep), a - t); };
};
// The same lying flat (an outline in x-z: a wing), at height y0 + tilt * z.
export const wing = (pts, t, y0 = 0, tilt = 0, steep = 0.6) => {
  const p = poly2(pts);
  return (x, y, z) => { const d = p(x, z), a = Math.abs(y - y0 - Math.abs(z) * tilt); return Math.max(d * 0.9, ((a + d * steep) / Math.hypot(1, steep)) * 0.9, (a - t) * 0.9); };
};
export const smin = (k, ...fs) => (x, y, z) => { let a = fs[0](x, y, z); for (let i = 1; i < fs.length; i++) { const b = fs[i](x, y, z); const h = Math.max(k - Math.abs(a - b), 0) / k; a = Math.min(a, b) - h * h * k * 0.25; } return a; };
export const cut = (f, ...gs) => (x, y, z) => { let d = f(x, y, z); for (const g of gs) d = Math.max(d, -g(x, y, z)); return d; };
export const both = (f, g) => (x, y, z) => Math.max(f(x, y, z), g(x, y, z));
export const mirror = (f) => (x, y, z) => f(x, y, Math.abs(z)); // (the same on the far side)
export const flipY = (f) => (x, y, z) => f(x, -y, z);
export const spin = (f, a, cx = 0, cy = 0) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(cx + (x - cx) * c + (y - cy) * s, cy - (x - cx) * s + (y - cy) * c, z); };
export const shift = (f, dx, dy, dz = 0) => (x, y, z) => f(x - dx, y - dy, z - dz);
export const pitch = (f, a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => f(x, y * c + z * s, z * c - y * s); };

// parts: [{ f, m: material name or fn(x, y, z) -> name }]
// mats: name -> { ramp: [dark .. light], gloss, lamp: colour (it shines) }
// lamps: [[x, y, z, reach, colour, strength]] light what's round them.
export function sculpt({ parts, lamps = [] }, { w, h, k = 4, scale = 1, mats, yaw = 0.35, tilt = 0.3, ink = '#0a0812', sun = [0.55, 0.62, 0.56], rim = '#e8ecff', rimAt = [0.9, 0.35, -0.3], rimMix = 0.45, rimFrom = 0.62, rimZ = 0.72, base = 0.14, roll = 0, pivot = [0, 0], mid = pivot, tile = 0, crease = 0.9, clip = null }) {
  const W = Math.round(w * k), H = Math.round(h * k);
  // (roll: the whole thing leant over on the screen, its nose down, about
  // `pivot`; mid: which place of it sits there. The light stays put.)
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const L = norm(sun), RD = norm(rimAt);
  const cy = Math.cos(yaw), sy = -Math.sin(yaw), // (its nose turned a little towards us)
    ct = Math.cos(tilt), st = Math.sin(tilt);
  // from the screen into the model: tilted (seen a little from above), then
  // turned (its nose a little towards us)
  const into = (x, y, z) => { const y1 = y * ct + z * st, z1 = z * ct - y * st; return [x * cy + z1 * sy, y1, z1 * cy - x * sy]; };
  const back = (n) => { const x1 = n[0] * cy - n[2] * sy, z1 = n[0] * sy + n[2] * cy; const y1 = n[1] * ct - z1 * st; return [x1 * cr - y1 * sr, x1 * sr + y1 * cr, n[1] * st + z1 * ct]; };
  // (tile: for something with hundreds of parts, only the ones near each
  // little square of the picture are looked at while drawing it)
  let near = parts.map((_, i) => i);
  const field = (x, y, z) => { let d = 1e9; for (let q = 0; q < near.length; q++) { const v = parts[near[q]].f(x, y, z); if (v < d) d = v; } return d; };
  const which = (x, y, z) => { let d = 1e9, w = 0; for (const i of near) { const v = parts[i].f(x, y, z); if (v < d) { d = v; w = i; } } return w; };
  const Z = new Float32Array(W * H).fill(-1e9);
  const who = new Int16Array(W * H).fill(-1);
  const far = Math.max(w, h) * 0.9 / scale;
  const dir = into(0, 0, -1);
  const C = Array.from({ length: W * H });
  for (const n of Object.keys(mats)) { const m = mats[n]; m.c = m.ramp.map(hex); if (m.lamp) m.l = hex(m.lamp); }
  const lm = lamps.map(([x, y, z, r, c, s = 1]) => [x, y, z, r, hex(c), s]);
  const rc = hex(rim);
  const all = near;
  const ray = (i, j) => { const qx = (i / k - w / 2) / scale - pivot[0], qy = -(j / k - h / 2) / scale - pivot[1]; return into(qx * cr + qy * sr + mid[0], qy * cr - qx * sr + mid[1], far); };
  const cells = [];
  // (clip: [x0, y0, x1, y1], sharp pixels: only this part of it is worked out)
  const [cx0, cy0, cx1, cy1] = clip || [0, 0, W, H];
  if (tile) for (let j = 0; j < H; j += tile) for (let i = 0; i < W; i += tile) {
    if (i + tile <= cx0 || j + tile <= cy0 || i >= cx1 || j >= cy1) { cells.push([]); continue; }
    const o = ray(i + tile / 2, j + tile / 2), reach = (tile * 0.71) / k / scale + 1.6;
    cells.push(all.filter((q) => { for (let t = 0; t < far * 2;) { const d = parts[q].f(o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t); if (d < reach) return true; t += Math.max(0.4, (d - reach) * 0.9); } return false; }));
  }
  const across = tile ? Math.ceil(W / tile) : 0;
  for (let j = cy0; j < cy1; j++) for (let i = cx0; i < cx1; i++) {
    if (tile) { near = cells[Math.floor(j / tile) * across + Math.floor(i / tile)]; if (!near.length) continue; }
    const qx = ((i + 0.5) / k - w / 2) / scale - pivot[0], qy = -((j + 0.5) / k - h / 2) / scale - pivot[1];
    const sx = qx * cr + qy * sr + mid[0], syy = qy * cr - qx * sr + mid[1];
    const o = into(sx, syy, far);
    let t = 0, hit = false;
    for (let q = 0; q < 90; q++) {
      const d = field(o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t);
      if (d < 0.02) { hit = true; break; }
      t += Math.max(0.015, d * 0.8);
      if (t > far * 2) break;
    }
    if (!hit) continue;
    const p = [o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t];
    const e = 0.04;
    const g = norm([field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]), field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)]);
    const n = back(g);
    const pi = which(...p);
    const m0 = parts[pi].m;
    const m = mats[typeof m0 === 'function' ? m0(...p) : m0];
    const idx = j * W + i;
    Z[idx] = -t; who[idx] = pi;
    if (m.lamp) { C[idx] = m.c[Math.min(m.c.length - 1, Math.floor(clamp(n[2] * 1.15) * m.c.length))]; continue; }
    // soft shade in the hollows
    let ao = 0;
    for (const s of [0.5, 1.2]) ao += clamp((s - field(p[0] + g[0] * s, p[1] + g[1] * s, p[2] + g[2] * s)) / s) * 0.5;
    const lit = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
    const v = base + lit * 0.95 - ao * 0.42;
    const N = m.c.length;
    let c = m.c[Math.max(0, Math.min(N - 1, Math.floor(v * N)))];
    if (m.gloss) { const hz = norm([L[0], L[1], L[2] + 1]); const sp = Math.max(0, n[0] * hz[0] + n[1] * hz[1] + n[2] * hz[2]) ** 24; if (sp > 0.5) c = mix(c, [255, 255, 255], m.gloss); }
    const edge = n[0] * RD[0] + n[1] * RD[1] + n[2] * RD[2];
    if (edge > rimFrom && n[2] < rimZ) c = mix(c, rc, rimMix);
    for (const [x, y, z, r, col, s] of lm) {
      const dx = x - p[0], dy = y - p[1], dz = z - p[2], d = Math.hypot(dx, dy, dz);
      if (d > r) continue;
      const f = Math.max(0, (g[0] * dx + g[1] * dy + g[2] * dz) / d + 0.25) * (1 - d / r) * s;
      const q = Math.floor(f * 5 + 0.5) / 5;
      c = mix(c, col, clamp(q) * (m.soak ?? 1)); // (soak: how much lamplight it takes)
    }
    C[idx] = c;
  }
  const out = new Uint8ClampedArray(W * H * 4);
  const ik = hex(ink);
  const at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = j * W + i;
    if (who[q] < 0) {
      // the outline goes round the outside
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const r = at(i + a, j + b); return r >= 0 && who[r] >= 0; })) { out.set([...ik, 255], q * 4); }
      continue;
    }
    let c = C[q];
    const lamp = mats[typeof parts[who[q]].m === 'function' ? '' : parts[who[q]].m]?.lamp;
    if (!lamp) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = at(i + a, j + b); if (r >= 0 && who[r] >= 0 && Z[r] - Z[q] > crease / Math.max(1, scale)) { c = mix(c, ik, 0.72); break; } }
    out.set([c[0], c[1], c[2], 255], q * 4);
  }
  return { W, H, data: out };
}
