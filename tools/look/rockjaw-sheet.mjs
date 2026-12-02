// The comparison sheet of Rockjaw designs: today's Rockjaw and the three
// new-look designs in tools/look/rockjaw-designs.js, each shut, open, in
// his last stage, and at play size beside your ship.
// node tools/look/rockjaw-sheet.mjs <out.jpg> [fineness]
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
  const { ROCKJAW } = await import('/js/rockart.js' + v);
  const { renderModel } = await import('/js/model.js');
  const { DESIGNS, VIEW_SPIN } = await import('/tools/look/rockjaw-designs.js?' + Date.now());
  const S = 75; // picture size in game pixels (today's is 75 x 75)
  const Z = 5;
  const colW = S * Z + 30, labelW = 190, gap = 14, headH = 92;
  const rows = [['SHUT', 0, 0], ['OPEN', 1, 0], ['LAST STAGE', 1, 2], ['IN THE GAME', 1, 0]];
  const rowH = S * Z + 20;
  const cols = [['TODAY', null], ...DESIGNS.map((d, i) => [String(i + 1) + '  ' + d.name, d])];
  const W = labelW + cols.length * (colW + gap) + gap;
  const H = headH + rows.length * (rowH + gap) + 10;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, W, H);
  const view = { w: S, h: S, k, scale: 1, cx: S / 2, cy: S / 2, spin: VIEW_SPIN, flip: false };
  const pic = (d, mouth, dmg) => {
    if (!d) return ROCKJAW.frames[dmg][Math.round(mouth * 3)];
    return renderModel(d.build(mouth, dmg), view, d.look);
  };
  const ship = art('player', k).frames.get(3);
  cols.forEach(([name, d], i) => {
    const cx = labelW + gap + i * (colW + gap);
    x.fillStyle = '#e3a857'; x.font = 'bold 30px sans-serif'; x.fillText(name, cx + 6, 56);
  });
  let y = headH;
  for (const [label, mouth, dmg] of rows) {
    x.fillStyle = '#9c9584'; x.font = 'bold 26px sans-serif'; x.fillText(label, 14, y + rowH / 2 + 8);
    cols.forEach(([, d], i) => {
      const cx = labelW + gap + i * (colW + gap);
      x.fillStyle = '#151a38'; x.fillRect(cx, y, colW, rowH);
      x.fillStyle = '#1b2148'; x.fillRect(cx, y + rowH * 0.55, colW, rowH * 0.45);
      const p = pic(d, mouth, dmg);
      if (label === 'IN THE GAME') {
        // play size: about how big he is next to your ship on a phone
        const z = 2.6;
        let s = 7;
        const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
        x.fillStyle = '#0d1022'; x.fillRect(cx, y, colW, rowH);
        x.fillStyle = '#efe3cf';
        for (let n = 0; n < 40; n++) x.fillRect(cx + rnd() * colW, y + rnd() * rowH, 2, 2);
        x.drawImage(ship.hi, cx + 12, y + rowH / 2 - (ship.height * z) / 2, ship.width * z, ship.height * z);
        x.drawImage(p.hi || p, cx + colW - p.width * z - 10, y + rowH / 2 - (p.height * z) / 2, p.width * z, p.height * z);
      } else {
        x.drawImage(p.hi || p, cx + 15, y + 10, p.width * Z, p.height * Z);
      }
    });
    y += rowH + gap;
  }
  return c.toDataURL('image/jpeg', 0.9);
}, { k });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
