// Every menu screen in the new look, on a phone-shaped screen.
//   node tools/look/menu-sheet.mjs <folder with world1..4.png> <out folder> [width height] [safe]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const [dir, out, w = 915, h = 412, safe = 0] = process.argv.slice(2);
const { server, base } = await serve();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('ERR', e.stack));
await p.goto(base + '?look=4&level=2');
await p.waitForTimeout(700);
const worlds = [1, 2, 3, 4].map((n) => 'data:image/png;base64,' + fs.readFileSync(`${dir}/world${n}.png`).toString('base64'));
const pics = await p.evaluate(async ({ worlds, w, h, safe }) => {
  window.__ember.frozen = true;
  window.__ember.play();
  window.requestAnimationFrame = () => 0;
  const ver = new URL(document.querySelector('script[type=module]').src).search;
  const D = await import('/tools/look/menu-design.js');
  const { useDetail } = await import('/js/detail.js' + ver);
  const { cover, titleLogoStacked, drawCover } = await import('/js/titleart.js' + ver);
  const im = await Promise.all(worlds.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; }));
  const dpr = 2;
  const sc = Math.min(h / 144, (w - safe * 2 - 236) / 208);
  const k = sc * dpr;
  const mg = (w / sc - 208) / 2; // game pixels either side
  const v = { L: -mg + safe / sc, R: 208 + mg - safe / sc };
  // The calm background: the hangar painting, very soft and dark (made small
  // and stretched back: works on every phone).
  const soft = document.createElement('canvas');
  soft.width = 60; soft.height = 28;
  const sx = soft.getContext('2d');
  sx.imageSmoothingQuality = 'high';
  sx.drawImage(cover.menu, 0, 0, 60, 28);
  const g = window.__ember.game;
  let s = 5;
  g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 26 * 60; i++) { g.player.invuln = 1; g.health = 4; g.update(1 / 60, { dx: 0, dy: Math.sin(i / 40), fire: i % 90 < 50, special: false, tap: false }); if (i % 6 === 0 || i > 1540) { const q = document.createElement('canvas'); q.width = 208; q.height = 144; if (i % 60 === 0) g.draw(useDetail(q.getContext('2d')), Math.round); } }
  const data = { worlds: im, reached: 3, logo: titleLogoStacked(), best: '184200', list: [['ACE', 184200, 4], ['NOVA', 121050, 3], ['ACE', 90400, 3], ['RIO', 64350, 2], ['NOVA', 31900, 1]] };
  const shoot = (name) => {
    const c = document.createElement('canvas');
    c.width = w * dpr; c.height = h * dpr;
    const x = useDetail(c.getContext('2d', { alpha: false }));
    x.fillStyle = '#0b0f1c';
    x.fillRect(0, 0, c.width, c.height);
    const over = ['pause', 'gameover', 'entry'].includes(name);
    if (name === 'title') { cover.alpha = 1; drawCover(x, c.width, c.height, 1, true); }
    else if (!over) {
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(soft, -20, -20, c.width + 40, c.height + 40);
      x.fillStyle = 'rgba(8, 11, 24, 0.66)';
      x.fillRect(0, 0, c.width, c.height);
    }
    x.setTransform(k, 0, 0, k, ((w - 208 * sc) / 2) * dpr, ((h - 144 * sc) / 2) * dpr);
    if (over) {
      if (name !== 'pause') { g.player.x = -200; g.health = 0; g.lives = 0; }
      x.save(); x.beginPath(); x.rect(0, 0, 208, 144); x.clip(); x.imageSmoothingEnabled = false;
      g.draw(x, (m) => Math.round(m * k) / k); x.restore();
      x.fillStyle = 'rgba(8, 11, 22, 0.62)';
      x.fillRect(-mg, 0, 208 + mg * 2, 144);
    }
    D[name](x, v, data);
    return c.toDataURL();
  };
  return ['title', 'levels', 'scores', 'options', 'help', 'pause', 'gameover', 'entry'].map((n) => [n, shoot(n)]);
}, { worlds, w: +w, h: +h, safe: +safe });
for (const [n, u] of pics) fs.writeFileSync(`${out}/${n}.png`, Buffer.from(u.split(',')[1], 'base64'));
await b.close();
server.close();
