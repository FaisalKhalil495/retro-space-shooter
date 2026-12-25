// The game in a browser that really draws through a graphics chip (a simulated
// one), as a phone's does; the other tests' browser draws without one, which
// hides both kinds of trouble below. Needs a pretend screen: run it with
//   xvfb-run -a node tools/look/gpu-live.mjs <folder> <level> <start> <secs>
// Reports frame times and how many pictures were sent to the chip (each
// should go once: hundreds a second means they're being sent every frame).
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [,, root, lv, start, secs] = process.argv; process.chdir(root); const { serve } = await import(root + '/tools/serve.mjs'); const { server, base } = await serve();
const b = await chromium.launch({ headless: false, executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-gpu-sandbox', '--use-gl=angle', '--use-angle=vulkan', '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--disable-vulkan-surface', '--override-use-software-gl-for-tests', '--window-size=1000,560'] });
const ctx = await b.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.stack));
await p.goto(base + `?level=${lv}&start=${start}&look=4`); await p.waitForTimeout(1000);
await p.evaluate(() => { let s = 7; const g0 = window.__ember; g0.play(); const g = g0.game; g.rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const u = g.update.bind(g); g.update = (dt, i) => { g.player.invuln = 1; g.health = 5; return u(dt, { ...i, fire: true }); }; });
await p.waitForTimeout(start === 'boss' ? 9000 : 3000);
await b.startTracing(p, { categories: ['cc', 'gpu', 'skia', 'viz', 'blink'] });
const T = await p.evaluate((ms) => new Promise((d) => { const t = []; const t0 = performance.now(); let l = t0; const f = (n) => { t.push(n - l); l = n; n - t0 < ms ? requestAnimationFrame(f) : d(t); }; requestAnimationFrame(f); }), secs * 1000);
const tr = JSON.parse((await b.stopTracing()).toString()); const c = {}; for (const e of tr.traceEvents) if (/upload|Decode|TransferCache|ImageCreate|WritePixels/i.test(e.name)) { const q = (c[e.name] ||= [0, 0]); q[0]++; q[1] += (e.dur || 0) / 1000; }
T.sort((a, z) => a - z); console.log(root.split('/').pop().slice(0, 6), lv, start, `${T.length} frames in ${secs}s, median ${T[T.length >> 1].toFixed(0)} p95 ${T[Math.floor(T.length * 0.95)].toFixed(0)} worst ${T.at(-1).toFixed(0)}`, Object.entries(c).map(([k, v]) => `${k} ${v[0]}x ${v[1].toFixed(0)}ms`).join(', '));
await b.close(); server.close();
