// A conversation in the hangar (v0.68.0, the new look): the briefing before a
// mission and the talk after it. You sit on the right, whoever is talking to
// you on the left; the one speaking is lit, the other in the dark. The words
// type out with that person's radio voice; a tap finishes the line, the next
// tap goes on, SKIP ends it. It's a menu screen ('talk': menu.js), drawn over
// the whole width of the phone.
import { PAL } from './config.js?v=0.69.0';
import { drawText, textWidth } from './font.js?v=0.69.0';
import { crispOf } from './detail.js?v=0.69.0';
import { newPicture } from './picture.js?v=0.69.0';
import { stamp } from './stamp.js?v=0.69.0';
import { softLight } from './fx.js?v=0.69.0';
import { panel, cut } from './menuskin.js?v=0.69.0';
import { cover } from './titleart.js?v=0.69.0';
import { sfx } from './audio.js?v=0.69.0';
import { CAST } from './story.js?v=0.69.0';
import { loadFaces, face, dimFace, forgetDim } from './faces.js?v=0.69.0';

const LETTERS = 36; // typed a second
const TALL = 98; // how tall a person is (game pixels)
const SWAP = 0.22; // seconds for a face to come in, or light up
const WAIT = 3; // seconds at most before starting without the pictures
const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export class Talk {
  // heading: [small, big] at the top; done: called once, at the end or on SKIP.
  constructor(lines, heading, done, world = null) {
    this.world = world; // (draws the place it happens in; none: the hangar)
    this.lines = lines;
    this.heading = heading;
    this.done = done;
    this.i = -1;
    this.t = 0; // since this line began
    this.typed = 0;
    this.over = false;
    this.wait = 0;
    // who's on each side, and how lit they are; `old`: who was there before
    this.left = { who: null, mood: 'calm', lit: 0, t: 9, old: null };
    this.right = { who: 'drift', mood: 'calm', lit: 0, t: 0, old: null };
    this.loaded = false;
    loadFaces().then(() => (this.loaded = true));
  }

  get line() {
    return this.lines[this.i];
  }

  get full() {
    const l = this.line;
    return l ? l[2].length + (l[3] || '').length : 0;
  }

  go() {
    this.i++;
    if (this.i >= this.lines.length) return this.end();
    const [who, mood, , , look = {}] = this.line;
    this.t = 0;
    this.typed = 0;
    const L = this.left;
    const R = this.right;
    if (who === 'drift') R.mood = mood;
    else {
      if (who !== L.who) {
        L.old = L.who && { who: L.who, mood: L.mood, lit: L.lit };
        L.who = who === 'hum' ? null : who; // (nobody: you're alone with your ship)
        L.t = 0;
        L.lit = 0;
      }
      L.mood = mood;
    }
    if (look.me) R.mood = look.me;
    if (look.them) L.mood = look.them;
    if (who === 'hum') sfx.hum();
  }

  end() {
    if (this.over) return;
    this.over = true;
    this.i = Math.min(this.i, this.lines.length - 1); // (the last line stays up while it melts away)
    forgetDim();
    back = null;
    this.done();
  }

  // A tap: the rest of the line at once, then the next one.
  tap() {
    if (this.over || this.i < 0) return;
    if (this.typed < this.full) this.typed = this.full;
    else this.go();
  }

  update(dt) {
    if (this.over) return;
    if (this.i < 0) {
      this.wait += dt;
      if ((this.loaded && this.wait > 0.25) || this.wait > WAIT) this.go();
      return;
    }
    this.t += dt;
    const who = this.line[0];
    const was = this.typed;
    this.typed = Math.min(this.full, Math.max(was, Math.floor((this.t - 0.12) * LETTERS)));
    if (who !== 'hum' && Math.floor(this.typed / 3) > Math.floor(was / 3) && this.typed < this.full + 1) sfx.talk(who, this.line[1]);
    for (const [s, on] of [[this.left, who === this.left.who], [this.right, who === 'drift' || who === 'hum']]) {
      s.t += dt;
      s.lit = Math.min(1, Math.max(0, s.lit + ((on ? 1 : -1) * dt) / SWAP));
      if (s.t > SWAP) s.old = null;
    }
  }

  // ctx: the screen, in game pixels. slide: how it comes in (change.js).
  draw(ctx, view, slide) {
    const m = crispOf(ctx);
    backdrop(ctx, m, this.world);
    const a = slide.a;
    const say = this.line;
    const { L: x0, R: x1 } = view;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    // the people
    const R = this.right;
    const Lf = this.left;
    if (this.i >= 0) {
      const inn = ease(R.t / 0.35);
      if (Lf.old) person(ctx, Lf.old, x0 + 20 - 5 * ease(Lf.t / SWAP), false, a * (1 - Math.min(1, Lf.t / SWAP)), 0);
      if (Lf.who) person(ctx, Lf, x0 + 20 - 6 * (1 - ease(Lf.t / SWAP)), false, a * Math.min(1, Lf.t / SWAP), this.jolt(Lf.who));
      const hum = say && say[0] === 'hum';
      if (hum) this.light(ctx, x1, a);
      person(ctx, R, x1 - 20 + 6 * (1 - inn), true, a * inn, this.jolt('drift'));
      if (hum) this.light(ctx, x1, a * 0.45);
    }
    ctx.globalAlpha = a;
    // the words
    const w = x1 - x0 - 28;
    stamp(ctx, m, `talk${w}`, x0 + 13, 96, w + 2, 42, (c) => panel(c, 1, 1, w, 40, { s: 5, a: 0.95, corner: null }));
    const [small, big] = this.heading;
    const cx = (x0 + x1) / 2;
    const hw = Math.max(textWidth(small, 1), textWidth(big, 1));
    stamp(ctx, m, 'talkhead' + big, cx - hw / 2 - 2, 4, hw + 4, 18, (c) => {
      for (const [col, wt] of [['#070a16', 2.4], [null, 1]]) {
        drawText(c, small, hw / 2 + 2 - textWidth(small, 1) / 2, 2, col || '#8fa3cf', 1, wt);
        drawText(c, big, hw / 2 + 2 - textWidth(big, 1) / 2, 10.5, col || PAL.amberLight, 1, wt);
      }
    });
    if (say) {
      const [who, , one, two = ''] = say;
      const room = w - 26;
      const px = Math.min(1.3, room / textWidth(one, 1), two ? room / textWidth(two, 1) : 9);
      const hum = who === 'hum';
      const top = two ? 107.5 : 113;
      const ink = hum ? '#a9b8dc' : '#f3e6c8';
      const n1 = Math.min(one.length, this.typed);
      const n2 = this.typed - one.length;
      const X = hum ? cx - textWidth(one, px) / 2 : x0 + 27;
      if (n1) drawText(ctx, one.slice(0, n1), X, top, ink, px);
      if (n2 > 0) drawText(ctx, two.slice(0, n2), X, top + 11.5, ink, px);
      if (!hum) {
        const name = CAST[who].name;
        const nw = textWidth(name, 1.25) + 12;
        const nx = who === 'drift' ? x1 - 24 - nw : x0 + 24;
        stamp(ctx, m, 'talktab' + name, nx - 1, 89.5, nw + 2, 13, (c) => {
          cut(c, 1, 1, nw, 11, 2.5);
          c.fillStyle = CAST[who].foe ? '#c8553d' : PAL.amber;
          c.fill();
          drawText(c, name, 7, 3.5, CAST[who].foe ? '#fff0dc' : '#2a1708', 1.25, 1.1);
        });
      }
      if (this.typed >= this.full && !this.over) {
        // (tap to go on)
        const y = 129 + Math.max(0, Math.sin(this.t * 5)) * 1.2;
        ctx.fillStyle = PAL.amber;
        ctx.beginPath();
        ctx.moveTo(x1 - 27, y);
        ctx.lineTo(x1 - 20, y);
        ctx.lineTo(x1 - 23.5, y + 4.2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Someone shouting shakes a moment; anyone starting to speak lifts a little.
  jolt(who) {
    const l = this.line;
    if (!l || l[0] !== who) return { x: 0, y: 0 };
    if (l[1] === 'angry' && this.t < 0.32) return { x: Math.sin(this.t * 70) * 1.1 * (1 - this.t / 0.32), y: 0 };
    return { x: 0, y: this.t < 0.24 ? -1.4 * Math.sin((this.t / 0.24) * Math.PI) : 0 };
  }

  // Warm light welling up from below you, once for each note: how bright now.
  hum() {
    let q = 0;
    for (const at of [0, 0.62, 1.24]) if (this.t > at) q = Math.max(q, Math.min(1, (this.t - at) / 0.18) * Math.exp(-(this.t - at - 0.18) * (at > 1 ? 0.7 : 1.7)));
    return q;
  }
  // (behind you, then again, fainter, on your face and jacket)
  light(ctx, x1, a) {
    const q = this.hum() * a;
    if (q <= 0.01) return;
    ember ||= softLight('#e39a4a', 256);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, q);
    ctx.drawImage(ember, x1 - 205, 5, 270, 200);
    ctx.drawImage(ember, x1 - 135, 40, 130, 110);
    ctx.restore();
  }
}
let ember = null;

function person(ctx, s, x, mine, a, jolt) {
  const lit = ease(s.lit);
  const y = 9 - 4 * lit + (jolt ? jolt.y : 0);
  const put = (f, alpha) => {
    if (!f || alpha <= 0) return;
    const w = (TALL * f.w) / f.h;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x + (jolt ? jolt.x : 0), y);
    if (mine) ctx.scale(-1, 1); // (your own side is turned to face them)
    ctx.drawImage(f.img, f.x, 0, f.w, f.h, 0, 0, w, TALL);
    ctx.restore();
  };
  // (in the dark, and lit on top of that as they begin to speak)
  if (lit < 1) put(dimFace(s.who, s.mood), a);
  put(face(s.who, s.mood), a * lit);
}

// The hangar, a little darker than on the main menu (in the same place, so
// going from one to the other it only dims), painted once.
let back = null;
function backdrop(ctx, m, world) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const key = [W, H, !!cover.menu, !!world].join();
  if (!back || back.key !== key) {
    const pic = newPicture(W, H);
    const c = pic.getContext('2d');
    c.fillStyle = '#080b18';
    c.fillRect(0, 0, W, H);
    const p = cover.menu;
    if (world) {
      // (the world outside, as you left it, filling the whole phone)
      const s = Math.max(W / 208, H / 132);
      c.setTransform(s, 0, 0, s, (W - 208 * s) / 2, H - 146 * s);
      c.imageSmoothingEnabled = false;
      world(c, (v) => Math.round(v * s) / s);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = 'rgba(8, 11, 24, 0.42)';
      c.fillRect(0, 0, W, H);
    } else if (p) {
      const s = Math.max(W / p.width, H / p.height);
      c.imageSmoothingEnabled = true;
      c.drawImage(p, (W - p.width * s) * 0.15, (H - p.height * s) * 0.4, p.width * s, p.height * s);
      c.fillStyle = 'rgba(8, 11, 24, 0.5)';
      c.fillRect(0, 0, W, H);
    }
    const g = c.createLinearGradient(0, H * 0.4, 0, H);
    g.addColorStop(0, 'rgba(6, 8, 18, 0)');
    g.addColorStop(1, 'rgba(6, 8, 18, 0.95)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    back = { pic, key };
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(back.pic, 0, 0);
  ctx.setTransform(m.a, 0, 0, m.a, m.e, m.f);
}
