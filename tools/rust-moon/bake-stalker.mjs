// Bakes the Mesa Titan's pieces (tools/rust-moon/stalker-pieces.js) from
// the owner's painting into js/stalkerart.js:
//   node tools/rust-moon/bake-stalker.mjs
// Each piece is painted at 4 pixels a game pixel. What each pixel is made of
// (stone, machinery, glow) and its light and shadow come from the picture,
// mapped onto the game's own colours (as tools/rust-moon/stalker-trace.js
// does for the picture sheet). What's hidden behind a piece in front of it
// in the picture is filled in by mirroring what shows beside it, so nothing
// has a hole when the pieces move apart. The picture's own crystals are
// painted over with stone (the game draws its own, bigger ones). Each piece
// gets a thin dark outline.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PIECES, BROW, MARKS, SCALE } from './stalker-pieces.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/node22/lib/node_modules/playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const K = 4;
// The game's colours: stone, machinery, glow (4 shades each, light first)
// and the outline.
const PAL = ['#eca878', '#c47a4e', '#874630', '#431f1e', '#a49e98', '#6c6664', '#423e40', '#1c181c', '#fff4b0', '#ffc838', '#f28a16', '#b4520e', '#120a12'];
const CH = 'ABCDEFGHIJKLM';

const b = await chromium.launch();
const page = await b.newPage();
const data = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(root, 'art/rust-moon/boss/owner-titan2.jpg')).toString('base64');
const out = await page.evaluate(async ({ data, PIECES, BROW, SCALE, K }) => {
  const img = new Image();
  img.src = data;
  await img.decode();
  const W = img.width;
  const H = img.height;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const cx = c.getContext('2d');
  cx.drawImage(img, 0, 0);
  const px = cx.getImageData(0, 0, W, H).data;
  // bilinear sample of the picture
  const sample = (x, y) => {
    x = Math.max(0, Math.min(W - 1.001, x));
    y = Math.max(0, Math.min(H - 1.001, y));
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const o = [0, 0, 0];
    for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
      const i = ((y0 + dy) * W + x0 + dx) * 4;
      o[0] += px[i] * w; o[1] += px[i + 1] * w; o[2] += px[i + 2] * w;
    }
    return o;
  };
  const inPoly = (x, y, pts) => {
    let ins = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  };
  // [shade index into PAL] or -1 for the picture's background
  const classify = ([r, g, b2]) => {
    if (b2 > r + 4 && r < 64) return -1;
    const L = 0.3 * r + 0.59 * g + 0.11 * b2;
    if (r > 225 && g > 160 && b2 < 150) return L > 230 ? 8 : 9;
    const sat = Math.max(r, g, b2) - Math.min(r, g, b2);
    if (sat < 34) return 4 + (L > 118 ? 0 : L > 82 ? 1 : L > 46 ? 2 : 3);
    return L > 148 ? 0 : L > 108 ? 1 : L > 62 ? 2 : 3;
  };
  const step = 1 / (SCALE * K);
  const at = (x, y) => {
    const acc = [0, 0, 0];
    for (const [dx, dy] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
      const s = sample(x + dx * step, y + dy * step);
      acc[0] += s[0] / 4; acc[1] += s[1] / 4; acc[2] += s[2] / 4;
    }
    return classify(acc);
  };
  const names = Object.keys(PIECES);
  const result = {};
  const paint = (name, poly, opts = {}) => {
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    // the grid lines up with the picture's game-pixel grid (so pieces that
    // haven't moved meet exactly)
    const gx0 = Math.floor(Math.min(...xs) / step) - 1, gy0 = Math.floor(Math.min(...ys) / step) - 1;
    const gx1 = Math.ceil(Math.max(...xs) / step) + 1, gy1 = Math.ceil(Math.max(...ys) / step) + 1;
    const w = gx1 - gx0, h = gy1 - gy0;
    const v = new Int8Array(w * h).fill(-1); // -1 clear, -2 hidden (to fill)
    const front = names.filter((n) => PIECES[n].depth < (opts.depth ?? 99));
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const x = (gx0 + i + 0.5) * step, y = (gy0 + j + 0.5) * step;
        if (!inPoly(x, y, poly)) continue;
        let s = at(x + (opts.so ? opts.so[0] : 0), y + (opts.so ? opts.so[1] : 0));
        const hidden = !opts.brow && front.some((n) => inPoly(x, y, PIECES[n].poly)) && s >= 0;
        if (hidden) { v[j * w + i] = -2; continue; }
        if (s >= 8 && opts.noGlow && opts.noGlow(x, y)) s = 2; // (the picture's own crystals: stone)
        v[j * w + i] = s;
      }
    }
    // Fill what's hidden: mirror what shows across the nearest edge, along
    // the row first, then the column; machinery in shadow if nothing shows.
    const fill = new Int8Array(v);
    const get = (i, j) => (i >= 0 && j >= 0 && i < w && j < h ? v[j * w + i] : -1);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (v[j * w + i] !== -2) continue;
        let got = -3;
        for (let d = 1; d < 60 && got === -3; d++) {
          for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const a = get(i + di * d, j + dj * d);
            if (a >= 0) {
              const m = get(i + di * (2 * d - 1), j + dj * (2 * d - 1));
              got = m >= 0 ? m : a;
              break;
            }
          }
        }
        fill[j * w + i] = got >= 0 ? got : 7;
      }
    }
    // Specks cut off from the piece (the picture's sparkles, a corner of
    // something else caught by the outline) are left out.
    const seen = new Uint8Array(w * h);
    for (let s0 = 0; s0 < w * h; s0++) {
      if (seen[s0] || fill[s0] < 0) continue;
      const blob = [s0];
      seen[s0] = 1;
      for (let q = 0; q < blob.length; q++) {
        const p = blob[q], i = p % w, j = (p - i) / w;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, b3 = j + dj, n = b3 * w + a;
          if (a >= 0 && b3 >= 0 && a < w && b3 < h && !seen[n] && fill[n] >= 0) { seen[n] = 1; blob.push(n); }
        }
      }
      if (blob.length < (opts.brow ? 6 : 60)) for (const p of blob) fill[p] = -1;
    }
    // the outline
    const o = new Int8Array(fill);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        if (fill[j * w + i] >= 0) continue;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, b3 = j + dj;
          if (a >= 0 && b3 >= 0 && a < w && b3 < h && fill[b3 * w + a] >= 0) { o[j * w + i] = 12; break; }
        }
      }
    }
    result[name] = { gx: gx0, gy: gy0, w, h, v: Array.from(o) };
  };
  for (const n of names) {
    const P = PIECES[n];
    const hand = n === 'foreF' || n === 'foreB';
    paint(n, P.poly, { depth: P.depth, noGlow: hand ? () => true : null });
  }
  paint('brow', BROW, { brow: true });
  return result;
}, { data, PIECES, BROW, SCALE, K });
await b.close();

// Run-length rows: a colour letter (or '.' for clear) then how many.
const lines = [];
const meta = {};
for (const [name, P] of Object.entries(out)) {
  const rows = [];
  for (let j = 0; j < P.h; j++) {
    let s = '';
    let i = 0;
    while (i < P.w) {
      const c = P.v[j * P.w + i];
      let n = 1;
      while (i + n < P.w && P.v[j * P.w + i + n] === c) n++;
      s += (c < 0 ? '.' : CH[c]) + (n > 1 ? n : '');
      i += n;
    }
    rows.push(s);
  }
  meta[name] = { gx: P.gx, gy: P.gy, w: P.w, h: P.h };
  lines.push(`  ${name}: ${JSON.stringify(rows.join('/'))},`);
}
// Places the game needs, in the 4-a-game-pixel grid's own units (picture
// pixels x SCALE x 4).
const g = (p) => [+(p[0] * SCALE * K).toFixed(2), +(p[1] * SCALE * K).toFixed(2)];
const places = {};
for (const [n, P] of Object.entries(PIECES)) places[n] = { pivot: g(P.pivot), ...(P.to ? { to: g(P.to) } : {}) };
const marks = {
  eye: g(MARKS.eye),
  heart: g(MARKS.heart),
  seam: MARKS.seam.map(g),
  crystalsF: MARKS.crystalsF.map((c) => c.map(g)),
  crystalsB: MARKS.crystalsB.map((c) => c.map(g)),
  cracks: MARKS.cracks.map((l) => l.map(g)),
  cracks3: MARKS.cracks3.map((l) => l.map(g)),
};
const src = `// The Mesa Titan, Rust Moon's boss in the new look, made by
// tools/rust-moon/bake-stalker.mjs from the pieces traced over the owner's
// painting (tools/rust-moon/stalker-pieces.js). Don't edit by hand: change
// the pieces and bake again. 4 pixels a game pixel; each row is runs of a
// colour letter (a colour in STALKER_PAL; '.' clear) and how many.
export const STALKER_K = ${K};
export const STALKER_PAL = ${JSON.stringify(PAL)};
// Each piece's grid: where its top-left pixel is, and its size.
export const STALKER_GRID = ${JSON.stringify(meta)};
// Where each piece turns (and the joint at its far end).
export const STALKER_PLACES = ${JSON.stringify(places)};
// Its eye, heart, chest seam, crystals (tip, base) and cracks.
export const STALKER_MARKS = ${JSON.stringify(marks)};
export const STALKER_ROWS = {
${lines.join('\n')}
};
`;
fs.writeFileSync(path.join(root, 'js/stalkerart.js'), src);
console.log('js/stalkerart.js', (src.length / 1024).toFixed(0) + ' KB', Object.entries(meta).map(([n, m]) => `${n} ${m.w}x${m.h}`).join(', '));
