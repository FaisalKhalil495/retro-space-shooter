// The picture sheet of Rust Moon's enemies in the new look (the Dust
// Pirates rebuilt as models, tools/look/rust-designs.js) beside today's
// sprites, with a few frames of each one moving, then all of them at play
// size in the canyon beside your ship.
// node tools/look/rust-sheet.mjs <out.jpg> [fineness]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const k = +(process.argv[3] || 4);
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1900, height: 1200 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
page.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text()));
await page.goto(base);
await page.waitForTimeout(300);
const url = await page.evaluate(async ({ k }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { art } = await import('/js/models.js' + v);
  const { SPRITES } = await import('/js/sprites.js' + v);
  const { renderModel } = await import('/js/model.js');
  const { ROWS, DUST_LOOK } = await import('/tools/look/rust-designs.js?' + Date.now());
  const Z = 12; // screen pixels per game pixel
  const labelW = 230, gap = 16, headH = 90;
  const colW = [300, 300, 760];
  const pic = (row, i) => {
    const [, , [w, h, pad], tilt, scale, n, build] = row;
    return renderModel(build(i, n), { w: w + pad * 2, h: h + pad * 2, k, scale, cx: (w + pad * 2) / 2, cy: (h + pad * 2) / 2, spin: [['x', tilt]], flip: row[0] !== 'WINDMILL' }, DUST_LOOK);
  };
  const rowH = (row) => (row[2][1] + row[2][2] * 2) * Z + 20;
  // the scene at the bottom: one game screen at 5x
  const SZ = 5;
  const sceneH = 144 * SZ;
  const W = labelW + colW.reduce((a, c) => a + c + gap, 0) + gap;
  const H = headH + ROWS.reduce((a, r) => a + rowH(r) + gap, 0) + 70 + sceneH + 20;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, W, H);
  const heads = ['TODAY', 'NEW', 'MOVING'];
  let cx0 = labelW + gap;
  heads.forEach((h, i) => {
    x.fillStyle = '#e3a857'; x.font = 'bold 34px sans-serif'; x.fillText(h, cx0 + 8, 56);
    cx0 += colW[i] + gap;
  });
  const sky = (cx, y, w, h) => {
    x.fillStyle = '#2c1a1c'; x.fillRect(cx, y, w, h);
    x.fillStyle = '#3e2622'; x.fillRect(cx, y + h * 0.6, w, h * 0.4);
  };
  const put = (p, cx, y, w, z = Z) => x.drawImage(p.hi || p, Math.round(cx + w / 2 - (p.width * z) / 2), Math.round(y + 10), p.width * z, p.height * z);
  let y = headH;
  for (const row of ROWS) {
    const h = rowH(row);
    const [label, sprite, [bw, bh, pad], , , n] = row;
    x.fillStyle = '#c9c0ab'; x.font = 'bold 24px sans-serif'; x.fillText(label, 14, y + h / 2 + 8);
    let cx = labelW + gap;
    sky(cx, y, colW[0], h);
    if (sprite === 'turretShut') {
      // today's turret, shut and open
      for (const [j, nm] of [[0, 'turretShut'], [1, 'turretOpen']]) {
        const s = SPRITES[nm];
        x.drawImage(s.hi || s, Math.round(cx + 20 + j * 140), Math.round(y + 10 + pad * Z), s.width * Z, s.height * Z);
      }
    } else {
      const s = SPRITES[sprite];
      x.drawImage(s.hi || s, Math.round(cx + colW[0] / 2 - (s.width * Z) / 2), Math.round(y + 10 + pad * Z + (bh - s.height) * Z / 2), s.width * Z, s.height * Z);
    }
    cx += colW[0] + gap;
    sky(cx, y, colW[1], h);
    const main = { 'SAND GALLEON': 0, 'CLIFF TURRET': 0, 'DUST BAT': 1 }[label] ?? 0;
    put(pic(row, main), cx, y, colW[1]);
    if (label === 'CLIFF TURRET') {
      // (shut and open side by side)
      sky(cx, y, colW[1], h);
      const a = pic(row, 0), o = pic(row, 3);
      x.drawImage(a.hi, Math.round(cx + 6), Math.round(y + 10), a.width * Z * 0.85, a.height * Z * 0.85);
      x.drawImage(o.hi, Math.round(cx + 150), Math.round(y + 10), o.width * Z * 0.85, o.height * Z * 0.85);
    }
    cx += colW[1] + gap;
    sky(cx, y, colW[2], h);
    if (n > 1) {
      const show = Math.min(n, 4);
      const z = Z * 0.62;
      for (let j = 0; j < show; j++) {
        const p = pic(row, Math.round((j * n) / show));
        x.drawImage(p.hi, Math.round(cx + 10 + j * (colW[2] / show)), Math.round(y + 10 + (h - 20 - p.height * z) / 2), p.width * z, p.height * z);
      }
    } else {
      x.fillStyle = '#7d705e'; x.font = '22px sans-serif'; x.fillText('(one picture: lit and outlined)', cx + 20, y + h / 2 + 8);
    }
    y += h + gap;
  }
  // ---- at play size in the canyon ----
  y += 10;
  x.fillStyle = '#e3a857'; x.font = 'bold 30px sans-serif'; x.fillText('AT PLAY SIZE, BESIDE YOUR SHIP', 14, y + 34);
  y += 50;
  const sx = 14;
  const g = document.createElement('canvas'); g.width = 208 * k; g.height = 144 * k;
  const gx = g.getContext('2d'); gx.imageSmoothingEnabled = false;
  const bands = ['#24161a', '#2c1a1c', '#35201f', '#3e2622'];
  bands.forEach((col, i) => { gx.fillStyle = col; gx.fillRect(0, (i ? 24 + i * 16 : 0) * k, 208 * k, 144 * k); });
  gx.fillStyle = '#2a1a1e';
  for (let i = 0; i < 6; i++) gx.fillRect((i * 40 + 6) * k, 92 * k, 26 * k, 40 * k);
  gx.fillStyle = '#4a2a20'; gx.fillRect(0, 130 * k, 208 * k, 14 * k);
  gx.fillStyle = '#5c3626'; gx.fillRect(0, 130 * k, 208 * k, 1 * k);
  const drop = (p, gxp, gyp) => gx.drawImage(p.hi, Math.round(gxp * k), Math.round(gyp * k));
  const ship = art('player', k).frames.get(3);
  drop(ship, 18 - 4, 66 - 4);
  const at = {
    'SAIL SKIFF': [70, 30], 'DUST BAT': [104, 56], 'SAND GALLEON': [150, 20], 'KITE GLIDER': [64, 86],
    'HARPOON GUN': [172, 56], 'WINDMILL': [118, 14], 'DUST SKIMMER': [98, 106], 'RUST RAIDER': [140, 82],
  };
  for (const row of ROWS) {
    const p = at[row[0]];
    if (p) drop(pic(row, 0), p[0] - row[2][2], p[1] - row[2][2]);
  }
  const tur = ROWS.find((r) => r[0] === 'CLIFF TURRET');
  gx.fillStyle = '#5a3424'; gx.fillRect(176 * k, 108 * k, 16 * k, 22 * k);
  drop(pic(tur, 3), 178.5 - 3, 101 - 3);
  const cr = ROWS.find((r) => r[0] === 'MORTAR CRAWLER');
  drop(pic(cr, 1), 30 - 3, 121 - 3);
  x.drawImage(g, sx, y, 208 * SZ, 144 * SZ);
  return c.toDataURL('image/jpeg', 0.9);
}, { k });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
