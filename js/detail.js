// Double detail (v0.20.0). The game still works on its 208x144 grid of game
// pixels: every position, size and hit area is in game pixels, exactly as
// before. But pictures are now drawn with twice as many pixels each way.
//
// A picture keeps its normal-size canvas, so code that measures it (like
// SPRITES.player.width) is unchanged, and carries its sharper version as
// `.hi`. useDetail(ctx) makes a drawing context draw the sharper version,
// in the same place and at the same size, whenever a picture has one.
import { newPicture } from './picture.js?v=0.56.2';
export const DETAIL = 2; // pixels per game pixel in the sharper pictures

// The smallest step for things drawn by code (half a game pixel).
export const FINE = 1 / DETAIL;
// A cheap fixed "random" number (0..1) for each sharp pixel: grit, rust,
// scorch marks in pictures painted by code.
export const grit = (fx, fy, seed) => ((((fx * 73856093) ^ (fy * 19349663) ^ (seed * 83492791)) >>> 0) % 1000) / 1000;

// Round to the nearest half pixel.
export const snapFine = (v) => Math.round(v / FINE) * FINE;

// Fill a rectangle with its edges moved to the nearest real screen pixel,
// so rectangles that touch meet exactly. (At, say, 7.5 screen pixels per
// game pixel, a half-pixel edge falls part-way through a screen pixel, and
// rows of a filled shape would show faint seams.) m = crispOf(ctx), taken
// once for a batch of rectangles; no rotation.
export function fillCrisp(ctx, m, x, y, w, h) {
  // (m should come from crispOf: reading a DOMMatrix's numbers makes
  // garbage every time, and this runs hundreds of times a frame.)
  const x0 = Math.round(x * m.a + m.e);
  const x1 = Math.round((x + w) * m.a + m.e);
  const y0 = Math.round(y * m.d + m.f);
  const y1 = Math.round((y + h) * m.d + m.f);
  ctx.fillRect((x0 - m.e) / m.a, (y0 - m.f) / m.d, (x1 - x0) / m.a, (y1 - y0) / m.d);
}

// The context's current transform as plain numbers, for fillCrisp and
// fillDisc. Take it once per batch of shapes.
export function crispOf(ctx) {
  const t = ctx.getTransform();
  return { a: t.a, b: t.b, c: t.c, d: t.d, e: t.e, f: t.f };
}

export function useDetail(ctx) {
  const draw = ctx.drawImage.bind(ctx);
  ctx.drawImage = (img, ...a) => {
    const hi = img && img.hi;
    if (!hi) return draw(img, ...a);
    // drawImage(img, x, y): at its normal size.
    if (a.length === 2) return draw(hi, a[0], a[1], img.width, img.height);
    // drawImage(img, x, y, w, h): stretched to a size given in game pixels.
    if (a.length === 4) return draw(hi, ...a);
    // drawImage(img, sx, sy, sw, sh, x, y, w, h): part of the picture,
    // measured in the normal picture's pixels.
    const f = hi.width / img.width;
    return draw(hi, a[0] * f, a[1] * f, a[2] * f, a[3] * f, a[4], a[5], a[6], a[7]);
  };
  return ctx;
}

// Paint single sharp pixels straight into a picture's pixel data, then put
// it back in one go: much faster than one fillRect per pixel when painting
// a whole picture by code. (fx, fy count sharp pixels.) A new picture starts
// blank, without reading the empty one back (on phones that read-back is
// slow, and a picture read back often is moved off the graphics chip);
// { keep: true } starts from what's already painted.
export function pixels(canvas, { keep = false } = {}) {
  const hi = canvas.hi;
  const c = hi.getContext('2d');
  const img = keep ? c.getImageData(0, 0, hi.width, hi.height) : c.createImageData(hi.width, hi.height);
  const buf = new Uint32Array(img.data.buffer);
  return {
    set: (fx, fy, hex) => {
      buf[fy * hi.width + fx] = rgba(hex);
    },
    done: () => c.putImageData(img, 0, 0),
  };
}
// '#rrggbb' as one 32-bit pixel (in the byte order canvas pixel data uses).
const rgbaCache = new Map();
export function rgba(hex) {
  let v = rgbaCache.get(hex);
  if (v === undefined) {
    const n = parseInt(hex.slice(1), 16);
    v = ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    rgbaCache.set(hex, v);
  }
  return v;
}

// A blank picture to paint by code at double detail. Returns `canvas`, a
// normal-size stand-in (measure it and draw it like any picture; it carries
// the sharp one as .hi), and `ctx`, the sharp canvas's context, already
// scaled so you paint in game pixels (FINE = one sharp pixel).
export function detailCanvas(w, h) {
  const hi = newPicture();
  hi.width = Math.ceil(w * DETAIL);
  hi.height = Math.ceil(h * DETAIL);
  const canvas = newPicture();
  canvas.width = w;
  canvas.height = h;
  canvas.hi = hi;
  const ctx = hi.getContext('2d');
  ctx.scale(DETAIL, DETAIL);
  return { canvas, ctx };
}
