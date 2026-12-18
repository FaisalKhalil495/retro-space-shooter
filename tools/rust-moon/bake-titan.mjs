// Bakes the Mesa Titan as we drew it (take A, "the Brute": tools/rust-moon/
// titan-pixel.js) into the game: js/stalkerart.js.
//   node tools/rust-moon/bake-titan.mjs
// Each piece is painted at 2 pixels a game pixel (chunky pixel art) and
// stored at 4 (each pixel doubled), in the same format the game read the
// traced pieces in: its places (pivots, joints), marks (its mouth, heart,
// crystals) and run-length rows. Its body is baked in three looks, one per
// stage (torso, torso1, torso2).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/node22/lib/node_modules/playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const b = await chromium.launch();
const page = await b.newPage();
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base + '?look=4');
await page.waitForTimeout(200);
const out = await page.evaluate(async () => {
  const TP = await import('/tools/rust-moon/titan-pixel.js?' + Date.now());
  const KA = 2, K = 4;
  const take = TP.design('brute');
  const looks = [take, TP.design('brute', 1), TP.design('brute', 2)];
  const jobs = [['head', take], ['brow', take], ['jaw', take], ['torso', looks[0]], ['torso1', looks[1], 'torso'], ['torso2', looks[2], 'torso'], ['upperF', take], ['foreF', take], ['upperB', take], ['foreB', take], ['legF', take], ['legB', take]];
  const pieces = {};
  for (const [name, t, from] of jobs) {
    const r = TP.paintPiece(t, from || name, KA);
    pieces[name] = { gx: Math.round(r.x0 * K), gy: Math.round(r.y0 * K), w: r.w * 2, h: r.h * 2, src: Array.from(r.buf), sw: r.w };
  }
  return { pieces, J: TP.J };
});
await b.close();
server.close();
// one palette for all of it
const pal = [];
const idx = new Map();
const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const hexOf = (v) => {
  // (canvas pixel order: a b g r)
  const r = v & 0xff, g = (v >>> 8) & 0xff, bl = (v >>> 16) & 0xff;
  return '#' + [r, g, bl].map((c) => c.toString(16).padStart(2, '0')).join('');
};
const meta = {};
const lines = [];
for (const [name, P] of Object.entries(out.pieces)) {
  const rows = [];
  for (let j = 0; j < P.h; j++) {
    const row = [];
    for (let i = 0; i < P.w; i++) {
      const v = P.src[(j >> 1) * P.sw + (i >> 1)] >>> 0;
      if (!v) {
        row.push('.');
        continue;
      }
      const hx = hexOf(v);
      if (!idx.has(hx)) {
        if (pal.length >= CH.length) throw new Error('too many colours');
        idx.set(hx, CH[pal.length]);
        pal.push(hx);
      }
      row.push(idx.get(hx));
    }
    let s = '';
    for (let i = 0; i < row.length; ) {
      let n = 1;
      while (i + n < row.length && row[i + n] === row[i]) n++;
      s += row[i] + (n > 1 ? n : '');
      i += n;
    }
    rows.push(s);
  }
  meta[name] = { gx: P.gx, gy: P.gy, w: P.w, h: P.h };
  lines.push(`  ${name}: ${JSON.stringify(rows.join('/'))},`);
}
const J = out.J;
const g4 = (p) => [+(p[0] * 4).toFixed(2), +(p[1] * 4).toFixed(2)];
const places = {
  head: { pivot: g4(J.head) },
  jaw: { pivot: g4(J.jaw) },
  torso: { pivot: g4(J.torso) },
  upperF: { pivot: g4(J.shF), to: g4(J.elF) },
  foreF: { pivot: g4(J.elF), to: g4(J.haF) },
  upperB: { pivot: g4(J.shB), to: g4(J.elB) },
  foreB: { pivot: g4(J.elB), to: g4(J.haB) },
  legF: { pivot: g4(J.hipF) },
  legB: { pivot: g4(J.hipB) },
};
const marks = {
  mouth: g4(J.mouth), // (its weak spot up high: open to breathe fire)
  eye: g4(J.eye), // (its burning eye)
  heart: g4(J.heart),
  crystalsF: J.crysF.map((c) => c.map(g4)),
  crystalsB: J.crysB.map((c) => c.map(g4)),
};
const src = `// The Mesa Titan, Rust Moon's boss in the new look ("the Brute", our own
// pixel art), made by tools/rust-moon/bake-titan.mjs from
// tools/rust-moon/titan-pixel.js. Don't edit by hand: change the drawing
// and bake again. 4 pixels a game pixel; each row is runs of a colour
// letter (STALKER_CH; its colour in STALKER_PAL; '.' clear) and how many.
export const STALKER_K = 4;
export const STALKER_CH = ${JSON.stringify(CH)};
export const STALKER_PAL = ${JSON.stringify(pal)};
// Each piece's grid: where its top-left pixel is, and its size.
export const STALKER_GRID = ${JSON.stringify(meta)};
// Where each piece turns (and the joint at its far end).
export const STALKER_PLACES = ${JSON.stringify(places)};
// Its mouth, heart and crystals (tip, base).
export const STALKER_MARKS = ${JSON.stringify(marks)};
export const STALKER_ROWS = {
${lines.join('\n')}
};
`;
fs.writeFileSync(path.join(root, 'js/stalkerart.js'), src);
console.log('js/stalkerart.js', (src.length / 1024).toFixed(0) + ' KB', pal.length, 'colours', Object.entries(meta).map(([n, m]) => `${n} ${m.w}x${m.h}`).join(', '));
