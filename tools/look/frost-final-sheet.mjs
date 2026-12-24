// The picture sheets of Frostring's final enemies (js/frostmodels.js), for
// the owner's OK before they're built into the game: each one big beside
// today's, and moving; how they act and die; and all of them in the game's
// world at play size.
// node tools/look/frost-final-sheet.mjs <set.png> <acts.png> <scene.png>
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
  const { SPRITES } = await import('/js/sprites.js' + v);
  const { renderModel, Mesh, V, hexMix } = await import('/js/model.js' + v);
  const { crystalShape, IcePicture, splinterArt, CRYSTAL_BITS } = await import('/js/ice.js' + v);
  const { ringArt } = await import('/js/icering.js' + v);
  const { art } = await import('/js/models.js' + v);
  const { Fx, SHARDS } = await import('/js/fx.js' + v);
  const { useDetail } = await import('/js/detail.js' + v);
  const { setLook } = await import('/js/look.js' + v);
  if (setLook) setLook(4);
  const M = await import('/js/frostmodels.js' + v);
  const TAU = Math.PI * 2;
  // [name, what it does, today's sprite, w, h, pad, tilt, size, facing left, frames]
  const E = {
    pod: ['DRILL POD', 'Flies in groups and shoots', 'drifter_frost', 10, 8, 3, 0.35, 0.95, 1, [0, 0.5, 1, 1.5].map((s) => () => M.drillPod(s))],
    grub: ['TUNNEL GRUB', 'Alive: squirms along, spits', 'weaver_frost', 11, 9, 4, 0.3, 0.92, 1, [[0, 0], [1.6, 0], [3.1, 0], [4.7, 1]].map((a) => () => M.tunnelGrub(...a))],
    cutter: ['ICE CUTTER', 'Gunship: saw and twin guns', 'gunner_frost', 14, 11, 4, 0.3, 0.98, 1, [[0, 0], [0, 0.2], [1.6, 0.4], [0, 0.5]].map((a) => () => M.iceCutter(...a))],
    dart: ['RIVET DART', 'Hunts you down, rolling', 'seeker_frost', 10, 7, 3, 0.35, 0.95, 1, [0, 0.4, 0.8, 1.2].map((s) => () => M.rivetDart(s))],
    drill: ['CORE DRILL', 'Takes aim, then a fast shot', 'sniper_frost', 14, 7, 3, 0.3, 0.98, 1, [[0, 0], [0.7, 0], [1.4, 1], [2.1, 1]].map((a) => () => M.coreDrill(...a))],
    disc: ['SAW DISC', 'Bursts of shots all round', 'spinner_frost', 11, 11, 2, 0.2, 0.98, 0, [0, 0.13, 0.26, 0.39].map((s) => () => M.sawDisc(s))],
    guard: ['RIME GUARD', 'Frozen, until it breaks out', 'rimeGuard', 12, 8, 3, 0.35, 0.98, 1, [0, 1.5].map((s) => () => M.rimeGuard(s))],
    hauler: ['ORE HAULER', 'Drops frost mines', 'cryoLayer', 16, 9, 3, 0.3, 0.95, 1, [1, 0].map((s) => () => M.oreHauler(s))],
    mine: ['FROST MINE', '', 'frostMine', 6, 6, 1, 0.2, 0.95, 0, [0, 1].map((s) => () => M.frostMine(s))],
    prism: ['PRISM', 'Snaps in two when shot', 'prism', 9, 9, 2, 0.25, 0.98, 0, [0.3, 0.6, 0.9].map((s) => () => M.prism(s))],
    shardA: ['', '', 'prismShard', 5, 5, 2, 0.25, 0.95, 0, [() => M.prism(0.3, 1)]],
    shardB: ['', '', 'prismShard', 5, 5, 2, 0.25, 0.95, 0, [() => M.prism(0.3, -1)]],
  };
  const cache = {};
  const P = (kind, i = 0) => {
    const key = kind + i;
    if (cache[key]) return cache[key];
    const [, , , w, h, pad, tilt, scale, flip, fr] = E[kind];
    return (cache[key] = renderModel(fr[i](), { w: w + pad * 2, h: h + pad * 2, k, scale, cx: w / 2 + pad, cy: h / 2 + pad, spin: [['x', tilt]], flip: !!flip }, M.FROST_LOOK));
  };
  // the crystal round a Rime Guard, after `hits` hits
  const ice = new IcePicture(crystalShape(16, 14, 5), k).all().hi;
  const LINES = [[[1, 4], [4, 5.5], [5.5, 5], [8, 7]], [[15, 10], [12, 8.5], [10.5, 9.5], [8, 7]], [[10, 0.5], [10.5, 3], [9, 4.5], [8, 7], [6.5, 9], [7, 12], [6, 14]]];
  const iced = (hits = 0) => {
    const g = P('guard').hi;
    const c = document.createElement('canvas'); c.width = ice.width; c.height = ice.height;
    const x = c.getContext('2d');
    x.drawImage(ice, 0, 0);
    x.globalAlpha = 0.95; x.drawImage(g, Math.round((c.width - g.width) / 2), Math.round((c.height - g.height) / 2));
    x.globalAlpha = 0.38; x.drawImage(ice, 0, 0); x.globalAlpha = 1;
    for (const [off, col] of [[1, '#fafeff'], [0, '#0d2440']]) {
      x.fillStyle = col;
      for (const l of LINES.slice(0, hits)) for (let i = 1; i < l.length; i++) { const n = 40; for (let q = 0; q <= n; q++) x.fillRect(Math.round((l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * q) / n) * k) + off, Math.round((l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * q) / n) * k) + off, 1, 1); }
    }
    x.globalCompositeOperation = 'destination-in'; x.drawImage(ice, 0, 0);
    return { hi: c, width: 16, height: 14 };
  };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#0b0f1c'; x.fillRect(0, 0, w, h); return [c, x]; };
  const cell = (x, X, Y, w, h) => { x.fillStyle = '#141f3a'; x.fillRect(X, Y, w, h); x.fillStyle = '#1b2947'; x.fillRect(X, Y + h * 0.6, w, h * 0.4); };
  const put = (x, p, cx, cy, z) => { const h = p.hi || p; const w = p.width * z, q = p.height * z; x.drawImage(h, Math.round(cx - w / 2), Math.round(cy - q / 2), w, q); };
  const text = (x, s, X, Y, size, col = '#efe3cf', w = 'bold') => { x.fillStyle = col; x.font = `${w} ${size}px sans-serif`; x.fillText(s, X, Y); };

  // ---- 1: the set ----
  const order = ['pod', 'grub', 'cutter', 'dart', 'drill', 'disc', 'guard', 'hauler', 'prism'];
  const W = 1240, RH = 268, G = 12;
  const [c1, a] = canvas(W, 76 + order.length * (RH + G));
  ['TODAY', 'NEW', 'MOVING'].forEach((h, i) => text(a, h, [24, 270, 660][i], 52, 34, '#e3a857'));
  order.forEach((kind, r) => {
    const Y = 76 + r * (RH + G);
    const [name, what, spr, w] = E[kind];
    const my = Y + (RH - 40) / 2 + 2;
    cell(a, G, Y, 222, RH); cell(a, 246, Y, 380, RH); cell(a, 638, Y, W - 638 - G, RH);
    put(a, SPRITES[kind === 'guard' ? 'rimeIced' : spr], 123, my, 12);
    text(a, name, 260, Y + RH - 14, 27); text(a, what, 654, Y + RH - 14, 24, '#aab4d0', 'normal');
    const Z = 16;
    if (kind === 'guard') { put(a, iced(0), 436, my, 14); [iced(1), iced(3), P('guard'), P('guard', 1)].forEach((p, i) => put(a, p, [716, 850, 984, 1122][i], my, 8)); return; }
    put(a, P(kind), 436, my, kind === 'hauler' ? 15 : Z);
    if (kind === 'hauler') { put(a, P('hauler', 1), 800, my - 10, 10); put(a, P('mine'), 790, my + 76, 10); put(a, P('mine', 1), 1030, my, 14); text(a, 'armed', 992, my + 84, 22, '#aab4d0', 'normal'); return; }
    if (kind === 'prism') { put(a, P('prism', 1), 716, my, 11); put(a, P('prism', 2), 860, my, 11); put(a, P('shardA'), 1010, my - 48, 13); put(a, P('shardB'), 1110, my + 44, 13); return; }
    E[kind][9].forEach((_, i) => put(a, P(kind, i), 638 + 74 + i * 146, my, w > 12 ? 7.4 : 8.6));
  });

  // ---- 2: how they die ----
  const dim = (m) => Object.fromEntries(Object.entries(m).map(([n, r]) => [n, r.map((_, i) => r[Math.max(0, i - 1)])]));
  const CH = { ...M.FROST_LOOK, mats: dim(M.FROST), flat: [] };
  const wreck = (name, tilt, alive) => M.FROST_WRECKS[name]().map((mesh) => {
    let c = [0, 0, 0];
    for (const t of mesh.tris) c = V.add(c, V.mul(V.add(V.add(t[0], t[1]), t[2]), 1 / 3 / mesh.tris.length));
    const mm = new Mesh().add(mesh, (p) => V.sub(p, c));
    return { size: 20, frames: { length: 12, get: (i) => renderModel(mm, { w: 20, h: 20, k, scale: 0.95, cx: 10, cy: 10, spin: [['x', tilt], ['z', (i / 12) * TAU]], flip: name !== 'spinner_frost' }, alive ? M.FROST_LOOK : CH) } };
  });
  let rs = 7; Math.random = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
  const deaths = [['pod', 'drifter_frost', 'Its drill flies off'], ['cutter', 'gunner_frost', 'Saw and gun pod tear loose'], ['drill', 'sniper_frost', 'The bit snaps off'], ['guard', 'rimeGuard', 'Loses both yellow pods'], ['hauler', 'cryoLayer', 'Cab breaks off, ice spills'], ['disc', 'spinner_frost', 'The blade spins away'], ['grub', 'weaver_frost', 'Comes apart, a little blood'], ['prism', null, 'Shatters into rose splinters']];
  const CW = 606, CHh = 380;
  const [c2, d] = canvas(1240, 76 + 4 * (CHh + G));
  text(d, 'HOW THEY DIE', 16, 52, 34, '#e3a857');
  for (let i = 0; i < deaths.length; i++) {
    const [kind, wn, say] = deaths[i];
    const X = G + (i % 2) * (CW + G), Y = 76 + Math.floor(i / 2) * (CHh + G);
    cell(d, X, Y, CW, CHh);
    const Z = 10;
    const s = document.createElement('canvas'); s.width = CW; s.height = CHh - 46; const q = s.getContext('2d'); q.imageSmoothingEnabled = false; q.scale(Z, Z); useDetail(q);
    const snap = (n) => Math.round(n * Z) / Z;
    const cx = CW / Z / 2, cy = (CHh - 46) / Z / 2 + 0.5;
    const fx = new Fx();
    if (kind === 'prism') {
      for (let j = 0; j < 9; j++) { const an = (j / 9) * TAU + 0.3; const m = new Mesh(); const l = 2 + (j % 3) * 0.8; for (let f = 0; f < 5; f++) { const u = (f / 5) * TAU, z = ((f + 1) / 5) * TAU; m.tri([0.4, Math.cos(u) * 0.9, Math.sin(u) * 0.9], [0.4, Math.cos(z) * 0.9, Math.sin(z) * 0.9], [l, 0, 0], 'gem', 'a' + f); m.tri([0.4, Math.cos(u) * 0.9, Math.sin(u) * 0.9], [0.4, Math.cos(z) * 0.9, Math.sin(z) * 0.9], [-l * 0.6, 0, 0], 'gem', 'b' + f); }
        const pic = renderModel(m, { w: 9, h: 9, k, scale: 1, cx: 4.5, cy: 4.5, spin: [['z', an + j]] }, M.FROST_LOOK); const dist = 7 + (j % 3) * 3.5; q.drawImage(pic, snap(cx + Math.cos(an) * dist * 1.35 - 4.5), snap(cy + Math.sin(an) * dist - 4.5)); }
      fx.flash(cx, cy, 14, 'warm', 0.6, 0.3); fx.debris(cx, cy, 14, M.FROST.gem.slice(1), 60);
    } else {
      const parts = wreck(wn, 0.35, kind === 'grub');
      if (kind === 'grub') { fx.debris(cx, cy, 14, ['#3a0c10', '#5e1418', '#7a1c20'], 60); fx.debris(cx, cy, 6, M.FROST.shell.slice(1), 50); } else fx.explode(cx, cy, kind === 'cutter' || kind === 'hauler' ? 0.6 : 0.45, { shards: SHARDS.metal });
      const n = parts.length;
      const dir = n === 1 ? [[60, -25]] : n === 2 ? [[-95, -38], [70, 30]] : [[-95, -18], [25, -62], [70, 45]];
      parts.forEach((p, j) => fx.piece(p, cx + dir[j][0] * 0.05, cy + dir[j][1] * 0.05, dir[j][0], dir[j][1], { life: 2, burn: kind !== 'grub', blast: 0, spin: [1.6, -1.4, 1.2][j], pull: 0 }));
      if (kind === 'hauler') for (let j = 0; j < 5; j++) fx.piece(splinterArt(k)[j % 2], cx + j * 2 - 4, cy - 3, -30 + j * 18, -45 + (j % 2) * 20, { life: 2, burn: false, blast: 0, spin: 5, pull: 0 });
    }
    for (let t = 0; t < 9; t++) fx.update(1 / 60);
    fx.draw(q, snap); if (fx.drawLights) fx.drawLights(q);
    d.drawImage(s, X, Y);
    text(d, E[kind][0], X + 14, Y + CHh - 16, 25); text(d, say, X + 214, Y + CHh - 16, 22, '#aab4d0', 'normal');
  }

  // ---- 3: in the game's world ----
  const A = ringArt(k), SW = 208 * k, SH = 144 * k;
  const [c3, o] = canvas(SW * 2, SH * 2);
  o.scale(2, 2);
  o.drawImage(A.sky.hi, 0, 0); A.rows.forEach((r, q) => o.drawImage(r.pic.hi, -q * 60, r.y * k));
  const at = (p, gx, gy) => o.drawImage(p.hi || p, Math.round(gx * k - (p.hi || p).width / 2), Math.round(gy * k - (p.hi || p).height / 2));
  for (const [w, h, gx, gy, sd] of [[36, 30, 92, 108, 4], [18, 13, 52, 30, 7]]) at(new IcePicture(crystalShape(w, h, sd), k).all(), gx, gy);
  at(P('pod', 0), 100, 34); at(P('pod', 1), 120, 38); at(P('pod', 2), 140, 34);
  at(P('grub', 0), 74, 58); at(P('grub', 2), 96, 66); at(P('cutter', 1), 172, 62); at(P('dart', 1), 130, 90); at(P('drill', 2), 188, 38);
  at(P('disc'), 150, 108); at(P('guard'), 188, 86); at(iced(1), 128, 62); at(P('hauler', 1), 164, 19); at(P('mine'), 158, 46); at(P('mine', 1), 60, 124);
  at(P('prism'), 54, 88); at(P('prism', 1), 186, 124); at(P('shardA'), 124, 122); at(P('shardB'), 128, 134);
  at(art('player', k).frames.get(3), 22, 62);
  return [c1, c2, c3].map((c) => c.toDataURL('image/png'));
});
urls.forEach((u, i) => fs.writeFileSync(process.argv[2 + i], Buffer.from(u.split(',')[1], 'base64')));
await b.close(); server.close();
