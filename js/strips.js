// The slowest layers of a level's background (the sky and what's far away)
// hardly move, so they're painted into a picture at the screen's own size
// only every sixth frame, and that picture is copied each frame: far
// cheaper for a slow phone than painting them all again.
//
// (v0.52.0) The picture is cut into strips, and the next one is painted a
// strip a frame, then the whole set is swapped in at once. A browser saves
// up what's drawn into a canvas and really paints it when the canvas is
// first used, so painting layer by layer (v0.48.0) still landed all in one
// frame: every sixth frame took about twice as long as the rest. Each strip
// is a canvas of its own and is used (one pixel, which the background then
// covers) as soon as it's drawn, so its cost falls in that frame.
const STRIPS = 5;

export class Strips {
  constructor() {
    this.now = null; // the strips being shown
    this.next = null;
    this.age = 0;
    this.W = this.H = 0;
    this.of = null;
  }

  // Shows a picture W x H screen pixels at (dx, dy).
  // of: what it's a picture of (when that changes, it's all painted anew).
  // state(): where everything is now, taken once for each whole picture, so
  // its strips always fit together. paint(x, state): draws it all, with
  // (0, 0) the picture's top left (only a strip of it lands).
  draw(ctx, W, H, dx, dy, of, state, paint) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!this.now || this.W !== W || this.H !== H || this.of !== of) {
      this.W = W;
      this.H = H;
      this.of = of;
      [this.now, this.next] = [0, 1].map(() => Array.from({ length: STRIPS }, (_, i) => {
        const y = Math.round((H * i) / STRIPS);
        const pic = document.createElement('canvas');
        pic.width = W;
        pic.height = Math.round((H * (i + 1)) / STRIPS) - y;
        return { pic, x: pic.getContext('2d', { alpha: false }), y };
      }));
      this.at = state();
      for (const s of this.now) this.strip(s, paint);
      this.age = 0;
    }
    if (this.age === STRIPS) {
      [this.now, this.next] = [this.next, this.now];
      this.age = 0;
    } else {
      if (this.age === 0) this.at = state();
      const s = this.next[this.age++];
      this.strip(s, paint);
      ctx.drawImage(s.pic, 0, 0, 1, 1, dx + 2, dy + 2, 1, 1);
    }
    for (const s of this.now) ctx.drawImage(s.pic, dx, dy + s.y);
    ctx.restore();
  }

  // While the screen shakes, everything is drawn (ex, ey) screen pixels off:
  // this fills the bare edges that leaves (the picture's own place starts at
  // X, Y) with the same picture, so the dark frame never shows.
  edges(ctx, X, Y, ex, ey) {
    if (!this.now) return;
    const { W, H } = this;
    const w = Math.min(W, Math.abs(ex)), h = Math.abs(ey);
    for (const s of this.now) {
      const n = s.pic.height;
      if (w) ctx.drawImage(s.pic, ex > 0 ? 0 : W - w, 0, w, n, ex > 0 ? X : X + W - w, Y + s.y, w, n);
      const from = ey > 0 ? 0 : Math.max(0, H - h - s.y), to = ey > 0 ? Math.min(n, h - s.y) : n;
      if (h && to > from) ctx.drawImage(s.pic, 0, from, W, to - from, X, Y + s.y + from, W, to - from);
    }
  }

  strip(s, paint) {
    s.x.setTransform(1, 0, 0, 1, 0, -s.y);
    paint(s.x, this.at);
  }
}
