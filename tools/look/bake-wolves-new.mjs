// Bakes the Iron Wolves in the new look (tools/look/wolf-designs.js) into one
// picture the game loads, img/iron-wolves.png (every frame of the living ones
// first, then the pieces they break into), and js/ironmap.js: where each
// frame is in it and where it goes from its enemy's corner.
// node tools/look/bake-wolves-new.mjs   (about a minute)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { sculpt } from './sculpt.mjs';
import { WOLVES, FRAMES, WRECKS, WRECK_TURNS, LEANS, SKIFF_AIMS, frameOf, wreckOf, drawOf, placeOf } from './wolf-designs.js';
const K = 4, TAU = Math.PI * 2;
const jobs = [
  ...Object.entries(FRAMES).flatMap(([id, list]) => list.map((f, i) => ({ id, i }))),
  ...Object.entries(WRECKS).flatMap(([id, list]) => list.flatMap((_, p) => Array.from({ length: WRECK_TURNS }, (_, i) => ({ id, p, i })))),
];
if (!isMainThread) {
  for (let q = workerData; q < jobs.length; q += 4) {
    const { id, p, i } = jobs[q];
    const [a, v] = p === undefined ? frameOf(id, FRAMES[id][i]) : wreckOf(id, p, (i / WRECK_TURNS) * TAU);
    const { W, H, data } = sculpt(a, { ...v, k: K });
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let j = 0; j < H; j++) for (let c = 0; c < W; c++) if (data[(j * W + c) * 4 + 3]) { x0 = Math.min(x0, c); x1 = Math.max(x1, c + 1); y0 = Math.min(y0, j); y1 = Math.max(y1, j + 1); }
    if (x1 <= x0) throw new Error('nothing drawn: ' + id + ' ' + p + ' ' + i);
    // (a picture touching the edge of its canvas is cut off)
    if (p === undefined ? x0 === 0 || y0 === 0 || x1 === W || y1 === H : x0 === 0 || y0 === 0 || x1 === W || y1 === H) console.log('cut off:', id, p === undefined ? '' : 'piece ' + p, 'frame', i, [x0, y0, W - x1, H - y1].join());
    const w = x1 - x0, h = y1 - y0, d = Buffer.alloc(w * h * 4);
    for (let j = 0; j < h; j++) d.set(data.subarray(((y0 + j) * W + x0) * 4, ((y0 + j) * W + x1) * 4), j * w * 4);
    parentPort.postMessage({ q, x0, y0, w, h, W, H, d });
  }
} else {
  const cuts = [];
  await Promise.all([0, 1, 2, 3].map((n) => new Promise((ok, bad) => { const w = new Worker(new URL(import.meta.url), { workerData: n }); w.on('message', (m) => (cuts[m.q] = m)); w.on('error', bad); w.on('exit', ok); })));
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
  // pack in rows, tallest first, two clear pixels between
  const S = 1200;
  let y = 0;
  const pack = (list) => { let x = 0, row = 0; for (const c of [...list].sort((a, b) => b.h - a.h || a.q - b.q)) { if (x + c.w > S) { x = 0; y += row + 2; row = 0; } c.x = x; c.y = y; x += c.w + 2; row = Math.max(row, c.h); } y += row + 2; };
  pack(cuts.filter((c) => jobs[c.q].p === undefined));
  const live = y;
  pack(cuts.filter((c) => jobs[c.q].p !== undefined));
  const out = Buffer.alloc(S * y * 4);
  for (const c of cuts) for (let j = 0; j < c.h; j++) out.set(c.d.subarray(j * c.w * 4, (j + 1) * c.w * 4), ((c.y + j) * S + c.x) * 4);
  const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
  const b = await chromium.launch();
  const page = await b.newPage();
  const url = await page.evaluate(({ s, S, T }) => { const c = document.createElement('canvas'); c.width = S; c.height = T; c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(s), (q) => q.charCodeAt(0)), S, T), 0, 0); return c.toDataURL('image/png'); }, { s: out.toString('base64'), S, T: y });
  await b.close();
  fs.writeFileSync(path.join(root, 'img/iron-wolves.png'), Buffer.from(url.split(',')[1], 'base64'));
  const map = {};
  const near = (v) => Math.round(v * K); // (whole sharp pixels)
  cuts.forEach((c) => {
    const { id, p, i } = jobs[c.q];
    const m = (map[id] ??= { frames: [], bits: [] });
    if (p === undefined) m.frames[i] = [c.x, c.y, c.w, c.h, c.x0, c.y0];
    else (m.bits[p] ??= []).push([c.x, c.y, c.w, c.h, c.x0, c.y0]);
  });
  for (const id of Object.keys(map)) {
    const W = WOLVES[id];
    const first = cuts[jobs.findIndex((j) => j.id === id)];
    const place = placeOf(id, /shelfSkiff|snowRoller|rocketSled/.test(id) ? (first.y0 + first.h) / K : null);
    const [px, py] = [near(place[0]), near(place[1])];
    for (const f of map[id].frames) { f[4] += px; f[5] += py; }
    // where its engine burns, from its corner in game pixels
    const [a, v] = drawOf(id, 0, 0.5);
    const at = ([x, yy, z]) => { const c = Math.cos(v.yaw), s = -Math.sin(v.yaw); const z1 = x * s + z * c; return [W.w / 2 + x * c - z * s + px / K, W.h / 2 - (yy * Math.cos(v.tilt) - z1 * Math.sin(v.tilt)) + py / K].map((q) => +q.toFixed(1)); };
    const lamp = a.lamps.find((l) => l[4] === '#ff8a34');
    if (lamp) map[id].engine = at(lamp);
    map[id].box = W.box;
    if (WRECKS[id]) map[id].bits = map[id].bits.map((list, p) => ({ size: WRECKS[id][p].size, at: at([...WRECKS[id][p].mid, 0]), frames: list }));
    else delete map[id].bits;
  }
  const J = (v) => JSON.stringify(v).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ');
  fs.writeFileSync(path.join(root, 'js/ironmap.js'), `// Made by tools/look/bake-wolves-new.mjs: where every frame of the Iron Wolves
// is in img/iron-wolves.png: [x, y, width, height] in its sharp pixels (${K} a
// game pixel), then where its corner goes from its enemy's corner (sharp
// pixels too; a wreck's piece: from its own picture's corner). engine: where
// its fire burns, and at: where a piece breaks off, in game pixels.
export const IRON_K = ${K};
export const IRON_SIZE = [${S}, ${live}, ${y}]; // (its width, how far down the living ones reach, its height)
export const IRON_LEANS = ${J(LEANS)};
export const SKIFF_AIMS = ${J(SKIFF_AIMS)};
export const IRON_MAP = {
${Object.entries(map).map(([id, m]) => `  ${id}: {
    box: ${J(m.box)},${m.engine ? `\n    engine: ${J(m.engine)},` : ''}
    frames: [
${m.frames.map((f) => '      ' + J(f) + ',').join('\n')}
    ],${m.bits ? `\n    bits: [\n${m.bits.map((b) => `      { size: ${b.size}, at: ${J(b.at)}, frames: ${J(b.frames)} },`).join('\n')}\n    ],` : ''}
  },`).join('\n')}
};
`);
  console.log(S, live, y, Math.round(fs.statSync(path.join(root, 'img/iron-wolves.png')).size / 1024) + ' KB');
}
