// Automated check: opens the game on simulated phones, plays a few seconds
// with fake thumbs, and saves screenshots. Run: node tools/smoke-test.mjs <outdir>
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const out = process.argv[2] || '.';
const { server, base } = await serve();

const PHONES = [
  { name: 'android', width: 915, height: 412, dpr: 2.625, query: '' },
  { name: 'iphone', width: 874, height: 402, dpr: 3, query: '?safe=62' },
];

const browser = await chromium.launch();
let failures = 0;

for (const phone of PHONES) {
  const context = await browser.newContext({
    viewport: { width: phone.width, height: phone.height },
    deviceScaleFactor: phone.dpr,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(base + phone.query);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${phone.name}-1-start.png` });

  const cdp = await context.newCDPSession(page);
  const touch = (type, points) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y, id]) => ({ x, y, id })),
    });

  // The opening screen (the title badge): a tap anywhere goes on to the
  // main menu, and Play there starts the game.
  const L = await page.evaluate(() => window.__ember.layout);
  const onSplash = await page.evaluate(() => window.__ember.menu.screen === 'splash' && window.__ember.mode === 'menu');
  await touch('touchStart', [[phone.width / 2, phone.height / 2, 1]]);
  await touch('touchEnd', []);
  await page.waitForTimeout(400);
  const onMenu = await page.evaluate(() => window.__ember.menu.screen === 'title');
  const play = await page.evaluate(() => window.__ember.menu.buttons().find((b) => b.id === 'play'));
  await touch('touchStart', [[L.game.x + (play.x + play.w / 2) * L.scale, L.game.y + (play.y + play.h / 2) * L.scale, 1]]);
  await touch('touchEnd', []);
  await page.waitForTimeout(800);
  const playing = await page.evaluate(() => window.__ember.mode === 'play');
  console.log(`  ${onSplash && onMenu && playing ? 'PASS' : 'FAIL'}  opening screen -> tap -> main menu, tapping Play starts the game`);
  if (!(onSplash && onMenu && playing)) failures++;

  const fire = await page.evaluate(() => {
    const b = window.__ember.controls.buttons.fire;
    return [b.x, b.y];
  });
  const padX = L.leftZone.x + L.leftZone.w / 2;
  const padY = L.leftZone.y + L.leftZone.h * 0.6;

  // Left thumb down, slide up-right; right thumb holds Fire.
  const y0 = await page.evaluate(() => window.__ember.game.player.y);
  await touch('touchStart', [[padX, padY, 1]]);
  await touch('touchStart', [[padX, padY, 1], [fire[0], fire[1], 2]]);
  for (let i = 1; i <= 8; i++) {
    await touch('touchMove', [[padX + i * 4, padY - i * 4, 1], [fire[0], fire[1], 2]]);
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(900);
  const mid = await page.evaluate(() => {
    const g = window.__ember.game;
    const c = window.__ember.controls;
    return { y: g.player.y, x: g.player.x, bullets: g.bullets.length, dir: c.pad.dir, fireHeld: c.buttons.fire.held };
  });
  await page.screenshot({ path: `${out}/${phone.name}-2-playing.png` });
  await touch('touchEnd', []);
  await page.waitForTimeout(100);
  const after = await page.evaluate(() => ({
    fireHeld: window.__ember.controls.buttons.fire.held,
    padActive: window.__ember.controls.pad.active,
  }));

  // Near-miss: touch well outside the Special button but closer to it.
  const sp = await page.evaluate(() => {
    const b = window.__ember.controls.buttons.special;
    return [b.x, b.y, b.r];
  });
  await touch('touchStart', [[sp[0] + sp[2] * 0.6, sp[1] - sp[2] * 1.4, 3]]);
  await page.waitForTimeout(50);
  const nearMiss = await page.evaluate(() => window.__ember.controls.buttons.special.held);
  await touch('touchEnd', []);

  // Let enemies arrive.
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${out}/${phone.name}-3-enemies.png` });
  const state = await page.evaluate(() => {
    const g = window.__ember.game;
    return { enemies: g.enemies.length, score: g.score, lives: g.lives, state: g.state };
  });

  const checks = {
    'ship moved up': mid.y < y0 - 10,
    'ship moved right': mid.x > 30,
    'diagonal direction (up-right = 7)': mid.dir === 7,
    'fire held fires bullets': mid.fireHeld === 1 && mid.bullets > 2,
    'releasing clears controls': after.fireHeld === 0 && !after.padActive,
    'near-miss counts for Special': nearMiss === 1,
    'enemies spawned': state.enemies > 0 || state.score > 0,
    'no script errors': errors.length === 0,
  };
  console.log(`\n[${phone.name}] layout game=${JSON.stringify(L.game)} margins L=${L.leftZone.w.toFixed(0)} R=${L.rightZone.w.toFixed(0)}`);
  console.log(`  state ${JSON.stringify(state)}`);
  for (const [name, ok] of Object.entries(checks)) {
    console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}`);
    if (!ok) failures++;
  }
  if (errors.length) console.log('  errors:', errors);

  // Health and shield: a hit costs a block; a shield soaks up hits.
  const health = await page.evaluate(() => {
    const g = window.__ember.game;
    g.state = 'playing';
    g.player.entering = 0;
    g.health = 5;
    g.hurtPlayer(1);
    const afterHit = g.health;
    g.powerups.collect('shield');
    g.hurtPlayer(3);
    const shielded = g.health;
    g.powerups.collect('repair');
    return { afterHit, shielded, repaired: g.health };
  });
  const hpOk = health.afterHit === 4 && health.shielded === 4 && health.repaired === 5;
  console.log(`  ${hpOk ? 'PASS' : 'FAIL'}  health bar, shield and repair ${JSON.stringify(health)}`);
  if (!hpOk) failures++;

  // Boss supply pods: survival pods give what keeps you alive; weapon pods
  // give special ammo, and their light always matches what's inside.
  const smart = await page.evaluate(() => {
    const g = window.__ember.game;
    const light = () => g.pickupInfo('weapon').name;
    g.powerups.reset();
    g.weapons.reset();
    g.health = 2;
    const low = g.smartSupply();
    const lowWeapon = [g.weaponSupply(), light()];
    g.health = 5;
    const noShield = g.smartSupply();
    const weapon = [g.weaponSupply(), light()];
    g.powerups.collect('shield');
    const shielded = g.smartSupply();
    g.weapons.kind = 'bomb';
    g.weapons.ammo = 1;
    const topUp = [g.weaponSupply(), light()];
    g.weapons.ammo = 5;
    const full = [g.weaponSupply(), light()];
    g.weapons.reset();
    g.powerups.reset();
    g.health = 5;
    return { low, lowWeapon, noShield, weapon, shielded, topUp, full };
  });
  const same = (a, b) => a.join() === b.join();
  const smartOk = smart.low === 'repair' && same(smart.lowWeapon, ['repair', 'REPAIR']) &&
    smart.noShield === 'shield' && same(smart.weapon, ['laser', 'LASER']) &&
    ['rapid', 'spread'].includes(smart.shielded) && same(smart.topUp, ['ammo', 'AMMO']) &&
    same(smart.full, ['rapid', 'RAPID FIRE']);
  console.log(`  ${smartOk ? 'PASS' : 'FAIL'}  smart supply choices ${JSON.stringify(smart)}`);
  if (!smartOk) failures++;

  // Rockjaw's rock fragments: gentle, flying away from the ship's path; spat
  // rocks warn before splitting into 2 slower pieces.
  const rocks = await page.evaluate(() => {
    const g = window.__ember.game;
    g.enemies = [];
    g.enemyShots = [];
    const big = g.spawnEnemy('rockBig', 120, 60, { vx: -50, vy: 0, byBoss: true });
    g.killEnemy(big);
    const shards = g.enemies.filter((e) => e.type === 'rockShard');
    const start = shards.map((s) => ({ vx: Math.round(s.vx), vy: Math.round(Math.abs(s.vy)) }));
    const spit = g.spawnEnemy('rockSpit', 150, 60, { vx: -40, vy: 0, splitAt: 0.1 });
    const step = () => g.moveWorld(1 / 60);
    for (let i = 0; i < 12; i++) step(); // 0.2s: cracking, not yet burst
    const warned = !spit.dead && g.enemyShots.length === 0;
    for (let i = 0; i < 30; i++) step(); // past the 0.5s warning
    const gravel = g.enemyShots.map((s) => Math.round(Math.hypot(s.vx, s.vy)));
    g.enemies = [];
    g.enemyShots = [];
    return {
      shards: shards.length,
      ram: shards.map((s) => s.T.ram),
      vy: start.map((s) => s.vy),
      vx: start.map((s) => s.vx),
      warned,
      gravel,
    };
  });
  const rocksOk = rocks.shards === 2 && rocks.ram.every((r) => r === 1) && rocks.vy.every((v) => v >= 40) &&
    rocks.vx.every((v) => Math.abs(v) < 30) && rocks.warned && rocks.gravel.length === 2 && rocks.gravel.every((v) => v <= 72);
  console.log(`  ${rocksOk ? 'PASS' : 'FAIL'}  gentler rock fragments ${JSON.stringify(rocks)}`);
  if (!rocksOk) failures++;

  // Level rocks are deadlier: big rocks burst into 3 shards in all directions
  // (some towards the ship), small rocks crack into 2 pebbles.
  const lvlRocks = await page.evaluate(() => {
    const g = window.__ember.game;
    g.enemies = [];
    g.enemyShots = [];
    g.killEnemy(g.spawnEnemy('rockBig', 120, 60, { vx: -30, vy: 0 }));
    const shards = g.enemies.filter((e) => e.type === 'rockShard').map((s) => Math.round(s.vx));
    g.enemies = [];
    g.killEnemy(g.spawnEnemy('rockSmall', 120, 60, { vx: -30, vy: 0 }));
    const pebbles = g.enemyShots.filter((s) => s.kind === 'gravel').length;
    g.enemies = [];
    g.enemyShots = [];
    return { shards, pebbles };
  });
  const lvlOk = lvlRocks.shards.length === 3 && lvlRocks.shards.some((v) => v < -20) && lvlRocks.pebbles === 2;
  console.log(`  ${lvlOk ? 'PASS' : 'FAIL'}  level rocks burst outwards ${JSON.stringify(lvlRocks)}`);
  if (!lvlOk) failures++;

  // New shooters: a sniper shows its aim line then fires a fast shot; a
  // spinner fires an 8-way star.
  const shooters = await page.evaluate(() => {
    const g = window.__ember.game;
    g.enemies = [];
    g.enemyShots = [];
    const sn = g.spawnEnemy('sniper', 180, 40, { targetX: 186 });
    let aimed = false;
    for (let i = 0; i < 240 && !g.enemyShots.length; i++) {
      g.moveWorld(1 / 120);
      if (sn.aimLine > 0) aimed = true;
    }
    const fast = g.enemyShots.filter((s) => s.kind === 'fast').length;
    g.enemies = [];
    g.enemyShots = [];
    g.spawnEnemy('spinner', 180, 60, { targetX: 140 });
    let star = 0;
    for (let i = 0; i < 360 && !star; i++) {
      g.moveWorld(1 / 120);
      star = g.enemyShots.length;
    }
    g.enemies = [];
    g.enemyShots = [];
    return { aimed, fast, star };
  });
  const shootOk = shooters.aimed && shooters.fast === 1 && shooters.star === 8;
  console.log(`  ${shootOk ? 'PASS' : 'FAIL'}  sniper aims then fires; spinner star burst ${JSON.stringify(shooters)}`);
  if (!shootOk) failures++;

  // v0.7.0: pods only fire when facing you; machines explode without blood,
  // weavers bleed lightly; rocks carry real loot.
  const v7 = await page.evaluate(() => {
    const g = window.__ember.game;
    const step = (n) => { for (let i = 0; i < n; i++) g.moveWorld(1 / 120); };
    const clear = () => { g.enemies = []; g.enemyShots = []; g.pickups = []; };
    g.player.x = 60; g.player.y = 60;
    clear();
    g.spawnEnemy('drifter', 20, 60, { speed: -64, flip: true, shooter: true });
    step(120);
    const behind = g.enemyShots.length;
    clear();
    g.spawnEnemy('drifter', 40, 40, { shooter: true });
    step(120);
    const passed = g.enemyShots.length;
    clear();
    g.spawnEnemy('drifter', 120, 20, { speed: 22, vy: 62, shooter: true });
    step(60);
    const dive = g.enemyShots.length;
    clear();
    g.gore.reset();
    g.killEnemy(g.spawnEnemy('gunner', 120, 60));
    const gunner = { blood: g.gore.drops.length, fire: g.blasts.fires.length };
    g.gore.reset();
    g.killEnemy(g.spawnEnemy('weaver', 120, 60));
    step(240);
    const weaver = { stains: g.gore.splats.length };
    g.gore.reset();
    g.killEnemy(g.spawnEnemy('weaver', 120, 60));
    weaver.blood = g.gore.drops.length;
    clear();
    g.health = 5;
    g.weapons.kind = 'laser';
    g.weapons.ammo = 1;
    let drops = 0;
    const kinds = new Set();
    for (let i = 0; i < 600; i++) {
      g.pickups = [];
      g.killEnemy(g.spawnEnemy('rockBig', 120, 60));
      if (g.pickups.length) { drops++; kinds.add(g.pickups[0].kind); }
      g.enemies = [];
    }
    g.enemyShots = [];
    g.pickups = [];
    // Small rocks never drop anything; at full health no Repair drops.
    let small = 0;
    for (let i = 0; i < 300; i++) {
      g.killEnemy(g.spawnEnemy('rockSmall', 120, 60));
      small += g.pickups.length;
      g.pickups = [];
      g.enemies = [];
    }
    g.enemyShots = [];
    // When hurt: small rocks still drop nothing, and Repair drops again.
    g.health = 2;
    let hurtRepair = 0;
    for (let i = 0; i < 300; i++) {
      g.killEnemy(g.spawnEnemy('rockSmall', 120, 60));
      small += g.pickups.length;
      g.pickups = [];
      g.killEnemy(g.spawnEnemy('rockBig', 120, 60));
      if (g.pickups.some((pk) => pk.kind === 'repair')) hurtRepair++;
      g.pickups = [];
      g.enemies = [];
    }
    g.enemyShots = [];
    g.health = 5;
    // Rock ammo is decided when collected: it tops up what you carry then.
    g.weapons.kind = 'bomb';
    g.weapons.ammo = 1;
    g.collectPickup('ammo');
    const ammo = { kind: g.weapons.kind, n: g.weapons.ammo };
    // A pod that turns away loses its wind-up, so the next shot gets the
    // full warning blink.
    g.player.x = 60;
    const pod = g.spawnEnemy('drifter', 100, 60, { speed: 0.01, shooter: true });
    for (let i = 0; i < 36; i++) g.moveWorld(1 / 120);
    g.player.x = 140;
    g.moveWorld(1 / 120);
    const aimReset = pod.aim === 0 && !pod.fired;
    g.enemies = [];
    return { behind, passed, dive, gunner, weaver, rockRate: +(drops / 600).toFixed(2), kinds: [...kinds], ammo, aimReset, small, hurtRepair };
  });
  const v7ok = v7.behind === 0 && v7.passed === 0 && v7.dive === 1 && v7.gunner.blood === 0 && v7.gunner.fire > 0 &&
    v7.weaver.blood > 0 && v7.weaver.blood <= 9 && v7.weaver.stains === 0 && v7.rockRate > 0.28 && v7.rockRate < 0.42 && v7.small === 0 && !v7.kinds.includes('repair') && v7.hurtRepair > 40 &&
    v7.kinds.includes('ammo') && !v7.kinds.some((k) => ['bomb', 'rockets', 'laser'].includes(k)) &&
    v7.ammo.kind === 'bomb' && v7.ammo.n === 4 && v7.aimReset;
  console.log(`  ${v7ok ? 'PASS' : 'FAIL'}  pods face you, blasts not blood, rock loot ${JSON.stringify(v7)}`);
  if (!v7ok) failures++;

  // Stage bonus: both items reach the ship even if the boss's mouth is off
  // the left edge of the screen (right after a charge).
  const bonus = await page.evaluate(() => {
    const g = window.__ember.game;
    g.enemies = [];
    g.pickups = [];
    g.health = 3;
    g.weapons.kind = 'laser';
    g.weapons.ammo = 1;
    g.player.x = 60;
    g.player.y = 60;
    g.player.invuln = 99;
    const got = [];
    const collect = g.collectPickup.bind(g);
    g.collectPickup = (k) => { got.push(k); collect(k); };
    const fake = { x: -40, y: 50, w: 40, h: 40, T: { aimPoint: () => ({ x: -2, y: 70 }) } };
    g.stageBonus(fake, 2);
    for (let i = 0; i < 360 && got.length < 2; i++) {
      g.moveWorld(1 / 120);
      g.collide();
    }
    g.collectPickup = collect;
    const left = g.pickups.filter((pk) => !pk.taken).length;
    g.pickups = [];
    g.weapons.reset();
    g.health = 5;
    return { got, left };
  });
  const bonusOk = bonus.got.length === 2 && bonus.got.includes('repair') && bonus.got.includes('ammo') && bonus.left === 0;
  console.log(`  ${bonusOk ? 'PASS' : 'FAIL'}  stage bonus reaches the ship from off-screen ${JSON.stringify(bonus)}`);
  if (!bonusOk) failures++;

  // Clean-up rules: Rockjaw's inhale only kills while pulling; plain pods
  // never drop loot (even when you're hurt); weavers blink before spitting;
  // a seeker that gets too close stops its warning blink.
  const rules = await page.evaluate(() => {
    const g = window.__ember.game;
    g.enemies = [];
    g.pickups = [];
    const RJ = (() => { const e = g.spawnEnemy('rockjaw', 300, 40); g.enemies = []; g.boss = null; return e.T; })();
    const afterSnap = RJ.contactDamage({ attack: { name: 'inhale', pulling: false } });
    const pulling = RJ.contactDamage({ attack: { name: 'inhale', pulling: true } });
    g.health = 2;
    let podDrops = 0;
    for (let i = 0; i < 300; i++) {
      g.killEnemy(g.spawnEnemy('drifter', 120, 60));
      podDrops += g.pickups.length;
      g.pickups = [];
      g.enemies = [];
    }
    g.health = 5;
    g.player.x = 20;
    g.player.y = 60;
    const w = g.spawnEnemy('weaver', 150, 60);
    w.spitAt = 0.01;
    let blinked = false;
    let shotAt = -1;
    for (let i = 0; i < 120 && shotAt < 0; i++) {
      g.moveWorld(1 / 120);
      if (w.charge) blinked = true;
      if (g.enemyShots.length) shotAt = i;
    }
    g.enemies = [];
    g.enemyShots = [];
    const s = g.spawnEnemy('seeker', 120, 60);
    g.player.x = 50;
    for (let i = 0; i < 12; i++) g.moveWorld(1 / 120);
    g.player.x = s.x - 20; // suddenly too close
    g.moveWorld(1 / 120);
    const seekerStopped = s.charge === 0 && !s.fired;
    g.enemies = [];
    g.enemyShots = [];
    return { afterSnap, pulling, podDrops, weaverBlinkFirst: blinked && shotAt > 30, seekerStopped };
  });
  const rulesOk = rules.afterSnap === 2 && rules.pulling === 5 && rules.podDrops === 0 &&
    rules.weaverBlinkFirst && rules.seekerStopped;
  console.log(`  ${rulesOk ? 'PASS' : 'FAIL'}  clean-up rules ${JSON.stringify(rules)}`);
  if (!rulesOk) failures++;

  // A boss never starts an attack while its bubble is up (e.g. gloating
  // after a kill), and when it floats high the bubble goes below it, not
  // into the space between ship and boss.
  const talk = await page.evaluate(() => {
    const g = window.__ember.game;
    g.enemies = [];
    g.enemyShots = [];
    const e = g.spawnEnemy('rockjaw', 0, 0);
    Object.assign(e, { mode: 'fight', entered: true, attack: null, queued: null, idle: 0, timer: 0 });
    e.x = 130;
    e.y = 50 - e.h / 2;
    g.say(e, 'PICKING YOU OUT OF MY TEETH');
    g.speech.draw(document.createElement('canvas').getContext('2d'), (v) => v, g.voicePointOf);
    const spot = g.speech.bubble.spot;
    let attackedWhileTalking = false;
    for (let i = 0; i < 400 && g.isSpeaking(e); i++) {
      e.T.update(e, 1 / 120, g);
      g.speech.update(1 / 120);
      if (e.attack) attackedWhileTalking = true;
    }
    let attackedAfter = false;
    const stillTalking = g.isSpeaking(e);
    for (let i = 0; i < 240 && !attackedAfter; i++) {
      e.T.update(e, 1 / 120, g);
      g.speech.update(1 / 120);
      if (e.attack) attackedAfter = true;
    }
    g.enemies = [];
    g.enemyShots = [];
    g.boss = null;
    g.speech.reset();
    return { spot, attackedWhileTalking, attackedAfter, stillTalking };
  });
  const talkOk = (talk.spot === 0 || talk.spot === 1) && !talk.attackedWhileTalking && talk.attackedAfter && !talk.stillTalking;
  console.log(`  ${talkOk ? 'PASS' : 'FAIL'}  boss holds attacks while talking; bubble stays out of the way ${JSON.stringify(talk)}`);
  if (!talkOk) failures++;

  // Portrait: should ask to rotate. (Newer test browsers won't resize a
  // window that's full screen, which a tap on the game asks for: leave it.)
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {});
  await page.waitForTimeout(100);
  await page.setViewportSize({ width: phone.height, height: phone.width });
  await page.waitForTimeout(400);
  const rotateShown = await page.evaluate(() => !document.getElementById('rotate').hidden);
  console.log(`  ${rotateShown ? 'PASS' : 'FAIL'}  portrait shows "turn sideways"`);
  if (!rotateShown) failures++;
  await page.screenshot({ path: `${out}/${phone.name}-4-portrait.png` });
  await context.close();
}

// Menus and saving (v0.25.0), played with real taps: options are saved,
// the pause button pauses, a game over offers to save a high score (a name
// typed on the game's keyboard) and to continue the level from score 0
// (from the boss, if you got that far),
// clearing a level is remembered, practice goes back to the level list,
// and after the last level comes "to be continued", then the table.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base);
  await page.waitForTimeout(500);
  const L = await page.evaluate(() => window.__ember.layout);
  // Tap a button by its name, wherever the menu puts it.
  const tapId = async (id, wait = 250) => {
    const b = await page.evaluate((id) => window.__ember.menu.buttons().find((x) => x.id === id), id);
    await page.touchscreen.tap(L.game.x + (b.x + b.w / 2) * L.scale, L.game.y + (b.y + b.h / 2) * L.scale);
    await page.waitForTimeout(wait);
  };
  const tap = async (gx, gy, wait = 250) => {
    await page.touchscreen.tap(L.game.x + gx * L.scale, L.game.y + gy * L.scale);
    await page.waitForTimeout(wait);
  };
  const st = () => page.evaluate(() => ({ mode: window.__ember.mode, screen: window.__ember.menu.screen, level: window.__ember.game.level.number, practice: !!window.__ember.game.practice, score: window.__ember.game.score }));
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('emberDrift.save.v1') || 'null'));
  const r = {};
  // A fresh phone: Play, and no Continue yet.
  r.splash = (await page.evaluate(() => window.__ember.menu.screen));
  await tap(104, 72, 400); // the opening screen: tap anywhere
  r.fresh = (await page.evaluate(() => window.__ember.menu.buttons().map((b) => b.id))).join();
  await tapId('options');
  await tapId('blood'); // Blood: off
  await tapId('music+'); // Music: up
  r.options = (await saved()).settings;
  await tap(104, 131); // Back
  await tapId('play');
  r.play = await st();
  await page.waitForTimeout(400);
  const pr = { x: L.rightZone.x + L.rightZone.w - 29, y: L.rightZone.y + 29 };
  await page.touchscreen.tap(pr.x, pr.y);
  await page.waitForTimeout(250);
  r.paused = await st();
  const t0 = await page.evaluate(() => window.__ember.game.time);
  await page.waitForTimeout(300);
  r.frozenWhilePaused = (await page.evaluate(() => window.__ember.game.time)) === t0;
  await tap(104, 45); // Resume
  r.resumed = (await st()).mode;
  // Lose the last life with a score: Game Over, then save it.
  await page.evaluate(() => {
    const g = window.__ember.game;
    g.score = 4321; g.lives = 1; g.health = 1; g.player.invuln = 0; g.player.entering = 0;
    g.hurtPlayer(5);
  });
  await page.waitForTimeout(3200);
  r.over = await st();
  await tap(104, 95); // Save my score
  r.entry = (await st()).screen;
  for (const [i, j] of [[0, 0], [1, 0], [2, 0]]) await tap(21 + i * 24 + 11, 62 + j * 15 + 6); // A B C
  await tap(104, 133); // OK
  r.table = (await saved()).scores;
  await tap(104, 95); // Continue
  r.continued = await st();
  // Lose at the boss: Continue starts at the boss (the boss checkpoint).
  await page.evaluate(() => { const g = window.__ember.game; g.runner.skipTo(g.runner.endsAt - 0.5); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const g = window.__ember.game;
    g.lives = 1; g.health = 1; g.player.invuln = 0; g.player.entering = 0;
    g.hurtPlayer(5);
  });
  await page.waitForTimeout(3200);
  r.bossOver = await page.evaluate(() => window.__ember.menu.buttons().map((b) => b.sub).join());
  await tap(104, 95); // Continue
  r.checkpoint = await page.evaluate(() => { const g = window.__ember.game; return { nearEnd: g.runner.t >= g.runner.endsAt - 1, score: g.score, lives: g.lives, weapon: g.weapons.kind }; });
  await page.evaluate(() => { const g = window.__ember.game; g.startAt = 0; g.reset(); });
  // Clear level 1: level 2 is remembered.
  await page.evaluate(() => window.__ember.game.levelClear());
  await page.waitForTimeout(3600);
  await tap(104, 72);
  r.next = await st();
  r.reached = (await saved()).reached;
  // The last level: "to be continued", the name, then the table.
  await page.evaluate(() => { const g = window.__ember.game; g.levelIndex = 3; g.reset({ score: 99999, lives: 2 }); g.levelClear(); }); // (level 4, the White Front)
  await page.waitForTimeout(3600);
  await tap(104, 72);
  r.end = (await st()).screen;
  await page.waitForTimeout(2300);
  await tap(104, 128); // Continue
  r.endEntry = (await st()).screen;
  await tap(104, 133); // OK (the last name is offered again)
  r.endTable = { screen: (await st()).screen, top: (await saved()).scores[0] };
  await tap(104, 131); // Back
  r.title = (await st()).screen;
  // Practice: level 2 from the level list, and back to the list after it.
  await tapId('levels');
  await tap(100, 54); // level 2
  r.practice = await st();
  await page.evaluate(() => window.__ember.game.levelClear());
  await page.waitForTimeout(3600);
  await tap(104, 72);
  r.afterPractice = await st();
  r.tableAfterPractice = (await saved()).scores.length;
  // Everything is still there after closing and reopening the game.
  await page.reload();
  await page.waitForTimeout(900); // (the opening screen takes taps after 0.4 s of its own, and loading can be slow)
  r.reloadSplash = await page.evaluate(() => window.__ember.menu.screen);
  await tap(104, 72, 400);
  r.reloaded = await page.evaluate(() => ({ buttons: window.__ember.menu.buttons().map((b) => b.id).join(), blood: !document.hidden && JSON.parse(localStorage.getItem('emberDrift.save.v1')).settings.blood }));
  const ok = r.splash === 'splash' && r.reloadSplash === 'splash' && r.fresh === 'play,levels,scores,options,help' && r.options.blood === false && r.options.music === 5 &&
    r.play.mode === 'play' && r.play.level === 1 && r.paused.mode === 'paused' && r.paused.screen === 'pause' && r.frozenWhilePaused &&
    r.resumed === 'play' && r.over.screen === 'gameover' && r.entry === 'entry' &&
    r.table.length === 1 && r.table[0].name === 'ABC' && r.table[0].score === 4321 &&
    r.continued.mode === 'play' && r.continued.score === 0 && r.continued.level === 1 &&
    r.bossOver.includes('BOSS  SCORE FROM 0') && r.checkpoint.nearEnd && r.checkpoint.score === 0 && r.checkpoint.lives === 3 && !r.checkpoint.weapon &&
    r.next.level === 2 && r.next.mode === 'play' && r.reached === 2 &&
    r.end === 'end' && r.endEntry === 'entry' && r.endTable.screen === 'scores' && r.endTable.top.name === 'ABC' && r.endTable.top.score > 99999 &&
    r.title === 'title' && r.practice.practice && r.practice.level === 2 && r.afterPractice.screen === 'levels' && r.tableAfterPractice === 2 &&
    r.reloaded.buttons.startsWith('play,new,') && r.reloaded.blood === false && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  menus: options saved, pause button, game over -> save score -> continue, boss checkpoint, level reached remembered, practice, "to be continued", kept after reopening ${ok ? '' : JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Smooth changes between screens in the new look (v0.67.0), stepped a frame
// at a time: nothing cuts (no single frame does more than 45% of a change), a
// button on the new screen works while it's still coming in, a level's clock
// waits for the menu to go, and every change ends. Today's look has none.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 } });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript(() => {
    localStorage.setItem('emberDrift.save.v1', JSON.stringify({ reached: 4, cleared: 3 }));
    const raf = window.requestAnimationFrame.bind(window);
    let q = [];
    let now = 0;
    window.requestAnimationFrame = (f) => (window.__hand ? q.push(f) : raf(() => (window.__hand ? q.push(f) : f(performance.now()))));
    window.__tick = (n = 1) => {
      for (let i = 0; i < n; i++) {
        now = Math.max(now, performance.now()) + 16.7;
        const g = q;
        q = [];
        g.forEach((f) => f(now));
      }
    };
  });
  const out = {};
  for (const look of ['&look=4', '']) {
    await page.goto(base + '?safe=0' + look);
    await page.waitForTimeout(900);
    await page.evaluate(() => { window.__hand = true; });
    await page.waitForTimeout(100);
    out[look ? 'fresh' : 'today'] = await page.evaluate(async () => {
      const { change } = await import('/js/change.js' + new URL(document.querySelector('script[type=module]').src).search);
      const { isNew } = await import('/js/look.js' + new URL(document.querySelector('script[type=module]').src).search);
      const E = window.__ember;
      const m = E.menu;
      const cv = document.getElementById('screen');
      const small = document.createElement('canvas');
      small.width = 96;
      small.height = 44;
      const c = small.getContext('2d', { willReadFrequently: true });
      const see = () => { c.drawImage(cv, 0, 0, 96, 44); return c.getImageData(0, 0, 96, 44).data; };
      const far = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return d / a.length; };
      const bad = [];
      let ran = 0;
      const go = (name, act, most = 0.45) => {
        __tick(60);
        const views = [see()];
        act();
        for (let i = 0; i < 60; i++) { __tick(); if (change.on) ran++; views.push(see()); }
        const whole = Math.max(...views.map((v) => far(views[0], v)));
        const steps = views.slice(1).map((v, i) => far(views[i], v));
        if (Math.max(...steps) > whole * most) bad.push(`${name} cuts (${Math.max(...steps).toFixed(1)} of ${whole.toFixed(1)} at frame ${steps.indexOf(Math.max(...steps))})`);
        if (change.on) bad.push(`${name} never ends`);
      };
      const press = (id) => m.buttons().find((b) => b.id === id).act();
      m.t = 1;
      go('to the main menu', () => m.open('title'));
      for (const s of ['levels', 'scores', 'options', 'help']) { go(s, () => press(s)); go('back from ' + s, () => press('back')); }
      // (a second tap while the screen is still coming in)
      press('levels');
      __tick(3);
      const b = m.buttons().find((x) => x.id === 'back');
      m.down(b.x + b.w / 2, b.y + b.h / 2);
      m.up(b.x + b.w / 2, b.y + b.h / 2);
      if (m.screen !== 'title') bad.push('a quick tap is lost');
      __tick(60);
      // (the new look: mission 1's briefing first)
      go('to the briefing', () => press('new'));
      if (isNew() !== (m.screen === 'talk')) bad.push('the briefing: ' + m.screen);
      if (m.screen === 'talk') press('skip');
      __tick(9);
      if (isNew() && E.game.time > 0.05) bad.push(`the level started behind the menu (${E.game.time.toFixed(2)} s)`);
      __tick(60);
      if (E.game.time < 0.5) bad.push('the level never started');
      __tick(200);
      go('pause', () => window.dispatchEvent(new Event('blur')));
      go('options from pause', () => press('options'));
      go('back to pause', () => press('back'));
      go('resume', () => press('resume'), 0.6);
      go('pause again', () => window.dispatchEvent(new Event('blur')));
      go('quit', () => press('quit'));
      go('into a level', () => press('play'));
      return { bad, ran };
    });
    await page.evaluate(() => { window.__hand = false; });
  }
  const ok = !out.fresh.bad.length && out.fresh.ran > 100 && out.today.ran === 0 && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  smooth changes between screens in the new look ${ok ? '' : JSON.stringify(out)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// The painted screens (v0.66.0): each look loads its own two paintings (one
// that didn't load would quietly show the old badge instead), and the parked
// ship's nose is clear of the main menu's buttons on phones.
{
  const errs = [];
  const bad = [];
  for (const [look, w, h, safe, title, menu] of [
    ['', 915, 412, 0, 'title-cover.jpg', 'menu-cover.jpg'],
    ['&look=4', 915, 412, 0, 'title-cover2.jpg', 'menu-cover2.jpg'],
    ['&look=4', 874, 402, 62, 'title-cover2.jpg', 'menu-cover2.jpg'],
  ]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    const got = [];
    page.on('response', (r) => { const m = /img\/((title|menu)-cover\w*\.jpg)/.exec(r.url()); if (m && r.ok()) got.push(m[1]); });
    await page.goto(base + `?safe=${safe}${look}`);
    await page.waitForTimeout(900);
    const r = await page.evaluate(async () => {
      const { cover } = await import('/js/titleart.js' + new URL(document.querySelector('script[type=module]').src).search);
      const m = window.__ember.menu;
      const ready = [cover.canvas?.width, cover.menu?.width];
      m.open('title');
      await new Promise((ok) => setTimeout(ok, 300));
      const L = window.__ember.layout;
      const left = Math.min(...m.buttons().map((b) => L.game.x + b.x * L.scale)) * devicePixelRatio;
      return { ready, gap: left - (cover.at.x + 892 * cover.at.s) };
    });
    if (got.sort().join() !== [menu, title].sort().join()) bad.push(`${look || 'today'} loaded ${got}`);
    if (r.ready.join() !== '1672,1672') bad.push(`${look || 'today'} not ready ${r.ready}`);
    if (look && r.gap < 20) bad.push(`${w} ship under the buttons ${r.gap.toFixed()}`);
    await context.close();
  }
  const ok = !bad.length && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  paintings: each look loads its own, the parked ship clear of the buttons ${bad.join('; ')} ${errs.join(' ')}`);
  if (!ok) failures++;
}

// The story (v0.68.0, the new look): the briefing before mission 1, the calls
// while you fly, Rockjaw waiting for the joke, the talk afterwards. With real
// taps on a phone, then a whole level stepped with the radio on and off.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  const bad = [];
  const check = (ok, what) => ok || bad.push(what);
  await page.goto(base + '?look=4');
  await page.waitForTimeout(700);
  const st = () => page.evaluate(() => { const E = window.__ember; const t = E.menu.info.talk; return { mode: E.mode, screen: E.menu.screen, i: t ? t.i : -1, all: t ? t.typed === t.full : false, level: E.game.level.number, score: E.game.score, told: JSON.parse(localStorage.getItem('emberDrift.save.v1') || '{}').told || [] }; });
  const open = (id) => page.evaluate((id) => { const m = window.__ember.menu; m.open('title'); m.t = 1; m.buttons().find((b) => b.id === id).act(); }, id);
  const middle = async () => { await page.touchscreen.tap(457, 206); await page.waitForTimeout(60); };
  // Play: the briefing first, a tap for the rest of a line, another for the next.
  await open('play');
  check((await st()).screen === 'talk', 'no briefing');
  await page.waitForFunction(() => window.__ember.menu.info.talk.typed > 3 && window.__ember.menu.t > 0.35);
  await middle();
  let s = await st();
  check(s.i === 0 && s.all, 'a tap does not finish the line ' + JSON.stringify(s));
  await middle();
  check((await st()).i === 1, 'a tap does not go on');
  for (let i = 0; i < 40 && (await st()).mode === 'menu'; i++) await middle();
  s = await st();
  check(s.mode === 'play' && s.level === 1 && s.told.includes(1), 'the briefing does not end in the level ' + JSON.stringify(s));
  // Seen once: Continue goes straight in; New Game tells it again, and SKIP leaves.
  await page.evaluate(() => { window.dispatchEvent(new Event('blur')); });
  await open('play');
  check((await st()).mode === 'play', 'the briefing is told twice');
  await page.evaluate(async () => { window.dispatchEvent(new Event('blur')); const { save } = await import('/js/save.js' + new URL(document.querySelector('script[type=module]').src).search); save.reached = 2; });
  await open('new');
  await page.waitForTimeout(450);
  const skip = await page.evaluate(() => { const b = window.__ember.menu.buttons().find((x) => x.id === 'skip'); const L = window.__ember.layout; return [L.game.x + (b.x + b.w * 0.9) * L.scale, L.game.y + (b.y + b.h * 0.9) * L.scale]; });
  check((await st()).screen === 'talk', 'New Game tells nothing');
  await page.touchscreen.tap(...skip);
  await page.waitForTimeout(60);
  check((await st()).mode === 'play', 'SKIP does not skip');
  // The words: every letter in the font, every line fits, every face there.
  const words = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { STORY, CAST, MOODS } = await import('/js/story.js' + v);
    const { textWidth, GLYPH_CHARS } = await import('/js/font.js' + v);
    const { face, loadFaces } = await import('/js/faces.js' + v);
    await loadFaces();
    const wrong = [];
    const w = window.__ember.menu.view.R - window.__ember.menu.view.L;
    let n = 0;
    const look = (list, radio) => { for (const [who, mood, a, b = '', o = {}] of list) {
      n++;
      if (!who || (who !== 'hum' && !CAST[who])) wrong.push('who is ' + who);
      for (const q of [mood, o.me || 'calm', o.them || 'calm']) if (!MOODS.includes(q)) wrong.push('mood ' + q);
      if (who !== 'hum' && !face(who, mood)) wrong.push('no picture of ' + who);
      for (const t of [a, b]) {
        for (const ch of t) if (ch !== ' ' && !GLYPH_CHARS.includes(ch)) wrong.push(`no letter ${ch} (${t})`);
        if (t && radio && 191 / textWidth(t, 1) < 0.82) wrong.push('too long for the radio: ' + t);
        if (t && !radio && (w - 54) / textWidth(t, 1) < 1.05) wrong.push('too long: ' + t);
      }
    } };
    for (const m of Object.values(STORY)) { look(m.brief); look(m.after); m.radio.forEach((c) => look(c.lines, true)); look(m.boss.arrive, true); look(m.boss.taunt, true); }
    return { wrong, n };
  });
  bad.push(...words.wrong);
  // A whole level, stepped with the same dice, radio on and off: the same game,
  // and every call made; then Rockjaw hangs back while they talk, once.
  const run = (on, level, seed = 77) => page.evaluate(async ([on, level, seed]) => {
    const { save } = await import('/js/save.js' + new URL(document.querySelector('script[type=module]').src).search);
    save.settings.radio = on;
    const E = window.__ember;
    const g = E.game;
    E.frozen = true;
    let s = seed;
    g.rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    g.gore.rand = g.blasts.rand = g.rand;
    E.play(level);
    let sum = 0;
    let lines = 0;
    let last = null;
    let hit = 0;
    let wait = null;
    const cv = document.createElement('canvas').getContext('2d');
    const go = () => {
      const p = g.player;
      g.lives = 3;
      if (g.health < 3) g.health = 5;
      let t = null;
      for (const e of g.enemies) if (e.x - p.x > 20 && e.x < 208 && !e.T.boss && (!t || e.x < t.x)) t = e;
      const d = t ? t.y + t.h / 2 - p.y - 5 : 0;
      g.update(1 / 120, { dx: 0, dy: Math.abs(d) > 3 ? Math.sign(d) : 0, fire: true, special: false, tap: false });
      if (g.radio.line !== last && (last = g.radio.line)) { lines++; g.radio.draw(cv); g.radio.drawFace(cv, 56); }
      if (g.radio.line && g.speech.bubble) hit++; // (never both at once)
    };
    for (let i = 0; i < 240 * 120; i++) {
      go();
      const b = g.boss;
      if (!b) sum = (sum * 31 + Math.round(p10(g.player.y)) + g.score + g.enemies.length * 7 + g.enemyShots.length) >>> 0;
      else if (b.mode === 'taunt') wait = (wait || 0) + 1 / 120;
      else if (b.mode === 'fight') break;
    }
    const first = wait;
    // (Continue from the boss: they don't say it all again)
    g.startAt = 'checkpoint';
    g.reset();
    g.startAt = 0;
    wait = 0;
    for (let i = 0; i < 40 * 120; i++) { go(); if (g.boss && g.boss.mode === 'taunt') wait += 1 / 120; if (g.boss && g.boss.mode === 'fight') break; }
    const fights = g.boss && g.boss.mode === 'fight';
    E.frozen = false;
    save.settings.radio = true;
    return { sum, lines, hit, first, again: wait, fights };
    function p10(v) { return v * 100; }
  }, [on, level, seed]);
  // (how many lines while you fly, and how long the boss waits for them)
  for (const [level, lines, least, most] of [[1, 15, 5, 9.5], [2, 13, 2.5, 6]]) {
    const a = await run(true, level);
    const b = await run(false, level);
    check(a.sum === b.sum, `level ${level} plays differently with the radio on`);
    check(a.lines === lines && b.lines === 0, `level ${level}: lines said ${a.lines}, ${b.lines}`);
    check(a.hit === 0, `level ${level}: the radio talks over a speech bubble`);
    check(a.first > b.first + least && a.first < b.first + most && Math.abs(a.again - b.again) < 0.3 && a.fights, `level ${level}: the boss waits ${a.first} / ${b.first}, again ${a.again} / ${b.again}`);
  }
  // Clearing it: the talk in the hangar, then level 2 with everything you had.
  await page.evaluate(() => { const E = window.__ember; const g = E.game; g.enemies = []; g.boss = null; g.score = 4321; g.lives = 2; g.state = 'clear'; g.stateTimer = 4; g.practice = false; g.levelIndex = 0; g.onLevelDone(); });
  await page.waitForTimeout(500);
  check((await st()).screen === 'talk', 'no talk afterwards');
  const head = () => page.evaluate(() => (window.__ember.menu.screen === 'talk' ? window.__ember.menu.info.talk.heading[0] : ''));
  for (let i = 0; i < 40 && (await head()) === 'MISSION 1'; i++) await middle();
  s = await st();
  check((await head()) === 'MISSION 2' && s.level === 1, "after mission 1, mission 2's briefing " + JSON.stringify(s));
  for (let i = 0; i < 40 && (await st()).mode === 'menu'; i++) await middle();
  s = await st();
  check(s.mode === 'play' && s.level === 2 && s.score === 4321, 'after the talk ' + JSON.stringify(s));
  // Today's look: straight into the level, nobody on the radio.
  await page.evaluate(() => localStorage.clear());
  await page.goto(base);
  await page.waitForTimeout(500);
  await open('play');
  check((await st()).mode === 'play', "a briefing in today's look");
  const quiet = await page.evaluate(() => { const E = window.__ember; E.frozen = true; for (let i = 0; i < 600; i++) E.game.update(1 / 120, { dx: 0, dy: 0, fire: false, special: false, tap: false }); return !E.game.radio.line; });
  check(quiet, "the radio in today's look");
  const ok = !bad.length && !errs.length && words.n > 25;
  console.log(`${ok ? 'PASS' : 'FAIL'}  the story: briefing, radio, Rockjaw's wait and the talk after (${words.n} lines) ${ok ? '' : JSON.stringify(bad)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}
// The menus in the new look (v0.65.0), on an Android phone, an iPhone and a
// tablet, with real taps: every button is on the screen, clear of the others
// and at least as easy to hit as in today's look; every one does its job; each
// screen is painted once, not every frame, and let go of while you play.
{
  const { errs, out } = { errs: [], out: {} };
  await Promise.all([['android', 915, 412, 0], ['iphone', 874, 402, 62], ['tablet', 1024, 768, 0]].map(async ([name, w, h, safe]) => {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.addInitScript(() => localStorage.getItem('emberDrift.save.v1') || localStorage.setItem('emberDrift.save.v1', JSON.stringify({ reached: 3, cleared: 2 })));
    await page.goto(base + `?look=4&safe=${safe}`);
    await page.waitForTimeout(900);
    const bad = [];
    const check = (ok, what) => ok || bad.push(what);
    const st = () => page.evaluate(() => ({ mode: window.__ember.mode, screen: window.__ember.menu.screen, level: window.__ember.game.level.number, practice: !!window.__ember.game.practice }));
    // Where the buttons are, against the screen, each other and today's sizes.
    const look = (what) => page.evaluate(([what, safe]) => {
      const m = window.__ember.menu;
      const L = window.__ember.layout;
      const B = m.buttons();
      const old = m.list();
      const wrong = [];
      const area = (b, clip) => {
        const q = b.m ?? 3;
        let [x0, y0, x1, y1] = [b.x - q, b.y - q, b.x + b.w + q, b.y + b.h + q];
        if (clip) { x0 = Math.max(x0, -L.game.x / L.scale); y0 = Math.max(y0, -L.game.y / L.scale); }
        return (x1 - x0) * (y1 - y0);
      };
      B.forEach((b, i) => {
        if (b.kind === 'none') return;
        const x = L.game.x + b.x * L.scale;
        const y = L.game.y + b.y * L.scale;
        if (x < safe || y < 0 || x + b.w * L.scale > innerWidth - safe || y + b.h * L.scale > innerHeight) wrong.push(`${what} ${b.id} off screen`);
        for (const o of B.slice(i + 1)) if (b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h) wrong.push(`${what} ${b.id} on ${o.id}`);
        if (b.act && area(b, true) < area(old[i]) * 0.98) wrong.push(`${what} ${b.id} smaller ${area(b, true).toFixed()} < ${area(old[i]).toFixed()}`);
        // (its middle and its corners hit it)
        if (b.act) for (const [u, v] of [[0.5, 0.5], [0.03, 0.06], [0.97, 0.06], [0.03, 0.94], [0.97, 0.94]]) if (m.hit(b.x + b.w * u, b.y + b.h * v)?.id !== b.id) wrong.push(`${what} ${b.id} missed at ${u},${v}`);
      });
      return wrong;
    }, [what, safe]);
    const tap = async (id, wait = 200) => {
      const at = await page.evaluate((id) => {
        const b = window.__ember.menu.buttons().find((x) => x.id === id);
        const L = window.__ember.layout;
        return b && [L.game.x + (b.x + b.w / 2) * L.scale, L.game.y + (b.y + b.h / 2) * L.scale];
      }, id);
      if (!at) return check(false, 'no button ' + id);
      await page.touchscreen.tap(...at);
      await page.waitForTimeout(wait);
    };
    await tap('go', 400);
    check((await st()).screen === 'title', 'title');
    bad.push(...await look('title'));
    for (const id of ['levels', 'scores', 'options', 'help']) {
      await tap(id);
      check((await st()).screen === id, 'opens ' + id);
      bad.push(...await look(id));
      // (painted once: nothing new while it just stands there)
      const made = await page.evaluate(async () => {
        const v = new URL(document.querySelector('script[type=module]').src).search;
        const { pictureWatch } = await import('/js/picture.js' + v);
        // (a screen's picture is wiped before it's painted again)
        const P = (globalThis.OffscreenCanvasRenderingContext2D || CanvasRenderingContext2D).prototype;
        const wipe = P.clearRect;
        let n = 0;
        pictureWatch.made = () => n++;
        P.clearRect = function (...a) { n++; return wipe.apply(this, a); };
        await new Promise((r) => setTimeout(r, 250));
        P.clearRect = wipe;
        pictureWatch.made = null;
        return n;
      });
      check(made === 0, `${id} painted again (${made})`);
      if (id === 'options') {
        const set = () => page.evaluate(() => JSON.parse(localStorage.getItem('emberDrift.save.v1')).settings);
        for (const b of ['music+', 'sound-', 'sound-', 'blood', 'effects', 'vibrate']) await tap(b, 120);
        const s = await set();
        check(s.music === 5 && s.sound === 2 && s.blood === false && s.effects === 'low' && s.vibrate === false, 'options ' + JSON.stringify(s));
        await tap('effects', 120);
      }
      await tap('back');
      check((await st()).screen === 'title', 'back from ' + id);
    }
    // A locked world doesn't start; a reached one does, as practice.
    await tap('levels');
    await tap('lv4');
    check((await st()).screen === 'levels', 'locked world stays shut');
    await tap('lv3', 600);
    let s = await st();
    check(s.mode === 'play' && s.level === 3 && s.practice, 'world 3 starts');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.waitForTimeout(150);
    bad.push(...await look('pause'));
    await tap('options');
    check((await st()).screen === 'options', 'options from pause');
    await tap('back');
    check((await st()).screen === 'pause', 'back to pause');
    await tap('help');
    await tap('back');
    await tap('restart');
    check((await st()).mode === 'play', 'restart');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await tap('resume');
    check((await st()).mode === 'play', 'resume');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await tap('quit', 500);
    check((await st()).screen === 'title', 'quit');
    // Losing with a score: save it under a name, then Continue.
    await tap('new', 500);
    check((await st()).screen === 'talk', 'New Game: the briefing');
    bad.push(...await look('talk'));
    await tap('skip', 400);
    await page.evaluate(() => {
      const g = window.__ember.game;
      g.score = 5000; g.lives = 1; g.health = 1; g.player.invuln = 0; g.player.entering = 0;
      g.hurtPlayer(5);
    });
    await page.waitForFunction(() => window.__ember.menu.screen === 'gameover' && window.__ember.menu.buttons().length, null, { timeout: 15000 });
    bad.push(...await look('gameover'));
    await tap('save');
    bad.push(...await look('entry'));
    for (const k of ['keyZ', 'keyO', 'keyE', 'keyX', 'del']) await tap(k, 90);
    await tap('ok');
    check(await page.evaluate(() => JSON.parse(localStorage.getItem('emberDrift.save.v1')).scores[0]?.name) === 'ZOE', 'name saved');
    bad.push(...await look('gameover, saved'));
    await tap('continue', 400);
    check((await st()).mode === 'play', 'continue');
    out[name] = bad;
    await context.close();
  }));
  const ok = Object.keys(out).length === 3 && Object.values(out).every((b) => !b.length) && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  the menus in the new look (Android, iPhone, tablet: every button placed, big enough and working, painted once) ${ok ? '' : JSON.stringify(out)} ${errs.join(' ')}`);
  if (!ok) failures++;
}

// Saved progress when a new level comes out (v0.31.1): a phone that had
// cleared the last level before the next one existed has the new level
// unlocked; one that hadn't stays where it was.
{
  const r = {};
  for (const [name, old] of [
    ['beatFrostring', { reached: 3, finished: true, scores: [], settings: {} }],
    ['midFrostring', { reached: 3, scores: [], settings: {} }],
    ['beatWhiteFront', { reached: 4, finished: true, cleared: 4, scores: [], settings: {} }],
  ]) {
    const context = await browser.newContext({ viewport: { width: 915, height: 412 } });
    await context.addInitScript((o) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('emberDrift.save.v1', JSON.stringify(o)); sessionStorage.setItem('seeded', '1'); } }, old);
    const page = await context.newPage();
    await page.goto(base);
    await page.waitForTimeout(300);
    const got = await page.evaluate(() => JSON.parse(localStorage.getItem('emberDrift.save.v1')));
    r[name] = { reached: got.reached, finished: !!got.finished };
    await context.close();
  }
  const ok = r.beatFrostring.reached === 4 && !r.beatFrostring.finished && r.midFrostring.reached === 3 && !r.midFrostring.finished &&
    r.beatWhiteFront.reached === 4 && r.beatWhiteFront.finished;
  console.log(`${ok ? 'PASS' : 'FAIL'}  saved progress unlocks a level added since ${JSON.stringify(r)}`);
  if (!ok) failures++;
}

// Home screen and link preview (v0.26.0): the page names its app manifest,
// the manifest opens the game full screen and sideways, and every icon and
// the preview picture exist at the size they claim.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 } });
  const page = await context.newPage();
  await page.goto(base);
  const app = await page.evaluate(async () => {
    const manifest = await (await fetch(document.querySelector('link[rel=manifest]').href)).json();
    const size = (src) => new Promise((done) => {
      const img = new window.Image();
      img.onload = () => done(img.naturalWidth + 'x' + img.naturalHeight);
      img.onerror = () => done('missing');
      img.src = src;
    });
    const icons = [];
    for (const i of manifest.icons) icons.push([i.sizes, await size(i.src)]);
    const og = document.querySelector('meta[property="og:image"]').content;
    return {
      display: manifest.display, orientation: manifest.orientation, icons,
      apple: await size(document.querySelector('link[rel=apple-touch-icon]').href),
      preview: await size(og.replace('https://faisalkhalil495.github.io/retro-space-shooter/', '')),
    };
  });
  const ok = app.display === 'fullscreen' && app.orientation === 'landscape' && app.icons.length >= 2 &&
    app.icons.every(([want, got]) => want === got) && app.apple === '180x180' && app.preview === '1200x630';
  console.log(`${ok ? 'PASS' : 'FAIL'}  home-screen app: manifest, icons and link preview ${JSON.stringify(app)}`);
  if (!ok) failures++;
  await context.close();
}

// The music (v0.29.0): every recorded song is there, decodes, fills its
// loop and isn't silent at the loop's end; the menus play The Outer Belt's
// piece; a level plays its theme, looping after the intro, and has its boss
// song ready in time for the warning, which switches to it.
{
  const sound = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const context = await sound.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base);
  await page.waitForTimeout(400);
  const files = await page.evaluate(async () => {
    const { TRACKS } = await import('/js/tracks.js' + new URL(document.querySelector('script[type=module]').src).search);
    const ac = new AudioContext();
    const res = {};
    for (const [name, T] of Object.entries(TRACKS)) {
      const data = await (await fetch(T.file)).arrayBuffer();
      const b = await ac.decodeAudioData(data);
      const d = b.getChannelData(0);
      const rms = (a, z) => {
        let sum = 0;
        for (let i = Math.floor(a * b.sampleRate); i < Math.floor(z * b.sampleRate); i++) sum += d[i] * d[i];
        return Math.sqrt(sum / ((z - a) * b.sampleRate));
      };
      let first = -1;
      for (let i = 0; i < d.length && first < 0; i++) if (Math.abs(d[i]) > 0.02) first = i;
      const shift = Math.round((first / b.sampleRate - T.hit) * 1000); // ms the decoder moved it
      res[name] = {
        shift,
        ok: Math.abs(shift) <= 3 && T.hit >= T.start && T.hit < T.start + 0.03 && T.loopStart > T.start && T.loopEnd > T.loopStart + 20 && b.duration >= T.loopEnd - 0.01 && b.duration < T.loopEnd + 0.2 &&
          rms(T.loopEnd - 2, T.loopEnd - 0.01) > 0.02 && rms(T.loopStart, T.loopStart + 2) > 0.02,
        secs: Math.round(b.duration),
      };
    }
    return res;
  });
  // The opening screen's tap starts sound; the menus play the title music.
  await page.touchscreen.tap(457, 206);
  const waitFor = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 8000 }).then(() => true, () => false);
  const title = await waitFor(() => window.__ember.music.name === 'title' && window.__ember.music.track === 'belt');
  // Level 2: its theme, then (at the boss warning) the Siege Crawler's.
  await page.evaluate(() => window.__ember.play(2));
  const theme = await waitFor(() => window.__ember.music.track === 'rust' && window.__ember.music.loop);
  const loop = await page.evaluate(async () => {
    const { TRACKS } = await import('/js/tracks.js' + new URL(document.querySelector('script[type=module]').src).search);
    const m = window.__ember.music;
    return Math.abs(m.loopStart - TRACKS.rust.loopStart) < 0.1 && Math.abs(m.loopEnd - TRACKS.rust.loopEnd) < 0.1;
  });
  await page.waitForTimeout(1500); // (time enough for the boss song to load in the background)
  const boss = await page.evaluate(async () => {
    window.__ember.game.startWarning();
    const t = performance.now();
    while (window.__ember.music.track !== 'march' && performance.now() - t < 3000) await new Promise((r) => setTimeout(r, 10));
    return { track: window.__ember.music.track, ms: Math.round(performance.now() - t) };
  });
  // The White Front plays its own theme (v0.32.0).
  const front = await page.evaluate(async () => {
    window.__ember.play(4);
    const t = performance.now();
    while (window.__ember.music.track !== 'front' && performance.now() - t < 5000) await new Promise((r) => setTimeout(r, 20));
    return window.__ember.music.track;
  });
  // ...and at its boss warning, Frostbreaker's song (v0.33.0).
  await page.waitForTimeout(1500);
  const flagship = await page.evaluate(async () => {
    window.__ember.game.startWarning();
    const t = performance.now();
    while (window.__ember.music.track !== 'flagship' && performance.now() - t < 3000) await new Promise((r) => setTimeout(r, 10));
    return { track: window.__ember.music.track, ms: Math.round(performance.now() - t) };
  });
  const ok = Object.keys(files).length === 8 && Object.values(files).every((f) => f.ok) && title && theme && loop &&
    boss.track === 'march' && boss.ms < 150 && front === 'front' && flagship.track === 'flagship' && flagship.ms < 150 && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  music: eight songs, menus, level theme looping, boss song ready, the White Front's own theme and boss song ${JSON.stringify({ files, title, theme, loop, boss, front, flagship, errs })}`);
  if (!ok) failures++;
  await sound.close();
}

// Stage 3A: level flow. "?level=2" starts on level 2; clearing level 1
// carries score, lives and the special into level 2 with full health;
// beating the Siege Crawler clears level 2; after the last level comes the
// "to be continued" screen. A level that ends without a boss clears itself.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=2');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(300);
  const flow = await page.evaluate(async () => {
    window.__ember.frozen = true;
    const g = window.__ember.game;
    const { LEVELS } = await import('/js/levels.js' + new URL(document.querySelector('script[type=module]').src).search);
    const startedOn = g.level.number;
    const idle = { dx: 0, dy: 0, fire: true, special: false, tap: false };
    const tap = { ...idle, tap: true };
    // Jump to level 2's boss (invincible); once the fight is on, finish the
    // Siege Crawler off and the level should clear.
    g.runner.skipTo(g.runner.endsAt - 0.5);
    let t = 0;
    let killed = false;
    while (g.state !== 'clear' && t < 60) {
      g.player.invuln = 1;
      const b = g.boss;
      if (b && b.mode === 'fight' && !killed) {
        killed = true;
        b.hatch = 1;
        b.hp = 1;
        g.damage(b, 5);
      }
      g.update(1 / 120, idle);
      t += 1 / 120;
    }
    const level2Cleared = killed && g.state === 'clear';
    // Tap on: into level 3 (Frostring), with the score carried over.
    const scoreAfter2 = g.score;
    g.stateTimer = 4;
    g.update(1 / 120, tap);
    const toLevel3 = { level: g.level.number, scoreKept: g.score === scoreAfter2 && scoreAfter2 > 0 };
    // After the last level there is: the "to be continued" screen.
    g.levelIndex = LEVELS.length - 1;
    g.reset();
    g.levelClear();
    g.stateTimer = 4;
    g.update(1 / 120, tap);
    const afterLast = { mode: window.__ember.mode, screen: window.__ember.menu.screen };
    // Clear level 1 with some score, 2 lives and 2 laser shots.
    g.levelIndex = 0;
    g.reset();
    g.score = 1234;
    g.lives = 2;
    g.health = 3;
    g.weapons.kind = 'laser';
    g.weapons.ammo = 2;
    g.levelClear();
    const withBonus = g.score;
    g.stateTimer = 4;
    g.update(1 / 120, tap);
    const next = { level: g.level.number, score: g.score, expected: withBonus, lives: g.lives, health: g.health, weapon: g.weapons.kind, ammo: g.weapons.ammo, state: g.state };
    // Dying just after a boss dies must not block the level clear.
    g.levelIndex = 0;
    g.reset();
    g.clearPending = true;
    g.state = 'dying';
    g.stateTimer = 0;
    let t2 = 0;
    while (g.state !== 'clear' && t2 < 5) {
      g.update(1 / 120, idle);
      t2 += 1 / 120;
    }
    const clearAfterRespawn = g.state === 'clear';
    // A level that ends without a boss (an 'end' event) still ends when you
    // start past it. (No real level does this right now, so a stand-in
    // timeline is swapped into level 2 for a moment.)
    g.levelIndex = 1;
    const realEvents = g.level.events;
    g.level.events = [[2, 'row', { n: 3 }], [6, 'end']];
    g.startAt = 10;
    g.reset();
    let t3 = 0;
    while (g.state !== 'clear' && t3 < 15) {
      g.player.invuln = 1;
      g.update(1 / 120, idle);
      t3 += 1 / 120;
    }
    const skippedEndStillEnds = g.state === 'clear';
    g.level.events = realEvents;
    g.startAt = 0;
    return {
      clearAfterRespawn, skippedEndStillEnds,
      startedOn, level2Cleared, toLevel3, afterLast,
      next,
    };
  });
  const flowOk = flow.startedOn === 2 && flow.level2Cleared && flow.toLevel3.level === 3 && flow.toLevel3.scoreKept && flow.clearAfterRespawn && flow.skippedEndStillEnds &&
    flow.afterLast.mode === 'menu' && flow.afterLast.screen === 'end' &&
    flow.next.level === 2 && flow.next.score === flow.next.expected && flow.next.lives === 2 &&
    flow.next.health === 5 && flow.next.weapon === 'laser' && flow.next.ammo === 2 && flow.next.state === 'playing' &&
    errs.length === 0;
  console.log(`${flowOk ? 'PASS' : 'FAIL'}  level flow: level 1 -> level 2 carries score, lives and special ${JSON.stringify(flow)} ${errs.join(' ')}`);
  if (!flowOk) failures++;
  await context.close();
}


// Stage 3B-1: Rust Moon's ground, spires and new enemies follow the rules.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=2');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    window.__ember.frozen = true;
    const g = window.__ember.game;
    // The same copy of the wave patterns the game uses.
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { PATTERNS } = await import('/js/waves.js' + v);
    const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
    const step = (sec, keepSafe = true) => {
      for (let i = 0; i < sec * 120; i++) {
        if (keepSafe) g.player.invuln = 1;
        g.update(1 / 120, idle);
      }
    };
    // A quiet level 2 with nothing scheduled.
    const quiet = () => {
      g.reset();
      g.runner.next = g.level.events.length;
      g.banner = null;
      g.player.entering = 0;
      g.player.x = 20;
      g.player.y = 40;
    };
    const res = {};

    // Cliff turret: shots spark off while it's shut; only hurt while open.
    quiet();
    const tur = g.spawnEnemy('cliffTurret', 150, 0);
    step(0.1);
    g.damage(tur, 1);
    res.turretShutHp = tur.maxHp - tur.hp; // 0: armour held
    let opened = false;
    for (let i = 0; i < 400 && !opened; i++) {
      step(1 / 120);
      opened = tur.open;
    }
    g.damage(tur, 1);
    res.turretOpenHp = tur.maxHp - tur.hp; // 1
    // ...and it never fires backwards at a ship that's behind it.
    quiet();
    const tur2 = g.spawnEnemy('cliffTurret', 60, 0);
    g.player.x = 120;
    step(4);
    res.turretShotsWhenBehind = g.enemyShots.length;
    res.turretOpenedWhenBehind = tur2.open || tur2.mode !== 'shut';

    // Every turret can be hit by the ship's ordinary straight gun from some
    // height: on a low floor mound, on a short spire and on a tall one.
    const reachable = (makeTurret) => {
      let heights = 0;
      for (let y = 12; y < g.terrain.floorY; y += 2) {
        quiet();
        const t = makeTurret();
        t.mode = 'open';
        t.open = true;
        t.timer = 99;
        t.shotCd = 99;
        g.update(1 / 120, idle);
        for (let i = 0; i < 90; i++) {
          g.player.invuln = 1;
          g.player.x = 20;
          g.player.y = y;
          g.update(1 / 120, { ...idle, fire: true });
        }
        if (t.hp < t.maxHp) heights++;
      }
      return heights;
    };
    const onSpire = (h) => () => {
      const s = g.terrain.addSpire(h, 12, 3);
      s.x = 140;
      return g.spawnEnemy('cliffTurret', s.x, 0, { spire: s });
    };
    res.turretReach = [
      reachable(() => {
        PATTERNS.turret(g, g.rand);
        const t = g.enemies.find((e) => e.type === 'cliffTurret');
        if (t.spire) t.spire.x = 140;
        else t.x = 140;
        return t;
      }),
      reachable(onSpire(22)),
      reachable(onSpire(74)),
    ];

    // A turret dies in one opening: arriving at any moment in its cycle and
    // roughly lined up, on average it's gone in well under 2 s; and a shot
    // just above its dome still counts while it's open.
    let ttk = 0;
    let trials = 0;
    for (let arrive = 0; arrive < 3.6; arrive += 0.4) {
      quiet();
      const sp = g.terrain.addSpire(40, 12, 3);
      sp.x = 150;
      const t = g.spawnEnemy('cliffTurret', sp.x, 0, { spire: sp });
      for (let i = 0; i < (1.5 + arrive) * 120; i++) {
        g.player.invuln = 5;
        g.player.y = 120;
        g.update(1 / 120, idle);
      }
      let time = 0;
      for (let i = 0; i < 20 * 120 && !t.dead; i++) {
        g.player.invuln = 5;
        g.player.x = 30;
        g.player.y = t.y + t.h / 2 - 6 + (i % 240 < 120 ? 2 : -2); // a little off, drifting
        g.update(1 / 120, { ...idle, fire: true });
        time += 1 / 120;
      }
      ttk += time;
      trials++;
    }
    res.turretSecondsToKill = +(ttk / trials).toFixed(1);
    quiet();
    const topT = g.spawnEnemy('cliffTurret', 120, 0);
    g.update(1 / 120, idle);
    topT.open = true;
    g.strike(topT, topT.x - 3, topT.y - 2, 7, 2, 1);
    res.domeGraze = topT.hp === topT.maxHp - 1; // a graze just above it really hurts it

    // A turret whose first shot was held back still spaces its two shots.
    quiet();
    const tur3 = g.spawnEnemy('cliffTurret', 100, 0);
    tur3.mode = 'open';
    tur3.open = true;
    tur3.timer = 0.9;
    tur3.shotCd = 0;
    tur3.shots = 0;
    g.player.x = 150; // behind it
    step(0.4);
    g.player.x = 20;
    const shotTimes = [];
    for (let i = 0; i < 70; i++) {
      const before = g.enemyShots.length;
      step(1 / 120);
      if (g.enemyShots.length > before) shotTimes.push(g.time);
    }
    res.turretShotGap = shotTimes.length === 2 ? +(shotTimes[1] - shotTimes[0]).toFixed(2) : -1;

    // Mortar: the red ring (the shell's target) is up for ~0.9 s before the
    // burst, sits where you were at launch, and the burst throws 4 fragments.
    quiet();
    g.spawnEnemy('mortarCrawler', 150, 0);
    let shell = null;
    let launchAt = null;
    for (let i = 0; i < 600 && !shell; i++) {
      step(1 / 120);
      shell = g.enemies.find((e) => e.type === 'mortarShell');
    }
    const p = g.player;
    res.ringOnYou = !!shell && Math.abs(shell.tx - (p.x + p.w / 2)) < 1 && Math.abs(shell.ty - (p.y + p.h / 2)) < 1;
    launchAt = g.time;
    g.player.y = 100; // dodge
    let burstAt = null;
    for (let i = 0; i < 240 && burstAt === null; i++) {
      step(1 / 120);
      if (shell.dead) burstAt = g.time;
    }
    res.ringWarning = burstAt === null ? -1 : +(burstAt - launchAt).toFixed(2);
    res.fragments = g.enemyShots.filter((s) => s.kind === 'gravel').length;

    // Crashing into a spire costs exactly 2 blocks and knocks you clear.
    quiet();
    const sp = g.terrain.addSpire(60, 14, 5);
    sp.x = 60;
    g.player.x = 52;
    g.player.y = g.terrain.floorY - 30;
    g.player.invuln = 0;
    g.health = 5;
    g.update(1 / 120, idle);
    res.spireDamage = 5 - g.health;
    const q = g.player;
    res.knockedClear = !g.terrain.hits(q.x + 5, q.y + 3, q.w - 9, q.h - 6);
    // Hitting a spire's right side pushes you back to the right, not through.
    quiet();
    const sp2 = g.terrain.addSpire(60, 14, 5);
    sp2.x = 60;
    g.player.x = sp2.x + sp2.w - 10; // just touching its right side
    g.player.y = g.terrain.floorY - 30;
    g.player.invuln = 0;
    g.update(1 / 120, idle);
    res.pushedRight = g.player.x > sp2.x + sp2.w;
    // Spires stay solid while you're flashing after a hit (no damage then).
    quiet();
    const sp3 = g.terrain.addSpire(60, 14, 5);
    sp3.x = 60;
    g.player.x = 52;
    g.player.y = g.terrain.floorY - 30;
    g.player.invuln = 0.8;
    g.health = 5;
    g.update(1 / 120, idle);
    const f = g.player;
    res.solidWhileFlashing = !g.terrain.hits(f.x + 5, f.y + 3, f.w - 9, f.h - 6) && g.health === 5;

    // A mortar shell that touches you on the way bursts right there (1 block,
    // 4 fragments, no points for ramming it).
    quiet();
    g.health = 5;
    g.enemyShots = [];
    const sc = g.score;
    const touch = g.spawnEnemy('mortarShell', 150, 100, { tx: 20, ty: 40 });
    g.player.invuln = 0;
    g.player.x = touch.x - 14;
    g.player.y = touch.y - 4;
    g.update(1 / 120, idle);
    res.shellTouch = { dead: touch.dead, hurt: 5 - g.health, fragments: g.enemyShots.length, points: g.score - sc };

    // Enemy shots fly 10% faster on Rust Moon.
    quiet();
    g.enemyShots = [];
    g.fireShot(100, 60, 0, 100);
    res.shotSpeed = +g.enemyShots[0].vx.toFixed(1);

    // Dive-bombers crash into the ground here instead of flying through it.
    quiet();
    const diver = g.spawnEnemy('drifter', 100, g.terrain.floorY - 12, { speed: 10, vy: 62 });
    step(0.5);
    res.diverCrashed = diver.dead;

    // Rust Raiders carry loot about 35% of the time, and about 30% of that
    // loot is special-weapon ammo (no rocks on this planet).
    quiet();
    let loot = 0;
    let ammo = 0;
    const N = 2000;
    for (let i = 0; i < N; i++) {
      g.pickups = [];
      g.killEnemy(g.spawnEnemy('raider', 100, 60));
      loot += g.pickups.length;
      ammo += g.pickups.filter((pk) => pk.kind === 'ammo').length;
      g.enemies = [];
      g.enemyShots = [];
    }
    res.raiderLoot = +(loot / N).toFixed(3);
    res.ammoShare = +(ammo / Math.max(1, loot)).toFixed(2);

    // Rust Moon draws its own look for the enemy types it shares with level
    // 1 (exactly the same sizes, so they're as easy to hit); level 1 keeps
    // its own; cargo pods look the same everywhere.
    const { SPRITES } = await import('/js/sprites.js' + v);
    const { LEVELS } = await import('/js/levels.js' + v);
    const shared = ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner'];
    res.rustLook = {
      own: shared.filter((n) => g.spriteName(n) === n + '_rust').length,
      sameSize: shared.filter((n) => {
        const e = g.spawnEnemy(n, 300, 60);
        g.enemies = g.enemies.filter((x) => x !== e);
        return e.w === SPRITES[n].width && e.h === SPRITES[n].height;
      }).length,
      level1Plain: !LEVELS[0].skin,
      cargoSame: g.spriteName('carrier') === 'carrier',
    };

    // A raider never fires at a ship behind it; in front, it blinks before
    // each shot and fires 2 at most.
    quiet();
    const raider = g.spawnEnemy('raider', 150, 60);
    let behindShots = 0;
    let behindBlink = false;
    for (let i = 0; i < 2 * 120; i++) {
      g.player.x = 170;
      g.player.y = 60;
      g.player.invuln = 5;
      const before = g.enemyShots.length;
      step(1 / 120);
      behindShots += g.enemyShots.length - before;
      if (raider.charge) behindBlink = true;
    }
    quiet();
    const raider2 = g.spawnEnemy('raider', 170, 60);
    let frontShots = 0;
    let blinkBefore = 0;
    let blinkRun = 0;
    let blinkOk = true;
    for (let i = 0; i < 4 * 120; i++) {
      g.player.x = 30;
      g.player.y = 60;
      g.player.invuln = 5;
      const before = g.enemyShots.length;
      step(1 / 120);
      if (g.enemyShots.length > before) {
        frontShots += g.enemyShots.length - before;
        if (blinkRun < 0.25) blinkOk = false;
        blinkRun = 0;
      }
      blinkRun = raider2.charge ? blinkRun + 1 / 120 : 0;
      if (raider2.charge) blinkBefore = 1;
    }
    // A convoy takes turns: no two raiders' first shots at the same moment.
    quiet();
    PATTERNS.raiders(g, g.rand, { n: 4, y: 60 });
    const firstShot = new Map();
    for (let i = 0; i < 5 * 120; i++) {
      g.player.x = 20;
      g.player.y = 60;
      g.player.invuln = 5;
      step(1 / 120);
      for (const e of g.enemies) if (e.type === 'raider' && e.shots && !firstShot.has(e)) firstShot.set(e, i / 120);
    }
    const times = [...firstShot.values()].sort((a, b) => a - b);
    const minGap = Math.min(...times.slice(1).map((t, k) => t - times[k]));
    // A convoy flies at one speed, so lifted over a tall spire (all to the
    // same height) its ships still never merge into one.
    quiet();
    const tallRock = g.terrain.addSpire(70, 14, 3);
    tallRock.x = 190;
    PATTERNS.raiders(g, g.rand, { n: 4, y: 110 });
    const speeds = new Set();
    let merged = 0;
    for (let i = 0; i < 5 * 120; i++) {
      g.player.x = 20;
      g.player.y = 110;
      g.player.invuln = 5;
      step(1 / 120);
      const rs = g.enemies.filter((e) => e.type === 'raider' && !e.dead);
      for (const a of rs) {
        speeds.add(a.vx);
        for (const c of rs) {
          if (a === c) continue;
          const ox = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x);
          const oy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y);
          if (ox > 0 && oy > 0 && ox * oy > a.w * a.h * 0.6) merged++;
        }
      }
    }
    res.raiders = { behindShots, behindBlink, frontShots, blinkOk: blinkOk && blinkBefore === 1, convoyShooters: times.length, minGap: +minGap.toFixed(2), convoySpeeds: speeds.size, merged };

    const { MAX_SPIRE, SHORT_SPIRE } = await import('/js/terrain.js' + new URL(document.querySelector('script[type=module]').src).search);
    // A turret's tower is never shorter than a tower on screen in front of
    // it, even one the ship had already flown past when the turret arrived.
    quiet();
    const tall = g.terrain.addSpire(56, 14, 3);
    tall.x = 120;
    g.player.x = 150;
    PATTERNS.spires(g, g.rand, { heights: [34], turrets: [0] });
    step(0.05);
    const newest = g.terrain.spires[g.terrain.spires.length - 1];
    res.perchHeight = newest.h;
    // An ambush called while a tall spire is on screen waits for it to go.
    quiet();
    const tallOne = g.terrain.addSpire(70, 14, 3);
    tallOne.x = 100;
    PATTERNS.ambush(g, g.rand, { n: 2 });
    let warnedWhileTall = false;
    let cameLater = false;
    for (let i = 0; i < 8 * 120; i++) {
      step(1 / 120);
      if (g.markers.length && g.terrain.tallestOnScreen() > SHORT_SPIRE) warnedWhileTall = true;
      if (g.enemies.some((e) => e.type === 'drifter' && e.flip)) cameLater = true;
    }
    // ...and still comes once the tall spire has gone.
    res.ambushWaits = !warnedWhileTall && cameLater;
    // A tall spire that comes into view between an ambush's warning and its
    // pods arriving: the pods still come in above it.
    quiet();
    PATTERNS.ambush(g, g.rand, { n: 4 });
    step(0.1);
    const lateTall = g.terrain.addSpire(64, 14, 3);
    lateTall.x = 150;
    let lateLow = 0;
    let lateSeen = 0;
    const lateDone = new Set();
    for (let i = 0; i < 3 * 120; i++) {
      step(1 / 120);
      for (const e of g.enemies) {
        if (e.type !== 'drifter' || !e.flip || lateDone.has(e)) continue;
        lateDone.add(e);
        lateSeen++;
        if (e.y + e.h > g.terrain.floorY - 64 - 4) lateLow++;
      }
    }
    res.ambushLateSpire = { seen: lateSeen, low: lateLow };

    // A gunship group lifted over a tall spire (you flying low) never ends
    // up stacked, two ships looking like one.
    quiet();
    const under = g.terrain.addSpire(70, 14, 3);
    under.x = 170;
    PATTERNS.gunner(g, g.rand, { n: 3 });
    let stacked = 0;
    for (let i = 0; i < 4 * 120; i++) {
      g.player.x = 40;
      g.player.y = 100;
      g.player.invuln = 5;
      step(1 / 120);
      const gs = g.enemies.filter((e) => e.type === 'gunner' && !e.dead);
      for (const a of gs) {
        for (const c of gs) {
          if (a === c) continue;
          const ox = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x);
          const oy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y);
          if (ox > 0 && oy > 0 && ox * oy > a.w * a.h * 0.6) stacked++;
        }
      }
    }
    res.gunshipsStacked = stacked / 2 / 120; // seconds

    // A raider flying over a turret's tower clears the turret too.
    quiet();
    const perch = g.terrain.addSpire(40, 12, 3);
    perch.x = 150;
    const gun = g.spawnEnemy('cliffTurret', perch.x, 0, { spire: perch });
    const drone = g.spawnEnemy('raider', 200, g.terrain.floorY - 30);
    let overlapTurret = false;
    for (let i = 0; i < 4 * 120; i++) {
      step(1 / 120);
      if (!drone.dead && !gun.dead && drone.x < gun.x + gun.w && drone.x + drone.w > gun.x && drone.y + drone.h > gun.y) overlapTurret = true;
    }
    res.raiderClearsTurret = !overlapTurret;

    // The whole level, start to boss, with the ship parked out of the way:
    // no turret is hidden behind a taller spire (a straight shot at it from
    // the left always gets through), and no cargo pod or flying enemy ever
    // flies into a spire.
    g.reset();
    g.banner = null;
    const turrets = new Map();
    let pods = 0;
    let lowPods = 0;
    let crawlerOn = 0;
    let crawlerHidden = 0;
    let crawlersOffGround = 0;
    let firedHidden = 0;
    let shellsFired = 0;
    const flyersInRock = new Set();
    const ambushers = [];
    const crawlerWasHidden = new Map();
    // Per crawler: shells fired, and pointless pop-ups (came up, then dug
    // back in without a single shot).
    const crawlerRec = new Map();
    let pointlessPopUps = 0;
    const intoRock = [];
    const seen = new Set();
    for (let i = 0; i < 184 * 120; i++) {
      g.player.invuln = 5;
      g.player.x = 4;
      g.player.y = 12;
      g.update(1 / 120, idle);
      for (const e of g.enemies) {
        if (e.type === 'cliffTurret' && e.x < 196 && e.x > 30) {
          const rec = turrets.get(e) || { on: 0, hidden: 0, at: Math.round(g.runner.t) };
          rec.on++;
          const y = e.y + e.h / 2;
          if (g.terrain.spires.some((sp) => sp !== e.spire && sp.x > 0 && sp.x + sp.w < e.x && y > sp.top + 3)) rec.hidden++;
          turrets.set(e, rec);
        }
        if (e.type === 'mortarCrawler') {
          const rec = crawlerRec.get(e) || { shells: 0, wasUnder: e.under, upAt: -1 };
          if (rec.wasUnder && !e.under) rec.upAt = rec.shells; // came up
          if (!rec.wasUnder && e.under && rec.upAt === rec.shells) pointlessPopUps++; // dug in, no shot
          if (e.under) rec.upAt = -1;
          rec.wasUnder = e.under;
          crawlerRec.set(e, rec);
        }
        if (e.type === 'mortarCrawler' && e.x > 30 && e.x < 196) {
          crawlerOn++;
          if (e.y + e.h < g.terrain.floorY - 1) crawlersOffGround++;
          // Out of reach: underground, or a spire right in front of it with
          // no room for your ship to slip in between.
          const hiddenNow = e.under || g.terrain.spires.some((sp) => sp.x + sp.w <= e.x + 2 && sp.x + sp.w > e.x - 26);
          if (hiddenNow) crawlerHidden++;
          crawlerWasHidden.set(e, hiddenNow);
        }
        // A shell launched by a crawler you couldn't reach would be unfair.
        if (e.type === 'mortarShell' && !seen.has(e)) {
          seen.add(e);
          shellsFired++;
          const from = g.enemies.find((c) => c.type === 'mortarCrawler' && Math.abs(c.x + 1 - e.x0) < 3);
          if (from && crawlerWasHidden.get(from)) firedHidden++;
          if (from && crawlerRec.has(from)) crawlerRec.get(from).shells++;
        }
        // No flying enemy ever passes through a spire (dive-bombers crash).
        if (e.T.flies && e.x > -e.w && e.x < 208 && g.terrain.hits(e.x + 1, e.y + 1, e.w - 2, e.h - 2)) {
          flyersInRock.add(e.type + '@' + Math.round(g.runner.t));
        }
        // Ambushers from behind: note the spires on screen when each arrives.
        if (e.type === 'drifter' && e.flip && !seen.has(e)) {
          seen.add(e);
          const tallest = g.terrain.tallestOnScreen();
          ambushers.push({ tallest, clear: e.y + e.h <= g.terrain.floorY - tallest - 4 });
        }
        if (e.type === 'carrier') {
          if (!seen.has(e)) {
            seen.add(e);
            pods++;
            // Its lowest point (with its bob) must clear the tallest spire
            // there can ever be (74 px), so no spire can stand in the way.
            if (e.baseY + e.h + 3 > g.terrain.floorY - MAX_SPIRE) lowPods++;
          }
          if (g.terrain.hits(e.x + 1, e.y + 1, e.w - 2, e.h - 2)) intoRock.push(e.type + '@' + Math.round(g.runner.t));
        }
      }
    }
    res.hiddenTurrets = [...turrets.values()].filter((t) => t.hidden / t.on > 0.1).map((t) => t.at);
    res.crawlersOffGround = crawlersOffGround;
    res.crawlerHiddenPct = Math.round(100 * crawlerHidden / Math.max(1, crawlerOn));
    res.shellsFromCover = firedHidden;
    res.shells = shellsFired;
    res.crawlers = crawlerRec.size;
    res.silentCrawlers = [...crawlerRec.values()].filter((c) => c.shells === 0).length;
    res.pointlessPopUps = pointlessPopUps;
    res.flyersInRock = [...flyersInRock].slice(0, 6);
    res.ambushers = ambushers.length;
    res.ambushAmongTall = ambushers.filter((a) => a.tallest > SHORT_SPIRE).length;
    res.ambushLow = ambushers.filter((a) => !a.clear).length;
    res.turretsSeen = turrets.size;
    res.pods = pods;
    res.lowPods = lowPods;
    res.intoRock = [...new Set(intoRock)].slice(0, 5);
    g.reset();
    return res;
  });
  const ok = r.turretShutHp === 0 && r.turretOpenHp === 1 && r.turretSecondsToKill < 1.8 && r.domeGraze && r.turretShotsWhenBehind === 0 && !r.turretOpenedWhenBehind &&
    r.ringOnYou && r.ringWarning >= 0.85 && r.ringWarning <= 0.95 && r.fragments === 4 &&
    r.spireDamage === 2 && r.knockedClear && r.shotSpeed === 110 && r.diverCrashed &&
    r.turretReach.every((n) => n > 0) && r.turretShotGap >= 0.34 && r.pushedRight && r.solidWhileFlashing &&
    r.shellTouch.dead && r.shellTouch.hurt === 1 && r.shellTouch.fragments === 4 && r.shellTouch.points === 0 &&
    r.raiders.behindShots === 0 && !r.raiders.behindBlink && r.raiders.frontShots === 2 && r.raiders.blinkOk && r.raiders.convoyShooters === 4 && r.raiders.minGap >= 0.3 && r.raiders.convoySpeeds === 1 && r.raiders.merged === 0 && r.raiderLoot > 0.31 && r.raiderLoot < 0.39 && r.ammoShare > 0.22 && r.ammoShare < 0.38 &&
    r.rustLook.own === 6 && r.rustLook.sameSize === 6 && r.rustLook.level1Plain && r.rustLook.cargoSame && r.perchHeight >= 56 && r.raiderClearsTurret && r.ambushWaits && r.ambushLateSpire.seen === 4 && r.ambushLateSpire.low === 0 && r.gunshipsStacked === 0 && r.hiddenTurrets.length === 0 && r.turretsSeen === 15 && r.pods === 10 && r.lowPods === 0 && r.crawlersOffGround === 0 && r.flyersInRock.length === 0 && r.ambushers === 20 && r.ambushAmongTall === 0 && r.ambushLow === 0 && r.shellsFromCover === 0 && r.crawlerHiddenPct <= 60 && r.shells >= 14 && r.shells <= 22 && r.crawlers === 9 && r.silentCrawlers === 0 && r.pointlessPopUps === 0 && r.intoRock.length === 0 && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Rust Moon rules ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}


// Stage 3B-2: the Siege Crawler plays by the rules.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=2');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    window.__ember.frozen = true;
    const g = window.__ember.game;
    const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
    // A Siege Crawler already in the fight, nothing else around.
    const fresh = (phase = 1) => {
      g.reset();
      g.runner.next = g.level.events.length;
      g.banner = null;
      g.player.entering = 0;
      const b = g.spawnEnemy('siegeCrawler', 0, 0);
      Object.assign(b, { mode: 'fight', entered: true, taunted: true, x: 120, phase, idle: 99, attack: null });
      return b;
    };
    const res = {};

    // Its core is armoured unless the hatch is open; shots at the core's
    // height from the ship really reach it when it is open.
    let b = fresh();
    const c = g.aimPoint(b);
    g.strike(b, c.x - 8, c.y - 1, 7, 2, 1);
    res.shutHp = b.maxHp - b.hp;
    b.hatch = 1;
    b.hatchTarget = 1;
    g.player.x = 20;
    g.player.y = c.y - g.player.h / 2;
    for (let i = 0; i < 120; i++) {
      g.player.invuln = 1;
      b.hatch = 1; // held open for the test
      b.hatchTarget = 1;
      g.update(1 / 120, { ...idle, fire: true });
    }
    res.openHits = b.maxHp - b.hp;

    // Every attack warns (aim line, flak line, blinking hatch, rings, wind-up
    // or revving) at least 0.3 s before anything can hurt you.
    res.warnings = {};
    for (const name of ['cannon', 'mortars', 'flak', 'mines', 'drones', 'stomp', 'charge']) {
      b = fresh(3);
      g.player.x = 30;
      g.player.y = 60;
      b.attack = { name, t: 0 };
      let warnAt = null;
      let dangerAt = null;
      let shots = 0;
      for (let i = 0; i < 6 * 120 && dangerAt === null; i++) {
        g.player.invuln = 1;
        g.update(1 / 120, idle);
        const t = i / 120;
        const warned = b.aimLine || b.flak || b.lightT > 0 || b.lift > 0 || b.slit || g.markers.length > 0 ||
          g.enemies.some((e) => e.type === 'mortarShell' || e.charge);
        if (warned && warnAt === null) warnAt = t;
        const danger = g.enemyShots.length > shots || b.waves.length > 0 || b.flakFiring ||
          (b.attack && b.attack.running);
        shots = g.enemyShots.length;
        if (danger) dangerAt = t;
      }
      res.warnings[name] = warnAt === null || dangerAt === null ? -1 : +(dangerAt - warnAt).toFixed(2);
    }

    // The flak wall's gap is safe right up to its posts (where = 'mid',
    // 'left' or 'right' of the gap); anywhere else on the line is not.
    const flakAt = (where) => {
      b = fresh(1);
      g.player.x = 30;
      g.player.y = 50;
      b.attack = { name: 'flak', t: 0 };
      g.update(1 / 120, idle);
      const L = b.flak[0];
      // A gap whose left post sits exactly on a burst (bursts fall every
      // 12 px from x = 202), the worst case for the edge of the gap.
      L.gap0 = 94;
      L.gap1 = 124;
      // Where the ship's hitbox goes (see Game.playerHitbox: it starts 5 px
      // in from the ship's left and is 9 px wide).
      const spot = {
        mid: (L.gap0 + L.gap1) / 2 - g.player.w / 2,
        left: L.gap0 + 1 - 5,
        right: L.gap1 - 1 - 9 - 5,
        out: L.gap1 + 30 < 180 ? L.gap1 + 30 : L.gap0 - 50,
      }[where];
      g.player.invuln = 0;
      g.health = 5;
      for (let i = 0; i < 2 * 120 && b.attack; i++) {
        g.player.x = spot;
        g.player.y = L.y - g.player.h / 2;
        g.update(1 / 120, idle);
      }
      return 5 - g.health;
    };
    res.flakGap = ['mid', 'left', 'right'].map(flakAt);
    res.flakLine = flakAt('out');

    // Running you down throws you up over it, not into the screen edge.
    b = fresh(3);
    b.attack = { name: 'charge', t: 0, stage: 'run', running: true };
    b.x = 90;
    g.player.x = 90; // right in its path
    g.player.y = b.y + 30;
    g.player.invuln = 0;
    g.health = 5;
    g.update(1 / 120, idle);
    res.runDown = { hurt: 5 - g.health, thrownUp: g.player.y + g.player.h <= b.y + 20 };
    // No safe spots from the cannon: low and close in front (where you
    // shoot the core), and behind it a little below the gun, the aim line
    // still runs through the ship.
    const aimMiss = (dx, dy) => {
      b = fresh(1);
      const pv = { x: b.x + 25, y: b.y + 12 };
      g.player.x = pv.x + dx - g.player.w / 2;
      g.player.y = pv.y + dy - g.player.h / 2;
      b.attack = { name: 'cannon', t: 0 };
      for (let i = 0; i < 120 && !b.aimLine; i++) {
        g.player.invuln = 1;
        g.update(1 / 120, idle);
      }
      const ang = Math.atan2(-Math.sin(b.ang), -Math.cos(b.ang));
      const pc = g.playerCenter();
      // Distance from the ship's centre to the aim line.
      const vx = pc.x - pv.x;
      const vy = pc.y - pv.y;
      return +Math.abs(vx * Math.sin(ang) - vy * Math.cos(ang)).toFixed(1);
    };
    // (The last one is as low as you can fly, right in front of its feet.)
    res.aimMiss = [aimMiss(-40, 20), aimMiss(-30, 16), aimMiss(40, 4), aimMiss(-34, 33.5)];

    // Hiding low at its feet gets you walked over.
    b = fresh(1);
    b.x = 130;
    g.player.x = 112;
    g.player.y = 118;
    g.health = 5;
    g.update(1 / 120, idle);
    // It sets off straight for you (not just wandering)...
    const headsForYou = Math.abs(b.targetX - (g.playerCenter().x - 4)) < 1;
    for (let i = 0; i < 4 * 120; i++) g.update(1 / 120, idle);
    // ...and gets you.
    res.trampled = headsForYou && g.health < 5;

    // The empty air in front of its sloped nose isn't part of it.
    b = fresh(1);
    const by0 = b.y;
    res.airTouch = b.T.hitTest(b, b.x + 3, by0 + 15, 9, 5);

    // Level things that came up in the whole-level review:
    g.reset();
    g.runner.next = g.level.events.length;
    g.player.entering = 0;
    // Mortar crawlers stay on the ground: at a spire they dig under it
    // (out of reach while underground) and come back out the other side.
    const sp = g.terrain.addSpire(30, 14, 4);
    sp.x = 80;
    const mc = g.spawnEnemy('mortarCrawler', 100, 0);
    let climbed = false;
    let visibleInRock = false;
    let wentUnder = false;
    let cameOut = false;
    for (let i = 0; i < 3 * 120; i++) {
      g.player.invuln = 1;
      g.player.y = 20;
      g.update(1 / 120, idle);
      if (mc.dead) break;
      if (mc.y + mc.h < g.terrain.floorY - 1) climbed = true;
      if (mc.under) wentUnder = true;
      if (wentUnder && !mc.under && mc.x + mc.w < sp.x) cameOut = true;
      if (!mc.under && mc.x + 2 < sp.x + sp.w - 2 && mc.x + mc.w - 2 > sp.x + 2) visibleInRock = true;
    }
    res.crawlerGround = { climbed, visibleInRock, wentUnder, cameOut };
    // Underground it can't be shot.
    const dug = g.spawnEnemy('mortarCrawler', 100, 0, {});
    dug.under = true;
    res.underShootable = g.hits(dug, dug.x - 4, dug.y + 3, 8, 2);
    // Rockets never pick an underground crawler, and a bomb's shockwave
    // makes no sparks at one (it's out of reach, hidden in the rock).
    g.enemies = [dug];
    res.rocketIgnoresUnder = g.nearestEnemy(30, 100) === null;
    const sparks = g.particles.length;
    g.damage(dug, 1);
    res.noSparksUnder = g.particles.length === sparks && dug.hp === dug.maxHp;
    // Items dropped over a spire float above it, not inside it.
    g.pickups = [];
    g.spawnPickup('shield', sp.x + 2, g.terrain.floorY - 6);
    res.pickupClear = g.pickups[0].y + 11 <= sp.top;
    // Ramming a shut turret hurts you but doesn't break its armour.
    g.enemies = [];
    const tur = g.spawnEnemy('cliffTurret', 100, 0);
    g.update(1 / 120, idle);
    g.player.x = tur.x - 6;
    g.player.y = tur.y - 3;
    g.player.invuln = 0;
    g.health = 5;
    g.update(1 / 120, idle);
    res.ramShut = { turretAlive: !tur.dead && tur.hp === tur.maxHp, hurt: 5 - g.health };
    // Rockets skip shells, mines and cargo pods; an open boss core comes first.
    g.enemies = [];
    g.spawnEnemy('mortarShell', 40, 60, { tx: 100, ty: 60 });
    g.spawnEnemy('carrier', 45, 60, { drop: 'shield' });
    const far = g.spawnEnemy('dustSkimmer', 150, 0);
    res.rocketSkipsJunk = g.nearestEnemy(30, 60) === far;
    b = fresh(1);
    b.hatch = 1;
    g.spawnEnemy('drone', 40, 60, {});
    res.rocketPrefersCore = g.nearestEnemy(30, 60) === b;

    // Two flak lines: a ship parked in the lower line's gap stays safe (no
    // fragment from the upper line falls through it).
    b = fresh(2);
    g.player.x = 30;
    g.player.y = 70;
    b.attack = { name: 'flak', t: 0 };
    g.update(1 / 120, idle);
    const [top, low] = [...b.flak].sort((m, n) => m.y - n.y);
    top.gap0 = 20;
    top.gap1 = 50;
    // (Fragments thrown down-left from the top line's burst at x = 130
    // would cross the lower line around x = 120, the middle of this gap.)
    low.gap0 = 105;
    low.gap1 = 135;
    g.health = 5;
    for (let i = 0; i < 3 * 120; i++) {
      g.player.invuln = 0;
      g.player.x = 120 - g.player.w / 2;
      g.player.y = low.y - g.player.h / 2;
      g.update(1 / 120, idle);
    }
    res.lowGapSafe = g.health === 5;


    // The stomp cracks the ground: the first crack opens under you, every
    // crack shows (with a "!") for 0.75 s before its spike bursts up, and a
    // spike costs 2 blocks.
    b = fresh(2);
    g.player.x = 40;
    g.player.y = 60;
    b.attack = { name: 'stomp', t: 0 };
    const crackSeen = new Map();
    let firstUnder = null;
    let gap = Infinity;
    for (let i = 0; i < 4 * 120; i++) {
      g.player.invuln = 1;
      g.update(1 / 120, idle);
      for (const sk of b.spikes) {
        if (sk.t >= 0 && !crackSeen.has(sk)) {
          crackSeen.set(sk, g.time);
          if (firstUnder === null) firstUnder = Math.abs(sk.x - g.playerCenter().x) < 2;
        }
        if (sk.t >= 0.75 && !sk.rose) {
          sk.rose = true;
          gap = Math.min(gap, g.time - crackSeen.get(sk));
        }
      }
    }
    b = fresh(2);
    b.spikes.push({ x: 60, t: 0.8 });
    g.player.x = 60 - g.player.w / 2;
    g.player.y = g.terrain.floorY - g.player.h - 1;
    g.player.invuln = 0;
    g.health = 5;
    g.update(1 / 120, idle);
    const spikeHurt = 5 - g.health;
    // Cracks and spikes move with the scrolling ground.
    b = fresh(2);
    b.spikes.push({ x: 100, t: 0 });
    for (let i = 0; i < 60; i++) {
      g.player.invuln = 1;
      g.update(1 / 120, idle);
    }
    const scrolled = b.spikes.length ? +(100 - b.spikes[0].x).toFixed(1) : -1;
    // It keeps walking while its spikes play out (it never just stands).
    b = fresh(2);
    g.player.y = 20;
    b.attack = { name: 'stomp', t: 0 };
    let walked = 0;
    let lastX = b.x;
    while (b.attack && b.attack.t < 6) {
      g.player.invuln = 1;
      g.update(1 / 120, idle);
      if (b.attack && b.attack.t > 1.7) walked += Math.abs(b.x - lastX);
      lastX = b.x;
    }
    // A stage break closes waiting cracks but lets a standing spike crumble.
    b = fresh(2);
    b.spikes.push({ x: 60, t: 0.9 }, { x: 100, t: -0.3 });
    b.hp = Math.floor(b.maxHp * 0.33) + 1; // stage 2 -> 3
    b.hatch = 1;
    g.damage(b, 2);
    const keepsStanding = b.spikes.length === 1 && b.spikes[0].t >= 0.9;
    // Just beside a spike's thin tip is a miss (it hurts where it's drawn).
    b = fresh(2);
    b.spikes.push({ x: 60, t: 0.9 });
    g.player.x = 57;
    g.player.y = g.terrain.floorY - 29;
    g.player.invuln = 0;
    g.health = 5;
    g.update(1 / 120, idle);
    const tipMiss = g.health === 5;
    // A stage break closes any cracks still waiting to burst.
    b = fresh(2);
    b.spikes.push({ x: 60, t: -0.5 });
    b.hp = Math.floor(b.maxHp * 0.33) + 1;
    b.hatch = 1;
    g.damage(b, 2);
    const stageClears = b.mode === 'transition' && b.spikes.length === 0;
    res.spikes = { cracks: crackSeen.size, firstUnder, warnGap: +gap.toFixed(2), hurt: spikeHurt, tipMiss, stageClears, scrolled, walked: +walked.toFixed(1), keepsStanding };

    // Supply pods keep coming in its fight (shared with every boss) and take
    // turns, survival then weapon.
    b = fresh(1);
    const pods = [];
    const spawn = g.spawnEnemy.bind(g);
    g.spawnEnemy = (type, x, y, opts = {}) => {
      if (type === 'carrier') pods.push(opts.drop);
      return spawn(type, x, y, opts);
    };
    for (let i = 0; i < 45 * 120; i++) {
      g.player.invuln = 1;
      g.update(1 / 120, idle);
    }
    g.spawnEnemy = spawn;
    res.pods = pods.join();

    // Landing on top of it throws you up off it, not along it.
    b = fresh(1);
    b.x = 80;
    g.player.x = b.x + 30;
    g.player.y = b.y + 14;
    g.player.invuln = 0;
    g.update(1 / 120, idle);
    const hb = g.playerHitbox();
    res.offTop = !b.T.hitTest(b, hb.x, hb.y, hb.w, hb.h);

    // Bumping into it from behind pushes you back out behind it.
    b = fresh(1);
    b.x = 60;
    g.player.x = b.x + 60;
    g.player.y = b.y + 30;
    g.player.invuln = 0;
    const beforeX = g.player.x;
    g.update(1 / 120, idle);
    const hb2 = g.playerHitbox();
    res.behindPushedOut = g.player.x > beforeX && !b.T.hitTest(b, hb2.x, hb2.y, hb2.w, hb2.h);
    g.reset();
    return res;
  });
  const w = r.warnings;
  const ok = r.shutHp === 0 && r.openHits >= 5 &&
    Object.values(w).every((v) => v >= 0.3) &&
    r.flakGap.every((n) => n === 0) && r.flakLine === 1 && r.runDown.hurt === 3 && r.runDown.thrownUp && r.behindPushedOut &&
    r.aimMiss.every((d) => d < 3) && r.lowGapSafe &&
    r.pods === 'smart,weapon,smart' && r.offTop &&
    r.spikes.cracks === 4 && r.spikes.firstUnder && r.spikes.warnGap >= 0.7 && r.spikes.hurt === 2 && r.spikes.tipMiss && r.spikes.stageClears &&
    r.spikes.scrolled > 9 && r.spikes.scrolled < 11 && r.spikes.walked > 1 && r.spikes.keepsStanding &&
    r.trampled && r.airTouch === null && !r.crawlerGround.climbed && !r.crawlerGround.visibleInRock && r.crawlerGround.wentUnder && r.crawlerGround.cameOut && !r.underShootable &&
    r.rocketIgnoresUnder && r.noSparksUnder && r.pickupClear &&
    r.ramShut.turretAlive && r.ramShut.hurt === 2 && r.rocketSkipsJunk && r.rocketPrefersCore && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Siege Crawler rules ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Stage 3C-1: Frostring's slabs of ice and its look follow the rules.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=3');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    window.__ember.frozen = true;
    const g = window.__ember.game;
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { PATTERNS } = await import('/js/waves.js' + v);
    const { SPRITES } = await import('/js/sprites.js' + v);
    const fire = { dx: 0, dy: 0, fire: true, special: false, tap: false };
    const idle = { ...fire, fire: false };
    const step = (sec, input = idle, keepSafe = true) => {
      for (let i = 0; i < sec * 120; i++) {
        if (keepSafe) g.player.invuln = 1;
        g.update(1 / 120, input);
      }
    };
    const quiet = () => {
      g.reset();
      g.runner.next = g.level.events.length;
      g.banner = null;
      g.player.entering = 0;
      g.player.x = 20;
      g.player.y = 40;
    };
    const res = {};
    const hb = () => { const h = g.playerHitbox(); return g.terrain.slabAt(h.x, h.y, h.w, h.h); };

    // Your shots crack a slab, one hit at a time, until it shatters (+10).
    quiet();
    const slab = g.terrain.addSlab({ w: 20, h: 16, x: 120, y: 60, speed: 0 });
    g.player.y = 61;
    const hp0 = slab.hp;
    let firstHit = null;
    const score0 = g.score;
    for (let i = 0; i < 4 * 120 && !slab.dead; i++) {
      g.player.invuln = 1;
      g.update(1 / 120, fire);
      if (firstHit === null && slab.hp < hp0) firstHit = hp0 - slab.hp;
    }
    step(1 / 120); // (a shattered slab is cleared away on the next frame)
    res.chip = { hp0, firstHit, shattered: !!slab.dead, score: g.score - score0, gone: !g.terrain.slabs.includes(slab) };

    // Crashing into one costs 2 blocks and knocks you clear.
    quiet();
    g.terrain.addSlab({ w: 30, h: 30, x: 60, y: 40, speed: 0 });
    g.player.x = 52;
    g.player.y = 48;
    g.player.invuln = 0;
    const health0 = g.health;
    g.update(1 / 120, idle);
    res.crash = { hurt: health0 - g.health, clear: !hb() };

    // Enemy shots stop on ice (nobody shoots you through it).
    quiet();
    g.terrain.addSlab({ w: 20, h: 40, x: 100, y: 50, speed: 0 });
    g.player.y = 64;
    g.player.invuln = 0;
    const health1 = g.health;
    g.fireShot(190, 70, Math.PI, 100);
    step(2.5, idle, false);
    res.shotStops = g.health === health1 && g.enemyShots.length === 0;

    // A bomb shatters every slab on screen; the laser cuts through one.
    quiet();
    const three = [g.terrain.addSlab({ w: 20, h: 20, x: 60, y: 20, speed: 0 }), g.terrain.addSlab({ w: 30, h: 30, x: 150, y: 90, speed: 0 }), g.terrain.addSlab({ w: 18, h: 14, x: 180, y: 30, speed: 0 })];
    g.weapons.kind = 'bomb';
    g.weapons.ammo = 1;
    g.weapons.fire();
    step(2);
    res.bomb = three.filter((s) => s.dead).length;
    quiet();
    const lasered = g.terrain.addSlab({ w: 24, h: 24, x: 130, y: 54, speed: 0 });
    g.player.y = 60;
    g.weapons.kind = 'laser';
    g.weapons.ammo = 1;
    g.weapons.fire();
    step(1);
    res.laser = !!lasered.dead;

    // A dropped item never appears inside ice.
    quiet();
    g.terrain.addSlab({ w: 30, h: 30, x: 100, y: 50, speed: 0 });
    g.spawnPickup('shield', 110, 60);
    const pk = g.pickups[0];
    res.itemClear = !g.terrain.slabAt(pk.x, pk.y, 9, 9);

    // A slab that would wall off the way through isn't placed.
    quiet();
    const a = g.terrain.addSlab({ w: 20, h: 60, x: 150, y: 10, speed: 0 });
    const b = g.terrain.addSlab({ w: 20, h: 44, x: 150 + 0, y: 100, speed: 0 });
    const c = g.terrain.addSlab({ w: 20, h: 20, x: 175, y: 74, speed: 0 });
    res.wallOff = { placed: !!a && !!b, refused: c === null };

    // A dive-bomber crashes into ice (no points).
    quiet();
    g.terrain.addSlab({ w: 30, h: 20, x: 100, y: 80, speed: 0 });
    const diver = g.spawnEnemy('drifter', 105, 40, { speed: 4, vy: 62 });
    const score1 = g.score;
    step(1);
    res.diveCrash = !!diver.dead && g.score === score1;

    // A slab from above: its "!" shows first, then it slides in right there.
    quiet();
    PATTERNS.ice(g, g.rand, { n: 1, from: 'top', size: 'small' });
    step(0.05);
    const warned = g.markers.length === 1 && g.terrain.slabs.every((s) => s.y + s.h <= 10);
    const mx = g.markers[0] ? g.markers[0].x : -99;
    let atMarker = null;
    for (let i = 0; i < 3 * 120 && atMarker === null; i++) {
      step(1 / 120);
      const s = g.terrain.slabs.find((q) => q.y + q.h > 10);
      if (s) atMarker = Math.abs(s.x + s.w / 2 - mx);
    }
    res.fromTop = { warned, atMarker };

    // Frostring's own look: the Ice Harvesters, at level 1's sizes.
    const shared = ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner'];
    res.frostLook = {
      own: shared.filter((n) => g.spriteName(n) === n + '_frost').length,
      sameSize: shared.filter((n) => SPRITES[n + '_frost'].width === SPRITES[n].width && SPRITES[n + '_frost'].height === SPRITES[n].height).length,
      cargoSame: g.spriteName('carrier') === 'carrier',
    };

    // The whole level, start to end, with the ship parked out of the way:
    // there's always a way through (an open stretch at least 30 pixels tall
    // across every 44-pixel-wide part of the screen), ice never overlaps ice,
    // no enemy is ever inside ice, and no item either; Rime Guards don't
    // stack up.
    g.reset();
    g.banner = null;
    let minGap = 999;
    let overlaps = 0;
    const inIce = new Set();
    let pkInIce = 0;
    const seen = new Set();
    let fromEdges = 0;
    let stack = 0;
    let longestStack = 0;
    for (let i = 0; i < 200 * 120 && !g.boss; i++) {
      g.player.invuln = 5;
      g.player.x = 4;
      g.player.y = 12;
      g.update(1 / 120, idle);
      const sl = g.terrain.slabs.filter((s) => !s.dead && s.x < 208 && s.x + s.w > 0 && s.y + s.h > 10 && s.y < 144);
      for (const s of g.terrain.slabs) if (!seen.has(s)) { seen.add(s); if (s.from !== 'right') fromEdges++; }
      if (i % 30 === 0) {
        for (let x0 = -20; x0 < 208; x0 += 4) {
          const spans = sl.filter((s) => s.x < x0 + 44 && s.x + s.w > x0).map((s) => [s.y, s.y + s.h]).sort((p, q) => p[0] - q[0]);
          let best = 0;
          let y = 10;
          for (const [p, q] of spans) { best = Math.max(best, p - y); y = Math.max(y, q); }
          minGap = Math.min(minGap, Math.max(best, 144 - y));
        }
      }
      for (let p = 0; p < sl.length; p++) {
        for (let q = p + 1; q < sl.length; q++) {
          const A = sl[p];
          const C = sl[q];
          if (A.x < C.x + C.w - 1 && A.x + A.w > C.x + 1 && A.y < C.y + C.h - 1 && A.y + A.h > C.y + 1) overlaps++;
        }
      }
      for (const e of g.enemies) {
        if (!(e.T.flies || e.T.avoidsIce) || e.dead || e.x > 208 || e.x + e.w < 0) continue;
        if (g.terrain.slabAt(e.x + 1, e.y + 1, e.w - 2, e.h - 2)) inIce.add(e.type + '@' + Math.round(g.runner.t));
      }
      for (const p of g.pickups) if (!p.magnet && g.terrain.slabAt(p.x, p.y, 9, 9)) pkInIce++;
      // Rime Guards never sit on top of one another (more than half hidden)
      // for longer than a moment (one flying past another).
      const rg = g.enemies.filter((e) => e.type === 'rimeGuard' && !e.dead && e.x < 208);
      const stacked = rg.some((A, p) => rg.slice(p + 1).some((C) => {
        const ox = Math.min(A.x + A.w, C.x + C.w) - Math.max(A.x, C.x);
        const oy = Math.min(A.y + A.h, C.y + C.h) - Math.max(A.y, C.y);
        return ox > 0 && oy > 0 && ox * oy > 0.5 * Math.min(A.w * A.h, C.w * C.h);
      }));
      stack = stacked ? stack + 1 : 0;
      longestStack = Math.max(longestStack, stack / 120);
    }
    res.level = { bossCame: !!g.boss, slabs: seen.size, fromEdges, minGap: Math.floor(minGap), overlaps, inIce: [...inIce].slice(0, 6), pkInIce, longestStack: +longestStack.toFixed(2) };
    return res;
  });
  const ok = r.chip.firstHit === 1 && r.chip.shattered && r.chip.gone && r.chip.score >= 10 &&
    r.crash.hurt === 2 && r.crash.clear && r.shotStops && r.bomb === 3 && r.laser && r.itemClear &&
    r.wallOff.placed && r.wallOff.refused && r.diveCrash && r.fromTop.warned && r.fromTop.atMarker !== null && r.fromTop.atMarker < 3 &&
    r.frostLook.own === 6 && r.frostLook.sameSize === 6 && r.frostLook.cargoSame &&
    r.level.bossCame && r.level.slabs >= 40 && r.level.fromEdges >= 6 && r.level.minGap >= 30 && r.level.overlaps === 0 &&
    r.level.inIce.length === 0 && r.level.pkInIce === 0 && r.level.longestStack < 0.5 && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Frostring rules ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Stage 3C-1 (part 2): Frostring's three new enemies follow the rules.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=3');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    window.__ember.frozen = true;
    const g = window.__ember.game;
    const fire = { dx: 0, dy: 0, fire: true, special: false, tap: false };
    const idle = { ...fire, fire: false };
    const step = (sec, input = idle) => {
      for (let i = 0; i < sec * 120; i++) {
        g.player.invuln = 1;
        g.update(1 / 120, input);
      }
    };
    const quiet = () => {
      g.reset();
      g.runner.next = g.level.events.length;
      g.banner = null;
      g.player.entering = 0;
      g.player.x = 20;
      g.player.y = 60;
    };
    const res = {};
    // Shots fired since the last clear (by anyone).
    let shots = 0;
    const fireShot = g.fireShot.bind(g);
    g.fireShot = (...a) => { shots++; return fireShot(...a); };
    // Watch something until a shot is fired: was it blinking (charge) in the
    // last moment before, how many shots came in that burst?
    const watchFire = (e, sec) => {
      let lastCharge = -99;
      let firstShot = null;
      let t = 0;
      shots = 0;
      for (let i = 0; i < sec * 120; i++) {
        g.player.invuln = 1;
        g.update(1 / 120, idle);
        t += 1 / 120;
        if (e.charge) lastCharge = t;
        if (shots && firstShot === null) firstShot = t;
      }
      return { blinkedFirst: firstShot !== null && firstShot - lastCharge < 0.1 && lastCharge > 0, firstShot, shots };
    };

    // Rime Guard. Frozen, it's harmless (never fires), even with you right
    // in front of it, until it thaws free after about 5 s.
    quiet();
    let rg = g.spawnEnemy('rimeGuard', 150, 56, { targetX: 150 });
    shots = 0;
    step(4.8);
    res.rimeFrozen = { shots, frozen: rg.frozen, armoured: !rg.T.isVulnerable(rg) };
    step(0.4);
    res.rimeThawed = !rg.frozen;
    // Free, it blinks, then fires a 3-shot burst at you.
    res.rimeFires = watchFire(rg, 1.6);
    // ...and never while you're behind it (after a while it gives up and
    // leaves).
    quiet();
    rg = g.spawnEnemy('rimeGuard', 100, 56, { targetX: 100 });
    g.player.x = 160;
    shots = 0;
    step(8);
    res.rimeBehind = { shots, free: !rg.frozen };
    step(6);
    res.rimeBehind.leaves = rg.mode === 'leave';
    // A burst stops if you slip behind it after its first shot.
    quiet();
    rg = g.spawnEnemy('rimeGuard', 100, 56, { targetX: 100 });
    g.damage(rg, 9);
    shots = 0;
    for (let i = 0; i < 3 * 120 && !shots; i++) step(1 / 120);
    g.player.x = 160;
    step(1);
    res.rimeBurstStops = shots;
    // Its shell takes 4 hits (no damage to the gunship inside); breaking it
    // open is worth 10 points.
    quiet();
    rg = g.spawnEnemy('rimeGuard', 150, 56, { targetX: 150 });
    const s0 = g.score;
    for (let i = 0; i < 3; i++) g.damage(rg, 1);
    const after3 = rg.frozen;
    g.damage(rg, 1);
    res.rimeShell = { after3, after4: rg.frozen, hp: rg.hp, points: g.score - s0 };
    // About a third carry loot (some of it "A" ammo).
    let drops = 0;
    let ammo = 0;
    for (let i = 0; i < 400; i++) {
      quiet();
      const e = g.spawnEnemy('rimeGuard', 120, 50, { targetX: 120 });
      g.damage(e, 9);
      for (let k = 0; k < 3; k++) g.damage(e, 1);
      if (g.pickups.length) drops++;
      if (g.pickups.some((p) => p.kind === 'ammo')) ammo++;
    }
    res.rimeLoot = { drops, ammo };
    // Two in the same spot move apart rather than stack up as one ship.
    quiet();
    const twins = [g.spawnEnemy('rimeGuard', 150, 56, { targetX: 150 }), g.spawnEnemy('rimeGuard', 150, 56, { targetX: 150 })];
    step(1.5);
    const [A, B] = twins;
    res.rimeApart = A.y + A.h <= B.y || B.y + B.h <= A.y || A.x + A.w <= B.x || B.x + B.w <= A.x;

    // Cryo Layer: crosses the top dropping 3-4 frost mines.
    quiet();
    g.player.x = 4;
    g.player.y = 125;
    const seen = new Set();
    const layer = g.spawnEnemy('cryoLayer', 216, 14);
    for (let i = 0; i < 7 * 120; i++) {
      g.player.invuln = 1;
      g.update(1 / 120, idle);
      for (const e of g.enemies) if (e.type === 'frostMine') seen.add(e);
    }
    res.cryo = { mines: seen.size, high: layer.y < 40 };
    // A mine you come near blinks for half a second, then bursts into 6
    // icicles.
    quiet();
    let mine = g.spawnEnemy('frostMine', 60, 60, { vy: 0 });
    g.player.x = 40;
    const fuse = watchFire(mine, 0.8);
    res.mineBurst = { ...fuse, icicles: g.enemyShots.filter((s) => s.kind === 'icicle').length };
    // ...touch one and it bursts at once.
    quiet();
    g.player.x = 40;
    g.player.invuln = 0;
    g.player.y = 60;
    mine = g.spawnEnemy('frostMine', g.player.x + 2, g.player.y + 1, { vy: 0 });
    g.update(1 / 120, idle);
    res.mineTouch = g.enemyShots.filter((s) => s.kind === 'icicle').length === 6;
    // A mine you shoot breaks harmlessly.
    quiet();
    mine = g.spawnEnemy('frostMine', 120, 60, { vy: 0 });
    shots = 0;
    g.damage(mine, 1);
    step(0.5);
    res.mineShot = mine.dead && shots === 0;
    // Left alone (you far away) it fizzles out after 8 s.
    quiet();
    g.player.y = 125;
    g.player.x = 4;
    mine = g.spawnEnemy('frostMine', 205, 20, { vy: 0 });
    shots = 0;
    step(7.5);
    const alive75 = !mine.dead;
    step(0.7);
    res.mineFizzle = alive75 && mine.dead && shots === 0;
    // One that ends up inside ice just fizzles.
    quiet();
    g.terrain.addSlab({ w: 30, h: 30, x: 100, y: 50, speed: 0 });
    mine = g.spawnEnemy('frostMine', 110, 60, { vy: 0 });
    shots = 0;
    step(0.2);
    res.mineIce = mine.dead && shots === 0;

    // Prism: an ordinary hit splits it into two shards; the laser (or a
    // bomb) breaks it whole.
    const shardsAfter = (hit) => {
      quiet();
      const pr = g.spawnEnemy('prism', 120, 56);
      g.player.y = 56;
      hit(pr);
      step(0.05);
      return { dead: !!pr.dead, shards: g.enemies.filter((e) => e.type === 'prismShard').length };
    };
    // (Keeps lined up with it as it bobs, and stops firing once it breaks.)
    res.prismShot = shardsAfter((pr) => {
      for (let i = 0; i < 120 && !pr.dead; i++) {
        g.player.y = pr.y + pr.h / 2 - g.player.h / 2;
        step(1 / 120, fire);
      }
    });
    res.prismLaser = shardsAfter(() => { g.weapons.kind = 'laser'; g.weapons.ammo = 1; g.weapons.fire(); step(0.3); });
    res.prismBomb = shardsAfter(() => { g.weapons.kind = 'bomb'; g.weapons.ammo = 1; g.weapons.fire(); step(0.5); });
    // A shard blinks before it fires its one shot...
    quiet();
    const shard = g.spawnEnemy('prismShard', 140, 50, { vx: -14, vy: 0 });
    res.shardFires = watchFire(shard, 1.2);
    // ...and never fires at a ship behind it.
    quiet();
    g.player.x = 170;
    g.spawnEnemy('prismShard', 100, 50, { vx: -14, vy: 0 });
    shots = 0;
    step(1.5);
    res.shardBehind = shots === 0;
    g.fireShot = fireShot;
    return res;
  });
  const between = (v, a, b) => v >= a && v <= b;
  const ok = r.rimeFrozen.shots === 0 && r.rimeFrozen.frozen && r.rimeFrozen.armoured && r.rimeThawed &&
    r.rimeFires.blinkedFirst && r.rimeFires.shots === 3 && r.rimeBehind.free && r.rimeBehind.shots === 0 && r.rimeBehind.leaves && r.rimeBurstStops === 1 &&
    r.rimeShell.after3 && !r.rimeShell.after4 && r.rimeShell.hp === 3 && r.rimeShell.points === 10 &&
    between(r.rimeLoot.drops, 100, 180) && between(r.rimeLoot.ammo, 15, 60) && r.rimeApart &&
    between(r.cryo.mines, 3, 4) && r.cryo.high &&
    r.mineBurst.blinkedFirst && between(r.mineBurst.firstShot, 0.45, 0.6) && r.mineBurst.icicles === 6 &&
    r.mineTouch && r.mineShot && r.mineFizzle && r.mineIce &&
    r.prismShot.dead && r.prismShot.shards === 2 && r.prismLaser.dead && r.prismLaser.shards === 0 &&
    r.prismBomb.dead && r.prismBomb.shards === 0 &&
    r.shardFires.blinkedFirst && r.shardFires.shots === 1 && r.shardBehind && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Frostring enemies ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Stage 3C-2: the Glacier Warden plays by the rules.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=3');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    window.__ember.frozen = true;
    const g = window.__ember.game;
    const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
    const fire = { ...idle, fire: true };
    // A Glacier Warden already in the fight, holding still, nothing else around.
    const fresh = (phase = 1) => {
      g.reset();
      g.runner.next = g.level.events.length;
      g.banner = null;
      g.player.entering = 0;
      g.player.x = 20;
      g.player.y = 60;
      const b = g.spawnEnemy('glacierWarden', 0, 0);
      Object.assign(b, { mode: 'fight', entered: true, taunted: true, block: null, x: 116, y: 38, phase, idle: 99, attack: null });
      b.dest = { x: b.x, y: b.y };
      return b;
    };
    const hold = (b) => {
      b.dest = { x: b.x, y: b.y };
      b.idle = 99;
    };
    const step = (sec, b, input = idle, safe = true) => {
      for (let i = 0; i < sec * 120; i++) {
        if (safe) g.player.invuln = 1;
        if (b) hold(b);
        g.update(1 / 120, input);
      }
    };
    // Line the ship's guns up with the core.
    const lineUp = (b) => {
      g.player.y = b.y + 34 - g.player.h / 2;
    };
    const res = {};
    const plates = (b) => b.plates.map((P) => P.hp).join(',');

    // Armoured: a shot at the core's height cracks a front plate (through the
    // saw ring), and the core takes nothing. 10 hits break the plate; then
    // shots reach the core.
    let b = fresh();
    const full = b.plates[0].hp; // a whole plate
    lineUp(b);
    let firstPlate = null;
    let coreHitAt = null;
    for (let i = 0; i < 4 * 120 && coreHitAt === null; i++) {
      g.player.invuln = 1;
      hold(b);
      lineUp(b);
      g.update(1 / 120, fire);
      if (firstPlate === null && b.plates.some((P) => P.hp < full)) firstPlate = { untouched: b.hp === b.maxHp, plates: plates(b), open: b.T.isVulnerable(b) };
      if (b.hp < b.maxHp) coreHitAt = plates(b);
    }
    res.armour = { firstPlate, coreHitAt, vulnerable: b.T.isVulnerable(b) };

    // A bomb shatters every plate at once.
    b = fresh();
    g.weapons.kind = 'bomb';
    g.weapons.ammo = 1;
    g.weapons.fire();
    step(1.5, b);
    res.bomb = plates(b);
    // The laser cuts through a plate to the core.
    b = fresh();
    lineUp(b);
    g.weapons.kind = 'laser';
    g.weapons.ammo = 1;
    g.weapons.fire();
    step(1, b);
    res.laser = { plates: plates(b), coreHurt: b.maxHp - b.hp };
    // Rockets go for the core once it's open (and never chase saw blades).
    b = fresh();
    g.spawnEnemy('sawBlade', 60, 60, { vx: 0, vy: 0, owner: b });
    res.rocketsArmoured = (g.nearestEnemy(30, 60) || {}).type || null;
    b.plates[3].hp = 0;
    res.rocketsOpen = (g.nearestEnemy(30, 60) || {}).type || null;

    // The plates turn: with one gap, a shot at the core's height reaches the
    // core only while the gap faces it (some of the time, not all of it).
    b = fresh(1);
    g.player.y = 125;
    b.plates[0].hp = 0;
    b.plates[0].wait = 1e9; // (no refreezing during this check)
    let open = 0;
    let frames = 0;
    for (let i = 0; i < 8 * 120; i++) {
      step(1 / 120, b);
      const saved = b.hitPlate;
      if (b.T.shotTest(b, b.x, b.y + 33, 40, 2) === 'hit' && b.hitPlate === -1) open++;
      b.hitPlate = saved;
      frames++;
    }
    res.turning = +(open / frames).toFixed(2);
    // Its icicle fan is its own ice: one icicle from each whole plate, and
    // with no plates left it can't fire a fan or raise a wall at all.
    const fanShots = (wholePlates) => {
      b = fresh(1);
      b.plates.forEach((P, k) => {
        P.hp = k < wholePlates ? full : 0;
        P.wait = 1e9;
      });
      b.attack = { name: 'fan', t: 0 };
      let n = 0;
      for (let i = 0; i < 2 * 120 && b.attack; i++) {
        const before = g.enemyShots.length;
        step(1 / 120, b);
        n += Math.max(0, g.enemyShots.length - before);
      }
      return n;
    };
    res.ammo = { six: fanShots(6), two: fanShots(2) };
    // ...and no fan means no warning either (no glow before nothing).
    b = fresh(1);
    b.plates.forEach((P) => {
      P.hp = 0;
      P.wait = 1e9;
    });
    b.attack = { name: 'fan', t: 0 };
    let glowed = 0;
    for (let i = 0; i < 120 && b.attack; i++) {
      step(1 / 120, b);
      if (b.glow) glowed++;
    }
    res.ammo.emptyGlow = glowed;
    b = fresh(1);
    b.plates.forEach((P) => {
      P.hp = 0;
    });
    const picks = new Set();
    for (let i = 0; i < 60; i++) {
      b.attack = null;
      b.idle = 0;
      b.last = null;
      g.update(1 / 120, idle);
      if (b.attack) picks.add(b.attack.name);
      b.attack = null;
    }
    res.ammo.strippedPicks = [...picks].sort().join();

    // It freezes broken plates back over (one at a time in stage 1, faster
    // and two at once later), and shooting the frost knocks it back.
    b = fresh(1);
    b.plates[2].hp = 0;
    b.plates[3].hp = 0;
    g.player.y = 125;
    step(10, b);
    res.refreeze1 = plates(b) === Array(6).fill(full).join();
    b = fresh(2);
    b.plates[2].hp = 0;
    b.plates[3].hp = 0;
    g.player.y = 125;
    let grew = null;
    for (let i = 0; i < 6 * 120 && grew === null; i++) {
      step(1 / 120, b);
      const P = b.plates.find((Q) => Q.grow > 0.5);
      if (P) grew = b.plates.indexOf(P);
    }
    const before = grew === null ? 0 : b.plates[grew].grow;
    if (grew !== null) {
      b.hitPlate = grew;
      for (let k = 0; k < 3; k++) b.T.shield(b, 1, g);
    }
    res.refreeze2 = { grew, knockedBack: grew !== null && b.plates[grew].grow < before - 0.25 };
    step(9, b);
    res.refreeze2.closedAgain = !b.T.isVulnerable(b);

    // Every attack warns (glowing hub, guide lines, "!" marks, glinting
    // teeth, a blinking hatch, the wind rising) at least 0.3 s before
    // anything can hurt you.
    res.warnings = {};
    for (const name of ['fan', 'beam', 'hail', 'wall', 'blades', 'mines', 'blizzard']) {
      b = fresh(3);
      b.attack = { name, t: 0 };
      let warnAt = null;
      let dangerAt = null;
      let shots = 0;
      const slabs0 = g.terrain.slabs.length;
      const x0 = g.player.x;
      for (let i = 0; i < 6 * 120 && dangerAt === null; i++) {
        g.player.invuln = 1;
        hold(b);
        g.update(1 / 120, idle);
        const t = i / 120;
        const warned = b.glow || b.glint || b.beamGuide || b.lightT > 0 || b.wind > 0 || g.markers.length > 0;
        if (warned && warnAt === null) warnAt = t;
        const danger = g.enemyShots.length > shots || b.beam || g.terrain.slabs.length > slabs0 ||
          g.enemies.some((e) => e.type === 'sawBlade' || e.type === 'frostMine') || g.player.x < x0 - 1;
        shots = g.enemyShots.length;
        if (danger) dangerAt = t;
      }
      res.warnings[name] = warnAt === null || dangerAt === null ? -1 : +(dangerAt - warnAt).toFixed(2);
    }

    // The frost beam only sweeps the slice its guide lines show: sit in it
    // and it costs 2 blocks; get out of it in time and it misses; a slab of
    // ice in the way stops it.
    const beamAt = (move, slab) => {
      b = fresh(1);
      g.player.x = 30;
      g.player.y = 60;
      b.attack = { name: 'beam', t: 0 };
      g.update(1 / 120, idle);
      if (slab) g.terrain.addSlab({ x: 70, y: 40, w: 20, h: 50, speed: 0 });
      if (move) g.player.y = g.player.y > 70 ? 14 : 125; // well out of the slice
      g.player.invuln = 0;
      g.health = 5;
      for (let i = 0; i < 2.5 * 120 && b.attack; i++) {
        hold(b);
        g.update(1 / 120, idle);
      }
      return 5 - g.health;
    };
    res.beam = { stay: beamAt(false), dodge: beamAt(true), ice: beamAt(false, true) };

    // Hail: the first "!" right above you.
    b = fresh(1);
    g.player.x = 50;
    b.attack = { name: 'hail', t: 0 };
    step(0.3, b);
    const pc = g.playerCenter();
    res.hailAbove = g.markers.length ? Math.min(...g.markers.map((m) => Math.abs(m.x - pc.x))) : -1;

    // Saw blades fly out and come back to the ring (none left behind).
    b = fresh(1);
    g.player.x = 30;
    b.attack = { name: 'blades', t: 0 };
    let maxBlades = 0;
    for (let i = 0; i < 6 * 120; i++) {
      g.player.invuln = 1;
      hold(b);
      g.update(1 / 120, idle);
      maxBlades = Math.max(maxBlades, g.enemies.filter((e) => e.type === 'sawBlade').length);
    }
    res.blades = { thrown: maxBlades, left: g.enemies.filter((e) => e.type === 'sawBlade').length };

    // Blizzard: the wind pushes you back (it doesn't hurt by itself).
    b = fresh(3);
    g.player.x = 120 - 40;
    g.player.y = 125;
    b.attack = { name: 'blizzard', t: 0 };
    const px0 = g.player.x;
    step(3, b);
    res.blizzardPush = Math.round(px0 - g.player.x);

    // No safe spot: wherever you sit (in front, high, low, behind it), its
    // attacks reach you within 25 s of a stage-3 fight.
    res.noSafeSpot = {};
    for (const [name, x, y] of [['front', 30, 60], ['top', 30, 12], ['bottom', 30, 128], ['behind', 196, 12]]) {
      b = fresh(3);
      b.x = 80;
      b.idle = 0.5;
      let hits = 0;
      const hurt = g.hurtPlayer.bind(g);
      g.hurtPlayer = (n) => {
        hits += n;
        g.player.invuln = 1;
      };
      for (let i = 0; i < 25 * 120; i++) {
        g.player.x = x;
        g.player.y = y;
        b.dest = { x: 80, y: 38 }; // it holds its spot; you hold yours
        g.update(1 / 120, idle);
      }
      g.hurtPlayer = hurt;
      res.noSafeSpot[name] = hits;
    }

    // Bumping into it costs 2 blocks and leaves you clear of it.
    b = fresh(1);
    g.player.x = b.x + 6;
    g.player.y = b.y + 30;
    g.player.invuln = 0;
    g.health = 5;
    g.update(1 / 120, idle);
    const h = g.playerHitbox();
    res.bump = { hurt: 5 - g.health, clear: g.contact(b, h.x, h.y, h.w, h.h) === null };
    // ...and from behind, out behind it (never through it).
    b = fresh(1);
    b.x = 80;
    g.player.x = b.x + 64;
    g.player.y = b.y + 6;
    g.player.invuln = 0;
    g.update(1 / 120, idle);
    res.bump.behind = g.player.x > b.x + 40;

    // Breaking it into stage 2: it roars, a bonus, it can't be hurt while
    // its fresh plates freeze over, and it starts stage 2 armoured.
    b = fresh(1);
    b.plates[3].hp = 0;
    b.hp = Math.floor(b.maxHp * 0.66) + 1;
    b.hitPlate = -1;
    const score0 = g.score;
    g.damage(b, 2);
    res.stage2 = { phase: b.phase, mode: b.mode, bonus: g.score - score0, openInTransition: b.T.isVulnerable(b) };
    for (let i = 0; i < 6 * 120 && b.mode !== 'fight'; i++) step(1 / 120, b);
    res.stage2.armouredAfter = b.mode === 'fight' && !b.T.isVulnerable(b);
    return res;
  });
  const w = r.warnings;
  const ok = r.armour.firstPlate && r.armour.firstPlate.untouched && !r.armour.firstPlate.open &&
    r.armour.coreHitAt !== null && r.armour.vulnerable &&
    r.bomb === '0,0,0,0,0,0' && r.laser.coreHurt > 0 && r.laser.plates.split(',').filter((x) => x === '0').length >= 1 &&
    r.rocketsArmoured !== 'sawBlade' && r.rocketsOpen === 'glacierWarden' &&
    r.refreeze1 && r.turning > 0.08 && r.turning < 0.5 &&
    r.ammo.six === 6 && r.ammo.two === 2 && r.ammo.emptyGlow === 0 && !/fan|wall/.test(r.ammo.strippedPicks) && r.ammo.strippedPicks.length > 0 &&
    r.refreeze2.grew !== null && r.refreeze2.knockedBack && r.refreeze2.closedAgain &&
    Object.values(w).every((v) => v >= 0.3) &&
    r.beam.stay === 2 && r.beam.dodge === 0 && r.beam.ice === 0 &&
    r.hailAbove >= 0 && r.hailAbove < 3 && r.blades.thrown >= 2 && r.blades.left === 0 &&
    r.blizzardPush > 40 && Object.values(r.noSafeSpot).every((n) => n > 0) &&
    r.bump.hurt === 2 && r.bump.clear && r.bump.behind &&
    r.stage2.phase === 2 && r.stage2.mode === 'transition' && r.stage2.bonus >= 1000 && !r.stage2.openInTransition &&
    r.stage2.armouredAfter && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Glacier Warden rules ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Frostbreaker (v0.33.0): its weak point is earned twice (shoot a blade
// off, then hit the core while the drill cannon fires), specials obey the
// same rules, every attack warns first, flying over its ram charge is safe,
// and there's no safe spot. v0.37.0: a broken blade stays broken, it
// overheats after full steam, never more than two attacks at once, and it
// keeps out of the left of the screen.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=4');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const { gapRow, steamJets, spotRow } = await import('/js/frostbreaker.js' + new URL(document.querySelector('script[type=module]').src).search);
    window.__ember.frozen = true;
    const g = window.__ember.game;
    const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
    const fire = { ...idle, fire: true };
    // Frostbreaker already in the fight, holding still, nothing else around.
    const fresh = (phase = 1) => {
      g.reset();
      g.runner.next = g.level.events.length;
      g.banner = null;
      g.player.entering = 0;
      g.player.x = 20;
      g.player.y = 60;
      const b = g.spawnEnemy('frostbreaker', 0, 0);
      Object.assign(b, { mode: 'fight', entered: true, taunted: true, drift: null, x: 70, phase, idle: 99, round: null });
      b.dest = b.x;
      if (phase > 1) for (const B of b.blades) B.hp = 0; // (its blades go with its nose armour)
      return b;
    };
    const hold = (b, x = 70) => {
      b.dest = x;
      b.x = x;
      b.vx = 0;
      b.idle = 99;
    };
    const step = (sec, b, input = idle, safe = true) => {
      for (let i = 0; i < sec * 120; i++) {
        if (safe) g.player.invuln = 1;
        if (b) hold(b);
        g.update(1 / 120, input);
      }
    };
    // Its drill cannon firing (the core open), held open.
    const cannon = (b) => {
      b.round = [{ name: 'drill', t: 0, wait: 0, done: false }];
    };
    // Your guns lined up with a gap: the top blade's or the lower one's
    // (a shot's middle is 6 px below your ship's top).
    const ROW = [gapRow(0), gapRow(1)];
    const lineUp = (b, row) => {
      g.player.y = b.y + ROW[row] - 6;
    };
    const blades = (b) => b.blades.map((B) => B.hp).join(',');
    const res = {};

    // Armoured: shots at the top gap's height dent the top blade, and the
    // core takes nothing; once it's off, shots reach the core only while
    // the cannon fires.
    let b = fresh();
    const full = b.blades[0].hp;
    let firstBlade = null;
    for (let i = 0; i < 3 * 120; i++) {
      g.player.invuln = 1;
      hold(b);
      lineUp(b, 0);
      g.update(1 / 120, fire);
      if (firstBlade === null && b.blades[0].hp < full) firstBlade = { untouched: b.hp === b.maxHp, open: b.T.isVulnerable(b) };
    }
    const shutHp = b.hp;
    res.armour = { firstBlade, blades: blades(b), shut: b.maxHp - shutHp };
    for (let i = 0; i < 2 * 120; i++) {
      g.player.invuln = 1;
      hold(b);
      lineUp(b, 0);
      if (!b.round) cannon(b);
      g.update(1 / 120, fire);
    }
    res.armour.coreHurt = shutHp - b.hp;
    // Through the lower gap too (its own blade off).
    b = fresh();
    b.blades[1].hp = 0;
    for (let i = 0; i < 2 * 120; i++) {
      g.player.invuln = 1;
      hold(b);
      lineUp(b, 1);
      if (!b.round) cannon(b);
      g.update(1 / 120, fire);
    }
    res.armour.lowGap = b.maxHp - b.hp;
    // Its other weak points (v0.36.0): the searchlight takes hits only while
    // it shines, the stacks only while they glow (cinder rain, stage 2 on).
    const spot = (key, attack, phase) => {
      b = fresh(phase);
      const aim = () => {
        g.player.invuln = 1;
        hold(b);
        g.player.y = b.y + spotRow(key) - 6;
      };
      for (let i = 0; i < 1.5 * 120; i++) {
        aim();
        g.update(1 / 120, fire);
      }
      const shut = b.maxHp - b.hp;
      const hp0 = b.hp;
      b.round = [{ name: attack, t: 0, wait: 0, done: false }];
      for (let i = 0; i < 2 * 120 && b.round; i++) {
        aim();
        g.update(1 / 120, fire);
      }
      return { shut, open: hp0 - b.hp };
    };
    res.spots = { search: spot('search', 'search', 1), stacks: spot('stacks', 'cinders', 2) };
    // After full steam it overheats: its hull hurts at the holes' heights
    // (and not before).
    {
      b = fresh(3);
      const aim = () => {
        g.player.invuln = 1;
        hold(b);
        g.player.x = 20;
        g.player.y = b.y + 17 - 6;
      };
      for (let i = 0; i < 1.5 * 120; i++) {
        aim();
        g.update(1 / 120, fire);
      }
      const shut = b.maxHp - b.hp;
      b.round = [{ name: 'steam', t: 0, wait: 0, done: false }];
      let before = 0;
      let during = 0;
      let hotFor = 0;
      for (let i = 0; i < 6 * 120 && b.round; i++) {
        aim();
        const hp = b.hp;
        g.update(1 / 120, fire);
        if (b.overheat) {
          during += hp - b.hp;
          hotFor += 1 / 120;
        } else before += hp - b.hp;
      }
      res.overheat = { shut, before, during, hotFor: +hotFor.toFixed(2) };
    }

    // A bomb blows both blades off at once.
    b = fresh();
    g.weapons.kind = 'bomb';
    g.weapons.ammo = 1;
    g.weapons.fire();
    step(0.5, b);
    res.bomb = blades(b);
    // The laser cuts through a blade to the core (while the cannon fires).
    b = fresh();
    lineUp(b, 0);
    cannon(b);
    g.weapons.kind = 'laser';
    g.weapons.ammo = 1;
    g.weapons.fire();
    for (let i = 0; i < 0.8 * 120; i++) {
      g.player.invuln = 1;
      hold(b);
      lineUp(b, 0);
      if (!b.round) cannon(b);
      g.update(1 / 120, idle);
    }
    res.laser = { blades: blades(b), coreHurt: b.maxHp - b.hp };
    // Rockets never chase its cinders; with a gap open and the cannon
    // firing they go straight for its core.
    b = fresh();
    g.spawnEnemy('cinder', 40, 60, { sx: 40, sy: 60, tx: 40 });
    res.rocketsArmoured = (g.nearestEnemy(20, 60) || {}).type || null;
    b.blades[0].hp = 0;
    res.rocketsGapOnly = (g.nearestEnemy(20, 60) || {}).type || null;
    b.coreOpen = true;
    res.rocketsOpen = (g.nearestEnemy(20, 60) || {}).type || null;

    // A broken blade stays broken (no welding drones since v0.37.0).
    b = fresh(1);
    b.blades[0].hp = 0;
    g.player.y = 20;
    step(8, b);
    res.stayBroken = blades(b);

    // Every attack warns first: nothing comes at you for at least 0.3 s
    // after it begins (aim line, light, digging, horn, glowing stacks, hiss).
    res.warnings = {};
    for (const name of ['drill', 'search', 'plough', 'ram', 'cinders', 'steam']) {
      b = fresh(3);
      g.player.x = 30;
      g.player.y = name === 'steam' ? 20 : 100;
      if (name === 'steam') g.player.x = b.x + steamJets()[0] - 9.5; // (over its first jet)
      b.round = [{ name, t: 0, wait: 0, done: false }];
      let first = null;
      const shots0 = g.enemyShots.length;
      for (let i = 0; i < 3 * 120 && first === null; i++) {
        g.player.invuln = 0;
        g.health = 5;
        const n = g.enemies.length;
        const h = g.health;
        g.update(1 / 120, idle);
        b.idle = 99;
        const t = (i + 1) / 120;
        if (g.enemyShots.length > shots0 || g.enemies.length > n || g.health < h || b.charging) first = t;
      }
      res.warnings[name] = first === null ? -1 : +first.toFixed(2);
    }

    // Its ram charge: flying over it is safe; low in front isn't.
    let ramX = [999, -999];
    const ram = (y) => {
      b = fresh(2);
      b.round = [{ name: 'ram', t: 0, wait: 0, done: false }];
      let hits = 0;
      const hurt = g.hurtPlayer.bind(g);
      g.hurtPlayer = (n) => {
        hits += n;
        g.player.invuln = 1;
      };
      for (let i = 0; i < 4 * 120 && b.round; i++) {
        g.player.x = 30;
        g.player.y = y;
        g.player.invuln = 0;
        g.update(1 / 120, idle);
        ramX = [Math.min(ramX[0], b.x), Math.max(ramX[1], b.x)];
      }
      g.hurtPlayer = hurt;
      return hits;
    };
    res.ram = { over: ram(66), low: ram(112) };
    // ...and it never leaves the screen: it charges almost to the left
    // edge, brakes and reverses (v0.36.0; it used to vanish off the left
    // and come back from the right).
    res.ram.minX = Math.round(ramX[0]);
    res.ram.maxX = Math.round(ramX[1]);
    res.ram.back = !b.round;

    // Its own rhythm, left alone for 90 s in each stage: never more than two
    // attacks running at once, the second of a pair starting at least 1 s
    // after the first, and (except while it rams) it keeps out of the left
    // of the screen (84 / 72 / 64 px).
    res.rhythm = {};
    for (const phase of [1, 2, 3]) {
      b = fresh(phase);
      b.idle = 0.5;
      b.x = 96;
      b.dest = undefined;
      let most = 0;
      let minX = 999;
      let steams = 0;
      let rounds = 0;
      let last = null;
      for (let i = 0; i < 90 * 120; i++) {
        g.player.invuln = 1;
        g.health = 5;
        g.player.x = 30;
        g.player.y = 60;
        g.update(1 / 120, idle);
        if (b.round && b.round !== last) {
          last = b.round;
          rounds++;
          if (b.round.some((a) => a.name === 'steam')) steams++;
          if (b.round.length > 1 && b.round[1].wait < 1) most = 99;
        }
        if (b.round) most = Math.max(most, b.round.filter((a) => !a.done && a.wait <= 0).length);
        if (!(b.round && b.round.some((a) => a.name === 'ram'))) minX = Math.min(minX, b.x);
      }
      res.rhythm[phase] = { most, minX: Math.round(minX), rounds, steams };
    }

    // No safe spot: wherever you sit (in front, high, low, far left, over
    // it, behind it), its attacks reach you within 20 s of a stage-3 fight.
    res.noSafeSpot = {};
    for (const [name, x, y] of [['front', 30, 60], ['top', 30, 12], ['low', 20, 118], ['farLeft', 1, 80], ['over', 110, 70], ['behind', 196, 118]]) {
      b = fresh(3);
      b.idle = 0.5;
      let hits = 0;
      const hurt = g.hurtPlayer.bind(g);
      g.hurtPlayer = (n) => {
        hits += n;
        g.player.invuln = 1;
      };
      for (let i = 0; i < 20 * 120; i++) {
        g.player.x = x;
        g.player.y = y;
        g.update(1 / 120, idle);
      }
      g.hurtPlayer = hurt;
      res.noSafeSpot[name] = hits;
    }

    // Bumping into it costs 2 blocks and leaves you clear of it.
    b = fresh(1);
    g.player.x = b.x + 60;
    g.player.y = b.y + 14;
    g.player.invuln = 0;
    g.health = 5;
    g.update(1 / 120, idle);
    const h = g.playerHitbox();
    res.bump = { hurt: 5 - g.health, clear: g.contact(b, h.x, h.y, h.w, h.h) === null };

    // Breaking it into stage 2: it roars, a bonus, it can't be hurt while
    // it shouts, and its blades are gone for good (its nose armour blew off).
    b = fresh(1);
    b.blades[0].hp = 0;
    b.coreOpen = true;
    b.hp = Math.floor(b.maxHp * 0.66) + 1;
    b.hitBlade = -1;
    const score0 = g.score;
    g.damage(b, 2);
    res.stage2 = { phase: b.phase, mode: b.mode, bonus: g.score - score0, openInTransition: b.T.isVulnerable(b) };
    for (let i = 0; i < 6 * 120 && b.mode !== 'fight'; i++) step(1 / 120, b);
    res.stage2.bladesAfter = b.mode === 'fight' && blades(b) === '0,0';
    return res;
  });
  const w = r.warnings;
  const ok = r.armour.firstBlade && r.armour.firstBlade.untouched && !r.armour.firstBlade.open && r.armour.shut === 0 &&
    r.armour.coreHurt > 0 && r.armour.lowGap > 0 &&
    r.bomb === '0,0' && r.laser.coreHurt > 0 && r.laser.blades.startsWith('0') &&
    r.rocketsArmoured !== 'cinder' && r.rocketsGapOnly !== 'cinder' && r.rocketsOpen === 'frostbreaker' &&
    r.stayBroken.startsWith('0') &&
    r.overheat.shut === 0 && r.overheat.before === 0 && r.overheat.during > 0 && r.overheat.hotFor >= 1.9 &&
    [1, 2, 3].every((k) => r.rhythm[k].most >= 1 && r.rhythm[k].most <= (k === 1 ? 1 : 2) && r.rhythm[k].minX >= [0, 84, 72, 64][k] - 1) &&
    r.rhythm[3].steams >= 3 &&
    Object.values(w).every((v) => v >= 0.3) &&
    r.ram.over === 0 && r.ram.low > 0 && r.ram.minX >= 5 && r.ram.maxX + 30 < 208 && r.ram.back &&
    r.spots.search.shut === 0 && r.spots.search.open > 0 && r.spots.stacks.shut === 0 && r.spots.stacks.open > 0 &&
    Object.values(r.noSafeSpot).every((n) => n > 0) &&
    r.bump.hurt === 2 && r.bump.clear &&
    r.stage2.phase === 2 && r.stage2.mode === 'transition' && r.stage2.bonus >= 1000 && !r.stage2.openInTransition &&
    r.stage2.bladesAfter && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Frostbreaker rules ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// The Siege Crawler in the new look (v0.45.0, the "Invader" paint): Rust
// Moon's boss in the new look is the Siege Crawler again; its pictures are
// painted as the level starts (none in the fight), the fight and its death
// draw them with no script error, and it's hit exactly as today: armour
// everywhere, the core only while its plates are open.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=2&look=4');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const C2 = await import('/js/crawlerart2.js' + v);
    const { bossOf } = await import('/js/levels.js' + v);
    const { useDetail } = await import('/js/detail.js' + v);
    window.__ember.frozen = true;
    const g = window.__ember.game;
    const out = { boss: bossOf(g.level), paintedAtStart: C2.crawler2Pictures() };
    const cv = document.createElement('canvas');
    cv.width = 208 * 4;
    cv.height = 144 * 4;
    const ctx = useDetail(cv.getContext('2d'));
    ctx.scale(4, 4);
    let newPics = 0;
    const draw0 = ctx.drawImage;
    ctx.drawImage = function (img, ...a) {
      if (img && img.hi && img.width === 72 && img.hi.width === 72 * 4) newPics++;
      return draw0.call(this, img, ...a);
    };
    g.runner.next = g.level.events.length;
    g.banner = null;
    g.player.entering = 0;
    const b = g.spawnEnemy('siegeCrawler', 0, 0);
    const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
    const run = (sec) => {
      for (let i = 0; i < sec * 60; i++) {
        g.player.invuln = 1;
        g.health = 5;
        g.update(1 / 60, idle);
        if (i % 4 === 0) g.draw(ctx, (n) => Math.round(n * 4) / 4);
      }
    };
    run(40);
    out.mode = b.mode;
    out.drewNew = newPics;
    out.paintedInFight = C2.crawler2Pictures() - out.paintedAtStart;
    // hit areas: the core's place blocks while shut, takes hits while open
    const T = b.T;
    const cy = b.y - b.lift + b.bob + b.sink + 28;
    Object.assign(b, { mode: 'fight', hatch: 0 });
    out.shut = T.hitTest(b, b.x + 8, cy - 1, 2, 2);
    b.hatch = 1;
    out.open = T.hitTest(b, b.x + 8, cy - 1, 2, 2);
    out.turret = T.hitTest(b, b.x + 30, b.y - b.lift + b.bob + b.sink + 10, 2, 2);
    // its weapons (v0.46.0): painted by now, and each picture covers all
    // of what hurts: the shell's and the bolt's 3-pixel square at every
    // heading, the dust wave's slope, the rock spike's column
    const G = await import('/js/crawlergear.js' + v);
    out.gearAtStart = G.gearPainted();
    const A = G.gear(4);
    const alpha = (f) => {
      const d = f.hi.getContext('2d').getImageData(0, 0, f.hi.width, f.hi.height);
      return (x, y) => d.data[(Math.floor(y * 4) * d.width + Math.floor(x * 4)) * 4 + 3] > 200;
    };
    out.bare = [];
    for (const name of ['shell', 'bolt']) {
      A[name].forEach((f, i) => {
        const on = alpha(f);
        for (let x = -1.4; x < 1.5; x += 0.25) for (let y = -1.4; y < 1.5; y += 0.25) if (!on(f.width / 2 + x, f.height / 2 + y)) { if (!out.bare.includes(name + i)) out.bare.push(name + i); }
      });
    }
    A.wave.forEach((f, i) => {
      const on = alpha(f);
      for (let c = 0; c < 12; c++) {
        const h = 14 * (1 - (c + 1) / 12) * 0.75;
        for (let y = 0.2; y < h; y += 0.25) if (!on(12 + (i < 4 ? 1 : -1) * (c + 0.5), 20 - y)) { if (!out.bare.includes('wave' + i)) out.bare.push('wave' + i); }
      }
    });
    {
      const on = alpha(A.spike);
      for (let y = 0.6; y < 26; y += 0.25) for (let x = -(y < 13 ? 0.9 : 2.9); x <= (y < 13 ? 0.9 : 2.9); x += 0.2) if (!on(8 + x, y) && y > 1) { if (!out.bare.includes('spike')) out.bare.push('spike'); }
    }
    // its drones keep apart (2 in stage 2, 3 in stage 3; in the middle,
    // near the top and near the ground), and every one fires
    out.drones = {};
    for (const [ph, n] of [[2, 2], [3, 3]]) {
      for (const py of [12, 60, 118]) {
        g.enemies = [b];
        g.enemyShots = [];
        Object.assign(b, { mode: 'fight', phase: ph, x: 128, hp: 60, supplyT: 99, attack: { name: 'drones', t: 0 }, idle: 99 });
        let gap = 99, most = 0, fired = 0;
        const seen = new Set();
        for (let i = 0; i < 60 * 7; i++) {
          Object.assign(g.player, { invuln: 1, x: py === 118 ? 90 : 30, y: py });
          g.health = 5;
          if (!b.attack) b.idle = 99;
          g.update(1 / 60, idle);
          if (i % 4 === 0) g.draw(ctx, (q) => Math.round(q * 4) / 4);
          for (const s of g.enemyShots) if (s.from === 'drone' && !seen.has(s)) { seen.add(s); fired++; }
          const d = g.enemies.filter((q) => q.type === 'drone' && !q.dead);
          most = Math.max(most, d.length);
          // (while either is taking aim; they may pass close as they fan
          // out from the bay)
          for (const p of d) for (const q of d) if (p !== q && p.mode === 'aim' && q.t > 0.5) gap = Math.min(gap, Math.max(Math.abs(p.y - q.y), Math.abs(p.x - q.x) - 3));
        }
        out.drones[ph + '@' + py] = { n: most, fired, gap: +gap.toFixed(1) };
        if (most !== n || fired !== n * 2 || gap < 10) out.dronesBad = true; // (each fires twice since v0.47.0)
      }
    }
    g.enemies = [b];
    // every stage's look, then its death
    for (const ph of [2, 3]) {
      b.phase = ph;
      run(3);
    }
    b.mode = 'dying';
    b.timer = 0;
    run(5);
    out.dead = !!b.dead;
    return out;
  });
  const ok = r.boss === 'siegeCrawler' && r.paintedAtStart >= 3 && r.paintedInFight === 0 && r.drewNew > 50 &&
    r.shut === 'block' && r.open === 'hit' && r.turret === 'block' && r.dead &&
    r.gearAtStart === 1 && r.bare.length === 0 && !r.dronesBad && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Siege Crawler in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// The Siege Crawler's harder fight (v0.47.0, the new look only): today's
// look keeps its old fight; left alone it never runs more than 1 / 2 / 2
// attacks at once, a pair's second starts at least 1 s after the first,
// every round turns up, and never three rounds in a row keep its core shut;
// the new attacks warn, and a pilot who reacts 0.3 s late can get clear of
// them from anywhere, while one who does nothing is hit; jumping up never
// hurts; and nowhere is safe within 25 s of stage 3. (v0.49.0) The furnace's
// fire finds a ship anywhere in front of it, standing still or flying
// straight on, and can be dodged from anywhere once its lines lock.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const errs = [];
  const open = async (q) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(base + q);
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__ember.play());
    await page.waitForTimeout(200);
    return page;
  };
  const old = await open('?level=2');
  const oldHp = await old.evaluate(() => {
    window.__ember.frozen = true;
    return window.__ember.game.spawnEnemy('siegeCrawler', 0, 0).maxHp;
  });
  await old.close();
  const page = await open('?level=2&look=4');
  const r = await page.evaluate(async () => {
    window.__ember.frozen = true;
    const g = window.__ember.game;
    const out = { alone: {}, hit: {}, safe: {} };
    let hits = 0;
    let when = 0;
    let now = 0;
    const hurt = g.hurtPlayer.bind(g);
    g.hurtPlayer = (n, s) => {
      if (g.playerVulnerable()) { hits += n; when = when || now; }
      hurt(n, s);
    };
    const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
    const fresh = (phase, attack, px, py) => {
      g.reset();
      g.runner.next = g.level.events.length;
      g.banner = null;
      const e = g.spawnEnemy('siegeCrawler', 0, 0);
      Object.assign(e, { x: 130, mode: 'fight', entered: true, taunted: true, phase, idle: attack ? 99 : 0.3, supplyT: 1e9, attack: attack && { name: attack, t: 0 } });
      Object.assign(g.player, { entering: 0, invuln: 0, x: px, y: py });
      hits = when = now = 0;
      return e;
    };
    const step = (input = idle) => {
      now += 1 / 60;
      g.health = 5;
      g.update(1 / 60, input);
    };
    for (const ph of [1, 2, 3]) {
      const e = fresh(ph, null, 40, 50);
      let most = 0, gap = 99, shut = 0, worst = 0, last = null, open = 0, wait = 0, longest = 0, breach = 0;
      const names = new Set();
      for (let i = 0; i < 60 * 80; i++) {
        g.player.invuln = 1;
        Object.assign(g.player, { x: 40, y: 50 });
        step();
        const a = e.attack;
        const parts = a ? a.parts || [a] : [];
        const running = parts.filter((p, n) => p.t > 0 && !p.done && !(a.finished && a.finished[n]));
        most = Math.max(most, running.length);
        if (running.length === 2 && !a.seen) { a.seen = true; gap = Math.min(gap, a.t); }
        if (a && a !== last) {
          names.add(e.last);
          shut = /cannon|drones|furnace|leap/.test(e.last) ? 0 : shut + 1;
          worst = Math.max(worst, shut);
        }
        last = a;
        // (v0.51.0: how much of the time something on it can be hurt, and
        // the longest wait; its turret's wound is the last stage's only)
        if (e.T.isVulnerable(e)) { open++; wait = 0; } else longest = Math.max(longest, ++wait);
        breach = Math.max(breach, e.breach);
      }
      out.alone[ph] = { most, gap: +gap.toFixed(2), rounds: names.size, shut: worst, open: Math.round(open / 48), longest: +(longest / 60).toFixed(1), breach: +breach.toFixed(1) };
    }
    // a pilot who sees everything 0.3 s late
    let shells = new Set();
    const pilot = (name, ph, x, y, think, sec) => {
      shells = new Set();
      const e = fresh(ph, name, x, y);
      const seen = [];
      for (let i = 0; i < sec * 60; i++) {
        if (!e.attack) e.idle = 99;
        seen.push({ stage: e.attack && e.attack.stage, x: e.x, f: e.furnace && { ...e.furnace }, sh: g.enemyShots.filter((q) => q.kind === 'shell').map((q) => ({ x: q.x, y: q.y, vx: q.vx, vy: q.vy })) });
        g.enemyShots.forEach((q) => q.kind === 'shell' && shells.add(q));
        const [dx, dy] = think(seen[Math.max(0, i - 18)], g.player);
        step({ ...idle, dx, dy });
      }
      return hits;
    };
    const spots = [];
    for (const x of [4, 30, 60, 90, 120, 160, 188]) for (const y of [14, 45, 66]) spots.push([x, y]);
    const leap = (s, p) => {
      if (s.stage === 'lock' || s.stage === 'down') return p.x + 9.5 < s.x + 38 ? [p.x + 14 > s.x + 2 ? -1 : 0, 0] : [p.x + 5 < s.x + 74 ? 1 : 0, 0];
      return [0, 0];
    };
    // (v0.49.0) the furnace's fire is aimed at you and swings after you:
    // once its lines lock, this pilot tries flying each way for the rest of
    // it and takes the one that keeps furthest out.
    let held = [0, 0], hold = 0;
    const flee = (s) => {
      if (!s.f || !s.f.locked || s.f.t > s.f.warn + 1.4) return [0, 0];
      if (hold-- > 0) return held;
      hold = 6;
      const c = g.playerCenter();
      const cx = s.x + 12, cy = g.terrain.floorY - 24;
      let best = -1e9;
      for (const d of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const n = Math.hypot(...d) || 1;
        let { x, y } = c, ang = s.f.ang, near = 20;
        for (let t = s.f.t + 0.3; t < s.f.warn + 1.4; t += 0.05) {
          x = Math.max(9, Math.min(199, x + (d[0] / n) * 4));
          y = Math.max(15, Math.min(124, y + (d[1] / n) * 4));
          if (t < s.f.warn) continue;
          ang += Math.max(-0.018, Math.min(0.018, Math.atan2(cy - y, Math.max(1, cx - x)) - ang));
          const dx = x - cx, dy = y - cy;
          const along = -dx * Math.cos(ang) - dy * Math.sin(ang);
          near = Math.min(near, along > 0 ? Math.abs(dx * Math.sin(ang) - dy * Math.cos(ang)) - 11 - along * 0.08 : 20);
        }
        if (near > best) { best = near; held = d; }
      }
      return held;
    };
    const fires = [];
    for (const x of [4, 25, 45, 60]) for (const y of [14, 45, 80, 115]) fires.push([x, y]);
    const still = () => [0, 0];
    out.hit.leapDodged = spots.filter(([x, y]) => pilot('leap', 3, x, y, leap, 4.2)).length;
    // (at the very edges there's a gap beside it, on purpose, and jumping up
    // shoves a ship at 160 into the right-hand one)
    out.hit.leapStill = spots.filter(([x, y]) => x >= 30 && x <= 120 && !pilot('leap', 3, x, y, still, 4.2)).length; // (not hit)
    out.hit.beamDodged = fires.filter(([x, y]) => { hold = 0; return pilot('furnace', 3, x, y, flee, 4); }).length;
    out.hit.beamStill = fires.filter(([x, y]) => !pilot('furnace', 3, x, y, still, 4)).length;
    out.hit.beamMoving = [[0, -1], [0, 1], [-1, 0]].filter((d) => fires.some(([x, y]) => !pilot('furnace', 3, x, y, () => d, 4))).length; // (flying straight on is no way out)
    // The cannon's volley (v0.50.0): 3 / 4 / 4 shells; standing still or
    // flying straight on is hit but never killed from full health; a pilot
    // who sees each shell 0.3 s late can dodge them all.
    const weave = (s) => {
      if (hold-- > 0) return held;
      hold = 5;
      const c = g.playerCenter();
      let best = -1e9;
      for (const d of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const n = Math.hypot(...d) || 1;
        let near = 18;
        for (const q of s.sh) {
          for (let u = 0; u < 1.1; u += 0.04) {
            const x = Math.max(9, Math.min(s.x - 22, c.x + (d[0] / n) * 80 * u));
            const y = Math.max(15, Math.min(124, c.y + (d[1] / n) * 80 * u));
            near = Math.min(near, Math.hypot(q.x + q.vx * (u + 0.3) - x, q.y + q.vy * (u + 0.3) - y));
          }
        }
        const score = near - Math.hypot(c.x + d[0] * 8 - 45, c.y + d[1] * 8 - 66) * 0.03; // (it likes the middle)
        if (score > best) { best = score; held = d; }
      }
      return held;
    };
    out.volley = [1, 2, 3].map((ph) => { pilot('cannon', ph, 40, 60, still, 5); return shells.size; }).join('/');
    const under = [1, 3].flatMap((ph) => fires.map(([x, y]) => [ph, x, y]));
    out.hit.volleyDodged = under.filter(([ph, x, y]) => { hold = 0; return pilot('cannon', ph, x, y, weave, 5); }).length;
    const lost = under.flatMap(([ph, x, y]) => [[0, 0], [0, -1]].map((d) => pilot('cannon', ph, x, y, () => d, 5)));
    out.hit.volleyLeast = Math.min(...lost);
    out.hit.volleyMost = Math.max(...lost);
    pilot('furnace', 3, 40, 118, still, 4);
    out.beamWarn = +when.toFixed(2);
    pilot('missiles', 2, 40, 60, still, 6);
    out.missileWarn = +when.toFixed(2);
    out.missileHit = hits;
    // shot down before they arrive: two hits each
    {
      fresh(2, 'missiles', 40, 60);
      for (let i = 0; i < 60 * 1.7; i++) step();
      const m = g.enemies.filter((q) => q.type === 'siegeMissile' && !q.dead);
      out.missiles = m.length;
      m.forEach((q) => { g.damage(q, 1, q.x, q.y); g.damage(q, 1, q.x, q.y); });
      out.missilesLeft = m.filter((q) => !q.dead).length;
    }
    // jumping up through you only shoves you aside
    {
      const e = fresh(3, 'leap', 150, 40);
      while (e.attack.stage !== 'hunt' && now < 3) step();
      out.jumpHurt = hits;
      // and a stage break in mid-attack leaves it standing on the ground
      const f = fresh(2, 'furnace', 40, 40);
      for (let i = 0; i < 90; i++) step();
      f.hp = f.maxHp * 0.41;
      g.damage(f, 6, f.x + 8, f.y + 28);
      out.broke = f.phase === 3 && !f.furnace && f.lift === 0;
    }
    // its turret's wound: armour while shut, hurt while open (and only there)
    {
      const e = fresh(3, null, 40, 60);
      e.idle = 99;
      const at = (dy) => e.T.hitTest(e, e.x + 24, e.y + dy, 4, 2);
      Object.assign(e, { breach: 0, hatch: 0 });
      out.wound = [at(11)];
      e.breach = 1;
      out.wound.push(at(11), e.T.isVulnerable(e), at(28), Math.round(e.T.aimPoint(e).y - e.y));
    }
    // no safe spot
    for (const [name, x, y] of [['front', 70, 96], ['top', 60, 11], ['low', 40, 119], ['farLeft', 2, 60], ['over', 150, 30], ['farRight', 190, 14]]) {
      fresh(3, null, x, y);
      for (let i = 0; i < 25 * 60 && !hits; i++) {
        Object.assign(g.player, { x, y });
        step();
      }
      out.safe[name] = hits;
    }
    return out;
  });
  const A = r.alone;
  const ok = oldHp === 210 && A[1].most === 1 && A[2].most === 2 && A[3].most === 2 && Math.min(A[2].gap, A[3].gap) >= 0.99 &&
    A[1].rounds === 3 && A[2].rounds >= 7 && A[3].rounds >= 8 && [1, 2, 3].every((n) => A[n].shut <= 2) &&
    r.hit.leapDodged === 0 && r.hit.leapStill === 0 && r.hit.beamDodged === 0 && r.hit.beamStill === 0 && r.hit.beamMoving === 0 && A[3].open >= 55 && A[3].open <= 72 && A[3].longest <= 5 && A[1].breach === 0 && A[2].breach === 0 && r.wound.join() === 'block,hit,true,block,12' && r.volley === '3/4/4' && r.hit.volleyDodged === 0 && r.hit.volleyLeast >= 2 && r.hit.volleyMost < 5 &&
    r.beamWarn >= 0.9 && r.missileWarn >= 1 && r.missileHit > 0 && r.missiles === 3 && r.missilesLeft === 0 &&
    r.jumpHurt === 0 && r.broke && Object.values(r.safe).every((n) => n > 0) && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Siege Crawler's harder fight ${JSON.stringify({ oldHp, ...r })} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// The Siege Crawler's fight stays light (v0.48.0): through all three stages
// and both breaks it never needs many drawing calls (590 a frame on average
// and 1,260 at worst before, when its body was drawn line by line), hardly
// any picture is made once the fight is on (each is a hiccup on a phone),
// none of Rust Moon's enemies are painted then, and its legs, core and
// cannon, copied from pictures, look as they did drawn from scratch.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const errs = [];
  const page = await context.newPage();
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=2&start=boss&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    window.__ember.frozen = true;
    window.__ember.play();
    window.requestAnimationFrame = () => 0; // (only this test's screen is drawn)
    await new Promise((d) => setTimeout(d, 200));
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const [{ useDetail }, M, C2, A] = await Promise.all(['detail', 'model', 'crawlerart2', 'crawlerart'].map((n) => import(`/js/${n}.js${v}`)));
    const g = window.__ember.game;
    let q = 11;
    g.rand = Math.random = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296;
    const S = 7.5;
    const cv = document.createElement('canvas');
    cv.width = 208 * S;
    cv.height = 144 * S;
    const c = useDetail(cv.getContext('2d', { alpha: false }));
    c.imageSmoothingEnabled = false;
    let calls = 0, made = 0;
    for (const n of ['drawImage', 'fill', 'stroke', 'fillRect']) {
      const f = c[n];
      c[n] = function (...a) { calls++; return f.apply(this, a); };
    }
    const make = document.createElement.bind(document);
    document.createElement = (t, ...a) => { if (t === 'canvas') made++; return make(t, ...a); };
    const { pictureWatch } = await import('/js/picture.js' + v); // (painted pictures: v0.56.1)
    pictureWatch.made = () => made++;
    const out = { avg: 0, worst: 0, made: 0, bakes: 0, stages: 0 };
    let n = 0, total = 0, at = 0, bakes = 0, left = 0;
    for (let i = 0; i < 60 * 70; i++) {
      const e = g.boss;
      g.player.invuln = 1;
      g.health = 5;
      if (e && e.mode === 'fight' && !at) { at = made; bakes = M.bakeCount(); }
      // (12 s of fighting in each stage, then it breaks into the next)
      if (e && e.mode === 'fight' && e.phase !== out.stages) { out.stages = e.phase; left = 12 * 60; }
      if (e && e.mode === 'fight' && --left <= 0 && !e.leap) {
        if (e.phase === 3) break;
        e.hatch = 1;
        e.hp = e.maxHp * e.stagesAt[e.phase - 1] + 0.5;
        g.damage(e, 1, e.x + 8, e.y + 28);
      }
      const input = { dx: 0, dy: Math.sign(Math.round(60 + Math.sin(i / 50) * 40 - g.player.y)), fire: true, special: false, tap: false };
      g.update(1 / 120, input);
      g.update(1 / 120, input);
      calls = 0;
      c.save();
      c.setTransform(S, 0, 0, S, 0, 0);
      c.beginPath();
      c.rect(0, 0, 0, 0); // (counted, not painted: quick)
      c.clip();
      g.draw(c, (z) => Math.round(z * S) / S);
      c.restore();
      if (!at) continue;
      n++;
      total += calls;
      out.worst = Math.max(out.worst, calls);
    }
    out.avg = Math.round(total / n);
    out.made = made - at;
    out.bakes = M.bakeCount() - bakes;
    document.createElement = make;
    pictureWatch.made = null;
    // its moving parts: the pictures against the same parts drawn by lines
    const paint = (fn) => {
      const p = make('canvas');
      p.width = 96 * 4;
      p.height = 72 * 4;
      const x = useDetail(p.getContext('2d'));
      x.imageSmoothingEnabled = false;
      x.scale(4, 4);
      fn(x);
      return x.getImageData(0, 0, p.width, p.height).data;
    };
    const unlike = (a, b) => {
      let shape = 0, bad = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (a[i + 3] > 128 || b[i + 3] > 128) shape++;
        if (Math.abs(a[i + 3] - b[i + 3]) > 128 || (a[i + 3] > 200 && b[i + 3] > 200 && Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 150)) bad++;
      }
      return +(bad / shape).toFixed(3);
    };
    out.legs = Math.max(...[0, 0.7, 2, 3.3, 5].flatMap((s) => [true, false].map((front) => unlike(paint((x) => C2.drawLegs(x, 12, 12, s, 1, front, 'B')), paint((x) => C2.picLegs(x, 12, 12, s, 1, front, 4))))));
    // (walking they go through 40 poses, up to a third of a pixel off; standing still they must match)
    out.standing = Math.max(...[true, false].map((front) => unlike(paint((x) => C2.drawLegs(x, 12, 12, 0, 0, front, 'B')), paint((x) => C2.picLegs(x, 12, 12, 0, 0, front, 4)))));
    out.core = Math.max(...[0, 0.3, 0.6, 1].map((o) => unlike(paint((x) => C2.drawCore(x, 20, 20, o, 0.1, false, 'B')), paint((x) => C2.picCore(x, 20, 20, o, 0.1, false, 4)))));
    out.gun = Math.max(...[2.6, 3.3, 4.2].map((a) => unlike(paint((x) => C2.drawBarrel(x, 40, 40, a, 18, 0, 'B')), paint((x) => C2.picBarrel(x, 40, 40, a, 0, 4)))));
    return out;
  });
  const ok = r.stages === 3 && r.avg < 260 && r.worst < 900 && r.made < 60 && r.bakes === 0 && r.legs < 0.2 && r.standing < 0.02 && r.core < 0.02 && r.gun < 0.08 && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Siege Crawler's fight stays light ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Rockjaw in the new look (v0.38.4): his pictures cover the whole circle
// that hurts (shut, open, every stage, rolling), nothing of his is ever
// painted on the spot (until a picture is ready the nearest ready one, or
// his old picture, stands in), his halves are ready for his death, and in
// the game (?look=4, straight to the boss) he's drawn from them with no
// script errors, through to his death.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=1&look=4&start=boss');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const RJ = await import('/js/rockjawart.js' + v);
    const M = await import('/js/model.js' + v);
    const { ROCKJAW } = await import('/js/rockart.js' + v);
    const out = {};
    // Nothing is painted on the spot: asking for a picture of a fineness
    // never painted gives none, and paints nothing.
    const before = M.bakeCount();
    out.onTheSpot = RJ.jawPicture(3, 0, 0) === null && M.bakeCount() === before;
    while (RJ.paintRockjaw(4, 1000));
    const s = RJ.rockjawArt(4);
    out.allReady = s.jaws.every((j) => j.ready()) && s.roll.ready() && s.halves.every((h) => h.ready());
    // Coverage of the circle that hurts (radius 0.93 of his 27), centred.
    const R = ROCKJAW.radius * 0.93;
    let worst = 1;
    for (const set of [...s.jaws, s.roll]) {
      for (const pic of set.pics) {
        const hi = pic.hi;
        const k = hi.width / pic.width;
        const d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data;
        const c = hi.width / 2;
        let inside = 0;
        let covered = 0;
        for (let y = 0; y < hi.height; y++) {
          for (let x = 0; x < hi.width; x++) {
            if (Math.hypot(x + 0.5 - c, y + 0.5 - c) > R * k) continue;
            inside++;
            if (d[(y * hi.width + x) * 4 + 3]) covered++;
          }
        }
        worst = Math.min(worst, covered / inside);
      }
    }
    out.coverage = Math.round(worst * 1000) / 1000;
    // Play the fight (invincible, not shooting) and kill him.
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    const cv = document.createElement('canvas');
    cv.width = 208;
    cv.height = 144;
    const ctx = cv.getContext('2d');
    const step = (secs) => {
      for (let i = 0; i < secs * 60; i++) {
        g.player.invuln = 1;
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
        if (i % 6 === 0) g.draw(ctx, (n) => Math.round(n * 2) / 2);
      }
    };
    step(16);
    const e = g.boss;
    out.boss = !!e;
    if (e) {
      // (drawn from his new pictures: his old ones are never drawn)
      const old = new Set([...ROCKJAW.frames.flat(), ...ROCKJAW.flash]);
      let oldDrawn = 0;
      const inner = ctx.drawImage;
      ctx.drawImage = function (img, ...a) {
        if (old.has(img)) oldDrawn++;
        return inner.call(this, img, ...a);
      };
      for (const [phase, attack] of [[1, 'charge'], [2, 'gravel'], [3, 'roll'], [3, 'inhale']]) {
        e.phase = phase;
        e.mode = 'fight';
        e.attack = { name: attack, t: 0 };
        step(2.5);
      }
      e.hp = 0;
      e.mode = 'dying';
      e.timer = 0;
      e.attack = null;
      e.angle = 0;
      step(3.2);
      out.oldDrawn = oldDrawn;
      out.died = e.dead === true;
      out.halvesFlying = g.fx.pieces.filter((p) => p.art.frames === s.halves[0] || p.art.frames === s.halves[1]).length;
      ctx.drawImage = inner;
    }
    return out;
  });
  const ok = r.onTheSpot && r.allReady && r.coverage >= 0.97 && r.boss && r.oldDrawn === 0 && r.died && r.halvesFlying === 2 && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Rockjaw in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Level 1's bullets in the new look (v0.38.5): every bullet picture covers
// the 3-pixel square that hurts (every heading and frame), and each of the
// six shooters, left alone with your ship in front of it, fires its own
// bullet, drawn as such (its "about to fire" glint too).
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=1&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const B = await import('/js/bullets.js' + v);
    const out = { uncovered: [] };
    const A = B.bulletArt(4);
    for (const name of Object.keys(B.BULLET_COLOR)) {
      A[name].forEach((pic, i) => {
        const hi = pic.hi;
        const k = hi.width / pic.width;
        const d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data;
        const c = hi.width / 2;
        for (let y = Math.round(c - 1.5 * k); y < Math.round(c + 1.5 * k); y++) {
          for (let x = Math.round(c - 1.5 * k); x < Math.round(c + 1.5 * k); x++) {
            if (!d[(y * hi.width + x) * 4 + 3]) {
              if (!out.uncovered.includes(name + i)) out.uncovered.push(name + i);
            }
          }
        }
      });
    }
    // Each shooter alone, your ship in front of it (invincible, not firing).
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    const cv = document.createElement('canvas');
    cv.width = 208;
    cv.height = 144;
    const ctx = cv.getContext('2d');
    const drawn = new Set();
    const inner = ctx.drawImage;
    const own = new Map();
    for (const name of Object.keys(B.BULLET_COLOR)) {
      A[name].forEach((p) => own.set(p, name));
      A.glint[name].forEach((p) => own.set(p, 'glint:' + name));
    }
    ctx.drawImage = function (img, ...a) {
      if (own.has(img)) drawn.add(own.get(img));
      return inner.call(this, img, ...a);
    };
    out.fired = {};
    for (const type of ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner']) {
      g.enemies = [];
      g.enemyShots = [];
      g.runner.events = [];
      g.player.x = 30;
      const e = g.spawnEnemy(type, 160, 70);
      for (let i = 0; i < 6 * 60; i++) {
        g.player.invuln = 1;
        g.player.y = e.y + e.h / 2 - g.player.h / 2;
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
        if (i % 3 === 0) g.draw(ctx, (n) => Math.round(n * 2) / 2);
        if (g.enemyShots.some((s) => s.from === type)) break;
      }
      for (let i = 0; i < 12; i++) {
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
        g.draw(ctx, (n) => Math.round(n * 2) / 2);
      }
      out.fired[type] = g.enemyShots.filter((s) => s.from === type).length;
    }
    out.drawn = [...drawn].sort();
    return out;
  });
  const six = ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner'];
  const ok = !r.uncovered.length && six.every((t) => r.fired[t] > 0 && r.drawn.includes(t) && r.drawn.includes('glint:' + t)) && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  level 1 bullets in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Pickups and special weapons in the new look (v0.38.6): every orb and
// capsule is drawn from its new picture and still collected by flying into
// it, the shield, drone and rockets are drawn from theirs, and the bomb and
// laser run through without a script error.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=1&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const G = await import('/js/gear.js' + v);
    const { look } = await import('/js/look.js' + v);
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    const A = G.gearArt(look.k);
    const names = new Map();
    for (const [kind, pics] of Object.entries(A.orb)) pics.forEach((p) => names.set(p, 'orb:' + kind));
    for (const [kind, pics] of Object.entries(A.capsule)) pics.forEach((p) => names.set(p, 'cap:' + kind));
    A.drone.forEach((p) => names.set(p, 'drone'));
    A.rocket.forEach((p) => names.set(p, 'rocket'));
    names.set(A.bubble, 'shield');
    const cv = document.createElement('canvas');
    cv.width = 208;
    cv.height = 144;
    const ctx = cv.getContext('2d');
    const drawn = new Set();
    const inner = ctx.drawImage;
    ctx.drawImage = function (img, ...a) {
      if (names.has(img)) drawn.add(names.get(img));
      return inner.call(this, img, ...a);
    };
    const step = (n, input = {}) => {
      for (let i = 0; i < n; i++) {
        g.player.invuln = 1;
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false, ...input });
        g.draw(ctx, (q) => Math.round(q * 2) / 2);
      }
    };
    step(30);
    g.enemies = [];
    g.enemyShots = [];
    g.runner.events = [];
    const kinds = ['shield', 'repair', 'spread', 'rapid', 'wingman', 'bomb', 'rockets', 'laser', 'ammo', 'life'];
    kinds.forEach((k, i) => g.pickups.push({ kind: k, x: 100 + (i % 5) * 18, y: 30 + Math.floor(i / 5) * 60, baseY: 30 + Math.floor(i / 5) * 60, t: 0.1 }));
    step(4);
    const out = { pictures: [...drawn].sort() };
    // fly into the first orb: it's taken
    const first = g.pickups[0];
    g.player.x = first.x - 4;
    g.player.y = first.y - 1;
    step(2);
    out.collected = first.taken === true || !g.pickups.includes(first);
    g.pickups = [];
    g.player.x = 30;
    g.player.y = 64;
    g.powerups.collect('shield');
    g.powerups.collect('wingman');
    g.spawnEnemy('gunner', 160, 40);
    g.weapons.kind = 'rockets';
    g.weapons.ammo = 8;
    g.weapons.fire();
    step(20);
    g.weapons.kind = 'bomb';
    g.weapons.ammo = 3;
    g.weapons.fire();
    step(30);
    g.weapons.kind = 'laser';
    g.weapons.ammo = 3;
    g.weapons.fire();
    step(30);
    out.after = [...drawn].filter((n) => ['shield', 'drone', 'rocket'].includes(n)).sort();
    return out;
  });
  const want = ['orb:shield', 'orb:repair', 'orb:spread', 'orb:rapid', 'orb:wingman', 'cap:bomb', 'cap:rockets', 'cap:laser', 'cap:ammo', 'cap:life'];
  const ok = want.every((n) => r.pictures.includes(n)) && r.collected && ['drone', 'rocket', 'shield'].every((n) => r.after.includes(n)) && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  pickups and special weapons in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// The score bar and on-screen writing in the new look (v0.38.8): the
// lives are the Corsair's picture, a lost health cell is noted, the boss
// bar's pale strip waits after a hit and then eases down, and the level
// banner, a message, the warning, the name card and the level-clear screen
// all draw without a script error; today's look still draws its own.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=1&look=4&start=boss');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { lifeShip } = await import('/js/models.js' + v);
    const { look } = await import('/js/look.js' + v);
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    const cv = document.createElement('canvas');
    cv.width = 208;
    cv.height = 144;
    const ctx = cv.getContext('2d');
    // How much of the Corsair's own picture shows in each life's place in
    // the score bar with n lives left (read off the screen itself).
    const { useDetail } = await import('/js/detail.js' + v);
    const K = look.k; // (the same size when today's look is checked)
    const pic = lifeShip(K).hi;
    const want = pic.getContext('2d').getImageData(0, 0, pic.width, pic.height).data;
    const corsairs = (n) => {
      const c = document.createElement('canvas');
      c.width = 208 * K;
      c.height = 144 * K;
      const x = useDetail(c.getContext('2d'));
      x.imageSmoothingEnabled = false;
      x.scale(K, K);
      const had = g.lives;
      g.lives = n;
      g.drawHud(x);
      g.lives = had;
      let seen = 0;
      for (let i = 0; i < 3; i++) {
        const got = x.getImageData((206 - (i + 1) * 12.5) * K, K, pic.width, pic.height).data;
        let same = 0, all = 0;
        for (let j = 0; j < want.length; j += 4) {
          if (want[j + 3] < 250) continue;
          all++;
          if (Math.abs(got[j] - want[j]) + Math.abs(got[j + 1] - want[j + 1]) + Math.abs(got[j + 2] - want[j + 2]) < 12) same++;
        }
        if (same > all * 0.9) seen++;
      }
      return seen;
    };
    const step = (n) => {
      for (let i = 0; i < n; i++) {
        g.player.invuln = 1;
        g.update(1 / 60, { dx: 0, dy: 0, fire: true, special: false, tap: false });
        g.draw(ctx, (q) => Math.round(q * 2) / 2);
      }
    };
    const out = {};
    step(60); // the banner, then the warning
    out.warned = !!g.warning || g.reachedBoss;
    while (!(g.title && g.title.t > 1) && g.time < 40) step(5);
    out.nameCard = !!g.title;
    out.lives = [3, 1, 2].map(corsairs).join() === '3,1,2';
    g.showToast('HULL CRITICAL', true);
    g.player.invuln = 0;
    g.hurtPlayer(1);
    step(2);
    out.lostNoted = g.hud.lost.filter((t) => t >= 0).length === 1;
    while (!g.bossOnScreen() && g.time < 60) step(5);
    g.boss.hp = Math.round(g.boss.maxHp * 0.7);
    g.boss.flash = 0.1;
    step(3);
    const after = g.hud.trail;
    out.trailWaits = after > 0.71;
    step(150);
    out.trailEases = g.hud.trail < after && g.hud.trail >= 0.69;
    g.levelClear();
    step(240);
    out.cleared = g.state === 'clear';
    const { setLook } = await import('/js/look.js' + v);
    setLook(1);
    step(5);
    out.todayOwn = corsairs(3) === 0;
    return out;
  });
  const ok = Object.values(r).every((x) => x === true) && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  score bar and on-screen writing in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Effects: High / Low (v0.38.9): only offered in the new look, saved,
// and Low makes blasts lighter; plus your ship's new-look effects (the
// streak back in, smoke at low health, the wing fire) run without errors.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=1&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { save } = await import('/js/save.js' + v);
    const { setLook } = await import('/js/look.js' + v);
    const E = window.__ember;
    const out = {};
    E.menu.open('options');
    const ids = () => E.menu.buttons().map((b) => b.id);
    out.offered = ids().includes('effects');
    E.menu.buttons().find((b) => b.id === 'effects').act();
    out.saved = save.settings.effects === 'low' && JSON.parse(localStorage.getItem('emberDrift.save.v1')).settings.effects === 'low';
    E.frozen = true;
    E.play();
    const g = E.game;
    const blobs = () => g.fx.blobs.length;
    g.fx.blobs.length = 0;
    g.fx.explode(100, 60, 1);
    const lowBlobs = blobs();
    save.settings.effects = 'high';
    g.fx.blobs.length = 0;
    g.fx.explode(100, 60, 1);
    out.lighter = lowBlobs < blobs();
    // the ship's effects: respawn streak, smoke and fire at low health
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d');
    g.runner.events = [];
    const step = (n) => { for (let i = 0; i < n; i++) { g.enemies = []; g.enemyShots = []; g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false }); g.draw(ctx, (q) => q); } };
    step(30);
    g.respawn();
    step(60);
    g.player.invuln = 0;
    g.health = 1;
    g.fx.blobs.length = 0;
    step(60);
    out.smoke = blobs() > 5;
    setLook(1);
    E.menu.open('options');
    out.notInToday = !ids().includes('effects');
    return out;
  });
  const ok = Object.values(r).every((x) => x === true) && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Effects option and your ship's effects in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Rust Moon's enemies in the new look (v0.40.0): the Dust Pirates as
// models. Every picture stays mostly inside the enemy's box (where shots
// hit), every frame and wreck paints, each of the ten is drawn from its
// model in the game and dies without an error, the turret's lid is up
// exactly while it can be hurt, the bat's jaw drops before it spits, and a
// tunnelling crawler is still drawn as its dirt mound.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=2&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { art, wreckArt, LEVEL_MODELS } = await import('/js/models.js' + v);
    const { SPRITES } = await import('/js/sprites.js' + v);
    const { look } = await import('/js/look.js' + v);
    const k = look.k;
    const out = { outside: [] };
    const own = new Map();
    for (const [spr, name] of Object.entries(LEVEL_MODELS[2])) {
      if (name === 'carrier') continue;
      const s = SPRITES[SPRITES[spr + '_rust'] ? spr + '_rust' : spr];
      const A = art(name, k);
      for (let i = 0; i < A.frames.length; i++) {
        const f = A.frames.get(i);
        own.set(f, name + ':' + i);
        own.set(f.flash, name + ':' + i);
        const c = f.hi.getContext('2d');
        const d = c.getImageData(0, 0, f.hi.width, f.hi.height).data;
        let all = 0;
        let inn = 0;
        for (let py = 0; py < f.hi.height; py++) {
          for (let px = 0; px < f.hi.width; px++) {
            if (d[(py * f.hi.width + px) * 4 + 3] < 128) continue;
            all++;
            const gx = px / k - A.pad;
            const gy = py / k - A.pad;
            if (gx >= 0 && gy >= 0 && gx < s.width && gy < s.height) inn++;
          }
        }
        if (inn / all < 0.7) out.outside.push(name + i + ':' + Math.round((inn / all) * 100));
      }
      wreckArt(name, k).forEach((p) => p.frames.all());
    }
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    const cv = document.createElement('canvas');
    cv.width = 208;
    cv.height = 144;
    const ctx = cv.getContext('2d');
    const drawn = new Set();
    const inner = ctx.drawImage;
    ctx.drawImage = function (img, ...a) {
      if (own.has(img)) drawn.add(own.get(img).split(':')[0]);
      const tag = own.get(img);
      if (tag && tag.startsWith('weaver_rust:') && +tag.split(':')[1] >= 10) drawn.add('jaw'); // (its jaw dropped)
      return inner.call(this, img, ...a);
    };
    const step = (n, e) => {
      for (let i = 0; i < n; i++) {
        g.player.invuln = 1;
        if (e) g.player.y = Math.min(110, e.y + e.h / 2 - g.player.h / 2);
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
        g.draw(ctx, (q) => Math.round(q * 2) / 2);
        if (e && e.type === 'cliffTurret') {
          // its lid is fully up exactly while it can be hurt
          if (e.open !== (e.lid === 1)) out.lidWrong = true;
          if (e.open) out.lidOpened = true;
        }
      }
    };
    out.died = [];
    for (const type of ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner', 'raider', 'cliffTurret', 'dustSkimmer', 'mortarCrawler']) {
      g.enemies = [];
      g.enemyShots = [];
      g.runner.events = [];
      g.terrain.spires = [];
      g.player.x = 30;
      const y = type === 'cliffTurret' || type === 'mortarCrawler' ? 100 : 60;
      const e = g.spawnEnemy(type, 150, y);
      step(150, e);
      // (if it has gone already, a fresh one dies instead)
      const victim = g.enemies.includes(e) && !e.dead ? e : g.spawnEnemy(type, 150, y);
      g.killEnemy(victim);
      if (victim.dead) out.died.push(type);
      step(60);
    }
    // a tunnelling crawler: its mound, not its model
    g.enemies = [];
    const c = g.spawnEnemy('mortarCrawler', 120, 100);
    c.under = true;
    out.moundNotModel = g.modelOf(c) === null;
    out.drawn = [...drawn].sort();
    return out;
  });
  const want = ['crawler', 'drifter_rust', 'gunner_rust', 'jaw', 'raider', 'seeker_rust', 'skimmer', 'sniper_rust', 'spinner_rust', 'turret', 'weaver_rust'];
  const ok = !r.outside.length && want.every((n) => r.drawn.includes(n)) && r.died.length === 10 && r.moundNotModel && r.lidOpened && !r.lidWrong && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Rust Moon's enemies in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Frostring's enemies in the new look (v0.54.0): the Ice Harvesters as
// models. Every picture stays mostly inside the enemy's box (where shots
// hit), every frame and wreck paints, each one is drawn from its model in
// the game and dies without an error; the Rime Guard's crystal cracks hit by
// hit, the grub's mouth opens before it spits, the core drill's sight lights
// as it aims, the hauler lets go of its mines, a mine flashes once armed,
// and a Prism snaps into its upper and lower halves.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=3&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { art, wreckArt, hasWreck, warm, LEVEL_MODELS } = await import('/js/models.js' + v);
    const { SPRITES } = await import('/js/sprites.js' + v);
    const { look, setLook } = await import('/js/look.js' + v);
    const k = look.k;
    const out = { outside: [] };
    const own = new Map();
    for (const [spr, name] of [...Object.entries(LEVEL_MODELS[3]), ['rimeGuard', 'rimeGuard']]) {
      if (name === 'carrier') continue;
      const s = SPRITES[SPRITES[spr + '_frost'] ? spr + '_frost' : spr];
      const A = art(name, k);
      for (let i = 0; i < A.frames.length; i++) {
        const f = A.frames.get(i);
        own.set(f, name + ':' + i);
        own.set(f.flash, name + ':flash');
        const d = f.hi.getContext('2d').getImageData(0, 0, f.hi.width, f.hi.height).data;
        let all = 0;
        let inn = 0;
        for (let py = 0; py < f.hi.height; py++) {
          for (let px = 0; px < f.hi.width; px++) {
            if (d[(py * f.hi.width + px) * 4 + 3] < 128) continue;
            all++;
            const gx = px / k - A.pad;
            const gy = py / k - A.pad;
            if (gx >= 0 && gy >= 0 && gx < s.width && gy < s.height) inn++;
          }
        }
        if (!all || inn / all < 0.7) out.outside.push(name + i + ':' + Math.round((inn / all) * 100));
      }
      if (hasWreck(name)) wreckArt(name, k).forEach((p) => p.frames.all());
    }
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    const cv = document.createElement('canvas');
    cv.width = 208;
    cv.height = 144;
    const ctx = cv.getContext('2d');
    const drawn = new Set();
    const seen = new Set();
    const inner = ctx.drawImage;
    ctx.drawImage = function (img, ...a) {
      const tag = own.get(img);
      if (tag) {
        seen.add(tag);
        drawn.add(tag.split(':')[0]);
      }
      return inner.call(this, img, ...a);
    };
    const step = (n, e, tail = true) => {
      for (let i = 0; i < n; i++) {
        g.player.invuln = 1;
        if (e && tail) g.player.y = Math.min(110, Math.max(20, e.y + e.h / 2 - g.player.h / 2));
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
        g.draw(ctx, (q) => Math.round(q * 2) / 2);
      }
    };
    const clear = () => {
      g.enemies = [];
      g.enemyShots = [];
      g.runner.events = [];
      g.terrain.slabs = [];
      g.player.x = 30;
    };
    out.died = [];
    for (const type of ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner', 'cryoLayer', 'frostMine', 'prism', 'prismShard']) {
      clear();
      const e = g.spawnEnemy(type, 150, 60, type === 'prismShard' ? { vy: 55, vx: -14 } : {});
      step(150, e);
      const victim = g.enemies.includes(e) && !e.dead ? e : g.spawnEnemy(type, 150, 60);
      g.killEnemy(victim);
      if (victim.dead) out.died.push(type);
      step(60);
    }
    // the Rime Guard: cracked hit by hit, then free (and it dies)
    clear();
    const rg = g.spawnEnemy('rimeGuard', 150, 60, {});
    step(20, rg, false);
    const cracked = [];
    for (let i = 0; i < 4; i++) {
      seen.clear();
      step(12, rg, false);
      cracked.push([...seen].filter((t) => /^rimeIced:\d/.test(t)).join());
      rg.T.shield(rg, 1, g, rg.x, rg.y);
    }
    out.cracked = cracked.join(' ');
    out.freed = !rg.frozen;
    step(240, rg);
    out.free = drawn.has('rimeGuard');
    g.killEnemy(rg);
    step(40);
    // one that's left alone flickers and thaws by itself; one rammed frozen
    clear();
    const slow = g.spawnEnemy('rimeGuard', 150, 60, {});
    step(400, slow, false);
    out.thawed = !slow.frozen;
    const iced = g.spawnEnemy('rimeGuard', 150, 60, {});
    g.killEnemy(iced);
    step(20);
    // the grub's mouth, the drill's sight, the hauler's claws, an armed mine
    const shows = (type, opts, steps, test, tail = true) => {
      clear();
      seen.clear();
      const e = g.spawnEnemy(type, 170, 60, opts);
      step(steps, e, tail);
      return [...seen].some((t) => t.includes(':') && test(t.split(':')[0], +t.split(':')[1]));
    };
    let bite = false;
    for (let i = 0; i < 12 && !bite; i++) bite = shows('weaver', {}, 150, (n, f) => n === 'weaver_frost' && f >= 20);
    out.half = [...seen].some((t) => /^weaver_frost:1\d$/.test(t)); // (and by way of half open)
    out.bite = bite;
    out.sight = shows('sniper', {}, 200, (n, f) => n === 'sniper_frost' && f >= 6);
    out.claws = shows('cryoLayer', {}, 150, (n, f) => n === 'cryoLayer' && f === 1) && seen.has('cryoLayer:0') && seen.has('cryoLayer:2');
    g.player.x = 60;
    clear();
    seen.clear();
    const mine = g.spawnEnemy('frostMine', 50, g.player.y, { vy: 0 });
    step(20, mine, false);
    out.armed = [...seen].some((t) => /^frostMine:[4-7]/.test(t));
    // one drifting off the left edge never bursts out of sight
    clear();
    g.player.x = 6;
    const gone = g.spawnEnemy('frostMine', 3, g.player.y + 22, { vy: 0 });
    step(90, gone, false);
    out.offEdge = gone.dead && !g.enemyShots.some((q) => q.kind === 'icicle' && q.x < 0) && g.enemyShots.length === 0;
    g.player.x = 60;
    // a Prism's halves
    clear();
    const pr = g.spawnEnemy('prism', 150, 60, {});
    step(5, null);
    pr.T.onHit(pr, g, pr.x, pr.y, 1);
    g.killEnemy(pr);
    seen.clear();
    step(10);
    out.halves = [...seen].some((t) => /^prismShard:[0-3]/.test(t)) && [...seen].some((t) => /^prismShard:[4-7]/.test(t));
    out.drawn = [...drawn].sort().join();
    // nothing left to paint once the level's list is through
    let n = 0;
    while (warm(k, 50, 3) && n++ < 400);
    out.left = warm(k, 50, 3);
    // today's look still draws today's sprites
    setLook(1);
    clear();
    const old = g.spawnEnemy('drifter', 150, 60, {});
    out.today = g.modelOf(old) === null;
    setLook(4);
    return out;
  });
  const all = 'cryoLayer,drifter_frost,frostMine,gunner_frost,prism,prismShard,rimeGuard,rimeIced,seeker_frost,sniper_frost,spinner_frost,weaver_frost';
  const ok = !errs.length && !r.outside.length && r.died.length === 10 && r.cracked === 'rimeIced:0 rimeIced:1 rimeIced:2 rimeIced:3' && r.freed && r.free && r.thawed && r.bite && r.half && r.sight && r.claws && r.armed && r.offEdge && r.halves && r.drawn === all && r.left === 0 && r.today;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Frostring's enemies in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Rust Moon's bullets in the new look (v0.41.0, "scrap and gunpowder"):
// every picture covers the 3-pixel square that hurts (the mortar's bomb its
// whole 4 x 4 box), and on level 2 each
// of the nine shooters fires its own bullet and shows its own powder flash,
// and the mortar's shell is drawn as the new bomb.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=2&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const B = await import('/js/bullets.js' + v);
    const out = { uncovered: [] };
    const A = B.bulletArt(4);
    for (const [name, set] of Object.entries(A.rust)) {
      set.forEach((pic, i) => {
        const hi = pic.hi;
        const k = hi.width / pic.width;
        const d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data;
        const c = hi.width / 2;
        for (let y = Math.round(c - 1.5 * k); y < Math.round(c + 1.5 * k); y++) {
          for (let x = Math.round(c - 1.5 * k); x < Math.round(c + 1.5 * k); x++) {
            if (!d[(y * hi.width + x) * 4 + 3] && !out.uncovered.includes(name + i)) out.uncovered.push(name + i);
          }
        }
      });
    }
    // the mortar's bomb: its whole 4 x 4 box (it bursts on touch)
    A.rust.mortarShell.forEach((pic, i) => {
      const hi = pic.hi;
      const k = hi.width / pic.width;
      const d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data;
      const c = hi.width / 2;
      for (let y = Math.round(c - 2 * k); y < Math.round(c + 2 * k); y++) {
        for (let x = Math.round(c - 2 * k); x < Math.round(c + 2 * k); x++) {
          if (!d[(y * hi.width + x) * 4 + 3] && !out.uncovered.includes('shellBox' + i)) out.uncovered.push('shellBox' + i);
        }
      }
    });
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    const cv = document.createElement('canvas');
    cv.width = 208;
    cv.height = 144;
    const ctx = cv.getContext('2d');
    const drawn = new Set();
    const inner = ctx.drawImage;
    const own = new Map();
    for (const [name, set] of Object.entries(A.rust)) set.forEach((p) => own.set(p, name));
    for (const [name, set] of Object.entries(A.rustGlint)) set.forEach((p) => own.set(p, 'flash:' + name));
    ctx.drawImage = function (img, ...a) {
      if (own.has(img)) drawn.add(own.get(img));
      return inner.call(this, img, ...a);
    };
    out.fired = {};
    const shooters = { drifter: 'drifter_rust', weaver: 'weaver_rust', gunner: 'gunner_rust', seeker: 'seeker_rust', sniper: 'sniper_rust', spinner: 'spinner_rust', cliffTurret: 'turretShut', dustSkimmer: 'skimmer', raider: 'raider', mortarCrawler: 'mortarShell' };
    for (const [type, key] of Object.entries(shooters)) {
      g.enemies = [];
      g.enemyShots = [];
      g.runner.events = [];
      g.terrain.spires = [];
      g.player.x = 30;
      const ground = type === 'cliffTurret' || type === 'mortarCrawler';
      const e = g.spawnEnemy(type, type === 'mortarCrawler' ? 120 : 160, ground ? 100 : 70);
      if (type === 'weaver') e.spitAt = 1; // (one bat in three never spits)
      for (let i = 0; i < 6 * 60; i++) {
        g.player.invuln = 1;
        g.player.y = ground ? 60 : e.y + e.h / 2 - g.player.h / 2;
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
        if (i % 2 === 0) g.draw(ctx, (n) => Math.round(n * 2) / 2);
        if (drawn.has(key)) break;
      }
      for (let i = 0; i < 12; i++) {
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
        g.draw(ctx, (n) => Math.round(n * 2) / 2);
      }
      out.fired[type] = drawn.has(key);
    }
    out.drawn = [...drawn].sort();
    return out;
  });
  const flashes = ['drifter_rust', 'weaver_rust', 'gunner_rust', 'seeker_rust', 'sniper_rust', 'spinner_rust', 'turretShut', 'skimmer', 'raider', 'crawler'];
  const ok = !r.uncovered.length && Object.values(r.fired).every(Boolean) && flashes.every((n) => r.drawn.includes('flash:' + n)) && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Rust Moon's bullets in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Frostring's bullets in the new look (v0.55.0): the Ice Harvesters throw
// their tools. Every picture covers the 3-pixel square that hurts, each of
// the nine shooters fires its own and shows its own sparks (a mine flashes
// itself instead), none of it is painted in the middle of play, and the
// Glacier Warden's icicles stay as they were.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=3&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const F = await import('/js/frostbullets.js' + v);
    const out = { uncovered: [] };
    const A = F.frostBullets(4);
    for (const [name, set] of Object.entries(A.shots)) {
      set.forEach((pic, i) => {
        const hi = pic.hi;
        const k = hi.width / pic.width;
        const d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data;
        const c = hi.width / 2;
        for (let y = Math.round(c - 1.5 * k); y < Math.round(c + 1.5 * k); y++) {
          for (let x = Math.round(c - 1.5 * k); x < Math.round(c + 1.5 * k); x++) {
            if (!d[(y * hi.width + x) * 4 + 3] && !out.uncovered.includes(name + i)) out.uncovered.push(name + i);
          }
        }
      });
    }
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    const cv = document.createElement('canvas');
    cv.width = 208;
    cv.height = 144;
    const ctx = cv.getContext('2d');
    const drawn = new Set();
    const own = new Map();
    for (const [name, set] of Object.entries(A.shots)) set.forEach((p) => own.set(p, name));
    for (const [name, set] of Object.entries(A.sparks)) set.forEach((p) => own.set(p, 'sparks:' + name));
    const inner = ctx.drawImage;
    ctx.drawImage = function (img, ...a) {
      if (own.has(img)) drawn.add(own.get(img));
      return inner.call(this, img, ...a);
    };
    const step = (n, draw = 1) => {
      for (let i = 0; i < n; i++) {
        g.player.invuln = 1;
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
        if (i % draw === 0) g.draw(ctx, (q) => Math.round(q * 2) / 2);
      }
    };
    out.fired = {};
    const shooters = { drifter: 'drifter', weaver: 'weaver', gunner: 'gunner', seeker: 'seeker', sniper: 'sniper', spinner: 'spinner', rimeGuard: 'rimeIced', prismShard: 'prismShard', frostMine: 'frostMine' };
    for (const [type, key] of Object.entries(shooters)) {
      g.enemies = [];
      g.enemyShots = [];
      g.runner.events = [];
      g.terrain.slabs = [];
      g.player.x = 30;
      g.player.y = 70;
      const mine = type === 'frostMine';
      const e = g.spawnEnemy(type, mine ? 60 : 160, 70, type === 'prismShard' ? { vy: 20, vx: -14 } : type === 'drifter' ? { shooter: true } : mine ? { vy: 0 } : {});
      if (type === 'weaver') e.spitAt = 1;
      for (let i = 0; i < 10 * 60 && !drawn.has(key); i++) {
        if (!mine) g.player.y = Math.max(16, Math.min(120, e.y + e.h / 2 - g.player.h / 2));
        step(1);
      }
      step(12);
      out.fired[type] = drawn.has(key);
    }
    // the Warden's own icicles: not a mine's horns
    drawn.clear();
    g.enemies = [];
    g.enemyShots = [];
    g.shooter = null;
    g.fireShot(150, 60, Math.PI, 80, 'icicle', true);
    step(3);
    out.warden = drawn.size === 0;
    return { ...out, drawn: [...drawn], sparks: null };
  });
  // (the sparks, seen while each one charges up)
  const sparks = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { frostBullets } = await import('/js/frostbullets.js' + v);
    const A = frostBullets(4);
    const g = window.__ember.game;
    const ctx = document.createElement('canvas').getContext('2d');
    const seen = new Set();
    const own = new Map();
    for (const [name, set] of Object.entries(A.sparks)) set.forEach((p) => own.set(p, name));
    const inner = ctx.drawImage;
    ctx.drawImage = function (img, ...a) {
      if (own.has(img)) seen.add(own.get(img));
      return inner.call(this, img, ...a);
    };
    for (const type of ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner', 'rimeGuard', 'prismShard', 'frostMine']) {
      g.enemies = [];
      const e = g.spawnEnemy(type, 150, 60, {});
      e.charge = 1;
      g.draw(ctx, (q) => q);
    }
    return [...seen].sort().join();
  });
  const ok = !r.uncovered.length && Object.values(r.fired).every(Boolean) && r.warden && sparks === 'drifter,gunner,prismShard,rimeIced,seeker,sniper,spinner,weaver' && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Frostring's bullets in the new look ${JSON.stringify(r)} ${sparks} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Leaving Frostring (v0.57.0): its clear screen paints all of level 4 ahead
// (in both looks: going on used to stop a slow phone for a third of a
// second), its last line stays inside the panel, and the worlds you've left
// don't stay in memory while the one you're on does.
{
  const res = {};
  const errs = [];
  for (const look of [4, 0]) {
    const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(base + '?level=2&start=60' + (look ? '&look=4' : ''));
    await page.waitForTimeout(300);
    res[look] = await page.evaluate(async (look) => {
      window.__ember.frozen = true;
      window.__ember.play();
      window.requestAnimationFrame = () => 0;
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const [{ useDetail }, F, M, T, N] = await Promise.all(['detail', 'whitefront', 'models', 'font', 'fortress'].map((n) => import(`/js/${n}.js${v}`)));
      const g = window.__ember.game;
      const S = 4;
      const c = useDetail(Object.assign(document.createElement('canvas'), { width: 208 * S, height: 144 * S }).getContext('2d', { alpha: false }));
      const frames = (n) => { for (let i = 0; i < n; i++) { g.player.invuln = 1; g.health = 5; g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false }); c.setTransform(S, 0, 0, S, 0, 0); c.imageSmoothingEnabled = false; g.draw(c, (m) => Math.round(m * S) / S); } };
      const on = () => { g.enemies.length = 0; g.boss = null; g.levelClear(); frames(400); };
      frames(60);
      on();
      g.nextLevel();
      const out = { level3: g.level.number };
      frames(30);
      const held3 = look ? M.modelsHeld() : [];
      on();
      out.ahead = look ? !N.fortStep(4) : !F.frontStep(); // (the new look has its own battlefield, v0.58.0)
      out.fits = !look || T.textWidth(g.nextLine()) <= 148;
      g.nextLevel();
      out.level4 = g.level.number;
      frames(30);
      const held4 = look ? M.modelsHeld() : [];
      out.kept = !look || (held3.includes('drifter_frost') && held3.includes('player') && held4.includes('player'));
      out.gone = !look || (!held3.some((n) => /_rust|turret|raider/.test(n)) && !held4.some((n) => /_frost|cryoLayer|prism/.test(n)));
      return out;
    }, look);
    await context.close();
  }
  const ok = Object.values(res).every((r) => r.level3 === 3 && r.level4 === 4 && r.ahead && r.fits && r.kept && r.gone) && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  leaving Frostring for level 4 ${JSON.stringify(res)} ${errs.join(' ')}`);
  if (!ok) failures++;
}

// The graphics chip being reset in the middle of a fight (v0.56.1; the owner:
// the sky, the boss and the ship vanished while the game played on). The
// graphics process is killed for real: everything on the screen must come
// back, and no painted picture may sit on an ordinary canvas (js/picture.js).
{
  const own = await chromium.launch(); // (its own browser: this would upset the other checks)
  const context = await own.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.addInitScript(() => {
    const make = document.createElement.bind(document);
    window.__canvases = 0;
    document.createElement = (t, ...a) => {
      const e = make(t, ...a);
      if (t === 'canvas') window.__canvases++; // (the strips; never a painted picture)
      return e;
    };
  });
  const out = {};
  for (const [name, q] of [['new look', '?level=3&start=boss&look=4'], ["today's look", '?level=2']]) {
    await page.goto(base + q);
    await page.waitForFunction(() => window.__ember && window.__ember.game);
    await page.evaluate(() => {
      document.getElementById('screen').addEventListener('contextlost', () => (window.__reset = true));
      window.__ember.play();
      const g = window.__ember.game;
      const up = g.update.bind(g);
      g.update = (dt, i) => { g.player.invuln = 0; g.health = 5; g.hurtPlayer = () => {}; return up(dt, i); };
    });
    await page.waitForTimeout(name === 'new look' ? 8500 : 2500);
    // how much of the game's screen isn't plain black or its flat margins
    const seen = () => page.evaluate(() => {
      const c = document.getElementById('screen');
      const t = Object.assign(new OffscreenCanvas(90, 40)).getContext('2d');
      t.drawImage(c, 0, 0, 90, 40);
      const d = t.getImageData(20, 0, 50, 40).data;
      const kinds = new Set();
      let lit = 0;
      for (let i = 0; i < d.length; i += 4) { lit += d[i] + d[i + 1] + d[i + 2] > 30; kinds.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); }
      return [lit / (d.length / 4), kinds.size];
    });
    const before = await seen();
    const cdp = await own.newBrowserCDPSession();
    await cdp.send('Browser.crashGpuProcess').catch(() => {});
    await page.waitForTimeout(2500);
    const after = await seen();
    const n = await page.evaluate(() => [window.__reset, window.__canvases]);
    out[name] = { before: before.map((v) => +v.toFixed(2)), after: after.map((v) => +v.toFixed(2)), reset: !!n[0], canvases: n[1], ok: !!n[0] && n[1] <= 60 && after[0] > before[0] * 0.85 && after[1] > before[1] * 0.5 };
  }
  const ok = Object.values(out).every((o) => o.ok) && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  the graphics chip reset in mid-game ${JSON.stringify(out)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await own.close();
}

// The Glacier Warden in the new look (v0.56.0): the Furnace Eye. Its pictures
// are ready before it arrives, cover what hurts (its spears, its thrown
// blades) and match its hit map; the eye follows your ship; the whole fight
// and its death draw without an error, never falling back on today's
// Warden; today's look still draws today's.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=3&start=boss&look=4');
  await page.waitForFunction(() => window.__ember && window.__ember.game);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const [F, W, { useDetail }, { ENEMY_TYPES }] = await Promise.all(['furnaceeye', 'wardenart', 'detail', 'enemies'].map((n) => import(`/js/${n}.js${v}`)));
    window.__ember.frozen = true;
    await F.loadFurnace();
    window.__ember.play();
    const g = window.__ember.game;
    const out = { loaded: !!F.furnace.pic, bare: [] };
    const A = F.furnaceArt(4);
    const covered = (pic, inside) => {
      const n = pic.hi.width, k = n / pic.width;
      const d = pic.hi.getContext('2d').getImageData(0, 0, n, n).data;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (inside((x + 0.5 - n / 2) / k, (y + 0.5 - n / 2) / k) && !d[(y * n + x) * 4 + 3]) return false;
      return true;
    };
    A.spear.forEach((p, i) => { if (!covered(p, (x, y) => Math.abs(x) < 1.5 && Math.abs(y) < 1.5)) out.bare.push('spear' + i); });
    A.saw.forEach((p, i) => { if (!covered(p, (x, y) => Math.hypot(x, y) < 4)) out.bare.push('saw' + i); });
    const S = 4;
    const cv = Object.assign(document.createElement('canvas'), { width: 208 * S, height: 144 * S });
    const c = useDetail(cv.getContext('2d', { alpha: false }));
    const frame = () => { c.setTransform(S, 0, 0, S, 0, 0); c.imageSmoothingEnabled = false; g.draw(c, (n) => Math.round(n * S) / S); };
    let i = 0;
    const step = (draw = 6) => {
      const w = g.boss;
      g.player.invuln = 1;
      g.health = 5;
      const want = w ? w.y + 34 - 5 + Math.sin(i / 60) * 12 : 66;
      g.update(1 / 60, { dx: 0, dy: Math.sign(Math.round((want - g.player.y) / 2)), fire: true, special: false, tap: false });
      if (i++ % draw === 0) frame();
    };
    while (!g.boss && i < 900) step(1);
    out.handed = !g.showFirst.length;
    while (g.boss.mode !== 'fight' && i < 2000) step();
    // what's drawn against what your shots hit
    const b = Object.assign(document.createElement('canvas'), { width: 80 * S, height: 68 * S });
    const x = useDetail(b.getContext('2d'));
    x.setTransform(S, 0, 0, S, 0, 0);
    const e = g.boss;
    const at = [e.x, e.y, g.enemyShots];
    Object.assign(e, { x: 0, y: 0 });
    e.T.draw(e, x, (n) => n, g);
    Object.assign(e, { x: at[0], y: at[1] });
    const d = x.getImageData(0, 0, 80 * S, 68 * S).data;
    let hit = 0, seen = 0, both = 0;
    for (let py = 0; py < 68; py++) {
      for (let px = 0; px < 80; px++) {
        const h = !!W.wardenAt(px, py, () => true, e.hubAng);
        const s = d[((py * S + 2) * 80 * S + px * S + 2) * 4 + 3] > 0;
        hit += h; seen += s; both += h && s;
      }
    }
    out.hitDrawn = +(both / hit).toFixed(3);
    out.drawnHits = +(both / seen).toFixed(3);
    // the eye turns to your ship, wherever that is
    g.player.y = 16;
    for (let n = 0; n < 40; n++) { g.time += 1 / 60; g.draw(c, (q) => q); }
    const up = e.sight.y;
    g.player.y = 125;
    for (let n = 0; n < 40; n++) { g.time += 1 / 60; g.draw(c, (q) => q); }
    out.follows = up < -0.3 && e.sight.y > 0.3 && e.sight.y <= 0.75 && e.sight.x === undefined; // (a glance up and down: always in the middle sideways)
    // every attack of every stage, then its death
    const did = new Set();
    for (const [stage, hp] of [[1, 160], [2, 80], [3, 0]]) {
      for (let n = 0; n < 2400; n++) {
        e.hp = Math.max(e.hp, 60);
        if (e.attack) did.add(e.attack.name || e.attack.kind || String(e.attack));
        step(8);
      }
      if (stage < 3) {
        e.hp = hp;
        e.T.onHit(e, g, e.x, e.y);
      } else {
        e.plates.forEach((P) => { P.hp = P.grow = 0; P.wait = 99; });
        e.hp = 1;
        e.mode = 'fight';
        for (let n = 0; n < 1200 && g.boss; n++) { e.plates.forEach((P) => { P.hp = P.grow = 0; P.wait = 99; }); e.hp = Math.min(e.hp, 1); step(4); }
      }
      for (let n = 0; n < 200; n++) step(8);
    }
    out.stage = e.phase;
    out.did = [...did].sort().join();
    out.dead = !g.boss;
    out.fellBack = !!W.WARDEN.ready;
    out.enemies = !!ENEMY_TYPES.glacierWarden.pictures;
    return out;
  });
  await page.goto(base + '?level=3&start=boss');
  await page.waitForTimeout(300);
  const old = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const [F, W] = await Promise.all(['furnaceeye', 'wardenart'].map((n) => import(`/js/${n}.js${v}`)));
    window.__ember.frozen = true;
    window.__ember.play();
    return !F.furnace.pic && !!W.WARDEN.ready;
  });
  const ok = r.loaded && !r.bare.length && r.handed && r.hitDrawn > 0.93 && r.drawnHits > 0.85 && r.follows && r.stage === 3 && r.dead && !r.fellBack && r.did.split(',').length >= 7 && old && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  the Glacier Warden in the new look ${JSON.stringify(r)} today's kept ${old} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Rust Moon's world in the new look (v0.42.0, the dusk canyon): level 2
// in the new look draws js/canyon2.js's layers and the new spires, floor
// and spire shadows; each new spire has exactly today's outline (so it
// hits where it shows); the moving layers join up where they repeat;
// switching the look while playing draws today's canyon again; today's
// look never draws the new one.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=2&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const T = await import('/js/terrain.js' + v);
    const C2 = await import('/js/canyon2.js' + v);
    const L = await import('/js/look.js' + v);
    const D = await import('/js/detail.js' + v);
    const out = { outline: 1, seams: [] };
    // the outline: the same half-pixel cells filled as today's spire
    const mask = (pic) => {
      const hi = pic.hi;
      const k = hi.width / pic.width;
      const d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data;
      const m = [];
      for (let y = 0; y < pic.height * 2; y++) {
        for (let x = 0; x < pic.width * 2; x++) {
          const px = Math.floor((x + 0.5) * k / 2);
          const py = Math.floor((y + 0.5) * k / 2);
          m.push(d[(py * hi.width + px) * 4 + 3] > 0 ? 1 : 0);
        }
      }
      return m;
    };
    for (const [w, h, seed] of [[10, 30, 1], [14, 8, 7], [16, 74, 3], [12, 50, 11]]) {
      const a = mask(T.spireImage(w, h, seed));
      const b = mask(T.duskSpireImage(w, h, seed, 4));
      let same = 0;
      for (let i = 0; i < a.length; i++) same += a[i] === b[i] ? 1 : 0;
      out.outline = Math.min(out.outline, +(same / a.length).toFixed(3));
    }
    // the moving layers: the skyline's height where the picture ends and
    // where it starts again
    const A = C2.canyonArt(4);
    for (const name of ['vfar', 'far', 'mid']) {
      const pic = A[name];
      const hi = pic.hi;
      const d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data;
      const top = (x) => {
        for (let y = 0; y < hi.height; y++) if (d[(y * hi.width + x) * 4 + 3]) return y / 4;
        return 99;
      };
      const gap = Math.abs(top(0) - top(hi.width - 1));
      if (gap > 2.5) out.seams.push(name + ':' + gap);
    }
    window.__ember.frozen = true;
    window.__ember.play();
    const g = window.__ember.game;
    out.newBg = !!g.bg.c2;
    out.dusk = g.terrain.duskNow;
    const cv = document.createElement('canvas');
    cv.width = 1560;
    cv.height = 1080;
    const ctx = D.useDetail(cv.getContext('2d'));
    const seen = new Set();
    const floorNew = T.duskFloorTile(14, 4);
    const floorOld = T.floorTile(14);
    const inner = CanvasRenderingContext2D.prototype.drawImage;
    ctx.drawImage = ((wrapped) => function (img, ...a) {
      if (img === floorNew) seen.add('floorNew');
      if (img === floorOld) seen.add('floorOld');
      if (img && img.k === 4 && g.terrain.spires.some((s) => s.dusk === img)) seen.add('spireNew');
      if (img && g.terrain.spires.some((s) => s.img === img)) seen.add('spireOld');
      if (img && img.width && T.spireFoot && [10, 11, 12, 13, 14, 15, 16].some((w) => T.spireFoot(w, 4) === img)) seen.add('foot');
      return wrapped.call(this, img, ...a);
    })(ctx.drawImage);
    const frame = (n, tag) => {
      for (let i = 0; i < n; i++) {
        g.player.invuln = 1;
        g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
        ctx.setTransform(7.5, 0, 0, 7.5, 0, 0);
        g.draw(ctx, (q) => Math.round(q * 7.5) / 7.5);
      }
      out[tag] = [...seen].sort();
      seen.clear();
    };
    const s = g.terrain.addSpire(40, 12, 5);
    s.x = 120;
    frame(30, 'newLook');
    // switched to today's look while playing (the test link's button)
    L.setLook(1);
    g.rebuildBackground();
    out.todayBg = !g.bg.c2 && !g.terrain.duskNow;
    frame(10, 'today');
    L.setLook(4);
    g.rebuildBackground();
    frame(10, 'back');
    void inner;
    return out;
  });
  const has = (list, ...names) => names.every((n) => list.includes(n));
  const ok = r.outline >= 0.995 && !r.seams.length && r.newBg && r.dusk && has(r.newLook, 'floorNew', 'spireNew', 'foot') && !r.newLook.includes('floorOld') && !r.newLook.includes('spireOld') && r.todayBg && has(r.today, 'floorOld', 'spireOld') && !r.today.includes('floorNew') && has(r.back, 'floorNew', 'spireNew') && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Rust Moon's world in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Frostring's world in the new look (v0.53.0: the Ring of Ice, its slabs
// clusters of crystals). Only the ice you see stops shots and hurts; no
// wall of ice has a hole your ship could slip through, and every cluster
// fills most of its box; a crystal is always painted as far as it can be
// seen; the rows of bergs join up where they repeat; today's look still
// draws its slabs; and nothing of it is left to paint after level 2's clear
// screen.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=2&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    window.__ember.frozen = true;
    window.__ember.play();
    window.requestAnimationFrame = () => 0;
    await new Promise((d) => setTimeout(d, 200));
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const [{ useDetail }, I, K, T, W, L] = await Promise.all(['detail', 'ice', 'icering', 'terrain', 'furnaceeye', 'look'].map((n) => import(`/js/${n}.js${v}`)));
    const g = window.__ember.game;
    const S = 7.5;
    const cv = document.createElement('canvas');
    cv.width = 208 * S;
    cv.height = 144 * S;
    const c = useDetail(cv.getContext('2d', { alpha: false }));
    const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
    const step = () => { g.player.invuln = 1; g.health = 5; g.update(1 / 60, idle); };
    const frame = () => {
      c.setTransform(S, 0, 0, S, 0, 0);
      c.imageSmoothingEnabled = false;
      g.draw(c, (n) => Math.round(n * S) / S);
    };
    const out = {};
    // level 2's clear screen paints level 3
    g.enemies.length = 0;
    g.levelClear();
    for (let i = 0; i < 300; i++) { step(); frame(); }
    out.ahead = !K.ringStep(4) && !W.furnaceStep(4);
    g.nextLevel();
    out.level = g.level.number;
    // walls and clusters
    const t = new T.Terrain(0, { frost: true });
    let q = 9;
    const rand = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
    out.holes = 0;
    out.leastFull = 1;
    for (let n = 0; n < 240; n++) {
      t.slabs.length = 0;
      const wall = n % 2;
      const w = wall ? 14 + Math.floor(rand() * 7) : 14 + Math.floor(rand() * 31);
      const h = wall ? 8 + rand() * 84 : 10 + Math.floor(rand() * 35);
      const s = t.addSlab({ w, h, y: 20, x: 60, seed: 1 + Math.floor(rand() * 999) });
      if (!s) { out.unplaced = (out.unplaced || 0) + 1; continue; }
      out.leastFull = Math.min(out.leastFull, s.shape.mask.reduce((a, b) => a + b, 0) / (w * h));
      if (!wall || h < 12) continue;
      // your ship's 9 x 5 box flown straight at it, at every height
      for (let y = s.y; y <= s.y + h - 5; y += 0.5) { // (heights as they come: rarely whole)
        let stopped = false;
        for (let x = s.x + w; x > s.x - 9 && !stopped; x -= 1) stopped = !!t.hits(x, y, 9, 5);
        if (!stopped) out.holes++;
      }
    }
    out.leastFull = +out.leastFull.toFixed(2);
    // what stops a shot is what's drawn
    out.wrong = 0;
    for (let n = 0; n < 20; n++) {
      t.slabs.length = 0;
      const s = t.addSlab({ w: 30, h: 26, y: 20, x: 60, seed: n + 1 });
      const pic = new I.IcePicture(s.shape, 4).all();
      const d = pic.hi.getContext('2d').getImageData(0, 0, 120, 104).data;
      for (let y = 1; y < 25; y++) for (let x = 1; x < 29; x++) {
        const drawn = d[((y * 4 + 2) * 120 + x * 4 + 2) * 4 + 3] > 0;
        if (drawn !== !!t.slabAt(s.x + x + 0.25, s.y + y + 0.25, 0.5, 0.5)) out.wrong++;
      }
    }
    out.wrong = +(out.wrong / (20 * 24 * 28)).toFixed(3);
    // played for a while: always painted as far as it's seen
    out.unseen = 0;
    out.crystals = 0;
    const known = new Set();
    for (let i = 0; i < 60 * 40; i++) {
      step();
      frame();
      for (const s of g.terrain.slabs) {
        if (!known.has(s)) known.add(s);
        if (s.y > 12 - s.h && s.y < 144 && s.ice && !s.ice.done && s.ice.col < (208 - s.x) * 4 - 1) out.unseen++;
      }
    }
    out.crystals = known.size;
    // the rows of bergs join up
    const A = K.ringArt(4);
    out.seam = 0;
    for (const R of A.rows) {
      const hi = R.pic.hi;
      const x = hi.getContext('2d');
      const a = x.getImageData(hi.width - 1, 0, 1, hi.height).data, b = x.getImageData(0, 0, 1, hi.height).data;
      let d = 0;
      for (let y = 0; y < hi.height; y++) if ((a[y * 4 + 3] > 0) !== (b[y * 4 + 3] > 0)) d++;
      out.seam = Math.max(out.seam, d);
    }
    // a cluster shatters into tumbling crystals; today's look draws slabs
    const s = g.terrain.slabs.find((q2) => !q2.dead) || g.terrain.addSlab({ w: 30, h: 26, y: 60, x: 100, seed: 3 });
    g.fx.pieces.length = 0;
    g.chipSlab(s, 99, s.x, s.y);
    out.splinters = g.fx.pieces.length;
    for (let i = 0; i < 80; i++) { step(); frame(); }
    L.setLook(0);
    const old = g.terrain.addSlab({ w: 20, h: 16, y: 60, x: 230, seed: 3 });
    for (let i = 0; i < 20; i++) { step(); frame(); }
    out.today = !!(old && old.img && !old.ice);
    L.setLook(4);
    for (let i = 0; i < 20; i++) { step(); frame(); }
    return out;
  });
  const ok = r.ahead && r.level === 3 && r.holes === 0 && r.leastFull > 0.55 && r.wrong < 0.02 && r.unseen === 0 && r.crystals > 4 && r.seam <= 4 && r.splinters > 1 && r.today && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Frostring's world in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// Smooth going (v0.52.0, the new look): the slow far layers of levels 1 and
// 2 are repainted a strip a frame, never more, and the strips fit together
// exactly; Rust Moon's canyon, bullets, boss and enemies are painted during
// level 1's clear screen, so nothing is left to paint as it starts; and what
// the game says when you die names the world you're on.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + '?level=1&look=4');
  await page.waitForTimeout(300);
  const r = await page.evaluate(async () => {
    window.__ember.frozen = true;
    window.__ember.play();
    window.requestAnimationFrame = () => 0; // (the live screen stops: only the drawing below counts)
    await new Promise((d) => setTimeout(d, 200));
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const [{ useDetail }, { Strips }, M] = await Promise.all(['detail', 'strips', 'model'].map((n) => import(`/js/${n}.js${v}`)));
    const g = window.__ember.game;
    const S = 8; // (a whole number of screen pixels for each of the art's: at others, which side a pixel on the line falls is a matter of rounding)
    const cv = document.createElement('canvas');
    cv.width = 208 * S;
    cv.height = 144 * S;
    const c = useDetail(cv.getContext('2d', { alpha: false }));
    const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
    let painted = 0;
    let paint = null;
    const strip = Strips.prototype.strip;
    Strips.prototype.strip = function (s, p) { painted++; paint = p; return strip.call(this, s, p); };
    const frame = () => {
      g.player.invuln = 1;
      g.update(1 / 60, idle);
      painted = 0;
      c.setTransform(S, 0, 0, S, 0, 0);
      c.imageSmoothingEnabled = false;
      g.draw(c, (n) => Math.round(n * S) / S);
      return painted;
    };
    const out = { most: [], misfit: [] };
    const strips = () => {
      for (let i = 0; i < 9; i++) frame(); // (part way through the next set)
      let most = 0;
      for (let i = 0; i < 40; i++) most = Math.max(most, frame());
      out.most.push(most);
      // a set just finished against the same thing painted in one go
      const slow = (g.bg.b2 || g.bg.c2).slow;
      while (slow.age !== 5) frame();
      const whole = document.createElement('canvas');
      whole.width = slow.W;
      whole.height = slow.H;
      const w = whole.getContext('2d', { alpha: false });
      paint(w, slow.at);
      let bad = 0;
      for (const s of slow.next) {
        const a = s.x.getImageData(0, 0, slow.W, s.pic.height).data;
        const b = w.getImageData(0, s.y, slow.W, s.pic.height).data;
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) bad++;
      }
      out.misfit.push(bad);
    };
    strips();
    // level 1's clear screen: 6 seconds of it
    g.enemies.length = 0;
    g.levelClear();
    for (let i = 0; i < 360; i++) frame();
    out.clear = g.state;
    const b0 = M.bakeCount();
    let made = 0;
    const make = document.createElement.bind(document);
    document.createElement = (t, ...a) => { if (t === 'canvas') made++; return make(t, ...a); };
    const { pictureWatch } = await import('/js/picture.js' + v); // (painted pictures: v0.56.1)
    pictureWatch.made = () => made++;
    g.nextLevel();
    out.madeAtStart = made; // (a few of the score bar's, the background's own)
    for (let i = 0; i < 60; i++) frame();
    document.createElement = make;
    pictureWatch.made = null;
    out.bakes = M.bakeCount() - b0;
    out.level = g.level.number;
    strips();
    // what it says
    const said = new Set();
    for (let i = 0; i < 80; i++) {
      g.state = 'playing';
      g.lives = 3;
      g.boss = null;
      g.killPlayer();
      said.add(g.quip);
      g.player.invuln = 0;
      g.health = 5;
    }
    out.belt = [...said].filter((q) => /BELT/.test(q)).length;
    out.moon = [...said].filter((q) => /MOON/.test(q)).length;
    return out;
  });
  const ok = r.most.join() === '1,1' && r.misfit.join() === '0,0' && r.clear === 'clear' && r.level === 2 && r.bakes === 0 && r.madeAtStart < 25 && r.belt === 0 && r.moon === 1 && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  smooth going in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// The White Front's world in the new look (v0.58.0): the Last Fortress. All of
// it is scenery (the same dice play out exactly the same game with and
// without it), its layers join up where they repeat, its far strips fit together,
// nothing of it is painted in the middle of play, and what's far off stays
// paler than the Iron Wolves.
{
  const res = {};
  const errs = [];
  // (bare: the new look with no scenery at all)
  for (const look of ['new', 'bare', 'today']) {
    const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(base + '?level=4' + (look === 'today' ? '' : '&look=4'));
    await page.waitForFunction(() => window.__ember && window.__ember.game);
    res[look] = await page.evaluate(async (look) => {
      window.__ember.frozen = true;
      window.__ember.play();
      window.requestAnimationFrame = () => 0;
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const [{ useDetail }, F, { Strips }, { pictureWatch }, { SPRITES }, { Menu }] = await Promise.all(['detail', 'fortress', 'strips', 'picture', 'sprites', 'menu'].map((n) => import(`/js/${n}.js${v}`)));
      const g = window.__ember.game;
      const S = 8;
      const c = useDetail(Object.assign(document.createElement('canvas'), { width: 208 * S, height: 144 * S }).getContext('2d', { alpha: false }));
      let q = 77;
      g.rand = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
      const draw = () => { c.setTransform(S, 0, 0, S, 0, 0); c.imageSmoothingEnabled = false; g.draw(c, (m) => Math.round(m * S) / S); };
      const out = { world: g.bg.f2 ? 'fortress' : g.bg.wf ? 'today' : '?' };
      if (look === 'bare') g.bg = { update() {}, draw() {}, drawFront() {} };
      if (look === 'today') return out;
      let made = 0, strips = 0, most = 0;
      const strip = Strips.prototype.strip;
      let paint = null;
      Strips.prototype.strip = function (s, p) { strips++; paint = p; return strip.call(this, s, p); };
      // 40 seconds of play, drawn now and then
      for (let i = 0; i < 2400; i++) {
        g.player.invuln = 1;
        g.health = 5;
        g.update(1 / 60, { dx: 0, dy: Math.sign(Math.sin(i / 40)), fire: i % 90 < 45, special: false, tap: false });
        if (i % 12) continue;
        strips = 0;
        if (i > 1200) { pictureWatch.made = () => { if (/fortress/.test(new Error().stack)) made++; }; }
        draw();
        pictureWatch.made = null;
        if (i > 12) most = Math.max(most, strips);
      }
      out.game = [g.score, g.enemies.length, g.enemies.map((e) => Math.round(e.x * 10) + Math.round(e.y * 10)).join()].join('/');
      if (look === 'bare') return out;
      out.made = made;
      out.most = most;
      // the strips against the same thing painted in one go
      const slow = g.bg.f2.slow;
      while (slow.age !== 5) { g.bg.f2.update(1 / 60); draw(); }
      const w = Object.assign(document.createElement('canvas'), { width: slow.W, height: slow.H }).getContext('2d', { alpha: false });
      paint(w, slow.at);
      out.misfit = 0;
      for (const s of slow.next) {
        const a = s.x.getImageData(0, 0, slow.W, s.pic.height).data, b = w.getImageData(0, s.y, slow.W, s.pic.height).data;
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) out.misfit++;
      }
      // the joins: the last column and the first no less alike than two
      // columns side by side usually are
      const A = F.fortArt(4);
      out.joins = {};
      for (const n of ['deck', 'city', 'wall', 'field', 'plain', 'snow']) {
        const p = A[n].hi, d = p.getContext('2d').getImageData(0, 0, p.width, p.height).data;
        const gap = (x0, x1) => {
          let t = 0;
          for (let y = 0; y < p.height; y++) for (let j = 0; j < 4; j++) t += Math.abs(d[(y * p.width + x0) * 4 + j] - d[(y * p.width + x1) * 4 + j]);
          return t / p.height;
        };
        // (two whole dots apart: single dots alternate with the dither)
        const usual = [];
        for (let x = 8; x < p.width - 8; x += 13) usual.push(gap(x - (x % 4), x - (x % 4) + 4));
        usual.sort((a, b) => a - b);
        // (the wall repeats every 26: its first pier's edge falls on the join)
        out.joins[n] = gap(p.width - 4, 0) <= Math.max(usual[Math.floor(usual.length * 0.97)], n === 'wall' ? gap(100, 104) * 1.1 : 0) + 1;
      }
      // how light things are, on average
      const light = (p) => {
        const d = p.getContext('2d').getImageData(0, 0, p.width, p.height).data;
        let t = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { t += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; n++; }
        return t / n;
      };
      const wolves = ['wolfDart', 'wolfHound', 'shelfSkiff', 'crestBomber'].map((n) => SPRITES[n]).filter(Boolean);
      out.wolves = wolves.length;
      const wolf = Math.max(...wolves.map((s) => light(s.hi)));
      out.paler = Math.round(Math.min(...A.ships.map((s) => light(s.canvas.hi)), light(A.city.hi), light(A.wall.hi), ...Object.values(A.things).map((t) => light(t.pic.hi))) - wolf);
      // the ending, over the fortress
      out.end = typeof Menu === 'function';
      if (out.end) { const m = Object.create(Menu.prototype); m.t = 3; m.info = { score: 10 }; try { c.setTransform(S, 0, 0, S, 0, 0); m.drawEnd(c); } catch (e) { out.end = String(e); } }
      return out;
    }, look);
    await context.close();
  }
  const r = res.new;
  const ok = r.world === 'fortress' && res.today.world === 'today' && r.game === res.bare.game && r.made === 0 && r.most === 1 && r.misfit === 0 && Object.values(r.joins).every(Boolean) && r.wolves === 4 && r.paler > 30 && r.end === true && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  the White Front's world in the new look ${JSON.stringify(res)} ${errs.join(' ')}`);
  if (!ok) failures++;
}

// The Iron Wolves in the new look (v0.59.0): their picture loads as level 4
// starts, every frame fits its enemy's box, all nine are drawn from it doing
// everything they do and break into their own pieces, the Flak Star's barrels
// point where its shots go, and drawing them never changes the game.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const errs = [];
  const run = async (look) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(base + `?level=4&look=${look}`);
    await page.evaluate(() => { window.__ember.frozen = true; window.__ember.play(); window.requestAnimationFrame = () => 0; });
    await page.waitForTimeout(500);
    const r = await page.evaluate(async () => {
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const [{ useDetail }, I, M, { pictureWatch }, { SPRITES }, { Game }] = await Promise.all(['detail', 'ironwolves', 'ironmap', 'picture', 'sprites', 'game'].map((n) => import(`/js/${n}.js${v}`)));
      const g = window.__ember.game;
      const S = 8;
      const c = useDetail(Object.assign(document.createElement('canvas'), { width: 208 * S, height: 144 * S }).getContext('2d', { alpha: false }));
      const draw = () => { c.setTransform(S, 0, 0, S, 0, 0); c.imageSmoothingEnabled = false; g.draw(c, (m) => Math.round(m * S) / S); };
      const out = { loaded: !!I.iron.pic };
      if (!out.loaded) { draw(); return out; }
      // every frame: how much of it is inside its enemy's box, at worst
      const K = M.IRON_K, pic = I.iron.pic, px = pic.getContext('2d').getImageData(0, 0, pic.width, pic.height).data;
      out.inside = {};
      out.sizes = [];
      for (const [id, m] of Object.entries(M.IRON_MAP)) {
        const spr = SPRITES[id];
        if (spr.width !== m.box[0] || spr.height !== m.box[1]) out.sizes.push(id);
        let worst = 1;
        for (const [sx, sy, w, h, x0, y0] of m.frames) {
          let all = 0, within = 0;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (px[((sy + y) * pic.width + sx + x) * 4 + 3] < 200) continue;
            all++;
            if (x + x0 >= 0 && x + x0 < m.box[0] * K && y + y0 >= 0 && y + y0 < m.box[1] * K) within++;
          }
          worst = Math.min(worst, all ? within / all : 0);
        }
        out.inside[id] = +worst.toFixed(2);
      }
      // each on its own: what it draws, then how it dies
      const used = {};
      const old = [];
      const spare = c.drawImage;
      const names = new Map(Object.keys(M.IRON_MAP).flatMap((n) => ['', 'Open', 'Flash', 'OpenFlash'].map((q) => [SPRITES[n + q], n])));
      const at = new Map(Object.entries(M.IRON_MAP).flatMap(([id, m]) => m.frames.map((f, i) => [f[0] + ',' + f[1], id + ':' + i])));
      c.drawImage = (img, ...a) => {
        if (img === pic) { const n = at.get(a[0] + ',' + a[1]); if (n) (used[n.split(':')[0]] ??= new Set()).add(n); else old.push('unknown frame'); }
        else if (names.has(img)) old.push(names.get(img));
        return spare(img, ...a);
      };
      let made = 0;
      out.pieces = {};
      out.aligned = [];
      const step = () => { g.player.invuln = 1; g.health = 5; g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false }); };
      g.runner.update = () => {};
      for (let i = 0; i < 150; i++) step();
      for (const id of ['wolfDart', 'needleWing', 'wakeHunter', 'crestBomber', 'wolfHound', 'flakStar', 'shelfSkiff', 'snowRoller', 'rocketSled']) {
        g.enemies = [];
        g.enemyShots = [];
        g.player.x = 20;
        const e = g.spawnEnemy(id, 205, 60, id === 'wolfHound' ? { spitAt: 0.8 } : {});
        for (let i = 0; i < 640 && !e.dead && e.x > -30; i++) {
          g.player.y = 60 + Math.sin(i / 50) * 45;
          const n = e.n;
          step();
          if (id === 'flakStar' && e.n > n) {
            const off = (n * Math.PI) / 8 - (e.rot + (e.slip || 0)), q = Math.PI / 4;
            out.aligned.push(Math.abs(off - Math.round(off / q) * q));
          }
          if (i === 40) g.enemies.forEach((z) => (z.flash = 0.05));
          if (i % 2) { pictureWatch.made = () => { if (/ironwolves/.test(new Error().stack)) made++; }; draw(); pictureWatch.made = null; }
        }
        g.enemies = [];
        g.enemyShots = [];
        g.fx.reset();
        g.deaths = [];
        const d = g.spawnEnemy(id, 120, 60);
        step();
        g.killEnemy(d);
        out.pieces[id] = g.fx.pieces.length;
        for (let i = 0; i < 80; i++) { step(); if (i % 4 === 0) draw(); }
      }
      c.drawImage = spare;
      out.frames = Object.fromEntries(Object.entries(used).map(([n, q]) => [n, q.size + '/' + M.IRON_MAP[n].frames.length]));
      out.old = [...new Set(old)];
      out.made = made;
      // the same dice, drawn and not drawn: the same game
      const play = (seen) => {
        let q = 4321;
        const G = new Game({ startAt: 100, level: 4 });
        G.rand = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
        G.start?.();
        for (let i = 0; i < 1500; i++) {
          G.player.invuln = 1;
          G.health = 5;
          G.update(1 / 60, { dx: 0, dy: Math.sign(Math.sin(i / 40)), fire: i % 90 < 45, special: false, tap: false });
          if (seen && i % 3 === 0) { c.setTransform(S, 0, 0, S, 0, 0); G.draw(c, (m) => Math.round(m * S) / S); }
        }
        return [G.score, G.enemies.length, G.enemies.map((e) => Math.round(e.x * 10) + '/' + Math.round(e.y * 10)).join()].join('|');
      };
      const a = play(true), b = play(false);
      out.same = a === b;
      out.game = a.slice(0, 40);
      new Game({ level: 1 });
      out.letGo = !I.iron.pic;
      return out;
    });
    await page.close();
    return r;
  };
  const [r, today] = await Promise.all([run(4), run(1)]);
  await context.close();
  const ok = r.loaded && !today.loaded && !r.sizes.length && Object.values(r.inside).every((q) => q >= 0.55) && Object.keys(r.frames).length === 11 && !r.old.length && r.made <= 1 &&
    Object.values(r.pieces).every((n) => n >= 2) && r.aligned.length === 3 && Math.max(...r.aligned) < 0.08 && r.same && r.letGo && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  the Iron Wolves in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
}

// The Iron Wolves' bullets and warnings in the new look (v0.60.0): every
// picture covers what hurts and stays a sensible size, all of them are painted
// as level 4 starts, each Wolf fires its own and shows its own flash.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const errs = [];
  const run = async (look) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(base + `?level=4&look=${look}`);
    await page.evaluate(() => { window.__ember.frozen = true; window.__ember.play(); window.requestAnimationFrame = () => 0; });
    await page.waitForTimeout(500);
    const r = await page.evaluate(async () => {
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const [{ useDetail }, B, { pictureWatch }, { isNew }] = await Promise.all(['detail', 'wolfbullets', 'picture', 'look'].map((n) => import(`/js/${n}.js${v}`)));
      const g = window.__ember.game;
      const k = 4;
      const c = useDetail(Object.assign(document.createElement('canvas'), { width: 208 * k, height: 144 * k }).getContext('2d', { alpha: false }));
      const draw = () => { c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingEnabled = false; g.draw(c, (m) => Math.round(m * k) / k); };
      const out = {};
      let made = 0;
      const A = B.wolfBullets(k);
      if (isNew()) {
        pictureWatch.made = () => made++;
        for (const list of [A.shots, A.warn]) for (const n of Object.keys(list)) void list[n];
        pictureWatch.made = null;
        out.late = made; // (painted already, as the level started)
        made = 0;
        out.bare = [];
        out.area = 0;
        for (const [name, set] of Object.entries(A.shots)) {
          set.forEach((pic, i) => {
            const hi = pic.hi, d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data, m = hi.width / 2;
            const [y0, y1] = name === 'rocket' ? [-4, 3] : [-1.5, 1.5]; // (a rocket hurts only coming straight down, 3 x 7)
            let n = 0, solid = 0;
            for (let q = 3; q < d.length; q += 4) if (d[q] > 250) solid++;
            if (!i) out.area += solid / k / k / 8;
            if (name === 'rocket' && i >> 1 !== 4) return;
            for (let y = m + y0 * k; y < m + y1 * k; y++) for (let x = m - 1.5 * k; x < m + 1.5 * k; x++) if (d[(y * hi.width + x) * 4 + 3] < 250) n++;
            if (n) out.bare.push(name + i);
          });
        }
        out.area = +out.area.toFixed(1);
      }
      const who = new Map();
      if (isNew()) for (const [q, list] of [['', A.shots], ['!', A.warn]]) for (const [n, set] of Object.entries(list)) set.forEach((p) => who.set(p, q + n));
      const spare = c.drawImage;
      let seen = new Set();
      c.drawImage = (img, ...a) => { if (who.has(img)) seen.add(who.get(img)); return spare(img, ...a); };
      const step = () => { g.player.invuln = 1; g.health = 5; g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false }); };
      g.runner.update = () => {};
      for (let i = 0; i < 150; i++) step();
      out.each = {};
      for (const id of ['wolfDart', 'needleWing', 'wakeHunter', 'crestBomber', 'wolfHound', 'flakStar', 'shelfSkiff', 'snowRoller', 'rocketSled']) {
        g.enemies = [];
        g.enemyShots = [];
        g.player.x = 20;
        g.player.y = 40;
        seen = new Set();
        const e = g.spawnEnemy(id, 205, 60, id === 'wolfHound' ? { spitAt: 0.8 } : {});
        for (let i = 0; i < 560 && e.x > -30; i++) {
          step();
          if (i % 2) { pictureWatch.made = () => { if (/wolfbullets/.test(new Error().stack)) made++; }; draw(); pictureWatch.made = null; }
        }
        out.each[id] = [...seen].sort().join(' ');
      }
      out.made = made;
      return out;
    });
    await page.close();
    return r;
  };
  const [r, today] = await Promise.all([run(4), run(1)]);
  await context.close();
  const want = { wolfDart: '!wolfDart tracer', needleWing: '!needleWing rail', wakeHunter: '!wakeHunter', crestBomber: '!crestBomber shard', wolfHound: '!wolfHound slag', flakStar: '!flakStar flak', shelfSkiff: '!shelfSkiff slug', snowRoller: '!snowRoller ice', rocketSled: '!rocketSled rocket' };
  const ok = r.late === 0 && !r.bare.length && r.area > 20 && r.area < 31 && r.made === 0 && Object.entries(want).every(([id, q]) => r.each[id] === q) && Object.values(today.each).every((q) => !q) && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  the Iron Wolves' bullets in the new look ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
}

// Frostbreaker in the new look (v0.61.0): its picture is here and painted
// before it arrives, fits today's outline (which is what your shots hit), its
// cannon and guns point the way their shots go, what it throws covers what
// hurts, it comes apart, and drawing it never changes the fight.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const errs = [];
  const run = async (look) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(base + `?level=4&start=boss&look=${look}`);
    await page.evaluate(() => { window.__ember.frozen = true; window.__ember.play(); window.requestAnimationFrame = () => 0; });
    await page.waitForTimeout(700);
    const r = await page.evaluate(async () => {
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const [{ useDetail }, F, M, B, { pictureWatch }, { Game }] = await Promise.all(['detail', 'flagship', 'frostmap', 'frostbreaker', 'picture', 'game'].map((n) => import(`/js/${n}.js${v}`)));
      const g = window.__ember.game;
      const S = 4;
      const c = useDetail(Object.assign(document.createElement('canvas'), { width: 208 * S, height: 144 * S }).getContext('2d', { alpha: false }));
      const draw = (G = g) => { c.setTransform(S, 0, 0, S, 0, 0); c.imageSmoothingEnabled = false; G.draw(c, (m) => Math.round(m * S) / S); };
      const out = { ready: F.flagReady(), early: !g.boss, news: 0, olds: 0 };
      const olds = new Set(B.buildFrostbreakerArt().hull.map((h) => h.hi));
      const pic = F.flagship.pic;
      const spare = c.drawImage;
      let used = new Set();
      c.drawImage = (img, ...a) => {
        if (pic && img === pic) { out.news++; used.add(a[0] + ',' + a[1]); }
        if (olds.has(img) || olds.has(img.hi)) out.olds++;
        return spare(img, ...a);
      };
      const step = (you) => { g.player.invuln = 1; g.health = 5; if (you) [g.player.x, g.player.y] = you; g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false }); };
      let e;
      for (let i = 0; i < 2000 && !(e && e.mode === 'fight'); i++) { step([24, 60]); e = g.enemies.find((q) => q.type === 'frostbreaker'); if (i % 4 === 0) draw(); }
      if (!pic) { draw(); return out; }
      // its hull against today's outline, a game pixel at a time
      const K = M.FLAG_K, dots = (p, m) => p.getContext('2d').getImageData(m[0], m[1], m[2], m[3]).data;
      const A = B.buildFrostbreakerArt();
      out.fits = [1, 2, 3].map((n) => {
        const m = M.FLAG_MAP['hull' + n], d = dots(pic, m), h = A.hull[n - 1];
        const near = new Uint8Array(h.width * h.height);
        for (let y = 0; y < m[3]; y++) for (let x = 0; x < m[2]; x++) { const X = Math.floor((x + m[4]) / K), Y = Math.floor((y + m[5]) / K); if (d[(y * m[2] + x) * 4 + 3] > 100 && X >= 0 && Y >= 0 && X < h.width && Y < h.height) near[Y * h.width + X]++; }
        let both = 0, old = 0, nu = 0;
        h.mask.forEach((q, i) => { const w = near[i] >= 8; old += !!q; nu += w; both += q && w; });
        return [+(both / old).toFixed(2), +(both / nu).toFixed(2)];
      });
      // what it throws: is every sharp pixel of what hurts painted?
      const sheet = F.flagSheet();
      const solid = (name, x0, y0, x1, y1) => { const p = sheet.at[name], k = sheet.k; let all = 0, on = 0; const d = dots(sheet.pic, [p.x, p.y, p.W, p.H]); for (let y = y0 + 0.5 / k; y < y1; y += 1 / k) for (let x = x0 + 0.5 / k; x < x1; x += 1 / k) { all++; const i = Math.floor((x - p.x0) * k), j = Math.floor((y - p.y0) * k); if (i >= 0 && j >= 0 && i < p.W && j < p.H && d[(j * p.W + i) * 4 + 3] > 90) on++; } return on / all; };
      out.steam = Math.min(...[0, 1, 2, 3].flatMap((f) => [solid('steam' + f, -F.BLAST_W / 2, -40, F.BLAST_W / 2, -7), solid('steamUp' + f, -F.BLAST_W / 2, -40, F.BLAST_W / 2, 0)]));
      out.brass = 1;
      for (let h = 0; h < 32; h++) out.brass = Math.min(out.brass, solid('brass' + h, -1.5, -1.5, 1.5, 1.5));
      out.shell = 1;
      for (let h = 0; h < 16; h++) for (let f = 0; f < 3; f++) out.shell = Math.min(out.shell, solid(`drill${h}_${f}`, -1.5, -1.5, 1.5, 1.5));
      out.cinder = Math.min(solid('cinder4_0', -1.5, -2.5, 1.5, 2.5), solid('cinder4_1', -1.5, -2.5, 1.5, 2.5));
      out.wall = +Math.min(...[0, 1, 2].map((f) => solid('wall' + f, -12, -15, 2, 0))).toFixed(2);
      // every attack in its stages; and does each gun point where its shot goes?
      let made = 0;
      out.off = { cannon: 0, guns: 0 };
      const fire = g.fireShot.bind(g);
      g.fireShot = (x, y, ang, sp, kind, ...a) => {
        const diff = (q, list) => Math.abs(list[Math.max(0, Math.min(list.length - 1, Math.round((q - list[0]) / (list[1] - list[0]))))] - F.lift(ang));
        if (kind === 'drill') out.off.cannon = Math.max(out.off.cannon, diff(e.gunUp, M.FLAG_AIMS));
        if (kind === 'tracer' && e.round && e.round[0].name === 'search') out.off.guns = Math.max(out.off.guns, diff(e.gunsUp, M.FLAG_TURNS));
        return fire(x, y, ang, sp, kind, ...a);
      };
      out.drawn = {};
      for (const [stage, name] of [[1, 'drill'], [1, 'search'], [1, 'plough'], [2, 'cinders'], [2, 'ram'], [2, 'drill'], [3, 'steam'], [3, 'search'], [3, 'drill'], [1, 'torpedo'], [2, 'escort'], [3, 'broadside']]) {
        e.phase = stage;
        e.blades.forEach((q, k) => { q.hp = stage === 1 && k ? 6 : 0; });
        e.x = 88;
        e.vx = 0;
        e.round = [{ name, t: 0, wait: 0, done: false }];
        used = new Set();
        for (let i = 0; i < 420 && e.round; i++) {
          step([30 + 14 * Math.sin(i / 60), 20 + ((i * 0.6) % 90)]);
          pictureWatch.made = () => { if (/flagship|frostbreaker/.test(new Error().stack)) made++; };
          draw();
          pictureWatch.made = null;
        }
        out.drawn[stage + name] = used.size;
        for (let i = 0; i < 40; i++) { e.idle = 9; step([24, 60]); }
      }
      out.made = made;
      g.fireShot = fire;
      // it comes apart
      const flung = [];
      const piece = g.fx.piece.bind(g.fx);
      g.fx.piece = (...a) => { flung.push(a[0]); return piece(...a); };
      const settle = () => { for (let i = 0; i < 600 && e.mode !== 'fight'; i++) { step([24, 60]); if (i % 4 === 0) draw(); } };
      e.phase = 1; e.blades.forEach((q) => { q.hp = 6; }); e.round = null; e.hp = e.maxHp * 0.6; e.T.onHit(e, g, e.x, e.y); out.flung = [flung.length]; settle();
      e.hp = e.maxHp * 0.3; e.T.onHit(e, g, e.x, e.y); out.flung.push(flung.length); settle();
      e.searchOpen = true; e.hp = 1; g.damage(e, 5, e.x + 5, e.y + 5);
      used = new Set();
      for (let i = 0; i < 330; i++) { step([24, 60]); draw(); }
      out.flung.push(flung.length);
      const W = M.FLAG_MAP.wreck;
      out.wreck = used.has(W[0] + ',' + W[1]);
      c.drawImage = spare;
      // the same dice, drawn and not drawn: the same fight
      const play = (seen) => {
        let q = 77;
        const G = new Game({ startAt: 'boss', level: 4 });
        G.rand = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
        G.gore.rand = G.rand;
        let sum = 0;
        for (let i = 0; i < 2600; i++) {
          G.player.invuln = 1; G.health = 5;
          const w = G.boss;
          if (w && w.mode === 'fight' && (i === 1500 || i === 2000)) { w.hp = w.maxHp * (i === 1500 ? 0.6 : 0.3); w.T.onHit(w, G, w.x, w.y); }
          G.update(1 / 60, { dx: 0, dy: Math.sign(Math.sin(i / 70)), fire: true, special: false, tap: false });
          if (seen && i % 5 === 0) draw(G);
          if (w) sum = (sum * 31 + Math.round(w.x * 100) + w.hp * 7 + G.enemyShots.length) | 0;
        }
        return G.score + '/' + sum;
      };
      const a = play(true), b = play(false);
      out.same = a === b;
      out.game = a;
      new Game({ level: 1 });
      out.letGo = !F.flagship.pic;
      return out;
    });
    await page.close();
    return r;
  };
  const [r, today] = await Promise.all([run(4), run(1)]);
  await context.close();
  const ok = r.ready && r.early && r.news > 500 && !r.olds && !today.ready && !today.news && today.olds > 0 && r.fits.every(([a, b]) => a >= 0.88 && b >= 0.9) &&
    r.steam === 1 && r.shell === 1 && r.brass === 1 && r.cinder === 1 && r.wall > 0.8 && r.off.cannon < 0.1 && r.off.guns < 0.2 && r.made <= 1 && Object.values(r.drawn).every((n) => n >= 4) &&
    r.flung[0] === 4 && r.flung[1] === 5 && r.flung[2] === 6 && r.wreck && r.same && r.letGo && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Frostbreaker in the new look ${JSON.stringify(r)} ${JSON.stringify(today)} ${errs.join(' ')}`);
  if (!ok) failures++;
}

// Frostbreaker's harder fight (v0.62.0, the new look only): today's look keeps
// its old fight; left alone it never runs more than two attacks at once, a
// pair's second starts at least 1 s after the first, every round turns up and
// it can be hurt about half the time or more; its volleys are 2 / 3 / 4 shells
// and never kill from full health; a ship that stays put is hit by every
// attack, one that reacts 0.3 s late can get clear of the new ones; a stage
// break stops its torpedoes; and nowhere is safe for long in stage 3.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const errs = [];
  const run = async (look, job) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(base + `?level=4&start=boss&look=${look}`);
    await page.waitForTimeout(600);
    const r = await page.evaluate((job) => {
      window.__ember.frozen = true;
      window.__ember.play();
      window.requestAnimationFrame = () => 0;
      const g = window.__ember.game;
      let q = 11;
      g.rand = () => { q = (q + 0x6d2b79f5) >>> 0; let t = Math.imul(q ^ (q >>> 15), q | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
      let lost = 0;
      g.hurtPlayer = (n) => { if (!(g.player.invuln > 0)) { lost += n; g.player.invuln = 1; } };
      const fresh = (phase, round, x, y) => {
        g.reset();
        g.runner.next = g.level.events.length;
        g.runner.update = () => {};
        g.enemies = [];
        g.enemyShots = [];
        g.banner = g.title = null;
        const e = g.spawnEnemy('frostbreaker', 0, 0);
        g.boss = e;
        Object.assign(e, { mode: 'fight', taunted: true, drift: null, phase, x: 88, vx: 0, idle: round ? 9 : 0.3, supplyT: 1e9 });
        e.blades.forEach((b, k) => { b.hp = phase > 1 || !k ? 0 : 6; });
        for (let i = 0; i < 3; i++) g.update(1 / 60, idle);
        e.round = round ? [{ name: round, t: 0, wait: 0, done: false }] : null;
        Object.assign(g.player, { entering: 0, invuln: 0, x, y });
        lost = 0;
        return e;
      };
      const out = {};
      if (job === 'old') { const e = fresh(3, null, 24, 60); return { hp: e.maxHp, news: ['mole', 'wolfDart'].some((n) => g.enemies.some((z) => z.type === n)) }; }
      if (job === 'alone') {
        for (const ph of [1, 2, 3]) {
          const e = fresh(ph, null, 30, 60);
          let most = 0, gap = 99, open = 0, wait = 0, longest = 0, last = null;
          const names = new Set();
          for (let i = 0; i < 60 * 80; i++) {
            Object.assign(g.player, { invuln: 1, x: 30, y: 60 });
            g.enemies.forEach((z) => { if (/^w/.test(z.type) && z.t > 6) z.dead = true; });
            g.update(1 / 60, idle);
            const R = e.round || [];
            most = Math.max(most, R.filter((a) => a.t > 0 && !a.done).length);
            if (R.length > 1 && R[1].t > 0 && !R.seen) { R.seen = true; gap = Math.min(gap, R[0].t); }
            if (e.round && e.round !== last) names.add(e.round.map((a) => a.name).join('+'));
            last = e.round;
            if (e.T.isVulnerable(e)) { open++; wait = 0; } else longest = Math.max(longest, ++wait);
          }
          out[ph] = { most, gap: +gap.toFixed(2), rounds: names.size, open: Math.round(open / 48), longest: +(longest / 60).toFixed(1) };
        }
        return out;
      }
      const LATE = 18, fy = g.terrain.floorY;
      // staying put, or flying clear of what was there 0.3 s ago
      const go = (name, ph, x, y, smart) => {
        const e = fresh(ph, name, x, y);
        const seen = [];
        let shells = new Set();
        for (let i = 0; i < 540; i++) {
          g.enemyShots.forEach((z) => { if (z.kind === 'drill') shells.add(z); });
          seen.push({ lane: e.lane && { ...e.lane }, to: e.jetTo, steam: e.steamGuide || e.jets, x: e.x, y: e.y, moles: g.enemies.filter((z) => z.type === 'mole' && !z.dead && z.mode !== 'dig').map((z) => z.cx) });
          const s = seen[Math.max(0, i - LATE)];
          const c = g.playerCenter();
          let dx = 0, dy = 0;
          if (smart && name === 'torpedo') {
            const m = s.moles.sort((a, b) => Math.abs(a - c.x) - Math.abs(b - c.x))[0];
            if (m !== undefined && Math.abs(m - c.x) < 24) dx = c.x >= m || m < 34 ? 1 : -1;
            if (dx && c.y > fy - 24) dy = -1;
          } else if (smart && name === 'broadside' && s.lane) {
            // (between the white lines that are beside it)
            const L = s.lane, D = Math.hypot(L.x - c.x, L.y - c.y);
            const G = D > L.out - 8 && L.last !== undefined ? L.last : L.gap;
            const want = L.y - Math.tan(G) * (L.x - c.x);
            if (Math.abs(want - c.y) > 1.5) dy = Math.sign(want - c.y);
          } else if (smart && name === 'steam' && s.steam && s.to > 0) {
            // (below the dotted line)
            const line = s.y + 18 - (s.x + 64 - c.x) / Math.tan(s.to) + 13;
            if (c.y < Math.min(line, fy - 6)) dy = 1;
            if (line > fy - 6) dx = -1;
          }
          g.update(1 / 60, { ...idle, dx, dy });
          if (!e.round && i > 30 && !g.enemyShots.length && !g.enemies.some((z) => z.type === 'mole')) break;
        }
        return { lost, shells: shells.size };
      };
      if (job === 'dodge') {
        for (const [name, ph] of [['torpedo', 1], ['torpedo', 3], ['steam', 3], ['broadside', 3]]) {
          const o = { n: 0, hit: 0, clear: 0 };
          for (const x of [6, 14, 22]) for (const y of [20, 44, 68, 92]) {
            o.n++;
            o.hit += go(name, ph, x, y, false).lost > 0;
            o.clear += go(name, ph, x, y, true).lost === 0;
          }
          out[name + ph] = [+(o.hit / o.n).toFixed(2), +(o.clear / o.n).toFixed(2)];
        }
        return out;
      }
      out.volley = [1, 2, 3].map((ph) => go('drill', ph, 30, 60, false));
      out.volleyMost = Math.max(...[[10, 30], [30, 60], [40, 90], [20, 112]].map(([x, y]) => go('drill', 3, x, y, false).lost));
      out.still = ['search', 'plough'].map((n) => go(n, 2, 30, 60, false).lost);
      // (v0.62.1) its ice is shown growing well before it flies (v0.62.2: fast again)
      {
        const e = fresh(3, 'plough', 24, 50);
        let shown = 0, first = 0, fast = 0;
        for (let i = 0; i < 200; i++) {
          g.player.invuln = 1;
          g.update(1 / 60, idle);
          const ice = g.enemyShots.filter((z) => z.kind === 'ice');
          if (!first && !ice.length && e.ice) shown++;
          if (ice.length) first ||= i;
          ice.forEach((z) => { fast = Math.max(fast, Math.hypot(z.vx, z.vy)); });
        }
        out.ice = [+(shown / 60).toFixed(2), Math.round(fast)];
      }
      // a stage break stops the torpedo on its way
      {
        const e = fresh(1, 'torpedo', 20, 60);
        for (let i = 0; i < 40; i++) g.update(1 / 60, idle);
        out.dug = g.enemies.filter((z) => z.type === 'mole' && !z.dead).length;
        e.hp = e.maxHp * 0.6;
        e.T.onHit(e, g, e.x, e.y);
        g.update(1 / 60, idle);
        out.left = g.enemies.filter((z) => z.type === 'mole' && !z.dead).length;
      }
      // two rams in stage 3, and the escort's three Wolves
      {
        const e = fresh(3, 'ram', 24, 20);
        let n = 0, was = false;
        for (let i = 0; i < 900 && e.round; i++) { g.player.invuln = 1; g.update(1 / 60, idle); if (e.charging && !was) n++; was = e.charging; }
        out.rams = n;
        const f = fresh(2, 'escort', 24, 20);
        for (let i = 0; i < 140; i++) { g.player.invuln = 1; g.update(1 / 60, idle); }
        out.escort = f && g.enemies.filter((z) => z.type === 'wolfDart' || z.type === 'wakeHunter').length;
      }
      // (v0.63.0) every escort carries two items: the Hunter's for your
      // special weapon, a boost on either Dart (never told apart); shot down,
      // they drop them clear of the ship; near death the boost is Repair;
      // empty shows a Laser
      {
        const seen = new Set();
        out.cargo = { sets: 0, two: 0, clear: true, repair: 0, laser: 0 };
        for (let n = 0; n < 12; n++) {
          const f = fresh(2, 'escort', 24, 20);
          for (let i = 0; i < 125; i++) { g.player.invuln = 1; g.update(1 / 60, idle); }
          const W = g.enemies.filter((z) => z.type === 'wolfDart' || z.type === 'wakeHunter');
          const c = W.map((z) => z.cargo);
          if (c[0] === 'weapon' && c.slice(1).sort().join() === 'boost,none') out.cargo.sets++;
          seen.add(c.indexOf('boost'));
          g.pickups = [];
          g.health = n % 2 ? 2 : 5;
          if (n % 3) { g.weapons.kind = null; g.weapons.ammo = 0; }
          W.forEach((z) => g.killEnemy(z));
          const got = g.pickups.map((k) => g.resolvePickup(k.kind));
          if (got.length === 2) out.cargo.two++;
          if (n % 2 && got[1] === 'repair' || n % 2 && got[0] === 'repair') out.cargo.repair++;
          if (n % 3 && got.includes('laser')) out.cargo.laser++;
          if (g.pickups.some((k) => k.y + 9 > f.y)) out.cargo.clear = false;
        }
        out.cargo.darts = seen.size; // (it's not always the same Dart)
        out.cargo.level = g.spawnEnemy('wolfDart', 200, 40).cargo === undefined; // (the level's own keep their luck)
      }
      out.safe = {};
      for (const [name, x, y] of [['front', 52, 112], ['top', 60, 12], ['low', 30, 118], ['farLeft', 2, 60], ['over', 130, 40], ['behind', 188, 90]]) {
        const e = fresh(3, null, x, y);
        let i = 0;
        for (; i < 25 * 60 && !lost; i++) { Object.assign(g.player, { x, y }); g.update(1 / 60, idle); }
        out.safe[name] = +(i / 60).toFixed(1);
        void e;
      }
      return out;
    }, job);
    await page.close();
    return r;
  };
  const [old, alone, dodge, more] = await Promise.all([run(1, 'old'), run(4, 'alone'), run(4, 'dodge'), run(4, 'more')]);
  await context.close();
  const A = [1, 2, 3].map((n) => alone[n]);
  const ok = old.hp === 270 && !old.news && A[0].most === 1 && A[1].most === 2 && A[2].most === 2 && Math.min(A[1].gap, A[2].gap) >= 0.99 &&
    A[0].rounds === 4 && A[1].rounds >= 7 && A[2].rounds >= 9 && A.every((a) => a.open >= 45 && a.open <= 78 && a.longest <= 9) &&
    Object.values(dodge).every(([, clear]) => clear >= 0.75) && Object.values(dodge).every(([hit]) => hit >= 0.6) &&
    more.volley.map((v) => v.shells).join('/') === '2/3/4' && more.volleyMost >= 2 && more.volleyMost < 5 && more.still.every((n) => n > 0) &&
    more.ice[0] >= 0.85 && more.ice[1] >= 120 && more.ice[1] <= 140 && more.dug === 1 && more.left === 0 && more.rams === 2 && more.escort === 3 && more.cargo.sets === 12 && more.cargo.two === 12 && more.cargo.clear && more.cargo.repair === 6 && more.cargo.laser === 8 && more.cargo.darts === 2 && more.cargo.level && Object.values(more.safe).every((t) => t < 25) && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  Frostbreaker's harder fight ${JSON.stringify({ old, alone, dodge, more })} ${errs.join(' ')}`);
  if (!ok) failures++;
}

// Level 4 finished (v0.64.0, the new look): a shaking screen never shows the
// dark frame at its edges (any level); the Wolves' picture and the blasts' are
// handed to the graphics chip as the level starts; the boss's name card fits
// the screen; no boss line leaves a short word on its own; the ending draws.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const errs = [];
  const r = Object.assign({}, ...(await Promise.all([1, 2, 3, 4].map(async (n) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.addInitScript(() => {
      window.shown = new Set();
      const P = CanvasRenderingContext2D.prototype, d = P.drawImage;
      P.drawImage = function (img, ...a) { if (this.canvas.isConnected) window.shown.add(img); return d.call(this, img, ...a); };
    });
    await page.goto(base + `?level=${n}&look=4&start=20`);
    await page.waitForTimeout(700);
    // (72 frames: 1.2 s on a phone, however slow this computer is)
    await page.evaluate(() => { window.__ember.play(); return new Promise((done) => { let left = 72; const f = () => (--left ? requestAnimationFrame(f) : done()); requestAnimationFrame(f); }); });
    const q = await page.evaluate(async (n) => {
      window.__ember.frozen = true;
      window.requestAnimationFrame = () => 0;
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const [{ useDetail }, { iron }, { warmFx }, { textWidth }, S, { ENEMY_TYPES }] = await Promise.all(['detail', 'ironwolves', 'fx', 'font', 'speech', 'enemies'].map((m) => import(`/js/${m}.js${v}`)));
      const g = window.__ember.game;
      const k = 5;
      const c = useDetail(Object.assign(document.createElement('canvas'), { width: 208 * k, height: 144 * k }).getContext('2d', { alpha: false, willReadFrequently: true }));
      const out = { bare: 0, late: [...(n === 4 ? [iron.pic] : []), ...warmFx()].filter((p) => !window.shown.has(p)).length };
      for (const [sx, sy] of [[0, 0], [7, 5], [-7, -5], [6, -7], [-3, 6]]) {
        Object.assign(g, { shake: 8, shakeX: sx, shakeY: sy, flash: 0, hurtFlash: 0 });
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = '#ff00ff';
        c.fillRect(0, 0, 208 * k, 144 * k);
        c.setTransform(k, 0, 0, k, 0, 0);
        c.imageSmoothingEnabled = false;
        g.draw(c, (m) => Math.round(m * k) / k);
        const d = c.getImageData(0, 0, 208 * k, 144 * k).data;
        for (let i = 0; i < d.length; i += 4) if (d[i] > 240 && d[i + 1] < 16 && d[i + 2] > 240) out.bare++;
      }
      if (n === 4) {
        const all = ['rockjaw', 'siegeCrawler', 'glacierWarden', 'frostbreaker'].map((b) => ENEMY_TYPES[b]);
        out.widest = Math.max(...all.map((b) => textWidth(b.title)));
        const sp = g.speech;
        out.alone = all.flatMap((b) => [b.taunt, ...(b.stageLines || []).filter(Boolean), ...(b.killLines || [])]).filter((t) => {
          sp.say({}, t);
          const L = sp.bubble.lines;
          return L.length > 2 || (L.length === 2 && Math.min(...L.map((l) => l.length)) < 6);
        });
        sp.reset();
        const m = window.__ember.menu;
        m.open('end', { score: 9500 });
        for (m.t = 0; m.t < 3; m.t += 0.5) m.draw(c);
      }
      return out;
    }, n);
    await page.close();
    return { [n]: q };
  }))));
  await context.close();
  const ok = [1, 2, 3, 4].every((n) => r[n].bare === 0 && r[n].late === 0) && r[4].widest <= 194 && !r[4].alone.length && !errs.length;
  console.log(`${ok ? 'PASS' : 'FAIL'}  level 4 finished (shaking edges, first pictures, boss words, ending) ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
}

// Double detail (v0.20.0 on). Sharper pictures are exactly
// twice the size of the normal ones (so nothing changes size or hit area),
// the screen draws the sharper ones, and every word the game shows uses
// letters the new font has.
{
  const context = await browser.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  const r = {};
  for (const level of [1, 2, 3, 4]) {
    await page.goto(base + `?level=${level}&start=${level === 3 ? 'boss' : 40}`);
    await page.waitForTimeout(300);
    await page.evaluate(() => window.__ember.play());
    await page.waitForTimeout(1500); // let the live game draw for a while (every new drawing path runs)
  }
  Object.assign(r, await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { SPRITES, HI_NAMES } = await import('/js/sprites.js' + v);
    const { useDetail, DETAIL } = await import('/js/detail.js' + v);
    const { GLYPH_CHARS } = await import('/js/font.js' + v);
    const out = { hi: HI_NAMES.length, wrongSize: [] };
    for (const name of HI_NAMES) {
      for (const n of [name, name + 'Flash']) {
        const s = SPRITES[n];
        if (!s || !s.hi || s.hi.width !== s.width * DETAIL || s.hi.height !== s.height * DETAIL) out.wrongSize.push(n);
      }
    }
    // A sharp picture fills exactly the same outline box as its normal one
    // (hit boxes come from the normal picture, so a smaller drawing would
    // be hit by shots that seem to miss it). Not the player's ship: its
    // sharp nose reaches one pixel further, and its hit box is meant to be
    // smaller than its drawing anyway.
    const box = (cv) => {
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < cv.height; y++) {
        for (let x = 0; x < cv.width; x++) {
          if (!d[(y * cv.width + x) * 4 + 3]) continue;
          x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
        }
      }
      return [x0, y0, x1 + 1, y1 + 1];
    };
    out.wrongOutline = HI_NAMES.filter((n) => n !== 'player').filter((n) => {
      const s = SPRITES[n];
      if (!s || !s.hi) return false; // (counted in wrongSize)
      const a = box(s).map((k) => k * DETAIL);
      const b = box(s.hi);
      return a.some((k, i) => k !== b[i]);
    });
    // Pictures painted by code (rocks, Rockjaw) carry sharp versions too,
    // exactly double size and not blank; level 1's enemies are all redrawn.
    const { ROCKS, ROCKJAW, FAR_ROCKS } = await import('/js/rockart.js' + v);
    const { CRAWLER } = await import('/js/crawlerart.js' + v);
    const { spireImage, floorTile, slabImage } = await import('/js/terrain.js' + v);
    const { buildWardenArt, bladeFrame } = await import('/js/wardenart.js' + v);
    const W = buildWardenArt();
    const painted = [...ROCKS.big, ...ROCKS.small, ...ROCKS.bigFlash, ...ROCKS.smallFlash, ...FAR_ROCKS,
      ...ROCKJAW.frames.flat(), ...ROCKJAW.flash, ...CRAWLER.bodies, spireImage(14, 40, 3), floorTile(14), slabImage(18, 13, 4),
      ...W.bodies, ...W.ring, W.hub, bladeFrame(0)];
    const { whiteFrontArt } = await import('/js/whitefront.js' + v);
    const WF = whiteFrontArt();
    painted.push(WF.sky, WF.clouds, WF.far, WF.ground.canvas, WF.beam, ...WF.ships.map((sh) => sh.canvas));
    // Frostbreaker (v0.33.0): its hull (three looks), wreck, blades, drones
    // and drill shells. The baked ones keep one shared frame (so the looks
    // and blades line up), so a sharp outline can start on a half pixel:
    // their normal box is the sharp one rounded out to whole game pixels
    // (never smaller; their hit areas are made from the sharp pixels).
    const { frostbreakerPictures, buildFrostbreakerArt } = await import('/js/frostbreaker.js' + v);
    painted.push(...frostbreakerPictures());
    const FB = buildFrostbreakerArt();
    out.frostOutline = [...FB.hull, FB.wreck, ...FB.blades.map((B) => B.pic)].filter((s) => {
      const a = box(s).map((k) => k * DETAIL);
      const b = box(s.hi);
      return !(a[0] <= b[0] && a[0] >= b[0] - 1 && a[1] <= b[1] && a[1] >= b[1] - 1 && a[2] >= b[2] && a[2] <= b[2] + 1 && a[3] >= b[3] && a[3] <= b[3] + 1);
    }).length;
    out.painted = painted.length;
    out.paintedWrong = painted.filter((p) => !p.hi || p.hi.width !== p.width * DETAIL || p.hi.height !== p.height * DETAIL).length;
    out.blankHi = painted.filter((p) => {
      if (!p.hi) return false; // (counted in paintedWrong)
      const d = p.hi.getContext('2d').getImageData(0, 0, p.hi.width, p.hi.height).data;
      for (let i = 3; i < d.length; i += 4) if (d[i]) return false;
      return true;
    }).length;
    out.level1Missing = ['drifter', 'weaver', 'gunner', 'seeker', 'sniper', 'spinner', 'carrier'].filter((n) => !HI_NAMES.includes(n));
    out.level2Missing = ['drifter_rust', 'weaver_rust', 'gunner_rust', 'seeker_rust', 'sniper_rust', 'spinner_rust',
      'turretShut', 'turretOpen', 'skimmer', 'crawler', 'raider', 'mine', 'drone'].filter((n) => !HI_NAMES.includes(n));
    out.level3Missing = ['drifter_frost', 'weaver_frost', 'gunner_frost', 'seeker_frost', 'sniper_frost', 'spinner_frost',
      'rimeIced', 'rimeGuard', 'cryoLayer', 'frostMine', 'prism', 'prismShard'].filter((n) => !HI_NAMES.includes(n));
    out.level4Missing = ['wolfDart', 'needleWing', 'wakeHunter', 'crestBomber', 'wolfBomb', 'wolfHound', 'flakStar', 'shelfSkiff', 'snowRoller', 'wolfCharge', 'rocketSled']
      .flatMap((n) => [n, n + 'Open']).filter((n) => !HI_NAMES.includes(n));
    // Round shapes (explosions, the sun, orbs) drawn at a screen scale that
    // isn't a whole number leave no faint seams between their rows.
    const { fillDisc } = await import('/js/util.js' + v);
    const sc = document.createElement('canvas');
    sc.width = 400;
    sc.height = 400;
    const sctx = sc.getContext('2d', { alpha: false });
    sctx.fillStyle = '#000';
    sctx.fillRect(0, 0, 400, 400);
    sctx.setTransform(7.51, 0, 0, 7.51, 3, 2);
    sctx.fillStyle = '#ff0000';
    fillDisc(sctx, 25.3, 25.7, 10);
    const col = sctx.getImageData(190, 0, 1, 400).data;
    let inside = false;
    out.seams = 0;
    for (let i = 0; i < col.length; i += 4) {
      if (col[i] === 255) inside = true;
      else if (inside && col[i] > 0 && i + 4 < col.length && col[i + 4] === 255) out.seams++;
    }
    // Drawing through useDetail gives exactly the sharp picture.
    const c = document.createElement('canvas');
    c.width = SPRITES.player.hi.width;
    c.height = SPRITES.player.hi.height;
    const ctx = useDetail(c.getContext('2d'));
    ctx.imageSmoothingEnabled = false;
    ctx.scale(DETAIL, DETAIL);
    ctx.drawImage(SPRITES.player, 0, 0);
    const a = ctx.getImageData(0, 0, c.width, c.height).data;
    const b = SPRITES.player.hi.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let diff = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++;
    out.shimDiff = diff;
    const screen = document.getElementById('screen').getContext('2d');
    out.screenSharp = screen.drawImage !== CanvasRenderingContext2D.prototype.drawImage;
    const g = window.__ember.game;
    out.shipSize = [g.player.w, g.player.h];
    out.glyphs = GLYPH_CHARS;
    return out;
  }));
  // A boss whose pictures take a while to paint (the Glacier Warden) has
  // them painted as its level starts, not mid-game as it arrives.
  await page.goto(base + '?level=3');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(200);
  r.bossPaintedEarly = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { WARDEN } = await import('/js/wardenart.js' + v);
    return !window.__ember.game.boss && !!WARDEN.bodies;
  });
  // ...and Frostbreaker's as the White Front starts.
  await page.goto(base + '?level=4');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(200);
  r.bossPaintedEarly = r.bossPaintedEarly && await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { frostbreakerArtReady } = await import('/js/frostbreaker.js' + v);
    return !window.__ember.game.boss && frostbreakerArtReady();
  });
  // Shapes the game builds from half-pixel rows or columns each frame (the
  // Siege Crawler's rock spikes and dust waves) show no faint stripes at a
  // screen scale that isn't a whole number: every screen pixel inside them
  // is one of their own colours.
  await page.goto(base + '?level=2&start=boss');
  await page.waitForTimeout(300);
  await page.evaluate(() => window.__ember.play());
  await page.waitForTimeout(300);
  r.stripes = await page.evaluate(async () => {
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { useDetail } = await import('/js/detail.js' + v);
    window.__ember.frozen = true;
    const g = window.__ember.game;
    for (let i = 0; i < 20 * 120; i++) {
      g.player.invuln = 5;
      g.update(1 / 120, { dx: 0, dy: 0, fire: false, special: false, tap: false });
    }
    const e = g.boss;
    if (!e) return 'no boss';
    g.enemyShots = [];
    g.shake = 0;
    g.player.x = 4;
    g.player.y = 20;
    e.spikes = [{ x: 30.3, t: 5 }]; // standing at full height
    e.waves = [{ x: 50.2, vx: -60 }]; // rolling left, trailing to the right
    const k = 7.51;
    const cv = document.createElement('canvas');
    cv.width = 1600;
    cv.height = 1100;
    const ctx = useDetail(cv.getContext('2d')); // (drawn like the real screen)
    ctx.setTransform(k, 0, 0, k, 3, 2);
    ctx.imageSmoothingEnabled = false;
    const snap = (v) => Math.round(v * k) / k;
    g.draw(ctx, snap);
    const at = (gx, gy) => {
      const d = ctx.getImageData(Math.floor(gx * k + 3), Math.floor(gy * k + 2), 1, 1).data;
      return '#' + [d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join('');
    };
    const floorY = g.terrain.floorY;
    const bad = [];
    // Down the spike's lit face (from where it's wide enough).
    for (let gy = floorY - 15; gy < floorY - 0.2; gy += 1 / k) {
      const c = at(snap(30.3) - 1.25, gy);
      if (c !== '#8c5a3e') bad.push('spike ' + c);
    }
    // Along the bottom of the dust wave.
    for (let gx = 50.6; gx < 55.8; gx += 1 / k) {
      const c = at(gx, floorY - 0.75);
      if (!['#6b4a3a', '#9a6a4a', '#c4a68e'].includes(c)) bad.push('wave ' + c);
    }
    return bad.length;
  });
  // Every all-capitals string in the game's code is something it shows on
  // screen; each of its characters must be in the font.
  const { readdirSync, readFileSync } = await import('node:fs');
  const missing = new Set();
  for (const f of readdirSync(new URL('../js/', import.meta.url))) {
    const src = readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
    for (const m of src.matchAll(/"([^"\n]*)"|'([^'\n]*)'|`([^`\n]*)`/g)) {
      const str = (m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, '');
      if ((str.match(/[A-Z]/g) || []).length < 3 || /[a-z]/.test(str)) continue;
      for (const ch of str) if (ch !== ' ' && !r.glyphs.includes(ch)) missing.add(ch);
    }
  }
  r.missingLetters = [...missing].join('');
  delete r.glyphs;
  const ok = r.hi >= 34 && r.wrongSize.length === 0 && r.wrongOutline.length === 0 && r.shimDiff === 0 && r.screenSharp &&
    r.painted === 99 && r.frostOutline === 0 && r.paintedWrong === 0 && r.blankHi === 0 && r.level1Missing.length === 0 &&
    r.level2Missing.length === 0 && r.level3Missing.length === 0 && r.level4Missing.length === 0 && r.seams === 0 && r.stripes === 0 && r.bossPaintedEarly &&
    r.shipSize[0] === 18 && r.shipSize[1] === 11 && r.missingLetters === '' && errs.length === 0;
  console.log(`${ok ? 'PASS' : 'FAIL'}  double detail ${JSON.stringify(r)} ${errs.join(' ')}`);
  if (!ok) failures++;
  await context.close();
}

// The test web server must refuse paths outside the game folder.
const escape = await fetch(base + '..%2f..%2f..%2fetc%2fpasswd');
const serverOk = escape.status === 403;
console.log(`${serverOk ? 'PASS' : 'FAIL'}  test server refuses paths outside the game (${escape.status})`);
if (!serverOk) failures++;

await browser.close();
server.close();
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
