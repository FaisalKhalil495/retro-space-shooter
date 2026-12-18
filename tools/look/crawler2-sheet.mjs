// Today's Siege Crawler beside the same machine improved for the new look
// in three takes (js/crawlerart2.js: A Armoured, B Invader, C Industrial):
// walking, its core open as it fires, stage 2 (armour
// off), stage 3 (burning), and at play size beside your ship in the dusk
// canyon.
// node tools/look/crawler2-sheet.mjs <out.jpg> [fineness]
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
await page.goto(base + '?look=4');
await page.waitForTimeout(300);
const only = process.env.ONLY || 'TABC'; // (which columns: T today, A, B, C)
const zoom = +(process.env.ZOOM || 5);
const url = await page.evaluate(async ({ k, only, zoom }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { art } = await import('/js/models.js' + v);
  const CA = await import('/js/crawlerart.js' + v);
  const { useDetail } = await import('/js/detail.js' + v);
  const { canyonArt } = await import('/js/canyon2.js' + v);
  const T = await import('/js/terrain.js' + v);
  const C2 = await import('/js/crawlerart2.js' + v);
  const PADX = 6, PADY = 9;
  const PW = 72 + PADX * 2, PH = 52 + PADY * 2; // picture size in game pixels
  const Z = zoom;
  const colW = PW * Z + 24, labelW = 250, gap = 14, headH = 92;
  // [label, stage, hatch, aim, walk step]
  const rows = [['WALKING', 0, 0, 0.32, 0.4], ['CORE OPEN', 0, 1, 0.12, 2.2], ['STAGE 2 ARMOUR OFF', 1, 0, 0.5, 1.3], ['STAGE 3 BURNING', 2, 0.5, 0.25, 3.4], ['IN THE GAME', 0, 0, 0.3, 0.9]];
  const rowH = PH * Z + 20;
  const cols = [['TODAY', CA, null], ...['A', 'B', 'C'].map((t) => [t + '  ' + C2.TAKE_NAMES[t], C2, t])].filter((c) => only.includes(c[2] || 'T'));
  const W = labelW + cols.length * (colW + gap) + gap;
  const H = headH + rows.length * (rowH + gap) + 10;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#100a12'; x.fillRect(0, 0, W, H);
  // the Siege Crawler, drawn the way the game draws it
  const pic = ([, M, take], stage, hatch, ang, step) => {
    const cv = document.createElement('canvas');
    cv.width = PW * 8; cv.height = PH * 8;
    const ctx = useDetail(cv.getContext('2d'));
    ctx.imageSmoothingEnabled = false;
    ctx.scale(8, 8);
    const ox = PADX, oy = PADY;
    if (!take) {
      M.drawLegs(ctx, ox, oy, step, 1, false);
      ctx.drawImage(CA.CRAWLER.bodies[stage], ox, oy);
      M.drawCore(ctx, ox + CA.CORE.x, oy + CA.CORE.y, hatch, 0.3, false);
      M.drawBarrel(ctx, ox + CA.PIVOT.x, oy + CA.PIVOT.y, ang + Math.PI, 18, 0);
      M.drawLegs(ctx, ox, oy, step + 1, 1, true);
    } else {
      M.drawShadow(ctx, ox, oy + 51.75);
      M.drawLegs(ctx, ox, oy, step, 1, false, take);
      ctx.drawImage(M.crawlerBody(stage, k, take), ox, oy);
      M.drawExtras(ctx, ox, oy, 0.3 + step, take);
      M.drawCore(ctx, ox + CA.CORE.x, oy + CA.CORE.y, hatch, 0.3, false, take);
      M.drawBarrel(ctx, ox + CA.PIVOT.x, oy + CA.PIVOT.y, ang + Math.PI, 18, 0, take);
      M.drawLegs(ctx, ox, oy, step + 1, 1, true, take);
      ctx.drawImage(M.crawlerFront(k, take), ox, oy);
    }
    return { hi: cv, width: PW, height: PH };
  };
  // the dusk canyon, as the game draws it (one screen, 208 x 144)
  const A = canyonArt(k);
  const scene = document.createElement('canvas');
  scene.width = 208 * k; scene.height = 144 * k;
  const s = scene.getContext('2d');
  s.imageSmoothingEnabled = false;
  s.drawImage(A.sky.hi, 0, 0, 208 * k, 144 * k);
  for (const [p, y0, off] of [[A.vfar, A.VF0, 30], [A.far, A.F0, 120], [A.mid, A.M0, 60], [A.dust, A.D0, 0]]) s.drawImage(p.hi, off * k, 0, 208 * k, p.hi.height, 0, y0 * k, 208 * k, p.hi.height);
  const floor = T.duskFloorTile(14, k);
  s.drawImage(floor.hi, 0, 0, 208 * k, 14 * k, 0, 130 * k, 208 * k, 14 * k);
  const sp = T.duskSpireImage(12, 30, 4, k);
  s.drawImage(sp.hi, 92 * k, 100 * k);
  s.drawImage(T.spireFoot(12, k).hi, (92 - 16) * k, 128.5 * k);
  const ship = art('player', k).frames.get(3);

  cols.forEach(([name], i) => {
    const cx = labelW + gap + i * (colW + gap);
    x.fillStyle = '#e3a857'; x.font = 'bold 24px sans-serif'; x.fillText(name, cx + 6, 56);
  });
  let y = headH;
  for (const [label, stage, hatch, ang, step] of rows) {
    x.fillStyle = '#b09c88'; x.font = 'bold 24px sans-serif';
    label.replace(/(STAGE \d) /, '$1|').split('|').forEach((t, i, a) => x.fillText(t, 14, y + rowH / 2 + 8 + (i - (a.length - 1) / 2) * 30));
    cols.forEach((col, i) => {
      const cx = labelW + gap + i * (colW + gap);
      const p = pic(col, stage, hatch, ang, step);
      if (label === 'IN THE GAME') {
        // play size: the right of the screen as a phone shows it
        const gx = 40, gy = 144 - 92; // the part of the screen shown (game pixels)
        const z = colW / (208 - gx);
        x.imageSmoothingEnabled = true; // (shrunk below its own fineness: smooth it, as a phone's bigger screen would show it)
        x.drawImage(scene, gx * k, gy * k, (208 - gx) * k, 92 * k, cx, y, colW, 92 * z);
        x.drawImage(ship.hi, cx + (52 - gx) * z, y + (78 - gy) * z, ship.width * z, ship.height * z);
        x.drawImage(p.hi, cx + (130 - PADX - gx) * z, y + (78 - PADY - gy) * z, PW * z, PH * z);
        x.imageSmoothingEnabled = false;
      } else {
        x.fillStyle = '#2a1824'; x.fillRect(cx, y, colW, rowH);
        x.fillStyle = '#3a1f26'; x.fillRect(cx, y + rowH * 0.6, colW, rowH * 0.4);
        x.drawImage(p.hi, cx + 12, y + 10, PW * Z, PH * Z);
      }
    });
    y += rowH + gap;
  }
  return c.toDataURL('image/jpeg', 0.9);
}, { k, only, zoom });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
