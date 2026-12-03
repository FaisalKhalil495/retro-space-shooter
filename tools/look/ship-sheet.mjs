// The sheet of designs for your ship (tools/look/ship-designs.js) beside
// today's: magnified, banking, turned to show its shape, and at play size
// over level 1.
// node tools/look/ship-sheet.mjs <out.jpg> [designs module, default ship-designs.js]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const mod = process.argv[3] || 'ship-designs.js';
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1900, height: 1200 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
page.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text()));
await page.goto(base + '?level=1&look=4');
await page.waitForTimeout(500);
const url = await page.evaluate(async (mod) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { useDetail } = await import('/js/detail.js' + v);
  const { renderModel, Mesh } = await import('/js/model.js' + v);
  const { BELT_LIGHT, art } = await import('/js/models.js' + v);
  const { buildShip, MAT } = await import('/js/shipmodel.js' + v);
  const { DESIGNS } = await import('/tools/look/' + mod);
  // the game's picture of level 1, a little way in, without the score bar
  window.__ember.frozen = true;
  window.__ember.play();
  const g = window.__ember.game;
  let s = 777;
  g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 120 * 9; i++) {
    g.player.invuln = 1;
    g.update(1 / 120, { dx: 0, dy: 0, fire: false, special: false, tap: false });
  }
  const P = 7.5;
  const bg = document.createElement('canvas');
  bg.width = 208 * P;
  bg.height = 144 * P;
  const bx = useDetail(bg.getContext('2d'));
  bx.setTransform(P, 0, 0, P, 0, 0);
  g.drawHud = () => {};
  const keepP = g.player.x;
  g.player.x = -100;
  g.draw(bx, (q) => Math.round(q * P) / P);
  g.player.x = keepP;

  const TILT = 0.38;
  const today = new Mesh();
  today.tris = buildShip();
  const ships = [{ name: 'TODAY', what: 'TODAY\'S SHIP (THE "F-14" LOOK: BUBBLE CANOPY, TWIN TAIL FINS)', mesh: today, mats: MAT, engines: [[-10.6, 0.1, 0]], flame: ['#c8553f', '#f2864e', '#ffcf8a', '#fff6e0'], size: 1.6 }]
    .concat(DESIGNS.map((d) => ({ ...d, mesh: d.build() })));
  const K = 4;
  const pic = (sh, spin, w = 26, h = 19, scale = 0.84) => renderModel(sh.mesh, { w, h, k: K, scale, cx: w / 2 + 0.3, cy: h / 2 + 0.3, spin, flip: false },
    { ...BELT_LIGHT, mats: sh.mats, light: [0.2, 0.66, 0.72], flat: ['glow', 'energy', ...(sh.flatGlass ? ['glass'] : [])] });

  const Z = 15; // magnified
  const rowH = 330;
  const W = 1980;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = 40 + ships.length * rowH;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#0b0f1c';
  x.fillRect(0, 0, W, c.height);
  // Its engine flames, as the game draws them (a few layers, hot in the
  // middle), at (X, Y) = the picture's centre on the sheet, z = zoom.
  const flames = (sh, X, Y, z, len = 5) => {
    const ta = sh.tilt || TILT;
    for (const [ex, ey, ez] of sh.engines) {
      const fx = X + (ex * 0.84 + 0.3) * z;
      const fy = Y + (0.3 - (ey * Math.cos(ta) - ez * Math.sin(ta)) * 0.84) * z;
      const L = len * 1.5;
      const hh = sh.size;
      x.save();
      x.globalCompositeOperation = 'lighter';
      const gr = x.createRadialGradient(fx, fy, 0, fx, fy, (L * 0.5 + 3) * z);
      gr.addColorStop(0, sh.flame[2] + '55');
      gr.addColorStop(1, sh.flame[2] + '00');
      x.fillStyle = gr;
      x.fillRect(fx - (L * 0.5 + 3) * z, fy - (L * 0.5 + 3) * z, (L * 0.5 + 3) * 2 * z, (L * 0.5 + 3) * 2 * z);
      x.restore();
      [[L, 2.6 * hh / 1.6], [L * 0.8, 2 * hh / 1.6], [L * 0.58, 1.4 * hh / 1.6], [L * 0.3, 0.8 * hh / 1.6]].forEach(([w, h], i) => {
        x.fillStyle = sh.flame[i];
        x.beginPath();
        x.moveTo(fx + 0.5 * z, fy - (h / 2) * z);
        x.lineTo(fx + 0.5 * z, fy + (h / 2) * z);
        x.lineTo(fx - w * z, fy);
        x.fill();
      });
    }
  };
  // Soft light round its glowing parts (reactors, charges), added on top.
  const shine = (sh, X, Y, z) => {
    for (const [ex, ey, ez, r] of sh.lights || []) {
      const fx = X + (ex * 0.84 + 0.3) * z;
      const fy = Y + (0.3 - (ey * Math.cos(sh.tilt || TILT) - ez * Math.sin(sh.tilt || TILT)) * 0.84) * z;
      x.save();
      x.globalCompositeOperation = 'lighter';
      const gr = x.createRadialGradient(fx, fy, 0, fx, fy, r * z);
      gr.addColorStop(0, '#ffcf8a77');
      gr.addColorStop(0.35, '#f2864e33');
      gr.addColorStop(1, '#f2864e00');
      x.fillStyle = gr;
      x.fillRect(fx - r * z, fy - r * z, r * 2 * z, r * 2 * z);
      x.restore();
    }
  };
  const put = (p, X, Y, z) => x.drawImage(p.hi || p, Math.round(X - (p.width * z) / 2), Math.round(Y - (p.height * z) / 2), p.width * z, p.height * z);
  ships.forEach((sh, i) => {
    const y0 = 20 + i * rowH;
    x.fillStyle = i ? '#121831' : '#191a26';
    x.fillRect(10, y0, W - 20, rowH - 14);
    x.fillStyle = '#e3a857';
    x.font = 'bold 30px sans-serif';
    x.fillText(sh.name, 26, y0 + 40);
    x.fillStyle = '#c9c0ab';
    x.font = '19px sans-serif';
    x.fillText(sh.what, 26, y0 + 68);
    const cy = y0 + 190;
    // big, level
    flames(sh, 240, cy, Z, 4);
    put(pic(sh, [['x', sh.tilt || TILT]]), 240, cy, Z);
    shine(sh, 240, cy, Z);
    // turned, to show its shape
    put(pic(sh, [['y', -0.75], ['x', 0.55]], 30, 26), 640, cy, Z * 0.72);
    // from above
    put(pic(sh, [['x', Math.PI / 2 - 0.05]], 26, 26), 960, cy, Z * 0.6);
    // banking: diving, climbing
    put(pic(sh, [['x', (sh.tilt || TILT) - 0.4]]), 1230, cy - 45, Z * 0.42);
    put(pic(sh, [['x', (sh.tilt || TILT) + 0.4]]), 1230, cy + 55, Z * 0.42);
    // play size over level 1
    const PX = 1440;
    const pw = 520;
    x.drawImage(bg, 300, 240, pw, rowH - 90, PX, y0 + 76, pw, rowH - 90);
    x.save();
    x.beginPath();
    x.rect(PX, y0 + 76, pw, rowH - 90);
    x.clip();
    const p = pic(sh, [['x', sh.tilt || TILT]]);
    const sx = PX + 150;
    const sy = y0 + 76 + (rowH - 90) / 2;
    flames(sh, sx, sy, P, 6);
    put(p, sx, sy, P);
    shine(sh, sx, sy, P);
    // its shots
    x.fillStyle = '#f2cf8a';
    for (let k = 0; k < 3; k++) x.fillRect(sx + 120 + k * 90, sy + 5, 30, 8);
    x.restore();
    x.fillStyle = '#7f86a0';
    x.font = '16px sans-serif';
    x.fillText('LEVEL', 26, y0 + 300);
    x.fillText('TURNED', 560, y0 + 300);
    x.fillText('FROM ABOVE', 900, y0 + 300);
    x.fillText('DIVE / CLIMB', 1180, y0 + 300);
    x.fillText('AT PLAY SIZE', PX, y0 + 300);
  });
  return c.toDataURL('image/jpeg', 0.9);
}, mod);
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close();
server.close();
