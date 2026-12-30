// Sample conversations over the real game, for the owner to judge:
// node tools/look/talk-sheet.mjs <faces folder> <out prefix>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const [dir, out] = process.argv.slice(2);
const face = Object.fromEntries(fs.readdirSync(dir).map((f) => [f.replace('.png', ''), 'data:image/png;base64,' + fs.readFileSync(`${dir}/${f}`).toString('base64')]));
const { server, base } = await serve();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => console.log('ERR', e.stack));
// What's drawn over the game (or instead of it).
const setup = (face) => p.evaluate(async (face) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { drawText, textWidth } = await import('/js/font.js' + v);
  const pics = {};
  for (const [n, u] of Object.entries(face)) { const i = new Image(); i.src = u; await i.decode(); pics[n] = i; }
  const E = window.__ember;
  const cv = document.createElement('canvas');
  cv.width = innerWidth * 2; cv.height = innerHeight * 2;
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9;pointer-events:none';
  document.body.append(cv);
  const c = cv.getContext('2d');
  const L = E.layout, k = L.scale * 2;
  const home = (x) => x.setTransform(k, 0, 0, k, Math.round(L.game.x * 2), Math.round(L.game.y * 2));
  const cut = (c, x, y, w, h, s) => { c.beginPath(); c.moveTo(x + s, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h - s); c.lineTo(x + w - s, y + h); c.lineTo(x, y + h); c.lineTo(x, y + s); c.closePath(); };
  const glass = (c, x, y, w, h, s = 3, a = 0.86, edge = 'rgba(227,168,87,.6)') => {
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(36,44,72,${a})`); g.addColorStop(0.2, `rgba(20,26,46,${a})`); g.addColorStop(1, `rgba(11,14,28,${a})`);
    cut(c, x, y, w, h, s); c.fillStyle = g; c.fill(); c.lineWidth = 0.5; c.strokeStyle = edge; c.stroke();
  };
  const pic = (c, n, x, y, w, flip, dim = 0) => { c.save(); c.imageSmoothingEnabled = false; c.translate(flip ? x + w : x, y); c.scale(flip ? -1 : 1, 1); c.drawImage(pics[n], 0, 0, w, w); c.restore(); };
  const SIDE = { us: { edge: '#e3a857', name: '#f2cf8a', back: ['#2c3a5c', '#141b30'] }, them: { edge: '#c8553d', name: '#ff9a78', back: ['#4a2230', '#1e0f1a'] } };
  // the radio, in flight: a face in the margin, its words low on the screen
  const radio = (o) => {
    const S = SIDE[o.side], w = 30, x = o.side === 'us' ? -44 : 212, y = 5;
    home(c);
    const g = c.createLinearGradient(0, y, 0, y + w); g.addColorStop(0, S.back[0]); g.addColorStop(1, S.back[1]);
    cut(c, x - 1, y - 1, w + 2, w + 11, 3); c.fillStyle = 'rgba(6,8,16,.95)'; c.fill();
    cut(c, x, y, w, w, 2.5); c.save(); c.clip(); c.fillStyle = g; c.fillRect(x, y, w, w); pic(c, o.face, x, y, w, o.side === 'us');
    c.fillStyle = 'rgba(8,10,20,.13)'; for (let q = 0; q < w; q += 1) c.fillRect(x, y + q, w, 0.4); c.restore();
    c.lineWidth = 0.6; c.strokeStyle = S.edge; cut(c, x - 0.6, y - 0.6, w + 1.2, w + 10.2, 3); c.stroke();
    drawText(c, o.name, x + w / 2 - textWidth(o.name, 0.82) / 2, y + w + 2.8, S.name, 0.82);
    const old = E.game.speech.draw.bind(E.game.speech);
    E.game.speech.draw = (ctx, ...a) => { // (under the enemies and bullets, like the bosses' bubbles)
      old(ctx, ...a);
      const px = 0.88, lh = 7.4, h = o.lines.length * lh + 4.4, wide = Math.max(...o.lines.map((s) => textWidth(s, px))) + 11;
      if (wide > 202) throw new Error('too long: ' + o.lines);
      const X = o.side === 'us' ? 3 : 205 - wide;
      glass(ctx, X, 12, wide, h, 3, 0.8, S.edge + '99');
      ctx.fillStyle = S.edge; ctx.fillRect(o.side === 'us' ? X : X + wide - 1, 15.5, 1, h - (o.side === 'us' ? 3.5 : 7));
      o.lines.forEach((s, i) => drawText(ctx, s, X + 5.5, 12 + 3.2 + i * lh, '#f3e6c8', px));
    };
  };
  const brief = (o) => {
    home(c);
    const vl = -L.game.x / L.scale, vr = 208 - vl;
    c.fillStyle = 'rgba(8,11,24,.34)'; c.fillRect(vl, 0, vr - vl, 144);
    const g = c.createLinearGradient(0, 60, 0, 144); g.addColorStop(0, 'rgba(6,8,18,0)'); g.addColorStop(1, 'rgba(6,8,18,.95)'); c.fillStyle = g; c.fillRect(vl, 0, vr - vl, 144);
    const W = 88, y = 14;
    c.filter = 'brightness(.42) saturate(.7)'; pic(c, o.other, vr - 22 - W, y + 3, W - 4, false); c.filter = 'none';
    pic(c, o.face, vl + 14, y, W, true);
    glass(c, vl + 14, 97, vr - vl - 28, 40, 5, 0.94);
    cut(c, vl + 22, 90.5, textWidth(o.name, 1.25) + 12, 11, 2.5); c.fillStyle = '#e3a857'; c.fill();
    drawText(c, o.name, vl + 28, 93, '#2a1708', 1.25, 1.1);
    const px = Math.min(1.3, ...o.lines.map((s) => (vr - vl - 60) / textWidth(s, 1))); if (px < 1.1) throw new Error('too long: ' + o.lines);
    o.lines.forEach((s, i) => drawText(c, s, vl + 26, 108 + i * 11.5, '#f3e6c8', px));
    c.fillStyle = '#e3a857'; c.beginPath(); c.moveTo(vr - 26, 129); c.lineTo(vr - 20, 129); c.lineTo(vr - 23, 133); c.fill();
    drawText(c, 'MISSION 1', vl + 16, 6, '#8fa3cf', 1); drawText(c, 'THE OUTER BELT', vl + 16 + textWidth('MISSION 1  ', 1), 6, '#f2cf8a', 1);
    glass(c, vr - 48, 5, 34, 12, 3); drawText(c, 'SKIP', vr - 48 + 17 - textWidth('SKIP', 1) / 2, 8.4, '#f3e6c8', 1);
  };
  Object.assign(window, { radio, brief, wipe: () => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); } });
}, face);
const open = async (q) => { await p.goto(base + q); await p.waitForTimeout(900); };
const shot = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: `${out}-${n}.png` }); };
// 1, 2: the briefing, over the hangar
await open('?look=4');
await p.evaluate(() => { const m = window.__ember.menu; m.open('title'); m.list = () => []; });
await p.waitForTimeout(900);
await p.evaluate(async () => { const v = new URL(document.querySelector('script[type=module]').src).search; const { drawCover } = await import('/js/titleart.js' + v); window.__ember.menu.draw = () => {}; });
await setup(face);
await p.evaluate(() => brief({ face: 'magpie-angry-60', name: 'MAGPIE', other: 'drift-calm-60', lines: ['THE JONAH?', "WE'RE ALL DEAD."] }));
await shot('1');
await p.evaluate(() => { wipe(); brief({ face: 'stroud-calm-60', name: 'STROUD', other: 'drift-calm-60', lines: ['ONE ROAD OUT THROUGH THE BELT.', 'THEY HOLD IT.'] }); });
await shot('2');
// 3: in flight, level 1
const fly = async (q, secs, o, n, hook = '') => {
  await open(q);
  await p.evaluate(([secs, hook]) => { const E = window.__ember; E.play(); E.frozen = true; const g = E.game; const step = () => { g.player.invuln = Math.max(g.player.invuln, 1); g.update(1 / 120, { dx: 0, dy: Math.sin(g.time * 1.3) * 0.5, fire: g.time % 3 < 2, special: false, tap: false }); };
    for (let i = 0; i < secs * 120; i++) step(); if (hook) { for (let i = 0; i < 9000 && !g.enemies.some((e) => e.type === hook && e.mode === 'fight'); i++) step(); } g.player.invuln = 0; }, [secs, hook]);
  await setup(face);
  await p.evaluate((o) => radio(o), o);
  await p.waitForTimeout(500);
  await shot(n);
};
await fly('?look=4&level=1', 26.4, { side: 'us', face: 'minnow-shock-30', name: 'MINNOW', lines: ['DRIFT, THAT BIG ROCK...', "ROCKS DON'T HAVE HEARTBEATS. RIGHT?"] }, '3');
await fly('?look=4&level=2&start=boss', 0, { side: 'them', face: 'grice-smile-30', name: 'GRICE', lines: ["ISN'T SHE GORGEOUS?", "SAY SHE'S GORGEOUS."] }, '4', 'siegeCrawler');
await b.close(); server.close();
