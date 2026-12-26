import { look } from './look.js?v=0.60.0';
import { PAL } from './config.js?v=0.60.0';
import { IRON_K, IRON_SIZE, IRON_LEANS, SKIFF_AIMS, IRON_MAP } from './ironmap.js?v=0.60.0';
import { GROUND_SPEED } from './terrain.js?v=0.60.0';
import { SHARDS } from './fx.js?v=0.60.0';
import { wolfBullets, forgetWolfBullets } from './wolfbullets.js?v=0.60.0';
import { newPicture } from './picture.js?v=0.60.0';
import { clamp } from './util.js?v=0.60.0';

// THE IRON WOLVES IN THE NEW LOOK (level 4's lift, step 2, v0.59.0): black
// iron with a cold white edge, burning red eyes, orange bands and fire in
// their engines. Only how they look: wolves.js still moves them, aims them
// and fires, exactly as before.
//
// Every frame of all nine (and the bomb and the charge two of them let go
// of) is in one picture, img/iron-wolves.png, made by
// tools/look/bake-wolves-new.mjs from the sculptures in
// tools/look/wolf-designs.js, with the pieces they break into underneath.

export const iron = { pic: null, bits: {} };
let loading = null;
let again = 0; // (not before this time: a download that failed is tried again a few seconds later)
export function loadIron() {
  if (loading || performance.now() < again) return loading;
  const img = new Image();
  img.src = 'img/iron-wolves.png?v=0.60.0';
  const mine = (loading = img.decode().then(() => {
    if (loading !== mine) return; // (another level started meanwhile)
    const [w, live] = IRON_SIZE;
    const c = newPicture(w, live);
    c.getContext('2d').drawImage(img, 0, 0, w, live, 0, 0, w, live);
    for (const [id, m] of Object.entries(IRON_MAP)) {
      if (!m.bits) continue;
      iron.bits[id] = m.bits.map(({ size, at, frames }) => {
        const list = frames.map((f) => cutOut(img, f, size));
        return { size, at, frames: { length: list.length, get: (i) => list[i] } };
      });
    }
    iron.pic = c;
  }, () => {
    again = performance.now() + 4000;
    if (loading === mine) loading = null; // (no signal just now: tried again when next asked for; till then today's Wolves are drawn)
  }));
  return loading;
}
// Another level: its pictures can go.
export function forgetIron() {
  loading = iron.pic = null;
  iron.bits = {};
  forgetWolfBullets();
}
// One frame of a wreck's piece, on its own (it tumbles about its middle).
function cutOut(img, [x, y, w, h, x0, y0], size) {
  const lo = newPicture(size, size);
  lo.hi = newPicture(size * IRON_K, size * IRON_K);
  lo.hi.getContext('2d').drawImage(img, x, y, w, h, x0, y0, w, h);
  return lo;
}

// ---- drawing one ----
// Frame `i` of `id`, its corner at (x, y). Hit: washed pale for a moment (on
// a small spare picture: a pale copy of all of them would take as much room
// again).
let spare = null;
function put(ctx, id, i, x, y, pale) {
  const f = IRON_MAP[id].frames[i];
  const [sx, sy, w, h] = f;
  x += f[4] / IRON_K;
  y += f[5] / IRON_K;
  if (!pale) {
    ctx.drawImage(iron.pic, sx, sy, w, h, x, y, w / IRON_K, h / IRON_K);
    return;
  }
  if (!spare) spare = newPicture(160, 112);
  const c = spare.getContext('2d');
  c.globalCompositeOperation = 'copy';
  c.drawImage(iron.pic, sx, sy, w, h, 0, 0, w, h);
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = 0.8;
  c.fillStyle = PAL.cream;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1;
  ctx.drawImage(spare, 0, 0, w, h, x, y, w / IRON_K, h / IRON_K);
}
// Which of a list of angles is nearest.
function nearest(list, a) {
  let q = 0;
  for (let i = 1; i < list.length; i++) if (Math.abs(list[i] - a) < Math.abs(list[q] - a)) q = i;
  return q;
}
// How far down (its nose dips) your ship is from (x, y), as an angle.
const dive = (game, x, y) => {
  const p = game.player;
  return Math.atan2(p.y + p.h / 2 - y, Math.max(1, x - p.x - p.w / 2));
};
// An angle brought within half of `span` of nothing.
const wrap = (a, span) => a - Math.round(a / span) * span;

// What each shows just now: its frame. d: { dt, lit (blinking about to
// fire), fl (which flicker of its flames), shot (how long since it fired) }.
const POSE = {
  wolfDart(e, game, d) {
    lean(e, e.mode === 'warn' || e.mode === 'wait' ? dive(game, e.x, e.y + e.h / 2) : 0, d.dt, 0.22);
    return nearest(IRON_LEANS.wolfDart, e.lean) * 4 + d.lit * 2 + d.fl;
  },
  needleWing(e, game, d) {
    lean(e, e.mode === 'aim' || e.mode === 'warn' ? Math.PI - (e.ang < 0 ? e.ang + Math.PI * 2 : e.ang) : 0, d.dt, 0.24);
    return nearest(IRON_LEANS.needleWing, e.lean) * 4 + d.lit * 2 + d.fl;
  },
  wakeHunter(e, game, d) {
    const on = e.mode === 'warn' || e.mode === 'dash';
    lean(e, on ? Math.PI - (e.ang < 0 ? e.ang + Math.PI * 2 : e.ang) : e.mode === 'leave' ? -0.15 : 0, d.dt, 0.34);
    return nearest(IRON_LEANS.wakeHunter, e.lean) * 3 + (e.mode === 'dash' || d.lit ? 1 + d.fl : 0);
  },
  crestBomber(e, game, d) {
    // (its middle bomb gone, then the next one lowered into its place)
    const empty = e.n > 0 && (d.shot < 0.8 || e.n > 1);
    return (empty ? 2 : d.lit) * 2 + d.fl;
  },
  wolfHound(e, game, d) {
    lean(e, (e.dvy || 0) / 160, d.dt, 0.2);
    const wide = e.mode === 'warn' || d.shot < 0.12 ? 2 : 0;
    e.jaw = clamp((e.jaw || 0) + (wide ? 22 : -14) * d.dt, 0, 2);
    return nearest(IRON_LEANS.wolfHound, e.lean) * 6 + Math.round(e.jaw) * 2 + d.fl;
  },
  flakStar(e, game, d) {
    // (while it warns, its turning eases on or back a touch, so its barrels
    // point the way its shots go as they leave)
    const span = Math.PI / 4;
    if (e.mode === 'warn') {
      if (e.slipFrom === undefined) e.slipFrom = e.slip || 0;
      const need = wrap((e.n * Math.PI) / 8 - (e.rot + e.timer * 2.2) - e.slipFrom, span);
      e.slip = e.slipFrom + need * clamp(1 - e.timer / 0.45, 0, 1);
    } else e.slipFrom = undefined;
    const turn = (((e.rot + (e.slip || 0)) / span) % 1 + 1) % 1; // (clockwise, in eighths of a turn)
    return d.lit * 8 + ((8 - Math.round(turn * 8)) % 8);
  },
  shelfSkiff(e, game, d) {
    // (its turret follows you while it brakes and takes aim)
    const on = (e.mode === 'brake' || e.mode === 'warn') && game.state === 'playing';
    lean(e, on ? -dive(game, e.x + 5, e.y + 3) : 0, d.dt, 0.7, 6);
    return nearest(SKIFF_AIMS, e.lean) * 4 + d.lit * 2 + d.fl;
  },
  snowRoller(e, game, d) {
    // its drums turn as fast as it rolls over the snow
    if (e.rolled === undefined) e.rolled = 0;
    e.rolled += Math.max(0, (e.lastX ?? e.x) - e.x - GROUND_SPEED * d.dt);
    e.lastX = e.x;
    const turn = Math.floor((e.rolled / 2.48) * 4) % 4;
    let s;
    if (e.n === 0) s = d.lit;
    else if (e.n === 1) s = d.shot < 0.55 ? 2 : d.shot < 0.95 ? 3 : 4 + d.lit;
    else s = 6;
    return s * 4 + turn;
  },
  rocketSled(e, game, d) {
    // its tubes empty rocket by rocket, then fill again before the next salvo
    let n = 5;
    if (e.mode === 'fire') n = 5 - e.k;
    else if (e.mode === 'reload') n = clamp(Math.floor((1.45 - e.timer) / 0.2), 0, 5);
    else if (e.mode === 'leave' && e.n > 2) n = 0;
    return (n && (d.lit || e.mode === 'fire') ? 5 + n : n) * 2 + d.fl;
  },
};
// Leans it a little further towards `to` (at most `most`).
function lean(e, to, dt, most, pace = 9) {
  e.lean = (e.lean || 0) + (clamp(to, -most, most) - (e.lean || 0)) * Math.min(1, dt * pace);
}
// Where its "about to fire" flash goes (js/wolfbullets.js): the place in its
// box, and how far from there to the point it leans about (it moves with it).
const MUZZLE = {
  wolfDart: [0.6, 4.5, 6.3, 0],
  needleWing: [0.4, 5, 7.1, 0],
  wakeHunter: [17.9, 4.1, -6.4, 1],
  crestBomber: [12.5, 10.5],
  wolfHound: [1.4, 6, 5.2, -1],
  flakStar: [7, 7],
  shelfSkiff: [0, 2.8, 6.8, 0],
  snowRoller: [-1, 7],
  rocketSled: [5.6, -0.6],
};
// How far its nose is down just now, as it's drawn (radians).
function leaning(e, id, i) {
  if (id === 'shelfSkiff') return -SKIFF_AIMS[i >> 2];
  if (id === 'flakStar') return ((i % 8) / 8) * (Math.PI / 4);
  const l = IRON_LEANS[id];
  return l ? l[Math.floor(i / (IRON_MAP[id].frames.length / l.length))] : 0;
}
function warnFlash(e, id, i, ctx, snap, game, lit) {
  const set = wolfBullets(look.k).warn[id];
  // (small while its blink is dark; two big ones in turn while it's lit)
  const f = set[lit ? 1 + (Math.floor(game.time * 5) % 2) : 0];
  const [mx, my, px = 0, py = 0] = MUZZLE[id];
  const a = leaning(e, id, i);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const x = snap(e.x + mx + px + (-px * c - py * s));
  const y = snap(e.y + my + py + (px * s - py * c));
  if (!a) {
    ctx.drawImage(f, x - f.width / 2, y - f.height / 2);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-a);
  ctx.drawImage(f, -f.width / 2, -f.height / 2);
  ctx.restore();
}
const FLASHES = { wolfDart: 8, needleWing: 12, wolfHound: 8, flakStar: 18, shelfSkiff: 12 }; // (a flash as the shot leaves)

// A rocket leaving the Sled's launcher: a small flash and a lick of fire
// and smoke, blown back down past its tubes (a blast there hid them).
export function ironLaunch(x, y, fx) {
  fx.flash(x, y, 13, 'hot', 0.8, 0.1);
  for (let i = 0; i < Math.ceil(4 * fx.share); i++) fx.puff(x + 1 + i * 0.6, y + i * 0.8, 60 + Math.random() * 60, 40 + Math.random() * 60);
}

export function drawIron(e, ctx, snap, game) {
  const id = e.T.sprite;
  const fx = game.fx;
  const dt = clamp(e.t - (e.drawnAt ?? e.t), 0, 0.1);
  e.drawnAt = e.t;
  if (e.shots !== e.n) {
    if (e.shots !== undefined) {
      e.shotAt = e.t;
      const r = FLASHES[id];
      if (r) fx.flash(e.x + MUZZLE[id][0], e.y + MUZZLE[id][1], r, 'hot', 0.75, 0.09);
    }
    e.shots = e.n;
  }
  const lit = e.mode === 'warn' && Math.floor(game.time * 10) % 2 === 0 ? 1 : 0;
  const i = POSE[id](e, game, { dt, lit, fl: Math.floor(e.t * 14 + (e.uid ??= Math.random() * 9)) % 2, shot: e.shotAt === undefined ? 9 : e.t - e.shotAt });
  put(ctx, id, i, snap(e.x), snap(e.y), e.flash > 0);
  if (e.mode === 'warn') warnFlash(e, id, i, ctx, snap, game, lit);
  else if (e.mode === 'dash') warnFlash(e, id, i, ctx, snap, game, true); // (a Hunter's engine roars all through its dash)
  // Snow thrown up behind a sled racing over it.
  if (id === 'shelfSkiff' || id === 'rocketSled' || id === 'snowRoller') {
    if (e.mode === 'enter' || e.mode === 'leave') {
      e.spray = (e.spray || 0) - dt;
      if (e.spray <= 0) {
        e.spray = 0.05 / fx.share;
        fx.snow(e.x + e.w * (0.6 + Math.random() * 0.4), e.y + e.h - 1, 22 + Math.random() * 20, -8 - Math.random() * 16, 0.8 + Math.random() * 1.1);
      }
    }
  }
}
// The Bomber's bomb and the Roller's charge (hot: blinking just now).
export function drawIronBomb(e, ctx, snap, game, hot) {
  put(ctx, 'wolfBomb', hot ? 1 : 0, snap(e.x), snap(e.y), e.flash > 0);
  game.fx.glow(e.x + e.w / 2, e.y + e.h / 2, 8, 'amber', hot ? 0.6 : 0.3);
}
export function drawIronCharge(e, ctx, snap, game, hot) {
  const turn = Math.floor((-e.rot / (Math.PI / 4)) * 4);
  put(ctx, 'wolfCharge', (hot ? 4 : 0) + (((turn % 4) + 4) % 4), snap(e.x), snap(e.y), e.flash > 0);
  game.fx.glow(e.x + e.w / 2, e.y + e.h / 2, hot ? 12 : 8, 'amber', hot ? 0.7 : 0.35);
}

// ---- how each one dies ----
// Each comes apart where it's weakest, its torn edges glowing. How each piece
// goes: [sideways, up or down, seconds it lasts, the blast it ends in, how
// fast it turns, how hard it's pulled down, which way it turns (1: nose down)].
const FALLS = {
  // its fangs drop away, its tail spins on, still firing its engines
  wolfDart: [[-26, 26, 0.5, 0.35, 9], [14, -30, 0.7, 0.45, 18]],
  // its long gun snaps off and turns end over end; the rest goes up
  needleWing: [[-34, -34, 0.95, 0, 9], [16, 16, 0.5, 0.6, 7]],
  // both blades whirl away, above and below; its body flies on, burning
  wakeHunter: [[6, -52, 0.85, 0, 16], [6, 52, 0.85, 0, 16], [-42, 8, 0.5, 0.6, 5]],
  // breaks its back, its two halves dropping (its bombs: below)
  crestBomber: [[-24, 10, 0.75, 0.6, 4], [20, -8, 1.0, 0.7, 5]],
  // its jaw drops off, its head tumbles on
  wolfHound: [[-6, 40, 0.6, 0, 12], [-24, -22, 0.6, 0.45, 9]],
  // its middle hangs there, then blows (its barrels: below)
  flakStar: [[0, 8, 0.45, 0.8, 5]],
  // its turret is thrown clear, its sled digs in
  shelfSkiff: [[-12, -78, 0.95, 0.35, 11], [-20, -2, 0.45, 0.6, 1, 8, 1]],
  // its arm, its two drums (bouncing off) and its hull
  snowRoller: [[-32, -48, 0.8, 0, 8], [-14, -70, 1.0, 0, 14], [38, -58, 0.9, 0, 16], [4, -12, 0.5, 0.8, 2, 30, 1]],
  // its launcher is thrown up, its sled burns (its rockets: below)
  rocketSled: [[-10, -86, 0.95, 0.5, 9], [-8, -1, 0.55, 0.8, 0.8, 5, 1]],
};
export function ironDeath(e, size, game) {
  const fx = game.fx;
  const id = e.T.sprite;
  const bits = iron.bits[id];
  if (!bits || !iron.pic) return false;
  const cx = e.x + e.w / 2;
  const cy = e.y + e.h / 2;
  const R = Math.random;
  const vx = clamp(e.dvx || 0, -60, 60) * 0.4;
  const ground = id === 'shelfSkiff' || id === 'snowRoller' || id === 'rocketSled';
  fx.explode(cx, cy, size * 0.8, { vx, shards: SHARDS.iron });
  FALLS[id].forEach(([dx, dy, life, blast, spin, pull = ground ? 130 : 60, way], i) => {
    const b = bits[i];
    fx.piece(b, e.x + b.at[0], e.y + b.at[1], vx + dx * (0.8 + R() * 0.4), dy * (0.8 + R() * 0.4), { life, blast, burn: blast ? 0.8 : 0.4, spin, pull, way, shards: SHARDS.iron, from: 0 });
  });
  if (id === 'flakStar') {
    // (six of its barrels flung out all round)
    for (let i = 0; i < Math.ceil(6 * fx.share); i++) {
      const a = (e.rot || 0) + (i * Math.PI) / 3;
      fx.piece(bits[1], cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, vx + Math.cos(a) * 62, Math.sin(a) * 62, { life: 0.4 + R() * 0.3, blast: 0, burn: i % 3 ? 0 : 0.4, spin: 14, pull: 30 });
    }
  } else if (id === 'crestBomber') {
    // (the bombs still on its rack go off, one after another)
    for (let i = 0; i < 2; i++) fx.explode(cx + (i ? 4.5 : -4.5), e.y + e.h + 2, 0.55, { delay: 0.1 + i * 0.13, shards: i ? null : SHARDS.haz });
  } else if (id === 'rocketSled') {
    // (rockets cooking off out of its launcher)
    for (let i = 0; i < 3; i++) fx.explode(e.x + 5 - i * 3 + R() * 3, e.y - 4 - i * 7, 0.35, { delay: 0.12 + i * 0.11, shards: null });
  } else if (id === 'needleWing') {
    fx.explode(e.x + 9, cy, 0.4, { delay: 0.12, shards: null });
  }
  if (ground) for (let i = 0; i < Math.ceil(8 * fx.share); i++) fx.snow(cx + (R() - 0.5) * e.w, e.y + e.h, (R() - 0.5) * 70, -20 - R() * 45, 1 + R() * 1.6);
  return true;
}
