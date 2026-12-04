// The owner's slow moment (after v0.40.0): a screen full of enemies, from
// in front, behind and above, wiped out by one bomb. Plays it live with
// the processor slowed 4x and reports frame times for the 3 seconds after
// the bomb, the busiest effect counts, and (PROFILE=1) where the time went.
// node tools/look/bomb-bench.mjs [look] [level]     (EFFECTS=low for Low)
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
await page.addInitScript(([k, lb]) => { window.__skip = k; if (lb) globalThis.__lightBudget = lb; }, [process.env.SKIP || '', process.env.BUDGET || '']);
await page.goto(base + `?level=${level}&look=${lk}`);
await page.waitForTimeout(500);
const cdp = await ctx.newCDPSession(page);
// (the game is started and its pictures painted before the slow-down)
await page.evaluate(async () => {
  window.__ember.play();
  await new Promise((d) => setTimeout(d, 4000));
});
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
if (process.env.PROFILE) {
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
}
const r = await page.evaluate(async (profile) => {
  const g = window.__ember.game;
  // (SKIP=... leaves one kind of effect out, to see what it costs)
  const skip = window.__skip || '';
  const fx = g.fx;
  if (skip === 'lights') { const f = fx.drawLights.bind(fx); fx.drawLights = (c) => { fx.flashes.length = 0; f(c); }; }
  if (skip === 'alllights') fx.drawLights = () => { fx.frame.length = 0; };
  if (skip === 'shards') { const d = fx.draw.bind(fx); fx.draw = (c, s) => { const k = fx.shards; fx.shards = []; d(c, s); fx.shards = k; }; }
  if (skip === 'blobs') { const d = fx.draw.bind(fx); fx.draw = (c, s) => { const k = fx.blobs; fx.blobs = []; d(c, s); fx.blobs = k; }; }
  if (skip === 'pieces') { const d = fx.draw.bind(fx); fx.draw = (c, s) => { const k = fx.pieces; fx.pieces = []; d(c, s); fx.pieces = k; }; }
  if (skip === 'sparks') { const f = fx.drawLights.bind(fx); fx.drawLights = (c) => { const k = fx.sparks; fx.sparks = []; f(c); fx.sparks = k; }; }
  g.runner.events = [];
  g.enemies = [];
  g.enemyShots = [];
  const p = g.player;
  p.x = 60;
  p.y = 60;
  // the pack: an ambush from behind, a dive from above, and a crowd in front
  const spawn = (type, x, y) => g.spawnEnemy(type, x, y);
  for (let i = 0; i < 4; i++) spawn('drifter', 4 + i * 14, 30 + i * 9).flip = true;
  for (let i = 0; i < 4; i++) spawn('drifter', 70 + i * 14, 18);
  for (let i = 0; i < 3; i++) spawn('weaver', 120 + i * 18, 40 + i * 12);
  spawn('gunner', 160, 30);
  spawn('gunner', 160, 80);
  for (let i = 0; i < 3; i++) spawn('raider', 110 + i * 16, 95);
  spawn('seeker', 150, 60);
  spawn('spinner', 180, 55);
  const n = g.enemies.length;
  g.weapons.kind = 'bomb';
  g.weapons.ammo = 3;
  const up = g.update.bind(g);
  let fire = 2;
  g.update = (dt, input) => {
    p.invuln = 1;
    const f = fire-- === 0;
    return up(dt, { dx: 0, dy: 0, fire: false, special: f, tap: false });
  };
  const times = [];
  let last = performance.now();
  const t0 = last;
  const peak = { blobs: 0, shards: 0, sparks: 0, flashes: 0, pieces: 0 };
  await new Promise((done) => {
    const tick = (now) => {
      times.push(now - last);
      last = now;
      for (const k of Object.keys(peak)) peak[k] = Math.max(peak[k], g.fx[k].length);
      if (now - t0 < 3000) requestAnimationFrame(tick);
      else done();
    };
    requestAnimationFrame(tick);
  });
  const sorted = [...times].sort((a, c) => a - c);
  const q = (f) => Math.round(sorted[Math.floor(sorted.length * f)]);
  return { enemies: n, killed: g.enemies.filter((e) => e.dead).length + (n - g.enemies.length), frames: times.length, typical: q(0.5), slow10: q(0.9), worst: Math.round(sorted[sorted.length - 1]), over50: times.filter((t) => t > 50).length, first20: times.slice(0, 20).map(Math.round).join(' '), peak, q: Math.round(g.fx.q * 100) / 100 };
}, !!process.env.PROFILE);
console.log(`look ${lk} level ${level}${process.env.EFFECTS === 'low' ? ' (Effects Low)' : ''}:`, JSON.stringify(r));
if (process.env.PROFILE) {
  // (profile a second bomb, the same way)
  await cdp.send('Profiler.start');
  await page.evaluate(async () => {
    const g = window.__ember.game;
    const spawn = (type, x, y) => g.spawnEnemy(type, x, y);
    g.enemies = [];
    for (let i = 0; i < 4; i++) spawn('drifter', 4 + i * 14, 30 + i * 9).flip = true;
    for (let i = 0; i < 4; i++) spawn('drifter', 70 + i * 14, 18);
    for (let i = 0; i < 3; i++) spawn('weaver', 120 + i * 18, 40 + i * 12);
    spawn('gunner', 160, 30); spawn('gunner', 160, 80);
    for (let i = 0; i < 3; i++) spawn('raider', 110 + i * 16, 95);
    g.weapons.kind = 'bomb'; g.weapons.ammo = 3; g.weapons.fire();
    await new Promise((d) => setTimeout(d, 2500));
  });
  const { profile } = await cdp.send('Profiler.stop');
  const self = new Map();
  const dt = profile.timeDeltas;
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  profile.samples.forEach((id, i) => {
    const n = byId.get(id);
    const key = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber + 1}`;
    self.set(key, (self.get(key) || 0) + (dt[i] || 0));
  });
  const total = [...self.values()].reduce((a, c) => a + c, 0);
  console.log([...self.entries()].sort((a, c) => c[1] - a[1]).slice(0, 18).map(([k, v]) => `${((v / total) * 100).toFixed(1).padStart(5)}%  ${k}`).join('\n'));
}
await b.close();
server.close();
