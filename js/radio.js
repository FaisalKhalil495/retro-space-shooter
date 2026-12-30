// The radio (v0.68.0, the new look): short calls from the Lantern while you
// fly. The caller's face shows in the left margin, clear of the game, and the
// words in a strip just under the score bar, drawn under pickups, enemies and
// bullets (like the bosses' speech bubbles), so they never hide anything.
//
// It only starts a call in a quiet moment, says each one once a run (not
// again after Restart or Continue), and uses none of the game's dice: a level
// plays the same with it on or off (Options). The one exception is asked for:
// a boss waits for them to finish talking about its taunt before it attacks.
import { VIEW_W, PAL } from './config.js?v=0.69.0';
import { drawText, textWidth } from './font.js?v=0.69.0';
import { crispOf } from './detail.js?v=0.69.0';
import { newPicture } from './picture.js?v=0.69.0';
import { panel, cut } from './menuskin.js?v=0.69.0';
import { isNew } from './look.js?v=0.69.0';
import { save } from './save.js?v=0.69.0';
import { sfx } from './audio.js?v=0.69.0';
import { STORY, CAST } from './story.js?v=0.69.0';
import { loadFaces, face } from './faces.js?v=0.69.0';

const LETTERS = 45; // typed a second
const GAP = 0.16; // between one line and the next
const TOP = 12; // the strip's place, just under the score bar
const MAX_W = 202;
const FACE = 30;
export const radioOn = () => isNew() && save.settings.radio !== false;
// How long a line stays up: typing it, then time to read it.
const lasts = (n) => n / LETTERS + 0.85 + n * 0.02;

export class Radio {
  constructor(game) {
    this.game = game;
    this.heard = new Set(); // calls made this run
    this.strip = null; // { pic, c, key, n } the words, a letter added at a time
    this.panel = null; // the face's little screen
    this.stop();
  }

  // Quiet: nobody on the line, nothing waiting.
  stop() {
    this.queue = [];
    this.line = null;
    this.t = 0;
    this.typed = 0;
    this.holds = false; // (a boss is waiting for them to finish)
    this.lost = {}; // what you've shot down: its type -> when
  }

  // A fresh run, or a new level: everything can be said again.
  newRun() {
    this.heard.clear();
  }

  // A level starts (again).
  reset() {
    this.stop();
    if (isNew() && this.story) loadFaces();
  }

  get story() {
    return STORY[this.game.level.number];
  }

  get up() {
    return !!this.line && this.game.state === 'playing';
  }

  // You've shot something down (Game.killEnemy).
  shotDown(type) {
    this.lost[type] = this.game.runner.t;
  }

  // How far down the strip reaches (messages go below it).
  get bottom() {
    return this.up ? TOP + this.height : 0;
  }

  get height() {
    return this.line[3] ? 19.4 : 12;
  }

  call(id, lines) {
    if (!lines || this.heard.has(id) || !radioOn()) return false;
    this.heard.add(id);
    this.queue = lines.slice();
    this.line = null;
    this.t = -0.05;
    return true;
  }

  // The boss has said its taunt: what they make of it (it waits for them).
  bossSpoke() {
    const b = this.story && this.story.boss;
    if (b && this.call('taunt', b.taunt)) this.holds = true;
  }

  // Is this a good moment to talk? Not with shots coming at you, a crowd on
  // the screen, or on your last health block.
  quiet() {
    const g = this.game;
    if (g.state !== 'playing' || g.health <= 1 || g.player.entering > 0 || g.toast) return false;
    if (g.runner.phase || g.boss) return false;
    const p = g.player;
    let shots = 0;
    for (const s of g.enemyShots) if (s.x > p.x - 10 && Math.hypot(s.x - p.x, s.y - p.y) < 90) shots++;
    if (shots > 1) return false;
    let near = 0;
    for (const e of g.enemies) if (e.x < VIEW_W && e.x + e.w > p.x && !e.T.harmless) near++;
    return near <= 4;
  }

  update(dt) {
    const g = this.game;
    const story = this.story;
    if (!story) return;
    if (!radioOn()) {
      if (this.line || this.queue.length || this.holds) this.stop();
      return;
    }
    if (g.state !== 'playing') {
      // (you've lost a life: whoever was talking starts that line again once
      // you're back; anything else that ends the level ends the call)
      if (g.state === 'dying') this.t = this.typed = 0;
      else if (this.line || this.queue.length) this.stop();
      return;
    }
    if (!this.line && !this.queue.length) {
      this.holds = false;
      const t = g.runner.t;
      if (story.boss && g.title && g.title.t > 0.7 && g.title.t < 1.2) this.call('arrive', story.boss.arrive);
      else if (!g.runner.phase) {
        const next = story.radio.find((c) => t >= c.at && t < c.by && !this.heard.has(c.at) && (!c.after || t - this.lost[c.after] < 7));
        if (next && this.quiet()) this.call(next.at, next.lines);
      }
      if (!this.queue.length) return;
    }
    if (g.speech.bubble) return; // (never over a boss's own words)
    this.t += dt;
    if (!this.line) {
      if (this.t < 0) return;
      this.line = this.queue.shift();
      this.t = 0;
      this.typed = 0;
      sfx.radioClick();
    }
    const [who, mood, one, two = ''] = this.line;
    const n = one.length + two.length;
    const was = this.typed;
    this.typed = Math.min(n, Math.floor(this.t * LETTERS));
    if (Math.floor(this.typed / 3) > Math.floor(was / 3)) sfx.talk(who, mood, true);
    if (this.t > lasts(n)) {
      this.line = null;
      this.typed = 0;
      this.t = -GAP;
      if (!this.queue.length) this.holds = false;
    }
  }

  // 1 while it's up, easing at both ends.
  get alpha() {
    const n = this.line[2].length + (this.line[3] || '').length;
    return Math.max(0, Math.min(1, (this.t + 0.02) / 0.1, (lasts(n) - this.t) / 0.14));
  }

  // The words (ctx in game pixels). Kept as a picture that each new letter
  // is added to.
  draw(ctx) {
    if (!this.up) return;
    const m = crispOf(ctx);
    const [who, , one, two = ''] = this.line;
    const h = this.height;
    const px = Math.min(0.88, (MAX_W - 11) / Math.max(textWidth(one, 1), textWidth(two, 1)));
    const w = Math.max(textWidth(one, px), textWidth(two, px)) + 11;
    const key = who + one + m.a;
    let S = this.strip;
    if (!S || S.a !== m.a) {
      const pic = newPicture(Math.ceil((MAX_W + 2) * m.a), Math.ceil(22 * m.a));
      S = this.strip = { pic, c: pic.getContext('2d'), a: m.a, key: '', n: 0 };
    }
    const c = S.c;
    if (S.key !== key || S.n > this.typed) {
      S.key = key;
      S.n = 0;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, S.pic.width, S.pic.height);
      c.setTransform(m.a, 0, 0, m.a, 0, 0);
      const foe = CAST[who].foe;
      panel(c, 1, 1, w, h, { s: 3, a: 0.78, edge: foe ? 'rgba(200, 85, 61, 0.8)' : 'rgba(227, 168, 87, 0.6)', corner: null });
      c.fillStyle = foe ? '#c8553d' : PAL.amber;
      c.fillRect(1.2, 4.6, 0.9, h - 4.6);
    }
    for (; S.n < this.typed; S.n++) {
      const i = S.n;
      const [s, j, y] = i < one.length ? [one, i, 4.2] : [two, i - one.length, 11.6];
      if (s[j] !== ' ') drawText(c, s[j], 6.5 + j * 6 * px, y, '#f3e6c8', px);
    }
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(S.pic, Math.round(m.e + 2 * m.a), Math.round(m.f + (TOP - 1) * m.a));
    ctx.restore();
  }

  // The caller's face, in the middle of the left margin (`room` game pixels
  // wide), above where your thumb goes. Drawn by main.js, beside the game.
  drawFace(ctx, room) {
    if (!this.up) return;
    const m = crispOf(ctx);
    const [who, mood] = this.line;
    const f = face(who, mood);
    const k = Math.min(FACE, room - 5) / FACE;
    const key = [who, mood, m.a, k, !!f].join();
    let P = this.panel;
    if (!P || P.a !== m.a * k) {
      const pic = newPicture(Math.ceil((FACE + 4) * m.a * k), Math.ceil((FACE + 14) * m.a * k));
      P = this.panel = { pic, c: pic.getContext('2d'), a: m.a * k, key: '' };
    }
    if (P.key !== key) {
      P.key = key;
      paintFace(P.c, P.a, CAST[who], f);
    }
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(P.pic, Math.round(m.e - (room / 2) * m.a - P.pic.width / 2), Math.round(m.f + 3 * m.a));
    ctx.restore();
  }
}

function paintFace(c, a, { name, foe }, f) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(a, 0, 0, a, 2 * a, 2 * a);
  const W = FACE;
  cut(c, -1, -1, W + 2, W + 11, 3);
  c.fillStyle = 'rgba(6, 8, 16, 0.95)';
  c.fill();
  c.save();
  cut(c, 0, 0, W, W, 2.5);
  c.clip();
  const g = c.createLinearGradient(0, 0, 0, W);
  g.addColorStop(0, foe ? '#5e2a34' : '#31406a');
  g.addColorStop(1, foe ? '#1e0f1a' : '#141b30');
  c.fillStyle = g;
  c.fillRect(0, 0, W, W);
  if (f) {
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    const s = f.h * 0.715; // (head and collar)
    c.drawImage(f.img, f.x + f.w / 2 - s * 0.47, 0, s, s, 0, 0.8, W, W);
  }
  // (faint lines, like a small screen)
  c.fillStyle = 'rgba(8, 10, 20, 0.12)';
  for (let y = 0; y < W; y += 1) c.fillRect(0, y, W, 0.4);
  c.restore();
  c.lineWidth = 0.6;
  c.strokeStyle = foe ? '#d0583f' : PAL.amber;
  cut(c, -0.6, -0.6, W + 1.2, W + 10.2, 3);
  c.stroke();
  drawText(c, name, W / 2 - textWidth(name, 0.82) / 2, W + 2.8, foe ? '#ff9a78' : PAL.amberLight, 0.82);
}
