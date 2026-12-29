// The menus in the new look (stage R6), drawn as a picture first.
// Everything is in game pixels; a menu may use the whole width of the phone:
// `v` = { L, R } is how far left and right of the 208-wide game screen it
// reaches (already clear of a camera cutout).
const ver = new URL(document.querySelector('script[type=module]').src).search;
const get = (n) => import(`/js/${n}.js${ver}`);
const { PAL } = await get('config');
const { drawText, textWidth } = await get('font');
const { softLight } = await get('fx');
const { gearArt } = await get('gear');
const { art } = await get('models');

const T = 144;
export const LINE = 'rgba(227, 168, 87, 0.55)';
const lights = {};
function glow(c, x, y, rx, ry, hex, a) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = a;
  c.drawImage(lights[hex] || (lights[hex] = softLight(hex, 256)), x - rx, y - ry, rx * 2, ry * 2);
  c.restore();
}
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
// kind: 'main' (solid amber), 'plain' (dark glass), 'pressed', 'off'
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
// The bar across the top: BACK on the left, the screen's name in the middle.
export function header(c, v, name, { back = true } = {}) {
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
  if (back) button(c, v.L + 4, 4, 44, 13, 'BACK', { icon: 'back' });
}
export function padlock(c, x, y, k = 1) {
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
export function title(c, v, { logo, best }) {
  c.drawImage(logo, 3, 5);
  panel(c, 14, 55, 78, 12, { s: 2.5, a: 0.55, corner: null });
  drawText(c, 'BEST', 20, 58.6, PAL.textDim, 0.95);
  right(c, best, 87, 58.6, PAL.amberLight, 0.95);
  const w = 92;
  const x = Math.max(110, v.R - w - 10);
  button(c, x, 20, w, 24, 'CONTINUE', { kind: 'main', sub: 'FROSTRING' });
  ['NEW GAME', 'LEVELS', 'HIGH SCORES', 'OPTIONS', 'HOW TO PLAY'].forEach((s, i) => button(c, x, 48 + i * 17, w, 14, s, { kind: s === 'LEVELS' ? 'pressed' : 'plain' }));
}

const WORLDS = [
  [['THE OUTER', 'BELT'], 'ROCKJAW'], [['RUST', 'MOON'], 'SIEGE CRAWLER'], [['FROSTRING'], 'GLACIER WARDEN'], [['THE WHITE', 'FRONT'], 'FROSTBREAKER'], [['???'], '???'],
];
export function levels(c, v, { worlds, reached }) {
  header(c, v, 'SELECT LEVEL');
  const n = WORLDS.length;
  const gap = 4;
  const x0 = v.L + 5;
  const w = (v.R - v.L - 10 - gap * (n - 1)) / n;
  const y = 24;
  const h = 107;
  const pic = 74;
  { // (the furthest world you've reached glows)
    const x = x0 + (reached - 1) * (w + gap);
    for (let i = 0; i < 2; i++) glow(c, x + w / 2, y + h / 2, w * 0.95, h * 0.75, '#e39a4a', 0.8);
  }
  WORLDS.forEach(([name, boss], i) => {
    const x = x0 + i * (w + gap);
    const open = i < reached;
    const now = i === reached - 1;
    
    panel(c, x, y, w, h, { s: 4, a: 1, edge: now ? PAL.amberLight : open ? LINE : 'rgba(90,106,154,.35)', corner: open ? PAL.amberLight : null });
    // its picture
    c.save();
    cut(c, x + 1, y + 1, w - 2, pic, 3.4);
    c.lineTo(x + 1, y + pic + 1);
    c.clip();
    const im = worlds[i];
    if (im) {
      const sw = Math.min(im.width, (im.height * (w - 2)) / pic);
      const sh = (sw * pic) / (w - 2);
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      if (!open) c.filter = 'saturate(0.25) brightness(0.42)';
      c.drawImage(im, (im.width - sw) / 2, im.height - sh, sw, sh, x + 1, y + 1, w - 2, pic);
      c.filter = 'none';
    } else {
      const g = c.createRadialGradient(x + w / 2, y + pic / 2, 2, x + w / 2, y + pic / 2, pic * 0.7);
      g.addColorStop(0, '#232b49');
      g.addColorStop(1, '#0a0d19');
      c.fillStyle = g;
      c.fillRect(x, y, w, pic + 1);
      mid(c, '?', x + w / 2 + 2.6, y + 15, 'rgba(90,106,154,.3)', 7.5);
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
    if (!open) padlock(c, x + w / 2, y + pic / 2 - 2, 1.35);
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
    const px = Math.min(...WORLDS.map(([a]) => Math.min(...a.map((s) => fit(s, w - 6, 1)))));
    const ty = y + pic + (name.length > 1 ? 3 : 6.5);
    name.forEach((s, j) => mid(c, s, x + w / 2, ty + j * 7.2, open ? PAL.cream : '#7e88a6', px));
    c.fillStyle = open ? 'rgba(227,168,87,.5)' : 'rgba(90,106,154,.35)';
    c.fillRect(x + 8, y + pic + 19, w - 16, 0.4);
    mid(c, open || im ? 'BOSS' : 'LOCKED', x + w / 2, y + pic + 21.4, open ? PAL.amberSoft : '#5a6484', 0.62);
    if (open || im) mid(c, boss, x + w / 2, y + pic + 26, open ? PAL.bluePale : '#5a6484', Math.min(0.75, fit('GLACIER WARDEN', w - 5, 0.75)));
  });
  mid(c, 'PRACTICE: PLAY ANY WORLD YOU HAVE REACHED. SCORES ARE NOT SAVED', 104, 135.5, PAL.textDim, Math.min(0.72, fit('PRACTICE: PLAY ANY WORLD YOU HAVE REACHED. SCORES ARE NOT SAVED', v.R - v.L - 10, 0.72)));
}

const pad6 = (n) => String(n).padStart(6, '0');
export function scores(c, v, { list, worlds }) {
  header(c, v, 'HIGH SCORES');
  const x = v.L + 8;
  const W = v.R - v.L - 16;
  const a = Math.round(W * 0.4);
  // the best run, over the world it ended on
  const [n, s, lv] = list[0];
  glow(c, x + a / 2, 80, a * 0.75, 70, '#e39a4a', 0.3);
  panel(c, x, 25, a, 110, { a: 1, edge: PAL.amberLight });
  c.save();
  cut(c, x + 1, 26, a - 2, 108, 3.4);
  c.clip();
  const im = worlds[lv - 1];
  const sw = im.width;
  const sh = (sw * 78) / (a - 2);
  c.imageSmoothingEnabled = true;
  c.drawImage(im, 0, im.height - sh, sw, sh, x + 1, 26, a - 2, 78);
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
  mid(c, n, cx, 88, '#0b0f1c', 2.2, 1.7);
  mid(c, n, cx, 88, PAL.cream, 2.2);
  mid(c, pad6(s), cx, 105, PAL.amber, 2);
  mid(c, 'LEVEL ' + lv + '  THE WHITE FRONT', cx, 122, PAL.bluePale, fit('LEVEL 4  THE WHITE FRONT', a - 12, 0.75));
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
    const col = r ? (i < 3 ? PAL.amberLight : PAL.cream) : '#465070';
    right(c, String(i + 1), bx + 18, y, r ? PAL.amberSoft : '#465070');
    drawText(c, r ? r[0] : '---', bx + 27, y, col);
    right(c, r ? pad6(r[1]) : '------', bx + b - 28, y, col);
    if (r) {
      c.fillStyle = 'rgba(90,106,154,.35)';
      c.fillRect(bx + b - 21, y - 1.5, 14, 8);
      mid(c, 'L' + r[2], bx + b - 14, y + 0.4, PAL.bluePale, 0.8);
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
export function options(c, v) {
  header(c, v, 'OPTIONS');
  const W = Math.min(232, v.R - v.L - 12);
  const x = 104 - W / 2;
  const rows = [
    ['music', 'MUSIC', '', 4], ['sound', 'SOUND', '', 4], ['vibrate', 'VIBRATION', 'FEEL EVERY PRESS AND EVERY HIT', true],
    ['blood', 'BLOOD', 'OFF: NO BLOOD FROM CREATURES', true], ['fx', 'EFFECTS', 'LOW: LIGHTER, FOR SLOWER PHONES', ['LOW', 'HIGH']],
  ];
  rows.forEach(([ic, name, help, val], i) => {
    const y = 25 + i * 22.6;
    panel(c, x, y, W, 20, { s: 3, corner: null });
    c.fillStyle = 'rgba(227,168,87,.1)';
    c.fillRect(x + 0.6, y + 3.4, 18, 16);
    icon(c, ic, x + 10, y + 10);
    drawText(c, name, x + 24, y + (help ? 4.2 : 7.5), PAL.cream);
    if (help) drawText(c, help, x + 24, y + 12.6, PAL.textDim, Math.min(0.6, fit(help, W - 88, 0.6)));
    const rx = x + W - 6;
    if (typeof val === 'number') {
      const w0 = 17;
      button(c, rx - w0, y + 3, w0, 14, '+', { px: 1.4, s: 2 });
      const bx = rx - w0 - 5 - 5 * 10.5;
      for (let j = 0; j < 5; j++) {
        const h = 5 + j * 1.6;
        const X = bx + j * 10.5;
        c.fillStyle = 'rgba(6,8,16,.9)';
        c.fillRect(X - 0.4, y + 16 - h - 0.4, 8.3, h + 0.8);
        const g = c.createLinearGradient(0, y + 16 - h, 0, y + 16);
        g.addColorStop(0, j < val ? '#ffe9b8' : '#2b3558');
        g.addColorStop(0.25, j < val ? PAL.amber : '#232c4a');
        g.addColorStop(1, j < val ? PAL.amberDark : '#1a2038');
        c.fillStyle = g;
        c.fillRect(X, y + 16 - h, 7.5, h);
      }
      button(c, bx - 5 - w0, y + 3, w0, 14, '-', { px: 1.4, s: 2 });
    } else {
      // two halves, the one chosen lit
      const [no, yes] = Array.isArray(val) ? val : ['OFF', 'ON'];
      const w1 = 27;
      button(c, rx - w1 * 2, y + 3, w1, 14, no, { kind: 'off', s: 2, px: 0.9 });
      button(c, rx - w1, y + 3, w1, 14, yes, { kind: 'main', s: 2, px: 0.9 });
    }
  });
}

export function help(c, v, { worlds }) {
  header(c, v, 'HOW TO PLAY');
  const G = gearArt(4);
  const gap = 4;
  const x0 = v.L + 6;
  const W = v.R - v.L - 12;
  const w = (W - gap * 2) / 3;
  const h = 40;
  const still = (a) => a.frames.get?.(0) ?? a.frames[0] ?? a.frames.at?.(0);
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
    ['CARGO PODS', 'SHOOT THEM OPEN', 'THEY CARRY ITEMS', (x, y) => drawPic(c, still(art('carrier', 4)), x, y, 1.4)],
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
  const im = worlds[1];
  const pw = Math.min(104, W * 0.36);
  c.save();
  cut(c, x0 + 1, y + 1, pw, hh - 2, 3.4);
  c.clip();
  c.imageSmoothingEnabled = true;
  const k = im.width / 120; // (sharp pixels a game pixel)
  const sw = 74 * k;
  c.drawImage(im, 14 * k, 91 * k, sw, (sw * (hh - 2)) / pw, x0 + 1, y + 1, pw, hh - 2);
  const g = c.createLinearGradient(x0 + pw * 0.7, 0, x0 + pw + 1, 0);
  g.addColorStop(0, 'rgba(18,23,42,0)');
  g.addColorStop(1, 'rgba(18,23,42,1)');
  c.fillStyle = g;
  c.fillRect(x0, y, pw + 2, hh);
  c.restore();
  // (its core, ringed)
  const z = pw / 74;
  const px = x0 + 1 + (32.4 - 14) * z;
  const py = y + 1 + (105.6 - 91) * z;
  c.lineWidth = 0.9;
  c.strokeStyle = '#fff3d6';
  c.beginPath();
  c.arc(px, py, 12.5, 0, 7);
  c.stroke();
  glow(c, px, py, 16, 16, '#ffb050', 0.6);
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

export function pause(c, v) {
  const W = 132;
  const x = 104 - W / 2;
  panel(c, x, 8, W, 129, { s: 6, a: 0.86 });
  mid(c, 'PAUSED', 104, 15, '#5e1b22', 2.03);
  mid(c, 'PAUSED', 103.4, 14.4, PAL.amber, 2);
  mid(c, 'LEVEL 2  RUST MOON', 104, 29, PAL.bluePale, 0.75);
  c.fillStyle = LINE;
  c.fillRect(x + 12, 36, W - 24, 0.4);
  button(c, x + 11, 41, W - 22, 20, 'RESUME', { kind: 'main', px: 1.4 });
  ['RESTART LEVEL', 'OPTIONS', 'HOW TO PLAY', 'QUIT TO TITLE'].forEach((s, i) => button(c, x + 11, 65 + i * 17, W - 22, 14, s));
}
export function gameover(c, v) {
  const W = 168;
  const x = 104 - W / 2;
  glow(c, 104, 40, 130, 60, '#8a2a24', 0.55);
  panel(c, x, 10, W, 124, { s: 6, a: 0.84, edge: 'rgba(208,122,94,.65)', corner: PAL.redSoft });
  mid(c, 'GAME OVER', 105, 19.5, '#5e1b22', 2.6);
  mid(c, 'GAME OVER', 104, 18.5, PAL.amber, 2.6);
  mid(c, 'THE MOON KEEPS ITS DEAD', 104, 39, PAL.redSoft, 0.95);
  panel(c, x + 14, 50, W - 28, 24, { s: 3, a: 0.6, corner: null, edge: 'rgba(90,106,154,.4)' });
  drawText(c, 'SCORE', x + 22, 59.5, PAL.textDim);
  right(c, '064350', x + W - 22, 57, PAL.cream, 2);
  button(c, x + 14, 80, W - 28, 25, 'CONTINUE', { kind: 'main', sub: 'BOSS  SCORE FROM 0' });
  button(c, x + 14, 110, W - 28, 15, 'QUIT TO TITLE');
}
export function entry(c, v, { name = 'NOVA' } = {}) {
  const W = Math.min(236, v.R - v.L - 6);
  const x = 104 - W / 2;
  panel(c, x, 4, W, 136, { s: 6, a: 0.88 });
  mid(c, 'NEW HIGH SCORE', 104.6, 10.6, '#5e1b22', 1.7);
  mid(c, 'NEW HIGH SCORE', 104, 10, PAL.amber, 1.7);
  drawText(c, 'SCORE', x + 12, 29.5, PAL.textDim, 0.8);
  drawText(c, '064350', x + 12, 37, PAL.amberLight, 1.5);
  // eight places for a name, one lit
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
    if (on) {
      c.fillStyle = PAL.amber;
      c.fillRect(X + 2.5, 41.6, s - 7, 1.1);
    }
  }
  const keys = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'DEL'];
  const kw = (W - 24 - 8 * 2.4) / 9;
  keys.forEach((k, i) => {
    const X = x + 12 + (i % 9) * (kw + 2.4);
    const Y = 51 + Math.floor(i / 9) * 20.5;
    button(c, X, Y, kw, 18, k, { s: 2.4, px: k === 'DEL' ? 0.9 : 1.35, kind: k === 'E' ? 'pressed' : 'plain' });
  });
  button(c, 104 - 44, 115, 88, 18, 'SAVE', { kind: 'main', px: 1.4 });
}
