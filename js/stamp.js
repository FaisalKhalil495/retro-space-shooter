// Stamps (v0.48.0): pieces of the screen that are drawn from many lines and
// shapes but hardly ever change (the score bar's plates and cells, the
// digits, the boss bar's frame, the touch buttons) are painted once at the
// screen's own size and then copied, pixel for pixel, every frame. On a slow
// phone one copy costs far less than a dozen shapes.
//
// stamp(ctx, m, key, x, y, w, h, paint): m is the context's transform as
// plain numbers (crispOf, taken once per drawing function; no rotation);
// key names this piece in exactly this state; x, y, w, h is a box all of it
// fits in; paint(c) paints it the first time, with (0, 0) at the box's
// top-left corner. The context's globalAlpha and blending apply to the copy.
import { useDetail } from './detail.js?v=0.59.0';
import { newPicture } from './picture.js?v=0.59.0';

let sets = new Map(); // screen pixels per unit -> key -> picture
const MOST = 400; // (a runaway key would fill the memory: start afresh)

export function stamp(ctx, m, key, x, y, w, h, paint) {
  let set = sets.get(m.a);
  if (!set) {
    if (sets.size > 3) sets = new Map(); // (the screen changed size: the old sizes go)
    sets.set(m.a, (set = new Map()));
  }
  let pic = set.get(key);
  if (!pic) {
    if (set.size > MOST) set.clear();
    pic = newPicture();
    pic.width = Math.ceil(w * m.a) + 2;
    pic.height = Math.ceil(h * m.a) + 2;
    const c = useDetail(pic.getContext('2d'));
    c.imageSmoothingEnabled = false;
    c.setTransform(m.a, 0, 0, m.a, 1, 1);
    paint(c);
    set.set(key, pic);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(pic, Math.round(m.e + x * m.a) - 1, Math.round(m.f + y * m.a) - 1);
  ctx.setTransform(m.a, 0, 0, m.a, m.e, m.f);
}

// Lets go of them all (called as a level is cleared: its cards and names
// aren't kept; what's still on the screen is painted again).
export function forgetStamps() {
  sets = new Map();
}
