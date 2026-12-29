// Draws the home-screen icons and the link-preview picture from the game's
// own art. Run it again after changing the ship or the title:
// PLAYWRIGHT_PATH=/opt/node22/lib/node_modules/playwright node tools/make-icons.mjs [corsair] [folder]
// corsair: with the new look's ship; folder: where to (icons/ if left out).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { Buffer } from 'node:buffer';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = new URL('..', import.meta.url).pathname;
const corsair = process.argv[2] === 'corsair';
const to = (corsair ? process.argv[3] : process.argv[2]) || root + 'icons';
const { server, base } = await serve();
const browser = await chromium.launch();
const page = await (await browser.newContext()).newPage();
page.on('pageerror', (e) => console.log('error:', e.message));
await page.goto(base);
await page.waitForTimeout(500);
const files = await page.evaluate(async (corsair) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { SPRITES } = await import('/js/sprites.js' + v);
  const { PAL } = await import('/js/config.js' + v);
  let seed = 7;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = {};

  // The icon: your ship on deep space, with its flame and a few embers.
  // (Everything inside the middle 80%, so phones that cut icons into
  // circles or rounded squares never clip the ship.)
  const icon = (size) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    const g = x.createRadialGradient(size * 0.55, size * 0.45, size * 0.05, size * 0.5, size * 0.5, size * 0.75);
    g.addColorStop(0, '#232c4a');
    g.addColorStop(1, PAL.void);
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    const s = size / 512;
    for (let i = 0; i < 40; i++) {
      x.fillStyle = i % 5 ? '#34406a' : PAL.bluePale;
      const r = (i % 7 === 0 ? 4 : 2.5) * s;
      x.fillRect(rand() * size, rand() * size, r, r);
    }
    const ship = SPRITES.player.hi;
    const k = Math.floor((size * 0.56) / ship.width); // whole sharp pixels per pixel
    const w = ship.width * k;
    const h = ship.height * k;
    const sx = Math.round((size - w) / 2 + size * 0.06);
    const sy = Math.round((size - h) / 2);
    // The flame: a tapered glow out of the engine.
    const fl = (len, th, col) => {
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(sx + k, sy + h / 2 - th / 2);
      x.lineTo(sx - len, sy + h / 2);
      x.lineTo(sx + k, sy + h / 2 + th / 2);
      x.fill();
    };
    fl(size * 0.2, h * 0.5, PAL.amberSoft);
    fl(size * 0.13, h * 0.3, PAL.amberLight);
    fl(size * 0.05, h * 0.14, PAL.cream);
    x.drawImage(ship, sx, sy, w, h);
    for (let i = 0; i < 9; i++) {
      x.fillStyle = [PAL.amber, PAL.amberLight, PAL.redSoft][i % 3];
      const r = (3 + (i % 3) * 2) * s;
      x.fillRect(sx - size * (0.06 + rand() * 0.22), sy + h / 2 + (rand() - 0.5) * size * 0.3, r, r);
    }
    return c.toDataURL('image/png');
  };
  // The new look's icon: the Corsair climbing out of the glow of a burning
  // world, painted on a small grid and shown sharp (`dot` pixels a dot).
  const { renderShip } = await import('/js/shipmodel.js' + v);
  const T = await import('/js/titleart.js' + v);
  const { rgba } = await import('/js/detail.js' + v);
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const icon2 = (size, dot, big = 1) => {
    const n = size / dot;
    const S = { W: n, H: n, buf: new Uint32Array(n * n) };
    const u = n / 128;
    const sky = ['#0b0f1c', '#141a2e', '#1d2540', '#34294a', '#5e2f3a', '#8a4a34', '#c9753f', '#e3a857', '#f2cf8a'];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        // the burning world low on the left, its glow fading up into space
        const d = Math.hypot(x - n * 0.2, y - n * 1.02) / n;
        const q = B4[(y & 3) * 4 + (x & 3)] / 16 - 0.47;
        const heat = d < 0.34 ? 5.4 + (0.34 - d) * 3 : Math.max(0, 4.9 - (d - 0.34) * 7.4);
        S.buf[y * n + x] = rgba(sky[Math.max(0, Math.min(8, Math.round(heat + q * 0.9)))]);
      }
    }
    for (let i = 0; i < 34; i++) {
      const x = Math.floor(rand() * n);
      const y = Math.floor(rand() * n * 0.62);
      if (Math.hypot(x - n * 0.2, y - n * 1.02) / n > 0.72) S.buf[y * n + x] = rgba(i % 4 ? '#5a6a9a' : PAL.cream);
    }
    const ship = new Uint32Array(n * n);
    const pos = renderShip(ship, n, n, { yaw: -0.4, pitch: 0.62, roll: 0.78, scale: 4.75 * big * u, cx: n * 0.55, cy: n * 0.46, dist: 60 }, rgba, T.corsairCraft());
    for (const t of pos.tails) T.trail(S, [[t.x, t.y], [t.x - 12 * u, t.y + 9 * u], [t.x - 26 * u, t.y + 21 * u], [t.x - 44 * u, t.y + 38 * u]], 8 * u);
    for (let i = 0; i < ship.length; i++) if (ship[i]) S.buf[i] = ship[i];
    const low = document.createElement('canvas');
    low.width = low.height = n;
    low.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(S.buf.buffer), n, n), 0, 0);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(low, 0, 0, size, size);
    return c.toDataURL('image/png');
  };
  out['icon-192.png'] = corsair ? icon2(192, 2) : icon(192);
  out['icon-512.png'] = corsair ? icon2(512, 4) : icon(512);
  // (for phones that cut icons into a circle: all of the ship inside it)
  if (corsair) out['icon-mask-512.png'] = icon2(512, 4, 0.8);
  out['apple-touch-icon.png'] = corsair ? icon2(180, 2) : icon(180);

  // The link preview: the title badge with your ship (the same as the
  // game's opening screen) on a 1200 x 630 card of space, painted at
  // 600 x 315 and shown 2x, sharp.
  const { paintSky, paintBadge } = await import('/js/titleart.js' + v);
  const PW = 600;
  const PH = 315;
  const S = { W: PW, H: PH, buf: new Uint32Array(PW * PH) };
  paintSky(S, { x: 70, y: 50, r: 70 }, 3);
  const k = 1.18;
  paintBadge(S, k, (PW - 384 * k) / 2 - 18 * k, (PH - 176 * k) / 2 - 22 * k, corsair);
  const low = document.createElement('canvas');
  low.width = PW;
  low.height = PH;
  low.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(S.buf.buffer), PW, PH), 0, 0);
  const card = document.createElement('canvas');
  card.width = 1200;
  card.height = 630;
  const cx = card.getContext('2d');
  cx.imageSmoothingEnabled = false;
  cx.drawImage(low, 0, 0, 1200, 630);
  out['preview.png'] = card.toDataURL('image/png');
  return out;
}, corsair);
fs.mkdirSync(to, { recursive: true });
for (const [name, url] of Object.entries(files)) {
  fs.writeFileSync(to + '/' + name, Buffer.from(url.split(',')[1], 'base64'));
  console.log(to + '/' + name);
}
await browser.close();
server.close();
