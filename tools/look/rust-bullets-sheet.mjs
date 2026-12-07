// The comparison sheet for Rust Moon's bullets and warnings in the new
// look (level 2's redesign, step 2): each shooter beside today's bullet and
// its new one, magnified and at play size over the canyon.
// node tools/look/rust-bullets-sheet.mjs <out.jpg> <level 2 screenshot.png> [fineness]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const bg = 'data:image/png;base64,' + fs.readFileSync(process.argv[3]).toString('base64');
const k = +(process.argv[4] || 4);
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1900, height: 1200 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
page.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text()));
await page.goto(base);
await page.waitForTimeout(300);
const url = await page.evaluate(async ({ k, bg }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const B = await import('/js/bullets.js' + v);
  const { SHOT_ART } = await import('/js/game.js' + v);
  const { art } = await import('/js/models.js' + v);
  const { ENEMY_TYPES } = await import('/js/enemies.js' + v);
  const { useDetail } = await import('/js/detail.js' + v);
  const { PAL } = await import('/js/config.js' + v);
  const back = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = bg; });
  const A = B.bulletArt(k);
  const R = A.rust;
  const Z = 12;
  const P = 7.5;
  const rows = [
    ['SAIL SKIFF', 'drifter_rust', 'drifter_rust', 'RED-HOT IRON BOLT'],
    ['DUST BAT', 'weaver_rust', 'weaver_rust', 'CLOT OF DUST'],
    ['SAND GALLEON', 'gunner_rust', 'gunner_rust', 'CHAIN SHOT'],
    ['KITE GLIDER', 'seeker_rust', 'seeker_rust', 'FIRE ARROW'],
    ['HARPOON GUN', 'sniper_rust', 'sniper_rust', 'STEEL HARPOON'],
    ['WINDMILL', 'spinner_rust', 'spinner_rust', 'TIN PROPELLER'],
    ['CLIFF TURRET', 'turretShut', 'turret', 'MOLTEN SLAG'],
    ['DUST SKIMMER', 'skimmer', 'skimmer', 'GLASS SHARDS'],
    ['RUST RAIDER', 'raider', 'raider', 'SCRAP ROCKET'],
  ];
  const labelW = 200, gap = 12, headH = 80, rowH = 190;
  const cols = [['LEVEL 1', 200], ['LEVEL 2, NEW (BIG), BY ITS SHOOTER', 640], ['ABOUT TO FIRE: L1 / L2', 340], ['PLAY SIZE: L1 / L2', 500]];
  const W = labelW + cols.reduce((a, c) => a + c[1] + gap, 0) + gap;
  const H = headH + (rows.length + 1) * (rowH + gap) + 60;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, W, H);
  let cx = labelW + gap;
  const colX = cols.map(([name, w]) => { const at = cx; x.fillStyle = '#e3a857'; x.font = 'bold 22px sans-serif'; x.fillText(name, at + 4, 50); cx += w + gap; return at; });
  const panel = (X, Y, w, h, game) => {
    if (game) x.drawImage(back, 300, 250, w, h, X, Y, w, h);
    else { x.fillStyle = '#2c1a1c'; x.fillRect(X, Y, w, h); x.fillStyle = '#3e2622'; x.fillRect(X, Y + h * 0.55, w, h * 0.45); }
  };
  const put = (pic, px, py, z, flip) => {
    const w = pic.width * z, h = pic.height * z;
    if (flip) { x.save(); x.translate(Math.round(px + w / 2), Math.round(py - h / 2)); x.scale(-1, 1); x.drawImage(pic.hi || pic, 0, 0, w, h); x.restore(); }
    else x.drawImage(pic.hi || pic, Math.round(px - w / 2), Math.round(py - h / 2), w, h);
  };
  const today = (kind, heading) => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    const t = useDetail(cv.getContext('2d'));
    t.scale(2, 2);
    if (kind === 'fast') {
      const dx = Math.cos(heading), dy = Math.sin(heading);
      for (let i = 9; i >= 0; i--) {
        t.fillStyle = i < 2 ? PAL.cream : i < 5 ? PAL.redSoft : PAL.redDark;
        const sz = i < 2 ? 3 : i < 5 ? 2 : i < 8 ? 1.5 : 1;
        t.fillRect(Math.round((16 - dx * i * 0.75) * 2) / 2 - sz / 2, Math.round((16 - dy * i * 0.75) * 2) / 2 - sz / 2, sz, sz);
      }
    } else t.drawImage(SHOT_ART.orb[0], 14, 14);
    const lo = document.createElement('canvas'); lo.width = lo.height = 32; lo.hi = cv;
    return lo;
  };
  const oldGlint = () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 12;
    const t = cv.getContext('2d'); t.scale(2, 2);
    t.fillStyle = PAL.amberLight; t.fillRect(2.5, 2, 1, 2); t.fillRect(2, 2.5, 2, 1);
    const lo = document.createElement('canvas'); lo.width = lo.height = 6; lo.hi = cv; return lo;
  };
  const spun = new Set(Object.keys(B.RUST_SPUN));
  const pic = (name, h) => (spun.has(name) ? R[name][(h * 3) % R[name].length] : R[name][h * (B.RUST_FLICKER[name] || 1) + (h & 1 && B.RUST_FLICKER[name] > 1 ? 1 : 0)]);
  let y = headH;
  for (const [label, name, model, what] of rows) {
    x.fillStyle = '#c9c0ab'; x.font = 'bold 22px sans-serif'; x.fillText(label, 14, y + rowH / 2);
    x.fillStyle = '#e3a857'; x.font = '17px sans-serif'; x.fillText(what, 14, y + rowH / 2 + 26);
    // level 1's cousin's bullet in the new look (the three of Rust Moon's
    // own have none: level 1's pod tracer, for reference)
    const l1 = name.endsWith('_rust') ? name.slice(0, -5) : 'drifter';
    const l1pic = (h) => (l1 === 'seeker' || l1 === 'spinner' ? A[l1][h % A[l1].length] : l1 === 'weaver' ? A[l1][h * 2] : A[l1][h]);
    panel(colX[0], y, cols[0][1], rowH);
    put(l1pic(8), colX[0] + cols[0][1] / 2, y + rowH / 2, l1 === 'sniper' ? Z * 0.5 : Z);
    if (!name.endsWith('_rust')) { x.fillStyle = '#7d705e'; x.font = '15px sans-serif'; x.fillText('(NO LEVEL 1 COUSIN)', colX[0] + 8, y + rowH - 12); }
    panel(colX[1], y, cols[1][1], rowH);
    const m = art(model, k).frames.get(model === 'turret' ? 3 : 0);
    put(m, colX[1] + 90, y + rowH / 2, 6);
    [8, 6, 11].forEach((h, i) => put(pic(name, spun.has(name) ? i : h), colX[1] + 250 + i * 140, y + rowH / 2, name === 'sniper_rust' ? Z * 0.5 : Z));
    panel(colX[2], y, cols[2][1], rowH);
    put(A.glint[l1][2], colX[2] + 60, y + rowH / 2, Z * 0.55);
    A.rustGlint[name].forEach((g, i) => put(g, colX[2] + 150 + i * 62, y + rowH / 2, Z * 0.55));
    panel(colX[3], y, cols[3][1], rowH, true);
    put(l1pic(8), colX[3] + 60, y + rowH / 2, P);
    put(l1pic(7), colX[3] + 120, y + rowH / 2 + 30, P);
    x.strokeStyle = '#e3a857'; x.lineWidth = 2; x.beginPath(); x.moveTo(colX[3] + 180, y + 20); x.lineTo(colX[3] + 180, y + rowH - 20); x.stroke();
    [8, 7, 9].forEach((h, i) => put(pic(name, spun.has(name) ? i : h), colX[3] + 250 + i * 90, y + rowH / 2 + (i - 1) * 30, P));
    y += rowH + gap;
  }
  // The mortar: its shell and target ring, today's and new
  x.fillStyle = '#c9c0ab'; x.font = 'bold 19px sans-serif'; x.fillText('MORTAR CRAWLER', 14, y + rowH / 2);
  x.fillStyle = '#e3a857'; x.font = '15px sans-serif'; x.fillText('SHELL, TARGET RING', 14, y + rowH / 2 + 26);
  const ringPic = (fresh, left, tt) => {
    const S = 34, cv = document.createElement('canvas'); cv.width = S * 4; cv.height = S * 4;
    const t = useDetail(cv.getContext('2d')); t.scale(4, 4);
    if (fresh) B.drawMortarRing(t, S / 2, S / 2, left, tt);
    else {
      const e = { t: 0.9 * (1 - left), tx: S / 2, ty: S / 2, x: -50, y: -50, flash: 0 };
      ENEMY_TYPES.mortarShell.draw(e, t, (n) => Math.round(n * 2) / 2, { time: tt });
    }
    const lo = document.createElement('canvas'); lo.width = lo.height = S; lo.hi = cv; return lo;
  };
  const shellOld = () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 40;
    const t = useDetail(cv.getContext('2d')); t.scale(4, 4);
    ENEMY_TYPES.mortarShell.draw({ t: 0.95, tx: -40, ty: -40, x: 3, y: 3, flash: 0 }, t, (n) => Math.round(n * 2) / 2, { time: 0 });
    const lo = document.createElement('canvas'); lo.width = lo.height = 10; lo.hi = cv; return lo;
  };
  panel(colX[0], y, cols[0][1], rowH);
  put(shellOld(), colX[0] + 50, y + rowH / 2, Z * 0.9);
  put(ringPic(false, 0.6, 0), colX[0] + 140, y + rowH / 2, 3);
  panel(colX[1], y, cols[1][1], rowH);
  put(art('crawler', k).frames.get(0), colX[1] + 90, y + rowH / 2, 6);
  R.mortarShell.slice(0, 2).forEach((f, i) => put(f, colX[1] + 220 + i * 110, y + rowH / 2, Z));
  put(ringPic(true, 0.9, 0), colX[1] + 440, y + rowH / 2, 3.2);
  put(ringPic(true, 0.2, 0.05), colX[1] + 570, y + rowH / 2, 3.2);
  panel(colX[2], y, cols[2][1], rowH);
  x.fillStyle = '#efe3cf'; x.font = '17px sans-serif';
  x.fillText('RING: RED DASHES WITH A DARK EDGE,', colX[2] + 10, y + 70); x.fillText('CLOSING IN AS TODAY; IN ITS LAST', colX[2] + 10, y + 94); x.fillText('MOMENT THE DASHES CLOSE UP.', colX[2] + 10, y + 118); x.fillText('BLINKS AS TODAY.', colX[2] + 10, y + 142);
  panel(colX[3], y, cols[3][1], rowH, true);
  put(ringPic(false, 0.6, 0), colX[3] + 90, y + rowH / 2, P * 0.6);
  x.beginPath(); x.moveTo(colX[3] + 180, y + 20); x.lineTo(colX[3] + 180, y + rowH - 20); x.stroke();
  put(ringPic(true, 0.6, 0), colX[3] + 300, y + rowH / 2, P * 0.6);
  put(R.mortarShell[1], colX[3] + 420, y + rowH / 2 - 40, P);
  return c.toDataURL('image/jpeg', 0.9);
}, { k, bg });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
