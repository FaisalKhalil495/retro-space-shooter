// The nine Iron Wolves in the new look (wolf-designs.js) beside today's, big,
// and the same moment of play over the Last Fortress with each.
// node tools/look/wolf-sheet.mjs <table.png> <scene.png> [seconds]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { sculpt } = await import('./sculpt.mjs');
const { WOLVES, drawOf } = await import('./wolf-designs.js');
const K = 4;
const pics = Object.entries(WOLVES).filter(([id]) => !/^wolf(Bomb|Charge)$/.test(id)).map(([id, D]) => ({ id, name: D.name, box: D.box, shots: [0, 1].map((o) => { const [a, v] = drawOf(id, o, 0.4); const p = sculpt(a, { ...v, k: K }); return { W: p.W, H: p.H, data: Buffer.from(p.data.buffer).toString('base64') }; }) }));
const { server, base } = await serve();
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 915, height: 412 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base + `?level=4&look=4&start=${process.argv[4] || 125}`);
await page.waitForTimeout(400);
const urls = await page.evaluate(async ({ pics, K }) => {
  window.__ember.frozen = true;
  window.__ember.play();
  window.requestAnimationFrame = () => 0;
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { SPRITES } = await import('/js/sprites.js' + v);
  const { useDetail } = await import('/js/detail.js' + v);
  for (const p of pics) p.c = p.shots.map((s) => { const c = document.createElement('canvas'); c.width = s.W; c.height = s.H; c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(s.data), (q) => q.charCodeAt(0)), s.W, s.H), 0, 0); return c; });
  // ---- the table ----
  const Z = 3, zk = Z * K, cw = 380, rh = 258;
  const c = document.createElement('canvas'); c.width = cw * 3 + 40; c.height = pics.length * (rh + 10) + 60;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#0b1020'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#f3e2c0'; x.font = 'bold 30px sans-serif';
  ['Today', 'New', 'New: about to fire'].forEach((t, i) => x.fillText(t, 14 + i * (cw + 10), 38));
  pics.forEach((p, r) => {
    const Y = 54 + r * (rh + 10);
    for (let i = 0; i < 3; i++) {
      const X = 10 + i * (cw + 10);
      const g = x.createLinearGradient(0, Y, 0, Y + rh); g.addColorStop(0, '#8fa3ab'); g.addColorStop(1, '#c3ccca'); x.fillStyle = g; x.fillRect(X, Y, cw, rh);
      const im = i ? p.c[i - 1] : SPRITES[p.id].hi;
      const w = i ? im.width * Z : SPRITES[p.id].width * zk, h = i ? im.height * Z : SPRITES[p.id].height * zk;
      x.drawImage(im, Math.round(X + cw / 2 - w / 2), Math.round(Y + (rh - 24) / 2 - h / 2), w, h);
    }
    x.fillStyle = '#1a2030'; x.font = 'bold 20px sans-serif'; x.fillText(p.name, 20, Y + rh - 10);
  });
  // ---- the same moment with each ----
  const g = window.__ember.game, S = 5;
  let s = 5;
  g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const swap = new Map();
  for (const p of pics) for (const [o, n] of [[0, ''], [1, 'Open']]) swap.set(SPRITES[p.id + n], [p.c[o], p]);
  const shot = (fresh) => {
    const q = document.createElement('canvas'); q.width = 208 * S; q.height = 144 * S;
    const o = useDetail(q.getContext('2d', { alpha: false })); o.setTransform(S, 0, 0, S, 0, 0); o.imageSmoothingEnabled = false;
    if (fresh) { const was = o.drawImage; o.drawImage = function (im, ...a) { const w = swap.get(im); if (!w) return was.call(this, im, ...a); const [n, q] = w; return was.call(this, n, a[0] + q.at[0], a[1] + q.at[1], n.width / K, n.height / K); }; }
    g.hurtFlash = 0; g.toast = null;
    g.draw(o, (m) => Math.round(m * S) / S);
    return q;
  };
  // (a picture lines up with its enemy by its nose, and its feet if it has any)
  const edge = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = 1e9, y1 = 0; for (let y = 0; y < c.height; y++) for (let q = 0; q < c.width; q++) if (d[(y * c.width + q) * 4 + 3]) { x0 = Math.min(x0, q); y1 = Math.max(y1, y + 1); } return [x0 / K, y1 / K]; };
  for (const p of pics) { const [x0, y1] = edge(p.c[0]); p.at = [-0.5 - x0, /shelfSkiff|snowRoller|rocketSled/.test(p.id) ? p.box[1] - y1 : p.box[1] / 2 - p.c[0].height / K / 2]; if (p.id === 'flakStar') p.at[0] = p.box[0] / 2 - p.c[0].width / K / 2; }
  for (let i = 0; i < 640; i++) {
    g.player.invuln = 0.001; g.health = 5;
    g.update(1 / 60, { dx: 0, dy: i % 200 < 40 ? 1 : i % 200 > 160 ? -1 : 0, fire: false, special: false, tap: false });
    if (i % 5 === 0) shot(false);
  }
  // (every one of the nine in the picture)
  g.enemies.length = 0; g.enemyShots && (g.enemyShots.length = 0); g.markers && (g.markers.length = 0);
  const floor = g.terrain.floorY;
  for (const [id, X, Y, m] of [['wolfDart', 88, 26], ['wolfDart', 100, 38, 'warn'], ['needleWing', 150, 24, 'warn'], ['wakeHunter', 128, 52], ['crestBomber', 172, 48], ['wolfHound', 62, 74, 'warn'], ['wolfHound', 82, 66], ['wolfHound', 102, 72], ['flakStar', 146, 82], ['shelfSkiff', 52, 0], ['snowRoller', 100, 0], ['rocketSled', 158, 0]]) {
    const e = g.spawnEnemy(id, X, Y);
    e.x = X; e.y = Y || floor - e.h + 1; e.t = 1; if (m) { e.mode = m; e.timer = 0.32; e.parked = 0; e.ang = Math.PI; }
  }
  g.time = Math.floor(g.time) + 0.02;
  const a = shot(false), n = shot(true);
  const t = document.createElement('canvas'); t.width = a.width + 20; t.height = a.height * 2 + 110;
  const y = t.getContext('2d'); y.fillStyle = '#0b1020'; y.fillRect(0, 0, t.width, t.height); y.fillStyle = '#f3e2c0'; y.font = 'bold 30px sans-serif';
  y.fillText('Today', 12, 38); y.drawImage(a, 10, 52); y.fillText('New', 12, a.height + 90); y.drawImage(n, 10, a.height + 104);
  return [c.toDataURL('image/png'), t.toDataURL('image/png')];
}, { pics, K });
urls.forEach((u, i) => fs.writeFileSync(process.argv[2 + i], Buffer.from(u.split(',')[1], 'base64')));
await b.close();
server.close();
