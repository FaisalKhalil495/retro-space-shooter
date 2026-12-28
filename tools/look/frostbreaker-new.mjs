// Pictures of Frostbreaker's three new attacks for the owner's OK (v0.61.0's
// boss, in the real game, the new parts painted over it):
//   node tools/look/frostbreaker-new.mjs <folder> [torpedo|wolves|broadside]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { paint } = await import('./frostbreaker-design.js');
const dir = process.argv[2];
const made = new Map();
const picture = (json) => { if (!made.has(json)) { const p = paint(JSON.parse(json)); made.set(json, { W: p.W, H: p.H, d: Buffer.from(p.data.buffer).toString('base64') }); } return made.get(json); };
const SHEETS = {
  torpedo: ['Drill torpedo', 'From stage 1', [
    ['It tips its cannon down and fires a drill into the snow', { stage: 1, step: 0, ship: { stage: 1, blades: [true, true], aim: -0.95, core: true }, you: [48, 62], crop: [26, 48, 168, 88] }],
    ['The drill hunts you under the snow. A ring and arrows show where it will come up', { stage: 1, step: 1, ship: { stage: 1, blades: [true, true] }, you: [20, 62], crop: [6, 30, 168, 106] }],
    ['It stops chasing, then bursts up out of the ground. Get out of its column', { stage: 1, step: 2, ship: { stage: 1, blades: [true, true] }, you: [54, 50], crop: [6, 16, 168, 120] }],
  ]],
  wolves: ['Wolf escort', 'From stage 2', [
    ['Its side door drops open and red lamps come on', { stage: 2, step: 0, ship: { stage: 2, bay: 1 }, you: [44, 72], crop: [30, 52, 174, 84] }],
    ['Three Iron Wolves fly out: two Twin Darts and a Wake Hunter', { stage: 2, step: 1, ship: { stage: 2, bay: 1 }, you: [40, 72], crop: [18, 34, 188, 102] }],
    ['They come for you while it keeps its distance. Shoot them down for points', { stage: 2, step: 2, ship: { stage: 2 }, you: [26, 66], crop: [10, 28, 194, 108] }],
  ]],
  broadside: ['Broadside', 'Stage 3 only', [
    ['Three gun turrets rise and take aim. White lines show the gap to be in', { stage: 3, step: 0, ship: { stage: 3, broad: 0.55, light: 0.55, guns: 0.55 }, gap: 0.42, you: [40, 72], crop: [4, 14, 200, 122] }],
    ['Every deck gun fires at once: a wall of shells with one gap', { stage: 3, step: 1, ship: { stage: 3, broad: 0.55, light: 0.55, guns: 0.55 }, gap: 0.42, you: [40, 72], crop: [4, 14, 200, 122] }],
    ['It fires four of these. The gap moves each time, so follow it', { stage: 3, step: 2, ship: { stage: 3, broad: 0.8, light: 0.8, guns: 0.8 }, gap: 0.42, gap2: 0.74, you: [42, 52], crop: [4, 14, 200, 122] }],
  ]],
};
const { server, base } = await serve();
const b = await chromium.launch();
async function scene(o, kind) {
  const p = await b.newPage({ viewport: { width: 915, height: 412 } });
  p.on('pageerror', (e) => console.log('ERR', e.stack));
  await p.exposeFunction('pictureOf', picture);
  await p.goto(base + '?level=4&look=4&start=boss');
  await p.waitForTimeout(700);
  const url = await p.evaluate(async ({ o, kind }) => {
    window.__ember.frozen = true;
    window.__ember.play();
    window.requestAnimationFrame = () => 0;
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const [{ useDetail }, F, WB, I] = await Promise.all(['detail', 'flagship', 'wolfbullets', 'ironwolves'].map((n) => import(`/js/${n}.js${v}`)));
    const g = window.__ember.game, S = 7.5, K = 4;
    let s = 5, m = 9;
    g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    Math.random = () => { m = (m * 1664525 + 1013904223) >>> 0; return m / 4294967296; };
    const c = Object.assign(document.createElement('canvas'), { width: 208 * S, height: 144 * S });
    const x = useDetail(c.getContext('2d', { alpha: false }));
    const snap = (q) => Math.round(q * S) / S;
    const draw = () => { x.setTransform(S, 0, 0, S, 0, 0); x.imageSmoothingEnabled = false; g.hurtFlash = 0; g.shake = 0; g.draw(x, snap); };
    const step = () => { g.player.invuln = 0.001; g.health = 5; [g.player.x, g.player.y] = o.you; g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false }); draw(); };
    let e;
    for (let i = 0; i < 1600 && !(e && e.mode === 'fight'); i++) { step(); e = g.enemies.find((q) => q.type === 'frostbreaker'); }
    e.phase = o.stage;
    e.blades.forEach((B) => { B.hp = o.stage === 1 ? 6 : 0; });
    g.enemyShots.length = 0;
    for (let i = 0; i < 50; i++) { e.idle = 9; e.round = null; e.x = 86; e.vx = 0; step(); }
    g.drawHudNew = () => {};
    g.pickups.length = 0;
    const fy = g.terrain.floorY, X = snap(e.x), Y = snap(e.y);
    const pic = await window.pictureOf(JSON.stringify(o.ship));
    const img = Object.assign(document.createElement('canvas'), { width: pic.W, height: pic.H });
    img.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(pic.d), (q) => q.charCodeAt(0)), pic.W, pic.H), 0, 0);
    const hash = (a, q) => { const r = Math.sin(a * 127.1 + q * 311.7) * 43758.5453; return r - Math.floor(r); };
    const noise = (a, q) => { const i = Math.floor(a), j = Math.floor(q), f = a - i, h = q - j, u = f * f * (3 - 2 * f), w = h * h * (3 - 2 * h); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - w) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * w; };
    const hex = (q) => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16));
    const near = (q) => Math.round(q * K) / K;
    const dots = (x0, y0, x1, y1, fn) => { x0 = near(x0); y0 = near(y0); const w = Math.ceil((x1 - x0) * K), h = Math.ceil((y1 - y0) * K), im = new ImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let q = fn(x0 + (i + 0.5) / K, y0 + (j + 0.5) / K, i, j); if (!q) continue; let a = 255; if (Array.isArray(q)) { a = q[1] * 255; q = q[0]; } im.data.set([...hex(q), a], (j * w + i) * 4); } const t = Object.assign(document.createElement('canvas'), { width: w, height: h }); t.getContext('2d').putImageData(im, 0, 0); x.drawImage(t, x0, y0, w / K, h / K); };
    const SNOW = ['#7f9ab2', '#aec2d2', '#dbe5ec', '#ffffff'];
    // snow thrown up from (cx, the ground): how wide, how high
    const splash = (cx, wide, high, sd) => dots(cx - wide - 4, fy - high - 4, cx + wide + 4, fy + 1.5, (u, q) => { const h = fy - q, a = (u - cx) / wide, top = high * (1 - Math.abs(a) ** 1.4) * (0.55 + noise(u * 0.8 + sd, 3) * 0.75); if (h < top && Math.abs(a) < 1) { const z = (top - h) / high + a * 0.35 + (noise(u * 1.1 + sd, q * 0.9) - 0.5) * 0.9; return SNOW[Math.max(0, Math.min(3, 3 - Math.floor(z * 3.4 + 0.4)))]; } return h > 1 && h < high + 3 && hash(Math.floor(u * 2) + sd, Math.floor(q * 2)) > 0.955 - 0.02 * (1 - Math.abs(a)) ? SNOW[3] : null; });
    // the trail in the snow, its head at cx, running back to x1
    const furrow = (cx, x1) => dots(cx - 9, fy - 9, x1 + 2, fy + 3, (u, q) => { const h = fy + 1 - q, d = u - cx, L = x1 - cx; const crest = d < 0 ? 5 * Math.max(0, 1 + d / 8) ** 1.4 : 5 - 2.2 * (d / L); const top = crest * (0.72 + noise(u * 0.9, 5) * 0.55); if (h > top || h < -1.4) return null; const crack = Math.abs(h - top * 0.42 - (noise(u * 0.7, 9) - 0.5) * 2); if (d > -2 && crack < 0.42 + (d < 12 ? 0.35 : 0)) return d < 12 && crack < 0.35 ? '#ffb450' : '#33506e'; const z = (top - h) / 6.5 + (noise(u * 1.2, q * 1.2) - 0.5) * 0.9 + 0.1; return SNOW[Math.max(0, Math.min(3, 3 - Math.floor(z * 3)))]; });
    // jagged ice thrown up out of the ground
    const spikes = (cx) => { for (const [dx, lean, len, w] of [[-13, -0.62, 17, 2.6], [12, 0.6, 19, 2.8], [-7.5, -0.3, 26, 3.2], [7.5, 0.28, 24, 3.2], [-2, -0.08, 20, 3]]) dots(cx - 40, fy - 32, cx + 40, fy + 1, (u, q) => { const h = fy + 1 - q, a = u - cx - dx - lean * h, t = h / len, half = w * (1 - t) * (t > 0.85 ? 0.8 : 1); if (t > 1 || Math.abs(a) > half + 0.25) return null; if (Math.abs(a) > half) return '#1c3450'; return a < -half * 0.35 ? '#f4fbff' : a < half * 0.3 ? '#b9dbee' : '#6fa3c8'; }); };
    const drill = (px, py, a) => { const at = { x: px, y: py, vx: Math.cos(a), vy: Math.sin(a), t: 0.03 }; F.drawFlagDrill(x, at); };
    const ring = (cx, r, lit) => { x.save(); WB.wolfRing(x, cx, fy, r, r * 0.33, lit); x.restore(); };
    const arrows = (cx, y0, y1, lit) => { for (let q = y1; q > y0; q -= 5) dots(cx - 1.75, q - 2.75, cx + 1.75, q, (u, w) => { const h = q - w, k = 1.3 - h * 0.58, d = Math.abs(u - cx); return d < k ? (lit ? '#ffd27a' : '#e8442c') : d < k + 0.4 ? ['#2a0c08', 0.65] : null; }); };
    const puffs = (list) => { for (const [px, py, r, a] of list) dots(px - r, py - r, px + r, py + r, (u, q) => { const d = Math.hypot(u - px, q - py) / r + (noise(u * 0.9, q * 0.9) - 0.5) * 0.5; return d < 0.85 ? [d < 0.4 ? '#a9a5b2' : '#77737f', a] : null; }); };
    const flash = (px, py, r) => dots(px - r, py - r, px + r, py + r, (u, q) => { const an = Math.atan2(q - py, u - px), d = Math.hypot(u - px, q - py) / (r * (0.55 + 0.45 * Math.abs(Math.cos(an * 3 + r)) ** 3)); return d > 1 ? null : d < 0.4 ? '#fffbe6' : d < 0.7 ? '#ffd27a' : '#ff8a34'; });
    // a broadside shell: a fat brass round with a steel tip
    const shell = (px, py, a) => dots(px - 4.5, py - 4.5, px + 4.5, py + 4.5, (u, q) => { const d = (u - px) * Math.cos(a) + (q - py) * Math.sin(a), w = -(u - px) * Math.sin(a) + (q - py) * Math.cos(a), half = d > 3.6 || d < -3 ? 0 : d > 0.8 ? 1.75 * Math.sqrt(Math.max(0, (3.6 - d) / 2.8)) : 1.75; if (Math.abs(w) < half) return d > 1 ? (w < 0 ? '#ffffff' : '#a9b4be') : d > 0.3 ? '#5a2614' : d < -2.2 ? '#ffe9a8' : w < -0.5 ? '#ffdf9a' : w < 0.6 ? '#e8a23e' : '#a85f1e'; const e2 = Math.abs(w) - 0.45, h2 = d > 4.1 || d < -3.45 ? 0 : d > 0.8 ? 1.75 * Math.sqrt(Math.max(0, (4.05 - d) / 3.2)) : 1.75; return e2 < h2 && h2 ? '#1a1014' : null; });
    // the wall: 17 shells from four guns, spreading to one arc, a gap in it
    const O = [X + 46, Y + 12], MUZ = [[X + 44, Y + 9], [X + 55, Y + 6.5], [X + 77, Y + 5], [X + 90, Y + 7]];
    const wall = (gap, far) => { for (let i = 0; i < 26; i++) { const l = -0.32 + i * 0.075; if (Math.abs(l - gap) < 0.19) continue; const from = MUZ[Math.min(3, Math.floor((i / 26) * 4))], R = 74, tx = O[0] - Math.cos(l) * R, ty = O[1] - Math.sin(l) * R, px = from[0] + (tx - from[0]) * far, py = from[1] + (ty - from[1]) * far; if (py < fy - 2) shell(px, py, Math.atan2(ty - from[1], tx - from[0])); } };
    const lane = (gap) => { for (const sd of [-0.17, 0.17]) { const a = gap + sd; for (let d = 16; d < 150; d += 5) { const px = O[0] - Math.cos(a) * d, py = O[1] - Math.sin(a) * d; dots(px - 1.7, py - 1.7, px + 1.7, py + 1.7, (u, q) => { const l = Math.abs((u - px) * Math.cos(a) + (q - py) * Math.sin(a)), w = Math.abs((u - px) * Math.sin(a) - (q - py) * Math.cos(a)); return l < 1.2 && w < 0.42 ? '#ffffff' : l < 1.5 && w < 0.75 ? ['#14202e', 0.7] : null; }); } } };
    const ship = () => x.drawImage(img, X - 12, Y - 12, img.width / K, img.height / K);
    const wolf = (type, wx, wy, set) => { const w = g.spawnEnemy(type, wx, wy); Object.assign(w, { x: wx, y: wy, t: 0.4 }, set || {}); return w; };
    if (kind === 'wolves' && o.step === 2) { wolf('wolfDart', 92, 46); wolf('wolfDart', 78, 74, { mode: 'warn', timer: 0.2 }); wolf('wakeHunter', 104, 92, { mode: 'dash', ang: Math.PI + 0.25 }); }
    draw();
    x.setTransform(S, 0, 0, S, 0, 0);
    x.imageSmoothingEnabled = false;
    const me = o.you[0] + 9;
    if (kind === 'torpedo') {
      if (o.step === 0) { ship(); flash(X + 8.6, Y + 25.5, 4.5); drill(X - 1, fy - 6.5, Math.PI * 0.74); splash(X - 7, 8, 5, 4); }
      if (o.step === 1) { ship(); furrow(me + 17, X + 4); dots(me + 8, fy - 9, me + 20, fy + 2, (u, q) => { const d = (u - me - 10) / 9, w = 2.3 * Math.min(1, d * 1.5), a = q - (fy - 2.6); return d > 0 && d < 1 && Math.abs(a) < w ? (d < 0.28 ? '#ffe9a8' : ((u + a * 0.8) * 0.6) % 1 < 0.4 ? '#c98242' : a < -0.4 ? '#dbe2e6' : '#56616b') : d > -0.05 && d < 1.03 && Math.abs(a) < w + 0.4 ? '#0a0b10' : null; }); splash(me + 21, 5, 9, 2); ring(me, 10, false); arrows(me, 34, fy - 6, false); }
      if (o.step === 2) { ship(); const cx = me - 24; furrow(cx + 4, X + 2); splash(cx, 13, 40, 8); spikes(cx); splash(cx, 17, 9, 3); drill(cx, 44, -Math.PI / 2); dots(cx - 3, 51, cx + 3, fy - 34, (u, q) => { const w = 0.9 + (q - 51) * 0.07 + noise(u, q * 0.5) * 0.9; return Math.abs(u - cx) < w ? [Math.abs(u - cx) < w * 0.5 ? '#ffffff' : '#c8d8e4', 0.9] : null; }); }
    } else if (kind === 'wolves') {
      if (o.step < 2) ship();
      if (o.step === 1) { const list = [wolf('wakeHunter', X + 71, Y + 14), wolf('wolfDart', X + 44, Y - 13), wolf('wolfDart', X + 12, Y - 28)]; for (const w of list) w.T.draw(w, x, snap, g); puffs([[X + 62, Y - 1, 3, 0.5], [X + 68, Y + 4, 2.4, 0.6], [X + 34, Y - 21, 2.6, 0.4], [X + 39, Y - 17, 2.2, 0.5]]); }
    } else {
      ship();
      if (o.step === 0) lane(o.gap);
      if (o.step === 1) { wall(o.gap, 0.85); for (const [q, w] of MUZ) flash(q - 1.5, w - 1.5, 4.5); }
      if (o.step === 2) { wall(o.gap, 1.5); lane(o.gap2); }
    }
    // (your ship on top, as in the game)
    const [a, q, w, h] = o.crop.map((z) => z * S);
    const t = Object.assign(document.createElement('canvas'), { width: w, height: h });
    t.getContext('2d').drawImage(c, a, q, w, h, 0, 0, w, h);
    return t.toDataURL();
  }, { o, kind });
  await p.close();
  return url;
}
const want = process.argv.slice(3);
await Promise.all(Object.entries(SHEETS).filter(([k]) => !want.length || want.includes(k)).map(async ([k, [title, when, list]]) => {
  const pics = [];
  for (const [text, o] of list) pics.push([text, await scene(o, k)]);
  const q = await b.newPage({ viewport: { width: 1100, height: 100 } });
  await q.setContent(`<body style="margin:0;background:#0b1020;color:#f3e2c0;font-family:sans-serif"><div style="padding:18px 18px 4px;font:700 40px sans-serif">${title} <span style="font:400 26px sans-serif;color:#8fa0b4">${when}</span></div>${pics.map(([t, u], i) => `<div style="padding:14px 18px 10px;font:600 26px sans-serif"><span style="color:#ffb450">${i + 1}</span>&nbsp; ${t}</div><img style="display:block;width:100%" src="${u}">`).join('')}`);
  await q.waitForTimeout(300);
  await q.screenshot({ path: `${dir}/frostbreaker-${k}.png`, fullPage: true });
}));
await b.close();
server.close();
