// The graphics chip reset in the middle of a boss fight (its process is
// killed), in a browser that really uses one: what the owner's phone did in
// v0.56.0. Saves a picture from before (-0.png) and from 4 seconds after.
//   xvfb-run -a node tools/look/gpu-reset.mjs <folder> <out.png> [start]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const root = process.argv[2]; process.chdir(root); const { serve } = await import(root + '/tools/serve.mjs'); const { server, base } = await serve();
const b = await chromium.launch({ headless: false, executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-gpu-sandbox', '--use-gl=angle', '--use-angle=vulkan', '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--disable-vulkan-surface', '--override-use-software-gl-for-tests', '--window-size=1000,560'] });
const ctx = await b.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }); const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.stack)); p.on('console', (m) => /LOST|REST/.test(m.text()) && console.log(m.text()));
await p.addInitScript(() => { window.__all = []; const c = document.createElement.bind(document); document.createElement = (t, ...a) => { const e = c(t, ...a); if (t === 'canvas') { window.__all.push(new WeakRef(e)); e.addEventListener('contextlost', () => (window.__lost = (window.__lost || 0) + 1)); e.addEventListener('contextrestored', () => (window.__rest = (window.__rest || 0) + 1)); } return e; }; });
await p.goto(base + `?level=3&start=${process.argv[4] || 'boss'}&look=4`); await p.waitForTimeout(1000);
await p.evaluate(() => { window.__ember.play(); const g = window.__ember.game; const u = g.update.bind(g); g.update = (dt, i) => { g.player.invuln = 1; g.health = 5; return u(dt, { ...i, fire: true }); }; });
await p.waitForTimeout(11000);
console.log(await p.evaluate(() => { const l = window.__all.map((r) => r.deref()).filter(Boolean); const mb = (f) => Math.round(l.filter(f).reduce((a, c) => a + c.width * c.height * 4, 0) / 1e6); const B = (c) => c.width * c.height > 16512; return `canvases ${l.length}, ${mb(() => 1)} MB; big ones ${l.filter(B).length}, ${mb(B)} MB`; }));
await p.screenshot({ path: process.argv[3].replace('.png', '-0.png') });
const cdp = await b.newBrowserCDPSession(); await cdp.send('Browser.crashGpuProcess').catch((e) => console.log(String(e))); await p.waitForTimeout(4000);
console.log(await p.evaluate(() => `lost ${window.__lost} restored ${window.__rest} time ${window.__ember.game.time.toFixed(1)}`)); await p.screenshot({ path: process.argv[3] }); await b.close(); server.close();
