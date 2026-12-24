// Bakes the Glacier Warden's new look, the Furnace Eye (take B of
// tools/look/warden-designs.js), into one picture the game loads:
// img/furnace-eye.png, and js/furnacemap.js (where each piece is in it, in
// sharp pixels, 4 a game pixel, and where it goes in the boss's box).
// One picture, so a phone's graphics chip never has to change picture while
// it draws the boss.   node tools/look/bake-warden.mjs
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const run = promisify(execFile);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const K = 4, TAU = Math.PI * 2, FRAMES = 8;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'warden-'));
// [name, layer, keep only within this far of the hub (game pixels)]
const jobs = [['body0', 'body1'], ['body1', 'body2'], ['body2', 'body3'], ['socket', 'socket'], ['iris0', 'iris0', 5.75], ['iris1', 'iris1', 5.75], ['iris2', 'iris2', 5.75], ['lid0', 'lid0'], ['lid1', 'lid1']];
for (let i = 0; i < FRAMES; i++) jobs.push(['ring' + i, 'ring:' + (i / FRAMES) * (TAU / 18)]);
const todo = [...jobs], raw = {};
const work = async () => { for (let j; (j = todo.shift());) { const f = path.join(tmp, j[0]); await run('node', [path.join(root, 'tools/look/warden-layer.mjs'), 'B', j[1], f]); const b = fs.readFileSync(f); raw[j[0]] = { W: b.readUInt32LE(0), H: b.readUInt32LE(4), d: b.subarray(8), r: j[2] }; } };
await Promise.all([work(), work(), work(), work()]);
fs.rmSync(tmp, { recursive: true });
// cut each to what it fills
const HUB = [(32 + 4) * K, (34 + 3) * K];
const cuts = jobs.map(([name]) => {
  const { W, H, d, r } = raw[name];
  if (r) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (Math.hypot(i + 0.5 - HUB[0], j + 0.5 - HUB[1]) > r * K) d[(j * W + i) * 4 + 3] = 0;
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3]) { x0 = Math.min(x0, i); x1 = Math.max(x1, i + 1); y0 = Math.min(y0, j); y1 = Math.max(y1, j + 1); }
  // (whole game pixels, so it's drawn at whole places)
  x0 = Math.floor(x0 / K) * K; y0 = Math.floor(y0 / K) * K; x1 = Math.ceil(x1 / K) * K; y1 = Math.ceil(y1 / K) * K;
  return { name, x0, y0, w: x1 - x0, h: y1 - y0, W, d };
});
// pack them in rows, tallest first, two clear pixels between
const S = 1400;
let x = 2, y = 2, row = 0;
for (const c of [...cuts].sort((a, b) => b.h - a.h)) { if (x + c.w + 2 > S) { x = 2; y += row + 2; row = 0; } c.x = x; c.y = y; x += c.w + 2; row = Math.max(row, c.h); }
const T = y + row + 2;
const out = Buffer.alloc(S * T * 4);
for (const c of cuts) for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) c.d.copy(out, ((c.y + j) * S + c.x + i) * 4, ((c.y0 + j) * c.W + c.x0 + i) * 4, ((c.y0 + j) * c.W + c.x0 + i) * 4 + 4);
const b = await chromium.launch();
const page = await b.newPage();
const url = await page.evaluate(({ s, S, T }) => { const c = document.createElement('canvas'); c.width = S; c.height = T; c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(s), (q) => q.charCodeAt(0)), S, T), 0, 0); return c.toDataURL('image/png'); }, { s: out.toString('base64'), S, T });
await b.close();
fs.writeFileSync(path.join(root, 'img/furnace-eye.png'), Buffer.from(url.split(',')[1], 'base64'));
const map = Object.fromEntries(cuts.map((c) => [c.name, [c.x, c.y, c.w, c.h, c.x0 / K - 4, c.y0 / K - 3]]));
fs.writeFileSync(path.join(root, 'js/furnacemap.js'), `// Made by tools/look/bake-warden.mjs: where each piece of the Furnace Eye is
// in img/furnace-eye.png: [x, y, width, height] in its sharp pixels (${K} a game
// pixel), then where its corner goes in the boss's box, in game pixels.
export const FURNACE_K = ${K};
export const FURNACE_SIZE = [${S}, ${T}];
export const FURNACE_MAP = {
${Object.entries(map).map(([n, m]) => `  ${n}: ${JSON.stringify(m).replace(/,/g, ', ')},`).join('\n')}
};
`);
console.log(S, T, fs.statSync(path.join(root, 'img/furnace-eye.png')).size);
