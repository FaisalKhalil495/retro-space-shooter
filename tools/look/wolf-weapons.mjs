// Every Wolf's weapon: ready, about to fire, and firing, each shot (today's
// pictures of them) starting exactly where the game starts it.
// node tools/look/wolf-weapons.mjs <out.png> [id ...]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { sculpt } = await import('./sculpt.mjs');
const { WOLVES, drawOf, placeOf } = await import('./wolf-designs.js');
const K = 4;
const want = process.argv.slice(3);
const ground = /shelfSkiff|snowRoller|rocketSled/;
const NOTE = {
  wolfDart: ['fires from the gun between its fangs'], needleWing: ['fires straight down its rail gun'], wakeHunter: ['no gun: it rams you beak first'],
  crestBomber: ['drops the bomb hanging in the middle'], wolfHound: ['spits molten metal out of its mouth'], flakStar: ['fires out of all eight barrels'],
  shelfSkiff: ['twin turret guns, above its skis'], snowRoller: ['its claw lets a spiked charge roll'], rocketSled: ['rockets go steeply up from the tubes'],
};
const pics = Object.entries(WOLVES).filter(([id]) => NOTE[id] && (!want.length || want.includes(id))).map(([id, D]) => {
  let place = null;
  const shots = [0, 1, 2].map((o) => {
    const [a, v] = drawOf(id, o, 0.4, id === 'shelfSkiff' && o === 2 ? 0.35 : undefined);
    const p = sculpt(a, { ...v, k: K });
    if (!place) { let y1 = 0; if (ground.test(id)) for (let i = 3; i < p.data.length; i += 4) if (p.data[i]) y1 = Math.floor((i >> 2) / p.W) + 1; place = placeOf(id, y1 ? y1 / K : null); }
    return { W: p.W, H: p.H, data: Buffer.from(p.data.buffer).toString('base64') };
  });
  // (how far the drawn gun is from where the game's shot starts, up or down)
  console.log(id.padEnd(12), 'gun off by', (place[1] + place[2] - D.at[1]).toFixed(2), 'game pixels');
  return { id, name: D.name, box: D.box, at: D.at, place: place.slice(0, 2), note: NOTE[id][0], shots };
});
const { server, base } = await serve();
const b = await chromium.launch();
const page = await b.newPage();
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base + '?level=4&look=4');
await page.waitForTimeout(300);
const url = await page.evaluate(async ({ pics, K }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { SPRITES } = await import('/js/sprites.js' + v);
  const { drawWolfShot } = await import('/js/wolves.js' + v);
  const { useDetail } = await import('/js/detail.js' + v);
  const Z = 11, cw = 400, rh = 290, k0 = (n) => Math.round(n * Z) / Z;
  const c = document.createElement('canvas'); c.width = cw * 3 + 40; c.height = pics.length * (rh + 46) + 52;
  const x = useDetail(c.getContext('2d')); x.imageSmoothingEnabled = false; x.fillStyle = '#0b1020'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#f3e2c0'; x.font = 'bold 28px sans-serif';
  ['Ready', 'About to fire', 'Firing'].forEach((t, i) => x.fillText(t, 14 + i * (cw + 10), 34));
  pics.forEach((p, r) => {
    const Y = 48 + r * (rh + 46);
    for (let i = 0; i < 3; i++) {
      const X = 10 + i * (cw + 10);
      const im = document.createElement('canvas'); im.width = p.shots[i].W; im.height = p.shots[i].H;
      im.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(p.shots[i].data), (q) => q.charCodeAt(0)), im.width, im.height), 0, 0);
      x.save(); x.beginPath(); x.rect(X, Y, cw, rh); x.clip();
      const g = x.createLinearGradient(0, Y, 0, Y + rh); g.addColorStop(0, '#8fa3ab'); g.addColorStop(1, '#c3ccca'); x.fillStyle = g; x.fillRect(X, Y, cw, rh);
      const low = /shelfSkiff|snowRoller|rocketSled/.test(p.id);
      const ox = X + cw * (p.id === 'shelfSkiff' ? 0.62 : 0.53) - (p.box[0] * Z) / 2, oy = low ? Y + rh - 26 - p.box[1] * Z : Y + rh * (p.id === 'crestBomber' ? 0.36 : 0.5) - (p.box[1] * Z) / 2;
      if (low) { x.fillStyle = '#eef1ee'; x.fillRect(X, oy + (p.box[1] - 1) * Z, cw, 80); }
      x.translate(Math.round(ox), Math.round(oy)); x.scale(Z, Z);
      const body = () => x.drawImage(im, k0(p.place[0]), k0(p.place[1]), im.width / K, im.height / K);
      const [ax, ay] = p.at;
      const shot = (kind, n, a, step) => { for (let q = 0; q < n; q++) drawWolfShot(x, { kind, x: ax + Math.cos(a) * (6 + q * step), y: ay + Math.sin(a) * (6 + q * step), vx: Math.cos(a), vy: Math.sin(a), t: 0 }, k0); };
      const spr = (n, cx, cy) => { const s = SPRITES[n]; x.drawImage(s, k0(cx - s.width / 2), k0(cy - s.height / 2)); };
      if (i < 2) body();
      else if (p.id === 'wolfDart') { body(); shot('tracer', 1, Math.PI + 0.1, 0); }
      else if (p.id === 'needleWing') { body(); shot('rail', 1, Math.PI, 0); }
      else if (p.id === 'wolfHound') { body(); shot('slag', 1, Math.PI - 0.1, 0); }
      else if (p.id === 'flakStar') { for (let q = 0; q < 8; q++) { const a = (q * Math.PI) / 4 - (0.4 * Math.PI) / 4; drawWolfShot(x, { kind: 'flak', x: ax + Math.cos(a) * 10, y: ay + Math.sin(a) * 10, vx: 1, vy: 0, t: 0 }, k0); } body(); }
      else if (p.id === 'shelfSkiff') { body(); for (const d of [-0.3, 0, 0.3]) { const a = Math.PI + 0.35 + d; drawWolfShot(x, { kind: 'slug', x: ax + Math.cos(a) * 9, y: ay + Math.sin(a) * 9, vx: Math.cos(a), vy: Math.sin(a), t: 0 }, k0); } }
      else if (p.id === 'crestBomber') { body(); spr('wolfBombOpen', ax, ay + 4.5); }
      else if (p.id === 'snowRoller') { body(); spr('wolfCharge', -5, ay); }
      else if (p.id === 'rocketSled') { body(); x.save(); x.translate(ax - 1.9, ay - 5.0); x.rotate(-2.02); x.fillStyle = '#05060b'; x.fillRect(-3.5, -1.5, 7, 3); x.fillStyle = '#7f899c'; x.fillRect(-3, -0.75, 5.5, 1.5); x.fillStyle = '#eab25a'; x.fillRect(1.5, -0.75, 1, 1.5); x.fillStyle = '#ffe6bc'; x.fillRect(-5, -0.75, 1.5, 1.5); x.fillStyle = '#f2864e'; x.fillRect(-6.5, -0.5, 1.5, 1); x.restore(); }
      else body();
      x.restore();
    }
    x.fillStyle = '#f3e2c0'; x.font = 'bold 22px sans-serif'; x.fillText(p.name, 14, Y + rh + 28);
    x.fillStyle = '#b9c2cc'; x.font = '22px sans-serif'; x.fillText(p.note, 230, Y + rh + 28);
  });
  return c.toDataURL('image/png');
}, { pics, K });
fs.writeFileSync(process.argv[2], Buffer.from(url.split(',')[1], 'base64'));
await b.close();
server.close();
