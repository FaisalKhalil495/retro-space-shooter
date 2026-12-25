// A whole boss fight (LEVEL=2, the Siege Crawler, or LEVEL=3, the Glacier
// Warden), frame by frame: where its slow moments are.
// The game is stepped by hand (60 frames a second, seeded dice, an autopilot
// that never dies and shoots the open core), drawn at a big phone's size.
//   count: drawing calls, screens' worth of paint and of added light, and
//          every picture or sound buffer made on the spot. The same every run.
//   time:  milliseconds spent updating, drawing and painting (every EVERY-th
//          frame drawn). These wander, so compare old and new run in turns.
// node tools/look/boss-work.mjs count|time [look] [seed]   (EVERY=4, TOP=12)
// FROM=60 SECS=45 LEVEL=2: a stretch of the level itself instead of the boss
// (reported in slices of 10 seconds), with a bomb every 15 seconds.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const mode = process.argv[2] === 'time' ? 'time' : 'count';
const lk = process.argv[3] || '4';
const seed = +(process.argv[4] || 7);
const every = mode === 'time' ? +(process.env.EVERY || 4) : 1;
const from = process.env.FROM;
const secs = +(process.env.SECS || 45);
const b = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const ctx = await b.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await ctx.addInitScript(() => {
  let q = 5; Math.random = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
});
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('ERR', e.stack));
if (process.env.EFFECTS === 'low') await page.addInitScript(() => localStorage.setItem('emberDrift.save.v1', JSON.stringify({ settings: { effects: 'low' } })));
await page.goto(base + `?level=${process.env.LEVEL || 2}&start=${from ?? 'boss'}&look=${lk}`);
await page.waitForTimeout(500);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +(process.env.RATE || 1) });
const r = await page.evaluate(async ({ seed, count, every, from, secs }) => {
  window.__ember.frozen = true;
  window.__ember.play();
  window.requestAnimationFrame = () => 0; // (the live screen stops: two screen sizes at once would repaint the background's copies)
  await new Promise((d) => setTimeout(d, 200));
  const g = window.__ember.game;
  let gs = seed;
  g.rand = () => { gs = (gs * 1664525 + 1013904223) >>> 0; return gs / 4294967296; };
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { useDetail } = await import('/js/detail.js' + v);
  const S = 7.5;
  const cv = document.createElement('canvas');
  cv.width = 208 * S; cv.height = 144 * S;
  const c = useDetail(cv.getContext('2d', { alpha: false }));
  const W = { calls: 0, px: 0, light: 0, made: 0, up: 0, snd: 0, buf: 0 };
  const made = {};
  const make = document.createElement.bind(document);
  let mark = '';
  const noteMade = () => {
    W.made++;
    const at = (new Error().stack.split('\n').slice(3).map((l) => (l.match(/at (\S+) .*\/(\w+\.js)/) || []).slice(1).join('@')).filter((q) => q && !/newPicture/.test(q)).slice(0, 4)).join(' < ');
    (made[at] = made[at] || { n: 0, first: mark }).n++;
  };
  document.createElement = (t, ...a) => { if (t === 'canvas') noteMade(); return make(t, ...a); };
  const { pictureWatch } = await import('/js/picture.js' + v).catch(() => ({})); // (painted pictures, since v0.56.1)
  if (pictureWatch) pictureWatch.made = noteMade;
  const seen = new WeakSet();
  let sa = 1;
  const area = (x, y, w, h) => { // (only the part on the screen)
    const m = c.getTransform();
    if (m.b || m.c) return Math.abs(w * h * (m.a * m.d - m.b * m.c));
    const x0 = m.a * x + m.e, x1 = m.a * (x + w) + m.e, y0 = m.d * y + m.f, y1 = m.d * (y + h) + m.f;
    return Math.max(0, Math.min(cv.width, Math.max(x0, x1)) - Math.max(0, Math.min(x0, x1))) * Math.max(0, Math.min(cv.height, Math.max(y0, y1)) - Math.max(0, Math.min(y0, y1)));
  };
  const who = {}; // (a sample of frames: which code asked for each call)
  let sample = false;
  const note = (px, light) => {
    if (!sample) return;
    const at = new Error().stack.split('\n').slice(3).map((l) => (l.match(/at (?:Object\.|Array\.)?(\S+) .*\/(\w+\.js)/) || []).slice(1).join('@')).filter((q) => q && !/^(put|fillDisc|line|strut|rect|mid|Array\S*|fillCrisp)@/.test(q))[0] || '?';
    const q = (who[at] = who[at] || { calls: 0, px: 0, light: 0 });
    q.calls++; q.px += px; q.light += light;
  };
  if (count) {
  const di = c.drawImage;
  c.drawImage = function (img, ...a) {
    W.calls++;
    const px = a.length >= 8 ? area(a[4], a[5], a[6], a[7]) : a.length >= 4 ? area(...a) : area(a[0], a[1], img.width, img.height);
    const lit = this.globalCompositeOperation === 'lighter';
    if (lit) W.light += px; else W.px += px;
    note(lit ? 0 : px, lit ? px : 0);
    const src = img.hi || img;
    if (!seen.has(src)) { seen.add(src); W.up += src.width * src.height; }
    return di.call(this, img, ...a);
  };
  for (const name of ['fill', 'stroke', 'fillRect']) {
    const f = c[name];
    c[name] = function (...a) { W.calls++; const px = name === 'fillRect' ? area(...a) : 0; W.px += px; note(px, 0); return f.apply(this, a); };
  }
  // sound: every node and buffer made
  const AP = (window.BaseAudioContext || AudioContext).prototype;
  for (const n of ['createOscillator', 'createBufferSource', 'createGain', 'createBiquadFilter', 'createBuffer', 'createWaveShaper']) { const f = AP[n]; AP[n] = function (...a) { W.snd++; if (n === 'createBuffer') W.buf += a[1]; return f.apply(this, a); }; }
  }
  const F = [];
  const p = g.player;
  let after = 0;
  for (let i = 0; i < 60 * (from === undefined ? 240 : secs); i++) {
    const e = g.boss;
    const a = e && e.attack;
    const what = from !== undefined ? `${String(+from + Math.floor(i / 600) * 10).padStart(3)}s on` : !e ? (F.length && after ? 'after' : 'before') : e.mode !== 'fight' ? e.mode : a ? (a.parts && a.name === 'pair' ? a.parts.map((q) => q.name).join('+') : a.name) : 'rest';
    mark = `${(i / 60).toFixed(1)}s s${e ? e.phase : 0} ${what}`;
    p.invuln = 1; g.health = 5;
    // lines up with the open core, otherwise moves up and down
    const aim = e && e.T.aimPoint ? e.T.aimPoint(e) : null;
    let want = aim && (e.hatch === undefined || e.hatch > 0.3) ? aim.y + (e.hatch === undefined ? Math.sin(i / 40) * 6 : 0) : 60 + Math.sin(i / 50) * 40;
    if (from !== undefined) { // (the level: at whatever is nearest)
      const n = g.enemies.filter((q) => !q.dead && q.x < 205 && q.x > p.x + 20).sort((x, y) => x.x - y.x)[0];
      want = n ? n.y + n.h / 2 : p.y + 6;
      if (i % 900 === 600) g.special = { kind: 'bomb', ammo: 3 };
    }
    const input = { dx: p.x > 40 ? -1 : p.x < 26 ? 1 : 0, dy: Math.sign(Math.round((want - (p.y + 6)) / 2)), fire: true, special: from === undefined ? i % 900 === 899 : i % 900 === 602, tap: false };
    const w0 = { ...W };
    const m0 = performance.memory.usedJSHeapSize;
    const t0 = performance.now();
    const held = g.update(1 / 120, input); g.update(1 / 120, { ...input, special: false });
    const t1 = performance.now();
    if (i % every) continue;
    c.setTransform(S, 0, 0, S, 0, 0);
    c.imageSmoothingEnabled = false;
    sample = count && i % 20 === 0;
    if (count) { c.save(); c.beginPath(); c.rect(0, 0, 0, 0); c.clip(); } // (counted, not painted: quick)
    g.draw(c, (n) => Math.round(n * S) / S);
    const t2 = performance.now();
    if (count) c.restore(); else c.getImageData(0, 0, 1, 1); // (make the painting itself happen now)
    const t3 = performance.now();
    const m1 = performance.memory.usedJSHeapSize;
    F.push({ t: i / 60, ph: e ? e.phase : 0, what, up: t1 - t0, js: t2 - t1, paint: t3 - t2, calls: W.calls - w0.calls, px: W.px - w0.px, light: W.light - w0.light, made: W.made - w0.made, tex: W.up - w0.up, snd: W.snd - w0.snd, buf: W.buf - w0.buf, mem: Math.max(0, m1 - m0), held: held ? 1 : 0 });
    if (!e && F.some((f) => f.what === 'dying')) { after++; if (after > 60) break; }
    if (i % 240 === 0) await new Promise((d) => setTimeout(d));
  }
  return { F, made, who };
}, { seed, count: mode === 'count', every, from, secs });
const { F, made, who } = r;
const scr = 208 * 7.5 * 144 * 7.5;
const avg = (l, k) => l.reduce((a, f) => a + f[k], 0) / l.length;
const max = (l, k) => Math.max(...l.map((f) => f[k]));
const groups = {};
for (const f of F) (groups[`${f.ph} ${f.what}`] = groups[`${f.ph} ${f.what}`] || []).push(f);
const pad = (s, n) => String(s).padStart(n);
const all = (f) => f.up + f.js + f.paint;
const cols = mode === 'time'
  ? [['update', (l) => avg(l, 'up').toFixed(2)], ['draw', (l) => avg(l, 'js').toFixed(2)], ['paint', (l) => avg(l, 'paint').toFixed(2)], ['worst', (l) => Math.max(...l.map(all)).toFixed(0)], ['MB/s', (l) => ((avg(l, 'mem') * 60) / 1e6).toFixed(1)]]
  : [['calls', (l) => Math.round(avg(l, 'calls'))], ['most', (l) => max(l, 'calls')], ['paint', (l) => (avg(l, 'px') / scr).toFixed(2)], ['most', (l) => (max(l, 'px') / scr).toFixed(2)], ['light', (l) => (avg(l, 'light') / scr).toFixed(2)], ['most', (l) => (max(l, 'light') / scr).toFixed(2)], ['made', (l) => l.reduce((a, f) => a + f.made, 0)], ['newMpx', (l) => (l.reduce((a, f) => a + f.tex, 0) / 1e6).toFixed(2)], ['sounds', (l) => l.reduce((a, f) => a + f.snd, 0)]];
const line = (name, l) => console.log(name.padEnd(24), pad(l.length, 6), ...cols.map(([, f]) => pad(f(l), 7)));
console.log('stage, moment'.padEnd(24), 'frames', ...cols.map(([n]) => pad(n, 7)));
for (const k of Object.keys(groups).sort()) line(k, groups[k]);
line('ALL', F);
const top = +(process.env.TOP || 12);
const show = (f) => `  ${f.t.toFixed(2)}s stage ${f.ph} ${f.what}: ` + (mode === 'time' ? `update ${f.up.toFixed(1)} draw ${f.js.toFixed(1)} paint ${f.paint.toFixed(1)} ms` : `${f.calls} calls, paint ${(f.px / scr).toFixed(2)}, light ${(f.light / scr).toFixed(2)}, made ${f.made}, new ${(f.tex / 1e6).toFixed(2)} Mpx, sound parts ${f.snd}, sound buffers ${(f.buf / 1000).toFixed(0)}k`);
if (mode === 'time') { console.log('\nslowest frames:'); for (const f of [...F].sort((a, c) => all(c) - all(a)).slice(0, top)) console.log(show(f)); } else {
  for (const [n, k] of [['most new pictures', 'tex'], ['most calls', 'calls'], ['most light', 'light']]) { console.log(`\n${n}:`); for (const f of F.filter((q) => q.what !== 'before').sort((a, c) => c[k] - a[k]).slice(0, top / 2)) console.log(show(f)); }
  const n = Math.ceil(F.length / 20);
  console.log('\nwho draws (a frame, on average):      calls   paint   light');
  for (const [k, q] of Object.entries(who).sort((a, c) => c[1].calls - a[1].calls).slice(0, 32)) console.log(`  ${k.padEnd(34)} ${pad((q.calls / n).toFixed(1), 7)} ${pad((q.px / n / scr).toFixed(3), 7)} ${pad((q.light / n / scr).toFixed(3), 7)}`);
  console.log(`\nframes held by a big blast's pause: ${F.filter((f) => f.held).map((f) => f.t.toFixed(2)).join(' ')}`);
  console.log('\npictures made on the spot (first at):');
  for (const [k, m] of Object.entries(made).sort((a, c) => c[1].n - a[1].n).slice(0, 25)) console.log(`  ${m.n} x  [${m.first}]  ${k}`);
}
await b.close();
server.close();
