// Bakes Frostbreaker in the new look (tools/look/frostbreaker-design.js) into
// one picture, img/frostbreaker.png, and js/frostmap.js: where each piece is in
// it and where it goes from the ship's corner. Its hull is painted whole, once
// a stage; everything that moves, lights up or comes off is only the pixels it
// changes (its cannon at every angle, its core, its armour plates...), so the
// pieces always fit the hull exactly.
// node tools/look/bake-frostbreaker.mjs   (half a minute)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { AIMS, TURNS, BITS, BROADSIDE, CHARRED, W, H, BOX, some, only, draw, at, inBox, LAMP_AT, PIVOT } from './frostbreaker-design.js';
const K = 4, N = 4, TAU = Math.PI * 2, BIT_TURNS = 8;
// name: [what it shows, moving parts shown, compared with [what, parts]]
const none = [false, false];
const NOSE = [48, 64, 176, 200]; // (round its cannon, sharp pixels of the whole picture)
const jobs = {};
for (const s of [1, 2, 3]) {
  const o = { stage: s, blades: none };
  jobs[`hull${s}`] = [o];
  jobs[`core${s}`] = [{ ...o, core: true }, [], [o, []]];
  jobs[`thrust${s}`] = [{ ...o, thrust: true }, [], [o, []]];
  if (s > 1) jobs[`stacks${s}`] = [{ ...o, stacks: true }, [], [o, []]];
  AIMS.forEach((aim, i) => { for (const c of [0, 1]) jobs[`gun${s}${c}_${i}`] = [{ ...o, aim, core: !!c }, ['gun'], [{ ...o, core: !!c }, []], { clip: NOSE }]; });
}
for (const k of [0, 1]) for (const c of [0, 1]) jobs[`blade${k}${c}`] = [{ stage: 1, blades: [k === 0, k === 1], core: !!c }, ['blade' + k], [{ stage: 1, blades: none, core: !!c }, []]];
// (its hangar door coming down, in stages 2 and 3; one of its deck turrets, at every angle)
const DOOR = [324, 64, 436, 208]; // (round it, sharp pixels of the whole picture)
for (const s of [2, 3]) [0.35, 0.7, 1].forEach((bay, i) => { jobs[`bay${s}_${i}`] = [{ stage: s, blades: none, bay }, [], [{ stage: s, blades: none }, []], { clip: DOOR }]; });
jobs.valves = [{ stage: 3, blades: none, valves: true }, [], [{ stage: 3, blades: none }, []]];
jobs.hot = [{ stage: 3, blades: none, hot: true }, [], [{ stage: 3, blades: none }, []]];
jobs.wreck = [{ stage: 3, blades: none, aim: -0.45, wreck: true }, ['gun'], null, { mats: CHARRED }];
TURNS.forEach((t, i) => {
  jobs[`lamp0_${i}`] = ['only', ['lamp'], { light: undefined, guns: t, turn: t }];
  jobs[`lamp1_${i}`] = ['only', ['lamp'], { light: t }];
  jobs[`turret_${i}`] = ['only', ['turret0'], { broad: t }];
  jobs[`near_${i}`] = ['only', ['nearGun'], { guns: t }];
  jobs[`far_${i}`] = ['only', ['farGun'], { guns: t }];
});
for (const id of Object.keys(BITS)) for (let i = 0; i < BIT_TURNS; i++) jobs[`bit_${id}_${i}`] = ['bit', id, i];
const names = Object.keys(jobs);
if (!isMainThread) {
  const seen = new Map();
  const render = (o, show, more) => { const key = JSON.stringify([o, show, more && (more.clip || 'burnt')]); if (!seen.has(key)) seen.set(key, draw(some(o, show), more)); return seen.get(key); };
  for (let q = workerData; q < names.length; q += N) {
    const j = jobs[names[q]];
    let pic, cmp = null;
    if (j[0] === 'only') pic = draw(only({ stage: 1, ...j[2] }, j[1]));
    else if (j[0] === 'bit') { const b = BITS[j[1]]; const m = at(b.mid); pic = draw(only({ stage: 1, stacks: false }, b.g), { w: b.size, h: b.size, roll: (j[2] / BIT_TURNS) * TAU, pivot: [0, 0], mid: m }); }
    else { pic = render(j[0], j[1] || [], j[3]); if (j[2]) cmp = render(...j[2], j[3]); }
    const { W: pw, H: ph, data } = pic, out = new Uint8ClampedArray(data);
    if (cmp) for (let i = 0; i < out.length; i += 4) if (data[i] === cmp.data[i] && data[i + 1] === cmp.data[i + 1] && data[i + 2] === cmp.data[i + 2] && data[i + 3] === cmp.data[i + 3]) out[i + 3] = 0;
    let x0 = pw, y0 = ph, x1 = 0, y1 = 0;
    for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) if (out[(y * pw + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    if (x1 <= x0) throw new Error('nothing drawn: ' + names[q]);
    if (x0 === 0 || y0 === 0 || x1 === pw || y1 === ph) console.log('cut off:', names[q], [x0, y0, pw - x1, ph - y1].join());
    const w = x1 - x0, h = y1 - y0, d = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) d.set(out.subarray(((y0 + y) * pw + x0) * 4, ((y0 + y) * pw + x1) * 4), y * w * 4);
    parentPort.postMessage({ q, x0, y0, w, h, d });
  }
} else {
  const cuts = [];
  await Promise.all(Array.from({ length: N }, (_, n) => new Promise((ok, bad) => { const w = new Worker(new URL(import.meta.url), { workerData: n }); w.on('message', (m) => (cuts[m.q] = m)); w.on('error', bad); w.on('exit', ok); })));
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
  const wide = 1000;
  let x = 0, y = 0, row = 0;
  for (const c of [...cuts].sort((a, b) => b.h - a.h || a.q - b.q)) { if (x + c.w > wide) { x = 0; y += row + 2; row = 0; } c.x = x; c.y = y; x += c.w + 2; row = Math.max(row, c.h); }
  const tall = y + row;
  const out = Buffer.alloc(wide * tall * 4);
  for (const c of cuts) for (let j = 0; j < c.h; j++) out.set(c.d.subarray(j * c.w * 4, (j + 1) * c.w * 4), ((c.y + j) * wide + c.x) * 4);
  const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
  const b = await chromium.launch();
  const page = await b.newPage();
  const url = await page.evaluate(({ s, S, T }) => { const c = document.createElement('canvas'); c.width = S; c.height = T; c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(s), (q) => q.charCodeAt(0)), S, T), 0, 0); return c.toDataURL('image/png'); }, { s: out.toString('base64'), S: wide, T: tall });
  await b.close();
  fs.writeFileSync(path.join(root, 'img/frostbreaker.png'), Buffer.from(url.split(',')[1], 'base64'));
  const ox = ((W - BOX[0]) / 2) * K, oy = ((H - BOX[1]) / 2) * K;
  const map = {}, lists = {};
  cuts.forEach((c) => {
    const n = names[c.q], bit = n.startsWith('bit_');
    const v = [c.x, c.y, c.w, c.h, c.x0 - (bit ? 0 : ox), c.y0 - (bit ? 0 : oy)];
    const m = n.match(/^(.*)_(\d+)$/);
    if (m) (lists[m[1]] ??= [])[+m[2]] = v; else map[n] = v;
  });
  const J = (v) => JSON.stringify(v).replace(/,/g, ', ');
  fs.writeFileSync(path.join(root, 'js/frostmap.js'), `// Made by tools/look/bake-frostbreaker.mjs: where each piece of Frostbreaker
// is in img/frostbreaker.png: [x, y, width, height] in its sharp pixels (${K} a
// game pixel), then where its corner goes from the ship's corner (sharp pixels
// too; a piece that flies off: from its own picture's corner).
export const FLAG_K = ${K};
export const FLAG_SIZE = [${wide}, ${tall}];
export const FLAG_AIMS = ${J(AIMS)}; // (its cannon: - down, + up)
export const FLAG_TURNS = ${J(TURNS)}; // (its searchlight and guns: 0 ahead, up, and on over its deck)
export const FLAG_PIVOT = ${J(inBox(PIVOT))}; // (where its cannon turns, game pixels)
export const FLAG_LAMP = ${J(inBox(LAMP_AT))};
export const FLAG_TURRETS = ${J(BROADSIDE.map((q) => inBox(q)))}; // (its deck turrets; the picture is the first one's)
export const FLAG_MAP = {
${Object.entries(map).map(([n, v]) => `  ${n}: ${J(v)},`).join('\n')}
};
export const FLAG_LISTS = {
${Object.entries(lists).filter(([n]) => !n.startsWith('bit_')).map(([n, v]) => `  ${n}: ${J(v)},`).join('\n')}
};
export const FLAG_BITS = {
${Object.entries(BITS).map(([id, q]) => `  ${id}: { size: ${q.size}, at: ${J(inBox(q.mid))}, frames: ${J(lists['bit_' + id])} },`).join('\n')}
};
`);
  console.log(wide, tall, names.length + ' pieces', Math.round(fs.statSync(path.join(root, 'img/frostbreaker.png')).size / 1024) + ' KB');
}
