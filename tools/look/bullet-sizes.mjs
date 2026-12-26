// How big every level's bullets are drawn in the new look (game pixels), with
// today's White Front ones and your ship beside them. solid: the picture
// itself, without a see-through tail or halo. seen: with it.
// node tools/look/bullet-sizes.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const b = await chromium.launch();
const page = await b.newPage();
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base + '?level=4&look=4');
await page.waitForTimeout(300);
const rows = await page.evaluate(async () => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const [B, F, W, { drawWolfShot }, { art }] = await Promise.all(['bullets', 'frostbullets', 'wolfbullets', 'wolves', 'models'].map((n) => import(`/js/${n}.js${v}`)));
  const { useDetail } = await import('/js/detail.js' + v);
  const k = 4;
  const size = (hi, s) => {
    const d = hi.getContext('2d').getImageData(0, 0, hi.width, hi.height).data;
    const box = (min) => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, n = 0; for (let y = 0; y < hi.height; y++) for (let x = 0; x < hi.width; x++) if (d[(y * hi.width + x) * 4 + 3] > min) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } return [(x1 - x0) / s, (y1 - y0) / s, n / s / s]; };
    return [box(250), box(20)];
  };
  const out = [];
  const add = (group, name, pic, s = k) => { const [a, c] = size(pic.hi || pic, s); out.push([group, name, ...a, ...c]); };
  add('ship', 'your ship', art('player', k).frames.get(3));
  const A = B.bulletArt(k);
  const pick = (set, n) => (set.length >= 16 ? set[8 * n] : set[0]);
  for (const [n, set] of Object.entries(A.shots || A)) if (B.BULLET_COLOR[n] && Array.isArray(set)) add('level 1', n, pick(set, set.length / 16));
  for (const [n, set] of Object.entries(A.rust)) if (Array.isArray(set)) add('level 2', n, pick(set, set.length / 16));
  for (const [n, set] of Object.entries(F.frostBullets(k).shots)) add('level 3', n, pick(set, set.length / 16));
  for (const kind of Object.keys(W.WOLF_COLOR)) {
    if (kind !== 'rocket') { const c = document.createElement('canvas'); c.width = c.height = 160; const x = useDetail(c.getContext('2d')); x.scale(4, 4); x.imageSmoothingEnabled = false; drawWolfShot(x, { kind, x: 20, y: 20, vx: -1, vy: 0, t: 0 }, (n) => n); add('level 4 today', kind, c); }
    add('level 4 new', kind, W.wolfShot(k, kind, Math.PI, 0));
  }
  return out;
});
await b.close(); server.close();
console.log('group          name             solid w x h    area   | seen w x h    area');
const mean = {};
for (const [g, n, w, h, a, W, H, A] of rows.sort((p, q) => p[0].localeCompare(q[0]))) { console.log(g.padEnd(14), n.padEnd(16), `${w.toFixed(1)} x ${h.toFixed(1)}`.padEnd(13), a.toFixed(1).padStart(5), '  |', `${W.toFixed(1)} x ${H.toFixed(1)}`.padEnd(13), A.toFixed(1).padStart(5)); (mean[g] ??= []).push([a, h, A]); }
for (const [g, l] of Object.entries(mean)) console.log('average', g.padEnd(14), 'solid area', (l.reduce((s, q) => s + q[0], 0) / l.length).toFixed(1), ' height', (l.reduce((s, q) => s + q[1], 0) / l.length).toFixed(1), ' seen area', (l.reduce((s, q) => s + q[2], 0) / l.length).toFixed(1));
