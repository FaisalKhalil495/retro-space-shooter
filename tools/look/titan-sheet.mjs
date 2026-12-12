// The Mesa Titan's sheet (Rust Moon's new boss, step 4): the Titan through
// its fight (stage 1, a hand broken and its visor up, stage 2, stage 3
// winded with its heart open), then each attack at play size in the dusk
// canyon with its warning, beside your ship. Uses the game's own art
// (tools/look/titan-model.js, the canyon, the warning tag and target ring).
// node tools/look/titan-sheet.mjs <out.jpg> [fineness]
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
  const { renderModel, rockMesh } = await import('/js/model.js' + v);
  const TA = await import('/tools/look/titan-model.js');
  const { titanMesh, titanHead, TITAN_LOOK, SPIN, fromScreen } = TA;

  const OX = 150, OY = 126; // where its waist sits on the screen
  const F = (sx, sy, z = 4) => fromScreen(sx - OX, sy - OY, z);
  const titan = (pose, ox = OX, oy = OY) => renderModel(titanMesh(pose), { w: 208, h: 144, k, scale: 1, cx: ox, cy: oy, spin: SPIN, flip: false, noFlash: true }, TITAN_LOOK);
  const A = canyonArt(k);
  const floorPic = T.duskFloorTile(14, k);
  const ship = art('player', k).frames.get(3);
  const tag = B.bulletArt(k).marker.tag;
  const stoneLook = { ...TITAN_LOOK, mats: { rock: TITAN_LOOK.mats.stone } };
  const rocks = [3, 7, 11, 19].map((s, i) => renderModel(rockMesh(s, 2.2 + i * 0.5, 1), { w: 9, h: 9, k, scale: 1, cx: 4.5, cy: 4.5, spin: [['x', s]], flip: false, noFlash: true }, stoneLook));

  // A scene: the canyon, the Titan, effects drawn in game pixels, your ship.
  function scene({ pose, ox = OX, oy = OY, spires = [], under, over, ship: sp = [40, 90], extra }) {
    const c = document.createElement('canvas');
    c.width = 208 * k; c.height = 144 * k;
    const x = useDetail(c.getContext('2d'));
    x.imageSmoothingEnabled = false;
    x.drawImage(A.sky.hi, 0, 0, 208 * k, 144 * k);
    for (const [p, y0, off] of [[A.vfar, A.VF0, 30], [A.far, A.F0, 120], [A.mid, A.M0, 60], [A.dust, A.D0, 0]]) x.drawImage(p.hi, off * k, 0, 208 * k, p.hi.height, 0, y0 * k, 208 * k, p.hi.height);
    x.scale(k, k);
    if (under) under(x);
    if (pose) x.drawImage(titan(pose, ox, oy).hi, 0, 0, 208, 144);
    if (extra) extra(x);
    for (const [sx, h, w] of spires) x.drawImage(T.duskSpireImage(w, h, sx, k), sx, 130 - h);
    x.drawImage(floorPic, 0, 130);
    for (const [sx, h, w] of spires) x.drawImage(T.spireFoot(w, k), sx - 16, 128.5);
    if (over) over(x);
    if (sp) x.drawImage(ship, sp[0], sp[1]);
    return c;
  }
  const ring = (x, tx, left = 0.6) => B.drawMortarRing(x, tx, 128.5, left, 0.05);
  const dustWave = (x, cx, dir, h = 7) => {
    for (let i = 0; i < 9; i++) {
      const px = cx + dir * i * 1.6;
      const hh = h * (1 - i / 10);
      x.fillStyle = `rgba(${i < 2 ? '248,200,150' : '216,150,100'},${0.75 - i * 0.06})`;
      x.beginPath(); x.ellipse(px, 130 - hh / 2, 2.2, hh / 2, 0, 0, 7); x.fill();
    }
    x.fillStyle = 'rgba(255,230,190,0.85)';
    x.beginPath(); x.ellipse(cx, 130 - h + 1, 2, 1.2, 0, 0, 7); x.fill();
  };
  const shard = (x, px, py, ang) => {
    x.save(); x.translate(px, py); x.rotate(ang);
    x.fillStyle = '#1a0c08';
    x.beginPath(); x.moveTo(3.2, 0); x.lineTo(0, 1.6); x.lineTo(-2.6, 0); x.lineTo(0, -1.6); x.fill();
    x.fillStyle = '#ffc870';
    x.beginPath(); x.moveTo(2.6, 0); x.lineTo(0, 1.1); x.lineTo(-2, 0); x.lineTo(0, -1.1); x.fill();
    x.fillStyle = '#fff4d0'; x.fillRect(-0.5, -0.5, 1.6, 0.6);
    x.restore();
  };
  const glow = (x, px, py, r, col, a) => {
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  };
  const dotted = (x, x0, y0, x1, y1, col = '#ff6a4a') => {
    x.save(); x.strokeStyle = col; x.lineWidth = 0.6; x.setLineDash([1.5, 2]);
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); x.restore();
  };
  const crystalsAll = [1, 1, 1];
  const rest = { F: F(118, 112, -4), bend: 1 };

  // ---- row 1: the Titan through its fight (zoomed in) ----
  const states = [
    ['STAGE 1', { stage: 0, L: { F: F(98, 98), crystals: crystalsAll }, R: { F: F(122, 108, -4), crystals: crystalsAll } }],
    ['HAND BROKEN: VISOR UP, EYE OPEN', { stage: 0, visor: 1, eye: 1, L: { F: F(98, 104), crystals: [0, 0, 0] }, R: { F: F(122, 108, -4), crystals: crystalsAll } }],
    ['STAGE 2: CHEST CRACKED OPEN', { stage: 1, L: { F: F(98, 98), crystals: crystalsAll }, R: { F: F(122, 108, -4), crystals: [1, 0.5, 0] } }],
    ['STAGE 3: WINDED, HEART OPEN', { stage: 2, heart: 1, headTurn: -0.15, L: { F: F(92, 122), crystals: crystalsAll, open: true }, R: { F: F(120, 122, -4), crystals: crystalsAll, open: true } }],
  ];
  // ---- rows 2 and 3: the attacks ----
  const attacks = [
    ['FIST SLAM', 'a ring where you are; the fist crashes down; a dust wave rolls along the floor (fly over it)', {
      pose: { stage: 0, L: { F: F(48, 38), crystals: crystalsAll, bend: -1 }, R: { F: F(118, 120, -4), crystals: crystalsAll } },
      over: (x) => { ring(x, 48); dustWave(x, 106, -1); dustWave(x, 130, 1); x.fillStyle = 'rgba(10,4,10,0.35)'; x.beginPath(); x.ellipse(48, 130, 9, 1.4, 0, 0, 7); x.fill(); },
      ship: [42, 96],
    }],
    ['TOWER THROW', 'it rips a rock tower out and lobs it; a ring shows where it lands; it bursts into fragments', {
      pose: { stage: 0, L: { F: F(92, 92), crystals: crystalsAll }, R: { F: F(150, 34, -4), crystals: crystalsAll, bend: -1 } },
      over: (x) => {
        x.save(); x.translate(86, 40); x.rotate(-0.9); x.drawImage(T.duskSpireImage(12, 34, 5, k), -6, -17); x.restore();
        x.save(); x.strokeStyle = 'rgba(255,200,140,0.5)'; x.lineWidth = 0.6; x.setLineDash([2, 2.5]); x.beginPath(); x.moveTo(140, 30); x.quadraticCurveTo(80, 0, 52, 126); x.stroke(); x.restore();
        ring(x, 52, 0.4);
      },
      ship: [30, 104],
    }],
    ['CRYSTAL SPRAY', 'a fist blazes, then flicks a fan of crystal shards at you (only a fist with crystals)', {
      pose: { stage: 0, L: { F: F(98, 82), crystals: crystalsAll, hot: true, open: true }, R: { F: F(120, 114, -4), crystals: crystalsAll } },
      over: (x) => { glow(x, 86, 84, 12, '255,190,110', 0.5); for (let i = 0; i < 5; i++) { const a = Math.PI + (i - 2) * 0.17; shard(x, 82 + Math.cos(a) * (14 + i * 3), 84 + Math.sin(a) * (14 + i * 3), a); } },
      ship: [34, 76],
    }],
    ['ARM SWIPE', 'red markers show the band it sweeps through; then the arm sweeps across (fly above or below)', {
      pose: { stage: 0, L: { F: F(62, 80), crystals: crystalsAll, bend: 1 }, R: { F: F(120, 116, -4), crystals: crystalsAll } },
      under: (x) => { x.fillStyle = 'rgba(255,90,60,0.1)'; x.fillRect(0, 70, 208, 20); },
      over: (x) => {
        for (const yy of [70, 90]) dotted(x, 0, yy, 120, yy);
        for (const yy of [74, 80, 86]) { x.fillStyle = '#e0563f'; x.beginPath(); x.moveTo(3, yy); x.lineTo(7, yy - 2.4); x.lineTo(7, yy + 2.4); x.fill(); }
        x.strokeStyle = 'rgba(255,220,180,0.5)'; x.lineWidth = 0.5; for (const yy of [74, 79, 84]) { x.beginPath(); x.moveTo(70, yy); x.lineTo(96, yy); x.stroke(); }
      },
      ship: [30, 52],
    }],
    ['EYE BEAM', 'its visor lifts (the eye can be hit); guide lines show the slice, centred on you; rock towers stop it', {
      pose: { stage: 0, visor: 1, eye: 1, L: { F: F(92, 112), crystals: [0, 0, 0] }, R: { F: F(124, 112, -4), crystals: crystalsAll } },
      spires: [[66, 44, 14]],
      over: (x) => {
        const ex = 137.5, ey = 56;
        dotted(x, ex, ey, 0, 66); dotted(x, ex, ey, 0, 108);
        x.save(); x.beginPath(); x.moveTo(ex, ey); x.lineTo(0, 74); x.lineTo(0, 82); x.closePath(); x.clip();
        x.fillStyle = 'rgba(255,120,60,0.35)'; x.fillRect(0, 0, 208, 144); x.restore();
        x.save(); x.beginPath(); x.rect(80, 0, 128, 144); x.clip();
        for (const [w, col] of [[5, 'rgba(255,120,60,0.35)'], [2.6, 'rgba(255,170,90,0.85)'], [1, '#fff1cf']]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(ex, ey); x.lineTo(0, 98); x.stroke(); }
        x.restore();
        glow(x, 81, 88, 6, '255,200,140', 0.8);
        glow(x, ex, ey, 10, '255,190,110', 0.6);
      },
      ship: [44, 104],
    }],
    ['ROCKFALL CLAP', 'it claps overhead; rocks fall under red "!" marks along the top, the first above you', {
      pose: { stage: 1, L: { F: F(140, 26), crystals: crystalsAll, open: true, bend: -1 }, R: { F: F(160, 26, -4), crystals: crystalsAll, open: true, bend: -1 } },
      over: (x) => {
        x.strokeStyle = 'rgba(255,220,170,0.6)'; x.lineWidth = 0.8; x.beginPath(); x.arc(149, 26, 14, 0, 7); x.stroke();
        for (const [tx, ry] of [[50, 50], [22, -1], [78, -1], [104, 34]]) {
          x.drawImage(tag, tx - tag.width / 2, 15);
          if (ry > 0) x.drawImage(rocks[tx % 4], tx - 4.5, ry);
        }
      },
      ship: [44, 92],
    }],
    ['BODY SLAM', 'it falls on the canyon, shoving a wall of rock across the floor (fly over); then winded, heart open', {
      pose: { stage: 2, heart: 0, tilt: 0.38, L: { F: F(64, 122), crystals: crystalsAll, open: true }, R: { F: F(104, 124, -4), crystals: crystalsAll, open: true } },
      ox: 158, oy: 134,
      over: (x) => {
        for (let i = 0; i < 14; i++) {
          const px = 48 + i * 2.6, h = 16 - Math.abs(i - 3) * 0.9;
          x.fillStyle = i % 3 ? 'rgba(122,58,46,0.95)' : 'rgba(196,96,58,0.95)';
          x.beginPath(); x.ellipse(px, 130 - h / 2, 2.6, Math.max(1, h / 2), 0, 0, 7); x.fill();
        }
        x.drawImage(rocks[0], 44, 108); x.drawImage(rocks[2], 54, 104);
        dustWave(x, 46, -1, 10);
      },
      ship: [40, 58],
    }],
    ['ITS DEATH', 'crystals shatter, cracks of light run over it, its head falls, it topples back behind the wall', {
      pose: { stage: 2, heart: 1, L: { F: F(92, 118), crystals: [0, 0, 0] }, R: { F: F(134, 124, -4), crystals: [0, 0, 0] }, headOff: [-12, -30, 6], headTurn: 1.2 },
      ox: 156, oy: 132,
      over: (x) => {
        for (let i = 0; i < 40; i++) { const a = i * 2.4, d = 6 + (i % 7) * 4.5; x.fillStyle = `rgba(${170 + (i % 5) * 12},${110 + (i % 4) * 14},${80 + (i % 3) * 10},${0.18 + (i % 3) * 0.06})`; x.beginPath(); x.arc(132 + Math.cos(a) * d * 1.3, 108 + Math.sin(a) * d * 0.7 - (i % 6) * 3, 3 + (i % 5) * 1.6, 0, 7); x.fill(); }
        x.drawImage(rocks[1], 96, 110); x.drawImage(rocks[3], 168, 98); x.drawImage(rocks[0], 120, 70);
        glow(x, 150, 92, 30, '255,190,110', 0.5);
        for (const [px, py, a] of [[100, 60, 0.4], [178, 52, 2.2], [126, 40, 1.3], [160, 70, 3.0]]) shard(x, px, py, a);
      },
      ship: [40, 76],
    }],
  ];

  // ---- the sheet ----
  const PW = 470, gap = 14, labelH = 40, noteH = 54;
  const PH = Math.round((PW * 144) / 208);
  const W = 4 * PW + 5 * gap;
  const zoomH = 420;
  const H = 70 + (zoomH + labelH + gap) + 2 * (PH + labelH + noteH + gap) + 50;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#100a12'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#e3a857'; x.font = 'bold 32px sans-serif'; x.fillText('MESA TITAN  ·  THE RISEN CANYON', gap, 46);
  let y = 70;
  states.forEach(([label, pose], i) => {
    const sc = scene({ pose, ship: null });
    const px = gap + i * (PW + gap);
    // zoomed on the Titan: game x 84..208, y 26..136
    x.imageSmoothingEnabled = true;
    x.drawImage(sc, 70 * k, 20 * k, 138 * k, 116 * k, px, y + labelH, PW, zoomH);
    x.fillStyle = '#e3a857'; x.font = 'bold 20px sans-serif'; x.fillText(label, px + 4, y + 28);
  });
  y += zoomH + labelH + gap;
  attacks.forEach(([label, note, s], i) => {
    const row = Math.floor(i / 4), col = i % 4;
    const px = gap + col * (PW + gap);
    const py = y + row * (PH + labelH + noteH + gap);
    x.imageSmoothingEnabled = true;
    x.drawImage(scene(s), px, py + labelH, PW, PH);
    x.fillStyle = '#e3a857'; x.font = 'bold 22px sans-serif'; x.fillText(label, px + 4, py + 28);
    x.fillStyle = '#d8c4aa'; x.font = '17px sans-serif';
    const words = note.split(' ');
    let line = '', ly = py + labelH + PH + 22;
    for (const w of words) {
      if (x.measureText(line + w).width > PW - 8) { x.fillText(line, px + 4, ly); line = ''; ly += 22; }
      line += w + ' ';
    }
    x.fillText(line, px + 4, ly);
  });
  x.fillStyle = '#9c8a78'; x.font = '18px sans-serif';
  x.fillText('Drawn with the game\'s own art at its real size. In the game everything moves: fists slam and sweep, the visor lifts, crystals glow back, rocks tumble.', gap, H - 18);
  return c.toDataURL('image/jpeg', 0.9);
}, { k });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
