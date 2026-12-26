// The three battlefield concepts (front-concepts.js) under the same moment of
// play, with today's on top.  node tools/look/front-concepts-sheet.mjs <out.png> [ABC]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 915, height: 412 } });
p.on('pageerror', (e) => console.log('ERR', e.stack));
await p.goto(base + `?level=4&start=${150}&look=4`);
await p.waitForTimeout(500);
const r = await p.evaluate(async (only) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { useDetail } = await import('/js/detail.js' + v);
  const S = 5;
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
  // the same moment over each concept
  const W = Object.values(g.bg).find((q) => q && q.drawBack && q.ships);
  const { CONCEPTS } = await import('/tools/look/front-concepts.js');
  const shots = [['Today', c0.toDataURL()]];
  for (const c of CONCEPTS) {
    if (only && !only.includes(c.id)) continue;
    const pic = c.paint(4);
    W.drawBack = (x) => x.drawImage(pic, 0, 0, 208, 144);
    W.drawGround = () => {};
    const [c1, x1] = canvas();
    g.draw(x1, snap);
    shots.push([`${c.id}  ${c.name}`, c1.toDataURL()]);
  }
  return shots;
}, process.argv[3] || '');
const q = await b.newPage({ viewport: { width: 1060, height: 100 } });
await q.setContent(`<body style="margin:0;background:#0b1020;color:#f3e2c0;font:600 30px sans-serif"><div style="padding:10px">${r.map(([n, u]) => `<div>${n}</div><img style="display:block;margin:6px 0 16px" src="${u}">`).join('')}</div>`);
await q.waitForTimeout(400);
await q.screenshot({ path: process.argv[2], fullPage: true });
await b.close();
server.close();
