// Frostbreaker in the new look, in the real fight, for the owner to approve:
//   node tools/look/frostbreaker-sheet.mjs <folder>
// makes  before-after.png (the same moments, today's and the new, at the same
// zoom), attacks.png (every attack) and stages.png (its three stages close up).
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { paint } = await import('./frostbreaker-design.js');
const dir = process.argv[2];
const { server, base } = await serve();
const b = await chromium.launch();
const made = new Map();
const picture = (json) => {
  if (!made.has(json)) { const p = paint(JSON.parse(json)); made.set(json, { W: p.W, H: p.H, d: Buffer.from(p.data.buffer).toString('base64') }); }
  return made.get(json);
};
// Runs the real fight to a chosen moment. at: seconds into the attack.
async function scene(o) {
  const p = await b.newPage({ viewport: { width: 915, height: 412 } });
  p.on('pageerror', (e) => console.log('ERR', e.stack));
  await p.exposeFunction('pictureOf', picture);
  await p.goto(base + '?level=4&look=4&start=boss');
  await p.waitForTimeout(500);
  const url = await p.evaluate(async (o) => {
    window.__ember.frozen = true;
    window.__ember.play();
    window.requestAnimationFrame = () => 0;
    const v = new URL(document.querySelector('script[type=module]').src).search;
    const { useDetail } = await import('/js/detail.js' + v);
    const F = await import('/js/frostbreaker.js' + v);
    const g = window.__ember.game, S = 7.5, K = 4, T = F.FROSTBREAKER_TYPE;
    let s = 5, m = 9;
    g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    Math.random = () => { m = (m * 1664525 + 1013904223) >>> 0; return m / 4294967296; };
    const c = document.createElement('canvas');
    c.width = 208 * S; c.height = 144 * S;
    const x = useDetail(c.getContext('2d', { alpha: false }));
    const idle = { dx: 0, dy: 0, fire: false, special: false, tap: false };
    const step = (put) => { g.player.invuln = 0.001; g.health = 5; g.hurtFlash = 0; if (put) { g.player.x = put[0]; g.player.y = put[1]; } g.update(1 / 60, idle); };
    let e;
    for (let i = 0; i < 1400 && !(e && e.mode === 'fight'); i++) { step([24, 60]); e = g.enemies.find((q) => q.type === 'frostbreaker' || q.taunted !== undefined || q.blades); }
    e.phase = o.stage;
    e.blades.forEach((B, k) => { B.hp = o.blades && o.blades[k] ? 6 : 0; });
    e.x = o.x ?? 88; e.vx = 0; e.dest = undefined; g.speech.reset();
    const n = o.round.map((name, i) => ({ name, t: 0, wait: i * 1.0, done: false }));
    g.enemyShots && (g.enemyShots.length = 0);
    for (let i = 0; i < 40; i++) { e.idle = 9; e.round = null; step(o.you); }
    e.x = o.x ?? 88; e.vx = 0; e.round = n;
    let old = T.draw, pic = null, img = null;
    // Everything soft is painted on a grid of the new look's own pixels.
    const P = document.createElement('canvas'); P.width = 208 * K; P.height = 144 * K;
    const px = P.getContext('2d');
    const hash = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
    const noise = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, h = b - j, u = f * f * (3 - 2 * f), w = h * h * (3 - 2 * h); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - w) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * w; };
    const hex = (q) => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16));
    // fn(x, y) in game pixels -> a colour (or [colour, how solid]) or nothing
    const dots = (ctx, x0, y0, x1, y1, fn) => {
      const w = Math.ceil((x1 - x0) * K), h = Math.ceil((y1 - y0) * K), im = new ImageData(w, h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let q = fn(x0 + (i + 0.5) / K, y0 + (j + 0.5) / K, i, j); if (!q) continue; let a = 255; if (Array.isArray(q)) { a = q[1] * 255; q = q[0]; } im.data.set([...hex(q), a], (j * w + i) * 4); }
      const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(im, 0, 0);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(t, x0, y0, w / K, h / K);
    };
    const near = (v) => Math.round(v * K) / K;
    const fire = (ctx, cx, cy, r, a) => dots(ctx, near(cx - r), near(cy - r), near(cx + r), near(cy + r), (u, v, i, j) => { const d = Math.hypot(u - cx, v - cy) / r; if (d > 1) return null; const q = Math.floor((1 - d) * 6 + ((i + j) % 2) * 0.5) / 6; return [q > 0.6 ? '#ffd68c' : '#ff9a44', Math.min(1, q * a)]; });
    const ring = (ctx, cx, cy, r) => dots(ctx, near(cx - r - 1), near(cy - r - 1), near(cx + r + 1), near(cy + r + 1), (u, v) => { const d = Math.abs(Math.hypot(u - cx, v - cy) - r); return d < 0.26 ? '#ffd27a' : d < 0.5 ? ['#2a1408', 0.6] : null; });
    const SNOW = ['#8fa8bd', '#b9cad8', '#dfe8ee', '#ffffff'];
    const T0 = o.at * 60 / 60;
    const beam = [];
    const key = () => {
      const lift = (a) => Math.round(Math.atan2(-Math.sin(a), -Math.cos(a)) * 24) / 24;
      const aim = e.aim ? lift(e.aim.ang) : e.coreOpen ? e.lastAim ?? 0 : 0;
      return { stage: e.phase, blades: e.blades.map((B) => B.hp > 0), aim, core: !!e.coreOpen, stacks: !!e.glowStacks, ...(e.beamA && e.beamA.on ? { light: lift(e.beamA.ang), guns: lift(beam[Math.max(0, beam.length - 19)]) } : {}), hot: !!e.overheat, valves: !!(e.jets || e.steamGuide), thrust: !!(e.charging || e.shudder === 1) };
    };
    const HOLES = [[23.5, 15], [41, 19], [50.5, 15], [76.5, 19.5], [88.5, 15], [106.5, 20], [63.5, 14]];
    // What it throws up as it goes: the game's own smoke and snow.
    const throwing = (e, g) => {
      const fx = g.fx, r = Math.random, fy = g.terrain.floorY;
      if (r() < (e.glowStacks || e.shudder === 1 ? 0.9 : 0.4)) fx.smoke(e.x + (r() < 0.5 ? 97.5 : 102), e.y + 3, 14 + r() * 12, -15 - r() * 10, 1.4 + r() * 1.4, 0);
      if (e.phase >= 2 && r() < 0.1 * e.phase) { const h = HOLES[Math.floor(r() * (e.phase === 2 ? 3 : 7))]; fx.smoke(e.x + h[0], e.y + h[1] - 1, 8 + r() * 8, -14 - r() * 10, 0.7 + r() * 0.8, 0); }
      const n = e.charging ? 5 : Math.abs(e.vx) > 4 ? 1 : 0;
      for (let i = 0; i < n; i++) { const at = [16, 66, 97][Math.floor(r() * 3)]; fx.snow(e.x + at + r() * 14, fy - 0.5, 20 + r() * 40, -8 - r() * (e.charging ? 34 : 16), 0.8 + r() * 1.2); }
      if (e.dig || (e.round && e.round[0].name === 'plough' && e.round[0].t < 0.7)) for (let i = 0; i < 4; i++) fx.snow(e.x - 2 + r() * 22, fy - 1, -40 + r() * 60, -30 - r() * 50, 0.9 + r() * 1.5);
    };
    const fresher = (e, ctx, snap, g) => {
      const X = snap(e.x), Y = snap(e.y), fy = g.terrain.floorY;
      dots(ctx, near(X + 2), fy - 1.75, near(X + 118), fy + 1.5, (u, v, i, j) => (Math.hypot((u - X - 60) / 57, (v - fy) / 1.6) < 1 && (i + j) % 2 ? ['#30486a', 0.5] : null));
      if (e.beamA && e.beamA.on) { const B = e.beamA, ux = Math.cos(B.ang), uy = Math.sin(B.ang); dots(ctx, 0, 14, 208, fy, (u, v, i, j) => { const d = (u - B.x) * ux + (v - B.y) * uy, c = Math.abs(-(u - B.x) * uy + (v - B.y) * ux), w = 1.6 + d * 0.075; if (d < 2 || c > w) return null; const q = (1 - c / w) * 0.8 + 0.2, z = q * (1 - d / 330); return ['#fff2c8', Math.round((z + ((i + j) % 2) * 0.05) * 9) / 9]; }); }
      if (e.glowStacks) fire(ctx, X + 100, Y + 4, 10, 0.75);
      if (e.charging) dots(ctx, near(X + 114), near(Y + 17), near(X + 136), near(Y + 29), (u, v) => { const d = (u - X - 115) / 17, c = Math.abs(v - Y - 23) / (2.6 * (1 - d) + noise(u * 1.3, v * 1.6) * 0.9); return d < 0 || c > 1 || d > 1 ? null : c + d * 0.8 < 0.55 ? '#fffbe0' : c + d < 0.95 ? '#ffc866' : c + d < 1.35 ? '#ff8a30' : '#d8481c'; });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, X - 12, Y - 12, img.width / K, img.height / K);
      if (e.overheat) for (const [hx, hy] of HOLES) fire(ctx, X + hx, Y + hy, 5, 1.15);
      // flames licking out of its holes (and of its stacks while they're hot)
      const lick = (cx, cy, h, w, sd) => dots(ctx, near(cx - w - 1), near(cy - h - 1), near(cx + w + 2), near(cy + 0.5), (u, v) => { const d = (cy - v) / h, c = Math.abs(u - cx - d * d * 1.6 - (noise(sd, v * 0.9) - 0.5) * 1.6 * d) / (w * (1 - d) * (0.65 + noise(u * 1.1 + sd, v * 0.7) * 0.7)); return d < 0 || d > 1 || c > 1 ? null : c + d * 0.7 < 0.5 ? '#fff3c4' : c + d * 0.7 < 0.95 ? '#ffbe58' : c + d * 0.6 < 1.25 ? '#f2782a' : '#b03a18'; });
      if (e.phase >= 2 && !e.overheat) HOLES.slice(0, e.phase === 2 ? 3 : 7).forEach(([hx, hy], i) => lick(X + hx, Y + hy + 0.6, e.phase === 2 ? 3.6 : 5.2, 1.7, i * 5.3));
      if (e.glowStacks) { lick(X + 97.5, Y + 5, 6, 1.9, 3); lick(X + 102, Y + 4, 7, 2, 11); }
      if (e.coreOpen) fire(ctx, X + 13, Y + 20, 5.5, 0.8);
      if (e.glowStacks) ring(ctx, X + 100, Y + 5, 7.5);
      if (e.searchOpen) ring(ctx, X + 59, Y + 9.5, 5.6);
      if (e.coreOpen && e.blades.some((B) => B.hp <= 0)) ring(ctx, X + 13, Y + 20, 5.4);
      // the wall of snow it pushes: a breaking wave, its crest curling over
      if (e.wall) dots(ctx, near(X - 24), near(fy - 22), near(X + 14), fy + 0.5, (u, v, i, j) => {
        const h = fy - v, back = X + 7, curl = X - 13 - Math.sin(Math.min(1, h / 15) * Math.PI * 0.95) * -3.2 - (h > 10 ? (h - 10) * 0.9 : 0);
        const top = 15 * Math.min(1, (back + 3 - u) / 9 + 0.15) + noise(u * 0.7, 3) * 3 - 1;
        const wob = (noise(u * 0.8, v * 0.8) - 0.5) * 2.4;
        if (h < top + wob && u > curl + wob && u < back) { const q = (u - curl) / 19 + (15 - h) / 30 + (noise(u * 0.9 + 7, v * 1.3 + (u * 0.5)) - 0.5) * 1.1; return SNOW[Math.max(0, Math.min(3, 3 - Math.floor(q * 3)))]; }
        const f = hash(Math.floor(u * 2), Math.floor(v * 2)); return h > 4 && h < 21 && u < back - 4 && f > 0.945 ? SNOW[3] : null;
      });
      if (e.steamGuide || e.jets) for (const jx of F.steamJets()) {
        const cx = X + jx, top = Y + 15.5;
        dots(ctx, near(cx - 8), 14, near(cx + 8), near(top), (u, v) => {
          const d = top - v, w = Math.min(4.5, 1.8 + d * 0.22) + (noise(u * 0.4 + jx, v * 0.35) - 0.5) * 2.2, c = (u - cx) / w;
          if (Math.abs(c) > 1) return null;
          const q = 0.75 - c * 0.42 - Math.abs(c) * 0.5 + (noise((u + jx) * 0.75, v * 0.16) - 0.5) * 0.75;
          return [q > 0.62 ? '#ffffff' : q > 0.38 ? '#eaf1f5' : q > 0.14 ? '#c6d5e0' : '#9db3c4', Math.abs(c) > 0.82 ? 0.75 : 0.96];
        });
      }
      if (e.aim) wolfAim(ctx, snap, e);
    };
    // A burning cinder: a lump of hot slag with a tail of flame behind it.
    F.FROSTBREAKER_MINIONS.cinder.draw0 = F.FROSTBREAKER_MINIONS.cinder.draw;
    const cinder = (e, ctx, snap, g) => {
      const x0 = snap(e.tx), f = Math.min(1, e.t / (e.up + e.fall)), lit = f > 0.6 && Math.floor(e.t * 12) % 2 === 0;
      for (let y = 19; y < e.gy - 4; y += 5) dots(ctx, near(x0 - 1.5), y, near(x0 + 1.5), y + 2.5, (u, v) => { const w = 1.25 - (v - y) * 0.6, c = Math.abs(u - x0); return c < w ? (lit ? '#ffd27a' : '#e8702c') : c < w + 0.3 ? ['#2a1408', 0.6] : null; });
      ctx.save(); WB.wolfRing(ctx, x0, e.gy, 6 + 4 * (1 - f), 2 + 1.5 * (1 - f), lit); ctx.restore();
      const vx = e.t < e.up ? (e.tx - e.sx) / e.up : 0, vy = e.t < e.up ? (2 * (e.top - e.sy) * (1 - e.t / e.up)) / e.up : e.vy, sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp;
      const cx = e.cx, cy = e.cy;
      dots(ctx, near(cx - 11), near(cy - 11), near(cx + 11), near(cy + 11), (u, v) => {
        const d = -((u - cx) * ux + (v - cy) * uy), c = Math.abs(-(u - cx) * uy + (v - cy) * ux), r = Math.hypot(u - cx, v - cy), lump = 1.9 + (noise(u * 1.9 + e.tx, v * 1.9) - 0.5) * 1.1;
        if (r < lump) return r < lump - 0.45 ? (noise(u * 1.6 + 5, v * 1.6 + e.tx) > 0.52 ? '#ffe9b0' : r < 1 ? '#ffb450' : '#c8441a') : '#2a0e08';
        const w = (2.1 * (1 - d / 10)) * (0.7 + noise(u * 1.2, v * 1.2) * 0.6); return d > 0 && d < 10 && c < w ? (c / w + d / 10 < 0.5 ? '#fff0c0' : c / w + d / 10 < 0.95 ? '#ffb450' : c / w + d / 10 < 1.4 ? '#ee6a22' : '#a83418') : null;
      });
    };
    const WB = await import('/js/wolfbullets.js' + v);
    const wolfAim = (ctx, snap, e) => { const mx = snap(e.x) + 12.6, my = snap(e.y) + 20; WB.wolfAim(ctx, mx + Math.cos(e.aim.ang) * 7.5, my + Math.sin(e.aim.ang) * 7.5, e.aim.ang, !!e.aim.lit); };
    const N = Math.round(o.at * 60);
    for (let i = 0; i < N; i++) { step(o.you); throwing(e, g); if (e.beamA) beam.push(e.beamA.ang); if (e.aim) e.lastAim = Math.atan2(-Math.sin(e.aim.ang), -Math.cos(e.aim.ang)); if (i % 4 === 0) { x.setTransform(S, 0, 0, S, 0, 0); g.draw(x, (q) => Math.round(q * S) / S); } }
    if (o.crop) g.drawHudNew = () => {};
    const out = [], theirs = g.particles, mine = g.fx.blobs;
    for (const nu of o.both ? [0, 1] : [1]) {
      g.particles = nu ? [] : theirs; g.fx.blobs = nu ? mine : [];
      if (nu) { pic = await window.pictureOf(JSON.stringify(key())); img = document.createElement('canvas'); img.width = pic.W; img.height = pic.H; img.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(pic.d), (q) => q.charCodeAt(0)), pic.W, pic.H), 0, 0); T.draw = fresher; F.FROSTBREAKER_MINIONS.cinder.draw = cinder; }
      x.setTransform(S, 0, 0, S, 0, 0); x.imageSmoothingEnabled = false; g.hurtFlash = 0; g.shake = 0; g.toast = null; g.popups.length = 0;
      g.draw(x, (q) => Math.round(q * S) / S);
      if (o.crop) { const [a, b, w, h] = o.crop.map((q) => q * S), t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').drawImage(c, a, b, w, h, 0, 0, w, h); out.push(t.toDataURL()); } else out.push(c.toDataURL());
      T.draw = old;
    }
    return out;
  }, o);
  await p.close();
  return url;
}
const sheet = async (name, w, html) => {
  const q = await b.newPage({ viewport: { width: w, height: 100 } });
  await q.setContent(`<body style="margin:0;background:#0b1020;color:#f3e2c0;font:600 30px sans-serif"><style>div.t{padding:16px 16px 8px}div.s{padding:0 16px 10px;font:400 24px sans-serif;color:#b9c2cc}img{display:block;width:100%}canvas{display:block;width:100%;image-rendering:pixelated}</style>${html}`);
  await q.waitForTimeout(500);
  await q.screenshot({ path: `${dir}/${name}.png`, fullPage: true });
  await q.close();
};
const want = (process.argv[3] || 'before-after,attacks,stages').split(',');
if (want.includes('before-after')) {
  const [t, n] = await scene({ stage: 1, blades: [1, 1], round: ['drill'], at: 0.5, you: [30, 62], both: true });
  await sheet('before-after', 1248, `<div class=t>Today</div><img src="${t}"><div class=t>New</div><img src="${n}">`);
}
if (want.includes('attacks')) {
  const list = [
    ['Drill cannon', 'It turns to follow you. Both front plates are shot off here, so its glowing core is open.', { stage: 1, blades: [0, 0], round: ['drill'], at: 0.7, you: [52, 66], crop: [44, 56, 118, 80] }],
    ['Searchlight guns', 'The lamp sweeps across you and its two guns swing round just behind it.', { stage: 2, round: ['search'], at: 1.42, you: [56, 62], crop: [40, 38, 150, 98] }],
    ['Plough blast', 'The ploughs dig in and throw up snow, then hurl ice.', { stage: 1, blades: [1, 1], round: ['plough'], at: 0.7, you: [36, 84], crop: [30, 72, 120, 64] }],
    ['Cinder rain', 'The stacks glow red hot, and that is when you can hit them.', { stage: 2, round: ['cinders'], at: 1.55, you: [44, 70], crop: [14, 14, 194, 122] }],
    ['Ram charge', 'Engines at full power, pushing a wall of snow. Fly over it.', { stage: 2, round: ['ram'], at: 1.35, you: [30, 66], crop: [14, 56, 180, 80] }],
    ['Full steam', 'Steam blasts out of a valve on top of each side engine.', { stage: 3, round: ['steam'], at: 1.6, you: [74, 70], crop: [66, 32, 142, 104] }],
    ['Overheated', 'After the steam, every hole in its hull glows. Hit any of them.', { stage: 3, round: ['steam'], at: 3.0, you: [62, 104], crop: [56, 80, 152, 56] }],
  ];
  let h = '';
  for (const [t, s, o] of list) { const u = await scene(o); h += `<div class=t>${t}</div><div class=s>${s}</div><img src="${u[0]}">`; }
  await sheet('attacks', 1000, h);
}
if (want.includes('stages')) {
  const ps = [['Stage 1', 'Whole, with two armour plates guarding the cannon', { stage: 1 }], ['Stage 2', 'Nose armour blown off, pipes and ribs showing, first fires', { stage: 2 }], ['Stage 3', 'Mast down, side plates torn away, lights out, burning', { stage: 3 }]].map(([t, s, o]) => [t, s, picture(JSON.stringify(o))]);
  await sheet('stages', 1300, ps.map(([t, s, p], i) => `<div class=t>${t}</div><div class=s>${s}</div><canvas id=c${i} width=${p.W} height=${46 * 4} data-d="${p.d}"></canvas>`).join('') + `<script>document.querySelectorAll('canvas').forEach(c=>{const W=c.width,x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,c.height);g.addColorStop(0,'#8195a0');g.addColorStop(1,'#b9c5ca');const m=document.createElement('canvas');m.width=W;m.height=240;m.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(c.dataset.d),q=>q.charCodeAt(0)),W,240),0,0);x.fillStyle=g;x.fillRect(0,0,W,c.height);x.fillStyle='#e9eff2';x.fillRect(0,c.height-14,W,20);x.drawImage(m,0,-40);});</script>`);
}
await b.close();
server.close();
