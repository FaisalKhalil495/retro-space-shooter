// Film strips from the real game: each of a level's enemies as it lives,
// attacks and dies, a picture every few steps, to check how it moves.
// node tools/look/film.mjs <out-prefix> [level]   (writes -live.png, -die.png)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const level = process.argv[3] || '3';
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 915, height: 412 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base + `?level=${level}&look=4`);
await page.waitForTimeout(400);
const urls = await page.evaluate(async (level) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { useDetail } = await import('/js/detail.js' + v);
  window.__ember.frozen = true;
  window.__ember.play();
  const g = window.__ember.game;
  let s = 11;
  g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const Z = 5, N = 14, CW = 36, CH = 30;
  const cv = Object.assign(document.createElement('canvas'), { width: 208 * Z, height: 144 * Z });
  const c = useDetail(cv.getContext('2d', { alpha: false }));
  const list = level === '4' ? ['wolfDart', 'needleWing', 'wakeHunter', 'crestBomber', 'wolfHound', 'flakStar', 'shelfSkiff', 'snowRoller', 'rocketSled'] : level === '2' ? ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner', 'raider', 'dustSkimmer', 'cliffTurret', 'mortarCrawler'] : level === '1' ? ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner'] : ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner', 'rimeGuard', 'cryoLayer', 'frostMine', 'prism', 'prismShard'];
  const sheet = () => { const q = Object.assign(document.createElement('canvas'), { width: 110 + N * (CW * Z * 0.72 + 4), height: list.length * (CH * Z * 0.72 + 4) }); const x = q.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, q.width, q.height); return [q, x]; };
  const [live, lx] = sheet(), [die, dx] = sheet();
  const step = (n) => { for (let i = 0; i < n; i++) { g.player.invuln = 1; g.player.flash = 0; g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false }); } };
  const shot = (x, row, i, cx, cy, text) => {
    c.setTransform(Z, 0, 0, Z, 0, 0);
    c.imageSmoothingEnabled = false;
    g.draw(c, (n) => Math.round(n * Z) / Z);
    const w = CW * Z * 0.72, h = CH * Z * 0.72, X = 110 + i * (w + 4), Y = row * (h + 4);
    x.imageSmoothingEnabled = true;
    x.drawImage(cv, Math.max(0, Math.min((208 - CW) * Z, (cx - CW / 2) * Z)), Math.max(0, Math.min((144 - CH) * Z, (cy - CH / 2) * Z)), CW * Z, CH * Z, X, Y, w, h);
    if (text) { x.fillStyle = '#ffd27a'; x.font = '13px sans-serif'; x.fillText(text, X + 4, Y + h - 5); }
  };
  const clear = () => { g.enemies = []; g.enemyShots = []; g.runner.events = []; g.terrain.slabs = []; g.terrain.spires = []; g.fx.reset(); g.player.x = 30; g.popups = []; g.shake = 0; };
  step(150); // (your ship has flown in)
  list.forEach((type, row) => {
    for (const x of [lx, dx]) { x.fillStyle = '#efe3cf'; x.font = 'bold 14px sans-serif'; x.fillText(type, 6, row * (CH * Z * 0.72 + 4) + 50); }
    clear();
    const mine = type === 'frostMine';
    const e = g.spawnEnemy(type, mine ? 80 : 150, 70, type === 'prismShard' ? { vy: 55, vx: -14 } : type === 'drifter' ? { shooter: true } : {});
    if (type === 'weaver' || type === 'wolfHound') e.spitAt = 1;
    // (start just before it does something: warns, or lets go of a mine)
    for (let i = 0; i < 700; i++) { g.player.y = level === '4' ? 40 : mine ? (i > 60 ? e.y : 20) : Math.max(16, Math.min(120, e.y - 4)); if (mine && i > 60) g.player.x = e.x - 28; if (e.charge || e.fuse > 0 || (type === 'cryoLayer' && e.dropTimer < 0.12 && e.x < 180) || (type === 'rimeGuard' && !e.frozen) || (type === 'prism' && i > 30) || (e.mode === 'warn' && e.timer < 0.3)) break; step(1); }
    for (let i = 0; i < N; i++) { shot(lx, row, i, e.x + e.w / 2, e.y + e.h / 2, e.charge || e.mode === 'warn' ? 'warning' : ''); if (!mine && level !== '4') g.player.y = Math.max(16, Math.min(120, e.y - 4)); step(level === '4' ? 5 : 4); }
    clear();
    const d = g.spawnEnemy(type, 120, 70, type === 'prismShard' ? { vy: 10, vx: -14 } : {});
    if (d.frozen) { d.frozen = false; }
    step(6);
    const cx = d.x + d.w / 2, cy = d.y + d.h / 2;
    shot(dx, row, 0, cx, cy);
    d.dvx = -30;
    g.killEnemy(d);
    for (let i = 1; i < N; i++) { step(i < 3 ? 1 : 4); shot(dx, row, i, cx, cy); }
  });
  return [live, die].map((q) => q.toDataURL('image/png'));
}, level);
['live', 'die'].forEach((n, i) => fs.writeFileSync(`${out}-${n}.png`, Buffer.from(urls[i].split(',')[1], 'base64')));
await b.close();
server.close();
