// Frostbreaker as it's really drawn (new look), from the real fight:
//   node tools/look/frostbreaker-sheet.mjs <out.png> [scene ...]
// each scene a row of moments; LOOK=1 draws today's instead. Scenes: arrive,
// torpedo, escort, broadside, hunt, fans, drill, volley, search, plough, cinders, ram, steam, break2, break3, death.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const LIST = {
  arrive: { from: 'start', at: [1.2, 2.4, 2.9, 3.6] },
  drill: { stage: 1, blades: [6, 6], round: ['drill'], at: [0.25, 0.8, 1.0, 1.5], you: [30, 50] },
  volley: { stage: 3, round: ['drill', 'plough'], at: [0.5, 0.75, 1.3, 1.7], you: [40, 116] },
  search: { stage: 2, round: ['search'], at: [0.3, 0.9, 1.6, 2.3], you: [50, 60] },
  plough: { stage: 1, blades: [0, 6], round: ['plough'], at: [0.3, 0.55, 0.7, 1.0], you: [30, 80] },
  cinders: { stage: 2, round: ['cinders'], at: [0.6, 1.2, 1.8, 2.5], you: [50, 70] },
  ram: { stage: 2, round: ['ram'], at: [0.8, 1.3, 1.7, 2.2], you: [50, 40] },
  torpedo: { stage: 1, blades: [6, 6], round: ['torpedo'], at: [0.45, 0.9, 1.7, 2.35, 2.6], you: [30, 60] },
  escort: { stage: 2, round: ['escort'], at: [0.3, 0.95, 1.6, 2.2, 3.4], you: [24, 70] },
  broadside: { stage: 3, round: ['broadside'], at: [0.3, 1.2, 1.75, 2.05, 2.7], you: [30, 64] },
  hunt: { stage: 2, round: ['search'], at: [0.5, 1.4, 1.9, 2.6], you: [40, 60] },
  fans: { stage: 1, blades: [6, 6], round: ['plough'], at: [0.5, 0.9, 1.3, 1.75, 2.3], you: [30, 60] },
  steam: { stage: 3, round: ['steam'], at: [0.5, 1.3, 2.4, 3.6], you: [40, 60] },
  break2: { stage: 1, blades: [6, 6], hit: 0.6, at: [0.05, 0.25, 0.5, 1.0], you: [40, 60] },
  break3: { stage: 2, hit: 0.3, at: [0.05, 0.25, 0.5, 1.0], you: [40, 60] },
  death: { stage: 3, hit: 0, at: [0.5, 2.1, 3.3, 4.6], you: [30, 60] },
};
const [out, ...want] = process.argv.slice(2);
const { server, base } = await serve();
const b = await chromium.launch();
const rows = [];
const names = want.length ? want : Object.keys(LIST);
await Promise.all([0, 1, 2].map(async (n) => {
  for (let q = n; q < names.length; q += 3) {
    const p = await b.newPage({ viewport: { width: 915, height: 412 } });
    p.on('pageerror', (e) => console.log('ERR', names[q], e.stack));
    await p.goto(base + `?level=4&look=${process.env.LOOK || 4}&start=boss`);
    await p.waitForTimeout(700);
    rows[q] = await p.evaluate(async (o) => {
      window.__ember.frozen = true;
      window.__ember.play();
      window.requestAnimationFrame = () => 0;
      const v = new URL(document.querySelector('script[type=module]').src).search;
      const { useDetail } = await import('/js/detail.js' + v);
      const g = window.__ember.game, S = 7.5;
      let s = 5, m = 9;
      g.rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      Math.random = () => { m = (m * 1664525 + 1013904223) >>> 0; return m / 4294967296; };
      const c = document.createElement('canvas');
      c.width = 208 * S; c.height = 144 * S;
      const x = useDetail(c.getContext('2d', { alpha: false }));
      const pics = [];
      const draw = () => { x.setTransform(S, 0, 0, S, 0, 0); x.imageSmoothingEnabled = false; g.hurtFlash = 0; g.draw(x, (q) => Math.round(q * S) / S); };
      const step = (put = [24, 60]) => { g.player.invuln = 0.001; g.health = 5; g.lives = 3; if (put) { g.player.x = put[0]; g.player.y = put[1]; } g.update(1 / 60, { dx: 0, dy: 0, fire: false, special: false, tap: false }); draw(); };
      const T = o.at.map((a) => Math.round(a * 60));
      const boss = () => g.enemies.find((e) => e.type === 'frostbreaker');
      let e;
      for (let i = 0; i < 900 && !(e = boss()); i++) step();
      if (o.from !== 'start') {
        for (let i = 0; i < 900 && e.mode !== 'fight'; i++) step(o.you);
        e.phase = o.stage;
        e.blades.forEach((B, k) => { B.hp = o.blades ? o.blades[k] : 0; });
        e.round = null;
        for (let i = 0; i < 30; i++) { e.idle = 9; step(o.you); }
        e.x = o.x ?? 86; e.vx = 0; e.dest = undefined;
        if (o.round) e.round = o.round.map((name, i) => ({ name, t: 0, wait: i, done: false }));
        else { e.hp = Math.max(1, e.maxHp * (o.hit + 0.001)); e.searchOpen = true; if (o.hit) e.T.onHit(e, g, e.x + 20, e.y + 20); else { e.hp = 1; g.damage(e, 5, e.x + 20, e.y + 20); } }
      }
      for (let i = 1; i <= T[T.length - 1]; i++) { step(o.you); if (T.includes(i)) { const t = document.createElement('canvas'); t.width = 1040; t.height = 720; const q = t.getContext('2d'); q.drawImage(c, 0, 0, 1040, 720); pics.push(t.toDataURL('image/jpeg', 0.9)); } }
      return pics;
    }, LIST[names[q]]);
    await p.close();
  }
}));
const W = +(process.env.W || 1900);
const q = await b.newPage({ viewport: { width: W, height: 100 } });
await q.setContent(`<body style="margin:0;background:#0b1020;color:#f3e2c0;font:600 22px sans-serif">${rows.map((r, i) => `<div style="padding:4px 8px">${names[i]}</div><div style="display:flex;gap:4px">${r.map((u) => `<img style="width:${100 / r.length}%" src="${u}">`).join('')}</div>`).join('')}`);
await q.waitForTimeout(400);
await q.screenshot({ path: out, fullPage: true });
await b.close();
server.close();
