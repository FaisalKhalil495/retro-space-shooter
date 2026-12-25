// The canvas every painted picture is made on (v0.56.1).
//
// The game paints its pictures once and copies them to the screen from then
// on. An ordinary canvas's picture is wiped when an Android phone resets its
// graphics chip (short of memory, or a hiccup in its driver): the sky, the
// boss and your ship vanished in the middle of a fight while the game played
// on (the owner, v0.56.0), and nothing ever painted them again.
//
// An off-screen canvas told to stay in ordinary memory isn't wiped: the
// chip gets a copy when the picture is drawn, and another if it loses that
// one. It also keeps over a thousand pictures from each holding a piece of
// the chip's own memory. (Tested by killing the graphics chip's process in
// the middle of a fight: tools/look/gpu-reset.mjs.)
//
// So: always newPicture(w, h), never document.createElement('canvas'),
// except for what's repainted all the time and so belongs on the chip: the
// screen itself and the background's strips (strips.js), which put
// themselves right within a few frames.
//
// Only in Chrome (and what's built on it): Safari would copy a picture to
// the chip again on every draw.
const chrome = typeof OffscreenCanvas !== 'undefined' && /Chrome\//.test(navigator.userAgent);

class Picture extends (chrome ? OffscreenCanvas : Object) {
  getContext(kind, how) {
    return super.getContext(kind, { ...how, willReadFrequently: true });
  }
}

// (for the tests: set `made` to be told each time a picture is made, so they
// can catch one being painted in the middle of a fight)
export const pictureWatch = { made: null };

export function newPicture(w = 1, h = 1) {
  if (pictureWatch.made) pictureWatch.made();
  if (chrome) return new Picture(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
