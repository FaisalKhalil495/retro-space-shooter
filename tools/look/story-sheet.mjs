// Sample conversations over the real game, for the owner to judge:
// python3 tools/look/cut-faces.py art/story/faces <cut>; then, for each part a, b and c:
// node tools/look/story-sheet.mjs <cut> <out prefix> <a|b|c>   (ten beats of mission 1)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const [dir, out, part] = process.argv.slice(2);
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
  const pic = (c, n, x, y, w, flip, dim = 0) => { const p = pics[n]; c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (w < 40) c.drawImage(p, p.width / 2 - 118, 0, 252, 252, x, y + 0.8, w, w); // the radio: just the head
    else { const h = 98, ww = h * p.width / p.height; c.translate(flip ? x + ww : x, y); c.scale(flip ? -1 : 1, 1); c.drawImage(p, 0, 0, ww, h); }
    c.restore(); };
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
    const me = o.face.startsWith('drift'); // Drift always sits on the right, whoever's talking to him on the left
    const L1 = me ? o.other : o.face, R1 = me ? o.face : o.other, dim = 'brightness(.38) saturate(.75)';
    c.filter = me ? dim : 'none'; pic(c, L1, vl + 22, me ? 9 : 5, 88, false); c.filter = me ? 'none' : dim; pic(c, R1, vr - 22 - 98 * pics[R1].width / pics[R1].height, me ? 5 : 9, 88, true); c.filter = 'none';
    glass(c, vl + 14, 97, vr - vl - 28, 40, 5, 0.94);
    const nw = textWidth(o.name, 1.25) + 12, nx = me ? vr - 22 - nw : vl + 22; cut(c, nx, 90.5, nw, 11, 2.5); c.fillStyle = '#e3a857'; c.fill();
    drawText(c, o.name, nx + 6, 93, '#2a1708', 1.25, 1.1);
    const px = Math.min(1.3, ...o.lines.map((s) => (vr - vl - 60) / textWidth(s, 1))); if (px < 1.1) throw new Error('too long: ' + o.lines);
    o.lines.forEach((s, i) => drawText(c, s, vl + 26, 108 + i * 11.5, '#f3e6c8', px));
    c.fillStyle = '#e3a857'; c.beginPath(); c.moveTo(vr - 26, 129); c.lineTo(vr - 20, 129); c.lineTo(vr - 23, 133); c.fill();
    { const cx = (vl + vr) / 2 - 6, a = 'MISSION 1', b = 'THE OUTER BELT'; drawText(c, a, cx - textWidth(a, 1) / 2, 6, '#8fa3cf', 1); drawText(c, b, cx - textWidth(b, 1) / 2, 14, '#f2cf8a', 1); }
    glass(c, vr - 48, 5, 34, 12, 3); drawText(c, 'SKIP', vr - 48 + 17 - textWidth('SKIP', 1) / 2, 8.4, '#f3e6c8', 1);
  };
  Object.assign(window, { radio, brief, wipe: () => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); } });
}, face);
const open = async (q) => { await p.goto(base + q); await p.waitForTimeout(900); };
const shot = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: `${out}-${n}.png` }); };
// 1, 2: the briefing, over the hangar
if (part === 'a') {
await open('?look=4');
await p.evaluate(() => { const m = window.__ember.menu; m.open('title'); m.list = () => []; });
await p.waitForTimeout(900);
await p.evaluate(async () => { const v = new URL(document.querySelector('script[type=module]').src).search; const { drawCover } = await import('/js/titleart.js' + v); window.__ember.menu.draw = () => {}; });
await setup(face);
for (const [n, o] of Object.entries({
  1: { face: 'stroud-calm', name: 'STROUD', other: 'drift-calm', lines: ['ONE ROAD OUT THROUGH THE BELT.', 'THEY HOLD IT.'] },
  2: { face: 'magpie-angry', name: 'MAGPIE', other: 'drift-sad', lines: ['...THE JONAH?', "WE'RE ALL DEAD."] },
  3: { face: 'drift-happy', name: 'DRIFT', other: 'magpie-determined', lines: ['MORNING, MAGPIE.'] },
  10: { face: 'drift-sad', name: 'DRIFT', other: 'stroud-shocked', lines: ['IT CAME STRAIGHT FOR ME.', 'IT IGNORED THE LANTERN.'] },
})) { await p.evaluate((o) => { wipe(); brief(o); }, o); await shot(n); }
}
// 3: in flight, level 1
const fly = async (q, secs, o, n, hook = '') => {
  await open(q);
  await p.evaluate(([secs, hook, n6]) => { const E = window.__ember; E.play(); E.frozen = true; const g = E.game; const step = () => { g.player.invuln = Math.max(g.player.invuln, 1); g.update(1 / 120, { dx: 0, dy: Math.sin(g.time * 1.3) * 0.5, fire: g.time % 3 < 2, special: false, tap: false }); };
    for (let i = 0; i < secs * 120; i++) step(); if (hook) { for (let i = 0; i < 9000 && !g.enemies.some((e) => e.type === hook && e.mode === 'fight' || (n6 && e.type === hook && e.mode === 'taunt' && g.speech.bubble && g.speech.bubble.t > 1.2)); i++) step(); if (!n6) for (let i = 0; i < 240; i++) step(); } g.player.invuln = 0; if (n6 && n6 !== '6') g.speech.reset(); }, [secs, hook, +n >= 6 ? n : '']);
  await setup(face);
  if (o) await p.evaluate((o) => radio(o), o);
  await p.waitForTimeout(500);
  await shot(n);
};
const B = '?look=4&level=1&start=boss', us = (face, name, ...lines) => ({ side: 'us', face, name, lines });
if (part === 'b') {
  await fly('?look=4&level=1', 5, us('minnow-happy', 'MINNOW', "HI! I'M MINNOW! I'M YOUR RADIO!", "YOU'RE DOING GREAT!"), '4');
  await fly('?look=4&level=1', 22, us('minnow-shocked', 'MINNOW', 'DRIFT, THAT BIG ROCK...', "ROCKS DON'T HAVE HEARTBEATS. RIGHT?"), '5');
  await fly(B, 0, null, '6', 'rockjaw');
}
if (part === 'c') {
  await fly(B, 0, us('stroud-angry', 'STROUD', '...BAPTISTE.', 'WHO TAUGHT IT TO SPEAK?'), '7', 'rockjaw');
  await fly(B, 0, us('minnow-sad', 'MINNOW', 'I NEEDED RECORDINGS, CAPTAIN.', 'PELL TALKS THE MOST.'), '8', 'rockjaw');
  await fly(B, 0, us('pell-angry', 'PELL', "I'VE NEVER SAID THAT", 'IN MY FUCKING LIFE.'), '9', 'rockjaw');
}
await b.close(); server.close();
