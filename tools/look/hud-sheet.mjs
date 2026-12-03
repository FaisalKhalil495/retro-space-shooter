// The comparison sheets for the score bar and on-screen writing in the new
// look (finishing level 1, step 4): today's beside the new, drawn over the
// game's own level 1 in the new look.
// node tools/look/hud-sheet.mjs <out-dir>
//   <out-dir>/hud-play.jpg     the score bar, special, boss bar, messages
//   <out-dir>/hud-screens.jpg  level banner, boss warning, name card, level clear
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
const S = 4.5; // screen pixels per game pixel on the sheet
const b = await chromium.launch();

// The game's picture (no score bar) after `t` seconds of play.
async function background(query, times) {
  const page = await b.newPage({ viewport: { width: 915, height: 412 } });
  page.on('pageerror', (e) => console.log('ERR', e.stack));
  await page.goto(base + query);
  await page.waitForTimeout(500);
  const urls = await page.evaluate(async ({ times, S }) => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { useDetail } = await import('/js/detail.js' + v);
    const { paintRockjaw } = await import('/js/rockjawart.js' + v);
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    let s = 12345;
    g.rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let now = 0;
    const res = [];
    for (const until of times) {
      while (now < until) {
        g.player.invuln = 1;
        const p = g.player;
        const e = g.enemies.filter((q) => !q.dead && q.x < 205 && q.x > p.x + 20 && !q.T.boss).sort((a, c) => a.x - c.x)[0];
        const dy = e ? Math.sign(Math.round((e.y + e.h / 2 - (p.y + 6)) / 2)) : 0;
        g.update(1 / 120, { dx: 0, dy, fire: true, special: false, tap: false });
        now += 1 / 120;
      }
      while (paintRockjaw(4, 1000));
      const c = document.createElement('canvas');
      c.width = 208 * S;
      c.height = 144 * S;
      const x = useDetail(c.getContext('2d'));
      x.setTransform(S, 0, 0, S, 0, 0);
      const hud = g.drawHud;
      const pops = g.popups;
      g.drawHud = () => {};
      g.popups = [];
      g.draw(x, (q) => Math.round(q * S) / S);
      g.drawHud = hud;
      g.popups = pops;
      res.push(c.toDataURL('image/png'));
    }
    return res;
  }, { times, S });
  await page.close();
  return urls;
}
const [bgPlay, bgEarly] = await background('?level=1&look=4', [21, 3]);
const [bgTitle, bgBoss] = await background('?level=1&look=4&start=boss', [4.2, 16]);

const page = await b.newPage({ viewport: { width: 1900, height: 1200 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
page.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text()));
await page.goto(base + '?look=4');
await page.waitForTimeout(400);
const sheets = await page.evaluate(async ({ S, bgs }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const H = await import('/js/hud.js' + v);
  const { Game } = await import('/js/game.js' + v);
  const { PowerUps } = await import('/js/powerups.js' + v);
  const { Weapons, SPECIALS } = await import('/js/weapons.js' + v);
  const { useDetail } = await import('/js/detail.js' + v);
  const { drawTextCentered } = await import('/js/font.js' + v);
  const { PAL } = await import('/js/config.js' + v);
  const { gearArt } = await import('/js/gear.js' + v);
  const { lifeShip } = await import('/js/models.js' + v);
  gearArt(4);
  lifeShip(4);
  const img = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; });
  const B = {};
  for (const [k, u] of Object.entries(bgs)) B[k] = await img(u);

  // Today's score bar etc., drawn by today's own code on a stand-in game.
  const today = (o) => {
    const pw = o.powerups || {};
    const timers = {};
    for (const [kind, frac] of Object.entries(pw)) timers[kind] = frac * ({ shield: 10, spread: 12, rapid: 12, wingman: 15 })[kind];
    const g = Object.assign(Object.create(Game.prototype), {
      score: 0, health: 5, time: 0.3, lives: 3, state: 'playing', boss: null, toast: null, banner: null, warning: null, title: null,
      levelIndex: 0, practice: false, stateTimer: 0,
    }, o);
    g.powerups = { drawHud: (ctx, x0) => PowerUps.prototype.drawHud.call({ timers, shieldHits: o.hits || 0, game: { time: g.time } }, ctx, x0) };
    g.weapons = { drawHud: (ctx) => Weapons.prototype.drawHud.call({ kind: o.kind || null, ammo: o.ammo || 0 }, ctx) };
    return g;
  };
  // A cell: the game's picture and what's drawn over it (in game pixels).
  const screen = (x, X, Y, bg, draw) => {
    x.save();
    x.drawImage(B[bg], X, Y, 208 * S, 144 * S);
    x.beginPath();
    x.rect(X, Y, 208 * S, 144 * S);
    x.clip();
    x.setTransform(S, 0, 0, S, X, Y);
    draw(x);
    x.restore();
    x.strokeStyle = '#3a4466';
    x.lineWidth = 2;
    x.strokeRect(X - 1, Y - 1, 208 * S + 2, 144 * S + 2);
  };
  const W = 208 * S;
  const Hh = 144 * S;
  const gap = 24;
  const left = 36;
  const sheet = (rows, extra = 0) => {
    const c = document.createElement('canvas');
    c.width = left + 2 * W + 3 * gap;
    c.height = 90 + rows * (Hh + 70) + extra;
    const x = useDetail(c.getContext('2d'));
    x.imageSmoothingEnabled = false;
    x.fillStyle = '#0b0f1c';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#e3a857';
    x.font = 'bold 30px sans-serif';
    x.fillText('TODAY', left, 56);
    x.fillText('NEW', left + W + gap, 56);
    return { c, x };
  };
  const label = (x, text, y) => {
    x.fillStyle = '#c9c0ab';
    x.font = 'bold 24px sans-serif';
    x.fillText(text, left, y);
  };
  const row = (x, i, top) => top + i * (Hh + 70);
  const L = (i) => left;
  const R = () => left + W + gap;

  // ---- sheet 1: during play
  const s1 = sheet(2, 520);
  let x = s1.x;
  let y = row(x, 0, 120);
  label(x, '1  DURING PLAY: SCORE, HEALTH, TWO POWER-UPS, 3 LIVES, ROCKETS 3 OF 8, A PICKUP MESSAGE, +150', y - 16);
  const play = { score: 12450, health: 5, lives: 3, powerups: { spread: 0.7, rapid: 0.3 }, kind: 'rockets', ammo: 3, time: 0.3 };
  screen(x, L(), y, 'play', (c) => {
    Game.prototype.drawHud.call(today({ ...play, toast: { text: 'SPREAD SHOT', t: 1 } }), c);
    drawTextCentered(c, '+150', 120, 70, PAL.amberLight);
  });
  screen(x, R(), y, 'play', (c) => {
    H.drawScoreBar(c, { k: 4, score: 12450, health: 5, max: 5, lives: 3, time: 0.3, powerups: [{ kind: 'spread', frac: 0.7 }, { kind: 'rapid', frac: 0.3 }] });
    H.drawSpecialSlot(c, { k: 4, kind: 'rockets', ammo: 3, max: SPECIALS.rockets.max, time: 0.3 });
    H.drawToast(c, 'SPREAD SHOT', 0.5, 1.4);
    H.drawPopup(c, '+150', 120, 70, 0.3, 0.8);
  });
  y = row(x, 1, 120);
  label(x, '2  BOSS FIGHT: LOW HEALTH (A BLOCK JUST LOST), SHIELD WITH 2 HITS LEFT, LAST LIFE, LASER 1 OF 5, BOSS BAR, STAGE BONUS', y - 16);
  const boss = { T: { name: 'ROCKJAW' }, hp: 116, maxHp: 200, flash: 0 };
  screen(x, L(), y, 'boss', (c) => {
    Game.prototype.drawHud.call(today({ score: 48210, health: 2, lives: 1, powerups: { shield: 0.55 }, hits: 2, kind: 'laser', ammo: 1, boss, toast: { text: 'HULL CRITICAL', t: 1 } }), c);
    drawTextCentered(c, '+1000', 70, 52, PAL.amberLight);
  });
  screen(x, R(), y, 'boss', (c) => {
    H.drawScoreBar(c, { k: 4, score: 48210, health: 2, max: 5, lives: 1, time: 1.15, lost: [-1, -1, 1.0, -1, -1], powerups: [{ kind: 'shield', frac: 0.55, hits: 2 }] });
    H.drawSpecialSlot(c, { k: 4, kind: 'laser', ammo: 1, max: SPECIALS.laser.max });
    H.drawBossBar(c, { name: 'ROCKJAW', frac: 116 / 200, trail: 128 / 200, flash: false, time: 1 });
    H.drawToast(c, 'HULL CRITICAL', 0.5, 1.4, true);
    H.drawPopup(c, '+1000', 70, 52, 0.3, 1.5);
  });
  // ---- close-ups, magnified
  y = row(x, 2, 120);
  label(x, 'CLOSE-UPS (MAGNIFIED TWICE MORE): SCORE BAR, SPECIAL (ROCKETS, LASER, NONE), BOSS BAR', y - 16);
  const Z = S * 2;
  const close = (X, Y, w, h, bg, sx, sy, draw) => {
    x.save();
    x.drawImage(B[bg], sx * S, sy * S, w * S, h * S, X, Y, w * Z, h * Z);
    x.beginPath();
    x.rect(X, Y, w * Z, h * Z);
    x.clip();
    x.setTransform(Z, 0, 0, Z, X - sx * Z, Y - sy * Z);
    draw(x);
    x.restore();
  };
  const top = { score: 12450, health: 3, max: 5, lives: 3, time: 1.2, lost: [-1, -1, -1, 1.05, -1], powerups: [{ kind: 'spread', frac: 0.7 }, { kind: 'shield', frac: 0.4, hits: 3 }, { kind: 'wingman', frac: 0.9 }] };
  close(L(), y, 130, 15, 'play', 0, 0, (c) => H.drawScoreBar(c, { k: 4, ...top }));
  close(L() + 130 * Z + 20, y, 42, 15, 'play', 166, 0, (c) => H.drawScoreBar(c, { k: 4, ...top }));
  const sy = y + 15 * Z + 20;
  close(L(), sy, 40, 14, 'play', 0, 130, (c) => H.drawSpecialSlot(c, { k: 4, kind: 'rockets', ammo: 3, max: 8 }));
  close(L() + 40 * Z + 20, sy, 32, 14, 'play', 0, 130, (c) => H.drawSpecialSlot(c, { k: 4, kind: 'laser', ammo: 1, max: 5 }));
  close(L() + 72 * Z + 40, sy, 18, 14, 'play', 0, 130, (c) => H.drawSpecialSlot(c, { k: 4, kind: null }));
  close(L() + 90 * Z + 60, sy, 110, 18, 'boss', 49, 126, (c) => H.drawBossBar(c, { name: 'ROCKJAW', frac: 0.58, trail: 0.64, time: 1 }));
  const one = s1.c.toDataURL('image/jpeg', 0.88);

  // ---- sheet 2: the big writing
  const s2 = sheet(4);
  x = s2.x;
  const shots = [
    ['3  LEVEL START (NEW: SLIDES IN, LIGHT SWEEPS THE LETTERS, NAME TYPES OUT)', 'early', { banner: { t: 2.2 } }, (c) => H.drawBanner(c, 1, 'THE OUTER BELT', 2.2)],
    ['4  BOSS WARNING (NEW: HAZARD STRIPES RUN, RED LIGHT PULSES FROM THE SIDES)', 'play', { warning: { t: 0.3 }, time: 1.3 }, (c) => H.drawWarning(c, 'ROCKJAW', 0.3, 1.3)],
    ['5  BOSS NAME CARD (NEW: PLATE SLIDES IN, RULE DRAWS OUT, TITLE TYPES OUT)', 'title', { title: { t: 2.0, T: { name: 'ROCKJAW', title: 'THE LIVING ASTEROID' } } }, (c) => H.drawTitleCard(c, 'ROCKJAW', 'THE LIVING ASTEROID', 2.0)],
    ['6  LEVEL CLEAR (NEW: A PANEL OPENS, THE SCORE COUNTS UP AS THE BONUS IS ADDED)', 'boss', { state: 'clear', stateTimer: 3.4, score: 51210, lives: 2, time: 0.1 }, (c) => H.drawClear(c, { t: 3.4, name: 'THE OUTER BELT', lives: 2, bonusEach: 500, score: 51210, next: 'NEXT  LEVEL 2  RUST MOON', time: 0.1 })],
  ];
  shots.forEach(([text, bg, o, draw], i) => {
    const yy = row(x, i, 120);
    label(x, text, yy - 16);
    const hudState = { score: 51210, health: 5, lives: 2, kind: 'rockets', ammo: 3 };
    screen(x, L(), yy, bg, (c) => Game.prototype.drawHud.call(today({ ...hudState, ...o }), c));
    screen(x, R(), yy, bg, (c) => {
      H.drawScoreBar(c, { k: 4, score: o.score || 51210, health: 5, max: 5, lives: 2, time: 0.3, powerups: [] });
      if (o.state !== 'clear') H.drawSpecialSlot(c, { k: 4, kind: 'rockets', ammo: 3, max: 8 });
      draw(c);
    });
  });
  return [one, s2.c.toDataURL('image/jpeg', 0.88)];
}, { S, bgs: { play: bgPlay, early: bgEarly, title: bgTitle, boss: bgBoss } });
fs.writeFileSync(out + '/hud-play.jpg', Buffer.from(sheets[0].split(',')[1], 'base64'));
fs.writeFileSync(out + '/hud-screens.jpg', Buffer.from(sheets[1].split(',')[1], 'base64'));
await b.close();
server.close();
