// The owner's slow moment (a screen of enemies wiped out by a bomb),
// measured by work rather than by clock (timings on a shared computer
// wander too much to compare small changes): the game is stepped by hand
// for 3 s after the bomb and every drawing call is counted, with the
// screen pixels it covers (light added on top counted separately). Same
// result every run. node tools/look/bomb-work.mjs [look] [level]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const lk = process.argv[2] || '4';
const level = process.argv[3] || '2';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => {
  let seed = 5; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
});
const page = await ctx.newPage();
if (process.env.EFFECTS === 'low') await page.addInitScript(() => localStorage.setItem('emberDrift.save.v1', JSON.stringify({ settings: { effects: 'low' } })));
page.on('pageerror', (e) => console.log('ERR', e.message));
if (process.env.BUDGET) await page.addInitScript((lb) => { globalThis.__lightBudget = lb; }, process.env.BUDGET);
await page.goto(base + `?level=${level}&look=${lk}`);
await page.waitForTimeout(500);
const r = await page.evaluate(async () => {
  window.__ember.frozen = true;
  window.__ember.play();
  const g = window.__ember.game;
  let gs = 7;
  g.rand = () => { gs = (gs * 1664525 + 1013904223) >>> 0; return gs / 4294967296; };
  const step = (fire) => g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: !!fire, tap: false });
  // (the level's pictures painted first, as in play)
  const cv = document.createElement('canvas');
  const S = 7.5; // screen pixels a game pixel (a big phone)
  cv.width = 208 * S;
  cv.height = 144 * S;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  for (let i = 0; i < 240; i++) { step(); c.setTransform(S, 0, 0, S, 0, 0); g.draw(c, (n) => Math.round(n * 2) / 2); }
  g.runner.events = [];
  g.enemies = [];
  g.enemyShots = [];
  const p = g.player;
  p.x = 60;
  p.y = 60;
  const spawn = (type, x, y) => g.spawnEnemy(type, x, y);
  for (let i = 0; i < 4; i++) spawn('drifter', 4 + i * 14, 30 + i * 9).flip = true;
  for (let i = 0; i < 4; i++) spawn('drifter', 70 + i * 14, 18);
  for (let i = 0; i < 3; i++) spawn('weaver', 120 + i * 18, 40 + i * 12);
  spawn('gunner', 160, 30);
  spawn('gunner', 160, 80);
  for (let i = 0; i < 3; i++) spawn('raider', 110 + i * 16, 95);
  spawn('seeker', 150, 60);
  spawn('spinner', 180, 55);
  g.weapons.kind = 'bomb';
  g.weapons.ammo = 3;
  // count every drawing call and the screen pixels it covers
  const W = { calls: 0, px: 0, light: 0 };
  const area = (w, h) => Math.abs(w * h) * c.getTransform().a * c.getTransform().d;
  const di = c.drawImage;
  c.drawImage = function (img, ...a) {
    W.calls++;
    const [w, h] = a.length >= 8 ? [a[6], a[7]] : a.length >= 4 ? [a[2], a[3]] : [img.width, img.height];
    const px = area(w, h);
    if (this.globalCompositeOperation === 'lighter') W.light += px; else W.px += px;
    return di.call(this, img, ...a);
  };
  for (const name of ['fill', 'stroke', 'fillRect']) {
    const f = c[name];
    c[name] = function (...a) { W.calls++; if (name === 'fillRect') W.px += area(a[2], a[3]); return f.apply(this, a); };
  }
  const per = [];
  for (let i = 0; i < 180; i++) {
    p.invuln = 1;
    const before = { ...W };
    step(i === 1);
    c.setTransform(S, 0, 0, S, 0, 0);
    g.draw(c, (n) => Math.round(n * 2) / 2);
    per.push({ calls: W.calls - before.calls, px: W.px - before.px, light: W.light - before.light });
  }
  const screen = 208 * S * 144 * S;
  const worst = (k) => Math.max(...per.map((f) => f[k]));
  const sum = (k) => per.reduce((a, f) => a + f[k], 0);
  return {
    callsWorst: worst('calls'), callsAvg: Math.round(sum('calls') / 180),
    paintWorst: +(worst('px') / screen).toFixed(1), paintAvg: +(sum('px') / 180 / screen).toFixed(1),
    lightWorst: +(worst('light') / screen).toFixed(1), lightAvg: +(sum('light') / 180 / screen).toFixed(2),
    killed: g.enemies.filter((e) => e.dead).length,
  };
});
console.log(`look ${lk} level ${level}:`, JSON.stringify(r), '(paint and light in screens a frame)');
await b.close();
server.close();
