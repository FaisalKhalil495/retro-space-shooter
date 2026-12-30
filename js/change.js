// Smooth changes between screens in the new look (v0.67.0). What was on the
// screen a moment ago is kept as one picture, which melts away on top of the
// new screen; a menu's words and buttons also glide the last little way into
// place. Only drawing: the new screen is really there from the first moment,
// so a quick finger never waits for it.
//
// Going to or from a level it melts into the dark instead, and the new screen
// comes up out of it (`change.dip`: main.js holds the dark, and the game's
// clock, until the old picture has gone).

// x, y: how far off its place a menu's words and buttons are (game pixels), and
// a: how solid they are. They come in as the old ones go, never on top of them.
export const change = { on: false, dip: false, x: 0, y: 0, a: 1 };
let old = null; // the last screen, as it was
let t = 0;
let time = 0;
let from = [0, 0];
let words = false; // the new screen has its own words to bring in

// How deep in the menus each screen is: going deeper it comes in from the
// right, going back from the left.
const DEPTH = { splash: 0, title: 1, pause: 1, gameover: 1, levels: 2, scores: 2, options: 2, help: 2, entry: 2, talk: 3 };
const TIME = { splash: 0.55, play: 0.18, over: 0.4, other: 0.28 };

// a, b: the scenes left and come to, as { mode, screen }.
export function beginChange(canvas, a, b, dip) {
  // (An ordinary canvas, on the graphics chip like the screen itself, so
  // taking the picture is only a copy there. If the chip lost it, the new
  // screen would simply show at once.)
  if (!old) old = document.createElement('canvas');
  if (old.width !== canvas.width || old.height !== canvas.height) {
    old.width = canvas.width;
    old.height = canvas.height;
  }
  const c = old.getContext('2d', { alpha: false });
  c.drawImage(canvas, 0, 0);
  const playing = a.mode === 'play' || b.mode === 'play';
  time = dip ? TIME.play : playing ? (b.screen === 'gameover' ? TIME.over : TIME.play) : a.screen === 'splash' ? TIME.splash : TIME.other;
  t = 0;
  change.on = true;
  change.dip = dip;
  const deeper = Math.sign((DEPTH[b.screen] ?? 0) - (DEPTH[a.screen] ?? 0));
  // (out of the game it comes up from just below; to the main menu from the
  // opening screen, or a button that has only just appeared, stays put)
  words = !dip && b.screen !== null && a.screen !== b.screen;
  from = dip || a.screen === 'splash' || a.screen === b.screen ? [0, 0] : playing ? [0, 4] : [9 * deeper, 0];
  place();
}
function place() {
  const q = change.on ? (1 - t / time) ** 3 : 0;
  change.x = from[0] * q;
  change.y = from[1] * q;
  change.a = change.on && words ? Math.min(1, Math.max(0, (t / time - 0.2) / 0.5)) : 1;
}
// Draws the old screen over the new one (the whole canvas), and moves on.
export function drawChange(ctx, dt, keep) {
  if (!change.on) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const p = t / time;
  ctx.globalAlpha = words ? Math.max(0, 1 - p / 0.6) ** 1.5 : 1 - p;
  // (stretched: the first tap also goes full screen, which changes its size)
  ctx.drawImage(old, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  t += Math.min(dt, 1 / 30); // (a slow first frame doesn't skip it)
  if (t >= time) {
    change.on = change.dip = false;
    if (!keep) old = null; // (it's as big as the screen: not kept while you play)
  }
  place();
}
