import { VIEW_W, VIEW_H, HUD_H, PAL } from './config.js?v=0.44.0';
import { sfx } from './audio.js?v=0.44.0';
import { clamp } from './util.js?v=0.44.0';
import { ROCK, METAL } from './gore.js?v=0.44.0';
import { BOMB_DAMAGE } from './weapons.js?v=0.44.0';
import { look } from './look.js?v=0.44.0';
import { drawMortarRing } from './bullets.js?v=0.44.0';
import { duskSpireImage } from './terrain.js?v=0.44.0';
import { PLACE, MARK, BOX, piece, turned, solidAt, turnPt, crystalPic, shardPic, throatPic, heartPic, pistonPic, rockPic, flamePic, geyserPic, FIRE_RAMP, GEYSER_W, PISTON_LEN } from './stalkerpics.js?v=0.44.0';

// THE MESA TITAN · THE RISEN CANYON — Rust Moon's boss in the new look
// (owner, after v0.42.0: a new kind of boss in place of the Siege Crawler).
// Its look, "the Brute" (owner's pick, after v0.43.0, of three pixel-art
// takes we drew ourselves, inspired by the owner's Nano Banana design): a
// hulking giant of dark canyon stone with fire glowing through its cracks,
// bone horns, burning eyes and a maw that hangs open over a glowing throat,
// standing on the canyon floor at the right; long arms whose forearms
// telescope out on pistons to reach right across the screen. It screams.
//
// Weak spots, at three heights, so you move all over:
//   low: three crystals on each fist (a few hits each, +50). A fist with no
//     crystals is broken (dark, no crystal attacks); they grow back 8 s
//     later (6 s in stage 3), a glow creeping in. Fists are easiest to hit
//     as they rest on the floor after a slam.
//   high: its mouth. Once a hand is broken it breathes fire: its jaw drops
//     and its throat blazes while it draws breath, burns and a moment
//     after: only then can its mouth be hit, and that drains its health
//     (with both hands broken, it breathes fire more often).
//   middle: stage 3, after its body slam it's winded for 2 s and a heart
//     crystal glows open in its chest.
// Attacks (every one warned; never more than two at once, the second a
// second after the first):
//   stage 1 (one at a time): fist slam, tower throw, crystal spray,
//     backhand (its arm sweeps a marked arc), fire breath.
//   stage 2 (66%, "MY FUCKING HANDS!"; seams of fire open across it,
//     crystals grow back bigger): + rockfall clap, double slam, crushing
//     grab; pairs every other round.
//   stage 3 (33%, "I'LL BURY YOU IN STONE"; slabs break off it, the fire
//     inside showing): + body slam, fists that chase you, lava geysers;
//     pairs.
// Rock and fire: rock dust and explosions, no blood.

// ---------------------------------------------------------------- numbers
const HP = 165;
const FOOT = 106; // its feet's undersides, from the top of its picture
const SINK = 4; // (its feet sunk a little into the canyon floor)
export const RIGHT = BOX.x1; // its right edge, from its picture's left
const HOME_X = VIEW_W - RIGHT + 3;
const LEFT_X = [0, HOME_X - 20, HOME_X - 30, HOME_X - 40]; // how far it wades in (further each stage)
const LEAN = [0, -0.05, -0.11, -0.17]; // how far it leans in (further each stage)
const SPEED = [0, 13, 16, 19]; // wading
const IDLE = [0, 1.8, 1.5, 1.25]; // rest between rounds
const STAGGER = 1.0; // before a pair's second attack
const CRYSTAL_HP = [0, 3, 4, 4];
const REGROW = [0, 8, 8, 6]; // after a hand breaks, before its crystals grow back
const GROW = 2.2; // ...and how long they take to grow
const EXT_MAX = 140; // how far a forearm telescopes out
const SLAM_WARN = [0, 0.9, 0.8, 0.7];
const SLAM_DROP = 0.16;
const SLAM_REST = [0, 0.95, 0.85, 0.75];
const BEAM_WARN = [0, 0.9, 0.8, 0.7]; // fire breath: drawing breath, its slice shown
const BEAM_SWEEP = 1.0;
const BEAM_WIDTH = [0, 0.5, 0.6, 0.7];
const OPEN_AFTER = 1.0; // its mouth stays open after the fire
const SWEEP_WARN = [0, 0.9, 0.8, 0.7]; // backhand
const SWEEP_TIME = 0.38;
const SWEEP_ARC = 1.1; // radians it sweeps through
const GRAB_TRACK = 0.55; // crushing grab: it follows you, then locks
const GRAB_CLOSE = [0, 0.6, 0.6, 0.5]; // ...and the circle closes this long before the snap
const GRAB_R = 9; // caught within this of where it snaps: crushed (3 blocks)
const GEYSER_WARN = 0.85;
const GEYSER_TIME = 0.65;
const GEYSER_N = [0, 0, 4, 5];
const JAW_OPEN = 0.45; // radians its jaw drops
const SPRAY_WARN = [0, 0.5, 0.45, 0.4];
const SPRAY_N = [0, 5, 6, 7];
const CLAP_N = [0, 5, 6, 7];
const WINDED = 2.0;
const WAVE_H = 9; // a slam's dust wave (1 block)
const WALL_H = 16; // the body slam's wall of rock
const SMOKE = ['#3a2a2a', '#4d3f45', '#5e4a44'];
const SPARKS = ['#fff6c0', '#ffd448', '#f2a428'];

// Its pieces' resting angles (pivot to far joint), lengths.
const len = (n) => Math.hypot(PLACE[n].to.x - PLACE[n].pivot.x, PLACE[n].to.y - PLACE[n].pivot.y);
const baseAng = (n) => Math.atan2(PLACE[n].to.y - PLACE[n].pivot.y, PLACE[n].to.x - PLACE[n].pivot.x);
const ARM = {
  F: { upper: 'upperF', fore: 'foreF', L1: len('upperF'), L2: len('foreF'), b1: baseAng('upperF'), b2: baseAng('foreF'), marks: MARK.crystalsF },
  B: { upper: 'upperB', fore: 'foreB', L1: len('upperB'), L2: len('foreB'), b1: baseAng('upperB'), b2: baseAng('foreB'), marks: MARK.crystalsB },
};
const SIDES = ['F', 'B'];

// ---------------------------------------------------------------- helpers
const pc = (g) => g.playerCenter();
const norm = (a) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
const toward = (v, to, rate, dt) => v + clamp(to - v, -rate * dt, rate * dt);
const frontX = (e) => e.x + BOX.x0 + 6; // (its nearest part: its front hand at rest)
const whole = (e, s) => e.crys[s].filter((c) => c.hp > 0).length;
const broken = (e, s) => whole(e, s) === 0;
const brokenHands = (e) => SIDES.filter((s) => broken(e, s)).length;

// Where its pieces are this frame (all in world game pixels): their pivots
// and angles, its eye, heart and crystals, its forearms' pistons.
function pose(e, dt, g) {
  const ox = e.x;
  const oy = e.y + e.sink + e.bob;
  const T = PLACE.torso.pivot;
  const tp = { x: ox + T.x, y: oy + T.y };
  const lean = e.lean;
  const onT = (p) => {
    const r = turnPt(p.x - T.x, p.y - T.y, lean);
    return { x: tp.x + r.x, y: tp.y + r.y };
  };
  const parts = [];
  const put = (n, at, a, extra) => {
    const P = { n, x: at.x, y: at.y, a, cs: Math.cos(a), sn: Math.sin(a), ...extra };
    parts.push(P);
    return P;
  };
  // the arms: each hand eases towards where it's wanted (or its rest), then
  // the arm reaches it (its forearm telescoping out if it's too far)
  const arms = {};
  for (const s of SIDES) {
    const A = e.arms[s];
    const D = ARM[s];
    const S = onT(PLACE[D.upper].pivot);
    const rest = onT(PLACE[D.fore].to);
    const W = e.want[s];
    const tx = W ? W.x : rest.x;
    const ty = W ? W.y : rest.y;
    const v = W ? W.v : 150;
    if (!A.hand) A.hand = { x: rest.x, y: rest.y };
    if (v === Infinity) {
      A.hand.x = tx;
      A.hand.y = ty;
    } else {
      const dx = tx - A.hand.x, dy = ty - A.hand.y;
      const d = Math.hypot(dx, dy);
      const step = v * dt;
      if (d <= step) {
        A.hand.x = tx;
        A.hand.y = ty;
      } else {
        A.hand.x += (dx / d) * step;
        A.hand.y += (dy / d) * step;
      }
    }
    // the hand never goes into the canyon floor (except with all of it,
    // rising out of it or sinking back)
    if (!e.sink) A.hand.y = Math.min(A.hand.y, g.terrain.floorY - 5);
    const dx = A.hand.x - S.x, dy = A.hand.y - S.y;
    const d = Math.hypot(dx, dy) || 0.01;
    const a = Math.atan2(dy, dx);
    if (A.up === undefined) A.up = D.b1 + lean;
    if (d >= D.L1 + D.L2 - 0.05) {
      A.ext = Math.min(EXT_MAX, d - D.L1 - D.L2);
      A.up = a;
      A.fore = a;
    } else {
      A.ext = 0;
      const dd = Math.max(d, Math.abs(D.L1 - D.L2) + 0.05);
      const al = Math.acos(clamp((D.L1 * D.L1 + dd * dd - D.L2 * D.L2) / (2 * D.L1 * dd), -1, 1));
      const u1 = a - al, u2 = a + al;
      A.up = Math.abs(norm(u1 - A.up)) <= Math.abs(norm(u2 - A.up)) ? u1 : u2;
      const E = { x: S.x + Math.cos(A.up) * D.L1, y: S.y + Math.sin(A.up) * D.L1 };
      A.fore = Math.atan2(A.hand.y - E.y, A.hand.x - E.x);
    }
    const E = { x: S.x + Math.cos(A.up) * D.L1, y: S.y + Math.sin(A.up) * D.L1 };
    const F = { x: E.x + Math.cos(A.fore) * A.ext, y: E.y + Math.sin(A.fore) * A.ext };
    arms[s] = { S, E, F, up: A.up - D.b1, fore: A.fore - D.b2, ang: A.fore, ext: A.ext };
  }
  // (back to front, the order they're drawn in)
  put('upperB', arms.B.S, arms.B.up, { side: 'B' });
  put('legB', { x: ox + PLACE.legB.pivot.x, y: oy + PLACE.legB.pivot.y - e.lift[1] - e.bob }, 0);
  put('legF', { x: ox + PLACE.legF.pivot.x, y: oy + PLACE.legF.pivot.y - e.lift[0] - e.bob }, 0);
  put('torso', tp, lean, { look: e.stageLook });
  put('foreB', arms.B.F, arms.B.fore, { side: 'B', arm: arms.B });
  const hp = onT(PLACE.head.pivot);
  const ha = lean + e.head;
  put('head', hp, ha);
  const jo = turnPt(PLACE.jaw.pivot.x - PLACE.head.pivot.x, PLACE.jaw.pivot.y - PLACE.head.pivot.y, ha);
  put('jaw', { x: hp.x + jo.x, y: hp.y + jo.y }, ha - e.open * JAW_OPEN);
  put('brow', hp, ha);
  put('upperF', arms.F.S, arms.F.up, { side: 'F' });
  put('foreF', arms.F.F, arms.F.fore, { side: 'F', arm: arms.F });
  e.parts = parts;
  e.armsNow = arms;
  // its mouth (its throat, lower as the jaw drops) and heart
  const eo = turnPt(MARK.mouth.x - PLACE.head.pivot.x, MARK.mouth.y - PLACE.head.pivot.y + e.open * 1.8, ha);
  e.mouthAt = { x: hp.x + eo.x, y: hp.y + eo.y };
  const ey = turnPt(MARK.eye.x - PLACE.head.pivot.x, MARK.eye.y - PLACE.head.pivot.y, ha);
  e.eyesAt = { x: hp.x + ey.x, y: hp.y + ey.y };
  e.heartAt = onT(MARK.heart);
  // its crystals (base, tip and the angle from one to the other)
  e.crysAt = {};
  for (const s of SIDES) {
    const P = parts.find((q) => q.n === ARM[s].fore);
    const piv = PLACE[ARM[s].fore].pivot;
    const big = e.phase >= 2 ? 1.25 : 1;
    e.crysAt[s] = ARM[s].marks.map(({ tip, base }) => {
      const b = turnPt(base.x - piv.x, base.y - piv.y, P.a);
      const t = turnPt(base.x - piv.x + (tip.x - base.x) * big, base.y - piv.y + (tip.y - base.y) * big, P.a);
      const B = { x: P.x + b.x, y: P.y + b.y };
      const Tp = { x: P.x + t.x, y: P.y + t.y };
      return { base: B, tip: Tp, a: Math.atan2(Tp.y - B.y, Tp.x - B.x), len: Math.hypot(Tp.x - B.x, Tp.y - B.y) };
    });
  }
  // a rough box round all of it (a quick test before the pixel-exact one)
  let x0 = ox + BOX.x0, x1 = ox + BOX.x1, y0 = oy + BOX.y0 - 4;
  for (const s of SIDES) {
    const h = e.arms[s].hand;
    x0 = Math.min(x0, h.x - 16, arms[s].E.x - 4);
    x1 = Math.max(x1, h.x + 16);
    y0 = Math.min(y0, h.y - 16, arms[s].E.y - 8);
  }
  e.bbox = { x0, x1, y0: y0 - 10, y1: g.terrain.floorY + 2 };
}

// What's at a point (front first): a crystal, its eye or heart (open), or
// just stone (n: which piece). null: nothing.
function thingAt(e, x, y) {
  const t = pieceAt(e, x, y);
  // Its throat and heart are set back in its mouth and chest (and its
  // head hangs in front of its chest as it lies winded): while one is
  // open, a shot at its height that meets stone in front of it counts as
  // reaching it (lined up with the glow, it always gets there).
  const eye = e.mouthOpen && Math.abs(y - e.mouthAt.y) <= 3 && x <= e.mouthAt.x + 3;
  const heart = e.heartOpen && Math.abs(y - e.heartAt.y) <= 4 && x <= e.heartAt.x + 4;
  if (t && t.what !== 'stone') return t;
  if (eye && (t || Math.abs(x - e.mouthAt.x) <= 3)) return { what: 'mouth' };
  if (heart && (t || Math.abs(x - e.heartAt.x) <= 4)) return { what: 'heart' };
  return t;
}
function pieceAt(e, x, y) {
  const P = e.parts;
  for (let i = P.length - 1; i >= 0; i--) {
    const q = P[i];
    if (q.n === 'foreF' || q.n === 'foreB') {
      const s = q.side;
      const C = e.crysAt[s];
      for (let k = 0; k < 3; k++) {
        const c = e.crys[s][k];
        const at = C[k];
        // (along its line from base to tip, with a pixel to spare round it)
        const ux = Math.cos(at.a), uy = Math.sin(at.a);
        const rx = x - at.base.x, ry = y - at.base.y;
        const along = rx * ux + ry * uy;
        const across = Math.abs(-rx * uy + ry * ux);
        const L = c.hp > 0 ? at.len : 2;
        if (along >= -1 && along <= L + 1 && across <= 2.6 * (1 - (along / (L + 2)) * 0.5)) return c.hp > 0 ? { what: 'crystal', s, k } : { what: 'stone', n: q.n };
      }
      if (solidAt(q.n, q.cs, q.sn, x - q.x, y - q.y)) return { what: 'stone', n: q.n };
      // its piston
      const A = q.arm;
      if (A.ext > 0.5) {
        const ux = Math.cos(A.ang), uy = Math.sin(A.ang);
        const rx = x - A.E.x, ry = y - A.E.y;
        const along = rx * ux + ry * uy;
        if (along >= 0 && along <= A.ext && Math.abs(-rx * uy + ry * ux) <= 1.6) return { what: 'stone', n: 'piston' };
      }
      continue;
    }
    if (solidAt(q.n, q.cs, q.sn, x - q.x, y - q.y, q.look)) return { what: 'stone', n: q.n };
  }
  return null;
}

// A shot counts along its centre line, the first thing it meets from its
// left; your ship by its whole height.
function scan(e, x, y, w, h, shots) {
  if (!e.parts || e.mode === 'dying' || e.mode === 'enter') return null;
  const B = e.bbox;
  if (x > B.x1 || x + w < B.x0 || y > B.y1 || y + h < B.y0) return null;
  const rows = shots || h <= 2 ? [y + h / 2] : [y + 0.5, y + h / 2, y + h - 0.5];
  const xa = Math.max(x, B.x0), xb = Math.min(x + w, B.x1);
  for (let cx = xa; cx <= xb; cx += 0.5) {
    for (const r of rows) {
      const t = thingAt(e, cx, r);
      if (!t) continue;
      if (!shots) return 'hit';
      e.hitWhat = t;
      if (t.what === 'crystal') return 'hit';
      if (t.what === 'mouth' || t.what === 'heart') return e.mode === 'fight' ? 'hit' : 'block';
      return 'block';
    }
  }
  return null;
}

// A ray from (x, y) at angle a, to the screen's edge, the canyon floor or
// a rock spire (which stop its eye beam).
function rayEnd(g, x, y, a) {
  const ux = Math.cos(a), uy = Math.sin(a);
  let s = 0;
  for (; s < 320; s += 2) {
    const px = x + ux * s, py = y + uy * s;
    if (px < -4 || px > VIEW_W + 4 || py < HUD_H || py > g.terrain.floorY || (s > 8 && g.terrain.solid(px - 1, py - 1, 2, 2))) break;
  }
  return { x: x + ux * s, y: y + uy * s, len: s };
}

function breakCrystal(e, s, k, g) {
  const c = e.crys[s][k];
  c.hp = 0;
  const at = e.crysAt[s][k];
  const mx = (at.base.x + at.tip.x) / 2, my = (at.base.y + at.tip.y) / 2;
  g.fx.flash(mx, my, 14, 'amber', 0.8, 0.15);
  g.fx.debris(mx, my, 8, SPARKS, 70);
  g.burst(mx, my, 8, 70, SPARKS);
  sfx.shatter();
  g.score += 50;
  g.popups.push({ x: mx - 4, y: my - 8, text: '+50', t: 0.8 });
  if (broken(e, s)) {
    e.beamDue = true; // (a hand broken: its fire breath comes next)
    sfx.scream('rage');
    e.regrow[s] = REGROW[e.phase];
    e.growT[s] = 0;
    sfx.crack();
    g.shake = Math.max(g.shake, 3);
  }
}

// Its crystals growing back (on a broken hand, after a while), or all of
// them, bigger, as a stage begins.
function regrowAll(e, s) {
  e.regrow[s] = 0;
  e.growT[s] = 0.001;
}
function updateCrystals(e, dt, g) {
  for (const s of SIDES) {
    for (const c of e.crys[s]) c.flash = Math.max(0, c.flash - dt);
    if (e.regrow[s] > 0 && e.mode === 'fight') {
      e.regrow[s] -= dt;
      if (e.regrow[s] <= 0) regrowAll(e, s);
    }
    if (e.growT[s] > 0) {
      e.growT[s] += dt;
      if (e.growT[s] >= GROW) {
        e.growT[s] = 0;
        for (const c of e.crys[s]) {
          c.hp = CRYSTAL_HP[e.phase];
          c.flash = 0.12;
        }
        const at = e.crysAt[s] && e.crysAt[s][1];
        if (at) g.fx.flash(at.base.x, at.base.y, 16, 'amber', 0.7, 0.2);
        sfx.iceChip();
      }
    }
  }
}

// ---------------------------------------------------------------- moving
// Wades about the right of the screen (further in each stage), its legs
// lifting in turn, leaning in.
function wade(e, dt, g, k = 1) {
  if (e.dest === undefined || Math.abs(e.dest - e.x) < 1.5) e.dest = LEFT_X[e.phase] + g.rand() * (HOME_X - LEFT_X[e.phase]);
  const want = clamp((e.dest - e.x) * 1.5, -SPEED[e.phase], SPEED[e.phase]) * k;
  e.vx = toward(e.vx, want, 40, dt);
  e.x += e.vx * dt;
}
function legs(e, dt) {
  // (it steps all the time, a heavy giant keeping its footing as the canyon
  // floor slides under it; faster as it wades)
  e.walk += dt * (2.6 + Math.abs(e.vx) * 0.12);
  const s = Math.sin(e.walk);
  e.lift = [Math.max(0, s) * 2.5, Math.max(0, -s) * 2.5];
  e.bob = Math.abs(Math.cos(e.walk)) * 0.75 - 0.4;
}

// ---------------------------------------------------------------- attacks
// Each returns true when finished; a.t is the time since it began.
const reach = (e, s, x, y, v = 200) => (e.want[s] = { x, y, v });
const ATTACKS = {
  // Fist slam: a red ring on the floor where you are, the fist rising over
  // it; then it crashes down (2 blocks) and a dust wave rolls along the
  // floor both ways (1 block; fly over it). The fist rests a moment on the floor.
  slam(e, a, dt, g) {
    const s = a.side;
    const fy = g.terrain.floorY;
    const warn = a.warn || SLAM_WARN[e.phase];
    const rest = a.rest || SLAM_REST[e.phase];
    if (!a.started) {
      a.started = true;
      const p = pc(g);
      const lead = a.lead ? clamp(e.pvx || 0, -60, 60) * 0.7 : 0;
      a.tx = clamp(p.x + lead, 8, frontX(e) - 4);
      a.hover = HUD_H + 14;
      e.rings.push((a.ring = { x: a.tx, y: fy - 3, t: 0, life: warn + SLAM_DROP }));
      sfx.rumble();
      a.warned = a.t;
    }
    if (a.t < warn) {
      // (it rises first, then moves across above you: never sweeping
      // through you on the way)
      const H = e.arms[s].hand;
      reach(e, s, H.y > a.hover + 6 ? H.x + clamp(a.tx - H.x, -30, 30) * 0.15 : a.tx, a.hover, 300);
      return false;
    }
    if (a.t < warn + SLAM_DROP) {
      if (a.live === undefined) a.live = a.t;
      const k = (a.t - warn) / SLAM_DROP;
      reach(e, s, a.tx, a.hover + (fy - 7 - a.hover) * k * k, Infinity);
      return false;
    }
    if (!a.hit) {
      a.hit = true;
      e.waves.push({ x: a.tx - 6, vx: -95, h: WAVE_H }, { x: a.tx + 6, vx: 95, h: WAVE_H });
      g.shake = Math.max(g.shake, 5);
      g.fx.dust(a.tx, fy - 2, 1, g.terrain.dust);
      for (let i = 0; i < 10; i++) g.burst(a.tx - 8 + g.rand() * 16, fy - 1, 2, 60, g.terrain.dust);
      sfx.stomp();
    }
    reach(e, s, a.tx, fy - 7, Infinity);
    return a.t > warn + SLAM_DROP + rest;
  },

  // Tower throw: its fist digs into the floor in front of it and rips a
  // rock tower up out of the canyon, lifts it overhead (a ring shows where
  // it will land: where you are), and lobs it. It bursts into fragments.
  throw(e, a, dt, g) {
    const s = a.side;
    const fy = g.terrain.floorY;
    if (!a.started) {
      a.started = true;
      a.gx = clamp(frontX(e) - 10, 20, VIEW_W);
    }
    if (a.t < 0.4) {
      reach(e, s, a.gx, fy - 6, 240);
      return false;
    }
    if (!a.rock) {
      a.rock = g.spawnEnemy('titanTower', a.gx, fy, { held: true, byBoss: true, seed: 1 + Math.floor(g.rand() * TOWER_LOOKS), owner: e.round });
      g.fx.dust(a.gx, fy - 2, 0.8, g.terrain.dust);
      sfx.crack();
      g.shake = Math.max(g.shake, 3);
    }
    const H = e.arms[s].hand;
    a.rock.x = H.x;
    a.rock.y = H.y - 10;
    if (a.t < 0.8) {
      // (ripped up out of the floor)
      reach(e, s, a.gx, fy - 20, 60);
      if (g.rand() < 0.5) g.burst(a.gx - 4 + g.rand() * 8, fy - 1, 1, 40, g.terrain.dust);
      return false;
    }
    if (!a.aimed) {
      a.aimed = true;
      const p = pc(g);
      a.rock.tx = clamp(p.x, 6, VIEW_W - 6);
      a.rock.ty = clamp(p.y, HUD_H + 6, fy - 4);
      a.rock.ring = true;
      a.warned = a.t;
    }
    if (a.t < 1.25) {
      reach(e, s, e.x + 36, HUD_H + 10, 220);
      a.rock.spin = (a.t - 0.8) * 2;
      return false;
    }
    if (a.rock.held) {
      a.live = a.t;
      a.rock.held = false;
      a.rock.x0 = a.rock.x;
      a.rock.y0 = a.rock.y;
      sfx.mortar();
    }
    reach(e, s, a.rock.tx * 0.3 + (e.x + 20) * 0.7, HUD_H + 40, 260);
    return a.t > 1.7;
  },

  // Crystal spray: a fist's crystals glow hot, it raises it towards you,
  // then flicks a fan of crystal shards (1 block each). Only a fist with
  // crystals.
  spray(e, a, dt, g) {
    const s = a.side;
    const warn = SPRAY_WARN[e.phase];
    const S = e.armsNow[s].S;
    const p = pc(g);
    if (!a.started) {
      a.started = true;
      a.warned = a.t;
      sfx.charge(warn);
    }
    const ang = Math.atan2(p.y - S.y, p.x - S.x);
    const r = ARM[s].L1 + ARM[s].L2 + 6;
    if (a.t < warn) {
      e.hot[s] = 1;
      reach(e, s, S.x + Math.cos(ang) * r, S.y + Math.sin(ang) * r, 220);
      return false;
    }
    if (!a.fired) {
      a.fired = true;
      a.live = a.t;
      if (broken(e, s)) return true; // (its crystals were shot off while it wound up)
      const H = e.arms[s].hand;
      const aim = Math.atan2(p.y - H.y, p.x - H.x);
      const n = SPRAY_N[e.phase];
      for (let i = 0; i < n; i++) {
        const shot = g.fireShot(H.x, H.y, aim + (i / (n - 1) - 0.5) * 0.95, 82, 'shard', true);
        shot.draw = drawShard;
      }
      g.fx.flash(H.x, H.y, 16, 'amber', 0.8, 0.12);
      sfx.shatter();
    }
    reach(e, s, S.x + Math.cos(ang - 0.4) * r, S.y + Math.sin(ang - 0.4) * r, 300);
    return a.t > warn + 0.5;
  },

  // Backhand: a red arc shows the slice its arm will sweep (from its
  // shoulder out to just past you); its arm winds back, then shoots out
  // straight on its piston and sweeps through it (2 blocks), and pulls
  // back. Get out of the slice: further away, above or below it.
  backhand(e, a, dt, g) {
    const s = a.side;
    const warn = SWEEP_WARN[e.phase];
    const S = e.armsNow[s].S;
    if (!a.started) {
      a.started = true;
      const p = pc(g);
      let mid = Math.atan2(p.y - S.y, p.x - S.x);
      if (mid < 0) mid += Math.PI * 2;
      mid = clamp(mid, Math.PI * 0.62, Math.PI * 1.36); // (always out to the left)
      a.dir = g.rand() < 0.5 ? 1 : -1;
      a.a0 = mid - (a.dir * SWEEP_ARC) / 2;
      a.a1 = mid + (a.dir * SWEEP_ARC) / 2;
      a.R = clamp(Math.hypot(p.x - S.x, p.y - S.y) + 22, 40, ARM[s].L1 + ARM[s].L2 + EXT_MAX);
      a.sweep = { x: S.x, y: S.y, a0: a.a0, a1: a.a1, R: a.R, dir: a.dir };
      e.sweeps.push(a.sweep);
      a.warned = a.t;
      sfx.charge(warn);
    }
    const back = (ARM[s].L1 + ARM[s].L2) * 0.8;
    if (a.t < warn) {
      // (wound back, behind where the sweep begins)
      const w = a.a0 - a.dir * 0.35;
      reach(e, s, S.x + Math.cos(w) * back, S.y + Math.sin(w) * back, 220);
      return false;
    }
    if (a.live === undefined) {
      a.live = a.t;
      a.prev = a.a0;
      e.sweeps = e.sweeps.filter((w) => w !== a.sweep);
      sfx.cannon();
      sfx.rumble();
    }
    const t = a.t - warn;
    const k = clamp(t / SWEEP_TIME, 0, 1);
    const ang = a.a0 + (a.a1 - a.a0) * (k * k * (3 - 2 * k));
    if (t <= SWEEP_TIME + 0.02) {
      reach(e, s, S.x + Math.cos(ang) * a.R, S.y + Math.sin(ang) * a.R, Infinity);
      // (anything inside the slice it has just swept is hit, however fast
      // it moves)
      if (g.playerVulnerable()) {
        const P = pc(g);
        const d = Math.hypot(P.x - S.x, P.y - S.y);
        let pa = Math.atan2(P.y - S.y, P.x - S.x);
        if (pa < 0) pa += Math.PI * 2;
        const lo = Math.min(a.prev, ang) - 0.04, hi = Math.max(a.prev, ang) + 0.04;
        if (d > 8 && d < a.R + 4 && pa >= lo && pa <= hi) g.hurtPlayer(2, e);
      }
      if (g.rand() < 0.7) g.fx.spark(S.x + Math.cos(ang) * a.R, S.y + Math.sin(ang) * a.R, -Math.sin(ang) * 40 * a.dir, Math.cos(ang) * 40 * a.dir, 0.25);
      a.prev = ang;
      return false;
    }
    return t > SWEEP_TIME + 0.75;
  },

  // Fire breath (only once a hand is broken): its jaw drops and its throat
  // blazes as it draws breath; two dotted guide lines show the slice it
  // will burn, centred on you; then a stream of fire sweeps it (2 blocks).
  // Rock towers stop it. Its mouth can be hit from the moment its jaw drops
  // until a moment after.
  breath(e, a, dt, g) {
    const warn = BEAM_WARN[e.phase];
    const p = pc(g);
    if (!a.started) {
      a.started = true;
      const mid = Math.atan2(p.y - e.mouthAt.y, p.x - e.mouthAt.x);
      const dir = g.rand() < 0.5 ? 1 : -1;
      const w = BEAM_WIDTH[e.phase];
      a.arc = { from: mid - (dir * w) / 2, to: mid + (dir * w) / 2 };
      e.guide = a.arc;
      a.warned = a.t;
      sfx.inhale(warn);
    }
    e.wantHead = clamp(norm((a.arc.from + a.arc.to) / 2 - Math.PI) * 0.6, -0.45, 0.35);
    e.openWant = 1;
    if (a.t < warn) return false;
    e.guide = null;
    const k = clamp((a.t - warn) / BEAM_SWEEP, 0, 1);
    if (!a.on) {
      a.on = true;
      a.live = a.t;
      sfx.fire(BEAM_SWEEP + 0.15);
    }
    if (a.t < warn + BEAM_SWEEP) {
      const ang = a.arc.from + (a.arc.to - a.arc.from) * k;
      const m = e.mouthAt;
      const end = rayEnd(g, m.x, m.y, ang);
      e.beam = { x: m.x, y: m.y, ang, len: end.len };
      if (g.playerVulnerable()) {
        for (let d = 4; d < end.len; d += 2) {
          const r = fireR(d);
          if (g.touchesPlayer(m.x + Math.cos(ang) * d - r, m.y + Math.sin(ang) * d - r, r * 2, r * 2)) {
            g.hurtPlayer(2, e);
            break;
          }
        }
      }
      if (Math.floor(a.t * 30) % 2 === 0) g.burst(end.x, end.y, 2, 40, FIRE);
      return false;
    }
    e.beam = null;
    return a.t > warn + BEAM_SWEEP + OPEN_AFTER;
  },

  // Crushing grab (stage 2+): a red circle closes in round you while its
  // open claw looms over you, following you; then the circle locks where
  // you are, shrinks, and the fist snaps shut on it: caught inside, you're
  // crushed (3 blocks). Get out of the circle.
  grab(e, a, dt, g) {
    const s = a.side;
    const p = pc(g);
    if (!a.started) {
      a.started = true;
      a.ring = { x: p.x, y: p.y, r: 16, t: 0 };
      e.grabs.push(a.ring);
      a.warned = a.t;
      sfx.growl();
    }
    const close = GRAB_CLOSE[e.phase];
    if (a.t < GRAB_TRACK) {
      a.ring.x += clamp(p.x - a.ring.x, -90 * dt, 90 * dt);
      a.ring.y += clamp(p.y - a.ring.y, -90 * dt, 90 * dt);
      reach(e, s, a.ring.x + 10, a.ring.y - 18, 300);
      return false;
    }
    if (a.t < GRAB_TRACK + close) {
      // (locked: the circle shrinks to where it will snap)
      if (!a.locked) {
        a.locked = true;
        sfx.tick();
      }
      a.ring.r = 16 - (16 - GRAB_R) * ((a.t - GRAB_TRACK) / close);
      reach(e, s, a.ring.x + 8, a.ring.y - 14, 120);
      return false;
    }
    if (a.live === undefined) {
      a.live = a.t;
      e.grabs = e.grabs.filter((r) => r !== a.ring);
      const P = pc(g);
      if (g.playerVulnerable() && Math.hypot(P.x - a.ring.x, P.y - a.ring.y) <= GRAB_R) g.hurtPlayer(3, e);
      g.shake = Math.max(g.shake, 5);
      g.fx.flash(a.ring.x, a.ring.y, 16, 'warm', 0.7, 0.12);
      g.fx.dust(a.ring.x, a.ring.y, 0.5, g.terrain.dust, false);
      g.burst(a.ring.x, a.ring.y, 10, 60, ROCK);
      sfx.snap();
      sfx.stomp();
    }
    reach(e, s, a.ring.x, a.ring.y, Infinity);
    return a.t > GRAB_TRACK + close + 0.45;
  },

  // Lava geysers (stage 3): it roars and cracks glow open in the canyon
  // floor (the first under you, a "!" over each); then columns of fire
  // burst up from them, floor to sky (2 blocks). Slip between them.
  geysers(e, a, dt, g) {
    const fy = g.terrain.floorY;
    if (!a.started) {
      a.started = true;
      const p = pc(g);
      a.cols = [clamp(p.x, 6, frontX(e) - 6)];
      const n = GEYSER_N[e.phase] || 4;
      for (let tries = 0; a.cols.length < n && tries < 80; tries++) {
        const x = 6 + g.rand() * (frontX(e) - 12);
        if (a.cols.every((c) => Math.abs(c - x) > 24)) a.cols.push(x);
      }
      a.vents = a.cols.map((x, i) => ({ x, t: -i * 0.09, on: 0 }));
      for (const v of a.vents) e.vents.push(v);
      a.cols.forEach((x, i) => g.later(i * 0.09, () => g.warn(x, fy - 10, GEYSER_WARN, 'up')));
      a.warned = a.t;
      sfx.rumble();
      sfx.scream('rage');
      e.shudder = 1.5;
    }
    for (const v of a.vents) {
      v.t += dt;
      const was = v.on;
      v.on = v.t >= GEYSER_WARN && v.t < GEYSER_WARN + GEYSER_TIME ? 1 : 0;
      if (v.on && !was) {
        if (a.live === undefined) a.live = a.t;
        g.shake = Math.max(g.shake, 3);
        g.fx.flash(v.x, fy - 8, 18, 'warm', 0.8, 0.15);
        sfx.explode(0.5);
      }
      if (v.on && g.playerVulnerable() && g.touchesPlayer(v.x - 3.5, HUD_H, 7, fy - HUD_H)) g.hurtPlayer(2, e);
      if (v.on && g.rand() < 0.5) g.burst(v.x, HUD_H + g.rand() * (fy - HUD_H), 1, 40, FIRE);
    }
    const done = a.vents.every((v) => v.t >= GEYSER_WARN + GEYSER_TIME);
    if (done) e.vents = e.vents.filter((v) => !a.vents.includes(v));
    return done && a.t > GEYSER_WARN + GEYSER_TIME + 0.3;
  },

  // Rockfall clap (stage 2+): both hands rise overhead and clap with a
  // boom; red "!" marks flash along the top (the first right above you),
  // then rocks fall under each.
  clap(e, a, dt, g) {
    const cx = e.x + 34;
    if (a.t < 0.7) {
      reach(e, 'F', cx - 14, HUD_H + 10, 240);
      reach(e, 'B', cx + 14, HUD_H + 10, 240);
      if (!a.started) {
        a.started = true;
        sfx.rumble();
      }
      return false;
    }
    if (a.t < 0.82) {
      reach(e, 'F', cx - 2, HUD_H + 12, 400);
      reach(e, 'B', cx + 2, HUD_H + 12, 400);
      return false;
    }
    reach(e, 'F', cx - 2, HUD_H + 12, 400);
    reach(e, 'B', cx + 2, HUD_H + 12, 400);
    if (!a.cols) {
      g.shake = Math.max(g.shake, 5);
      g.fx.shock(cx, HUD_H + 12, 26, 0.4);
      g.fx.flash(cx, HUD_H + 12, 20, 'pale', 0.6, 0.12);
      sfx.stomp();
      const p = pc(g);
      a.cols = [clamp(p.x, 6, VIEW_W - 6)];
      const n = CLAP_N[e.phase];
      for (let tries = 0; a.cols.length < n && tries < 80; tries++) {
        const x = 6 + g.rand() * (VIEW_W - 12);
        if (a.cols.every((c) => Math.abs(c - x) > 14)) a.cols.push(x);
      }
      a.cols.forEach((x, i) => g.later(i * 0.1, () => g.warn(x, HUD_H + 2, 0.85, 'down')));
      a.t0 = a.t;
      a.warned = a.t;
    }
    const per = e.phase === 3 ? 3 : 2;
    a.n = a.n || 0;
    const t = a.t - a.t0;
    while (a.n < a.cols.length * per && t >= 0.85 + Math.floor(a.n / per) * 0.1 + (a.n % per) * 0.3) {
      if (a.live === undefined) a.live = a.t;
      const shot = g.fireShot(a.cols[Math.floor(a.n / per)], HUD_H + 2, Math.PI / 2, 100, 'rock', true);
      shot.draw = drawRock;
      shot.seed = 1 + (a.n % 5);
      a.n++;
    }
    return a.n >= a.cols.length * per && t > 0.85 + a.cols.length * 0.1 + 0.3 * per + 0.2;
  },

  // Body slam (stage 3): it rears up with a roar, then throws itself
  // forward onto the canyon, shoving a wall of rock along the floor (fly
  // over it); then it's winded for 2 s, its heart crystal glowing open in
  // its chest, before it heaves itself up.
  body(e, a, dt, g) {
    const fy = g.terrain.floorY;
    if (!a.started) {
      a.started = true;
      a.warned = a.t;
      sfx.scream('rage');
    }
    if (a.t < 0.8) {
      e.leanTo = 0.14;
      reach(e, 'F', e.x + 20, HUD_H + 8, 160);
      reach(e, 'B', e.x + 50, HUD_H + 6, 160);
      e.shudder = 1;
      return false;
    }
    if (a.t < 1.15) {
      if (a.live === undefined) a.live = a.t;
      e.leanTo = -0.95;
      e.leanRate = 6;
      reach(e, 'F', e.x - 6, fy - 6, 420);
      reach(e, 'B', e.x + 22, fy - 6, 420);
      return false;
    }
    e.leanTo = -0.95;
    if (!a.hit) {
      a.hit = true;
      e.wall = { x: e.x - 4, vx: -105 };
      g.shake = 8;
      g.flash = 0.08;
      for (let i = 0; i < 4; i++) g.fx.dust(e.x - 6 + i * 14, fy - 3, 1.1, g.terrain.dust);
      sfx.stomp();
      sfx.crack();
    }
    reach(e, 'F', e.x - 6, fy - 6, 300);
    reach(e, 'B', e.x + 22, fy - 6, 300);
    if (a.t < 1.15 + WINDED) {
      e.heartWant = 1;
      return false;
    }
    e.leanTo = LEAN[e.phase];
    e.leanRate = 1.6;
    return a.t > 1.15 + WINDED + 0.8;
  },
};
// Two attacks that work as one: the double slam (the second where you're
// heading) and fists that chase you (three slams in a row).
function expand(name, g) {
  if (name === 'double') return [{ name: 'slam', side: 'F', of: 'double' }, { name: 'slam', side: 'B', lead: true, wait: 0.55, of: 'double' }];
  if (name === 'chase') {
    const first = g.rand() < 0.5 ? 'F' : 'B';
    const other = first === 'F' ? 'B' : 'F';
    return [first, other, first].map((side, i) => ({ name: 'slam', side, warn: 0.55, rest: 0.4, wait: i * 0.75, of: 'chase' }));
  }
  return [{ name }];
}
// What each attack keeps busy.
const USES = { slam: ['arm'], throw: ['arm'], spray: ['arm'], backhand: ['arm'], grab: ['arm'], breath: ['head'], geysers: ['floor'], clap: ['F', 'B'], double: ['F', 'B'], chase: ['F', 'B'], body: ['F', 'B', 'head', 'body', 'floor'] };
const BIG = new Set(['throw', 'backhand', 'clap', 'double', 'chase', 'body', 'geysers']); // (ones that fill the screen)

// Picks its next round: one attack, or (stage 2 every other round, stage 3
// mostly) one that fills the screen and one aimed at you, a second apart.
function startRound(e, g) {
  e.rounds++;
  const ph = e.phase;
  const crystal = SIDES.filter((s) => whole(e, s) > 0);
  const nBroken = brokenHands(e);
  const opts = [['slam', 2], ['throw', 2], ['backhand', 2]];
  if (crystal.length) opts.push(['spray', 2]);
  if (nBroken) opts.push(['breath', nBroken === 2 ? 6 : 4]);
  if (ph >= 2) opts.push(['clap', 2], ['double', 2], ['grab', 2]);
  if (ph >= 3) opts.push(['chase', 2], ['geysers', 2]);
  const choose = (list) => {
    const total = list.reduce((t, o) => t + o[1], 0);
    let r = g.rand() * total;
    for (const o of list) if ((r -= o[1]) <= 0) return o[0];
    return list[0][0];
  };
  // Once a hand is broken it breathes fire: straight away, then every
  // other round (every round but one in three with both hands broken).
  e.sinceBeam = (e.sinceBeam || 0) + 1;
  const beamNow = nBroken && (e.beamDue || e.sinceBeam > (nBroken === 2 ? 1 : 2));
  let first;
  if (ph === 3 && e.rounds % 4 === 0) first = 'body';
  else if (beamNow) first = 'breath';
  else first = choose(opts.filter((o) => o[0] !== e.last && o[0] !== 'breath'));
  if (first === 'breath') {
    e.beamDue = false;
    e.sinceBeam = 0;
  }
  e.last = first;
  const round = [];
  const sideFor = (name, taken) => {
    const free = SIDES.filter((s) => !taken.includes(s));
    const ok = name === 'spray' ? free.filter((s) => whole(e, s) > 0) : free;
    if (!ok.length) return null;
    return ok.includes('F') && g.rand() < 0.62 ? 'F' : ok[Math.floor(g.rand() * ok.length)];
  };
  const taken = [];
  const add = (name, wait) => {
    let side = null;
    if (USES[name].includes('arm')) {
      side = sideFor(name, taken);
      if (!side) return false;
      taken.push(side);
    } else taken.push(...USES[name]);
    for (const a of expand(name, g)) round.push({ side, ...a, t: 0, wait: (a.wait || 0) + wait, done: false });
    return true;
  };
  add(first, 0);
  const pair = first !== 'body' && (ph === 3 ? g.rand() < 0.75 : ph === 2 && e.rounds % 2 === 0);
  if (pair) {
    // (one big one and one aimed at you; never two big ones)
    const aimed = [['slam', 2], ['spray', 2], ['grab', ph >= 2 ? 2 : 0], ['breath', nBroken ? 4 + nBroken : 0]].filter((o) => o[1] > 0 && (BIG.has(first) || o[0] !== first));
    const list = BIG.has(first) ? aimed.filter((o) => (o[0] === 'spray' ? crystal.length : true)) : opts.filter((o) => BIG.has(o[0]) && o[0] !== 'chase');
    const second = list.length ? choose(list) : null;
    const busy = new Set(taken);
    const need = second ? USES[second] : [];
    const clash = !second || (need.includes('arm') ? SIDES.every((s) => busy.has(s)) : need.some((u) => busy.has(u)));
    if (!clash) add(second, STAGGER);
  }
  e.round = round;
}

// ---------------------------------------------------------------- hazards
function updateHazards(e, dt, g) {
  const fy = g.terrain.floorY;
  for (const r of e.rings) r.t += dt;
  e.rings = e.rings.filter((r) => r.t < r.life);
  for (const w of e.waves) {
    w.x += w.vx * dt;
    if (!g.playerVulnerable()) continue;
    const dir = Math.sign(w.vx);
    for (let i = 0; i < 10; i++) {
      const h = w.h * (1 - (i + 1) / 10) * 0.75;
      if (h >= 1 && g.touchesPlayer(dir < 0 ? w.x + i : w.x - i - 1, fy - h, 1, h)) {
        g.hurtPlayer(1, e);
        break;
      }
    }
  }
  e.waves = e.waves.filter((w) => w.x > -12 && w.x < VIEW_W + 12);
  const W = e.wall;
  if (W) {
    W.x += W.vx * dt;
    if (g.rand() < 0.7) g.burst(W.x + 4 + g.rand() * 10, fy - 2, 1, 50, g.terrain.dust);
    // (it hurts where it's drawn: its rocks, from its front back 16 pixels)
    if (g.playerVulnerable()) {
      for (let i = 0; i < 16; i += 2) {
        const h = WALL_H * (i < 4 ? 0.55 + i * 0.11 : 1 - (i - 4) * 0.05);
        if (g.touchesPlayer(W.x + i, fy - h, 2, h)) {
          g.hurtPlayer(2, e);
          break;
        }
      }
    }
    if (W.x < -24) e.wall = null;
  }
}

// ---------------------------------------------------------------- the boss
export const MESA_TITAN_TYPE = {
  boss: true,
  name: 'MESA TITAN',
  title: 'THE RISEN CANYON',
  taunt: 'THIS CANYON IS MY FUCKING BODY',
  stageLines: [null, null, 'MY FUCKING HANDS!', "I'LL BURY YOU IN STONE"],
  killLines: ['BURIED IN STONE', 'CRUSHED. NEXT.', 'DUST TO DUST', 'THE CANYON IS MINE'],
  voice: 'metal',
  music: 'march',
  hp: HP,
  score: 8000,
  explodeSize: 2,
  gore: { rock: true },

  // (Game calls this as the level starts: its pictures are painted then.)
  prepare() {
    const k = look.k;
    for (const n of Object.keys(PLACE)) piece(n, k);
    piece('brow', k);
    piece('jaw', k);
    piece('torso', k, 1);
    piece('torso', k, 2);
    // (its body and head turned to each stage's lean)
    for (const ph of [1, 2, 3]) {
      turned('torso', LEAN[ph], k, ph - 1);
      turned('head', LEAN[ph], k);
      turned('brow', LEAN[ph], k);
      turned('jaw', LEAN[ph], k);
    }
    for (const s of [1, 1.25]) {
      for (const L of ARM.F.marks.concat(ARM.B.marks)) {
        const l = Math.hypot(L.tip.x - L.base.x, L.tip.y - L.base.y) * s;
        for (const how of ['whole', 'hot', 'pale']) crystalPic(+l.toFixed(1), +(1.6 * s).toFixed(2), how, k);
        for (let gg = 1; gg <= 4; gg++) crystalPic(+l.toFixed(1), +(1.6 * s).toFixed(2), 'grow', k, gg);
      }
    }
    crystalPic(0, 0, 'stub', k);
    shardPic(k);
    for (let o = 1; o <= 3; o++) {
      throatPic(o, k);
      throatPic(o, k, true);
      heartPic(o, k);
      heartPic(o, k, true);
    }
    for (let n = 0; n < 3; n++) pistonPic(n, k);
    for (let i = 1; i <= 5; i++) rockPic(6, 5, i, k);
    for (let r = FLAME_MIN; r <= FLAME_MAX; r += 0.25) {
      flamePic(r, true, k);
      flamePic(r, false, k);
    }
    for (let f = 0; f < 4; f++) geyserPic(GEYSER_H, f, k);
    for (let i = 1; i <= TOWER_LOOKS; i++) towerPic(i, k);
    for (let i = 0; i < 6; i++) rockPic(7 + (i % 3), 6 + (i % 4) * 2, 30 + i, k);
  },

  init(e, g) {
    MESA_TITAN_TYPE.prepare();
    e.w = RIGHT;
    e.h = FOOT;
    e.x = HOME_X;
    e.sink = 110;
    e.y = g.terrain.floorY - FOOT + SINK;
    e.vx = 0;
    e.bob = 0;
    e.walk = 0;
    e.lift = [0, 0];
    e.lean = 0;
    e.leanTo = 0;
    e.leanRate = 1.6;
    e.head = 0;
    e.wantHead = 0;
    e.open = 0;
    e.mouthOpen = false;
    e.heart = 0;
    e.heartOpen = false;
    e.shudder = 0;
    e.mode = 'enter';
    e.timer = 0;
    e.phase = 1;
    e.stageLook = 0;
    e.arms = { F: {}, B: {} };
    e.want = { F: null, B: null };
    e.hot = { F: 0, B: 0 };
    e.crys = { F: [0, 1, 2].map(() => ({ hp: CRYSTAL_HP[1], flash: 0 })), B: [0, 1, 2].map(() => ({ hp: CRYSTAL_HP[1], flash: 0 })) };
    e.regrow = { F: 0, B: 0 };
    e.growT = { F: 0, B: 0 };
    e.round = null;
    e.rounds = 0;
    e.idle = 1;
    e.rings = [];
    e.waves = [];
    e.sweeps = [];
    e.grabs = [];
    e.vents = [];
    e.wall = null;
    e.guide = null;
    e.beam = null;
    e.hitWhat = null;
    e.open = 0;
    pose(e, 0, g);
  },

  update(e, dt, g) {
    e.timer += dt;
    e.want.F = null;
    e.want.B = null;
    e.hot.F = 0;
    e.hot.B = 0;
    e.openWant = 0;
    e.heartWant = 0;
    e.wantHead = 0;
    e.shudder = Math.max(0, e.shudder - dt * 2);
    e.y = g.terrain.floorY - FOOT + SINK;
    updateCrystals(e, dt, g);
    const set = (mode) => {
      e.mode = mode;
      e.timer = 0;
    };
    if (e.mode !== 'dying') e.leanTo = LEAN[e.phase]; // (a body slam leans it further)
    // (which way you're heading, for its double slam)
    const pp = pc(g);
    if (e.lastP && dt > 0) e.pvx = (e.pvx || 0) * 0.85 + ((pp.x - e.lastP) / dt) * 0.15;
    e.lastP = pp.x;

    switch (e.mode) {
      case 'enter': {
        // The ground shakes, rocks tumble down the canyon, then it rises
        // out of the canyon floor with a roar.
        if (!e.entered) {
          e.entered = true;
          g.darkenTo(0.25);
          sfx.rumble();
        }
        g.shake = Math.max(g.shake, e.timer < 1.2 ? 2 : 4);
        if (e.timer < 2 && g.rand() < 0.3) {
          // (rocks tumbling down the canyon: scenery, they don't hurt)
          g.particles.push({ x: e.x - 20 + g.rand() * 100, y: HUD_H, vx: (g.rand() - 0.5) * 10, vy: 50 + g.rand() * 40, life: 1.6, max: 1.6, color: ROCK[Math.floor(g.rand() * 3)], size: 2 });
        }
        if (e.timer > 1.1) {
          e.sink = Math.max(0, 110 - (e.timer - 1.1) * 52);
          if (g.rand() < 0.8) g.burst(e.x + 16 + g.rand() * 60, g.terrain.floorY - 1, 2, 70, g.terrain.dust);
          if (g.rand() < 0.12) g.fx.dust(e.x + 20 + g.rand() * 50, g.terrain.floorY - 2, 0.7, g.terrain.dust);
        }
        if (e.sink <= 0 && e.timer > 1.2) {
          sfx.scream('big');
          g.shake = 6;
          e.shudder = 2;
          set('intro');
          g.showTitle(MESA_TITAN_TYPE);
        }
        break;
      }
      case 'intro':
        e.shudder = Math.max(e.shudder, 0.6);
        if (e.timer > 2.4) {
          g.darkenTo(0);
          set('taunt');
        }
        break;
      case 'taunt':
        wade(e, dt, g, 0.3);
        if (!g.title && !e.taunted) {
          e.taunted = true;
          if (g.state === 'playing') g.say(e, MESA_TITAN_TYPE.taunt);
        }
        if (e.taunted && g.bossMayAttack(e)) {
          set('fight');
          e.idle = 0.6;
        }
        break;
      case 'fight':
        if (!e.round) {
          wade(e, dt, g);
          if (!g.bossMayAttack(e)) break;
          e.idle -= dt;
          if (e.idle <= 0) startRound(e, g);
        } else {
          let done = true;
          let still = false;
          for (const a of e.round) {
            if (a.done) continue;
            done = false;
            if ((a.wait -= dt) > 0) continue;
            a.t += dt;
            if (a.name === 'body' || a.name === 'breath') still = true;
            if (ATTACKS[a.name](e, a, dt, g)) a.done = true;
          }
          if (!still) wade(e, dt, g, 0.35);
          else e.vx = toward(e.vx, 0, 60, dt);
          if (done) {
            e.round = null;
            e.idle = IDLE[e.phase];
          }
        }
        break;
      case 'transition':
        // Untouchable and furious for a moment; it doesn't attack again
        // until it has finished shouting.
        e.shudder = Math.max(e.shudder, 1.2);
        e.vx = toward(e.vx, clamp((HOME_X - 6 - e.x) * 2, -30, 30), 60, dt);
        e.x += e.vx * dt;
        if (e.timer > 2 && g.bossMayAttack(e)) {
          set('fight');
          e.idle = 0.5;
        }
        break;
      case 'dying':
        dying(e, dt, g);
        break;
    }
    // its head, brow, eye and heart ease to where they're wanted
    if (e.mode !== 'dying') {
      e.lean = toward(e.lean, e.leanTo, e.leanRate, dt);
      if (Math.abs(e.lean - e.leanTo) < 0.01) e.leanRate = 1.6;
    }
    e.head = toward(e.head, e.wantHead, 1.4, dt);
    e.open = toward(e.open, e.openWant, 4, dt);
    e.mouthOpen = e.mode === 'fight' && e.open > 0.35;
    e.heart = toward(e.heart, e.heartWant, 3, dt);
    e.heartOpen = e.mode === 'fight' && e.heart > 0.4;
    if (e.mode !== 'dying' && e.mode !== 'enter') legs(e, dt);
    pose(e, dt, g);
    updateHazards(e, dt, g);
    // dust kicked up as it wades; smoke from its cracks once it's hurt
    if (e.mode !== 'dying' && Math.abs(e.vx) > 6 && g.rand() < 0.25) g.burst(e.x + 30 + g.rand() * 40, g.terrain.floorY - 1, 1, 30, g.terrain.dust);
    if (e.phase === 3 && e.mode !== 'dying' && g.rand() < dt * 4) {
      const p = e.parts.find((q) => q.n === 'torso');
      const o = turnPt((g.rand() - 0.5) * 30, -20 - g.rand() * 30, p.a);
      g.particles.push({ x: p.x + o.x, y: p.y + o.y, vx: 4, vy: -12 - g.rand() * 8, life: 0.9, max: 0.9, color: SMOKE[Math.floor(g.rand() * 3)], size: 2 });
    }
  },

  // Rockets and bonus items aim at whichever weak spot is open, else its
  // nearest crystal, else its eye.
  aimPoint(e) {
    if (e.mouthOpen) return e.mouthAt;
    if (e.heartOpen) return e.heartAt;
    if (e.crysAt) {
      for (const s of SIDES) {
        const k = e.crys[s].findIndex((c) => c.hp > 0);
        if (k >= 0) {
          const at = e.crysAt[s][k];
          return { x: (at.base.x + at.tip.x) / 2, y: (at.base.y + at.tip.y) / 2 };
        }
      }
    }
    return e.mouthAt || { x: e.x + 20, y: e.y + 30 };
  },

  voicePoint(e) {
    return e.mouthAt ? { x: e.mouthAt.x - 3, y: e.mouthAt.y + 6 } : { x: e.x + 20, y: e.y + 36 };
  },

  // Supply pods fly in high, over its head.
  supplyY(e, g) {
    return HUD_H + 4 + g.rand() * 18;
  },

  onScreen(e) {
    return e.mode !== 'enter';
  },

  // Bumping into it: shoved clear, the nearest way out that's free (left,
  // up or down, in that order of preference).
  knockback(e, p) {
    for (let d = 6; d <= 90; d += 4) {
      for (const [ux, uy] of [[-1, 0], [0, -1], [0, 1], [-0.7, -0.7], [-0.7, 0.7]]) {
        const x = p.x + ux * d, y = p.y + uy * d;
        if (x < 2 || x + p.w > VIEW_W - 2 || y < HUD_H + 1 || y + p.h > e.bbox.y1 - 2) continue;
        if (!scan(e, x, y, p.w, p.h, false)) {
          p.x = x;
          p.y = y;
          return;
        }
      }
    }
    p.x = clamp(p.x - 14, 2, VIEW_W - p.w - 2);
  },

  contactDamage() {
    return 2;
  },

  isVulnerable(e) {
    return e.mode === 'fight' && (e.mouthOpen || e.heartOpen);
  },

  hitTest(e, x, y, w, h) {
    return scan(e, x, y, w, h, false);
  },

  shotTest(e, x, y, w, h) {
    return scan(e, x, y, w, h, true);
  },

  // Hits on a crystal chip it instead of hurting the Titan; a bomb shatters
  // every crystal (and still hurts it if its eye or heart is open).
  shield(e, amount, g) {
    if (e.mode !== 'fight') return false;
    if (amount >= BOMB_DAMAGE) {
      let any = false;
      for (const s of SIDES) {
        e.crys[s].forEach((c, k) => {
          if (c.hp > 0) {
            breakCrystal(e, s, k, g);
            any = true;
          }
        });
      }
      return e.mouthOpen || e.heartOpen ? false : any;
    }
    const t = e.hitWhat;
    if (!t || t.what !== 'crystal') return false;
    const c = e.crys[t.s][t.k];
    if (!(c.hp > 0)) return false;
    c.flash = 0.06;
    c.hp -= amount;
    if (c.hp <= 0) breakCrystal(e, t.s, t.k, g);
    else sfx.iceChip();
    return true;
  },

  onHit(e, g, x, y) {
    g.burst(x, y, 3, 50, SPARKS);
    g.fx.flash(x, y, 10, 'amber', 0.6, 0.1);
    if (e.hp > 0) sfx.scream('pain'); // (a pained shriek; the sound holds back if it just shrieked)
    const next = e.phase === 1 && e.hp <= e.maxHp * 0.66 ? 2 : e.phase === 2 && e.hp <= e.maxHp * 0.33 ? 3 : 0;
    if (!next || e.hp <= 0) return;
    e.phase = next;
    e.stageLook = next - 1;
    e.mode = 'transition';
    e.timer = 0;
    e.round = null;
    e.rounds = 0;
    e.beam = null;
    e.guide = null;
    e.sweeps = [];
    e.grabs = [];
    e.vents = [];
    e.leanTo = LEAN[next];
    // Stone bursts off it as its chest cracks open; its crystals grow back
    // (bigger) on both hands.
    for (let i = 0; i < 5; i++) {
      const p = e.parts.find((q) => q.n === 'torso');
      const o = turnPt((g.rand() - 0.5) * 34, -12 - g.rand() * 40, p.a);
      g.blasts.blast(p.x + o.x, p.y + o.y, 0.6);
      g.gore.chunks(p.x + o.x, p.y + o.y, 5, ROCK, 100, false);
    }
    for (const s of SIDES) {
      for (const c of e.crys[s]) c.hp = 0;
      regrowAll(e, s);
    }
    sfx.crack();
    sfx.scream('big');
    g.shake = 8;
    g.flash = 0.12;
    g.say(e, MESA_TITAN_TYPE.stageLines[next], 'roar');
    g.stageBonus(e, next);
  },

  draw(e, ctx, snap, g) {
    if (!e.parts) return;
    const k = look.k;
    const sk = (v) => Math.round(v * k) / k;
    const shake = e.shudder ? Math.round((Math.random() - 0.5) * 2 * e.shudder * k) / k : 0;
    const fy = g.terrain.floorY;
    // (its feet, and all of it while it rises, are hidden by the canyon floor)
    ctx.save();
    ctx.beginPath();
    ctx.rect(-40, 0, VIEW_W + 80, fy + 1);
    ctx.clip();
    for (const P of e.parts) {
      if (e.headOff && (P.n === 'head' || P.n === 'brow' || P.n === 'jaw')) continue; // (fallen: drawn below)
      if (P.n === 'foreF' || P.n === 'foreB') drawPiston(ctx, P.arm, k, sk, shake);
      if (P.n === 'head' && e.open > 0.05) {
        // (the fire in its throat, behind its fangs, showing as its jaw drops)
        const o = 1 + Math.min(2, Math.floor(e.open * 3));
        const pic2 = throatPic(o, k, e.flash > 0 && e.hitWhat && e.hitWhat.what === 'mouth');
        ctx.drawImage(pic2, sk(e.mouthAt.x) + pic2.ox + shake, sk(e.mouthAt.y) + pic2.oy, pic2.width, pic2.height);
      }
      // (its body and head at the stage's lean: painted already turned)
      const still = (P.n === 'torso' || ((P.n === 'head' || P.n === 'brow' || (P.n === 'jaw' && !e.open)) && e.head === 0)) && e.lean === LEAN[e.phase] && e.mode !== 'dying';
      if (still || !P.a) {
        const pic = still ? turned(P.n, P.a, k, P.look || 0) : piece(P.n, k, P.look || 0);
        ctx.drawImage(pic, sk(P.x + pic.ox) + shake, sk(P.y + pic.oy), pic.width, pic.height);
      } else {
        const pic = piece(P.n, k, P.look || 0);
        ctx.save();
        ctx.translate(sk(P.x) + shake, sk(P.y));
        ctx.rotate(P.a);
        ctx.drawImage(pic, pic.ox, pic.oy, pic.width, pic.height);
        ctx.restore();
      }
      if (P.n === 'torso' && e.heart > 0.05) {
        const o = 1 + Math.min(2, Math.floor(e.heart * 3 + (Math.sin(g.time * 9) > 0.5 ? 0.5 : 0)));
        const h = heartPic(o, k, e.flash > 0 && e.hitWhat && e.hitWhat.what === 'heart');
        ctx.drawImage(h, sk(e.heartAt.x) + h.ox + shake, sk(e.heartAt.y) + h.oy, h.width, h.height);
        g.fx.glow(e.heartAt.x, e.heartAt.y, 14 + e.heart * 10, 'amber', 0.5 * e.heart);
      }
      if (P.n === 'foreF' || P.n === 'foreB') drawCrystals(e, ctx, P.side, k, sk, shake, g);
    }
    if (e.headOff) {
      const H = e.headOff;
      const pic = piece('head', k);
      ctx.save();
      ctx.translate(sk(H.x), sk(H.y));
      ctx.rotate(H.a);
      ctx.drawImage(pic, pic.ox, pic.oy, pic.width, pic.height);
      ctx.restore();
    }
    ctx.restore();
    // its lights: its burning eye (blazing when it's angry), its throat,
    // its chest
    if (e.mouthAt && !e.headOff) {
      const rage = e.phase - 1 + (e.mode === 'transition' ? 1 : 0);
      g.fx.glow(e.eyesAt.x, e.eyesAt.y, 7 + rage * 2 + Math.sin(g.time * 7) * 1.2, 'red', 0.5 + rage * 0.12);
      g.fx.glow(e.mouthAt.x, e.mouthAt.y, 7 + e.open * 14, e.open > 0.3 ? 'hot' : 'warm', 0.25 + e.open * 0.45);
      const T = e.parts.find((q) => q.n === 'torso');
      g.fx.glow(T.x - 8, T.y - 30, 12 + Math.sin(g.time * 3) * 2, 'warm', 0.18 + e.phase * 0.06);
    }
    // warnings and hazards (never hidden by the floor)
    for (const r of e.rings) drawMortarRing(ctx, r.x, r.y, Math.max(0, 1 - r.t / r.life), g.time);
    for (const w of e.sweeps) drawSweep(ctx, w, g);
    for (const r of e.grabs) drawGrab(ctx, r, g);
    drawVents(ctx, e.vents, g, k);
    if (e.guide) drawGuides(ctx, e.mouthAt, e.guide, g);
    if (e.beam) drawFire(ctx, e.beam, g);
    drawWaves(e, ctx, g);
    if (e.wall) drawWall(ctx, e.wall, g, k, sk);
  },
};

// ---------------------------------------------------------------- drawing
function drawPiston(ctx, A, k, sk, shake) {
  if (A.ext < 0.5) return;
  ctx.save();
  ctx.translate(sk(A.E.x) + shake, sk(A.E.y));
  ctx.rotate(A.ang);
  // three nested tubes, the widest at the elbow
  for (let n = 0; n < 3; n++) {
    const a0 = (A.ext * n) / 3;
    const l = Math.min(PISTON_LEN, A.ext - a0 + 2);
    if (l <= 0) continue;
    const pic = pistonPic(n, k);
    ctx.drawImage(pic, -pic.ox, 0, l, pic.height, a0, pic.oy, l, pic.height);
  }
  ctx.restore();
}

function drawCrystals(e, ctx, s, k, sk, shake, g) {
  const big = e.phase >= 2 ? 1.25 : 1;
  const w = +(1.6 * big).toFixed(2);
  e.crys[s].forEach((c, i) => {
    const at = e.crysAt[s][i];
    const L = +(at.len).toFixed(1);
    let pic;
    if (c.hp > 0) pic = crystalPic(L, w, c.flash > 0 ? 'pale' : e.hot[s] ? 'hot' : 'whole', k);
    else if (e.growT[s] > 0) pic = crystalPic(L, w, 'grow', k, 1 + Math.min(3, Math.floor((e.growT[s] / GROW) * 4)));
    else pic = crystalPic(0, 0, 'stub', k);
    ctx.save();
    ctx.translate(sk(at.base.x) + shake, sk(at.base.y));
    ctx.rotate(at.a);
    ctx.drawImage(pic, pic.ox, pic.oy, pic.width, pic.height);
    ctx.restore();
    if (c.hp > 0) g.fx.glow((at.base.x + at.tip.x) / 2, (at.base.y + at.tip.y) / 2, e.hot[s] ? 12 : 7, 'amber', e.hot[s] ? 0.6 : 0.32);
  });
}

// (dotted lines, a dot every 2 pixels, crisp)
function dotted(ctx, x0, y0, a, len, col, gap = 2, from = 0) {
  ctx.fillStyle = col;
  const ux = Math.cos(a), uy = Math.sin(a);
  for (let d = from; d < len; d += gap) ctx.fillRect(Math.round((x0 + ux * d) * 2) / 2 - 0.5, Math.round((y0 + uy * d) * 2) / 2 - 0.5, 1, 1);
}
// The backhand's slice: dotted lines out from its shoulder at each end,
// a dotted arc where its reach ends, arrowheads the way it will sweep.
function drawSweep(ctx, w, g) {
  const on = Math.floor(g.time * 12) % 2 === 0;
  const col = on ? '#ff6a4a' : '#c8402f';
  dotted(ctx, w.x, w.y, w.a0, w.R, col, 2.5, 10);
  dotted(ctx, w.x, w.y, w.a1, w.R, col, 2.5, 10);
  ctx.fillStyle = col;
  const n = Math.ceil((Math.abs(w.a1 - w.a0) * w.R) / 2.5);
  for (let i = 0; i <= n; i++) {
    const a = w.a0 + ((w.a1 - w.a0) * i) / n;
    ctx.fillRect(Math.round((w.x + Math.cos(a) * w.R) * 2) / 2 - 0.5, Math.round((w.y + Math.sin(a) * w.R) * 2) / 2 - 0.5, 1, 1);
  }
  // (arrowheads part-way out, moving the way it sweeps)
  const f = (g.time * 0.9) % 1;
  for (const r of [w.R * 0.55, w.R * 0.8]) {
    const a = w.a0 + (w.a1 - w.a0) * f;
    const x = w.x + Math.cos(a) * r, y = w.y + Math.sin(a) * r;
    const tx = -Math.sin(a) * Math.sign(w.a1 - w.a0), ty = Math.cos(a) * Math.sign(w.a1 - w.a0);
    const nx = Math.cos(a), ny = Math.sin(a);
    for (let j = 0; j <= 3; j++) {
      for (const side of [-1, 1]) ctx.fillRect(Math.round((x - tx * j + nx * side * j) * 2) / 2 - 0.5, Math.round((y - ty * j + ny * side * j) * 2) / 2 - 0.5, 1, 1);
    }
  }
}
// The crushing grab's circle: red dashes closing in, a cross in the middle.
function drawGrab(ctx, r, g) {
  const on = Math.floor(g.time * 14) % 2 === 0;
  const col = on ? '#ff6a4a' : '#c8402f';
  const n = Math.max(12, Math.round(r.r * 2.2));
  for (const [wd, c] of [[1.6, '#080406'], [1, col]]) {
    ctx.fillStyle = c;
    for (let i = 0; i < n; i++) {
      if (i % 3 === 2) continue;
      const a = (i / n) * Math.PI * 2 + g.time * 1.5;
      ctx.fillRect(Math.round((r.x + Math.cos(a) * r.r) * 2) / 2 - wd / 2, Math.round((r.y + Math.sin(a) * r.r) * 2) / 2 - wd / 2, wd, wd);
    }
  }
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(r.x * 2) / 2 - 2, Math.round(r.y * 2) / 2 - 0.5, 4, 1);
  ctx.fillRect(Math.round(r.x * 2) / 2 - 0.5, Math.round(r.y * 2) / 2 - 2, 1, 4);
}
// Lava geysers: cracks glowing open in the floor, then columns of fire.
const FIRE = FIRE_RAMP;
const GEYSER_H = Math.ceil(VIEW_H - 14 - HUD_H); // (Rust Moon's floor is 14 tall)
const FLAME_MIN = 1, FLAME_MAX = 5.5;
function drawVents(ctx, vents, g, k) {
  if (!vents.length) return;
  const fy = g.terrain.floorY;
  for (const v of vents) {
    if (v.t < 0) continue;
    if (!v.on && v.t < GEYSER_WARN) {
      // (the crack: brighter and wider as it's about to burst)
      const f = v.t / GEYSER_WARN;
      const hw = 2 + f * 3;
      for (let i = -hw; i <= hw; i += 0.5) {
        const j = Math.abs(Math.sin(i * 2.7 + v.x)) * 1.5;
        ctx.fillStyle = Math.floor(g.time * 16) % 2 && f > 0.6 ? FIRE[0] : FIRE[1 + Math.floor((1 - f) * 2)];
        ctx.fillRect(Math.round((v.x + i) * 2) / 2, fy - 0.5 - j, 0.5, 1 + j);
      }
      if (Math.random() < 0.5) {
        ctx.fillStyle = FIRE[1];
        ctx.fillRect(Math.round((v.x + (Math.random() - 0.5) * 6) * 2) / 2, fy - 2 - Math.random() * 8 * f, 0.5, 0.5);
      }
      g.fx.glow(v.x, fy - 1, 6 + f * 8, 'warm', 0.25 + f * 0.3);
      continue;
    }
    if (!v.on) continue;
    // (the column: a flickering pillar of fire, white-hot in the middle;
    // one picture painted once, cut to the height it has reached)
    const age = v.t - GEYSER_WARN;
    const top = Math.max(HUD_H, fy - age * 600);
    const H = Math.ceil(fy - HUD_H);
    const pic = geyserPic(H, Math.floor(g.time * 20 + v.x) & 3, k);
    const hh = fy - top;
    if (hh > 0.5) ctx.drawImage(pic, 0, H - hh, GEYSER_W, hh, Math.round((v.x - GEYSER_W / 2) * 2) / 2, top, GEYSER_W, hh);
    g.fx.glow(v.x, (fy + top) / 2, 18, 'warm', 0.5);
  }
}
// How wide the fire breath is, d pixels from its mouth (its drawing covers
// the area that hurts).
const fireR = (d) => Math.min(4.5, 1.2 + d * 0.03);
function drawGuides(ctx, m, arc, g) {
  const on = Math.floor(g.time * 12) % 2 === 0;
  for (const a of [arc.from, arc.to]) dotted(ctx, m.x, m.y, a, 240, on ? '#ff6a4a' : '#c8402f', 2.5, 5);
}
// Its fire breath: a roaring stream widening from its mouth, white-hot in
// its core, flickering.
function drawFire(ctx, B, g) {
  const ux = Math.cos(B.ang), uy = Math.sin(B.ang);
  const k = look.k;
  // (puffs painted once: each at least as wide as the stream that hurts,
  // close enough together to leave no gaps)
  for (let d = 2; d < B.len; ) {
    const R = fireR(d);
    const r = Math.min(FLAME_MAX, Math.round(R * (1 + Math.random() * 0.25) * 4) / 4 + 0.25);
    const pic = flamePic(Math.max(FLAME_MIN, r), d < B.len * 0.6, k);
    const x = B.x + ux * d + (Math.random() - 0.5) * 0.6, y = B.y + uy * d + (Math.random() - 0.5) * 0.6;
    ctx.drawImage(pic, Math.round((x + pic.ox) * k) / k, Math.round((y + pic.oy) * k) / k, pic.width, pic.height);
    d += Math.max(1.2, R * 0.6);
  }
  g.fx.glow(B.x + ux * B.len, B.y + uy * B.len, 14, 'warm', 0.6);
  for (let d = 20; d < B.len; d += 36) g.fx.glow(B.x + ux * d, B.y + uy * d, 12, 'warm', 0.4);
}
function drawWaves(e, ctx, g) {
  const fy = g.terrain.floorY;
  const D = g.terrain.dust;
  for (const w of e.waves) {
    const dir = Math.sign(w.vx);
    for (let i = 0; i < 10; i += 0.5) {
      const h = Math.round(w.h * (1 - i / 10) * (0.75 + 0.25 * Math.sin(g.time * 30 + i)) * 2) / 2;
      const px = Math.round((w.x - dir * i) * 2) / 2;
      ctx.fillStyle = D[i < 2 ? 2 : i < 6 ? 1 : 0];
      ctx.fillRect(px, fy - h, 0.5, h);
      if (h > 1) {
        ctx.fillStyle = i < 2 ? '#f0c89a' : D[i < 6 ? 2 : 1];
        ctx.fillRect(px, fy - h, 0.5, 0.5);
      }
    }
  }
}
function drawWall(ctx, W, g, k, sk) {
  const fy = g.terrain.floorY;
  // a heap of rocks shoved along the floor, tumbling, dust behind it
  for (let i = 0; i < 6; i++) {
    const pic = rockPic(7 + (i % 3), 6 + (i % 4) * 2, 30 + i, k);
    const x = W.x + 2 + i * 2.6 + Math.sin(g.time * 20 + i) * 0.5;
    const h = WALL_H * (i < 2 ? 0.6 + i * 0.2 : 1 - (i - 2) * 0.08);
    const y = fy - h + pic.height / 2;
    ctx.save();
    ctx.translate(sk(x), sk(y));
    ctx.rotate(Math.floor(g.time * 10 + i * 1.7) * 0.6);
    ctx.drawImage(pic, pic.ox, pic.oy, pic.width, pic.height);
    ctx.restore();
  }
}
function drawRock(ctx, s, snap) {
  const pic = rockPic(6, 5, s.seed || 1, look.k);
  ctx.save();
  ctx.translate(snap(s.x), snap(s.y));
  ctx.rotate(Math.floor(s.t * 8) * 0.8);
  ctx.drawImage(pic, pic.ox, pic.oy, pic.width, pic.height);
  ctx.restore();
}
function drawShard(ctx, s, snap) {
  const pic = shardPic(look.k);
  ctx.save();
  ctx.translate(snap(s.x), snap(s.y));
  ctx.rotate(Math.atan2(s.vy, s.vx));
  ctx.drawImage(pic, pic.ox, pic.oy, pic.width, pic.height);
  ctx.restore();
}

// ---------------------------------------------------------------- its death
// Its crystals shatter, cracks of light run over it, its head falls, and it
// topples back and sinks into the canyon in a huge cloud of dust.
function dying(e, dt, g) {
  e.beam = null;
  e.guide = null;
  e.sweeps = [];
  e.grabs = [];
  e.vents = [];
  e.rings = [];
  e.mouthOpen = false;
  e.heartOpen = false;
  e.shudder = 1.5;
  e.stageLook = 2;
  g.shake = Math.max(g.shake, 2.5);
  const once = (key, t, fn) => {
    if (e.timer > t && !e[key]) {
      e[key] = true;
      fn();
    }
  };
  once('d0', 0.05, () => {
    for (const s of SIDES) {
      e.crys[s].forEach((c, k) => {
        if (c.hp > 0) {
          c.hp = 0;
          const at = e.crysAt[s][k];
          g.fx.debris(at.tip.x, at.tip.y, 6, SPARKS, 80);
        }
      });
      e.growT[s] = 0;
      e.regrow[s] = 99;
    }
    sfx.shatter();
    sfx.scream('death');
  });
  e.boom = (e.boom || 0) - dt;
  if (e.boom <= 0 && e.timer < 2.6) {
    e.boom = 0.16;
    const p = e.parts.find((q) => q.n === 'torso');
    const o = turnPt((g.rand() - 0.5) * 40, -10 - g.rand() * 50, p.a);
    g.blasts.blast(p.x + o.x, p.y + o.y, 0.4 + g.rand() * 0.5);
    g.gore.chunks(p.x + o.x, p.y + o.y, 3, ROCK, 90, false);
    sfx.explode(0.5);
  }
  once('d1', 1.0, () => {
    // its head falls
    const P = e.parts.find((q) => q.n === 'head');
    e.headOff = { x: P.x, y: P.y, vx: -14, vy: -20, a: P.a, va: -2.5 };
    g.blasts.blast(P.x, P.y, 1);
    g.gore.chunks(P.x, P.y, 8, METAL, 100, false);
    sfx.crack();
  });
  if (e.headOff) {
    const H = e.headOff;
    H.vy += 160 * dt;
    H.x += H.vx * dt;
    H.y += H.vy * dt;
    H.a += H.va * dt;
    if (H.y > g.terrain.floorY - 4) {
      H.y = g.terrain.floorY - 4;
      H.vy *= -0.3;
      H.vx *= 0.6;
      H.va *= 0.5;
    }
  }
  // it topples back and sinks
  if (e.timer > 1.4) {
    e.lean = Math.min(1.1, e.lean + dt * (0.2 + (e.timer - 1.4) * 0.6));
    e.sink += dt * 30 * Math.max(0, e.timer - 1.8);
    if (g.rand() < 0.9) g.burst(e.x + 10 + g.rand() * 70, g.terrain.floorY - 1, 2, 80, g.terrain.dust);
    if (g.rand() < 0.2) g.fx.dust(e.x + 20 + g.rand() * 60, g.terrain.floorY - 3, 1.2, g.terrain.dust);
  }
  e.want.F = { x: e.x - 10, y: g.terrain.floorY - 8, v: 40 };
  e.want.B = { x: e.x + 60, y: HUD_H + 30, v: 40 };
  if (e.timer > 3.4 && !e.blown) {
    e.blown = true;
    const cx = e.x + 45;
    const cy = g.terrain.floorY - 16;
    g.blasts.blast(cx, cy, 2.4);
    g.gore.chunks(cx, cy, 30, ROCK, 140, false);
    for (let i = 0; i < 6; i++) g.fx.dust(cx - 50 + i * 20, g.terrain.floorY - 4, 1.4, g.terrain.dust);
    g.flash = 0.25;
    g.shake = 9;
    sfx.explode(2);
    sfx.stomp();
    g.finishBoss(e);
  }
}

// ---------------------------------------------------------------- its helpers
// The rock towers it rips out of the canyon: Rust Moon's own spires (a few
// looks, painted once).
const TOWER_LOOKS = 4;
const towers = new Map();
function towerPic(seed, k) {
  const key = seed + '|' + k;
  if (!towers.has(key)) towers.set(key, duskSpireImage(10, 26, 400 + seed, k));
  return towers.get(key);
}
export const TITAN_MINIONS = {
  // The rock tower it rips out of the floor and lobs at you: a ring shows
  // where it lands; it bursts there (or on you) into fragments (2 blocks if
  // it hits you, 1 each fragment). Out of reach of your weapons.
  titanTower: {
    hp: 1,
    harmless: true,
    noTarget: true,
    noDrop: true,
    init(e) {
      e.w = 6;
      e.h = 6;
      e.spin = 0;
    },
    hitTest() {
      return null;
    },
    isVulnerable() {
      return false;
    },
    update(e, dt, g) {
      if (e.held) {
        // (dropped if its throw was cut short: it crumbles)
        if (!g.boss || g.boss.round !== e.owner || g.boss.mode !== 'fight') {
          e.dead = true;
          g.gore.chunks(e.x, e.y, 6, ROCK, 60, false);
          g.fx.dust(e.x, e.y + 6, 0.6, g.terrain.dust);
        }
        return;
      }
      const T = 0.95;
      if (e.ft === undefined) {
        e.ft = 0;
        e.vx = (e.tx - e.x0) / T;
        e.vy = (e.ty - e.y0 - 0.5 * 160 * T * T) / T;
      }
      e.ft += dt;
      const t = Math.min(e.ft, T);
      e.x = e.x0 + e.vx * t;
      e.y = e.y0 + e.vy * t + 0.5 * 160 * t * t;
      e.spin += dt * 5;
      const live = g.playerVulnerable();
      const touching = live && g.touchesPlayer(e.x - 4, e.y - 6, 8, 12);
      if (e.ft < T && !touching) return;
      const bx = touching ? e.x : e.tx;
      const by = touching ? e.y : e.ty;
      e.dead = true;
      g.blasts.blast(bx, by, 0.6);
      g.gore.chunks(bx, by, 6, ROCK, 90, false);
      g.fx.dust(bx, by, 0.7, g.terrain.dust);
      sfx.explode(0.5);
      const p = g.player;
      if (touching || (live && Math.hypot(p.x + p.w / 2 - bx, p.y + p.h / 2 - by) < 8)) g.hurtPlayer(2, e);
      for (let i = 0; i < 6; i++) g.fireShot(bx, by, (i * Math.PI) / 3 + 0.3, 55, 'gravel', true);
    },
    draw(e, ctx, snap, g) {
      const k = look.k;
      if (e.ring) drawMortarRing(ctx, e.tx, e.ty, e.ft === undefined ? 1 : Math.max(0, 1 - e.ft / 0.95), g.time);
      const pic = towerPic(e.seed || 1, k);
      ctx.save();
      if (e.held) {
        // (rising out of the canyon floor: hidden below it)
        ctx.beginPath();
        ctx.rect(-10, 0, VIEW_W + 20, g.terrain.floorY);
        ctx.clip();
      }
      ctx.translate(Math.round(e.x * k) / k, Math.round(e.y * k) / k);
      if (e.spin) ctx.rotate(e.spin);
      ctx.drawImage(pic, -pic.width / 2, -pic.height / 2, pic.width, pic.height);
      ctx.restore();
    },
  },
};

// For the tests: start a round of the named attacks now (the second a
// second after the first), with an arm for each that needs one.
export function forceRound(e, names, side = 'F') {
  const round = [];
  names.forEach((name, i) => {
    for (const a of expand(name, { rand: () => 0.3 })) round.push({ side: a.side || side, ...a, t: 0, wait: (a.wait || 0) + i * STAGGER, done: false });
    side = side === 'F' ? 'B' : 'F';
  });
  e.round = round;
}
// For the tests: how many attacks it's running at once (a double slam or
// fists that chase you count as one).
export function runningAttacks(e) {
  if (!e.round) return 0;
  const on = e.round.filter((a) => !a.done && a.wait <= 0);
  return new Set(on.map((a) => a.of || a)).size;
}
