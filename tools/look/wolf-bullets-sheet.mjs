// The picture sheets of the White Front's bullets and warnings
// (js/wolfbullets.js) for the owner: each beside its shooter and today's, and
// all of them in the level.
// node tools/look/wolf-bullets-sheet.mjs <close-up.png> <scene.png>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 915, height: 412 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base + '?level=4&look=4&start=20');
await page.evaluate(() => { window.__ember.frozen = true; window.__ember.play(); window.requestAnimationFrame = () => 0; });
await page.waitForTimeout(500);
const r = await page.evaluate(async () => {
  const k = 4, TAU = Math.PI * 2;
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const [B, I, M, { drawWolfShot }, { SPRITES }, { useDetail }] = await Promise.all(['wolfbullets', 'ironwolves', 'ironmap', 'wolves', 'sprites', 'detail'].map((n) => import(`/js/${n}.js${v}`)));
  const A = B.wolfBullets(k);
  // does each cover what hurts? (the 3-pixel square; a rocket's 3 x 7)
  const bare = [];
  for (const [name, set] of Object.entries(A.shots)) set.forEach((pic, i) => {
    if (name === 'rocket' && i !== 8) return; // (only straight down hurts)
    const hi = pic.hi, d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data, c = hi.width / 2;
    const [w, y0, y1] = name === 'rocket' ? [1.5, -4, 3] : [1.5, -1.5, 1.5];
    let n = 0;
    for (let y = c + y0 * k; y < c + y1 * k; y++) for (let x = c - w * k; x < c + w * k; x++) if (d[(y * hi.width + x) * 4 + 3] < 255) n++;
    if (n) bare.push(name + i + ':' + n);
  });
  const g = window.__ember.game;
  const enemy = (x, id, i, px, py) => { const [sx, sy, w, h, ox, oy] = M.IRON_MAP[id].frames[i]; x.drawImage(I.iron.pic, sx, sy, w, h, px + ox / k, py + oy / k, w / k, h / k); };
  const mid = (x, p, px, py) => x.drawImage(p, px - p.width / 2, py - p.height / 2);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = useDetail(c.getContext('2d')); x.imageSmoothingEnabled = false; return [c, x]; };
  // [name, what it fires, sprite, resting frame, about-to-fire frame, bullet, where its flash goes]
  const rows = [
    ['TWIN DART', 'red-hot shell', 'wolfDart', 4, 6, 'tracer', [0.6, 4.5]],
    ['NEEDLE WING', 'icy rail needle', 'needleWing', 8, 10, 'rail', [0.4, 5]],
    ['WOLF HOUND', 'molten metal', 'wolfHound', 6, 10, 'slag', [1.4, 6]],
    ['FLAK STAR', 'iron flak balls', 'flakStar', 0, 8, 'flak', [7, 7]],
    ['CREST BOMBER', 'bomb: torn casing', 'crestBomber', 0, 2, 'shard', [12.5, 10.5]],
    ['SHELF SKIFF', 'brass darts', 'shelfSkiff', 0, 2, 'slug', [0, 2.8]],
    ['SNOW ROLLER', 'charge: blue ice', 'snowRoller', 0, 4, 'ice', [-1, 7]],
    ['ROCKET SLED', 'rockets', 'rocketSled', 10, 20, 'rocket', [5.6, -0.6]],
    ['WAKE HUNTER', 'no bullet: it dashes', 'wakeHunter', 6, 7, null, [17.9, 4.1]],
  ];
  const X = [12, 330, 480, 860], CW = [306, 138, 368, 366], RH = 220, G = 12, top = 66;
  const [c1, a] = mk(1238, top + rows.length * (RH + G));
  a.fillStyle = '#0b1020'; a.fillRect(0, 0, c1.width, c1.height);
  const text = (s, x, y, size, col = '#f3e2c0', w = 'bold') => { a.fillStyle = col; a.font = `${w} ${size}px sans-serif`; a.fillText(s, x, y); };
  ['', 'TODAY', 'NEW', 'ABOUT TO FIRE'].forEach((h, i) => text(h, X[i] + 6, 44, 27, '#ffb654'));
  const snap = (n) => n;
  rows.forEach(([name, what, id, rest, hot, kind, at], r) => {
    const Y = top + r * (RH + G);
    const cell = (q, z, f) => { a.save(); a.beginPath(); a.rect(X[q], Y, CW[q], RH); a.clip(); const gr = a.createLinearGradient(0, Y, 0, Y + RH); gr.addColorStop(0, '#8fa3ab'); gr.addColorStop(1, '#d3dad8'); a.fillStyle = gr; a.fillRect(X[q], Y, CW[q], RH); a.translate(X[q] + CW[q] / 2, Y + RH / 2); a.scale(z, z); f(); a.restore(); };
    const [w, h] = M.IRON_MAP[id].box;
    cell(0, 8, () => enemy(a, id, rest, -w / 2, -h / 2 - 4 + (id === 'crestBomber' ? -1 : 0)));
    a.fillStyle = 'rgba(11,16,32,0.72)'; a.fillRect(X[0], Y + RH - 62, CW[0], 62);
    text(name, X[0] + 10, Y + RH - 36, 24); text(what, X[0] + 10, Y + RH - 11, 20, '#c3ccd6', 'normal');
    const Z = kind === 'rail' || kind === 'rocket' ? 9.5 : 13; // (the same zoom for today's and the new one)
    cell(1, Z, () => {
      if (!kind) return;
      if (kind === 'rocket') { a.rotate(-2.0); a.fillStyle = '#05060b'; a.fillRect(-3.5, -1.5, 7, 3); a.fillStyle = '#7f899c'; a.fillRect(-3, -0.75, 5.5, 1.5); a.fillStyle = '#eab25a'; a.fillRect(1.5, -0.75, 1, 1.5); a.fillStyle = '#ffe6bc'; a.fillRect(-5, -0.75, 1.5, 1.5); a.fillStyle = '#f2864e'; a.fillRect(-6.5, -0.5, 1.5, 1); } else { drawWolfShot(a, { kind, x: 0, y: 0, vx: -1, vy: 0, t: 0 }, snap); }
    });
    cell(2, kind ? Z : 12, () => {
      if (!kind) { enemy(a, id, 1 * 3 + 1, -w / 2 - 1, -h / 2); return; }
      const list = kind === 'rail' ? [[Math.PI, 0, 1, -7], [Math.PI - 0.39, 0.06, 2, 5]] : kind === 'rocket' ? [[-Math.PI * 0.62, 0, -6, -1], [Math.PI / 2, 0.06, 5, -1]] : [[Math.PI, 0, -7.4, -2], [Math.PI - 0.4, 0.07, 1.4, 2.6], [Math.PI + 0.4, 0.13, 9.2, -2.4]];
      for (const [an, t, x, y] of list) mid(a, B.wolfShot(k, kind, an, t), x, y);
    });
    cell(3, 7.5, () => { const ox = -w / 2 + (id === 'wakeHunter' ? -5 : 2), oy = -h / 2 + (id === 'rocketSled' ? 4 : id === 'crestBomber' ? -3 : 0); enemy(a, id, hot, ox, oy); mid(a, A.warn[id][1], ox + at[0], oy + at[1]); });
  });
  // ---- in the level: the real scenery, the shots placed as they fly ----
  const S = 6;
  const [c2, o] = mk(208 * S, 144 * S);
  o.scale(S, S);
  g.runner.update = () => {};
  for (let i = 0; i < 260; i++) g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false });
  g.enemies = []; g.enemyShots = []; g.banner = null; g.fx.reset();
  g.player.entering = 0; g.player.x = 22; g.player.y = 62; g.player.invuln = 0;
  for (let i = 0; i < 700; i++) g.bg.update(1 / 60);
  const put = (id, i, x, y, warn) => { enemy(o, id, i, x, y); if (warn !== undefined) mid(o, A.warn[id][warn], x + rows.find((q) => q[2] === id)[6][0], y + rows.find((q) => q[2] === id)[6][1]); };
  const shot = (kind, x, y, an, t = 0) => mid(o, B.wolfShot(k, kind, an, t), x, y);
  const draws = [];
  g.enemies = [{ T: { draw: () => draws.forEach((f) => f()) }, x: 0, y: 0, w: 1, h: 1, t: 0 }];
  draws.push(() => {
    B.wolfColumn(o, 72, 13, 130, true, 0.3); B.wolfRing(o, 72, 130, 10, 2.4, true);
    B.wolfColumn(o, 96, 13, 130, false, 0.7, 0.8); B.wolfRing(o, 96, 130, 13, 3.2, false);
    B.wolfRing(o, 46, 92, 7, 7, true, 0.3);
    B.wolfAim(o, 153, 27, Math.PI - 0.27, false); put('needleWing', 14, 152, 22, 1); shot('rail', 106, 40, Math.PI - 0.27, 0.06);
    put('wolfDart', 6, 116, 58, 1); put('wolfDart', 4, 134, 66); shot('tracer', 92, 64, Math.PI); shot('tracer', 60, 74, Math.PI, 0.06);
    put('wolfHound', 10, 176, 50, 1); put('wolfHound', 6, 188, 66); shot('slag', 152, 57, Math.PI + 0.1); shot('slag', 128, 49, Math.PI + 0.1, 0.07);
    put('crestBomber', 2, 108, 16, 1); o.drawImage(I.iron.pic, ...M.IRON_MAP.wolfBomb.frames[1].slice(0, 4), 62, 52, 6, 9);
    for (let q = 0; q < 8; q++) shot('flak', 184 + Math.cos((q * TAU) / 8) * 16, 96 + Math.sin((q * TAU) / 8) * 16, 0, q * 0.09); put('flakStar', 0, 177, 89);
    put('shelfSkiff', 6, 118, 124, 2); for (const d of [-0.24, 0, 0.24]) shot('slug', 118 + Math.cos(Math.PI + 0.5 + d) * 22, 126 + Math.sin(Math.PI + 0.5 + d) * 22, Math.PI + 0.5 + d);
    for (let q = 0; q < 5; q++) { const an = -Math.PI + 0.25 + (q * (Math.PI - 0.5)) / 4; shot('ice', 26 + Math.cos(an) * 16, 122 + Math.sin(an) * 16, an, q * 0.06); }
    put('rocketSled', 14, 150, 117, 1); shot('rocket', 147, 96, -2.0); shot('rocket', 72, 96, Math.PI / 2, 0.06); shot('rocket', 96, 52, Math.PI / 2);
  });
  g.hurtFlash = 0;
  g.draw(o, (n) => Math.round(n * S) / S); // (once to let your ship's arrival flash go by)
  g.fx.reset();
  g.draw(o, (n) => Math.round(n * S) / S);
  return [c1.toDataURL('image/png'), c2.toDataURL('image/png'), bare.join(' ')];
});
console.log('bare corners:', r[2] || 'none');
[0, 1].forEach((i) => fs.writeFileSync(process.argv[2 + i], Buffer.from(r[i].split(',')[1], 'base64')));
await b.close();
server.close();
