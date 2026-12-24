// Two versions of the game in ONE browser, taking turns 20 frames at a time
// through the Glacier Warden's whole fight (same dice, painting included):
// the only live timing that can be trusted on a shared computer, whose speed
// wanders by a fifth from one run to the next.
//   git archive <old commit> | tar x -C <old folder>
//   node tools/look/duel.mjs <old folder> <this folder>      (about a minute)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const roots = process.argv.slice(2, 4); const b = await chromium.launch(); const pages = [], servers = [];
for (const root of roots) { process.chdir(root); const { serve } = await import(root + '/tools/serve.mjs'); const { server, base } = await serve(); servers.push(server); const p = await b.newPage({ viewport: { width: 915, height: 412 } }); p.on('pageerror', (e) => console.log('ERR', e.stack)); await p.goto(base + `?level=3&start=boss&look=4`); await p.waitForTimeout(900);
  await p.evaluate(async () => { const v = new URL(document.querySelector('script[type=module]').src).search; const T = (await import('/js/enemies.js' + v)).ENEMY_TYPES.glacierWarden; const { useDetail } = await import('/js/detail.js' + v); const E = window.__ember; E.frozen = true; E.play(); const g = E.game; let s = 7;
    g.rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const Z = 7.5; const cv = Object.assign(document.createElement('canvas'), { width: 208 * Z, height: 144 * Z }); const c = useDetail(cv.getContext('2d', { alpha: false })); const snap = (m) => Math.round(m * Z) / Z; let i = 0, f = 0, nextStage = 1500;
    const go = () => { i++; const w = g.boss, pl = g.player; pl.invuln = 1; g.health = 5; if (w && w.mode === 'fight') { f++; w.hp = Math.max(w.hp, w.phase === 1 ? 200 : w.phase === 2 ? 120 : 40); if (f % nextStage === 0 && w.phase < 3) { w.hp = w.phase === 1 ? 160 : 80; T.onHit(w, g, w.x, w.y); } } const want = w ? w.y + 34 + Math.sin(i / 90) * 14 - 5 : 66; g.update(1 / 60, { dx: 0, dy: Math.sign(Math.round((want - pl.y) / 2)), fire: true, special: false, tap: false }); };
    window.bite = (n) => { const w = g.boss; const tag = w ? w.mode + ' ' + w.phase : 'before'; let worst = 0; const t0 = performance.now(); for (let k = 0; k < n; k++) { go(); go(); c.setTransform(Z, 0, 0, Z, 0, 0); c.imageSmoothingEnabled = false; const t = performance.now(); g.draw(c, snap); c.getImageData(0, 0, 1, 1); const q = performance.now() - t; if (k && q > worst) worst = q; } return [tag, performance.now() - t0, worst]; }; }); pages.push(p); }
const sum = {}; const t0 = Date.now(); let n = 0; while (Date.now() - t0 < 55000 && n < 260) { const r = []; for (const k of n % 2 ? [1, 0] : [0, 1]) r[k] = await pages[k].evaluate(() => window.bite(20)); n++; const S = sum[r[0][0]] ||= { a: [], b: [], wa: [], wb: [] }; S.a.push(r[0][1] / 20); S.b.push(r[1][1] / 20); S.wa.push(r[0][2]); S.wb.push(r[1][2]); }
const avg = (l) => l.reduce((x, y) => x + y, 0) / l.length; const all = { a: [], b: [], wa: [], wb: [] }; for (const S of Object.values(sum)) for (const k in S) all[k].push(...S[k]); sum.ALL = all;
for (const [k, S] of Object.entries(sum)) console.log(k.padEnd(14), 'bites', String(S.a.length).padStart(3), ' old', avg(S.a).toFixed(2), ' new', avg(S.b).toFixed(2), 'ms a frame  ', ((avg(S.b) / avg(S.a) - 1) * 100).toFixed(0) + '%', ' slowest: old', Math.max(...S.wa).toFixed(1), 'new', Math.max(...S.wb).toFixed(1));
await b.close(); servers.forEach((s) => s.close());
