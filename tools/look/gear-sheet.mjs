// The comparison sheet for level 1's pickups, power-ups and special weapons
// in the new look (finishing level 1, step 3): today's (drawn by the game's
// own code) beside the new ones, magnified and at play size.
// node tools/look/gear-sheet.mjs <out.jpg> <background screenshot.png> [fineness]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const bg = 'data:image/png;base64,' + fs.readFileSync(process.argv[3]).toString('base64');
const k = +(process.argv[4] || 4);
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1900, height: 1200 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
page.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text()));
await page.goto(base);
await page.waitForTimeout(300);
const url = await page.evaluate(async ({ k, bg }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const G = await import('/js/gear.js' + v);
  const { drawOrb, PowerUps } = await import('/js/powerups.js' + v);
  const { drawCapsule, Weapons } = await import('/js/weapons.js' + v);
  const { useDetail } = await import('/js/detail.js' + v);
  const { art } = await import('/js/models.js' + v);
  const back = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = bg; });
  const A = G.gearArt(k);
  const ship = art('player', k).frames.get(3);
  const labelW = 200, gap = 14, headH = 80;
  const cols = [['TODAY', 520], ['NEW', 600], ['AT PLAY SIZE: TODAY / NEW', 640]];
  const rows = [['POWER-UPS', 'ROUND: AUTOMATIC', 190], ['CAPSULES', 'SQUARE: WEAPONS', 190], ['SHIELD', 'ON YOUR SHIP', 260], ['WINGMAN', 'DRONE', 190], ['ROCKETS', 'WITH TRAILS', 190], ['BOMB', 'SHOCKWAVE', 300], ['LASER', 'BEAM', 200]];
  const W = labelW + cols.reduce((a, c) => a + c[1] + gap, 0) + gap;
  const H = headH + rows.reduce((a, r) => a + r[2] + gap, 0) + 10;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, W, H);
  let cx = labelW + gap;
  const colX = cols.map(([name, w]) => { const at = cx; x.fillStyle = '#e3a857'; x.font = 'bold 24px sans-serif'; x.fillText(name, at + 4, 50); cx += w + gap; return at; });
  // A small game-sized canvas (game px), drawn by `paint`, then blown up into the sheet at z.
  const scene = (gw, gh, z, paint, game) => {
    const cv = document.createElement('canvas'); cv.width = gw * k; cv.height = gh * k;
    const t = useDetail(cv.getContext('2d'));
    t.imageSmoothingEnabled = false;
    t.scale(k, k);
    if (game) t.drawImage(back, 380, 560, gw * 7.5, gh * 7.5, 0, 0, gw, gh); // (a piece of the game's sky, at its own scale)
    paint(t);
    return { cv, z, gw, gh };
  };
  const place = (s, X, Y) => x.drawImage(s.cv, X, Y, s.gw * s.z, s.gh * s.z);
  const panel = (X, Y, w, h) => { x.fillStyle = '#151a38'; x.fillRect(X, Y, w, h); x.fillStyle = '#1b2148'; x.fillRect(X, Y + h * 0.55, w, h * 0.45); };
  const snap = (n) => Math.round(n * k) / k;
  const fake = (extra = {}) => ({ player: { x: 20, y: 20, w: 18, h: 11 }, time: 0.3, state: 'playing', ...extra });
  const orbKinds = ['shield', 'repair', 'spread', 'rapid', 'wingman'];
  const capKinds = ['bomb', 'rockets', 'laser', 'ammo', 'life'];
  let y = headH;
  for (const [label, sub, h] of rows) {
    x.fillStyle = '#9c9584'; x.font = 'bold 24px sans-serif'; x.fillText(label, 14, y + h / 2);
    x.fillStyle = '#e3a857'; x.font = '16px sans-serif'; x.fillText(sub, 14, y + h / 2 + 26);
    for (let i = 0; i < 3; i++) panel(colX[i], y, cols[i][1], h);
    const Z = 9; // magnified
    const P = 7.5; // play size
    if (label === 'POWER-UPS' || label === 'CAPSULES') {
      const kinds = label === 'POWER-UPS' ? orbKinds : capKinds;
      const today = (t) => kinds.forEach((kd, i) => (label === 'POWER-UPS' ? drawOrb(t, kd, 2 + i * 11, 4, false) : drawCapsule(t, kd, 2 + i * 11, 4, false)));
      const fresh = (t, lit) => kinds.forEach((kd, i) => t.drawImage((label === 'POWER-UPS' ? A.orb[kd] : A.capsule[kd])[lit ? 1 : 0], 2 + i * 11, 4));
      place(scene(57, 17, Z, today), colX[0] + 4, y + 18);
      place(scene(57, 17, Z * 1.05, (t) => fresh(t, false)), colX[1] + 4, y + 10);
      place(scene(85, 25, P, (t) => { t.translate(0, -3); today(t); t.translate(26, 10); kinds.forEach((kd, i) => t.drawImage((label === 'POWER-UPS' ? A.orb[kd] : A.capsule[kd])[0], 2 + i * 11, 4)); }, true), colX[2], y);
    } else if (label === 'SHIELD') {
      const today = (t) => { t.drawImage(ship, 14 - 4, 14 - 4 - 1.5); const pu = new PowerUps(fake({ player: { x: 10, y: 9, w: 18, h: 11 } })); pu.timers.shield = 8; pu.shieldHits = 3; pu.draw(t, snap); };
      const fresh = (t) => { t.drawImage(ship, 14 - 4, 14 - 4 - 1.5); G.drawShield(t, k, 19, 14.5, 0.6, 0, 3); };
      place(scene(38, 28, Z, today), colX[0] + 60, y + 4);
      place(scene(38, 28, Z, fresh), colX[1] + 80, y + 4);
      place(scene(85, 34, P, (t) => { t.translate(-2, 0); today(t); t.translate(44, 0); fresh(t); }, true), colX[2], y);
    } else if (label === 'WINGMAN') {
      const today = (t) => { const pu = new PowerUps(fake()); pu.timers.wingman = 8; pu.drone = { x: 4, y: 4 }; pu.draw(t, snap); };
      const fresh = (t) => A.drone.forEach((f, i) => t.drawImage(f, 2 + i * 13, 2));
      place(scene(14, 12, Z * 1.4, today), colX[0] + 150, y + 10);
      place(scene(42, 13, Z * 1.3, fresh), colX[1] + 20, y + 10);
      place(scene(85, 25, P, (t) => { today(t); t.translate(40, 0); t.drawImage(A.drone[1], 2, 2); }, true), colX[2], y);
    } else if (label === 'ROCKETS') {
      const trail = (t, x0, y0) => { for (let i = 1; i <= 7; i++) { t.globalAlpha = 0.55 - i * 0.06; t.fillStyle = i < 3 ? '#f2864e' : '#8a8090'; t.beginPath(); t.arc(x0 - i * 2.6, y0 + Math.sin(i) * 0.4, 0.8 + i * 0.25, 0, 7); t.fill(); } t.globalAlpha = 1; };
      const today = (t) => { const w = new Weapons(fake()); w.rockets = [{ x: 22, y: 8, trail: [[10, 9], [12, 8.8], [14, 8.6], [16, 8.4], [18, 8.2], [20, 8.1]].map(([a, b]) => ({ x: a, y: b })) }]; w.draw(t, snap); };
      const fresh = (t) => { trail(t, 20, 8.5); t.drawImage(A.rocket[0], 20 - 4.5, 8.5 - 4.5); trail(t, 46, 6); t.drawImage(A.rocket[14], 46 - 4.5, 6 - 4.5); };
      place(scene(30, 16, Z * 1.2, today), colX[0] + 60, y + 4);
      place(scene(56, 16, Z * 1.15, fresh), colX[1] + 4, y + 4);
      place(scene(85, 25, P, (t) => { today(t); t.translate(34, 4); fresh(t); }, true), colX[2], y);
    } else if (label === 'BOMB') {
      const today = (t, X, Y) => { const w = new Weapons(fake()); w.bombs = [{ x: X, y: Y, r: 15 }]; w.draw(t, snap); };
      const fresh = (t, X, Y) => G.drawBomb(t, X, Y, 15, 270, 0.4);
      place(scene(58, 38, 7, (t) => today(t, 29, 19), true), colX[0] + 20, y + 10);
      place(scene(58, 38, 7, (t) => fresh(t, 29, 19), true), colX[1] + 40, y + 10);
      place(scene(85, 40, P, (t) => { today(t, 20, 20); fresh(t, 64, 20); }, true), colX[2], y);
    } else if (label === 'LASER') {
      const today = (t) => { const w = new Weapons(fake()); w.laser = { t: 0.3, x0: 6, y: 12 }; t.save(); t.beginPath(); t.rect(0, 0, 66, 24); t.clip(); w.draw(t, snap); t.restore(); };
      const fresh = (t) => { t.drawImage(ship, -9, 12 - 9.5); G.drawLaser(t, 8, 12, 66, 0.3, 0.8); };
      place(scene(66, 24, 7.8, (t) => { t.drawImage(ship, -9, 12 - 9.5); today(t); }, true), colX[0], y + 10);
      place(scene(66, 24, 7.8, fresh, true), colX[1] + 40, y + 10);
      place(scene(85, 26, P, (t) => { t.drawImage(ship, -9, 6 - 9.5); const w = new Weapons(fake()); w.laser = { t: 0.3, x0: 6, y: 6 }; w.draw(t, snap); t.drawImage(ship, -9, 20 - 9.5); G.drawLaser(t, 8, 20, 85, 0.3, 0.8); }, true), colX[2], y);
    }
    y += h + gap;
  }
  return c.toDataURL('image/jpeg', 0.9);
}, { k, bg });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
