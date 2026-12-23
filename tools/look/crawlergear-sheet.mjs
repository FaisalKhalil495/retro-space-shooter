// The Siege Crawler's weapons before and after their redraw, magnified,
// both from the real game (new look).
// node tools/look/crawlergear-sheet.mjs <out.png> <checkout of the old version>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [, , out, oldDir] = process.argv;
const b = await chromium.launch();
async function grab(dir) {
  const { serve } = await import(dir + '/tools/serve.mjs');
  const { server, base } = await serve();
  const page = await b.newPage({ viewport: { width: 915, height: 412 } });
  page.on('pageerror', (e) => console.log('ERR', e.stack));
  await page.addInitScript(() => { let q = 11; Math.random = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296; });
  await page.goto(base + '?level=2&look=4');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { useDetail } = await import('/js/detail.js' + v);
    window.__ember.frozen = true;
    const g = window.__ember.game;
    const K = 8;
    const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
    const shots = {};
    // name -> [set it up, seconds to run, the part of the screen: x y w h]
    const scenes = {
      drone: [(e) => {
        Object.assign(g.spawnEnemy('drone', 78, 40), { mode: 'aim', aim: 0, vx: 0, vy: 0 });
        Object.assign(g.spawnEnemy('drone', 98, 52), { mode: 'leave', vx: -20, vy: -30 });
      }, 0.12, 70, 32, 42, 28],
      bolt: [() => { g.shooter = { T: { sprite: 'drone' } }; g.fireShot(110, 46, Math.PI, 85, 'orb', true); g.fireShot(106, 38, Math.PI * 0.93, 85, 'orb', true); g.fireShot(106, 55, Math.PI * 1.07, 85, 'orb', true); g.shooter = null; }, 0.12, 70, 32, 42, 28],
      mine: [() => {
        Object.assign(g.spawnEnemy('mine', 77, 42), { vx: -10, vy: 0 });
        Object.assign(g.spawnEnemy('mine', 96, 46), { vx: -10, vy: 0, fuse: 0.42 });
      }, 0.1, 70, 32, 42, 28],
      shell: [() => { g.fireShot(150, 60, Math.PI * 1.06, 150, 'shell', true).dmg = 2; }, 0.4, 70, 32, 42, 28],
      wave: [(e) => { e.waves.push({ x: 92, vx: -110 }); }, 0.1, 70, 108, 42, 28],
      spikes: [(e) => { [[46, 0.12], [61, 0.62], [75, 0.79], [91, 1.0]].forEach(([x, t]) => e.spikes.push({ x: x + 2, t: t - 0.06 })); }, 0.06, 38, 82, 66, 54],
    };
    for (const [name, [set, sec, x, y, w, h]] of Object.entries(scenes)) {
      g.reset();
      g.runner.next = g.level.events.length;
      g.banner = null;
      const e = g.spawnEnemy('siegeCrawler', 0, 0);
      Object.assign(e, { x: 130, mode: 'fight', entered: true, taunted: true, phase: 2, idle: 99, supplyT: 99, targetX: 130 });
      const cv = document.createElement('canvas');
      cv.width = 208 * K; cv.height = 144 * K;
      const c = useDetail(cv.getContext('2d'));
      const step = (n) => {
        for (let i = 0; i < n; i++) {
          Object.assign(g.player, { entering: 0, x: 12, y: 60, invuln: 1 });
          e.x = 130; g.health = 5; g.shake = 0; g.flash = 0;
          g.update(1 / 120, idle);
          if (i % 3 === 0 || i === n - 1) {
            c.setTransform(K, 0, 0, K, 0, 0);
            c.imageSmoothingEnabled = false;
            g.draw(c, (q) => Math.round(q * 4) / 4);
          }
        }
      };
      step(240);
      set(e);
      step(Math.round(sec * 120));
      // (one more drawing with every blink on)
      while (Math.floor(g.time * 20) % 2 || Math.floor(g.time * 16) % 2) g.time += 0.01;
      c.setTransform(K, 0, 0, K, 0, 0);
      g.draw(c, (q) => Math.round(q * 4) / 4);
      const p = document.createElement('canvas');
      p.width = w * K; p.height = h * K;
      p.getContext('2d').drawImage(cv, x * K, y * K, w * K, h * K, 0, 0, w * K, h * K);
      shots[name] = p.toDataURL();
    }
    return shots;
  });
  await page.close();
  server.close();
  return r;
}
const now = await grab(process.cwd());
const old = await grab(oldDir);
const page = await b.newPage();
const url = await page.evaluate(async ({ now, old }) => {
  const img = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; });
  const names = [['drone', 'DRONES', 'left: about to fire'], ['bolt', "DRONE'S SHOT", ''], ['mine', 'MINES', 'right: about to burst'], ['shell', 'CANNON SHELL', ''], ['wave', 'DUST WAVE', ''], ['spikes', 'ROCK SPIKES AND "!" WARNINGS', 'crack opening, about to burst, rising, full height']];
  const w = 760, gap = 20;
  const ims = await Promise.all(names.map(async ([n]) => [await img(old[n]), await img(now[n])]));
  const hs = ims.map(([a]) => Math.round((a.height / a.width) * w));
  const cv = document.createElement('canvas');
  cv.width = w * 2 + gap * 3;
  cv.height = 80 + hs.reduce((a, h) => a + h + 76, 0);
  const x = cv.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#100a12'; x.fillRect(0, 0, cv.width, cv.height);
  x.font = 'bold 40px sans-serif'; x.fillStyle = '#b09c88'; x.fillText('BEFORE', gap, 54); x.fillStyle = '#ff8a6a'; x.fillText('NEW', gap * 2 + w, 54);
  let y = 74;
  names.forEach(([, t, sub], i) => {
    x.fillStyle = '#e3a857'; x.font = 'bold 32px sans-serif'; x.fillText(t, gap, y + 40);
    const tw = x.measureText(t).width;
    x.fillStyle = '#b09c88'; x.font = '26px sans-serif'; x.fillText(sub, gap + tw + 24, y + 40);
    ims[i].forEach((im, j) => x.drawImage(im, gap + j * (w + gap), y + 56, w, hs[i]));
    y += hs[i] + 76;
  });
  return cv.toDataURL('image/png');
}, { now, old });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close();
