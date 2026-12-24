// The comparison sheet for Frostring's world in the new look (level 3's
// redesign, step 1): the four concepts in tools/look/frost-concepts.js,
// each a whole game screen with icebergs to fly round, today's enemies and
// your ship; then today's screen, and the ice up close.
// node tools/look/frost-sheet.mjs <out.png> <level 3 screenshot.png> [fineness] [only these, e.g. AC]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const shot = 'data:image/png;base64,' + fs.readFileSync(process.argv[3]).toString('base64');
const k = +(process.argv[4] || 4);
const only = process.argv[5] || '';
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1900, height: 1300 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base);
await page.waitForTimeout(300);
const url = await page.evaluate(async ({ k, shot, only }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { art } = await import('/js/models.js' + v);
  const { SPRITES } = await import('/js/sprites.js' + v);
  const { CONCEPTS, paintScene, iceberg, GAME } = await import('/tools/look/frost-concepts.js?' + Date.now());
  const today = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = shot; });
  const SW = GAME.W * k, SH = GAME.H * k;
  const scene = (id) => {
    const s = paintScene(id, k);
    const o = s.getContext('2d');
    o.imageSmoothingEnabled = false;
    // the solid ice: the sizes the level has today
    for (const [x, y, w, h, seed] of [[82, 106, 40, 26, 3], [128, 38, 26, 38, 8], [172, 112, 22, 15, 5], [66, 34, 18, 13, 12], [196, 76, 28, 34, 21]]) iceberg(o, id, k, x, y, w, h, seed, { mark: id === 'D' });
    const put = (name, gx, gy) => { const f = SPRITES[name]; if (!f) return; const hi = f.hi || f; o.drawImage(hi, Math.round(gx * k), Math.round(gy * k), f.width * k, f.height * k); };
    put('gunner_frost', 158, 56); put('drifter_frost', 112, 72); put('drifter_frost', 126, 70); put('drifter_frost', 140, 72);
    put('sniper_frost', 186, 24); put('weaver_frost', 92, 58); put('spinner_frost', 150, 98); put('seeker_frost', 102, 18);
    const A = art('player', k); const f = A.frames.get(3); o.drawImage(f.hi, Math.round((18 - A.pad) * k), Math.round((66 - A.pad) * k));
    for (const x of [48, 70]) { o.fillStyle = '#e3a857'; o.fillRect((x - 1) * k, 71.25 * k, 4 * k, 1.5 * k); o.fillStyle = '#ffe2a6'; o.fillRect((x + 2) * k, 71 * k, 4.5 * k, 2 * k); o.fillStyle = '#fffaf0'; o.fillRect((x + 3.5) * k, 71.5 * k, 3 * k, k); }
    return s;
  };
  const ids = only ? [...only] : Object.keys(CONCEPTS);
  const cells = ids.map((id) => [id + '   ' + CONCEPTS[id].name, () => scene(id)]);
  if (!only) {
    cells.push(['TODAY', () => today]);
    cells.push(['THE ICE UP CLOSE  (A, B, C, D)', () => {
      const c = document.createElement('canvas'); c.width = SW; c.height = SH; const o = c.getContext('2d'); o.fillStyle = '#121c30'; o.fillRect(0, 0, SW, SH);
      ids.forEach((id, i) => iceberg(o, id, k * 2, 27 + (i % 2) * 52, 18.5 + Math.floor(i / 2) * 35, 42, 30, 3 + i * 4, { mark: id === 'D' }));
      return c;
    }]);
  }
  const gap = 20, head = 62, cols = only.length === 1 ? 1 : 2;
  const rows = Math.ceil(cells.length / cols);
  const c = document.createElement('canvas'); c.width = SW * cols + gap * (cols + 1); c.height = (SH + head) * rows + gap;
  const x = c.getContext('2d'); x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, c.width, c.height);
  cells.forEach(([label, make], i) => {
    const px = gap + (i % cols) * (SW + gap), py = Math.floor(i / cols) * (SH + head);
    x.fillStyle = '#e3a857'; x.font = 'bold 34px sans-serif'; x.fillText(label, px + 4, py + 46);
    x.imageSmoothingEnabled = false; x.drawImage(make(), px, py + head, SW, SH);
  });
  return c.toDataURL('image/png');
}, { k, shot, only });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
