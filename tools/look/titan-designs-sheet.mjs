// The Mesa Titan's new looks (tools/look/titan-designs.js) beside the first
// draft (tools/look/titan-model.js): each at stage 1, with a hand broken and its eye
// open, at stage 3 winded with its heart open, and in the game at play
// size slamming a fist at your ship in the dusk canyon.
// node tools/look/titan-designs-sheet.mjs <out.jpg> [fineness]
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
const url = await page.evaluate(async ({ k }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { art } = await import('/js/models.js' + v);
  const { canyonArt } = await import('/js/canyon2.js' + v);
  const T = await import('/js/terrain.js' + v);
  const B = await import('/js/bullets.js' + v);
  const { useDetail } = await import('/js/detail.js' + v);
  const { renderModel } = await import('/js/model.js' + v);
  const TA = await import('/tools/look/titan-model.js');
  const D = await import('/tools/look/titan-designs.js?' + Date.now());
  const { SPIN, fromScreen } = TA;
  const OX = 150, OY = 126;
  const F = (sx, sy, z = 4) => fromScreen(sx - OX, sy - OY, z);
  const looks = [
    { name: 'FIRST DRAFT', mesh: TA.titanMesh, look: TA.TITAN_LOOK, spin: SPIN },
    ...D.DESIGNS.map((d) => ({ ...d, look: D.LOOK, spin: D.SPIN })),
  ];
  const A = canyonArt(k);
  const floorPic = T.duskFloorTile(14, k);
  const ship = art('player', k).frames.get(3);
  const all = [1, 1, 1];
  const rows = [
    ['STAGE 1', { stage: 0, L: { F: F(98, 98), crystals: all }, R: { F: F(122, 108, -4), crystals: all } }],
    ['HAND BROKEN: EYE OPEN', { stage: 0, visor: 1, eye: 1, L: { F: F(98, 104), crystals: [0, 0, 0] }, R: { F: F(122, 108, -4), crystals: all } }],
    ['STAGE 3: HEART OPEN', { stage: 2, heart: 1, L: { F: F(92, 122), crystals: all, open: true }, R: { F: F(120, 122, -4), crystals: all, open: true } }],
    ['IN THE GAME: FIST SLAM', { stage: 0, L: { F: F(48, 38), crystals: all, bend: -1 }, R: { F: F(118, 120, -4), crystals: all } }],
  ];
  function scene(look, pose, game) {
    const c = document.createElement('canvas');
    c.width = 208 * k; c.height = 144 * k;
    const x = useDetail(c.getContext('2d'));
    x.imageSmoothingEnabled = false;
    x.drawImage(A.sky.hi, 0, 0, 208 * k, 144 * k);
    for (const [p, y0, off] of [[A.vfar, A.VF0, 30], [A.far, A.F0, 120], [A.mid, A.M0, 60], [A.dust, A.D0, 0]]) x.drawImage(p.hi, off * k, 0, 208 * k, p.hi.height, 0, y0 * k, 208 * k, p.hi.height);
    x.scale(k, k);
    const pic = renderModel(look.mesh(pose), { w: 208, h: 144, k, scale: 1, cx: OX, cy: OY, spin: look.spin, flip: false, noFlash: true }, look.look);
    x.drawImage(pic.hi, 0, 0, 208, 144);
    x.drawImage(floorPic, 0, 130);
    if (game) {
      B.drawMortarRing(x, 48, 128.5, 0.6, 0.05);
      x.drawImage(ship, 42, 96);
    }
    return c;
  }
  const PW = 470, gap = 14, labelH = 44;
  const zoomH = 395;
  const gameH = Math.round((PW * 144) / 208);
  const W = 230 + 4 * (PW + gap);
  const H = 70 + 3 * (zoomH + gap) + gameH + gap + 40;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#100a12'; x.fillRect(0, 0, W, H);
  looks.forEach((l, i) => { x.fillStyle = i ? '#e3a857' : '#9c8a78'; x.font = 'bold 26px sans-serif'; x.fillText(l.name, 230 + i * (PW + gap) + 4, 50); });
  let y = 70;
  rows.forEach(([label, pose], r) => {
    const game = r === 3;
    const h = game ? gameH : zoomH;
    x.fillStyle = '#b09c88'; x.font = 'bold 22px sans-serif';
    label.split(': ').forEach((t, j, a) => x.fillText(t + (j < a.length - 1 ? ':' : ''), 12, y + h / 2 + (j - (a.length - 1) / 2) * 28));
    looks.forEach((l, i) => {
      const sc = scene(l, pose, game);
      const px = 230 + i * (PW + gap);
      x.imageSmoothingEnabled = true;
      if (game) x.drawImage(sc, px, y, PW, gameH);
      else x.drawImage(sc, 70 * k, 22 * k, 138 * k, 116 * k, px, y, PW, zoomH);
    });
    y += h + gap;
  });
  x.fillStyle = '#9c8a78'; x.font = '18px sans-serif';
  x.fillText('Same size, joints, weak spots and attacks in every look; only how it looks changes.', 12, H - 16);
  return c.toDataURL('image/jpeg', 0.9);
}, { k });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
