// The comparison table of Rust Moon's enemy looks in the new style: the
// Dust Pirates (tools/look/rust-designs.js) and three more complete sets
// (tools/look/rust-sets.js), one row per enemy, today's sprite first.
// node tools/look/rust-sets-sheet.mjs <out.jpg> [fineness]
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
  const { SPRITES } = await import('/js/sprites.js' + v);
  const { renderModel } = await import('/js/model.js');
  const t = Date.now();
  const { ROWS, DUST_LOOK } = await import('/tools/look/rust-designs.js?' + t);
  const { SETS, ORDER } = await import('/tools/look/rust-sets.js?' + t);
  const Z = 10;
  const labelW = 40, gap = 12, headH = 84, colW = 300;
  const cols = [['', 'TODAY'], ['A', 'DUST PIRATES'], ...Object.entries(SETS).map(([l, s]) => [l, s.name])];
  const rowH = (r) => (r[2][1] + r[2][2] * 2) * Z + 40;
  const W = labelW + cols.length * (colW + gap) + gap;
  const H = headH + ROWS.reduce((a, r) => a + rowH(r) + gap, 0) + 10;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, W, H);
  cols.forEach(([l, n], i) => {
    const cx = labelW + gap + i * (colW + gap);
    x.fillStyle = '#e3a857'; x.font = 'bold 46px sans-serif'; x.fillText(l, cx + 4, 56);
    x.fillStyle = '#efe3cf'; x.font = 'bold 24px sans-serif'; x.fillText(n, cx + (l ? 44 : 6), 52);
  });
  let y = headH;
  ROWS.forEach((row, ri) => {
    const [label, sprite, [w, h, pad], tilt, scale, n, build] = row;
    const kind = ORDER[ri];
    const rh = rowH(row);
    const view = { w: w + pad * 2, h: h + pad * 2, k, scale, cx: (w + pad * 2) / 2, cy: (h + pad * 2) / 2, spin: [['x', tilt]], flip: kind !== 'spinner' };
    cols.forEach(([l], i) => {
      const cx = labelW + gap + i * (colW + gap);
      x.fillStyle = '#2c1a1c'; x.fillRect(cx, y, colW, rh);
      x.fillStyle = '#3e2622'; x.fillRect(cx, y + rh * 0.55, colW, rh * 0.45);
      let pic, name = '';
      if (!l) {
        const s = SPRITES[kind === 'turret' ? 'turretOpen' : sprite];
        x.drawImage(s.hi || s, Math.round(cx + colW / 2 - (s.width * Z) / 2), Math.round(y + 6 + pad * Z + ((h - s.height) * Z) / 2), s.width * Z, s.height * Z);
        name = label;
      } else if (l === 'A') {
        pic = renderModel(build(kind === 'turret' ? 3 : kind === 'weaver' ? 1 : 0, n), view, DUST_LOOK);
        name = label;
      } else {
        const [nm, mk] = SETS[l].models[kind];
        const arg = kind === 'turret' ? 1 : kind === 'weaver' ? 0.25 : kind === 'crawler' || kind === 'drifter' ? 0.6 : 0;
        pic = renderModel(mk(arg), view, SETS[l].look);
        name = nm;
      }
      if (pic) x.drawImage(pic.hi, Math.round(cx + colW / 2 - (pic.width * Z) / 2), y + 6, pic.width * Z, pic.height * Z);
      x.fillStyle = '#c9c0ab'; x.font = '18px sans-serif'; x.fillText(name, cx + 8, y + rh - 10);
    });
    y += rh + gap;
  });
  return c.toDataURL('image/jpeg', 0.9);
}, { k });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
