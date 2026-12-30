// The whole cast in one picture: node tools/look/cast-sheet.mjs <faces folder (size 40)> <out.png>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [dir, out] = process.argv.slice(2);
const pic = (n) => 'data:image/png;base64,' + fs.readFileSync(`${dir}/${n}-calm-40.png`).toString('base64');
const US = [['drift', 'Jonah Pike, "Drift"', 'You. The one who came back'], ['magpie', 'Dagny, "Magpie"', 'Your wingmate. Blames you'], ['stroud', 'Captain Stroud', 'In command. Hiding something'], ['pell', 'Oskar Pell', 'Mechanic. Sends your cargo pods'], ['minnow', 'Zuri, "Minnow"', 'Radio, 19. Never sleeps']];
const THEM = [['crane', 'Anselm Crane', 'The Voice. Always polite'], ['grice', 'Grice', 'Pirate king of Rust Moon'], ['teague', 'Teague', 'Foreman of Frostring'], ['holt', 'General Holt', 'The Iron Wolves. Used to be ours'], ['overseer', 'The Overseer', 'Runs the Ember Mines'], ['bram', 'Bram, the Scrap King', "Magpie's lost brother"]];
const row = (l, cls) => `<div class="r ${cls}">${l.map(([n, a, t]) => `<div class="c"><div class="p"><img src="${pic(n)}"></div><b>${a}</b><span>${t}</span></div>`).join('')}</div>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1000, height: 100 }, deviceScaleFactor: 2 });
await p.setContent(`<style>body{margin:0;padding:22px;background:#090c18;color:#f3e6c8;font:15px/1.3 sans-serif}h2{margin:4px 0 12px;font-size:22px;color:#f2cf8a}h2.t{color:#ff9a78;margin-top:22px}
.r{display:grid;gap:14px}.us{grid-template-columns:repeat(5,1fr)}.them{grid-template-columns:repeat(6,1fr);gap:12px}.p{border:2px solid #b98a48;border-radius:8px;overflow:hidden;background:linear-gradient(#2f3e62,#121829);aspect-ratio:1}.them .p{border-color:#a8483a;background:linear-gradient(#4c2432,#1c0f19)}
img{width:100%;height:100%;display:block;image-rendering:pixelated}.us img{transform:scaleX(-1)}b{display:block;margin-top:8px;font-size:16px}.them b{font-size:14.5px}span{color:#a9b4d0;font-size:13.5px}.them span{font-size:12.5px}</style>
<h2>Our side</h2>${row(US, 'us')}<h2 class="t">The other side</h2>${row(THEM, 'them')}`);
await p.waitForTimeout(400);
await p.screenshot({ path: out, fullPage: true });
await b.close();
