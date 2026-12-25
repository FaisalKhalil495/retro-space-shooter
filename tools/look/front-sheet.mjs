// Before and after of the White Front's battlefield (level 4's lift, step 1):
// today's screen from the real game, and the same moment over the new layers
// (js/battlefield.js).   node tools/look/front-sheet.mjs <out.png> [seconds]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 915, height: 412 } });
p.on('pageerror', (e) => console.log('ERR', e.stack));
await p.goto(base + `?level=4&start=${process.argv[3] || 112}&look=4`);
await p.waitForTimeout(500);
const r = await p.evaluate(async () => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { useDetail } = await import('/js/detail.js' + v);
  const B = await import('/js/battlefield.js' + v);
  const k = 4, S = 5;
  const t0 = performance.now();
  const A = B.battleArt(k);
  const ms = Math.round(performance.now() - t0);
  window.__ember.frozen = true;
  window.__ember.play();
  const g = window.__ember.game;
  let s = 5;
  g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const canvas = () => { const c = document.createElement('canvas'); c.width = 208 * S; c.height = 144 * S; const x = useDetail(c.getContext('2d', { alpha: false })); x.setTransform(S, 0, 0, S, 0, 0); x.imageSmoothingEnabled = false; return [c, x]; };
  const snap = (m) => Math.round(m * S) / S;
  for (let i = 0; i < 700; i++) {
    g.player.invuln = 0.001; g.health = 5;
    const e = g.enemies.filter((z) => !z.dead && z.x < 200 && z.x > g.player.x + 20)[0];
    const y = e ? e.y + e.h / 2 : 60;
    g.update(1 / 60, { dx: 0, dy: Math.sign(Math.round((y - g.player.y - 6) / 2)), fire: i % 110 < 45, special: false, tap: false });
    if (i % 6 === 0) { const [, x] = canvas(); g.draw(x, snap); }
  }
  g.hurtFlash = 0; // (no red edge over the picture)
  const [c0, x0] = canvas();
  g.draw(x0, snap);
  // the same moment over the new world
  const W = g.bg.front || g.bg.whiteFront || Object.values(g.bg).find((q) => q && q.drawBack && q.ships);
  const at = (x, l) => { const q = ((x % l) + l) % l; return -q; };
  W.drawBack = (x) => {
    x.drawImage(A.sky, 0, 0);
    for (let q = at(W.farX * 0.45, B.FAR_L); q < 208; q += B.FAR_L) x.drawImage(A.far, snap(q), 0);
    for (const sh of W.ships) { const im = A.ships[sh.k].canvas; x.drawImage(im, snap(sh.x), snap(sh.y)); }
    for (let q = at(W.farX, B.FAR_L); q < 208; q += B.FAR_L) {
      for (const d of A.line) x.drawImage(A.bunkers[d.kind], snap(q + d.x - 10), snap(d.y));
      x.drawImage(A.glacier, snap(q), A.glacierY);
      x.drawImage(A.lake, snap(q), B.FOOT);
      for (const [sx, base, h] of A.spires) { const im = A.spire[h > 16 ? 0 : 1]; x.drawImage(im, snap(q + sx - im.width / 2), base - im.height + 1); }
    }
    for (const f of W.puffs) if (!f.ground) { const im = A.puffs[Math.min(4, Math.floor(f.r))]; x.globalAlpha = Math.min(1, f.a * 1.6 * (f.life / f.max)); x.drawImage(im, snap(f.x - im.width / 2), snap(f.y - im.height / 2)); x.globalAlpha = 1; }
    for (const f of W.flak) { const im = A.puffs[1 + Math.min(2, Math.floor(f.t * 3))]; x.globalAlpha = 0.8 * (1 - f.t / 1.2); x.drawImage(im, snap(f.x - im.width / 2), snap(f.y - im.height / 2)); x.globalAlpha = 1; }
  };
  W.drawGround = (x) => {
    for (let q = at(W.groundX, B.GROUND_L); q < 208; q += B.GROUND_L) {
      x.drawImage(A.ground, snap(q), B.GROUND_TOP);
      for (const d of A.deco) if (d.kind === 'flag') { x.fillStyle = '#cf9650'; for (let i = 0; i < 24; i++) x.fillRect(snap(q + d.x + i / 4), snap(d.y + Math.sin(i * 0.3 - W.t * 7) * 0.7 * (i / 24)), 0.25, 3.5); }
    }
    for (const f of W.puffs) if (f.ground) { const im = A.puffs[Math.min(4, Math.floor(f.r))]; x.globalAlpha = Math.min(1, f.a * 1.5 * (f.life / f.max)); x.drawImage(im, snap(f.x - im.width / 2), snap(f.y - im.height / 2)); x.globalAlpha = 1; }
    x.fillStyle = '#ffffff';
    for (const f of W.snow) x.fillRect(snap(f.x), snap(f.y), f.near ? 0.5 : 0.25, f.near ? 0.5 : 0.25);
  };
  const [c1, x1] = canvas();
  g.draw(x1, snap);
  return { ms, a: c0.toDataURL(), b: c1.toDataURL() };
});
console.log('painted in', r.ms, 'ms');
const q = await b.newPage({ viewport: { width: 1060, height: 100 } });
await q.setContent(`<body style="margin:0;background:#0b1020;color:#f3e2c0;font:600 28px sans-serif"><div style="padding:10px"><div>Today</div><img style="display:block;margin:6px 0 14px" src="${r.a}"><div>New</div><img style="display:block;margin-top:6px" src="${r.b}"></div>`);
await q.waitForTimeout(300);
await q.screenshot({ path: process.argv[2], fullPage: true });
await b.close();
server.close();
