// The White Front's bullets at one zoom beside your ship: today's, a first
// drawing and the new ones, and the square of each that hurts.
// node tools/look/bullet-size-sheet.mjs <out.png> <first drawing's wolfbullets.js>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const b = await chromium.launch();
const page = await b.newPage();
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.route('**/js/first.js*', (q) => q.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(process.argv[3], 'utf8') }));
await page.goto(base + '?level=4&look=4');
await page.waitForTimeout(300);
const url = await page.evaluate(async () => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const [A, B, { drawWolfShot }, { art }, { useDetail }] = await Promise.all(['first', 'wolfbullets', 'wolves', 'models', 'detail'].map((n) => import(`/js/${n}.js${v}`)));
  const Z = 14, CW = [250, 200, 400, 300], RH = 132, G = 10, top = 210, W = 1220;
  const X = CW.map((_, i) => 14 + CW.slice(0, i).reduce((s, q) => s + q + 14, 0));
  const rows = [['TWIN DART', 'tracer'], ['NEEDLE WING', 'rail'], ['WOLF HOUND', 'slag'], ['FLAK STAR', 'flak'], ['CREST BOMBER', 'shard'], ['SHELF SKIFF', 'slug'], ['SNOW ROLLER', 'ice'], ['ROCKET SLED', 'rocket']];
  const c = document.createElement('canvas'); c.width = W; c.height = top + rows.length * (RH + G) + 4;
  const x = useDetail(c.getContext('2d')); x.imageSmoothingEnabled = false; x.fillStyle = '#0b1020'; x.fillRect(0, 0, W, c.height);
  const text = (s, px, py, size, col = '#f3e2c0', w = 'bold') => { x.fillStyle = col; x.font = `${w} ${size}px sans-serif`; x.fillText(s, px, py); };
  const cell = (q, Y, h, f) => { x.save(); x.beginPath(); x.rect(X[q], Y, CW[q], h); x.clip(); const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, '#9fb0b7'); g.addColorStop(1, '#d3dad8'); x.fillStyle = g; x.fillRect(X[q], Y, CW[q], h); x.translate(X[q] + CW[q] / 2, Y + h / 2); x.scale(Z, Z); f(); x.restore(); };
  // your ship, at the same zoom
  x.save(); const g = x.createLinearGradient(0, 12, 0, 140); g.addColorStop(0, '#9fb0b7'); g.addColorStop(1, '#d3dad8'); x.fillStyle = g; x.fillRect(14, 12, 330, 132); x.translate(179, 78); x.scale(Z, Z); const s = art('player', 4).frames.get(3); x.drawImage(s, -s.width / 2, -s.height / 2); x.restore();
  text('Your ship, at the same zoom', 366, 62, 27);
  text('White square: the part of a bullet that hurts you (never changes)', 366, 100, 23, '#b9c2cc', 'normal');
  ['', 'TODAY', 'MY FIRST DRAWING', 'RESIZED'].forEach((h, i) => text(h, X[i] + 4, top - 14, 26, i === 3 ? '#ffb654' : '#f3e2c0'));
  const hurt = (kind) => { x.strokeStyle = '#ffffff'; x.lineWidth = 0.22; if (kind === 'rocket') x.strokeRect(-3, -1.5, 7, 3); else x.strokeRect(-1.5, -1.5, 3, 3); };
  rows.forEach(([name, kind], r) => {
    const Y = top + r * (RH + G);
    text(name, X[0] + 4, Y + RH / 2 + 9, 25);
    cell(1, Y, RH, () => {
      if (kind === 'rocket') { x.save(); x.rotate(Math.PI); x.fillStyle = '#05060b'; x.fillRect(-3.5, -1.5, 7, 3); x.fillStyle = '#7f899c'; x.fillRect(-3, -0.75, 5.5, 1.5); x.fillStyle = '#eab25a'; x.fillRect(1.5, -0.75, 1, 1.5); x.fillStyle = '#ffe6bc'; x.fillRect(-5, -0.75, 1.5, 1.5); x.fillStyle = '#f2864e'; x.fillRect(-6.5, -0.5, 1.5, 1); x.restore(); } else drawWolfShot(x, { kind, x: 0, y: 0, vx: -1, vy: 0, t: 0 }, (n) => n);
      hurt(kind);
    });
    [A, B].forEach((M, q) => cell(2 + q, Y, RH, () => { const p = M.wolfShot(4, kind, Math.PI, 0); x.drawImage(p, -p.width / 2, -p.height / 2); hurt(kind); }));
  });
  return c.toDataURL('image/png');
});
fs.writeFileSync(process.argv[2], Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
