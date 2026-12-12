// The sheet of four new boss ideas for Rust Moon (tools/look/
// rustboss-designs.js): each boss on its own, its weak spot open (ringed),
// and in the game at play size in the dusk canyon doing its signature
// attack, beside your ship.
// node tools/look/rustboss-sheet.mjs <out.jpg> [fineness]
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
  const { renderModel } = await import('/js/model.js');
  const D = await import('/tools/look/rustboss-designs.js?' + Date.now());
  const L = D.LOOK;
  const render = (mesh, w, h, cx, cy, spin = []) => renderModel(mesh, { w, h, k, scale: 1, cx, cy, spin, flip: false, noFlash: true }, L);

  // ---- the pictures ----
  const titanSpin = [['y', -0.35]];
  const P = {
    brother: render(D.ironBrother(), 80, 46, 40, 29),
    brotherOpen: render(D.ironBrother({ open: 1 }), 80, 46, 40, 29),
    sister: render(D.swiftSister(), 38, 16, 19, 12),
    sisterDown: render(D.swiftSister({ down: 1 }), 38, 16, 19, 12, [['z', -0.5]]),
    titan: render(D.mesaTitan(), 118, 116, 59, 68, titanSpin),
    titanOpen: render(D.mesaTitan({ open: 1, crystals: 0 }), 118, 116, 59, 68, titanSpin),
    titanRaise: render(D.mesaTitan({ raise: 1 }), 118, 116, 59, 68, titanSpin),
    whaler: render(D.harpoonWhaler(), 110, 64, 55, 41),
    whalerOpen: render(D.harpoonWhaler({ open: 1 }), 110, 64, 55, 41),
    queen: render(D.dustQueen(), 118, 88, 64, 57),
    queenLit: render(D.dustQueen({ lit: [1, 3] }), 118, 88, 64, 57),
  };

  // ---- the canyon, as the game draws it ----
  const A = canyonArt(k);
  const scene = document.createElement('canvas');
  scene.width = 208 * k; scene.height = 144 * k;
  const s = scene.getContext('2d');
  s.imageSmoothingEnabled = false;
  s.drawImage(A.sky.hi, 0, 0, 208 * k, 144 * k);
  for (const [p, y0, off] of [[A.vfar, A.VF0, 30], [A.far, A.F0, 120], [A.mid, A.M0, 60], [A.dust, A.D0, 0]]) s.drawImage(p.hi, off * k, 0, 208 * k, p.hi.height, 0, y0 * k, 208 * k, p.hi.height);
  const floorPic = T.duskFloorTile(14, k);
  const spire = T.duskSpireImage(12, 34, 4, k);
  const foot = T.spireFoot(12, k);
  const ship = art('player', k).frames.get(3);

  // ---- the sheet ----
  const colW = 440, labelW = 210, gap = 14, headH = 80;
  const rowH = [310, 310, Math.round((colW * 144) / 208)];
  const rows = ['THE BOSS', 'ITS WEAK SPOT', 'IN THE GAME'];
  const W = labelW + 4 * (colW + gap) + gap;
  const H = headH + rowH.reduce((a, c) => a + c + gap, 0) + 60;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#100a12'; x.fillRect(0, 0, W, H);
  const colX = (i) => labelW + gap + i * (colW + gap);
  ['1  TWIN WARLORDS', '2  MESA TITAN', '3  HARPOON WHALER', '4  DUST QUEEN'].forEach((n, i) => {
    x.fillStyle = '#e3a857'; x.font = 'bold 26px sans-serif'; x.fillText(n, colX(i) + 6, 52);
  });
  // draw a picture at a zoom (smooth when shrunk below its fineness)
  const put = (pic, px, py, z) => {
    x.imageSmoothingEnabled = z < k;
    x.drawImage(pic.hi, px, py, pic.width * z, pic.height * z);
    x.imageSmoothingEnabled = false;
  };
  const ring = (px, py, r, label) => {
    x.strokeStyle = '#ffcf6a'; x.lineWidth = 3;
    x.setLineDash([10, 6]);
    x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.stroke();
    x.setLineDash([]);
    if (label) {
      x.font = 'bold 18px sans-serif'; x.fillStyle = '#ffcf6a';
      x.fillText(label, px - x.measureText(label).width / 2, py + r + 22);
    }
  };
  const note = (i, y, lines) => {
    x.font = '17px sans-serif';
    x.fillStyle = 'rgba(16,10,18,0.82)'; x.fillRect(colX(i), y - 20, colW, lines.length * 22 + 12);
    x.fillStyle = '#e8d2b4';
    lines.forEach((t, j) => x.fillText(t, colX(i) + 8, y + j * 22));
  };
  let y = headH;
  rows.forEach((label, r) => {
    x.fillStyle = '#b09c88'; x.font = 'bold 24px sans-serif'; x.fillText(label, 14, y + rowH[r] / 2 + 8);
    for (let i = 0; i < 4; i++) {
      const cx = colX(i);
      x.fillStyle = '#2a1824'; x.fillRect(cx, y, colW, rowH[r]);
      x.fillStyle = '#3a1f26'; x.fillRect(cx, y + rowH[r] * 0.62, colW, rowH[r] * 0.38);
    }
    if (r === 0) {
      put(P.brother, colX(0) + 90, y + 100, 4);
      put(P.sister, colX(0) + 14, y + 14, 4);
      put(P.titan, colX(1) + 50, y - 26, 2.85);
      put(P.whaler, colX(2) + 6, y + 30, 3.9);
      put(P.queen, colX(3) + 4, y + 4, 3.4);
    }
    if (r === 1) {
      // the Sister shot down, smoking; the Brother's vents open
      put(P.sisterDown, colX(0) + 14, y + 150, 3.4);
      x.fillStyle = 'rgba(60,50,50,0.5)';
      for (let j = 0; j < 6; j++) { x.beginPath(); x.arc(colX(0) + 60 + j * 10, y + 150 - j * 14, 9 + j * 3, 0, 7); x.fill(); }
      put(P.brotherOpen, colX(0) + 90, y + 100, 4);
      ring(colX(0) + 90 + (40 - 11) * 4, y + 100 + (29 + 1) * 4, 62, 'VENTS OPEN WHILE HER SHIELD IS DOWN');
      put(P.titanOpen, colX(1) + 50, y - 26, 2.85);
      ring(colX(1) + 50 + (59 - 4.2) * 2.85, y - 26 + (68 - 36) * 2.85, 26, '');
      note(1, y + 236, ['1  shoot the crystals off its fists', '2  then its visor lifts while its eye', '    charges a beam: shoot the eye']);
      put(P.whalerOpen, colX(2) + 6, y + 30, 3.9);
      ring(colX(2) + 6 + 55 * 3.9, y + 30 + 45 * 3.9, 30, 'WINCH OPEN WHILE IT REELS IN');
      put(P.queenLit, colX(3) + 4, y + 4, 3.4);
      ring(colX(3) + 4 + (64 - 15.8) * 3.4, y + 4 + (57 - 2.6) * 3.4, 22, '');
      ring(colX(3) + 4 + (64 + 12.2) * 3.4, y + 4 + (57 - 2.6) * 3.4, 22, '');
      note(3, y + 262, ['a gun port glows before it fires:', 'shoot a lit port to blow that gun up']);
    }
    if (r === 2) {
      const z = colW / 208;
      for (let i = 0; i < 4; i++) {
        const cx = colX(i);
        const gx = (px) => cx + px * z;
        const gy = (py) => y + py * z;
        x.save();
        x.beginPath(); x.rect(cx, y, colW, rowH[r]); x.clip();
        x.imageSmoothingEnabled = true;
        x.drawImage(scene, cx, y, colW, rowH[r]);
        const drawFloor = () => x.drawImage(floorPic.hi, 0, 0, 208 * k, 14 * k, cx, gy(130), colW, 14 * z);
        drawFloor();
        const pic = (p, px, py) => x.drawImage(p.hi, gx(px), gy(py), p.width * z, p.height * z);
        if (i === 0) {
          // the beam stretched between them, the shield round him
          const a = [gx(108), gy(47)], bb = [gx(164), gy(60)];
          for (const [w, col] of [[14, 'rgba(255,120,50,0.25)'], [7, 'rgba(255,150,70,0.6)'], [3, '#fff1cf']]) {
            x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(...a); x.lineTo(...bb); x.stroke();
          }
          x.fillStyle = 'rgba(255,190,110,0.13)'; x.strokeStyle = 'rgba(255,200,120,0.55)'; x.lineWidth = 2;
          x.beginPath(); x.ellipse(gx(160), gy(80), 46 * z, 28 * z, 0, 0, 7); x.fill(); x.stroke();
          pic(P.brother, 120, 51);
          pic(P.sister, 90, 35);
        }
        if (i === 1) {
          // the tower it tore out, held overhead
          x.save(); x.translate(gx(176), gy(16)); x.rotate(-Math.PI / 2 + 0.2);
          x.drawImage(spire.hi, -17 * z, -6 * z, 34 * z, 12 * z); x.restore();
          pic(P.titanRaise, 104, 20);
          // it rises from behind the near canyon wall
          x.drawImage(A.mid.hi, 60 * k + 100 * k, 0, 108 * k, A.mid.hi.height, gx(100), gy(A.M0), 108 * z, A.mid.height * z);
          drawFloor();
          x.fillStyle = 'rgba(216,160,110,0.75)';
          x.beginPath(); x.moveTo(gx(50), gy(130)); x.quadraticCurveTo(gx(62), gy(116), gx(74), gy(130)); x.fill();
          x.fillStyle = 'rgba(240,200,150,0.5)';
          x.beginPath(); x.moveTo(gx(76), gy(130)); x.quadraticCurveTo(gx(84), gy(122), gx(92), gy(130)); x.fill();
        }
        if (i === 2) {
          pic(P.whaler, 108, 4);
          // chain fences: harpoons in the floor, chains up to the ship
          const chain = (x0, y0, x1, y1) => {
            const n = Math.hypot(x1 - x0, y1 - y0) / 2.4;
            for (let j = 0; j < n; j++) {
              const t = j / n;
              x.strokeStyle = j % 2 ? '#6e6a72' : '#a6aab4'; x.lineWidth = 2.2;
              x.beginPath(); x.ellipse(gx(x0 + (x1 - x0) * t), gy(y0 + (y1 - y0) * t), j % 2 ? 0.5 * z : 1.1 * z, 1.2 * z, Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, 0, 7); x.stroke();
            }
          };
          chain(112, 44, 74, 129);
          chain(74, 18, 74, 129);
          chain(40, 18, 40, 129);
          for (const hx of [74, 40]) { x.fillStyle = '#c8ccd4'; x.fillRect(gx(hx - 1), gy(125), 2 * z, 6 * z); }
          pic(spire, 92, 96);
          x.drawImage(foot.hi, gx(76), gy(128.5), foot.width * z, foot.height * z);
        }
        if (i === 3) {
          pic(P.queen, 96, 22);
          // a broadside going out, and the anchor swinging on its chain
          for (let j = 0; j < 5; j++) {
            const bx = 100 - j * 16 - (j % 2) * 5, by = 80 + (j % 2) * 3;
            x.fillStyle = 'rgba(120,100,90,0.5)'; x.beginPath(); x.arc(gx(bx + 6), gy(by), 3 * z, 0, 7); x.fill();
            x.fillStyle = '#16120f'; x.beginPath(); x.arc(gx(bx), gy(by), 1.6 * z, 0, 7); x.fill();
            x.fillStyle = '#e8b878'; x.fillRect(gx(bx - 1), gy(by - 1), 0.6 * z, 0.6 * z);
          }
          x.strokeStyle = '#8a8e98'; x.lineWidth = 2; x.setLineDash([5, 3]);
          x.beginPath(); x.moveTo(gx(118), gy(76)); x.quadraticCurveTo(gx(96), gy(112), gx(70), gy(112)); x.stroke(); x.setLineDash([]);
          x.strokeStyle = 'rgba(255,207,106,0.6)'; x.lineWidth = 2; x.setLineDash([3, 5]);
          x.beginPath(); x.arc(gx(118), gy(76), 50 * z, Math.PI * 0.55, Math.PI * 0.95); x.stroke(); x.setLineDash([]);
          x.fillStyle = '#a6aab4'; x.beginPath(); x.moveTo(gx(66), gy(108)); x.lineTo(gx(72), gy(117)); x.lineTo(gx(62), gy(117)); x.fill();
        }
        x.drawImage(ship.hi, gx(24), gy(70), ship.width * z, ship.height * z);
        x.restore();
      }
    }
    y += rowH[r] + gap;
  });
  x.font = '18px sans-serif'; x.fillStyle = '#9c8a78';
  x.fillText('Drafts: whichever you pick gets finished with more detail, moving parts and its full set of attacks (3 stages, 5+ attacks, every one warned).', 14, H - 24);
  return c.toDataURL('image/jpeg', 0.9);
}, { k });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
