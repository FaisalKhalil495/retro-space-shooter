// The owner's second Mesa Titan picture (design 2, the stalker) beside its
// tracing in the game's pixel style (tools/rust-moon/stalker-trace.js): the painting, the tracing
// up close, the tracing at play size in the dusk canyon beside your ship,
// and the tracing through its fight (eyes open, a hand broken, stage 2,
// stage 3 with its heart open).
// node tools/rust-moon/stalker-sheet.mjs <out.jpg> [fineness]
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
const painting = 'data:image/jpeg;base64,' + fs.readFileSync(new URL('../../art/rust-moon/boss/owner-titan2.jpg', import.meta.url)).toString('base64');
const url = await page.evaluate(async ({ k, painting }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { art } = await import('/js/models.js' + v);
  const { canyonArt } = await import('/js/canyon2.js' + v);
  const T = await import('/js/terrain.js' + v);
  const { useDetail } = await import('/js/detail.js' + v);
  const TT = await import('/tools/rust-moon/stalker-trace.js?' + Date.now());
  const img = new Image();
  img.src = painting;
  await img.decode();
  const pc = document.createElement('canvas');
  pc.width = img.width; pc.height = img.height;
  const px = pc.getContext('2d');
  px.drawImage(img, 0, 0);
  const pd = px.getImageData(0, 0, img.width, img.height).data;
  const sample = (x, y) => {
    const i = (Math.max(0, Math.min(img.height - 1, Math.round(y))) * img.width + Math.max(0, Math.min(img.width - 1, Math.round(x)))) * 4;
    return [pd[i], pd[i + 1], pd[i + 2]];
  };
  // the tracing as a picture at fineness kk, game size at `scale`
  const pic = (state, kk, scale = 0.1) => {
    const { w, h, data } = TT.paintStalker(TT.stalkerShapes(state), kk, sample, () => true, TT.FRAME, scale);
    const hi = document.createElement('canvas');
    hi.width = w; hi.height = h;
    hi.getContext('2d').putImageData(new ImageData(data, w, h), 0, 0);
    const c = document.createElement('canvas');
    c.width = Math.round(w / kk); c.height = Math.round(h / kk);
    c.hi = hi;
    return c;
  };
  const A = canyonArt(k);
  const floorPic = T.duskFloorTile(14, k);
  const ship = art('player', k).frames.get(3);
  const SC = TT.SCALE;
  const W0 = (TT.FRAME[2] - TT.FRAME[0]) * SC;
  const H0 = (TT.FRAME[3] - TT.FRAME[1]) * SC;
  const PX = 208 - W0 - 8; // where it stands on the screen
  const PY = 133 - H0; // (its feet just behind the canyon floor)
  function scene(state, withShip = true) {
    const c = document.createElement('canvas');
    c.width = 208 * k; c.height = 144 * k;
    const x = useDetail(c.getContext('2d'));
    x.imageSmoothingEnabled = false;
    x.drawImage(A.sky.hi, 0, 0, 208 * k, 144 * k);
    for (const [p, y0, off] of [[A.vfar, A.VF0, 30], [A.far, A.F0, 120], [A.mid, A.M0, 60], [A.dust, A.D0, 0]]) x.drawImage(p.hi, off * k, 0, 208 * k, p.hi.height, 0, y0 * k, 208 * k, p.hi.height);
    x.scale(k, k);
    x.drawImage(floorPic, 0, 130);
    x.drawImage(floorPic, 0, 130);
    x.drawImage(pic(state, k, SC), PX, PY);
    x.drawImage(floorPic, 0, 130, 208, 14);
    if (withShip) x.drawImage(ship, 30, 78);
    return c;
  }
  const big = pic({}, 4, 0.5);
  const PW = 560, gap = 16, labelH = 40;
  const PH = Math.round((PW * 144) / 208);
  const W = 3 * PW + 4 * gap;
  const row1 = 560;
  const smallW = (W - 5 * gap) / 4;
  const smallH = Math.round((smallW * 144) / 208);
  const H = 70 + labelH + row1 + gap + labelH + PH * 1.6 + gap + labelH + smallH + 60;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#100a12'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#e3a857'; x.font = 'bold 32px sans-serif'; x.fillText('MESA TITAN  ·  DESIGN 2, TRACED FROM YOUR PICTURE', gap, 46);
  let y = 70;
  const label = (t, px, py) => { x.fillStyle = '#e3a857'; x.font = 'bold 22px sans-serif'; x.fillText(t, px + 4, py + 28); };
  label('YOUR PICTURE', gap, y);
  label('TRACED, IN THE GAME\'S PIXEL STYLE (CLOSE UP)', gap + PW + gap, y);
  x.imageSmoothingEnabled = true;
  x.drawImage(img, 0, 0, img.width, img.height, gap + (PW - row1 * img.width / img.height) / 2, y + labelH, row1 * img.width / img.height, row1);
  x.imageSmoothingEnabled = false;
  const bw = PW * 2 + gap;
  const bh = Math.min(row1, (bw * big.hi.height) / big.hi.width);
  const bww = (bh * big.hi.width) / big.hi.height;
  x.fillStyle = '#1c1226'; x.fillRect(gap + PW + gap, y + labelH, bw, row1);
  x.drawImage(big.hi, gap + PW + gap + (bw - bww) / 2, y + labelH, bww, bh);
  y += labelH + row1 + gap;
  label('IN THE GAME, REAL SIZE, BESIDE YOUR SHIP', gap, y);
  x.imageSmoothingEnabled = true;
  x.drawImage(scene({}), gap, y + labelH, PW * 1.6, PH * 1.6);
  y += labelH + PH * 1.6 + gap;
  const states = [['EYES OPEN (HIT THEM NOW)', { eye: 1 }], ['A HAND BROKEN', { crystalsL: [0, 0, 0] }], ['STAGE 2: CHEST CRACKED', { stage: 1, crystalsR: [1, 0.5, 0] }], ['STAGE 3: HEART OPEN', { stage: 2, heart: 1 }]];
  states.forEach(([t, st], i) => {
    const px = gap + i * (smallW + gap);
    label(t, px, y);
    x.drawImage(scene(st, false), 98 * k, 26 * k, 110 * k, 110 * (smallH / smallW) * k, px, y + labelH, smallW, smallH);
  });
  return c.toDataURL('image/jpeg', 0.9);
}, { k, painting });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
