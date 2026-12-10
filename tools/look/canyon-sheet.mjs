// The comparison sheet for Rust Moon's world in the new look (level 2's
// redesign, step 3): today's canyon (a screenshot) and the three concepts
// in tools/look/canyon-concepts.js, each a whole game screen with the
// level's real new enemies, bullets and your ship placed on it.
// node tools/look/canyon-sheet.mjs <out.jpg> <level 2 screenshot.png> [fineness]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const shot = 'data:image/png;base64,' + fs.readFileSync(process.argv[3]).toString('base64');
const k = +(process.argv[4] || 4);
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1900, height: 1300 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
page.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text()));
await page.goto(base);
await page.waitForTimeout(300);
const url = await page.evaluate(async ({ k, shot }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { art } = await import('/js/models.js' + v);
  const B = await import('/js/bullets.js' + v);
  const { CONCEPTS, paintScene, paintSpire, GAME } = await import('/tools/look/canyon-concepts.js?' + Date.now());
  const today = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = shot; });
  const SW = GAME.W * k, SH = GAME.H * k;
  const gap = 24, head = 70;
  const W = SW * 2 + gap * 3, H = (SH + head) * 2 + gap * 2;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, W, H);
  const R = B.bulletArt(k).rust;
  const scene = (id) => {
    const s = paintScene(id, k);
    const o = s.getContext('2d');
    o.imageSmoothingEnabled = false;
    const spires = [[34, 14, 50, 3], [80, 12, 28, 5], [124, 15, 64, 9], [178, 13, 40, 2]].map(([sx, w, h, seed]) => paintSpire(o, id, k, sx, w, h, seed));
    const put = (name, frame, gx, gy) => {
      const A = art(name, k);
      const f = A.frames.get(frame);
      o.drawImage(f.hi, Math.round((gx - A.pad) * k), Math.round((gy - A.pad) * k));
    };
    const bullet = (set, i, gx, gy) => { const f = R[set][i]; o.drawImage(f.hi, Math.round(gx * k - f.hi.width / 2), Math.round(gy * k - f.hi.height / 2)); };
    // the turret on the tallest spire, open
    const t = spires[2];
    put('turret', 3, t.x + t.w / 2 - 5.5, t.top - 5);
    put('crawler', 1, 150, GAME.FY - 9);
    put('player', 3, 16, 58);
    [116, 131, 146].forEach((gx, i) => put('drifter_rust', i * 2, gx, 22 + i * 2));
    put('gunner_rust', 0, 168, 12);
    put('weaver_rust', 3, 74, 36);
    put('raider', 1, 96, 66);
    put('raider', 1, 112, 70);
    put('spinner_rust', 2, 186, 56);
    bullet('drifter_rust', 2, 58, 60);
    bullet('gunner_rust', 1, 150, 40);
    bullet('raider', 16, 80, 68);
    B.drawMortarRing((() => { o.save(); o.scale(k, k); return o; })(), 30, 98, 0.5, 0);
    o.restore();
    bullet('mortarShell', 1, 60, 88);
    return s;
  };
  const panels = [['TODAY', null], ['A  ' + CONCEPTS.A.name, 'A'], ['B  ' + CONCEPTS.B.name, 'B'], ['C  ' + CONCEPTS.C.name, 'C']];
  panels.forEach(([label, id], i) => {
    const px = gap + (i % 2) * (SW + gap);
    const py = Math.floor(i / 2) * (SH + head + gap) + 10;
    x.fillStyle = '#e3a857'; x.font = 'bold 38px sans-serif'; x.fillText(label, px + 4, py + 46);
    if (id) x.drawImage(scene(id), px, py + head);
    else { x.imageSmoothingEnabled = true; x.drawImage(today, 0, 0, today.width, today.height, px, py + head, SW, SH); x.imageSmoothingEnabled = false; }
  });
  return c.toDataURL('image/jpeg', 0.9);
}, { k, shot });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
