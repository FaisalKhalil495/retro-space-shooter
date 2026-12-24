// Every attack of the Siege Crawler (new look) as pictures from the real
// game: its warning on the left, the attack itself on the right.
// node tools/look/crawler-attacks.mjs <out-dir>   -> attacks-1.png, attacks-2.png
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 915, height: 412 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.addInitScript(() => { let q = 11; Math.random = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296; });
await page.goto(base + '?level=2&look=4');
await page.waitForTimeout(300);
await page.evaluate(() => window.__ember.play());
await page.waitForTimeout(300);
const res = await page.evaluate(async () => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { useDetail } = await import('/js/detail.js' + v);
  window.__ember.frozen = true;
  const g = window.__ember.game;
  const K = 4;
  const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
  const types = (t) => g.enemies.filter((e) => !e.dead && (t === 'mortarShell' ? e.tx !== undefined && e.byBoss : e.T.sprite === t));
  // name, stage, where your ship is, [when to take the warning, the attack]
  // (a test on the boss, the attack's clock and the time since it started)
  const L = [
    ['cannon', 1, 40, 60, (e, a) => e.aimLine && a.t > 1.0 && Math.floor(g.time * 20) % 2 === 0, (e, a) => a.fired && a.t > 1.62],
    ['mortars', 1, 60, 70, (e, a, t) => t > 1.36, (e, a, t, m) => { const n = types('mortarShell').length; const hit = m.n > n; m.n = n; if (hit) m.at = t; return m.at && t > m.at + 0.06; }],
    ['flak', 1, 60, 62, (e, a) => e.flak && a.t > 0.4 && Math.floor(g.time * 12) % 2 === 0, (e, a) => e.flakFiring && a.t > 0.9 + 0.3],
    ['mines', 2, 50, 60, (e, a, t) => t > 1.7, (e, a, t, m) => { const n = types('mine').length; const hit = m.n > n; m.n = n; if (hit) m.at = t; return m.at && t > m.at + 0.12; }],
    ['drones', 2, 40, 66, (e, a) => a && a.n >= 2 && a.t > 1.0, (e, a, t, m) => { const o = g.enemyShots.some((s) => s.kind === 'orb'); if (o && !m.at) m.at = t; return m.at && t > m.at + 0.25; }],
    ['stomp', 2, 70, 60, (e, a) => a.t > 0.6 + 0.73, (e, a) => a.t > 0.6 + 1.25],
    ['charge', 3, 34, 45, (e, a) => a.t > 0.85, (e, a) => a.stage === 'run' && e.x < 74],
    ['missiles', 2, 34, 70, (e, a, t) => t > 1.5, (e, a, t) => t > 2.35],
    ['furnace', 2, 30, 62, (e, a) => a.t > 0.85, (e, a) => a.t > 1.5],
    ['leap', 3, 78, 62, (e, a) => a.stage === 'up' && a.s > 0.13, (e, a) => a.stage === 'lock' && a.s > 0.45 && Math.floor(g.time * 14) % 2 === 0, (e, a) => a.stage === 'dazed' && a.s > 0.16],
    ['allguns', 3, 60, 66, (e, a) => e.flak && a.t > 0.45 && Math.floor(g.time * 12) % 2 === 0, (e, a) => e.flakFiring && a.t > 0.7 + 0.28],
  ];
  const NEW = ['missiles', 'furnace', 'leap'];
  const shots = {};
  for (const [name, phase, px, py, ...want] of L) {
    g.reset();
    g.runner.next = g.level.events.length;
    g.banner = null;
    Object.assign(g.player, { entering: 0, x: px, y: py });
    const e = g.spawnEnemy('siegeCrawler', 0, 0);
    Object.assign(e, { x: 128, mode: 'fight', entered: true, taunted: true, phase, idle: 3, supplyT: 99, hp: 210 * [0, 0.9, 0.55, 0.25][phase] });
    let t = 0, i = 0;
    const memo = [{}, {}, {}];
    shots[name] = [];
    let on = false, n = 0;
    const spare = document.createElement('canvas').getContext('2d'); // (drawn to as it settles, so old lights fade)
    while (i < want.length && t < 9) {
      g.player.invuln = 1; g.health = 5; g.player.x = px; g.player.y = py; g.flash = 0;
      if (!on && e.idle < 0.05) { on = true; e.attack = { name, t: 0 }; }
      if (!e.attack && on) e.idle = 9;
      if (!on) { e.x = 128; e.targetX = 128; }
      g.update(1 / 120, idle);
      if (n++ % 4 === 0) g.draw(spare, (q) => q);
      if (on) t += 1 / 120;
      if (on && want[i](e, e.attack || {}, t, memo[i])) {
        g.player.invuln = 0; g.shake = 0; g.toast = null;
        const cv = document.createElement('canvas');
        cv.width = 208 * K; cv.height = 144 * K;
        const c = useDetail(cv.getContext('2d'));
        c.imageSmoothingEnabled = false;
        c.scale(K, K);
        g.draw(c, (n) => Math.round(n * K) / K);
        shots[name].push(cv);
        i++;
      }
    }
    if (shots[name].length < want.length) console.log('missing', name);
  }
  const T = {
    cannon: ['1  CANNON SHOT', 'All stages: 3 shells in a row, then 4', 'Red dotted line locks on to you', 'Heavy shells, one after another: 2 blocks each'],
    mortars: ['2  MORTAR BARRAGE', 'All stages: 3, 4, then 5 shells', 'Red rings show where they land', 'Burst: 1 block, throws fragments'],
    flak: ['3  FLAK WALL', 'All stages (two lines from stage 2)', 'Flashing line with one gap', 'Bursts right to left: 1 block'],
    mines: ['4  MINES', 'From stage 2: 3 mines, then 5', 'Mines drift out and blink', 'Burst: 2 blocks, throws fragments'],
    drones: ['5  DRONES', 'From stage 2: 2 drones, then 3', 'Drones fly out, weak spot opens', 'Each one hunts you and fires once'],
    stomp: ['6  STOMP', 'From stage 2: 4 rock spikes, then 6', 'Dust wave rolls out, "!" marks cracks', 'Rock spikes burst up: 2 blocks'],
    charge: ['7  TREAD CHARGE', 'Stage 3 only', 'Revs up with smoke and a horn', 'Runs across the screen: 3 blocks'],
    missiles: ['HOMING MISSILES', 'Stage 2 on', 'Launcher blinks, 3 missiles pop up', 'They curve after you: 2 blocks each'],
    furnace: ['FURNACE BEAM', 'Stage 2 on', 'Dotted lines follow you, then lock and flash', 'Fire pours at you and swings after you: 2 blocks'],
    leap: ['LEAP SLAM', 'Stage 3 only', 'It crouches, then jumps off the screen', 'Its shadow follows you, locks, turns red', 'It crashes down: 3 blocks, dust waves'],
    allguns: ['8  ALL GUNS', 'Stage 3 only', 'Two flak lines light up', 'Flak and 5 mortar shells together'],
  };
  const sheet = (names) => {
    const w = 832, h = 576, gap = 20, head = 104, cap = 56;
    const cv = document.createElement('canvas');
    const cols = Math.max(...names.map((n) => shots[n].length));
    cv.width = gap + (w + gap) * cols; cv.height = gap + names.length * (head + h + cap + gap);
    const x = cv.getContext('2d');
    x.fillStyle = '#100a12'; x.fillRect(0, 0, cv.width, cv.height);
    let y = gap;
    for (const n of names) {
      const [title, when, ...caps] = T[n];
      x.fillStyle = '#e3a857'; x.font = 'bold 46px sans-serif'; x.fillText(title, gap, y + 46);
      x.fillStyle = '#b09c88'; x.font = '30px sans-serif'; x.fillText(when, gap, y + 88);
      shots[n].forEach((s, i) => {
        const cx = gap + i * (w + gap);
        x.drawImage(s, cx, y + head);
        x.fillStyle = i === caps.length - 1 ? '#ff8a6a' : '#e8dccb'; x.font = 'bold 32px sans-serif';
        x.fillText((i === caps.length - 1 ? 'ATTACK: ' : i ? '' : 'WARNING: ') + caps[i], cx, y + head + h + 40);
      });
      y += head + h + cap + gap;
    }
    return cv.toDataURL('image/png');
  };
  const names = L.map((l) => l[0]).filter((n) => !NEW.includes(n));
  return { counts: names.map((n) => n + ':' + shots[n].length).join(' '), sheets: [sheet(names.slice(0, 4)), sheet(names.slice(4)), sheet(NEW)] };
});
console.log(res.counts);
res.sheets.forEach((u, i) => fs.writeFileSync(`${out}/attacks-${i + 1}.png`, Buffer.from(u.split(',')[1], 'base64')));
await b.close(); server.close();
