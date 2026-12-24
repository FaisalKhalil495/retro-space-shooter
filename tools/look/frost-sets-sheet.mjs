// The comparison table of Frostring's enemy looks in the new style: four
// complete sets (tools/look/frost-sets.js), one row per enemy, today's
// sprite first; and each set at play size in the Ring of Ice.
// node tools/look/frost-sets-sheet.mjs <table.png> <scenes.png> [fineness]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const k = +(process.argv[4] || 4);
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1900, height: 1200 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base);
await page.waitForTimeout(300);
const urls = await page.evaluate(async ({ k }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { SPRITES } = await import('/js/sprites.js' + v);
  const { renderModel, Mesh } = await import('/js/model.js');
  const { crystalShape, IcePicture } = await import('/js/ice.js' + v);
  const { ringArt } = await import('/js/icering.js' + v);
  const { art } = await import('/js/models.js' + v);
  const { SETS, ROWS } = await import('/tools/look/frost-sets.js?' + Date.now());
  const draw = (set, kind, args, [w, h, pad], tilt, scale) => {
    const [name, mk] = SETS[set].models[kind];
    const flip = !['spinner', 'prism', 'mine'].includes(kind);
    // (facing left turns a model half round: its side towards us is made on +z, so it's put there again)
    const mesh = flip ? new Mesh().add(mk(...args), (p) => [p[0], p[1], -p[2]]) : mk(...args);
    const pic = renderModel(mesh, { w: w + pad * 2, h: h + pad * 2, k, scale, cx: (w + pad * 2) / 2, cy: (h + pad * 2) / 2, spin: [['x', tilt]], flip }, SETS[set].look);
    return [pic.hi, name, pad];
  };
  // the ice round a Rime Guard: a clear block of crystal
  const iced = (hi) => {
    const S = crystalShape(16, 14, 5);
    const ice = new IcePicture(S, k).all().hi;
    const c = document.createElement('canvas'); c.width = hi.width; c.height = hi.height; const x = c.getContext('2d');
    const at = [Math.round((hi.width - ice.width) / 2), Math.round((hi.height - ice.height) / 2)];
    x.globalAlpha = 0.85; x.drawImage(ice, ...at); x.globalAlpha = 1; x.drawImage(hi, 0, 0); x.globalAlpha = 0.42; x.drawImage(ice, ...at);
    return c;
  };
  const Z = 14, gap = 10, headH = 78, colW = 268;
  const cols = [['', 'TODAY'], ...Object.entries(SETS).map(([l, s]) => [l, s.name])];
  const rowH = (r) => (r[3][1] + r[3][2] * 2) * Z * 0.92 + 34;
  const W = cols.length * (colW + gap) + gap;
  const c = document.createElement('canvas'); c.width = W; c.height = headH + ROWS.reduce((a, r) => a + rowH(r) + gap, 0);
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, W, c.height);
  cols.forEach(([l, n], i) => { const cx = gap + i * (colW + gap); x.fillStyle = '#e3a857'; x.font = 'bold 44px sans-serif'; x.fillText(l, cx + 2, 54); x.fillStyle = '#efe3cf'; x.font = 'bold 22px sans-serif'; x.fillText(n, cx + (l ? 40 : 4), 50); });
  let y = headH;
  for (const row of ROWS) {
    const [kind, what, sprite, box, tilt, scale, args] = row;
    const rh = rowH(row);
    cols.forEach(([l], i) => {
      const cx = gap + i * (colW + gap);
      x.fillStyle = '#16223f'; x.fillRect(cx, y, colW, rh); x.fillStyle = '#1e2c4c'; x.fillRect(cx, y + rh * 0.55, colW, rh * 0.45);
      const mid = y + (rh - 34) / 2;
      let name = what;
      const put = (hi, px, py, z) => x.drawImage(hi, Math.round(px - (hi.width / 2) * z), Math.round(py - (hi.height / 2) * z), hi.width * z, hi.height * z);
      if (!l) {
        if (kind === 'guard') { put(SPRITES.rimeIced.hi, cx + 76, mid, 4.4); put(SPRITES.rimeGuard.hi, cx + 200, mid, 4.4); } else if (kind === 'prism') { put(SPRITES.prism.hi, cx + 90, mid, 5); put(SPRITES.prismShard.hi, cx + 200, mid, 5); } else put(SPRITES[sprite].hi, cx + colW / 2, mid, kind === 'drifter' || kind === 'seeker' || kind === 'weaver' ? 7.2 : 6.2);
      } else {
        const [hi, nm] = draw(l, kind, args, box, tilt, scale);
        name = nm;
        if (kind === 'guard') { put(iced(hi), cx + 72, mid, 2.0); put(hi, cx + 203, mid, 2.2); } else if (kind === 'prism') { put(hi, cx + 80, mid, 2.4); const [s] = draw(l, kind, [1], [5, 5, 2], tilt, 1); put(s, cx + 178, mid - 22, 2.4); put(s, cx + 222, mid + 26, 2.4); } else if (kind === 'layer') { put(hi, cx + 112, mid, 2.5); const [s] = draw(l, 'mine', [], [6, 6, 1], tilt, 1); put(s, cx + 236, mid + 26, 2.3); } else put(hi, cx + colW / 2, mid, kind === 'drifter' || kind === 'seeker' || kind === 'weaver' ? 3.6 : 3.1);
      }
      x.fillStyle = l ? '#e6dcc4' : '#9aa4c0'; x.font = '17px sans-serif'; x.fillText(name, cx + 8, y + rh - 11);
    });
    y += rh + gap;
  }
  // ---- each set in the game's world, at play size ----
  const A = ringArt(k), SW = 208 * k, SH = 144 * k;
  const s2 = document.createElement('canvas'); s2.width = SW * 2 + 30; s2.height = (SH + 56) * 2; const o = s2.getContext('2d'); o.imageSmoothingEnabled = false; o.fillStyle = '#0b0f1c'; o.fillRect(0, 0, s2.width, s2.height);
  Object.keys(SETS).forEach((l, i) => {
    const X = 10 + (i % 2) * (SW + 10), Y = Math.floor(i / 2) * (SH + 56) + 50;
    o.fillStyle = '#e3a857'; o.font = 'bold 32px sans-serif'; o.fillText(l + '  ' + SETS[l].name, X + 4, Y - 13);
    o.save(); o.beginPath(); o.rect(X, Y, SW, SH); o.clip();
    o.drawImage(A.sky.hi, X, Y); A.rows.forEach((r, q) => o.drawImage(r.pic.hi, X - q * 60, Y + r.y * k));
    const put = (hi, gx, gy) => o.drawImage(hi, Math.round(X + gx * k - hi.width / 2), Math.round(Y + gy * k - hi.height / 2));
    for (const [w, h, gx, gy, sd] of [[36, 30, 92, 106, 4], [18, 13, 60, 30, 7]]) put(new IcePicture(crystalShape(w, h, sd), k).all().hi, gx, gy);
    const E = (kind, gx, gy, arg) => { const r = ROWS.find((q) => q[0] === kind); const [hi] = draw(l, kind, arg || r[6], r[3], r[4], r[5]); put(kind === 'guard' && arg ? iced(hi) : hi, gx, gy); };
    E('drifter', 104, 36); E('drifter', 122, 40); E('drifter', 140, 36); E('weaver', 76, 62); E('weaver', 96, 70); E('gunner', 168, 62); E('seeker', 128, 88); E('sniper', 190, 34); E('spinner', 150, 104); E('guard', 186, 92, []); E('guard', 122, 62, [0]); E('layer', 164, 20); E('prism', 60, 84); E('prism', 190, 122);
    { const [m] = draw(l, 'mine', [], [6, 6, 1], 0.35, 1); put(m, 150, 48); put(m, 128, 116); }
    const P = art('player', k); put(P.frames.get(3).hi, 24, 62);
    o.restore();
  });
  return [c.toDataURL('image/png'), s2.toDataURL('image/png')];
}, { k });
urls.forEach((u, i) => fs.writeFileSync(process.argv[2 + i], Buffer.from(u.split(',')[1], 'base64')));
await b.close(); server.close();
