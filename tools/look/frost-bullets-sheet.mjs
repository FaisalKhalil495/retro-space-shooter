// The picture sheets of Frostring's bullets and warnings (js/frostbullets.js)
// for the owner: each one close up beside its shooter and today's bullet, and
// all of them flying in the level.
// node tools/look/frost-bullets-sheet.mjs <close-up.png> <scene.png>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1600, height: 1200 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base);
await page.waitForTimeout(300);
const urls = await page.evaluate(async () => {
  const k = 4;
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const F = await import('/js/frostbullets.js' + v);
  const { SHOT_ART } = await import('/js/game.js' + v);
  const { art } = await import('/js/models.js' + v);
  const { SPRITES } = await import('/js/sprites.js' + v);
  const { ringArt } = await import('/js/icering.js' + v);
  const { crystalShape, IcePicture } = await import('/js/ice.js' + v);
  const { PAL } = await import('/js/config.js' + v);
  void SPRITES;
  const B = F.frostBullets(k);
  // does each picture cover the 3-pixel square that hurts?
  const bare = [];
  for (const [name, set] of Object.entries(B.shots)) set.forEach((pic, i) => {
    const hi = pic.hi, d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data, c = hi.width / 2;
    let n = 0;
    for (let y = c - 1.5 * k; y < c + 1.5 * k; y++) for (let x = c - 1.5 * k; x < c + 1.5 * k; x++) if (d[(y * hi.width + x) * 4 + 3] < 255) n++;
    if (n) bare.push(name + i + ':' + n);
  });
  const rows = [
    ['DRILL POD', 'drill bit, turning', 'drifter', 'drifter_frost', 0],
    ['TUNNEL GRUB', 'gob of slime', 'weaver', 'weaver_frost', 12],
    ['ICE CUTTER', 'whirling saw blade', 'gunner', 'gunner_frost', 6],
    ['RIVET DART', 'white-hot rivet', 'seeker', 'seeker_frost', 0],
    ['CORE DRILL', 'red-hot drill rod', 'sniper', 'sniper_frost', 6],
    ['SAW DISC', 'its own teeth', 'spinner', 'spinner_frost', 0],
    ['RIME GUARD', 'sticks of dynamite', 'rimeIced', 'rimeGuard', 0],
    ['PRISM HALVES', 'diamond of light', 'prismShard', 'prismShard', 0],
    ['FROST MINE', 'its own horns', 'frostMine', 'frostMine', 4],
  ];
  const shot = (key, h, t) => { const set = B.shots[key]; const n = F.FROST_SPUN[key]; const fl = F.FROST_FLICKER[key] || 1; return n ? set[t % n] : set[h * fl + (t % fl)]; };
  const W = 1240, RH = 226, G = 12, X = [G, 330, 470, 950];
  const CW = [306, 128, 468, W - 950 - G];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, w, h); return [c, x]; };
  const [c1, a] = canvas(W, 76 + rows.length * (RH + G));
  const text = (x, s, px, py, size, col = '#efe3cf', w = 'bold') => { x.fillStyle = col; x.font = `${w} ${size}px sans-serif`; x.fillText(s, px, py); };
  ['', 'TODAY', 'NEW', 'ABOUT TO FIRE'].forEach((h, i) => text(a, h, X[i] + 8, 50, 27, '#e3a857'));
  const put = (x, p, cx, cy, z) => { const h = p.hi || p, w = p.width * z, q = p.height * z; x.drawImage(h, Math.round(cx - w / 2), Math.round(cy - q / 2), w, q); };
  const clip = (x, q, y, f) => { x.save(); x.beginPath(); x.rect(X[q], y, CW[q], RH); x.clip(); f(); x.restore(); };
  const Z = 16;
  rows.forEach(([name, what, key, model, fr], r) => {
    const Y = 76 + r * (RH + G), my = Y + RH / 2;
    for (let q = 0; q < 4; q++) { a.fillStyle = '#141f3a'; a.fillRect(X[q], Y, CW[q], RH); a.fillStyle = '#1b2947'; a.fillRect(X[q], Y + RH * 0.6, CW[q], RH * 0.4); }
    const m = art(model, k).frames.get(fr);
    put(a, m, X[0] + CW[0] / 2, Y + 78, Math.min(9, 150 / m.height));
    text(a, name, X[0] + 12, Y + RH - 40, 25); text(a, what, X[0] + 12, Y + RH - 13, 21, '#aab4d0', 'normal');
    // today's
    if (key === 'sniper') { for (let i = 9; i >= 0; i--) { a.fillStyle = i < 2 ? PAL.cream : i < 5 ? PAL.redSoft : PAL.redDark; const s = (i < 2 ? 3 : i < 5 ? 2 : i < 8 ? 1.5 : 1) * 11; a.fillRect(X[1] + 34 + i * 8 - s / 2, my - s / 2, s, s); } } else if (key === 'frostMine') { a.fillStyle = '#9fc4e2'; for (let i = 0; i < 6; i++) { const s = [1, 2, 3, 2, 1.5, 1][i] * 11; a.fillRect(X[1] + 30 + i * 13, my - s / 2, 13, s); } } else put(a, SHOT_ART.orb[0], X[1] + CW[1] / 2, my, 11);
    clip(a, 2, Y, () => {
      if (key === 'sniper') { put(a, shot(key, 8, 0), X[2] + 158, my - 44, 13); put(a, shot(key, 7, 1), X[2] + 300, my + 34, 13); } else [[8, 0], [7, 1], [10, 3]].forEach(([h, t], i) => put(a, shot(key, h, t), X[2] + 84 + i * 150, my, Z));
    });
    clip(a, 3, Y, () => {
      if (key === 'frostMine') { put(a, art('frostMine', k).frames.get(0), X[3] + 74, my, 13); put(a, art('frostMine', k).frames.get(4), X[3] + 200, my, 13); return; }
      [0, 2].forEach((q, i) => put(a, B.sparks[key][q], X[3] + 100 + i * 128, my - 8, 8.5));
    });
  });
  // ---- in the level ----
  const A = ringArt(k), SW = 208 * k, SH = 144 * k;
  const [c2, o] = canvas(SW * 2, SH * 2);
  o.scale(2, 2);
  o.drawImage(A.sky.hi, 0, 0); A.rows.forEach((r, q) => o.drawImage(r.pic.hi, -q * 60, r.y * k));
  const at = (p, gx, gy) => o.drawImage(p.hi || p, Math.round(gx * k - (p.hi || p).width / 2), Math.round(gy * k - (p.hi || p).height / 2));
  for (const [w, h, gx, gy, sd] of [[36, 30, 96, 110, 4], [18, 13, 38, 24, 7]]) at(new IcePicture(crystalShape(w, h, sd), k).all(), gx, gy);
  const TAU8 = Math.PI / 4;
  const E = (n, f, gx, gy) => at(art(n, k).frames.get(f), gx, gy);
  const S = (key, h, t, gx, gy) => at(shot(key, h, t), gx, gy);
  E('drifter_frost', 0, 120, 30); E('drifter_frost', 2, 138, 26); at(B.sparks.drifter[2], 114, 30); S('drifter', 7, 0, 92, 34); S('drifter', 7, 2, 64, 42);
  E('weaver_frost', 12, 112, 52); S('weaver', 8, 0, 90, 54); S('weaver', 8, 1, 70, 56);
  E('gunner_frost', 6, 178, 56); S('gunner', 8, 0, 154, 58); S('gunner', 8, 1, 140, 60); S('gunner', 8, 2, 126, 62);
  E('seeker_frost', 2, 60, 118); S('seeker', 9, 0, 44, 110);
  E('sniper_frost', 8, 194, 32); at(B.sparks.sniper[1], 186, 32); S('sniper', 7, 0, 160, 40);
  E('spinner_frost', 1, 158, 100); for (let q = 0; q < 8; q++) S('spinner', 0, q, 158 + Math.cos((q * TAU8)) * 21, 100 + Math.sin(q * TAU8) * 21);
  E('rimeGuard', 1, 190, 80); S('rimeIced', 0, 1, 172, 80); S('rimeIced', 0, 4, 160, 79); S('rimeIced', 0, 7, 148, 78);
  E('prismShard', 0, 70, 72); E('prismShard', 5, 74, 92); S('prismShard', 0, 0, 54, 72); S('prismShard', 0, 2, 58, 90);
  for (let q = 0; q < 6; q++) S('frostMine', Math.round((q / 6) * 16 + 0.5) % 16, 0, 126 + Math.cos((q / 6) * Math.PI * 2 + 0.2) * 14, 126 + Math.sin((q / 6) * Math.PI * 2 + 0.2) * 12);
  E('frostMine', 0, 176, 130);
  E('player', 3, 18, 62);
  return [c1.toDataURL('image/png'), c2.toDataURL('image/png'), bare.join(' ')];
});
console.log('bare corners:', urls[2] || 'none');
[0, 1].forEach((i) => fs.writeFileSync(process.argv[2 + i], Buffer.from(urls[i].split(',')[1], 'base64')));
await b.close(); server.close();
