// The picture sheet of the fresh ideas (tools/look/frost-fresh.js): each
// big, and at play size in the Ring of Ice.
// node tools/look/frost-fresh-sheet.mjs <big.png> <scenes.png>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { sculpt } = await import('./sculpt.mjs');
const { IDEAS } = await import('./frost-fresh.js');
const K = 4;
const pics = Object.entries(IDEAS).map(([id, I]) => ({ id, name: I.name, list: I.list.map(([name, w, h, make]) => { const { parts, lamps, ...view } = make(); const p = sculpt({ parts, lamps }, { w, h, k: K, mats: I.mats, ...view }); return { name, W: p.W, H: p.H, data: Buffer.from(p.data.buffer).toString('base64') }; }) }));
const { server, base } = await serve();
const b = await chromium.launch();
const page = await b.newPage();
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base);
await page.waitForTimeout(300);
const urls = await page.evaluate(async ({ pics, K }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { crystalShape, IcePicture } = await import('/js/ice.js' + v);
  const { ringArt } = await import('/js/icering.js' + v);
  const { art } = await import('/js/models.js' + v);
  for (const I of pics) for (const p of I.list) { const c = document.createElement('canvas'); c.width = p.W; c.height = p.H; const raw = Uint8ClampedArray.from(atob(p.data), (q) => q.charCodeAt(0)); c.getContext('2d').putImageData(new ImageData(raw, p.W, p.H), 0, 0); p.c = c; }
  const Z = 4, cw = 420, rh = 380, W = cw * 4 + 50;
  const c = document.createElement('canvas'); c.width = W; c.height = pics.length * (rh + 74) + 10;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, W, c.height);
  pics.forEach((I, r) => {
    const y = r * (rh + 74);
    x.fillStyle = '#e3a857'; x.font = 'bold 44px sans-serif'; x.fillText(I.id + '  ' + I.name, 14, y + 52);
    I.list.forEach((p, i) => {
      const X = 10 + i * (cw + 10), Y = y + 68;
      x.fillStyle = '#18264a'; x.fillRect(X, Y, cw, rh); x.fillStyle = '#20305a'; x.fillRect(X, Y + rh * 0.6, cw, rh * 0.4);
      const z = Math.min(Z, Math.floor(Math.min((cw - 10) / p.W, (rh - 40) / p.H)));
      x.drawImage(p.c, Math.round(X + cw / 2 - (p.W * z) / 2), Math.round(Y + (rh - 30) / 2 - (p.H * z) / 2), p.W * z, p.H * z);
      x.fillStyle = '#e6dcc4'; x.font = '22px sans-serif'; x.fillText(p.name, X + 12, Y + rh - 14);
    });
  });
  const A = ringArt(K), SW = 208 * K, SH = 144 * K;
  const s2 = document.createElement('canvas'); s2.width = SW * 2 + 30; s2.height = (SH + 56) * 2; const o = s2.getContext('2d'); o.imageSmoothingEnabled = false; o.fillStyle = '#0b0f1c'; o.fillRect(0, 0, s2.width, s2.height);
  pics.forEach((I, i) => {
    const X = 10 + (i % 2) * (SW + 10), Y = Math.floor(i / 2) * (SH + 56) + 50;
    o.fillStyle = '#e3a857'; o.font = 'bold 32px sans-serif'; o.fillText(I.id + '  ' + I.name, X + 4, Y - 13);
    o.save(); o.beginPath(); o.rect(X, Y, SW, SH); o.clip(); o.drawImage(A.sky.hi, X, Y); A.rows.forEach((r, q) => o.drawImage(r.pic.hi, X - q * 60, Y + r.y * K));
    const put = (hi, gx, gy) => o.drawImage(hi, Math.round(X + gx * K - hi.width / 2), Math.round(Y + gy * K - hi.height / 2));
    for (const [w, h, gx, gy, sd] of [[36, 30, 92, 110, 4], [18, 13, 62, 30, 7]]) put(new IcePicture(crystalShape(w, h, sd), K).all().hi, gx, gy);
    const [a, g, s, n] = I.list.map((p) => p.c);
    put(a, 104, 38); put(a, 126, 48); put(a, 146, 34); put(a, 84, 70); put(g, 172, 72); put(s, 140, 102); put(n, 180, 26); put(n, 176, 122);
    put(art('player', K).frames.get(3).hi, 24, 66); o.restore();
  });
  return [c.toDataURL('image/png'), s2.toDataURL('image/png')];
}, { pics, K });
urls.forEach((u, i) => fs.writeFileSync(process.argv[2 + i], Buffer.from(u.split(',')[1], 'base64')));
await b.close(); server.close();
