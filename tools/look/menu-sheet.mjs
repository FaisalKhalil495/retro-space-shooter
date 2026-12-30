// Every menu screen as the game really draws it, on a phone-shaped screen, in
// one picture.  node tools/look/menu-sheet.mjs <out.png> [width height safe look]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const [out, w = 915, h = 412, safe = 0, look = 4] = process.argv.slice(2);
const { server, base } = await serve();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => console.log('ERR', e.stack));
await p.addInitScript(() => localStorage.setItem('emberDrift.save.v1', JSON.stringify({
  reached: 3, cleared: 2, lastName: 'NOVA',
  scores: [['ACE', 184200, 4], ['NOVA', 121050, 3], ['BRAMBLES', 90400, 3], ['RIO', 64350, 2], ['NOVA', 31900, 1]].map(([name, score, level]) => ({ name, score, level })),
})));
await p.goto(base + `?look=${look}&level=2&safe=${safe}`);
await p.waitForTimeout(1200);
const shots = [];
const shot = async (name, wait = 250) => { await p.waitForTimeout(wait + 350); shots.push([name, (await p.screenshot()).toString('base64')]); };
const open = (s, info) => p.evaluate(([s, info]) => window.__ember.menu.open(s, info), [s, info]);
await shot('test start');
for (const s of ['title', 'levels', 'scores', 'options', 'help']) { await open(s); await shot(s); }
await open('scores', { place: 2 });
await shot('scores: just saved', 400);
await p.evaluate(() => { const m = window.__ember.menu; m.open('levels'); m.pressed = 'lv2'; });
await shot('levels: a finger on level 2');
await p.evaluate(() => window.__ember.play());
await p.waitForTimeout(3500);
await p.evaluate(() => window.dispatchEvent(new Event('blur')));
await shot('pause');
await open('options');
await shot('options from pause');
await open('gameover', { level: 2, score: 64350, quip: 'THE MOON KEEPS ITS DEAD', newBest: true, boss: true, place: -1 });
await shot('game over, a high score', 1200);
await open('entry', { after: 'gameover' });
await shot('entry');
await open('gameover', { newBest: false, place: 3 });
await shot('game over, saved');
const q = await b.newPage({ viewport: { width: 1900, height: 100 } });
await q.setContent(`<body style="margin:0;padding:10px;background:#05070e;color:#f3e2c0;font:600 22px sans-serif;display:grid;grid-template-columns:1fr 1fr;gap:10px">${shots.map(([n, u]) => `<div>${n}<img style="width:100%;display:block" src="data:image/png;base64,${u}"></div>`).join('')}`);
await q.waitForTimeout(500);
await q.screenshot({ path: out, fullPage: true });
await b.close();
server.close();
