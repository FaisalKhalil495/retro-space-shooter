import { PAL, VIEW_W, VIEW_H } from './config.js?v=0.69.0';
import { drawText, drawTextCentered, textWidth } from './font.js?v=0.69.0';
import { crispOf } from './detail.js?v=0.69.0';
import { stamp } from './stamp.js?v=0.69.0';
import { softLight } from './fx.js?v=0.69.0';
import { gearArt, CAP_COLOR } from './gear.js?v=0.69.0';
import { lifeShip } from './models.js?v=0.69.0';

// The score bar and on-screen writing in the new look (finishing level 1's
// redesign, step 4). Same places and the same information as today's:
//   score bar  dark see-through plates behind the score and the lives; the
//              score's leading zeros dimmed; health as five slanted lit
//              cells (red and pulsing when low, a lost one flashes and
//              breaks); power-ups as their orbs with a ring that drains
//              round them; lives as small pictures of your ship
//   special    its capsule with a row of ammo cells (filled = shots left,
//              out of how many it can hold)
//   boss bar   a framed bar with notches where the boss breaks into its
//              next stage, a pale strip showing the damage just done, the
//              name between two rules
//   writing    outlined letters; the level banner, warning, boss name card
//              and level-clear screen slide and fade in, with a light
//              sweeping across their big letters (no hard blinking except
//              where it means "danger" or "tap")
// Everything here is drawn with Math.random-free code: what it shows only
// depends on what it's given.

const K = PAL.ink;
const lights = {};
// A soft light of a colour, at about the size it's drawn at on screen
// (kept at several sizes, 32 to 512 pixels across).
function light(hex, px) {
  let level = 0;
  while (level < 4 && 32 << level < px) level++;
  const set = lights[hex] || (lights[hex] = []);
  return set[level] || (set[level] = softLight(hex, 32 << level));
}
// (screen pixels per game pixel, read once per drawing call: reading the
// transform makes a small object each time)
let sc = 7.5;
let M = null; // (that transform as plain numbers, for stamps)
const readScale = (ctx) => {
  M = crispOf(ctx);
  sc = M.a;
};
function glow(ctx, x, y, rx, ry, hex, a) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(light(hex, rx * 2 * sc), x - rx, y - ry, rx * 2, ry * 2);
  ctx.restore();
}
// Text with a dark outline round every letter.
export function outlined(ctx, str, x, y, color, px = 1, edge = K) {
  drawText(ctx, str, x, y, edge, px, 1 + 0.95 / px);
  drawText(ctx, str, x, y, color, px);
}
export function outlinedCentered(ctx, str, cx, y, color, px = 1, edge = K) {
  drawTextCentered(ctx, str, cx, y, edge, px, 1 + 0.95 / px);
  drawTextCentered(ctx, str, cx, y, color, px);
}
// Big letters: a dark outline, a deep red side (3D), the face, and a light
// sweeping across them while `sweep` runs from 0 to 1.
// Words typed out letter by letter: the whole line is one stamp, and only as
// much of it is shown as has been typed. (n letters, from x, y)
function typed(ctx, str, n, x, y, color) {
  if (n <= 0) return;
  readScale(ctx);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 2, y - 3, n < str.length ? textWidth(str.slice(0, n)) + 2.5 : textWidth(str) + 6, 12);
  ctx.clip();
  stamp(ctx, M, `typed ${str} ${color}`, x - 2, y - 2, textWidth(str) + 5, 10, (c) => outlined(c, str, 2, 2, color));
  ctx.restore();
}
function bigText(ctx, str, cx, y, px, face, sweep) {
  const w = textWidth(str, px);
  // (a stamp: four layers of letters, the same every frame)
  readScale(ctx);
  stamp(ctx, M, `big ${str} ${px} ${face}`, cx - w / 2 - 4, y - 4, w + 8, px * 6 + 8, (c) => {
    c.translate(w / 2 + 4 - cx, 4 - y);
    drawTextCentered(c, str, cx + px * 0.5, y + px * 0.5, K, px, 1 + 1.3 / px);
    drawTextCentered(c, str, cx, y, K, px, 1 + 1.1 / px);
    drawTextCentered(c, str, cx + px * 0.34, y + px * 0.34, '#5e1b22', px);
    drawTextCentered(c, str, cx, y, face, px);
  });
  if (sweep > 0 && sweep < 1) {
    const left = cx - w / 2 - 12;
    const at = left + (w + 24) * sweep;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(at - 2, y - 2);
    ctx.lineTo(at + 4, y - 2);
    ctx.lineTo(at + 0, y + 6 * px);
    ctx.lineTo(at - 6, y + 6 * px);
    ctx.closePath();
    ctx.clip();
    drawTextCentered(ctx, str, cx, y, '#fff6e0', px);
    ctx.restore();
    glow(ctx, at - 1, y + 2.5 * px, 10, 5 * px, '#ffcf8a', 0.25);
  }
}
const ease = (q) => 1 - (1 - Math.min(1, Math.max(0, q))) ** 3;
const fade = (t, inT, life, outT) => Math.min(1, Math.max(0, t / inT), Math.max(0, (life - t) / outT));

// A dark see-through plate, one end cut at a slant; a thin amber line along
// its bottom edge.
function plate(ctx, x0, y0, x1, y1, slantRight = true, a = 0.55) {
  const s = (y1 - y0) * 0.35;
  ctx.fillStyle = `rgba(11, 15, 28, ${a})`;
  ctx.beginPath();
  if (slantRight) {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y0);
    ctx.lineTo(x1 - s, y1);
    ctx.lineTo(x0, y1);
  } else {
    ctx.moveTo(x0 + s, y0);
    ctx.lineTo(x1, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x0, y1);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(227, 168, 87, 0.45)';
  if (slantRight) ctx.fillRect(x0, y1 - 0.25, x1 - s - x0, 0.25);
  else ctx.fillRect(x0, y1 - 0.25, x1 - x0, 0.25);
  ctx.fillStyle = PAL.amberLight;
  if (slantRight) ctx.fillRect(x1 - s - 2, y1 - 0.25, 2, 0.25);
  else ctx.fillRect(x0, y1 - 0.25, 2, 0.25);
}
// A slanted cell (health, ammo): w wide, h tall, leaning right.
function cell(ctx, x, y, w, h, lean, fill, top, bottom, edge = K) {
  const path = (inset) => {
    ctx.beginPath();
    ctx.moveTo(x + lean - inset, y - inset);
    ctx.lineTo(x + w + inset, y - inset);
    ctx.lineTo(x + w - lean + inset, y + h + inset);
    ctx.lineTo(x - inset, y + h + inset);
    ctx.closePath();
  };
  if (edge) {
    ctx.fillStyle = edge;
    path(0.4);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  path(0);
  ctx.fill();
  if (top) {
    ctx.save();
    path(0);
    ctx.clip();
    ctx.fillStyle = top;
    ctx.fillRect(x, y, w + 1, h * 0.3);
    if (bottom) {
      ctx.fillStyle = bottom;
      ctx.fillRect(x - 1, y + h * 0.78, w + 1, h * 0.22 + 0.1);
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- score bar
const HEALTH = { fill: '#e3a857', top: '#f8d89a', bottom: '#a8662a' };
const HURT = { fill: '#c8553f', top: '#f2a58a', bottom: '#7a2416' };
// s: { k, score, health, max, lives, time, lost: [time each cell was lost],
//      powerups: [{ kind, frac (time left, 0..1), blink, hits }] }
export function drawScoreBar(ctx, s) {
  readScale(ctx);
  // (the plate and the health cells: a stamp for each state they can be in)
  const low = s.health <= 2;
  const blinkOff = s.health === 1 && Math.floor(s.time * 6) % 2 === 0;
  stamp(ctx, M, `health ${s.health}/${s.max}${blinkOff ? ' off' : ''}`, 0, 0, 76, 11, (c) => {
    plate(c, 0, 0, 74, 10);
    for (let i = 0; i < s.max; i++) {
      const x = 42 + i * 5.5;
      const C = low ? HURT : HEALTH;
      if (i < s.health) cell(c, x, 2.5, 4.6, 5, 1, blinkOff ? '#5e1b22' : C.fill, blinkOff ? null : C.top, C.bottom);
      else cell(c, x, 2.5, 4.6, 5, 1, 'rgba(35, 44, 74, 0.7)', null, null, '#2a3252');
    }
  });
  // the score, its leading zeros dimmed
  const digits = String(s.score).padStart(6, '0');
  const lead = Math.min(5, digits.length - String(s.score).length);
  for (let i = 0; i < digits.length; i++) {
    const col = i < lead ? '#5d5a6e' : PAL.cream;
    stamp(ctx, M, DIGIT_KEY[i < lead ? 1 : 0][digits[i]], 1 + i * 6, 0.5, 9, 9, (c) => outlined(c, digits[i], 2, 2, col));
  }
  // the full cells' light, all in one
  if (s.health > 0 && !blinkOff) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = low ? (0.2 + 0.25 * (0.5 + 0.5 * Math.sin(s.time * 9))) / 0.45 : 1;
    stamp(ctx, M, `health light ${s.health}`, 40, 0, 32, 10, (c) => {
      c.translate(-40, 0);
      for (let i = 0; i < s.health; i++) glow(c, 42 + i * 5.5 + 2.3, 5, 4, 4, low ? '#c8553f' : '#e3a857', low ? 0.45 : 0.16);
    });
    ctx.restore();
  }
  for (let i = 0; i < s.max; i++) {
    const x = 42 + i * 5.5;
    if (i >= s.health) {
      // a cell just lost flashes pale and breaks apart
      const q = s.lost && s.lost[i] >= 0 ? (s.time - s.lost[i]) / 0.45 : 1;
      if (q < 1) {
        ctx.globalAlpha = 1 - q;
        cell(ctx, x - q * 1.2, 2.5 - q * 2, 2.3, 2.5, 0.5, '#fff1cf', null, null, null);
        cell(ctx, x + 2.3 + q * 1.4, 5 + q * 2.5, 2.3, 2.5, 0.5, '#f2a58a', null, null, null);
        ctx.globalAlpha = 1;
        glow(ctx, x + 2.3, 5, 6, 6, '#ffcf8a', 0.6 * (1 - q));
      }
    }
  }
  // power-ups: their orbs, a ring draining round each
  const A = gearArt(s.k);
  let x = 79;
  for (const p of s.powerups || []) {
    const cx = x + 4.5;
    const cy = 5.5;
    ctx.drawImage(A.orb[p.kind][p.blink ? 1 : 0], x, 1);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = 'rgba(14, 18, 34, 0.75)';
    ctx.beginPath();
    ctx.arc(cx, cy, 5.4, 0, Math.PI * 2);
    ctx.stroke();
    const col = RING[p.kind];
    ctx.strokeStyle = p.blink ? '#fff1cf' : col;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 5.4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.02, p.frac));
    ctx.stroke();
    glow(ctx, cx, cy, 8, 8, col, 0.14);
    if (p.kind === 'shield') {
      for (let i = 0; i < (p.hits || 0); i++) cell(ctx, x + 0.8 + i * 2.8, 12, 1.8, 1.3, 0.3, '#c6d8f2', null, null);
    }
    ctx.restore(); // (round line ends only for the ring)
    x += 13;
  }
  // lives: your ship, small
  const n = Math.max(0, s.lives);
  if (n) {
    const left = VIEW_W - 6 - n * 12.5;
    stamp(ctx, M, `lives ${n} ${s.k}`, left, 0, VIEW_W - left, 11, (c) => {
      c.translate(-left, 0);
      plate(c, left, 0, VIEW_W, 10, false);
      const ship = lifeShip(s.k);
      for (let i = 0; i < n; i++) c.drawImage(ship, VIEW_W - 2 - (i + 1) * 12.5, 1);
    });
  }
}
const DIGIT_KEY = ['digit ', 'zero '].map((k) => Array.from({ length: 10 }, (_, i) => k + i));
const RING = { shield: '#9fc3f0', repair: '#e8806a', spread: '#f2c987', rapid: '#f2864e', wingman: '#efe3cf' };

// ---------------------------------------------------------------- special
// s: { k, kind (or null), ammo, max, time }
export function drawSpecialSlot(ctx, s) {
  readScale(ctx);
  const y = VIEW_H - 12;
  const max = s.kind ? s.max : 0;
  const w = s.kind ? 17 + max * 2.9 : 14;
  stamp(ctx, M, `special plate ${w}`, 0, y - 1, w + 1, 13, (c) => {
    c.translate(0, 1 - y);
    plate(c, 0, y - 1, w, VIEW_H);
    if (s.kind) return;
    // an empty socket
    c.fillStyle = K;
    c.beginPath();
    c.roundRect(2.5, y, 9, 9, 1.4);
    c.fill();
    c.strokeStyle = '#3a3e52';
    c.lineWidth = 0.35;
    c.setLineDash([1, 0.75]);
    c.beginPath();
    c.roundRect(3.2, y + 0.7, 7.6, 7.6, 1);
    c.stroke();
    c.setLineDash([]);
  });
  if (!s.kind) return;
  const col = CAP_COLOR[s.kind];
  glow(ctx, 7, y + 4.5, 8, 8, col[2], 0.2);
  stamp(ctx, M, `special ${s.kind} ${s.ammo}/${max} ${s.k}`, 0, y - 1, w + 1, 13, (c) => {
    c.translate(0, 1 - y);
    c.drawImage(gearArt(s.k).capsule[s.kind][0], 2.5, y);
    for (let i = 0; i < max; i++) {
      const x = 14 + i * 2.9;
      if (i < s.ammo) cell(c, x, y + 1.5, 2.1, 6, 0.9, col[2], col[3], col[1]);
      else cell(c, x, y + 1.5, 2.1, 6, 0.9, 'rgba(35, 44, 74, 0.7)', null, null, '#2a3252');
    }
  });
}

// ---------------------------------------------------------------- boss bar
// s: { name, frac (health left, 0..1), trail (where the pale "damage just
//      done" strip ends, 0..1), flash (it was just hit), time }
export function drawBossBar(ctx, s) {
  readScale(ctx);
  const w = 100;
  const x = Math.round(VIEW_W / 2 - w / 2);
  const y = VIEW_H - 7.5;
  // the name between two rules (a stamp: it never changes)
  const left = x - 2; // (no wider than it needs: clear pixels cost a phone too)
  stamp(ctx, M, 'boss name ' + s.name, left, y - 10, w + 4, 10, (c) => {
    c.translate(-left, 10 - y);
    const tw = textWidth(s.name);
    outlinedCentered(c, s.name, VIEW_W / 2, y - 7.5, PAL.amberLight);
    c.fillStyle = 'rgba(227, 168, 87, 0.6)';
    c.fillRect(x + 4, y - 5.25, w / 2 - tw / 2 - 8, 0.25);
    c.fillRect(VIEW_W / 2 + tw / 2 + 4, y - 5.25, w / 2 - tw / 2 - 8, 0.25);
    for (const dx of [x + 3, x + w - 4]) {
      c.fillStyle = PAL.amberLight;
      c.beginPath();
      c.moveTo(dx + 0.5, y - 6.25);
      c.lineTo(dx + 1.25, y - 5.12);
      c.lineTo(dx + 0.5, y - 4);
      c.lineTo(dx - 0.25, y - 5.12);
      c.closePath();
      c.fill();
    }
  });
  // the frame: dark, with steel end caps, on a faint red light (painted into
  // it: as a light of its own it cost as much as the Warden's whole ring)
  stamp(ctx, M, 'boss frame', x - 10, y - 5, w + 20, 14, (c) => {
    c.translate(10 - x, 5 - y);
    c.globalAlpha = 0.18;
    c.drawImage(light('#c8553f', w * 1.2 * sc), VIEW_W / 2 - w * 0.6, y - 5, w * 1.2, 14);
    c.globalAlpha = 1;
    c.fillStyle = K;
    c.beginPath();
    c.roundRect(x - 1, y - 1, w + 2, 6, 1.2);
    c.fill();
    c.fillStyle = '#2a0f14';
    c.fillRect(x, y, w, 4);
    for (const [cx, dir] of [[x - 1, -1], [x + w + 1, 1]]) {
      c.fillStyle = '#6a7088';
      c.beginPath();
      c.moveTo(cx, y - 1.5);
      c.lineTo(cx + dir * 2.5, y + 2);
      c.lineTo(cx, y + 5.5);
      c.closePath();
      c.fill();
      c.fillStyle = '#dfe4f0';
      c.fillRect(dir < 0 ? cx - 1 : cx, y + 1.75, 1, 0.5);
    }
  });
  const f = Math.max(0, Math.min(1, s.frac));
  const tr = Math.max(f, Math.min(1, s.trail ?? f));
  if (tr > f) {
    ctx.fillStyle = '#f2c987';
    ctx.fillRect(x + w * f, y, w * (tr - f), 4);
  }
  if (f > 0) {
    for (const [c, h] of [['#9e2f2f', 4], ['#c8553f', 2], ['#f2864e', 0.5]]) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w * f, h);
    }
    ctx.fillStyle = '#ffd9a0';
    ctx.fillRect(x + w * f - 0.5, y, 0.5, 4);
    if (s.flash) {
      ctx.fillStyle = 'rgba(255, 241, 207, 0.5)';
      ctx.fillRect(x, y, w * f, 4);
    }
  }
  // notches where it breaks into its next stage
  const notches = s.notches || [0.66, 0.33];
  stamp(ctx, M, 'boss notches ' + notches.map((at) => at + (f > at ? '+' : '-')).join(), x, y - 2, w, 8, (c) => {
    c.translate(-x, 2 - y);
    for (const at of notches) {
      c.fillStyle = f > at ? '#fff1cf' : 'rgba(255, 241, 207, 0.35)';
      c.fillRect(x + w * at - 0.25, y - 1.5, 0.5, 1.25);
      c.fillRect(x + w * at - 0.25, y + 4.25, 0.5, 1.25);
      c.fillStyle = K;
      c.fillRect(x + w * at - 0.25, y, 0.5, 4);
    }
  });
}

// ---------------------------------------------------------------- toast
// A short message under the score bar. t: time since it appeared; life:
// how long it stays; bad: a warning (red edge).
// below: how far down the radio's words reach, if they're up (it goes under them).
export function drawToast(ctx, text, t, life, bad = false, below = 0) {
  const a = fade(t, 0.12, life, 0.3);
  if (a <= 0) return;
  const w = textWidth(text) + 14;
  const y = (below ? below + 1.5 : 13.5) - (1 - ease(t / 0.15)) * 3;
  const x = VIEW_W / 2 - w / 2;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(11, 15, 28, 0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 10, 5);
  ctx.fill();
  ctx.strokeStyle = bad ? '#c8553f' : 'rgba(227, 168, 87, 0.7)';
  ctx.lineWidth = 0.3;
  ctx.stroke();
  for (const dx of [x + 3.2, x + w - 3.2]) {
    ctx.fillStyle = bad ? '#e8806a' : PAL.amber;
    ctx.beginPath();
    ctx.moveTo(dx, y + 3.8);
    ctx.lineTo(dx + 1.2, y + 5);
    ctx.lineTo(dx, y + 6.2);
    ctx.lineTo(dx - 1.2, y + 5);
    ctx.closePath();
    ctx.fill();
  }
  drawTextCentered(ctx, text, VIEW_W / 2, y + 2.5, bad ? '#f2a58a' : PAL.amberLight);
  ctx.restore();
}

// ---------------------------------------------------------------- popups
// A score popping up where something died. t: time since; life: how long.
export function drawPopup(ctx, text, x, y, t, life) {
  readScale(ctx);
  const a = Math.min(1, (life - t) / 0.35);
  if (a <= 0) return;
  const big = text.length >= 5; // +1000 and up: a stage bonus
  const px = 1 + Math.max(0, 1 - t / 0.12) * 0.35;
  ctx.save();
  ctx.globalAlpha = a;
  if (big) glow(ctx, x, y + 2.5, 14, 6, '#ffcf8a', 0.35 * a);
  outlinedCentered(ctx, text, x, y - (px - 1) * 2.5, big ? '#fff1cf' : PAL.amberLight, px);
  ctx.restore();
}

// ---------------------------------------------------------------- level banner
// t: time since the level started (shown from 0.4 to 3.4 s).
export function drawBanner(ctx, number, name, t) {
  readScale(ctx);
  const a = fade(t - 0.4, 0.3, 3.0, 0.4);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  const q = ease((t - 0.4) / 0.35);
  // a soft dark band
  for (const [y0, h, al] of [[40, 2, 0.15], [42, 2, 0.3], [44, 26, 0.45], [70, 2, 0.3], [72, 2, 0.15]]) {
    ctx.fillStyle = `rgba(11, 15, 28, ${al})`;
    ctx.fillRect(0, y0, VIEW_W, h);
  }
  bigText(ctx, 'LEVEL ' + number, VIEW_W / 2 + (1 - q) * 14, 46, 2, PAL.amber, (t - 0.75) / 0.6);
  // rules growing out from the middle
  const r = ease((t - 0.6) / 0.4) * 70;
  ctx.fillStyle = 'rgba(227, 168, 87, 0.7)';
  ctx.fillRect(VIEW_W / 2 - r, 59.5, r * 2, 0.25);
  ctx.fillStyle = PAL.amberLight;
  ctx.fillRect(VIEW_W / 2 - r - 1, 59.25, 1, 0.75);
  ctx.fillRect(VIEW_W / 2 + r, 59.25, 1, 0.75);
  // the level's name, typed out
  typed(ctx, name, Math.floor((t - 0.8) * 30), VIEW_W / 2 - textWidth(name) / 2, 62.5, PAL.cream);
  ctx.restore();
}

// ---------------------------------------------------------------- warning
// t: time since the warning began (2.6 s); time: the game's clock.
export function drawWarning(ctx, bossName, t, time) {
  readScale(ctx);
  const a = fade(t, 0.15, 2.6, 0.3);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  const pulse = 0.5 + 0.5 * Math.cos(t * Math.PI * 4);
  // red light washing in from the sides
  glow(ctx, -4, VIEW_H / 2, 40, VIEW_H * 0.8, '#c8553f', 0.35 + 0.35 * pulse);
  glow(ctx, VIEW_W + 4, VIEW_H / 2, 40, VIEW_H * 0.8, '#c8553f', 0.35 + 0.35 * pulse);
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(40, 8, 12, 0.62)';
  ctx.fillRect(0, 51, VIEW_W, 32);
  // hazard stripes along both edges, running opposite ways
  // (one stamp, slid along: they repeat every 6)
  for (const [y0, dir] of [[49, 1], [83, -1]]) {
    const off = ((time * 24 * dir) % 6 + 6) % 6;
    stamp(ctx, M, 'hazard', off - 6, y0, VIEW_W + 12, 2.5, (c) => {
      c.fillStyle = K;
      c.fillRect(0, 0, VIEW_W + 12, 2.5);
      c.fillStyle = '#b5401f';
      c.beginPath();
      for (let x = 0; x < VIEW_W + 12; x += 6) {
        c.moveTo(x, 2.5);
        c.lineTo(x + 2.5, 0);
        c.lineTo(x + 5.5, 0);
        c.lineTo(x + 3, 2.5);
      }
      c.fill();
    });
  }
  glow(ctx, VIEW_W / 2, 61, 40, 9, '#f2864e', 0.25 + 0.35 * pulse);
  ctx.globalAlpha = a;
  const face = pulse > 0.5 ? '#ffd9a0' : '#e8806a';
  bigText(ctx, 'WARNING', VIEW_W / 2, 55, 2, face, 0);
  const line = bossName + ' APPROACHES';
  typed(ctx, line, line.length, VIEW_W / 2 - textWidth(line) / 2, 72, PAL.cream);
  ctx.restore();
}

// ---------------------------------------------------------------- boss name card
// t: time since it appeared (3.3 s in all).
export function drawTitleCard(ctx, name, title, t, life = 3.3) {
  readScale(ctx);
  const a = fade(t, 0.2, life, 0.45);
  if (a <= 0) return;
  const px = textWidth(name, 3) <= VIEW_W - 12 ? 3 : 2;
  const w = textWidth(name, px);
  // (the middle of both lines, the plate as wide as the longer one)
  const wide = Math.max(w, textWidth(title));
  const cx = Math.round(Math.max(VIEW_W * 0.4, wide / 2 + 7));
  ctx.save();
  ctx.globalAlpha = a;
  // a dark plate sliding in from the left
  const q = ease(t / 0.3);
  const right = (cx + Math.max(w / 2 + 16, textWidth(title) / 2 + 20)) * q;
  ctx.fillStyle = 'rgba(11, 15, 28, 0.5)';
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.lineTo(right, 24);
  ctx.lineTo(right - 12, 64);
  ctx.lineTo(0, 64);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 85, 63, 0.8)';
  ctx.fillRect(0, 64, Math.max(0, right - 12), 0.35);
  bigText(ctx, name, cx - (1 - q) * 20, 30, px, PAL.amber, (t - 0.35) / 0.7);
  // a rule drawn out under the name, its head glowing
  const r = ease((t - 0.45) / 0.45);
  const x0 = cx - w / 2;
  const y = 30 + px * 5 + 4;
  ctx.fillStyle = 'rgba(227, 168, 87, 0.75)';
  ctx.fillRect(x0, y, w * r, 0.3);
  if (r > 0 && r < 1) glow(ctx, x0 + w * r, y, 5, 3, '#ffcf8a', 0.6);
  // the title, typed out
  typed(ctx, title, Math.floor((t - 0.6) * 34), cx - textWidth(title) / 2, y + 3, PAL.cream);
  ctx.restore();
}

// ---------------------------------------------------------------- level clear
// s: { t (time on this screen), name, lives, bonusEach, score (final),
//      next (the line about what's next), time }
export function drawClear(ctx, s) {
  readScale(ctx);
  const t = s.t;
  const k = Math.min(1, t * 1.5);
  ctx.fillStyle = `rgba(11, 15, 28, ${0.55 * k})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // the panel
  const q = ease(t / 0.4);
  const x0 = 26;
  const x1 = VIEW_W - 26;
  const y0 = 72 - 50 * q;
  const y1 = 72 + 50 * q;
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(14, 18, 34, 0.82)';
  ctx.beginPath();
  ctx.moveTo(x0 + 5, y0);
  ctx.lineTo(x1, y0);
  ctx.lineTo(x1, y1 - 5);
  ctx.lineTo(x1 - 5, y1);
  ctx.lineTo(x0, y1);
  ctx.lineTo(x0, y0 + 5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(227, 168, 87, 0.55)';
  ctx.lineWidth = 0.3;
  ctx.stroke();
  // bright corners
  ctx.fillStyle = PAL.amberLight;
  ctx.fillRect(x0 + 5, y0 - 0.15, 8, 0.4);
  ctx.fillRect(x1 - 0.2, y1 - 13, 0.4, 8);
  ctx.restore();
  if (t < 0.35) return;
  bigText(ctx, 'LEVEL CLEAR', VIEW_W / 2, 28, 2, PAL.amber, (t - 0.4) / 0.7);
  outlinedCentered(ctx, s.name, VIEW_W / 2, 44, PAL.cream);
  ctx.fillStyle = 'rgba(227, 168, 87, 0.4)';
  ctx.fillRect(x0 + 10, 54, x1 - x0 - 20, 0.25);
  const row = (label, value, y, col) => {
    outlined(ctx, label, x0 + 10, y, PAL.textDim);
    outlined(ctx, value, x1 - 10 - textWidth(value), y, col);
  };
  if (t > 0.8) row('LIVES BONUS', `${s.lives} X ${s.bonusEach}`, 60, PAL.bluePale);
  if (t > 1.4) {
    // the score counts up to its total as the bonus is added
    const bonus = s.bonus ?? s.lives * s.bonusEach; // (what was really added)
    const shown = Math.round(s.score - bonus * (1 - ease((t - 1.4) / 0.7)));
    row('SCORE', String(shown).padStart(6, '0'), 72, PAL.amberLight);
  }
  if (t > 2) {
    ctx.fillStyle = 'rgba(227, 168, 87, 0.4)';
    ctx.fillRect(x0 + 10, 84, x1 - x0 - 20, 0.25);
    outlinedCentered(ctx, s.next, VIEW_W / 2, 90, PAL.textDim);
  }
  if (t > 3) {
    const on = Math.floor(s.time * 2.5) % 2 === 0;
    if (on) outlinedCentered(ctx, 'TAP TO CONTINUE', VIEW_W / 2, 106, PAL.amberLight);
  }
}
