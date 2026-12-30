import { PAL } from './config.js?v=0.69.0';
import { drawText, textWidth } from './font.js?v=0.69.0';
import { useDetail, crispOf } from './detail.js?v=0.69.0';
import { newPicture } from './picture.js?v=0.69.0';
import { softLight } from './fx.js?v=0.69.0';
import { gearArt } from './gear.js?v=0.69.0';
import { art } from './models.js?v=0.69.0';
import { look, isNew } from './look.js?v=0.69.0';
import { LEVELS } from './levels.js?v=0.69.0';
import { titleLogoStacked, cover } from './titleart.js?v=0.69.0';
import { save, bestScore } from './save.js?v=0.69.0';

// The menus in the new look (v0.65.0). menu.js still decides which buttons
// there are and what they do; this file says where they go (`place`) and draws
// the screens (`drawMenu`): dark metal and glass with thin amber edges, over
// the hangar painting made very soft and dark.
//
// Everything is in game pixels, but a menu may use the whole width of the
// phone: menu.view = { L, R } is how far left and right of the 208-wide game
// screen it reaches, clear of a camera cutout (main.js sets it).
//
// A menu hardly ever changes, so each screen is painted once into one picture
// the size of the screen (`layer`) and copied every frame; it's painted again
// only when something on it changes. A finger on a button is drawn on top.
// While the screen has just changed, menu.slide (change.js) says how far off
// its place it is and how solid.

// Each world as the game draws it, its boss in front, side by side (made by
// tools/look/bake-worlds.mjs): 120 x 144 game pixels, 4 sharp ones each.
const POSTER_W = 480;
const POSTER_H = 576;
let posters = null;
let postersReady = false;
function loadPosters() {
  if (posters) return;
  posters = new Image();
  posters.src = 'img/worlds.jpg?v=0.69.0';
  posters.decode().then(() => (postersReady = true), () => {}); // (none: dark cards with their names)
}
if (isNew()) loadPosters();
// A piece of world i's poster (sx, sy, sw, sh in its sharp pixels) at x, y.
const hasPoster = (i) => postersReady && i >= 0 && (i + 1) * POSTER_W <= posters.width;
function poster(c, i, sx, sy, sw, sh, x, y, w, h) {
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'medium';
  c.drawImage(posters, i * POSTER_W + sx, sy, sw, sh, x, y, w, h);
}

const LINE = 'rgba(227, 168, 87, 0.55)';
const lights = {};
function glow(c, x, y, rx, ry, hex, a) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = a;
  c.drawImage(lights[hex] || (lights[hex] = softLight(hex, 256)), x - rx, y - ry, rx * 2, ry * 2);
  c.restore();
}
const pad6 = (n) => String(n).padStart(6, '0');
// The largest size (up to px) at which a line fits in w.
const fit = (s, w, px = 1) => Math.min(px, w / textWidth(s, 1));
const mid = (c, s, x, y, col, px = 1, wt = 1) => drawText(c, s, x - textWidth(s, px) / 2, y, col, px, wt);
const right = (c, s, x, y, col, px = 1) => drawText(c, s, x - textWidth(s, px), y, col, px);

// A box with its top-left and bottom-right corners cut off.
export function cut(c, x, y, w, h, s) {
  c.beginPath();
  c.moveTo(x + s, y);
  c.lineTo(x + w, y);
  c.lineTo(x + w, y + h - s);
  c.lineTo(x + w - s, y + h);
  c.lineTo(x, y + h);
  c.lineTo(x, y + s);
  c.closePath();
}
// Dark glass in a thin metal frame, amber where the light catches it.
export function panel(c, x, y, w, h, { s = 4, a = 0.8, edge = LINE, corner = PAL.amberLight } = {}) {
  cut(c, x - 0.5, y - 0.5, w + 1, h + 1, s);
  c.fillStyle = 'rgba(6, 8, 16, 0.85)';
  c.fill();
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, `rgba(38, 46, 74, ${a})`);
  g.addColorStop(0.12, `rgba(24, 30, 52, ${a})`);
  g.addColorStop(1, `rgba(13, 17, 32, ${a})`);
  cut(c, x, y, w, h, s);
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 0.4;
  c.strokeStyle = edge;
  cut(c, x + 0.2, y + 0.2, w - 0.4, h - 0.4, s);
  c.stroke();
  if (corner) {
    c.strokeStyle = corner;
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(x + 0.3, y + s + 6);
    c.lineTo(x + 0.3, y + s);
    c.lineTo(x + s, y + 0.3);
    c.lineTo(x + s + 6, y + 0.3);
    c.moveTo(x + w - 0.3, y + h - s - 6);
    c.lineTo(x + w - 0.3, y + h - s);
    c.lineTo(x + w - s, y + h - 0.3);
    c.lineTo(x + w - s - 6, y + h - 0.3);
    c.stroke();
  }
}
// kind: 'main' (solid amber), 'plain' (dark glass), 'pressed' (a finger on it), 'off'
export function button(c, x, y, w, h, label, { kind = 'plain', sub = '', px = 1, s = 3, icon = '' } = {}) {
  const main = kind === 'main';
  const down = kind === 'pressed';
  if (main) glow(c, x + w / 2, y + h / 2, w * 0.62, h * 1.1, '#e39a4a', 0.28);
  if (down) glow(c, x + w / 2, y + h / 2, w * 0.7, h * 1.6, '#e39a4a', 0.5);
  cut(c, x - 0.5, y - 0.5, w + 1, h + 1, s);
  c.fillStyle = 'rgba(6, 8, 16, 0.9)';
  c.fill();
  const g = c.createLinearGradient(0, y, 0, y + h);
  const stops = main ? ['#f8dfa6', '#eab766', '#d3934a', '#b27237'] : down ? ['#c98f4a', '#8a5a2e', '#70461f', '#8a5a2e'] : ['rgba(52,63,102,.92)', 'rgba(32,40,68,.88)', 'rgba(22,28,50,.88)', 'rgba(15,19,36,.9)'];
  [0, 0.14, 0.7, 1].forEach((q, i) => g.addColorStop(q, stops[i]));
  cut(c, x, y, w, h, s);
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 0.4;
  c.strokeStyle = main ? '#fff0c8' : down ? PAL.amberLight : kind === 'off' ? 'rgba(90,106,154,.4)' : LINE;
  cut(c, x + 0.2, y + 0.2, w - 0.4, h - 0.4, s);
  c.stroke();
  if (!main && kind !== 'off') { // (a lit strip down the left edge)
    c.fillStyle = down ? '#fff0c8' : PAL.amber;
    c.fillRect(x + 0.2, y + s + 0.6, 0.9, h - s - 1.4);
  }
  const col = main ? '#2a1708' : down ? '#fff3d6' : kind === 'off' ? '#5a6484' : PAL.cream;
  const cx = x + w / 2 + (icon ? 3 : 0);
  if (sub) {
    const q = fit(label, w - 12, 1.5);
    mid(c, label, cx, y + h / 2 - 7.2, col, q);
    mid(c, sub, cx, y + h / 2 + 3.4, main ? '#6a3f16' : PAL.textDim, fit(sub, w - 10, 0.85));
  } else mid(c, label, cx, y + h / 2 - 2.5 * px, col, fit(label, w - 8, px));
  if (icon === 'back') {
    c.strokeStyle = PAL.amberLight;
    c.lineWidth = 1.1;
    c.beginPath();
    const ax = cx - textWidth(label, px) / 2 - 7;
    c.moveTo(ax + 3, y + h / 2 - 3);
    c.lineTo(ax, y + h / 2);
    c.lineTo(ax + 3, y + h / 2 + 3);
    c.stroke();
  }
}
// The screen's name across the top, a thin line under it.
function header(c, v, name) {
  const w = textWidth(name, 2);
  const x = 104 - w / 2;
  drawText(c, name, x, 5, '#0b0f1c', 2, 1.6);
  drawText(c, name, x + 0.7, 5.7, '#5e1b22', 2);
  drawText(c, name, x, 5, PAL.amber, 2);
  // (the letters catch the light along their tops)
  c.save();
  c.beginPath();
  c.rect(x - 2, 3, w + 4, 4.6);
  c.clip();
  drawText(c, name, x, 5, PAL.amberLight, 2);
  c.restore();
  const g = c.createLinearGradient(v.L, 0, v.R, 0);
  g.addColorStop(0, 'rgba(227,168,87,0)');
  g.addColorStop(0.5, 'rgba(242,207,138,.95)');
  g.addColorStop(1, 'rgba(227,168,87,0)');
  c.fillStyle = g;
  c.fillRect(v.L, 18.6, v.R - v.L, 0.5);
}
function padlock(c, x, y, k = 1) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.lineWidth = 1.4;
  c.strokeStyle = '#0b0f1c';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, -2.5, 3, Math.PI, 0);
  c.lineTo(3, 0);
  c.moveTo(-3, -2.5);
  c.lineTo(-3, 0);
  c.stroke();
  c.strokeStyle = '#b9c2d6';
  c.lineWidth = 1.4;
  c.stroke();
  c.fillStyle = '#0b0f1c';
  c.fillRect(-5.3, -0.8, 10.6, 8.6);
  const g = c.createLinearGradient(0, 0, 0, 7);
  g.addColorStop(0, PAL.amberLight);
  g.addColorStop(0.3, PAL.amber);
  g.addColorStop(1, PAL.amberDark);
  c.fillStyle = g;
  c.fillRect(-4.6, -0.1, 9.2, 7.2);
  c.fillStyle = '#2a1708';
  c.beginPath();
  c.arc(0, 2.7, 1.2, 0, 7);
  c.fill();
  c.fillRect(-0.5, 3, 1, 2.4);
  c.restore();
}

// ------------------------------------------------------------- the screens
function title(c) {
  c.drawImage(titleLogoStacked(), 3, 5);
  const best = bestScore();
  if (!best) return;
  panel(c, 14, 55, 78, 12, { s: 2.5, a: 0.55, corner: null });
  drawText(c, 'BEST', 20, 58.6, PAL.textDim, 0.95);
  right(c, pad6(best), 87, 58.6, PAL.amberLight, 0.95);
}

// A world's name on two lines, as even as can be (one word: one line).
function twoLines(name) {
  const w = name.split(' ');
  let best = [name];
  for (let i = 1; i < w.length; i++) {
    const two = [w.slice(0, i).join(' '), w.slice(i).join(' ')];
    const long = (l) => Math.max(...l.map((t) => t.length));
    if (long(two) < long(best)) best = two;
  }
  return best;
}
// Where the Levels screen's cards go.
function cards(v, n) {
  const gap = 4;
  const w = (v.R - v.L - 10 - gap * (n - 1)) / n;
  return { x: (i) => v.L + 5 + i * (w + gap), y: 24, w, h: 107 };
}
function levels(c, v, { bosses, soon }) {
  header(c, v, 'SELECT LEVEL');
  const reached = save.reached;
  const list = Array.from({ length: LEVELS.length + soon }, (_, i) => {
    const lv = LEVELS[i];
    return lv ? { name: twoLines(lv.name), boss: lv.boss ? bosses[lv.boss] : 'COMING SOON' } : { name: ['???'], boss: '' };
  });
  const n = list.length;
  const { x: at, y, w, h } = cards(v, n);
  const pic = 74;
  const px = Math.min(...list.map((l) => Math.min(...l.name.map((t) => fit(t, w - 6, 1)))));
  const pb = Math.min(...list.map((l) => (l.boss ? fit(l.boss, w - 5, 0.75) : 1)));
  { // (the furthest world you've reached glows)
    const x = at(reached - 1);
    for (let i = 0; i < 2; i++) glow(c, x + w / 2, y + h / 2, w * 0.95, h * 0.75, '#e39a4a', 0.8);
  }
  list.forEach(({ name, boss }, i) => {
    const x = at(i);
    const lv = LEVELS[i];
    const open = !!lv && i < reached;
    const next = !lv && save.finished; // (only someone who has finished the last level learns it's the last for now)
    const now = i === reached - 1;
    
    panel(c, x, y, w, h, { s: 4, a: 1, edge: now ? PAL.amberLight : open ? LINE : 'rgba(90,106,154,.35)', corner: open ? PAL.amberLight : null });
    // its picture
    c.save();
    cut(c, x + 1, y + 1, w - 2, pic, 3.4);
    c.lineTo(x + 1, y + pic + 1);
    c.clip();
    if (hasPoster(i)) {
      const sw = Math.min(POSTER_W, (POSTER_H * (w - 2)) / pic);
      const sh = (sw * pic) / (w - 2);
      poster(c, i, (POSTER_W - sw) / 2, POSTER_H - sh, sw, sh, x + 1, y + 1, w - 2, pic);
      if (!open) {
        // (grey and dark until you've reached it)
        c.globalCompositeOperation = 'saturation';
        c.fillStyle = 'rgba(128, 128, 128, 0.8)';
        c.fillRect(x + 1, y + 1, w - 2, pic);
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = 'rgba(8, 11, 24, 0.6)';
        c.fillRect(x + 1, y + 1, w - 2, pic);
      }
    } else {
      const g = c.createRadialGradient(x + w / 2, y + pic / 2, 2, x + w / 2, y + pic / 2, pic * 0.7);
      g.addColorStop(0, '#232b49');
      g.addColorStop(1, '#0a0d19');
      c.fillStyle = g;
      c.fillRect(x, y, w, pic + 1);
      if (!lv) mid(c, '?', x + w / 2 + 2.6, y + 15, 'rgba(90,106,154,.3)', 7.5);
    }
    // darker towards the words
    const g = c.createLinearGradient(0, y + pic - 16, 0, y + pic + 1);
    g.addColorStop(0, 'rgba(13,17,32,0)');
    g.addColorStop(1, 'rgba(13,17,32,.95)');
    c.fillStyle = g;
    c.fillRect(x, y + pic - 16, w, 18);
    c.restore();
    if (now) {
      cut(c, x + 0.3, y + 0.3, w - 0.6, h - 0.6, 4);
      c.lineWidth = 0.9;
      c.strokeStyle = PAL.amberLight;
      c.stroke();
    }
    if (!open && !next) padlock(c, x + w / 2, y + pic / 2 - 2, 1.35);
    // its number, on a tab in the corner
    cut(c, x + w - 13, y, 13, 11, 0);
    c.fillStyle = open ? PAL.amber : '#2b3352';
    c.beginPath();
    c.moveTo(x + w - 14, y);
    c.lineTo(x + w, y);
    c.lineTo(x + w, y + 12);
    c.lineTo(x + w - 10, y + 12);
    c.closePath();
    c.fill();
    mid(c, String(i + 1), x + w - 5.6, y + 2.6, open ? '#2a1708' : '#8a93b0', 1.3);
    // the words
    const ty = y + pic + (name.length > 1 ? 3 : 6.5);
    name.forEach((s, j) => mid(c, s, x + w / 2, ty + j * 7.2, open ? PAL.cream : '#7e88a6', px));
    c.fillStyle = open ? 'rgba(227,168,87,.5)' : 'rgba(90,106,154,.35)';
    c.fillRect(x + 8, y + pic + 19, w - 16, 0.4);
    const say = lv ? 'BOSS' : next ? 'COMING SOON' : 'LOCKED';
    mid(c, say, x + w / 2, y + pic + 21.4, open ? PAL.amberSoft : next ? PAL.amber : '#5a6484', 0.62);
    if (boss) mid(c, boss, x + w / 2, y + pic + 26, open ? PAL.bluePale : '#5a6484', pb);
  });
  mid(c, 'PRACTICE: PLAY ANY WORLD YOU HAVE REACHED. SCORES ARE NOT SAVED', 104, 135.5, PAL.textDim, Math.min(0.72, fit('PRACTICE: PLAY ANY WORLD YOU HAVE REACHED. SCORES ARE NOT SAVED', v.R - v.L - 10, 0.72)));
}

// (how far down its poster to start, so the whole boss shows above the name)
const BOSS_TOP = [40, 64, 32, 64];
function scores(c, v) {
  header(c, v, 'HIGH SCORES');
  const list = save.scores;
  const x = v.L + 8;
  const W = v.R - v.L - 16;
  const a = Math.round(W * 0.4);
  // the best run, over the world it ended on
  const top = list[0];
  const world = LEVELS[(top ? top.level : 1) - 1];
  glow(c, x + a / 2, 80, a * 0.75, 70, '#e39a4a', 0.3);
  panel(c, x, 25, a, 110, { a: 1, edge: PAL.amberLight });
  c.save();
  cut(c, x + 1, 26, a - 2, 108, 3.4);
  c.clip();
  if (world && hasPoster(world.number - 1)) {
    // (the whole width of it, or on a wide card as much as is 78 tall)
    const sh = Math.min(POSTER_H, (POSTER_W * 78) / (a - 2));
    const sw = (sh * (a - 2)) / 78;
    const from = Math.min(POSTER_H - sh, (BOSS_TOP[world.number - 1] ?? 64) * 4);
    poster(c, world.number - 1, (POSTER_W - sw) / 2, from, sw, sh, x + 1, 26, a - 2, 78);
  }
  const g = c.createLinearGradient(0, 40, 0, 104);
  g.addColorStop(0, 'rgba(13,17,32,.05)');
  g.addColorStop(0.55, 'rgba(13,17,32,.45)');
  g.addColorStop(1, 'rgba(13,17,32,1)');
  c.fillStyle = g;
  c.fillRect(x, 26, a, 78.5);
  c.fillStyle = '#0d1120';
  c.fillRect(x, 104, a, 32);
  c.fillStyle = 'rgba(11,15,28,.82)'; // (a dark band behind the title)
  c.fillRect(x, 26, a, 13);
  c.fillStyle = LINE;
  c.fillRect(x, 39, a, 0.4);
  c.restore();
  const cx = x + a / 2;
  mid(c, 'TOP SCORE', cx, 30, PAL.amberLight, 1);
  const who = top ? top.name : '---';
  const big = Math.min(2.2, fit(who, a - 14, 2.2));
  mid(c, who, cx, 93.5 - big * 2.5, '#0b0f1c', big, 1.7);
  mid(c, who, cx, 93.5 - big * 2.5, top ? PAL.cream : '#7e88a6', big);
  mid(c, top ? pad6(top.score) : '------', cx, 105, top ? PAL.amber : '#465070', Math.min(2, fit('000000', a - 14, 2)));
  const where = top ? `LEVEL ${top.level}${world ? '  ' + world.name : ''}` : 'NO SCORES YET';
  mid(c, where, cx, 122, PAL.bluePale, fit(where, a - 12, 0.75));
  // the rest
  const bx = x + a + 5;
  const b = W - a - 5;
  panel(c, bx, 25, b, 110);
  for (let i = 1; i < 10; i++) {
    const y = 30.4 + (i - 1) * 11.7;
    const r = list[i];
    if (i % 2) {
      c.fillStyle = 'rgba(120,140,190,.09)';
      c.fillRect(bx + 3, y - 2.7, b - 6, 10.6);
    }
    const col = !r ? '#465070' : i < 3 ? PAL.amberLight : PAL.cream;
    right(c, String(i + 1), bx + 18, y, r ? PAL.amberSoft : '#465070');
    drawText(c, r ? r.name : '---', bx + 27, y, col);
    right(c, r ? pad6(r.score) : '------', bx + b - 28, y, col);
    if (r) {
      c.fillStyle = 'rgba(90,106,154,.35)';
      c.fillRect(bx + b - 21, y - 1.5, 14, 8);
      mid(c, 'L' + r.level, bx + b - 14, y + 0.4, PAL.bluePale, 0.8);
    }
  }
}

function icon(c, kind, x, y) {
  c.save();
  c.translate(x, y);
  c.fillStyle = c.strokeStyle = PAL.amberLight;
  c.lineWidth = 0.9;
  c.beginPath();
  if (kind === 'music') {
    c.arc(-2, 2.6, 1.5, 0, 7);
    c.arc(3, 1.6, 1.5, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(-0.9, 2.6); c.lineTo(-0.9, -3.4); c.lineTo(4.1, -4.4); c.lineTo(4.1, 1.6);
    c.stroke();
    c.fillRect(-0.9, -3.6, 5, 1.4);
  } else if (kind === 'sound') {
    c.moveTo(-4, -1.4); c.lineTo(-2, -1.4); c.lineTo(0.6, -3.8); c.lineTo(0.6, 3.8); c.lineTo(-2, 1.4); c.lineTo(-4, 1.4);
    c.fill();
    c.beginPath();
    c.arc(0.6, 0, 2.6, -0.8, 0.8);
    c.stroke();
    c.beginPath();
    c.arc(0.6, 0, 4.6, -0.8, 0.8);
    c.stroke();
  } else if (kind === 'radio') {
    // (a headset)
    c.arc(0, 0.4, 3.7, Math.PI, 0);
    c.moveTo(3.7, 1.6); c.quadraticCurveTo(3.7, 4.2, 0.8, 4.3);
    c.stroke();
    c.fillRect(-4.8, 0, 2.2, 3.4);
    c.fillRect(2.6, 0, 2.2, 3.4);
    c.fillRect(-0.9, 3.6, 1.9, 1.4);
  } else if (kind === 'vibrate') {
    c.strokeRect(-1.9, -3.8, 3.8, 7.6);
    c.moveTo(-3.6, -2.4); c.lineTo(-3.6, 2.4); c.moveTo(-5, -1.2); c.lineTo(-5, 1.2);
    c.moveTo(3.6, -2.4); c.lineTo(3.6, 2.4); c.moveTo(5, -1.2); c.lineTo(5, 1.2);
    c.stroke();
  } else if (kind === 'blood') {
    c.fillStyle = PAL.redSoft;
    c.moveTo(0, -4.4);
    c.bezierCurveTo(1, -2, 3.2, -0.2, 3.2, 1.6);
    c.arc(0, 1.6, 3.2, 0, Math.PI);
    c.bezierCurveTo(-3.2, -0.2, -1, -2, 0, -4.4);
    c.fill();
  } else {
    for (let i = 0; i < 8; i++) {
      const q = (i * Math.PI) / 4;
      const r = i % 2 ? 3 : 4.6;
      c.moveTo(Math.cos(q) * 1.4, Math.sin(q) * 1.4);
      c.lineTo(Math.cos(q) * r, Math.sin(q) * r);
    }
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 1.4, 0, 7);
    c.fill();
  }
  c.restore();
}
// (the score just saved blinks)
function scoresLive(c, v, { place, lit }) {
  if (!lit || !(place >= 0)) return;
  const x = v.L + 8;
  const a = Math.round((v.R - v.L - 16) * 0.4);
  c.fillStyle = 'rgba(242, 207, 138, 0.3)';
  if (place === 0) {
    cut(c, x + 1, 26, a - 2, 108, 3.4);
    c.globalAlpha = 0.5;
    c.fill();
    c.globalAlpha = 1;
  } else c.fillRect(x + a + 8, 27.7 + (place - 1) * 11.7, v.R - v.L - 27 - a, 10.6);
}
// Where the Options screen's rows and their controls go.
const ROWS = ['music', 'sound', 'radio', 'vibrate', 'blood', 'effects'];
function rows(v) {
  const W = Math.min(232, v.R - v.L - 12);
  const x = 104 - W / 2;
  return { W, x, y: (i) => 23.5 + i * 19.8, right: x + W - 6, step: 17, bar: 10.5, half: 27 };
}
const barsAt = (R) => R.right - R.step - 5 - 5 * R.bar;
function options(c, v, { canVibrate }) {
  header(c, v, 'OPTIONS');
  const R = rows(v);
  const { W, x } = R;
  const set = save.settings;
  const words = {
    music: ['MUSIC', ''], sound: ['SOUND', ''], radio: ['RADIO', 'YOUR CREW TALKING WHILE YOU FLY'],
    vibrate: ['VIBRATION', canVibrate ? 'FEEL EVERY PRESS AND EVERY HIT' : 'NOT AVAILABLE IN THIS BROWSER'],
    blood: ['BLOOD', 'OFF: NO BLOOD FROM CREATURES'], effects: ['EFFECTS', 'LOW: LIGHTER, FOR SLOWER PHONES'],
  };
  ROWS.forEach((id, i) => {
    const y = R.y(i);
    const [name, help] = words[id];
    panel(c, x, y, W, 17.8, { s: 3, corner: null });
    c.fillStyle = 'rgba(227,168,87,.1)';
    c.fillRect(x + 0.6, y + 3.4, 18, 13.8);
    icon(c, id, x + 10, y + 8.9);
    drawText(c, name, x + 24, y + (help ? 3.4 : 6.4), PAL.cream);
    if (help) drawText(c, help, x + 24, y + 11.3, PAL.textDim, Math.min(0.6, fit(help, W - 88, 0.6)));
    if (id === 'vibrate' && !canVibrate) right(c, 'NOT SUPPORTED', R.right, y + 7, '#5a6484', 0.7);
  });
}
// (the volume bars: drawn on top, as they change)
function optionsLive(c, v) {
  const R = rows(v);
  ['music', 'sound'].forEach((id, i) => {
    const y = R.y(i);
    for (let j = 0; j < 5; j++) {
      const on = j < save.settings[id];
      const h = 4.6 + j * 1.5;
      const X = barsAt(R) + j * R.bar;
      c.fillStyle = 'rgba(6,8,16,.9)';
      c.fillRect(X - 0.4, y + 14.4 - h - 0.4, 8.3, h + 0.8);
      const g = c.createLinearGradient(0, y + 14.4 - h, 0, y + 14.4);
      g.addColorStop(0, on ? '#ffe9b8' : '#2b3558');
      g.addColorStop(0.25, on ? PAL.amber : '#232c4a');
      g.addColorStop(1, on ? PAL.amberDark : '#1a2038');
      c.fillStyle = g;
      c.fillRect(X, y + 14.4 - h, 7.5, h);
    }
  });
}
// A switch: two halves, the one chosen lit.
function toggle(c, b, pressed) {
  const set = save.settings;
  const [no, yes, on] = b.id === 'effects' ? ['LOW', 'HIGH', set.effects !== 'low'] : ['OFF', 'ON', set[b.id] !== false];
  const w = b.w / 2;
  if (pressed) glow(c, b.x + w, b.y + b.h / 2, b.w * 0.8, b.h * 1.5, '#e39a4a', 0.5);
  [[no, !on], [yes, on]].forEach(([t, lit], i) => button(c, b.x + i * w, b.y, w, b.h, t, { kind: lit ? 'main' : 'off', s: 2, px: 0.9 }));
}

function help(c, v) {
  header(c, v, 'HOW TO PLAY');
  const k = look.k;
  const G = gearArt(k);
  const gap = 4;
  const x0 = v.L + 6;
  const W = v.R - v.L - 12;
  const w = (W - gap * 2) / 3;
  const h = 40;
  const still = (a) => a.frames.get(0);
  const cells = [
    ['STEER', 'LEFT THUMB', 'SLIDE ANYWHERE', (x, y) => {
      ring(c, x, y, 11, '#5a6a9a');
      c.fillStyle = '#7e8fbd'; // (the four ways, as on the real pad)
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(x, y);
        c.rotate((i * Math.PI) / 2);
        c.beginPath();
        c.moveTo(9.4, 0); c.lineTo(7.2, -1.8); c.lineTo(7.2, 1.8);
        c.fill();
        c.restore();
      }
      disc(c, x + 2.6, y - 2.6, 4.6, '#b9c7e2', '#5a6a9a');
    }],
    ['FIRE', 'RIGHT THUMB', 'HOLD IT DOWN', (x, y) => disc(c, x, y, 10, PAL.redSoft, PAL.redDark, 'FIRE', 0.6)],
    ['SPECIAL', 'RIGHT THUMB', 'TAP FOR BIG GUNS', (x, y) => {
      disc(c, x, y, 9, PAL.amber, PAL.amberDark, '');
      drawPic(c, G.capsule.laser[1], x, y, 1);
    }],
    ['CARGO PODS', 'SHOOT THEM OPEN', 'THEY CARRY ITEMS', (x, y) => drawPic(c, still(art('carrier', k)), x, y, 1.4)],
    ['POWER-UPS', 'ROUND: THEY WORK', 'AS YOU GRAB THEM', (x, y) => ['shield', 'repair', 'spread', 'rapid'].forEach((k, i) => drawPic(c, G.orb[k][1], x + (i % 2 ? 5 : -5), y + (i > 1 ? 5 : -5), 1))],
    ['WEAPONS', 'SQUARE: CARRY ONE', 'A IS MORE AMMO', (x, y) => ['bomb', 'rockets', 'laser', 'ammo'].forEach((k, i) => drawPic(c, G.capsule[k][1], x + (i % 2 ? 5 : -5), y + (i > 1 ? 5 : -5), 1))],
  ];
  const small = Math.min(0.6, fit('SQUARE: CARRY ONE', w - 34, 0.66));
  cells.forEach(([name, a, b, pic], i) => {
    const x = x0 + (i % 3) * (w + gap);
    const y = 24 + Math.floor(i / 3) * (h + 2.5) * 0.86;
    const hh = h * 0.86;
    panel(c, x, y, w, hh, { s: 3, corner: null });
    c.fillStyle = 'rgba(120,140,190,.08)';
    c.fillRect(x + 0.5, y + 3.4, 27, hh - 4);
    pic(x + 14, y + hh / 2);
    drawText(c, name, x + 31, y + 5.5, PAL.amberLight, Math.min(0.95, fit('CARGO PODS', w - 34, 0.95)));
    drawText(c, a, x + 31, y + 16, PAL.cream, small);
    drawText(c, b, x + 31, y + 23, PAL.textDim, small);
  });
  // The rule about bosses, with a real one.
  const y = 97.5;
  const hh = 40;
  panel(c, x0, y, W, hh, { s: 4, edge: PAL.amberLight });
  const pw = Math.min(104, W * 0.36);
  const z = pw / 74; // (74 game pixels of its poster, from its core back)
  c.save();
  cut(c, x0 + 1, y + 1, pw, hh - 2, 3.4);
  c.clip();
  if (hasPoster(1)) poster(c, 1, 14 * 4, 91 * 4, 74 * 4, ((hh - 2) / z) * 4, x0 + 1, y + 1, pw, hh - 2);
  const g = c.createLinearGradient(x0 + pw * 0.7, 0, x0 + pw + 1, 0);
  g.addColorStop(0, 'rgba(18,23,42,0)');
  g.addColorStop(1, 'rgba(18,23,42,1)');
  c.fillStyle = g;
  c.fillRect(x0, y, pw + 2, hh);
  c.restore();
  // (its core, ringed)
  const px = x0 + 1 + (32.4 - 14) * z;
  const py = y + 1 + (105.6 - 91) * z;
  if (hasPoster(1)) {
    c.lineWidth = 0.9;
    c.strokeStyle = '#fff3d6';
    c.beginPath();
    c.arc(px, py, 12.5, 0, 7);
    c.stroke();
    glow(c, px, py, 16, 16, '#ffb050', 0.6);
  }
  const tx = x0 + pw + 8;
  const tw = W - pw - 14;
  drawText(c, 'BOSSES WEAR ARMOUR', tx, y + 6, PAL.amberLight, fit('BOSSES WEAR ARMOUR', tw, 1.15));
  const p2 = Math.min(0.75, fit('SHOOT THE GLOWING WEAK SPOT WHEN IT OPENS', tw, 0.75));
  drawText(c, 'SHOOT THE GLOWING WEAK SPOT WHEN IT OPENS', tx, y + 19, PAL.cream, p2);
  drawText(c, 'EVERY ATTACK GIVES A WARNING FIRST', tx, y + 28, PAL.textDim, p2);
}
function drawPic(c, im, x, y, k) {
  c.imageSmoothingEnabled = false;
  c.drawImage(im.hi || im, x - (im.width * k) / 2, y - (im.height * k) / 2, im.width * k, im.height * k);
}
function ring(c, x, y, r, col) {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = 'rgba(52,64,106,.45)';
  c.fill();
  c.lineWidth = 0.8;
  c.strokeStyle = col;
  c.stroke();
}
function disc(c, x, y, r, top, foot, label, px = 0.7) {
  c.beginPath();
  c.arc(x, y, r + 0.7, 0, 7);
  c.fillStyle = '#080b16';
  c.fill();
  const g = c.createLinearGradient(0, y - r, 0, y + r);
  g.addColorStop(0, top);
  g.addColorStop(1, foot);
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = g;
  c.fill();
  if (label) mid(c, label, x, y - 2.5 * px, '#fff3e0', px);
}

const PAUSE = { x: 38, w: 132 };
function pause(c, v, { level }) {
  const { x, w: W } = PAUSE;
  panel(c, x, 8, W, 129, { s: 6, a: 0.86 });
  mid(c, 'PAUSED', 104.6, 15, '#5e1b22', 2);
  mid(c, 'PAUSED', 104, 14.4, PAL.amber, 2);
  const lv = LEVELS[(level || 1) - 1];
  const where = `LEVEL ${lv.number}  ${lv.name}`;
  mid(c, where, 104, 29, PAL.bluePale, fit(where, W - 20, 0.75));
  c.fillStyle = LINE;
  c.fillRect(x + 12, 36, W - 24, 0.4);
}
const OVER = { x: 20, w: 168 };
function gameover(c, v, { score, quip, place, newBest }) {
  const { x, w: W } = OVER;
  glow(c, 104, 40, 130, 60, '#8a2a24', 0.55);
  panel(c, x, 10, W, newBest ? 106 : 124, { // (one button to come, or two)
    s: 6, a: 0.84, edge: 'rgba(208,122,94,.65)', corner: PAL.redSoft });
  mid(c, 'GAME OVER', 105, 19.5, '#5e1b22', 2.6);
  mid(c, 'GAME OVER', 104, 18.5, PAL.amber, 2.6);
  if (quip) mid(c, quip, 104, 39, PAL.redSoft, fit(quip, W - 16, 0.95));
  panel(c, x + 14, 50, W - 28, 24, { s: 3, a: 0.6, corner: null, edge: 'rgba(90,106,154,.4)' });
  const saved = place >= 0;
  drawText(c, 'SCORE', x + 22, saved ? 55 : 59.5, PAL.textDim);
  if (saved) drawText(c, `NUMBER ${place + 1}`, x + 22, 64.5, PAL.amberLight, 0.8);
  right(c, pad6(score || 0), x + W - 22, 57, PAL.cream, 2);
}
// Where the name-entry screen's keys go: three rows of nine.
function keys(v) {
  const W = Math.min(236, v.R - v.L - 6);
  const x = 104 - W / 2;
  const w = (W - 24 - 8 * 2.4) / 9;
  return { W, x, w, h: 18, at: (i) => [x + 12 + (i % 9) * (w + 2.4), 51 + Math.floor(i / 9) * 20.5] };
}
function entry(c, v, { score }) {
  const { W, x } = keys(v);
  panel(c, x, 4, W, 136, { s: 6, a: 0.88 });
  mid(c, 'NEW HIGH SCORE', 104.6, 10.6, '#5e1b22', 1.7);
  mid(c, 'NEW HIGH SCORE', 104, 10, PAL.amber, 1.7);
  drawText(c, 'SCORE', x + 12, 29.5, PAL.textDim, 0.8);
  drawText(c, pad6(score || 0), x + 12, 37, PAL.amberLight, 1.5);
}
// (eight places for a name, the next one lit: drawn on top, as they change)
function entryLive(c, v, { name, lit }) {
  const { W, x } = keys(v);
  const s = 14.6;
  const nx = x + W - 12 - 8 * s + 2;
  for (let i = 0; i < 8; i++) {
    const X = nx + i * s;
    const on = i === name.length;
    c.fillStyle = 'rgba(6,8,16,.85)';
    c.fillRect(X, 28, s - 2, 17);
    c.lineWidth = 0.4;
    c.strokeStyle = on ? PAL.amberLight : 'rgba(90,106,154,.5)';
    c.strokeRect(X + 0.2, 28.2, s - 2.4, 16.6);
    if (name[i]) mid(c, name[i], X + s / 2 - 0.1, 32, PAL.cream, 1.8);
    if (on && lit) {
      c.fillStyle = PAL.amber;
      c.fillRect(X + 2.5, 41.6, s - 7, 1.1);
    }
  }
}
// (a test link, ?level=2)
function quick(c, v, { level }) {
  c.drawImage(titleLogoStacked(), 54, 14);
  panel(c, 34, 72, 140, 44, { s: 5 });
  const lv = LEVELS[(level || 1) - 1];
  mid(c, `TEST START  LEVEL ${lv.number}`, 104, 80, PAL.bluePale, 0.9);
  mid(c, 'TAP TO START', 104, 96, PAL.amberLight, 1.5);
}
// (drawn afresh every frame, on top of the screen's picture)
const LIVE = { scores: scoresLive, options: optionsLive, entry: entryLive };
const SCREENS = { title, levels, scores, options, help, pause, gameover, entry, quick };

// ---------------------------------------------------- where the buttons go
// menu.js made the list (which buttons, what each does); each is given its
// place in the new look here. `m`: how far past its edge a tap still counts.
export function place(menu, B) {
  const v = menu.view;
  const s = menu.screen;
  const put = (b, x, y, w, h) => Object.assign(b, { x, y, w, h });
  if (s === 'title') {
    // One column at the right edge, clear of the painting's ship and worlds.
    const x = Math.max(110, v.R - 102);
    let y = (144 - (24 + (B.length - 1) * 17)) / 2;
    for (const b of B) {
      const h = b.kind === 'primary' ? 24 : 14;
      put(b, x, y, 92, h);
      y += h + 3;
    }
  } else if (s === 'levels') {
    const k = cards(v, B.length - 1);
    B.forEach((b, i) => b.id !== 'back' && put(b, k.x(i), k.y, k.w, k.h));
  } else if (s === 'options') {
    const R = rows(v);
    for (const b of B) {
      const y = R.y(ROWS.indexOf(b.id.replace(/[+-]$/, ''))) + 2.2;
      if (b.id.endsWith('+')) put(b, R.right - R.step, y, R.step, 13.4);
      else if (b.id.endsWith('-')) put(b, barsAt(R) - 5 - R.step, y, R.step, 13.4);
      else if (b.id !== 'back') put(b, R.right - R.half * 2, y, R.half * 2, 13.4);
    }
  } else if (s === 'talk') {
    for (const b of B) b.id === 'skip' ? Object.assign(put(b, v.R - 47, 5, 34, 12), { m: 9 }) : put(b, v.L - 80, -10, v.R - v.L + 160, 164); // (a tap anywhere goes on)
  } else if (s === 'pause') {
    B.forEach((b, i) => put(b, PAUSE.x + 11, i ? 48 + i * 17 : 41, PAUSE.w - 22, i ? 14 : 20));
  } else if (s === 'gameover') {
    B.forEach((b, i) => put(b, OVER.x + 14, i ? 110 : 80, OVER.w - 28, i ? 15 : 25));
  } else if (s === 'entry') {
    const k = keys(v);
    B.forEach((b, i) => (b.id === 'ok' ? put(b, 60, 115, 88, 18) : put(b, ...k.at(i), k.w, k.h)));
    for (const b of B) {
      if (b.id === 'ok') b.label = 'SAVE';
      if (b.id === 'del') b.m = 10; // (there's room round it)
    }
  }
  for (const b of B) if (b.id === 'back') Object.assign(put(b, v.L + 4, 4, 44, 13), { m: 8 });
  return B;
}
const SWITCHES = new Set(['radio', 'vibrate', 'blood', 'effects']);
// (buttons whose looks change while their screen is up: drawn on top)
const changes = (b) => SWITCHES.has(b.id) || b.label === 'SAVE';
function drawOne(c, b, pressed) {
  if (b.kind === 'none') return;
  if (b.kind === 'row' || b.kind === 'rowOff') {
    if (!pressed) return; // (a world's card: levels() draws it)
    cut(c, b.x, b.y, b.w, b.h, 4);
    c.fillStyle = 'rgba(242, 207, 138, 0.2)';
    c.fill();
    c.lineWidth = 1.2;
    c.strokeStyle = '#fff0c8';
    c.stroke();
    return;
  }
  if (SWITCHES.has(b.id)) return toggle(c, b, pressed);
  const key = b.kind === 'key';
  const step = /[+-]$/.test(b.id);
  button(c, b.x, b.y, b.w, b.h, b.label, {
    kind: pressed ? 'pressed' : b.kind === 'primary' ? 'main' : b.kind === 'off' ? 'off' : 'plain',
    sub: b.sub,
    px: step ? 1.4 : key ? (b.label.length > 1 ? 0.9 : 1.35) : b.id === 'ok' || b.id === 'resume' ? 1.4 : 1,
    s: key || step ? 2.2 : 3,
    icon: b.id === 'back' ? 'back' : '',
  });
}

// ------------------------------------------------------- drawing a screen
let layer = null; // { pic, c, key }
let soft = null; // the hangar painting, very soft and dark, a few hundred pixels across
function backdrop(c, w, h) {
  if (!cover.menu) {
    c.fillStyle = '#080b18';
    c.fillRect(0, 0, w, h);
    return;
  }
  if (!soft) {
    // (made tiny, then stretched back up: soft, on every phone)
    const small = newPicture(60, 28);
    const x = small.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(cover.menu, 0, 0, 60, 28);
    soft = newPicture(480, 224);
    const y = soft.getContext('2d');
    y.imageSmoothingEnabled = true;
    y.imageSmoothingQuality = 'high';
    y.drawImage(small, -10, -5, 500, 234);
    y.fillStyle = 'rgba(8, 11, 24, 0.66)';
    y.fillRect(0, 0, 480, 224);
  }
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'low';
  c.drawImage(soft, 0, 0, w, h);
}
// ctx: the screen, its transform set to game pixels. menu.over: the game is
// showing behind (paused, or over); otherwise the soft hangar is.
export function drawMenu(ctx, menu) {
  loadPosters();
  const s = menu.screen;
  const m = crispOf(ctx);
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const v = menu.view;
  const blink = (rate) => Math.floor(menu.t * rate) % 2 === 0;
  const info = menu.info;
  const with_ = {
    bosses: menu.bosses, soon: menu.soon, canVibrate: menu.hooks.canVibrate,
    score: info.score, newBest: info.newBest, quip: info.quip, place: info.place, level: info.level,
    name: menu.entry ? menu.entry.name : '',
    lit: s === 'entry' ? blink(2.5) : s === 'scores' && info.place >= 0 ? blink(3) : false,
  };
  const B = menu.buttons();
  const glass = s === 'title' && !!cover.menu; // (over its own painting)
  const key = [s, W, H, m.a, m.e, m.f, v.L, v.R, menu.over, glass, !!cover.menu, postersReady, look.k, save.reached, save.finished, bestScore(),
    JSON.stringify([with_.score, with_.newBest, with_.quip, with_.place, with_.level, s === 'scores' && save.scores]),
    B.map((b) => (changes(b) ? '' : b.id + b.label + b.sub + b.kind)).join()].join('|');
  // (darker where the screen's words lie on the game itself)
  const dark = s === 'options' || s === 'help' ? 0.9 : 0.66;
  const shade = (a) => `rgba(8, 11, 22, ${a})`;
  if (!layer || layer.key !== key) {
    if (!layer || layer.pic.width !== W || layer.pic.height !== H) {
      const pic = newPicture(W, H);
      layer = { pic, c: useDetail(pic.getContext('2d')) };
    }
    const c = layer.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    c.imageSmoothingEnabled = true;
    if (menu.over) {
      c.fillStyle = shade(dark);
      c.fillRect(0, 0, W, H);
    } else if (!glass) backdrop(c, W, H);
    c.setTransform(m.a, 0, 0, m.a, m.e, m.f);
    SCREENS[s](c, v, with_);
    for (const b of B) if (!changes(b)) drawOne(c, b, false);
    layer.key = key;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // (whole screen pixels: nothing goes soft while it moves)
  const dx = Math.round(menu.slide.x * m.a);
  const dy = Math.round(menu.slide.y * m.a);
  if (menu.slide.on && !glass) {
    // While it comes in, what's behind it is already as it will be (the game
    // exactly as dim: this shade and what there is yet of the picture's own).
    if (menu.over) {
      ctx.fillStyle = shade(1 - (1 - dark) / (1 - dark * menu.slide.a));
      ctx.fillRect(0, 0, W, H);
    } else {
      backdrop(ctx, W, H);
      ctx.imageSmoothingEnabled = false;
    }
  }
  ctx.globalAlpha = menu.slide.a * (glass ? cover.alpha : 1);
  ctx.drawImage(layer.pic, dx, dy);
  ctx.globalAlpha = menu.slide.a;
  ctx.setTransform(m.a, 0, 0, m.a, m.e + dx, m.f + dy);
  if (LIVE[s]) LIVE[s](ctx, v, with_);
  for (const b of B) if (changes(b)) drawOne(ctx, b, false);
  const down = menu.pressed && B.find((b) => b.id === menu.pressed);
  if (down) drawOne(ctx, down, true);
  ctx.globalAlpha = 1;
}
// The game's own button, for screens drawn elsewhere ("to be continued").
export const drawNewButton = drawOne;
// Lets go of the menu's picture while you play (it's as big as the screen).
export function forgetMenu() {
  layer = null;
}
export const SKINNED = new Set(Object.keys(SCREENS));
