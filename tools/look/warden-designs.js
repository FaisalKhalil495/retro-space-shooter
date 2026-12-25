// The Glacier Warden in the new look, in three takes for the owner to choose
// from (looks only: today's outline, ring, plates, core and hit areas):
//   A  Saw Crown:    today's machine with real depth, a furnace behind the ice
//   B  Furnace Eye:  the core is a burning eye that follows you
//   C  Ice Breaker:  a battered mining giant, drills, chains, ice frozen on
// Drawn with tools/look/sculpt.mjs (not loaded by the game):
// tools/look/warden-sheet.mjs makes the pictures. Places are wardenart.js's:
// its box is 80 x 68, the ring's middle at (32, 34).
import { ball, limb, box, ring, blade, cut, both, smin, sculpt } from './sculpt.mjs';

const TAU = Math.PI * 2;
export const W = 88, H = 74; // (a little room round its 80 x 68 box)
const P = (X, Y) => [X - 40, 34 - Y]; // from its box to sculpt's middle, y up
const pts = (list) => list.map(([X, Y]) => P(X, Y));
const HX = 32 - 40; // the hub's middle (y 0)
const TEETH = 18, SEG = TAU / TEETH;
const M = (ramp, more = {}) => ({ ramp, ...more });
const lampy = (ramp, lamp) => M(ramp, { lamp });
const FIRE = lampy(['#b8381a', '#e8601e', '#ff9438', '#ffc870', '#fff0c8'], '#ff8a3a');
const ICE = M(['#17375c', '#2a5f98', '#4f90c4', '#8cc6e6', '#d2eefa', '#fafeff'], { gloss: 0.6 });

const MATS = {
  A: {
    steel: M(['#14161f', '#2a2e3a', '#454b5a', '#69707f', '#969dab', '#c8cdd8', '#eef1f6'], { gloss: 0.35 }),
    plate: M(['#15161e', '#292c37', '#40444f', '#5c616d', '#7f8591', '#a9aeb9'], { gloss: 0.2 }),
    dark: M(['#0a0b11', '#161820', '#242732', '#363a47', '#4d5260']),
    haz: M(['#5a340c', '#96601a', '#cf8c28', '#efb244', '#ffd680']), black: M(['#08080c', '#121218', '#1e1e26', '#2e2e38']),
    brass: M(['#3e2810', '#7a5220', '#b88338', '#e4b45e', '#f8dc9a'], { gloss: 0.4 }),
    ice: ICE, fire: FIRE, red: lampy(['#a02018', '#e04028', '#ff8a60', '#ffd8b8'], '#ff4a30'),
  },
  B: {
    steel: M(['#0c0c14', '#1a1b26', '#2b2d3c', '#424658', '#626779', '#8e94a6', '#c6cad6'], { gloss: 0.5 }),
    plate: M(['#0a0a11', '#15161f', '#22242f', '#333644', '#4a4e5e', '#6a6f80'], { gloss: 0.4 }),
    dark: M(['#060609', '#0e0f15', '#191a22', '#282a34', '#3a3d49']),
    haz: M(['#4a200c', '#8a3c14', '#c8621e', '#ee8c36', '#ffc070']), black: M(['#060609', '#0e0e14', '#18181f', '#26262f']),
    brass: M(['#3a1c10', '#6e3418', '#a85424', '#d88040', '#f4b878'], { gloss: 0.4 }),
    hot: lampy(['#a8300f', '#e04e16', '#ff7a26', '#ff9e3e'], '#ff7a30'),
    ice: ICE, fire: FIRE, red: lampy(['#a02018', '#e04028', '#ff8a60', '#ffd8b8'], '#ff4a30'),
    white: lampy(['#ff9a34', '#ffc05c', '#ffdc8c', '#fff3cc'], '#ffb050'), iris: lampy(['#c8380f', '#ee5e18', '#ff8a2a', '#ffb04a'], '#ff8030'), iris2: lampy(['#8c1f0a', '#b8380f', '#dc5a16', '#f07a22'], '#ff6020'), pupil: M(['#0a0206', '#12040a', '#1c0810', '#2a0c14'], { gloss: 0.6 }), glint: lampy(['#fffaf0', '#ffffff'], '#ffffff'),
  },
  C: {
    steel: M(['#17141a', '#302a2e', '#4e4646', '#746a66', '#9d928a', '#c8bdb0', '#ece4d8'], { gloss: 0.25 }),
    plate: M(['#2a1a0c', '#4e3414', '#7c5620', '#a87a30', '#cfa048', '#ecc878']),
    dark: M(['#0e0c10', '#1c191e', '#2e2a30', '#454046', '#5e585c']),
    haz: M(['#4a2a0c', '#8a5616', '#c88426', '#eaac42', '#fcd27c']), black: M(['#0b0a0d', '#17151a', '#25222a', '#36323a']),
    brass: M(['#36180e', '#6a3218', '#9c5028', '#c87840', '#e8a870']),
    rust: M(['#1e1210', '#3a221c', '#5c382a', '#80523c', '#a87458']),
    ice: ICE, fire: FIRE, red: lampy(['#a02018', '#e04028', '#ff8a60', '#ffd8b8'], '#ff4a30'),
  },
};

// ---- the body behind the ring ----
const BODY = pts([[41, 23], [71, 19], [77, 27], [77, 41], [71, 49], [41, 45]]);
const DECK = pts([[46, 26], [69, 23], [73, 29], [73, 39], [69, 45], [46, 42]]);
const FIN = (s) => pts([[53, 19], [67, 3], [73, 5], [65, 20]].map(([x, y]) => [x, s > 0 ? y : 68 - y]));
const TIP = (s) => pts([[61, 6], [68, 1.5], [73, 1], [72, 7], [67, 12], [62.5, 13]].map(([x, y]) => [x, s > 0 ? y : 68 - y]));
export const HOLES = [[52, 36], [64, 26], [70, 42]];
const hazard = (x, y) => (Math.floor((x + y + 200) / 2.2) % 2 ? 'haz' : 'black');
function crystal(cx, cy, z, len, fat, a) { // one spike of ice from (cx, cy), leaning at a
  const c = Math.cos(a), s = Math.sin(a);
  const q = (u, v) => [cx + u * c - v * s, cy + u * s + v * c];
  return blade([q(-fat * 0.6, -fat), q(len * 0.62, -fat * 0.8), q(len, 0), q(len * 0.55, fat * 0.85), q(-fat * 0.6, fat)], fat * 0.9, z, 0.8);
}
function body(take, stage) {
  const p = [], lamps = [];
  const add = (f, m) => p.push({ f, m });
  const holes = stage === 3 ? HOLES.map(([X, Y], i) => ball(...P(X, Y), 5.5, 3.4 - i * 0.3, 2.9, 5)) : [];
  const shell = (f) => (holes.length ? cut(f, ...holes) : f);
  add(shell(blade(BODY, 5, 0, 0.75)), take === 'C' ? (x, y) => (Math.abs(y) < 9.2 ? 'plate' : 'steel') : 'plate');
  if (holes.length) add(blade(DECK, 2.6, 0, 1), 'fire');
  for (const s of [1, -1]) {
    // the fins
    add(blade(FIN(s), 2.0, 0, 0.7), take === 'C' ? 'rust' : 'plate');
    add(limb([...P(57, s > 0 ? 17 : 51), 2], [...P(68, s > 0 ? 6 : 62), 1.2], 1.1, 0.7), 'steel');
    // two big engines, their nozzles glowing
    const ey = 5 * s;
    add(shell(limb([12, ey, 2.5], [34, ey, 2.5], 4.3, 4.0)), take === 'C' ? 'steel' : 'steel');
    for (const X of [57, 71]) add(shell(both(limb([12, ey, 2.5], [34, ey, 2.5], 4.75), box(X - 40, ey, 2, 0.9, 6, 9))), take === 'B' ? 'brass' : 'brass');
    add(cut(limb([35, ey, 2], [38.6, ey, 2], 2.6, 3.0), limb([37.4, ey, 2], [44, ey, 2], 1.9, 2.3)), 'dark');
    add(ball(38.4, ey, 3.6, 1.6, 2.3, 2.3), 'fire');
    // (cooling fins, a panel line, rivets)
    for (let i = 0; i < 4; i++) add(shell(both(limb([12, ey, 2.5], [34, ey, 2.5], 4.6), box(20 + i * 1.7 + 6.6, ey, 2, 0.4, 6, 9))), 'dark');
    add(shell(box(19.8, ey + 1.6 * s, 6.3, 2.4, 0.9, 0.6, 0.2)), take === 'B' ? 'hot' : 'red');
    for (const X of [54, 55.6]) add(shell(ball(X - 40, ey + 2.4 * s, 5.8, 0.42)), 'dark');
    lamps.push([39, ey, 3, 9, '#ff8a3a', 0.9]);
    // a strip of hazard paint (or, in B, a glowing vent) along each side
    if (take === 'B') { for (let i = 0; i < 4; i++) add(shell(box(8 + i * 3.4, 12.2 * s - i * 0.45 * s, 4.4, 1.1, 0.55, 1.2, 0.2)), 'hot'); if (stage < 3) lamps.push([13, 11.5 * s, 5.5, 7, '#ff7a30', 0.8]); } else add(shell(box(15, 12.0 * s, 3.6, 10, 1.7, 1.5, 0.3)), hazard);
  }
  // the spine between the engines: pipes and a keel
  add(shell(box(14, 0, 5.6, 13, 1.1, 1.6, 0.4)), 'dark');
  for (let i = 0; i < 6; i++) add(shell(box(4 + i * 4, 0, 6.6, 0.5, 1.8, 1.4, 0.2)), 'steel');
  // the collar the ring turns on
  add(shell(box(5, 0, 1, 4.5, 11.5, 6, 1.5)), 'dark');
  if (take === 'A') {
    if (stage === 1) for (const s of [1, -1]) add(blade(TIP(s), 2.8, 1, 0.8), 'ice');
    for (const [X, Y] of [[45, 25.5], [45, 42.5], [70, 23], [70, 45], [74.5, 34]]) add(ball(...P(X, Y), 4.6, 0.75), 'steel');
  } else if (take === 'B') {
    // a crest of blades along its back, sharper fins
    for (const s of [1, -1]) {
      if (stage === 1) add(blade(TIP(s), 2.2, 1, 0.9), 'ice');
      else add(blade(pts([[62, 13], [64, 8.4], [66.4, 10], [68, 6.6], [69, 10.6], [66, 13.4]].map(([a, b]) => [a, s > 0 ? b : 68 - b])), 1.4, 1.2, 0.9), 'ice'); // (broken stumps)
      for (let i = stage === 3 ? 1 : 0; i < (stage === 1 ? 3 : 2); i++) { const X = 48 + i * 7; add(blade(pts([[X, 23 - i * 0.7], [X + 8.5, 15.5 - i], [X + 5.5, 22 - i * 0.6]].map(([a, b]) => [a, s > 0 ? b : 68 - b])), 1.1, 3, 0.8), 'steel'); }
    }
  } else {
    // drills for fin tips, a chain, ice frozen on
    for (const s of [1, -1]) {
      const [tx, ty] = P(70, s > 0 ? 4 : 64);
      const cone = (x, y, z) => { const u = clamp((x - (tx - 9)) / 13), r = 3.1 * u; return (Math.hypot(y - ty + (tx + 4 - x) * 0 , z - 1.5) - r) * 0.8 + (x < tx - 9 ? tx - 9 - x : x > tx + 4 ? x - tx - 4 : 0); };
      if (stage < 3) add(cone, (x, y, z) => ((Math.floor((x + Math.atan2(z - 1.5, y - ty) / TAU * 2.6 + 200) / 1.3) % 2) ? 'steel' : 'dark'));
      add(box(tx + 4.4, ty, 1.5, 1.5, 3.0, 3.0, 0.8), 'plate');
      add(box(tx + 6.4, ty, 1.5, 0.9, 2.0, 2.0, 0.5), 'dark');
    }
    if (stage < 3) for (let i = 0; i < 9; i++) { const u = i / 8, X = 46 + u * 26, Y = 46 + Math.sin(u * Math.PI) * 6.5; add(ring(...P(X, Y), 6, 1.15, 0.45), i % 2 ? 'steel' : 'rust'); }
    if (stage < 3) for (const [X, Y, l, f, a] of [[50, 21, 7, 1.6, 1.9], [53, 20, 9, 2.0, 1.45], [57, 20, 6, 1.6, 1.0], [48, 24, 5, 1.6, 2.6], [58, 48, 6, 1.5, -1.3], [62, 48.5, 8, 1.7, -1.7], [66, 48, 5, 1.4, -1.4]]) add(crystal(...P(X, Y), 4.5, l, f, a), 'ice');
  }
  for (const [X, Y] of stage === 3 ? HOLES : []) lamps.push([...P(X, Y), 7, 9, '#ff7a2a', 1]);
  return { parts: p, lamps };
}
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

// ---- the saw ring, turned by ph ----
function sawRing(take, ph) {
  // (one tooth's worth, repeated round the circle; u out from the middle, v round it)
  const every = take === 'C' ? 2 : 1;
  const seg = SEG * every;
  const turned = (f) => (x, y, z) => {
    const r = Math.hypot(x - HX, y);
    let a = -Math.atan2(y, x - HX) - ph; // (clockwise, as it spins)
    a = ((((a + seg / 2) % seg) + seg) % seg) - seg / 2;
    return f(r, a * r, z) * 0.85;
  };
  const p = [];
  const add = (f, m) => p.push({ f: turned(f), m });
  const band = (u0, u1, hz, z0 = 0, rnd = 0.8) => (u, v, z) => { const a = Math.abs(u - (u0 + u1) / 2) - (u1 - u0) / 2 + rnd, c = Math.abs(z - z0) - hz + rnd; return Math.hypot(Math.max(a, 0), Math.max(c, 0)) + Math.min(Math.max(a, c), 0) - rnd; };
  const polar = (fn) => (x, y, z) => { const r = Math.hypot(x - HX, y); let a = -Math.atan2(y, x - HX) - ph; a = (((a % seg) + seg) % seg) / seg; return fn(r, a, z); };
  if (take === 'A') {
    add(blade([[25, -5.2], [28.6, -3.4], [31.4, 1.6], [28, 1.0], [25, 4.4]], 2.2, 0, 0.75), 'steel');
    add(band(20.6, 27, 3.2, 0, 1.3), 'plate');
    add(band(23.2, 24.6, 3.7, 0, 0.5), 'dark');
    add(ball(23.9, 0, 3.6, 0.95), 'steel');
    add(box(23.9, 4.1, 2.6, 3.2, 0.35, 1.0, 0.1), 'dark');
    p.push({ f: turned(band(17, 20.8, 4.2, 0, 0.7)), m: polar((r, a) => (Math.floor(a * 2 + (r - 17) * 0.12) % 2 ? 'black' : 'haz')) });
  } else if (take === 'B') {
    // hooked fangs, white-hot along the cutting edge, and a ring of claws inwards
    p.push({ f: turned(blade([[24.6, -5.0], [27.6, -4.0], [30.2, -1.2], [31.2, 3.4], [28.6, 1.0], [26.6, 0.8], [24.6, 3.6]], 1.6, 0, 0.7)), m: polar((r, a) => (r > 29.0 ? 'hot' : 'steel')) });
    add(band(20.8, 26.4, 3.0, 0, 1.5), 'plate');
    add(limb([21.6, -3.6, 2.8], [25.8, 2.4, 2.8], 0.55, 0.4), 'steel');
    add(box(23.6, 3.6, 2.9, 1.5, 0.45, 0.6, 0.2), 'hot');
    add(band(18.4, 21.0, 4.6, 0, 0.8), 'dark');
    add(blade([[19.6, -2.6], [15.4, 0.4], [19.6, 2.0]], 1.2, 4.6, 0.8), 'steel');
  } else {
    // teeth and drill bits by turns, dented yellow plates, ice caught in it
    add(blade([[25, -4.0], [30.8, 0.4], [27.8, 1.0], [25, 3.8]].map(([u, v]) => [u, v - 4.8]), 1.8, 0, 0.6), 'steel');
    p.push({ f: turned((u, v, z) => { const t = clamp((u - 24.6) / 6.6); return (Math.hypot(v - 4.8, z) - 2.6 * (1 - t)) * 0.8 + (u < 24.6 ? 24.6 - u : u > 31.2 ? u - 31.2 : 0); }), m: polar((r, a) => (Math.floor(r * 0.95 + a * 9) % 2 ? 'steel' : 'dark')) });
    p.push({ f: turned(band(20.4, 27, 3.4, 0, 0.9)), m: polar((r, a) => (hash(Math.floor(a * 40), Math.floor(r * 1.6)) < 0.06 ? 'rust' : a < 0.5 ? 'plate' : 'steel')) });
    add(box(23.7, 0, 2.9, 3.3, 0.5, 1.2, 0.1), 'dark'); add(box(23.7, 9.0, 2.9, 3.3, 0.5, 1.2, 0.1), 'dark');
    add(ball(22.2, -3.0, 3.4, 0.6), 'dark'); add(ball(25.2, -6.4, 3.4, 0.6), 'dark'); add(ball(22.2, 4.0, 3.4, 0.6), 'dark'); add(ball(25.2, 6.6, 3.4, 0.6), 'dark');
    add(crystal(26.4, 1.2, 2.6, 4.2, 1.1, 0.5), 'ice'); add(crystal(25.6, -1.0, 2.8, 3.4, 1.0, -0.3), 'ice');
    p.push({ f: turned(band(17, 20.6, 4.2, 0, 0.7)), m: polar((r, a) => (Math.floor(a * 4 + (r - 17) * 0.2) % 2 ? 'black' : 'haz')) });
  }
  return { parts: p, lamps: [] };
}

// ---- what's behind the plates: the socket and the core ----
// look: where the eye looks ([-1..1, -1..1], B only)
function socket(take, eye = [-0.8, 0]) {
  const p = [], lamps = [];
  const add = (f, m) => p.push({ f, m });
  const disc = (r, z, hz) => (x, y, zz) => { const a = Math.hypot(x - HX, y) - r, c = Math.abs(zz - z) - hz; return Math.max(a, c); };
  add(disc(17, -5, 1.5), 'dark');
  add(ring(HX, 0, -3.4, 15.4, 1.2), 'plate');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.13; add(limb([HX + Math.cos(a) * 9.6, Math.sin(a) * 9.6, -3.2], [HX + Math.cos(a) * 14.4, Math.sin(a) * 14.4, -3.4], 0.75, 0.5), i % 2 ? 'steel' : 'brass'); }
  if (take === 'A') {
    add(ring(HX, 0, -1.8, 8.4, 1.5), 'steel');
    add(ball(HX, 0, -3.5, 7.2, 7.2, 5.5), 'fire');
    for (const a of [0.52, 1.57, 2.62]) add(limb([HX + Math.cos(a) * 7.6, Math.sin(a) * 7.6, 1.6], [HX - Math.cos(a) * 7.6, -Math.sin(a) * 7.6, 1.6], 0.62), 'dark');
    add(ball(HX, 0, 2.0, 1.9, 1.9, 1.2), 'steel');
    lamps.push([HX, 0, 3, 15, '#ff8a3a', 1]);
  } else if (take === 'B') {
    const [ex, ey] = [HX + eye[0] * 2.2, eye[1] * 2.2];
    const lid = (s) => cut(ball(HX, 0, -2.6, 8.9, 8.9, 7.4), box(HX, -s * 4.6, 0, 12, 9.2 - (s > 0 ? 0 : 1.6), 12), (x, y) => (s > 0 ? y - 6.2 + (x - HX) * -0.12 : 1e3) * 0.6);
    add(ball(HX, 0, -3, 8, 8, 6.6), (x, y) => {
      const dx = x - ex, dy = y - ey, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (Math.abs(dx) < 1.5 * Math.sqrt(Math.max(0, 1 - (dy / 5) ** 2))) return 'pupil';
      if (Math.hypot(dx - 1.7, dy - 1.9) < 0.75) return 'glint';
      if (d < 2.6) return 'white'; // (white-hot round the pupil)
      if (d < 5.3) return Math.sin(a * 11 + Math.sin(a * 5) * 1.5) > (d - 4) * 0.5 ? 'iris' : 'iris2';
      return d < 5.9 ? 'pupil' : Math.sin(a * 7 + d * 2) > 0.75 ? 'iris' : 'iris2';
    });
    p[p.length - 1].tag = 'ball';
    const from = p.length;
    add(lid(1), 'steel');
    add(ring(HX, 0, -2.2, 8.9, 1.35), 'plate');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; add(blade([[HX + Math.cos(a - 0.2) * 10, Math.sin(a - 0.2) * 10], [HX + Math.cos(a) * 7.2, Math.sin(a) * 7.2], [HX + Math.cos(a + 0.2) * 10, Math.sin(a + 0.2) * 10]], 1.0, -0.6, 0.8), 'steel'); }
    for (let i = from; i < p.length; i++) p[i].tag = 'lid';
    lamps.push([HX, 0, 4, 16, '#ff7a30', 1]);
  } else {
    add(ring(HX, 0, -1.8, 8.5, 1.6), 'rust');
    add(ball(HX, 0, -4, 7.4, 7.4, 5), 'fire');
    // a grinder turning in the fire
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; const q = (r, t) => [HX + Math.cos(a + t) * r, Math.sin(a + t) * r]; add(blade([q(1, -1.2), q(5.2, -0.42), q(7.6, 0.12), q(4.6, 0.32), q(1, 1.0)], 1.2, 1.2, 0.7), 'steel'); }
    add(ball(HX, 0, 2.2, 2.0, 2.0, 1.4), 'haz');
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; add(ball(HX + Math.cos(a) * 8.6, Math.sin(a) * 8.6, 0, 0.8), 'steel'); }
    lamps.push([HX, 0, 3, 15, '#ff8a3a', 1]);
  }
  return { parts: p, lamps };
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// ---- the six plates of ice, turned by ang: real crystal, the fire behind
// showing through where they're thin and leaking out along the joints ----
// plates: [{ hp 0..1, grow 0..1 }]
// see: how clear the ice is over the core (B's eye must show through it).
export function plates(k, ang, list, see = 0.62) {
  const S = W * k, T = H * k;
  const out = new Uint8ClampedArray(S * T * 4);
  const L = [0.52, 0.6, 0.6];
  const RAMP = ['#17375c', '#2a5f98', '#4f90c4', '#8cc6e6', '#d2eefa', '#fafeff'].map(hex);
  const HOT = hex('#ff8a34'), INK = hex('#081326'), WHITE = hex('#fafeff');
  const SECTOR = TAU / 6;
  // each plate: crystals growing out from the middle, the big one down its
  // middle, smaller ones either side and along the rim (each a six-sided
  // bar with a slanting point, seen from the front: three long faces and a
  // tip), over a low rough bed
  const bars = Array.from({ length: 6 }, (_, n) => [
    // [how far round, where it starts and ends, half its width, height, lean]
    [0.5, 2.2, 15.6, 2.5, 4.2, 0], [0.22, 4.5, 16.3, 1.9, 3.3, 0.1], [0.79, 4.0, 15.9, 1.9, 3.4, -0.1], [0.36, 9.5, 16.4, 1.35, 3.9, -0.16], [0.64, 9.0, 16.2, 1.35, 3.7, 0.18], [0.08, 9.0, 15.4, 1.3, 2.7, 0.05], [0.93, 8.2, 15.0, 1.3, 2.8, -0.05],
  ].map(([t, r0, r1, wd, top, lean], q) => {
    const a = (t + (hash(n, q) - 0.5) * 0.09) * SECTOR, b = a + lean + (hash(n, q + 20) - 0.5) * 0.16;
    return { x: Math.cos(a) * r0, y: Math.sin(a) * r0, c: Math.cos(b), s: Math.sin(b), len: (r1 - r0) * (0.88 + hash(n, q + 40) * 0.14), wd: wd * (0.85 + hash(n, q + 60) * 0.3), top: top + hash(n, q + 80) * 0.7, flat: 0.25 + hash(n, q + 30) * 0.3, tilt: (hash(n, q + 50) - 0.5) * 0.5 };
  }));
  const look = (X, Y) => { // which face is on top here
    const d = Math.hypot(X, Y);
    if (d > 16.5) return null;
    const a = ((((Math.atan2(Y, X) - ang) % TAU) + TAU) % TAU);
    const n = Math.floor(a / SECTOR), w = a - n * SECTOR;
    const edge = Math.min(w, SECTOR - w) * d;
    const pl = list[n];
    if (pl.hp <= 0) {
      if (!(pl.grow > 0)) return null;
      if (d + hash(Math.floor(a * 24), n) * 3 < 16.4 * (1 - pl.grow) + 1) return null;
    }
    if (edge < 0.3 && d > 1) return { gap: true, n, d };
    const x = Math.cos(w) * d, y = Math.sin(w) * d; // (as its own wedge sees it)
    // (the bed: rough broken faces, whichever of a scatter of points is nearest)
    let top = 0.6, id = 90, nx = 0, ny = 0, near = 1e9;
    for (let q = 0; q < 9; q++) { const pr = 3 + hash(n, q + 100) * 13, pa = hash(n, q + 120) * SECTOR; const e = (x - Math.cos(pa) * pr) ** 2 + (y - Math.sin(pa) * pr) ** 2; if (e < near) { near = e; id = 90 + q; nx = (hash(n, q + 140) - 0.5) * 1.1; ny = (hash(n, q + 160) - 0.5) * 1.1; } }
    bars[n].forEach((h, q) => {
      const dx = x - h.x, dy = y - h.y;
      const u = dx * h.c + dy * h.s, v = -dx * h.s + dy * h.c;
      if (u < -h.wd || u > h.len) return;
      const point = h.len - h.wd * 1.5;
      const wd = u > point ? h.wd * (h.len - u) / (h.wd * 1.5) : h.wd;
      if (Math.abs(v) > wd) return;
      const flat = h.wd * h.flat;
      let z = h.top - Math.max(0, Math.abs(v - h.tilt) - flat) * 1.5, f = v - h.tilt < -flat ? 1 : v - h.tilt > flat ? 2 : 0;
      const tip = h.top - Math.max(0, u - point) * 1.25 + 0.4;
      if (tip < z) { z = tip; f = 3; }
      if (z <= top) return;
      top = z; id = q * 10 + f;
      const [lu, lv] = f === 1 ? [0.05, -1.25] : f === 2 ? [0.05, 1.25] : f === 3 ? [1.2, h.tilt] : [-0.12 + h.tilt * 0.3, h.tilt * 0.6];
      nx = lu * h.c - lv * h.s; ny = lu * h.s + lv * h.c;
    });
    const tc = Math.cos(n * SECTOR), ts = Math.sin(n * SECTOR);
    return { n, id: n * 100 + id, bar: id >= 90 ? 9 : Math.floor(id / 10), nx: nx * tc - ny * ts, ny: nx * ts + ny * tc, d, w, x, y, top, pl };
  };
  const co = Math.cos(ang), si = Math.sin(ang);
  for (let j = 0; j < T; j++) {
    for (let i = 0; i < S; i++) {
      const X = (i + 0.5) / k - W / 2 - HX, Y = (j + 0.5) / k - H / 2;
      const p = look(X, Y);
      if (!p) continue;
      const at = (j * S + i) * 4;
      if (p.gap) { const g = lerp(hex('#3a1408'), HOT, clamp(1.15 - p.d / 15)); if (list[p.n].hp > 0) out.set([...g, 255], at); continue; }
      const nb = [look(X + 1 / k, Y), look(X, Y + 1 / k), look(X - 1 / k, Y), look(X, Y - 1 / k)];
      if (nb.some((q) => !q)) { out.set([...INK, 255], at); continue; }
      // (the plate's own facets turn with it)
      const nx = p.nx * co - p.ny * si, ny = p.nx * si + p.ny * co;
      const l = Math.hypot(nx, ny, 1);
      let lit = clamp((nx * L[0] - ny * L[1] + L[2]) / l);
      const th = ([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(j & 3) * 4 + (i & 3)] + 0.5) / 16;
      lit = lit * 0.98 - 0.1 + (hash(p.id, 5) - 0.5) * 0.18 - (p.bar >= 9 ? 0.22 : 0);
      let c = RAMP[Math.max(0, Math.min(5, Math.floor(lit * 5.6 + th * 0.45)))];
      // the furnace glowing through: strongest over the core
      const glow = clamp(1 - p.d / 12.5) * (see > 0.7 ? 0.3 : 0.55) + (p.bar >= 9 ? clamp(1.2 - p.d / 16) * 0.55 : 0);
      c = lerp(c, HOT, Math.floor(clamp(glow) * 6 + th * 0.8) / 6);
      // (faces meet in a bright edge; a crystal in front leaves a dark one)
      if (nb.some((q) => q.bar !== undefined && q.bar !== p.bar && q.top > p.top + 0.5)) c = lerp(c, INK, 0.5);
      else if (nb.slice(0, 2).some((q) => q.id !== undefined && q.id !== p.id && q.bar === p.bar && p.bar < 9)) c = lerp(c, WHITE, 0.7);
      // cracks: they spread as it's hit
      const hurt = 1 - p.pl.hp;
      if (p.pl.hp > 0 && hurt > 0.2) {
        const cr = (o) => { const m = SECTOR * (0.5 + o) + 0.1 * Math.sin(p.d * 1.5 + p.n * 2 + o * 9) + 0.05 * Math.sin(p.d * 3.7 + p.n); return (p.w - m) * p.d; };
        for (const o of hurt > 0.55 ? [-0.18, 0.12, 0.3] : [0.02]) { const v = cr(o); if (Math.abs(v) < 0.2) c = hurt > 0.55 ? lerp(HOT, INK, 0.25) : INK; else if (v > 0 && v < 0.45) c = WHITE; }
      }
      if (p.pl.hp <= 0) c = lerp(c, WHITE, 0.45);
      // (clear in the middle: what's behind it shows through)
      const clear = p.pl.hp > 0 ? Math.floor(clamp((9.6 - p.d) / (see > 0.7 ? 2.4 : 5)) * 5 + th * 0.6) / 5 * see : 0;
      out.set([...c.map(Math.round), Math.round(255 * (1 - clear))], at);
    }
  }
  return { W: S, H: T, data: out };
}

const VIEW = { w: W, h: H, k: 4, yaw: 0, tilt: 0, ink: '#080a14', sun: [0.5, 0.62, 0.6], rim: '#dfe6ff', rimAt: [0.8, 0.55, -0.1] };
export const NAMES = { A: 'SAW CROWN', B: 'FURNACE EYE', C: 'ICE BREAKER' };
// ---- the chosen one (B, the Furnace Eye) in the pieces the game moves ----
const eyeAt = (fn) => (x, y) => { const dx = x - HX, dy = y, d = Math.hypot(dx, dy); return fn(dx, dy, d, Math.atan2(dy, dx)); };
const BALL = ball(HX, 0, -3, 8, 8, 6.6);
export const PIECES = {
  // the socket and the bare eyeball
  socket: () => { const s = socket('B'); s.parts = s.parts.filter((p) => p.tag !== 'lid').map((p) => (p.tag === 'ball' ? { f: BALL, m: eyeAt((dx, dy, d, a) => (Math.sin(a * 7 + d * 2.2) > 0.72 && d > 5 ? 'iris' : 'iris2')) } : p)); return s; },
  // the iris: calm, angry (its slit narrow, blazing), dead
  iris0: () => ({ parts: [{ f: BALL, m: eyeAt((dx, dy, d, a) => (Math.abs(dx) < 1.5 * Math.sqrt(Math.max(0, 1 - (dy / 5) ** 2)) ? 'pupil' : Math.hypot(dx - 1.7, dy - 1.9) < 0.75 ? 'glint' : d < 2.6 ? 'white' : d < 5.3 ? (Math.sin(a * 11 + Math.sin(a * 5) * 1.5) > (d - 4) * 0.5 ? 'iris' : 'iris2') : 'pupil')) }], lamps: [] }),
  iris1: () => ({ parts: [{ f: BALL, m: eyeAt((dx, dy, d, a) => (Math.abs(dx) < 0.75 * Math.sqrt(Math.max(0, 1 - (dy / 5.2) ** 2)) ? 'pupil' : Math.hypot(dx - 1.7, dy - 1.9) < 0.75 ? 'glint' : d < 3.9 ? 'white' : d < 5.3 ? (Math.sin(a * 11 + Math.sin(a * 5) * 1.5) > -0.2 ? 'white' : 'iris') : 'pupil')) }], lamps: [] }),
  iris2: () => ({ parts: [{ f: BALL, m: eyeAt((dx, dy, d, a) => (Math.abs(dx) < 2.6 * Math.sqrt(Math.max(0, 1 - (dy / 4.6) ** 2)) ? 'pupil' : d < 5.3 ? (Math.sin(a * 11) > 0 ? 'dark' : 'plate') : 'pupil')) }], lamps: [] }),
  // what's round it: the rim with its claws and the heavy lid, open or shut
  lid0: () => ({ parts: socket('B').parts.filter((p) => p.tag === 'lid'), lamps: [[HX, 0, 4, 12, '#ff7a30', 0.8]] }),
  lid1: () => ({ parts: [...socket('B').parts.filter((p) => p.tag === 'lid'), { f: cut(ball(HX, 0, -2.4, 8.9, 8.9, 7.4), (x, y) => (1.1 - y + (x - HX) * 0.1) * 0.7), m: 'steel' }, { f: cut(ball(HX, 0, -2.6, 8.9, 8.9, 7.4), (x, y) => (y + 2.4 - (x - HX) * 0.08) * 0.7), m: 'plate' }], lamps: [[HX, 0, 4, 12, '#ff7a30', 0.6]] }),
};
// One layer of one take: 'body1', 'body3', 'ring', 'core'; of the chosen
// one also 'ring:turn' and the PIECES.
export function layer(take, what, eye) {
  const [name, turn] = what.split(':');
  if (turn !== undefined || PIECES[name]) return sculpt(PIECES[name] ? PIECES[name]() : sawRing(take, +turn), { ...VIEW, mats: MATS[take] });
  const scene = what === 'ring' ? sawRing(take, 0.09) : what === 'core' ? socket(take, eye) : body(take, +what.slice(4));
  return sculpt(scene, { ...VIEW, mats: MATS[take] });
}
void smin;
