// The Levels screen's pictures (new look): each world as the game really draws
// it, its boss in front, nothing else.
//   node tools/look/bake-worlds.mjs <out folder>  -> world1.png ... world4.png
// (120 x 144 game pixels each, 4 sharp pixels a game pixel)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
// at: seconds into the boss link; boss: where to stand it (x, y; its own place
// if left out); x: the left edge of the piece kept.
const SHOTS = {
  1: { at: 17, x: 88, boss: [110, 56] },
  2: { at: 19.6, x: 88, boss: [108] },
  3: { at: 11, x: 88, boss: [104, 44] },
  4: { at: 11, x: 19, boss: [21] },
};
const b = await chromium.launch();
await Promise.all(Object.entries(SHOTS).map(async ([lv, shot]) => {
  const p = await b.newPage({ viewport: { width: 915, height: 412 } });
  p.on('pageerror', (e) => console.log('ERR', e.stack));
  await p.goto(base + `?level=${lv}&look=4&start=boss`);
  await p.waitForTimeout(500);
  const u = await p.evaluate(async ({ at, x: left, boss }) => {
    window.__ember.frozen = true;
    window.__ember.play();
    window.requestAnimationFrame = () => 0;
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { useDetail } = await import('/js/detail.js' + v);
    const g = window.__ember.game;
    const S = 4;
    let s = 5;
    g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const c = document.createElement('canvas');
    c.width = 208 * S;
    c.height = 144 * S;
    const x = useDetail(c.getContext('2d', { alpha: false }));
    const paint = () => {
      x.setTransform(S, 0, 0, S, 0, 0);
      x.imageSmoothingEnabled = false;
      g.draw(x, (m) => Math.round(m * S) / S);
    };
    for (let i = 0; i <= at * 60; i++) {
      g.player.invuln = 1;
      g.health = 5;
      g.update(1 / 60, { dx: -1, dy: 0, fire: false, special: false, tap: false });
      if (i % 4 === 0) paint();
    }
    // Only the world and its boss.
    const e = g.boss;
    e.x = boss[0] ?? e.x;
    e.y = boss[1] ?? e.y;
    g.enemies = [e];
    for (const k of ['bullets', 'enemyShots', 'popups', 'pickups', 'markers', 'specials']) if (Array.isArray(g[k])) g[k] = [];
    g.speech.clear?.();
    g.speech.draw = () => {};
    g.gore.drawBack = g.gore.draw = g.gore.drawLens = () => {};
    g.fx.drawLights = () => {};
    g.blasts.draw = () => {};
    g.player.x = -200;
    g.drawHud = () => {};
    g.shake = g.flash = g.hurtFlash = g.darken = 0;
    paint();
    const cut = document.createElement('canvas');
    cut.width = 120 * S;
    cut.height = 144 * S;
    cut.getContext('2d').drawImage(c, -left * S, 0);
    return cut.toDataURL();
  }, shot);
  fs.writeFileSync(`${out}/world${lv}.png`, Buffer.from(u.split(',')[1], 'base64'));
}));
await b.close();
server.close();
