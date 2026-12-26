// Level 4 as it's really drawn (new look), at chosen moments, tiled into one
// picture.  node tools/look/front-shots.mjs <out.png> [seconds ...] (boss: the fight)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const b = await chromium.launch();
const shots = [];
for (const at of process.argv.slice(3).length ? process.argv.slice(3) : ['20', '75', '130', 'boss']) {
  const p = await b.newPage({ viewport: { width: 915, height: 412 } });
  p.on('pageerror', (e) => console.log('ERR', e.stack));
  await p.goto(base + `?level=4&look=${process.env.LOOK || 4}&start=${at}`);
  await p.waitForTimeout(400);
  shots.push([at, await p.evaluate(async (at) => {
    window.__ember.frozen = true;
    window.__ember.play();
    window.requestAnimationFrame = () => 0;
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { useDetail } = await import('/js/detail.js' + v);
    const g = window.__ember.game, S = 7.5;
    let s = 5;
    g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const c = document.createElement('canvas');
    c.width = 208 * S; c.height = 144 * S;
    const x = useDetail(c.getContext('2d', { alpha: false }));
    if (at !== 'boss') for (let i = 0; i < at * 60; i++) g.bg.update(1 / 60); // (the scenery as far along as it would be)
    for (let i = 0; i < (at === 'boss' ? 900 : 560); i++) {
      g.player.invuln = 0.001; g.health = 5; g.hurtFlash = 0;
      const e = g.enemies.filter((z) => !z.dead && z.x < 200 && z.x > g.player.x + 20)[0];
      const y = e ? e.y + e.h / 2 : 60;
      g.update(1 / 60, { dx: 0, dy: Math.sign(Math.round((y - g.player.y - 6) / 2)), fire: i % 110 < 45, special: false, tap: false });
      if (i % 3 === 0 || i > 540) { x.setTransform(S, 0, 0, S, 0, 0); x.imageSmoothingEnabled = false; g.hurtFlash = 0; g.draw(x, (m) => Math.round(m * S) / S); }
    }
    return c.toDataURL();
  }, at)]);
  await p.close();
}
const q = await b.newPage({ viewport: { width: +(process.env.W || 1060), height: 100 } });
await q.setContent(`<body style="margin:0;background:#0b1020;color:#f3e2c0;font:600 26px sans-serif">${shots.map(([n, u]) => `<div style="padding:6px 8px">${n}</div><img style="display:block;width:100%" src="${u}">`).join('')}`);
await q.waitForTimeout(400);
await q.screenshot({ path: process.argv[2], fullPage: true });
await b.close();
server.close();
