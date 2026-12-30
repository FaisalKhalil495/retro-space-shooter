// The Corsair large and smooth, from chosen angles: the pictures the owner
// attaches when asking for a painting of it (and what the icon is judged by).
//   node tools/look/corsair-ref.mjs <out.png> [sheet | cover | hangar]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { buildCorsair, CORSAIR_MAT } from '../../js/corsair.js';
const [out, what = 'sheet'] = process.argv.slice(2);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const turn = ([x, y, z], { yaw, pitch, roll }) => {
  [y, z] = [y * Math.cos(roll) - z * Math.sin(roll), y * Math.sin(roll) + z * Math.cos(roll)];
  [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
  return [x * Math.cos(pitch) - y * Math.sin(pitch), x * Math.sin(pitch) + y * Math.cos(pitch), z];
};
const AA = 3;
const tris = buildCorsair().tris;
const SUN = norm([-0.35, 0.8, 0.55]);
function draw(W, H, views) {
  const w = W * AA, h = H * AA;
  const col = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const g = 176 - (y / h) * 46; col.set([g, g + 2, g + 7], (y * w + x) * 3); }
  for (const v of views) {
    const zb = new Float32Array(w * h).fill(Infinity);
    const part = new Int32Array(w * h).fill(-1);
    const ids = {};
    const to = (p) => { const r = turn(p, v); const z = 70 - r[2]; const k = (v.scale * AA * 70) / z; return { x: v.cx * AA + r[0] * k, y: v.cy * AA - r[1] * k, z, r }; };
    for (const [a, b, c, mat, pn] of tris) {
      const [A, B, C] = [a, b, c].map(to);
      let n = norm(cross(sub(B.r, A.r), sub(C.r, A.r)));
      if (n[2] < 0) n = n.map((q) => -q);
      const shiny = Math.max(0, dot(norm([SUN[0], SUN[1], SUN[2] + 1]), n)) ** 22;
      const lit = mat === 'glow' || mat === 'energy' ? 0.9 : Math.min(1, 0.14 + Math.max(0, dot(n, SUN)) * (mat === 'trim' || mat === 'glass' ? 0.72 : 0.52));
      const ramp = CORSAIR_MAT[mat].map(rgb);
      const q = lit * 4, i0 = Math.min(3, Math.floor(q)), f = q - i0;
      const paint = ramp[i0].map((u, i) => u + (ramp[i0 + 1][i] - u) * f + (mat === 'glow' || mat === 'energy' ? 0 : shiny * 45));
      const id = ids[pn] ?? (ids[pn] = Object.keys(ids).length);
      const area = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y);
      if (Math.abs(area) < 1e-6) continue;
      const [x0, x1] = [Math.max(0, Math.floor(Math.min(A.x, B.x, C.x))), Math.min(w - 1, Math.ceil(Math.max(A.x, B.x, C.x)))];
      const [y0, y1] = [Math.max(0, Math.floor(Math.min(A.y, B.y, C.y))), Math.min(h - 1, Math.ceil(Math.max(A.y, B.y, C.y)))];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const w0 = ((B.x - x) * (C.y - y) - (C.x - x) * (B.y - y)) / area;
        const w1 = ((C.x - x) * (A.y - y) - (A.x - x) * (C.y - y)) / area;
        if (w0 < 0 || w1 < 0 || w0 + w1 > 1) continue;
        const z = w0 * A.z + w1 * B.z + (1 - w0 - w1) * C.z - (mat === 'energy' ? 0.4 : 0); // (the rods' light lies on top of their barrels)
        const i = y * w + x;
        if (z >= zb[i]) continue;
        zb[i] = z; part[i] = id; col.set(paint, i * 3);
      }
    }
    // thin dark lines where parts meet
    const E = 3;
    for (let y = E; y < h - E; y++) for (let x = E; x < w - E; x++) {
      const i = y * w + x;
      if (part[i] < 0) continue;
      for (const j of [i - E, i + E, i - E * w, i + E * w]) if (part[j] !== part[i] && (part[j] < 0 || zb[j] > zb[i])) { col.set([14, 15, 22], i * 3); break; }
    }
  }
  const px = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) {
    let s = 0;
    for (let j = 0; j < AA; j++) for (let i = 0; i < AA; i++) s += col[((y * AA + j) * w + x * AA + i) * 3 + c];
    px[(y * W + x) * 3 + c] = Math.max(0, Math.min(255, s / (AA * AA)));
  }
  const ppm = out + '.ppm';
  fs.writeFileSync(ppm, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), px]));
  execFileSync('convert', [ppm, out]);
  fs.unlinkSync(ppm);
}
const COVER = { yaw: -0.18, pitch: 0.04, roll: 0.95 };
const HANGAR = { yaw: 0.45, pitch: 0, roll: 0.32 };
if (what === 'cover') draw(1500, 900, [{ ...COVER, scale: 58, cx: 750, cy: 450 }]);
else if (what === 'hangar') draw(1500, 900, [{ ...HANGAR, scale: 58, cx: 750, cy: 450 }]);
else draw(1800, 1300, [ // (as in the two paintings, then from the side and from above)
  { ...COVER, scale: 34, cx: 440, cy: 330 },
  { ...HANGAR, scale: 37, cx: 1360, cy: 330 },
  { yaw: 0, pitch: 0, roll: 0, scale: 35, cx: 450, cy: 980 },
  { yaw: 0, pitch: 0, roll: Math.PI / 2, scale: 29, cx: 1350, cy: 970 },
]);
