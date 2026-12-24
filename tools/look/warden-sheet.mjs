// The picture sheets of the Glacier Warden's three takes in the new look
// (tools/look/warden-designs.js): each whole, with plates broken, and
// burning in its last stage, under today's; then each in the game.
// node tools/look/warden-sheet.mjs <takes.png> <in-game.png>
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { plates, NAMES } from './warden-designs.js';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const run = promisify(execFile);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'warden-'));
const jobs = [];
for (const t of ['A', 'B', 'C']) for (const l of ['body1', 'body3', 'ring', 'core']) jobs.push([t, l]);
jobs.push(['B', 'core', '-0.75', '-0.65'], ['B', 'core', '-0.6', '0.75']);
const pics = {};
const work = async () => { for (let j; (j = jobs.shift());) { const f = path.join(tmp, j.join('_') + '.bin'); await run('node', [new URL('./warden-layer.mjs', import.meta.url).pathname, j[0], j[1], f, ...j.slice(2)]); const b = fs.readFileSync(f); pics[j.join('_')] = { W: b.readUInt32LE(0), H: b.readUInt32LE(4), data: b.subarray(8).toString('base64') }; } };
await Promise.all([work(), work(), work(), work()]);
fs.rmSync(tmp, { recursive: true });
const full = () => Array.from({ length: 6 }, () => ({ hp: 1, grow: 0 }));
const some = full(); some[2].hp = 0; some[3].hp = 0; some[4].hp = 0.35; some[1].hp = 0.65;
const last = full(); last[2].hp = 0; last[3].hp = 0; last[4].hp = 0; last[1].hp = 0.35; last[5].hp = 0; last[5].grow = 0.5; last[0].hp = 0.65;
for (const [n, a, l] of [['full', 0.35, full()], ['some', 0.0, some], ['last', 0.1, last]]) { for (const [e, see] of [['', 0.62], ['B', 0.84]]) { const p = plates(4, a, l, see); pics['ice_' + n + e] = { W: p.W, H: p.H, data: Buffer.from(p.data.buffer).toString('base64') }; } }
const { server, base } = await serve();
const b = await chromium.launch();
const page = await b.newPage();
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base);
await page.waitForTimeout(300);
const urls = await page.evaluate(async ({ pics, NAMES }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { ringArt } = await import('/js/icering.js' + v);
  const { art } = await import('/js/models.js' + v);
  const { crystalShape, IcePicture } = await import('/js/ice.js' + v);
  const { Fx } = await import('/js/fx.js' + v);
  const { useDetail } = await import('/js/detail.js' + v);
  const { setLook } = await import('/js/look.js' + v);
  const WA = await import('/js/wardenart.js' + v);
  setLook(4);
  const T = {};
  for (const [n, p] of Object.entries(pics)) { const c = document.createElement('canvas'); c.width = p.W; c.height = p.H; c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(p.data), (q) => q.charCodeAt(0)), p.W, p.H), 0, 0); T[n] = c; }
  let rs = 7; Math.random = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
  const HOLES = [[52, 36], [64, 26], [70, 42]];
  // the whole machine at 4 pixels a game pixel, 88 x 74 (its box from (4, 3))
  const whole = (t, stage, ice, core = '_core') => {
    const c = document.createElement('canvas'); c.width = 88 * 4; c.height = 74 * 4; const x = c.getContext('2d');
    x.drawImage(T[`${t}_body${stage}`], 0, 0); x.drawImage(T[t + '_ring'], 0, 0); x.drawImage(T[t + core], 0, 0); x.drawImage(T['ice_' + ice + (t === 'B' ? 'B' : '')], 0, 0);
    // light: the furnace, brighter where plates are gone; the engines
    const glow = (X, Y, r, col, a) => { x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient((X + 4) * 4, (Y + 3) * 4, 0, (X + 4) * 4, (Y + 3) * 4, r * 4); const h = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)); for (const [s, q] of [[0, 1], [0.35, 0.45], [0.7, 0.12], [1, 0]]) g.addColorStop(s, `rgba(${h},${a * q})`); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.restore(); };
    glow(32, 34, 22, '#ff8a3a', ice === 'full' ? 0.16 : 0.32); glow(80, 29, 9, '#ff9a4a', 0.5); glow(80, 39, 9, '#ff9a4a', 0.5);
    if (stage === 3) {
      const fx = new Fx();
      for (let i = 0; i < 26; i++) { const [hx, hy] = HOLES[i % 3]; fx.smoke(hx + 4 + (Math.random() - 0.5) * 3, hy + 3, 14 + Math.random() * 16, -16 - Math.random() * 14, 1 + Math.random() * 1.2, 0.12 + Math.random() * 0.2); fx.update(1 / 40); }
      const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const q = useDetail(s.getContext('2d')); q.scale(4, 4); fx.draw(q, (n) => Math.round(n * 4) / 4); x.drawImage(s, 0, 0);
      for (const [hx, hy] of HOLES) glow(hx, hy, 8, '#ff7a2a', 0.6);
    }
    return c;
  };
  const today = (stage, st) => {
    const c = document.createElement('canvas'); c.width = 88 * 4; c.height = 74 * 4; const x = useDetail(c.getContext('2d')); x.imageSmoothingEnabled = false; x.scale(4, 4);
    WA.buildWardenArt(); const A = WA.WARDEN; const ox = 4, oy = 3;
    x.drawImage(A.bodies[stage - 1], ox, oy); x.drawImage(A.ring[1], ox, oy); x.drawImage(A.hub, ox, oy); WA.drawWardenCore(x, ox + 32, oy + 34, 0, false);
    WA.drawWardenPlates(x, ox + 32, oy + 34, st.map((q) => ({ hp: q[0], grow: q[1] || 0, flash: 0 })), 0.1); return c;
  };
  const Wd = 1100, G = 12, big = [704, 592], small = [352, 296];
  const c1 = document.createElement('canvas'); c1.width = Wd; c1.height = 70 + small[1] + 40 + 3 * (big[1] + 84) + 10; const x = c1.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, Wd, c1.height);
  const cell = (X, Y, w, h) => { x.fillStyle = '#141f3a'; x.fillRect(X, Y, w, h); x.fillStyle = '#1b2947'; x.fillRect(X, Y + h * 0.62, w, h * 0.38); };
  const text = (s, X, Y, size, col = '#efe3cf') => { x.fillStyle = col; x.font = `bold ${size}px sans-serif`; x.fillText(s, X, Y); };
  text('TODAY', 14, 48, 38, '#aab4d0');
  const F = [[6], [6], [6], [6], [6], [6]];
  [[1, F], [1, [[6], [4], [0], [0], [2], [6]]], [3, [[4], [2], [0], [0], [0], [0, 0.5]]]].forEach(([s, st], i) => { const X = 10 + i * (small[0] + 12); cell(X, 66, ...small); x.drawImage(today(s, st), X, 66); });
  let Y = 66 + small[1] + 20;
  for (const t of ['A', 'B', 'C']) {
    text(t, 14, Y + 56, 60, '#e3a857'); text(NAMES[t], 74, Y + 52, 40);
    const y = Y + 74;
    cell(10, y, ...big); x.drawImage(whole(t, 1, 'full', t === 'B' ? '_core_-0.75_-0.65' : '_core'), 10, y, ...big);
    [[1, 'some', 'PLATES BROKEN'], [3, 'last', 'LAST STAGE']].forEach(([s, ice, say], i) => { const X = 10 + big[0] + G, yy = y + i * small[1]; cell(X, yy, small[0] + 10, small[1] - (i ? 0 : 6)); x.drawImage(whole(t, s, ice, t === 'B' ? (i ? '_core_-0.6_0.75' : '_core') : '_core'), X + 5, yy); text(say, X + 12, yy + small[1] - 14, 20, '#c9d2ea'); });
    Y += big[1] + 84;
  }
  // in the game
  const A = ringArt(4), SW = 832, SH = 576;
  const c2 = document.createElement('canvas'); c2.width = SW * 2; c2.height = (SH * 2 + 70) * 3; const o = c2.getContext('2d'); o.imageSmoothingEnabled = false; o.fillStyle = '#0b0f1c'; o.fillRect(0, 0, c2.width, c2.height);
  ['A', 'B', 'C'].forEach((t, i) => {
    const s = document.createElement('canvas'); s.width = SW; s.height = SH; const q = s.getContext('2d'); q.imageSmoothingEnabled = false;
    q.drawImage(A.sky.hi, 0, 0); A.rows.forEach((r, n) => q.drawImage(r.pic.hi, -n * 60, r.y * 4));
    q.drawImage(new IcePicture(crystalShape(18, 40, 3), 4).all().hi, 72 * 4, 96 * 4);
    q.drawImage(whole(t, 1, 'some', t === 'B' ? '_core' : '_core'), (124 - 4) * 4, (30 - 3) * 4);
    q.drawImage(art('player', 4).frames.get(3).hi, 16 * 4, 60 * 4);
    q.fillStyle = '#ffe2a6'; for (const bx of [48, 66, 84, 102]) { q.fillRect(bx * 4, 66 * 4, 20, 6); q.fillStyle = 'rgba(227,168,87,0.5)'; q.fillRect(bx * 4 - 24, 66 * 4 + 1, 24, 4); q.fillStyle = '#ffe2a6'; }
    const Y0 = i * (SH * 2 + 70);
    o.fillStyle = '#e3a857'; o.font = 'bold 50px sans-serif'; o.fillText(t + '   ' + NAMES[t], 16, Y0 + 52);
    o.drawImage(s, 0, Y0 + 70, SW * 2, SH * 2);
  });
  return [c1.toDataURL('image/png'), c2.toDataURL('image/png')];
}, { pics, NAMES });
[0, 1].forEach((i) => fs.writeFileSync(process.argv[2 + i], Buffer.from(urls[i].split(',')[1], 'base64')));
await b.close(); server.close();
