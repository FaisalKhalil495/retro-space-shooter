// The comparison sheet for level 1's bullets and warnings in the new look
// (finishing level 1, step 2): today's beside the new ones, magnified and
// at play size over a piece of the game's own background.
// node tools/look/bullets-sheet.mjs <out.jpg> <background screenshot.png> [fineness]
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
  const { useDetail } = await import('/js/detail.js' + v);
  const { drawText } = await import('/js/font.js' + v);
  const { PAL } = await import('/js/config.js' + v);
  const back = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = bg; });
  const A = B.bulletArt(k);
  const Z = 12; // magnified: screen pixels per game pixel
  const P = 7.5; // play size (a phone's screen pixels per game pixel)
  const rows = [['POD', 'drifter', 'RED TRACER'], ['MANTA', 'weaver', 'ACID GLOB'], ['GUNSHIP', 'gunner', 'PLASMA FIREBALL'], ['DART', 'seeker', 'VIOLET SPARK'], ['SNIPER', 'sniper', 'RAIL NEEDLE'], ['SPINNER', 'spinner', 'ROSE RING']];
  const labelW = 190, gap = 14, headH = 80, rowH = 230;
  const cols = [['TODAY', 230], ['NEW (MAGNIFIED)', 560], ['ABOUT TO FIRE: TODAY / NEW', 380], ['AT PLAY SIZE: TODAY / NEW', 520]];
  const W = labelW + cols.reduce((a, c) => a + c[1] + gap, 0) + gap;
  const H = headH + (rows.length + 1) * (rowH + gap) + 10;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, W, H);
  let cx = labelW + gap;
  const colX = cols.map(([name, w]) => { const at = cx; x.fillStyle = '#e3a857'; x.font = 'bold 24px sans-serif'; x.fillText(name, at + 4, 50); cx += w + gap; return at; });
  // A cell: a dark panel, or a piece of the game's background.
  const panel = (X, Y, w, h, game) => {
    if (game) x.drawImage(back, 520, 300, w * (1562 / 1562), h, X, Y, w, h);
    else { x.fillStyle = '#151a38'; x.fillRect(X, Y, w, h); x.fillStyle = '#1b2148'; x.fillRect(X, Y + h * 0.55, w, h * 0.45); }
  };
  // Draws a picture (with .hi) centred at (px, py), z screen pixels a game pixel.
  const put = (pic, px, py, z) => x.drawImage(pic.hi || pic, Math.round(px - (pic.width * z) / 2), Math.round(py - (pic.height * z) / 2), pic.width * z, pic.height * z);
  // Today's shots, drawn the way the game draws them, onto a small picture.
  const today = (kind, heading) => {
    const cv = document.createElement('canvas'); cv.width = 32 * 2; cv.height = 32 * 2;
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
  // Today's "about to fire" blink: a small amber cross.
  const oldGlint = () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 12;
    const t = cv.getContext('2d'); t.scale(2, 2);
    t.fillStyle = PAL.amberLight; t.fillRect(2.5, 2, 1, 2); t.fillRect(2, 2.5, 2, 1);
    const lo = document.createElement('canvas'); lo.width = lo.height = 6; lo.hi = cv; return lo;
  };
  const headPic = (name, h) => (name === 'seeker' || name === 'spinner' ? A[name][h % A[name].length] : name === 'weaver' ? A[name][h * 2] : A[name][h]);
  let y = headH;
  for (const [label, name, what] of rows) {
    x.fillStyle = '#9c9584'; x.font = 'bold 26px sans-serif'; x.fillText(label, 14, y + rowH / 2);
    x.fillStyle = '#e3a857'; x.font = '18px sans-serif'; x.fillText(what, 14, y + rowH / 2 + 28);
    // today
    panel(colX[0], y, cols[0][1], rowH);
    put(today(name === 'sniper' ? 'fast' : 'orb', Math.PI), colX[0] + cols[0][1] / 2, y + rowH / 2, Z * 0.5);
    // new, magnified: three headings (or spin frames)
    panel(colX[1], y, cols[1][1], rowH);
    [8, 6, 11].forEach((h, i) => put(headPic(name, name === 'seeker' || name === 'spinner' ? i : h), colX[1] + 95 + i * 185, y + rowH / 2, Z));
    // warnings
    panel(colX[2], y, cols[2][1], rowH);
    put(oldGlint(), colX[2] + 70, y + rowH / 2, Z);
    A.glint[name].forEach((g, i) => put(g, colX[2] + 160 + i * 62, y + rowH / 2, Z * 0.55));
    // play size, on the game's background: today's two, then three new
    panel(colX[3], y, cols[3][1], rowH, true);
    put(today(name === 'sniper' ? 'fast' : 'orb', Math.PI), colX[3] + 60, y + rowH / 2, P);
    put(today(name === 'sniper' ? 'fast' : 'orb', Math.PI), colX[3] + 130, y + rowH / 2 + 30, P);
    x.strokeStyle = '#e3a857'; x.lineWidth = 2; x.beginPath(); x.moveTo(colX[3] + 190, y + 20); x.lineTo(colX[3] + 190, y + rowH - 20); x.stroke();
    [8, 7, 9].forEach((h, i) => put(headPic(name, name === 'seeker' || name === 'spinner' ? i : h), colX[3] + 260 + i * 95, y + rowH / 2 + (i - 1) * 30, P));
    y += rowH + gap;
  }
  // The "!" marker
  x.fillStyle = '#9c9584'; x.font = 'bold 26px sans-serif'; x.fillText('"!" MARKER', 14, y + rowH / 2);
  x.fillStyle = '#e3a857'; x.font = '18px sans-serif'; x.fillText('AMBUSH / FALLING', 14, y + rowH / 2 + 28);
  const oldMarker = () => {
    const cv = document.createElement('canvas'); cv.width = 16 * 2; cv.height = 16 * 2;
    const t = useDetail(cv.getContext('2d')); t.scale(2, 2);
    const X = 8, Y = 4;
    t.fillStyle = PAL.ink; t.fillRect(X - 2.5, Y - 1, 6, 9); t.fillRect(X - 3, Y - 0.5, 7, 8);
    t.fillStyle = PAL.red; t.fillRect(X - 2, Y - 0.5, 5, 8); t.fillRect(X - 2.5, Y, 6, 7);
    drawText(t, '!', X - 2, Y + 1, PAL.cream);
    const lo = document.createElement('canvas'); lo.width = lo.height = 16; lo.hi = cv; return lo;
  };
  panel(colX[0], y, cols[0][1], rowH);
  put(oldMarker(), colX[0] + cols[0][1] / 2, y + rowH / 2, Z * 0.9);
  panel(colX[1], y, cols[1][1], rowH);
  put(A.marker.tag, colX[1] + 110, y + rowH / 2, Z);
  put(A.marker.tag, colX[1] + 300, y + rowH / 2 - 30, Z * 0.8); put(A.marker.down, colX[1] + 300, y + rowH / 2 + 50, Z * 0.8);
  put(A.marker.tag, colX[1] + 470, y + rowH / 2, Z * 0.8); put(A.marker.left, colX[1] + 405, y + rowH / 2, Z * 0.8);
  panel(colX[2], y, cols[2][1], rowH);
  x.fillStyle = '#c9c0ab'; x.font = '18px sans-serif';
  x.fillText('NEW: GLOWS RED, BLINKS AS NOW,', colX[2] + 12, y + 90); x.fillText('ARROW SHOWS WHICH WAY', colX[2] + 12, y + 116); x.fillText('THE DANGER COMES', colX[2] + 12, y + 142);
  panel(colX[3], y, cols[3][1], rowH, true);
  put(oldMarker(), colX[3] + 90, y + rowH / 2, P);
  x.beginPath(); x.moveTo(colX[3] + 190, y + 20); x.lineTo(colX[3] + 190, y + rowH - 20); x.stroke();
  put(A.marker.tag, colX[3] + 300, y + rowH / 2 - 20, P); put(A.marker.down, colX[3] + 300, y + rowH / 2 + 32, P);
  put(A.marker.tag, colX[3] + 440, y + rowH / 2, P); put(A.marker.left, colX[3] + 396, y + rowH / 2, P);
  return c.toDataURL('image/jpeg', 0.9);
}, { k, bg });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
