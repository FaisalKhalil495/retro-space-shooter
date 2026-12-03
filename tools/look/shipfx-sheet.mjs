// The comparison sheet for your ship's effects in the new look (finishing
// level 1, step 5): coming back after losing a life, and low health, today
// beside the new, cropped round the ship from the game itself.
// node tools/look/shipfx-sheet.mjs <out.jpg>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const S = 5;
const CW = 76; // crop, game pixels
const CH = 46;
const b = await chromium.launch();

async function capture(lk) {
  const page = await b.newPage({ viewport: { width: 915, height: 412 } });
  page.on('pageerror', (e) => console.log('ERR', e.stack));
  await page.goto(base + `?level=1&look=${lk}`);
  await page.waitForTimeout(500);
  const urls = await page.evaluate(async ({ S, CW, CH }) => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { useDetail } = await import('/js/detail.js' + v);
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    let s = 4242;
    g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    let r = 77;
    Math.random = () => { r = (r * 1103515245 + 12345) >>> 0; return r / 4294967296; };
    const quiet = () => { g.enemies = []; g.enemyShots = []; g.pickups = []; };
    const step = (secs, keepSafe = true) => {
      for (let i = 0; i < Math.round(secs * 60); i++) {
        quiet();
        if (keepSafe && g.player.entering <= 0 && g.player.invuln <= 0) g.player.invuln = 0;
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
        // (drawn every step, like the game, so effects build up as they do)
        g.draw(scratch, (q) => Math.round(q * 2) / 2);
      }
    };
    const scratch = useDetail(document.createElement('canvas').getContext('2d'));
    const shot = () => {
      const c = document.createElement('canvas');
      c.width = 208 * S;
      c.height = 144 * S;
      const x = useDetail(c.getContext('2d'));
      x.setTransform(S, 0, 0, S, 0, 0);
      const hud = g.drawHud;
      g.drawHud = () => {};
      g.draw(x, (q) => Math.round(q * S) / S);
      g.drawHud = hud;
      const o = document.createElement('canvas');
      o.width = CW * S;
      o.height = CH * S;
      const px = Math.round(Math.max(0, Math.min(208 - CW, g.player.x - 30)));
      const py = Math.round(g.player.y + 5.5 - CH / 2);
      o.getContext('2d').drawImage(c, px * S, py * S, CW * S, CH * S, 0, 0, CW * S, CH * S);
      return o.toDataURL('image/png');
    };
    g.runner.events = [];
    step(2.5);
    g.player.y = 50;
    const res = [];
    // coming back after losing a life
    g.respawn();
    g.player.y = 50;
    for (const t of [0.12, 0.3, 0.55]) {
      step(t - (res.length ? [0.12, 0.3, 0.55][res.length - 1] : 0));
      res.push(shot());
    }
    step(0.4);
    // (the blink: "on" and "off" are whole 1/12 s halves)
    const blink = () => Math.floor(g.player.invuln * 12) % 2;
    while (blink() !== 1) step(1 / 60);
    res.push(shot());
    while (blink() !== 0) step(1 / 60);
    res.push(shot());
    // low health
    step(2.5);
    g.player.invuln = 0;
    g.health = 2;
    step(1.2);
    res.push(shot());
    g.health = 1;
    step(1.2);
    res.push(shot());
    step(0.3);
    res.push(shot());
    return res;
  }, { S, CW, CH });
  await page.close();
  return urls;
}
const today = await capture(1);
const neu = await capture(4);

const page = await b.newPage({ viewport: { width: 1900, height: 1200 } });
await page.goto(base);
const url = await page.evaluate(async ({ today, neu, S, CW, CH }) => {
  const img = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; });
  const T = await Promise.all(today.map(img));
  const N = await Promise.all(neu.map(img));
  const w = CW * S;
  const h = CH * S;
  const gap = 16;
  const left = 150;
  const W = left + 5 * (w + gap) + gap;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = 60 + 2 * (2 * (h + 46) + 70) + 20;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#0b0f1c';
  x.fillRect(0, 0, W, c.height);
  const title = (t, y) => { x.fillStyle = '#e3a857'; x.font = 'bold 28px sans-serif'; x.fillText(t, 20, y); };
  const label = (t, X, y) => { x.fillStyle = '#9c9584'; x.font = '18px sans-serif'; x.fillText(t, X, y); };
  const rowName = (t, y) => { x.fillStyle = '#c9c0ab'; x.font = 'bold 24px sans-serif'; x.fillText(t, 20, y + h / 2 + 8); };
  let y = 50;
  title('1  COMING BACK AFTER LOSING A LIFE', y);
  const steps = ['FLYING IN', 'FLYING IN', 'ARRIVES', 'SAFE (BLINK ON)', 'SAFE (BLINK OFF)'];
  y += 20;
  steps.forEach((s, i) => label(s, left + i * (w + gap) + 6, y + 18));
  y += 28;
  rowName('TODAY', y);
  for (let i = 0; i < 5; i++) x.drawImage(T[i], left + i * (w + gap), y);
  y += h + 18;
  rowName('NEW', y);
  for (let i = 0; i < 5; i++) x.drawImage(N[i], left + i * (w + gap), y);
  y += h + 70;
  title('2  LOW HEALTH', y);
  y += 20;
  ['2 BLOCKS LEFT', 'LAST BLOCK', 'LAST BLOCK (A MOMENT LATER)'].forEach((s, i) => label(s, left + i * (w + gap) + 6, y + 18));
  y += 28;
  rowName('TODAY', y);
  for (let i = 0; i < 3; i++) x.drawImage(T[5 + i], left + i * (w + gap), y);
  y += h + 18;
  rowName('NEW', y);
  for (let i = 0; i < 3; i++) x.drawImage(N[5 + i], left + i * (w + gap), y);
  return c.toDataURL('image/jpeg', 0.9);
}, { today, neu, S, CW, CH });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close();
server.close();
