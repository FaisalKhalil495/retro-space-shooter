import { VIEW_W, HUD_H, PAL } from './config.js?v=0.53.0';
import { sfx } from './audio.js?v=0.53.0';
import { clamp, rectsOverlap, fillDisc } from './util.js?v=0.53.0';
import { FINE, snapFine, fillCrisp, crispOf, detailCanvas } from './detail.js?v=0.53.0';
import { METAL, MOLTEN } from './gore.js?v=0.53.0';
import { GROUND_SPEED } from './terrain.js?v=0.53.0';
import { drawText } from './font.js?v=0.53.0';
import {
  CRAWLER, CRAWLER_W, CRAWLER_H, PIVOT, CORE, MORTAR_RACK, FLAK_GUNS, DRONE_BAY, MINE_HATCH, SLIT,
  drawLegs, drawBarrel, drawCore,
} from './crawlerart.js?v=0.53.0';
import * as NEW from './crawlerart2.js?v=0.53.0';
import { gear, drawDrone, drawMine, drawWave, drawSpike, drawCrack, drawCrackTag, drawMissile, drawFurnace, drawFurnaceCharge, drawLeapShadow, beamHalf } from './crawlergear.js?v=0.53.0';
import { look, isNew } from './look.js?v=0.53.0';

// THE SIEGE CRAWLER · THE WALKING FORTRESS — boss of Rust Moon.
//
// A giant six-legged war machine that walks the canyon floor and fights you
// from below. Its iron hide shrugs off every shot; only its core can be
// hurt, and the armour plates over the core only open while the main cannon
// winds up and fires (and, from stage 2, for a moment as it launches drones).
// So to hurt it you have to fly into its line of fire.
//
// Stage 1 (100–66%): Cannon Shot, Mortar Barrage, Flak Wall.
// Stage 2 (66–33%), armour blown off: + Mines, Drones, Stomp.
// Stage 3 (33–0%), burning, "ALL GUNS": + Tread Charge, a 3-shot cannon
//   burst, and attacks paired up (mortars during a flak wall).
// Every attack has a warning: an aim line, red rings, a flashing flak line,
// blinking hatches, a wind-up with a rumble, or revving engines.

const SPEED = [0, 1, 1.15, 1.3];
const IDLE = [0, 1.1, 0.8, 0.55];
const HOME_X = VIEW_W - CRAWLER_W - 6;
const LEFT_LIMIT = [0, 74, 56, 44];
const BARREL = 18; // barrel length
const MISSILE_LIGHT = 0.6; // a missile's motor lights this long after launch
const MISSILE_COMMIT = 58; // how near it stops turning
const BEAM_TIME = 1.4; // how long its furnace beam burns
const BEAM_LOCK = 0.65; // its aim holds still this long before the fire comes
const BEAM_TURN = [0, 0.3, 0.3, 0.36]; // how fast it swings after you, radians a second (by stage)
// Its aim: an angle from straight left, going up. From a little into the
// ground to nearly straight up.
const BEAM_LOW = -0.2;
const BEAM_HIGH = 1.35;
const beamAim = (c, x, y) => clamp(Math.atan2(c.y - y, Math.max(1, c.x - x)), BEAM_LOW, BEAM_HIGH);
// Is any of the box b in the fire coming out of c along ang?
function inBeam(c, ang, b) {
  const dx = b.x + b.w / 2 - c.x;
  const dy = b.y + b.h / 2 - c.y;
  const cos = Math.cos(ang), sin = Math.sin(ang);
  const along = -dx * cos - dy * sin;
  const across = Math.abs(dx * sin - dy * cos);
  return along > 0 && across < beamHalf(along) + (b.w / 2) * Math.abs(sin) + (b.h / 2) * Math.abs(cos);
}
const DRONE_GAP = 15; // between the heights its drones hover at
const FLAK_R = 7; // how far a flak burst reaches
const MOVESETS = [
  null,
  ['cannon', 'mortars', 'cannon', 'flak'],
  ['cannon', 'mortars', 'flak', 'mines', 'cannon', 'drones', 'stomp'],
  ['cannon', 'charge', 'allguns', 'mines', 'cannon', 'drones', 'stomp', 'mortars', 'flak'],
];
// The harder fight (v0.47.0; owner: "make the boss fight harder"; only in
// the new look until it goes live): shorter rests, tougher attacks, three
// new ones, and pairs from stage 2 ('a+b': b starts PAIR_GAP after a, so
// their warnings never overlap; never more than two at once). Rounds are
// dealt like cards, so every attack turns up before one comes round again;
// stages 2 and 3 open with a new attack, and there are never more than two
// rounds in a row that keep its core shut.
const hard = isNew;
const HARD_HP = 300;
const HARD_STAGES = [0.77, 0.4]; // the health it breaks into stages 2 and 3 at: the later, richer stages last longer
const HARD_IDLE = [0, 0.9, 0.7, 0.8];
const PAIR_GAP = 1.0;
const HARD_ROUNDS = [
  null,
  ['cannon', 'mortars', 'cannon', 'flak'],
  ['furnace', 'missiles', 'cannon', 'mines+cannon', 'stomp', 'drones+mortars', 'flak', 'furnace'],
  ['leap', 'missiles+cannon', 'furnace+mortars', 'charge', 'mines+cannon', 'allguns', 'drones', 'stomp', 'leap'],
];
const OPENS = /cannon|drones|furnace|leap/; // (rounds that open its core)
const DUST = ['#6b4a3a', '#9a6a4a', '#c4a68e'];
const CREST = '#dcc8a8'; // the sunlit top of the dust wave's front
// Its solid parts (relative to its body), following the drawing: turret,
// the hull in three bands (its nose slopes back at the top), and the legs.
const ARMOUR = [[21, 5, 26, 14], [14, 18, 52, 6], [7, 24, 63, 10], [8, 34, 58, 4], [6, 38, 62, 14]];
const SMOKE = ['#3a2a2a', '#4d3f45', '#5e4a44'];

// ---------------------------------------------------------------- helpers
// In the new look it wears the "Invader" paint (crawlerart2.js, take B: the
// owner's pick): the same machine, so it moves, fights and is hit the same.
const TAKE = 'B';
const bodyPic = (stage) => (isNew() ? NEW.crawlerBody(stage, look.k, TAKE) : CRAWLER.bodies[stage]);
// The body bobs as it walks, rises for a stomp and sinks as it dies; e.y
// stays the top of its box (so speech bubbles and bonus items stay put).
const bodyY = (e) => e.y - e.lift + e.bob + e.sink;
const pivot = (e) => ({ x: e.x + PIVOT.x, y: bodyY(e) + PIVOT.y });
// Its second weak spot (v0.51.0; stage 3 of the harder fight; owner: "don't
// reduce the difficulty, increase its vulnerability"): a hole burnt through
// its turret, high up, so there's something to hit while the danger is on
// the ground. Shots at the turret's height reach it from the front.
const BREACH = { x: 33, y: 12, top: 5, h: 14 };
const breachAt = (e) => ({ x: e.x + BREACH.x, y: bodyY(e) + BREACH.y });
const lastStand = (e) => hard() && e.phase === 3;
const core = (e) => ({ x: e.x + CORE.x, y: bodyY(e) + CORE.y });

// The cannon's aim is kept as an angle measured from "straight left" going
// up and over: 0 = left, PI/2 = up, PI = right. It can tip well below
// level either way (down over its nose, so there's no safe spot low in
// front of it), but never swings down through its own body.
const AIM_MIN = -0.8;
const AIM_MAX = Math.PI + 0.8;
const aimDir = (a) => ({ x: -Math.cos(a), y: -Math.sin(a) });
function aimTo(e, x, y) {
  const p = pivot(e);
  let a = Math.atan2(-(y - p.y), -(x - p.x));
  if (a < -Math.PI / 2) a += Math.PI * 2; // behind it and below: past PI
  return clamp(a, AIM_MIN, AIM_MAX);
}
function muzzle(e) {
  const p = pivot(e);
  const d = aimDir(e.ang);
  return { x: p.x + d.x * BARREL, y: p.y + d.y * BARREL };
}


// Walk back and forth along the floor between attacks.
function pace(e, dt, g, k = 1) {
  if (e.furnace) return; // (dug in behind its beam)
  if (e.targetX === null || Math.abs(e.targetX - e.x) < 2) {
    e.targetX = LEFT_LIMIT[e.phase] + g.rand() * (HOME_X - LEFT_LIMIT[e.phase]);
  }
  walkTo(e, e.targetX, 16 * SPEED[e.phase] * k, dt);
}
function walkTo(e, x, speed, dt) {
  const d = x - e.x;
  const s = Math.min(Math.abs(d), speed * dt);
  e.x += Math.sign(d) * s;
  e.walk = s > 0.001 ? Math.max(e.walk, 1) : e.walk;
  e.step += (s * 0.35 + GROUND_SPEED * dt * 0.1) * (s > 0.001 ? 1 : 0);
  return Math.abs(d) < 1;
}

// Turn the cannon towards an angle at a limited speed.
function turnTo(e, a, rate, dt) {
  e.ang += clamp(a - e.ang, -rate * dt, rate * dt);
}

// A blinking warning light somewhere on the hull (relative to the body).
function light(e, spot, t = 0.12) {
  e.lightAt = spot;
  e.lightT = t;
}

// The harder fight's cannon: a volley of 3 / 4 / 4 shells by stage (v0.50.0;
// owner: "fire 3 to 4 rockets consecutively at me"; it was 1 / 2 / 3, slower),
// about half a second apart. It swings round and locks on to you afresh
// before each: the first and third straight at you, the second and fourth
// where you're heading, so flying one way isn't enough.
const VOLLEY = [0, 3, 4, 4];
const VOLLEY_AHEAD = 0.5; // (seconds of your flight)
function hardCannon(e, a, dt, g, track, lock) {
  const shots = VOLLEY[e.phase];
  if (!a.started) {
    a.started = true;
    a.fired = 0;
    a.s = 0;
    sfx.rumble();
  }
  a.s += dt;
  const pc = g.playerCenter();
  if (a.fired % 2) {
    pc.x = clamp(pc.x + e.pvx * VOLLEY_AHEAD, 8, VIEW_W - 8);
    pc.y = clamp(pc.y + e.pvy * VOLLEY_AHEAD, HUD_H + 4, g.terrain.floorY - 4);
  }
  const T = a.fired ? 0.15 : track;
  const L = a.fired ? 0.4 : lock;
  if (a.fired >= shots) {
    e.aimLine = false;
    if (a.s > 0.9) e.hatchTarget = 0; // vents for a moment, then shuts
    return a.s > 1.2;
  }
  e.slit = true;
  if (a.s < T) {
    e.aimLine = false;
    turnTo(e, aimTo(e, pc.x, pc.y), a.fired ? 9 : 5, dt);
    return false;
  }
  if (!a.locked) {
    a.locked = true;
    e.ang = aimTo(e, pc.x, pc.y);
    e.hatchTarget = 1;
    e.aimLine = true;
    sfx.charge(L);
  }
  if (a.s >= T + L) {
    a.fired++;
    a.s = 0;
    a.locked = false;
    e.aimLine = false;
    fireCannon(e, g);
  }
  return false;
}
function fireCannon(e, g) {
  const m = muzzle(e);
  const d = aimDir(e.ang);
  g.fireShot(m.x, m.y, Math.atan2(d.y, d.x), 150, 'shell', true).dmg = 2;
  e.recoil = 3;
  g.shake = Math.max(g.shake, 3);
  g.burst(m.x, m.y, 8, 60, [PAL.amberLight, PAL.cream, ...SMOKE]);
  sfx.cannon();
}

// ---------------------------------------------------------------- attacks
// Each returns true when finished. a.t is the time since the attack began.
const ATTACKS = {
  // The turret swings round to track you, locks on (a dotted red aim line
  // flashes and the armour over its core opens), then fires a heavy shell
  // along the line (3 in stage 3). The core stays open a moment after.
  cannon(e, a, dt, g) {
    const track = e.phase === 3 ? 0.35 : 0.5;
    const lock = [0, 0.8, 0.7, 0.6][e.phase];
    if (hard()) return hardCannon(e, a, dt, g, track, lock);
    const shots = e.phase === 3 ? 3 : 1;
    if (!a.started) {
      a.started = true;
      sfx.rumble();
    }
    const pc = g.playerCenter();
    if (a.t < track) {
      turnTo(e, aimTo(e, pc.x, pc.y), 4, dt);
      e.slit = true;
      return false;
    }
    if (!a.locked) {
      a.locked = true;
      e.ang = aimTo(e, pc.x, pc.y); // snaps right on to you as it locks
      e.hatchTarget = 1;
      e.aimLine = true;
      sfx.charge(lock);
    }
    e.slit = true;
    const fireAt = track + lock;
    a.fired = a.fired || 0;
    if (a.fired < shots && a.t >= fireAt + a.fired * 0.22) {
      a.fired++;
      fireCannon(e, g);
    }
    if (a.fired >= shots) {
      e.aimLine = false;
      const after = a.t - (fireAt + (shots - 1) * 0.22);
      if (after > 1.0) e.hatchTarget = 0; // vents for a moment, then shuts
      return after > 1.3;
    }
    return false;
  },

  // Lobs 3–5 shells from the rack on its back. Each lands on a red ring
  // (like the canyon's mortar crawlers): the first where you are, the rest
  // around you.
  mortars(e, a, dt, g) {
    const n = [0, 3, 4, 5][e.phase] + (hard() ? 1 : 0);
    pace(e, dt, g, 0.6);
    if (a.t < 0.5) {
      light(e, MORTAR_RACK);
      return false;
    }
    a.n = a.n || 0;
    if (a.n < n && a.t >= 0.5 + a.n * 0.3) {
      const pc = g.playerCenter();
      const spread = a.n === 0 ? 0 : 1;
      // (the harder fight's second and fourth: where you're heading)
      const lead = hard() && a.n % 2 === 1;
      const ty = lead ? pc.y + e.pvy * 0.7 : pc.y + (g.rand() - 0.5) * 44 * spread;
      g.spawnEnemy('mortarShell', e.x + MORTAR_RACK.x, bodyY(e) + MORTAR_RACK.y, {
        tx: clamp(lead ? pc.x + e.pvx * 0.7 : pc.x + (g.rand() - 0.5) * 70 * spread, 8, VIEW_W - 8),
        ty: lead ? clamp(ty, HUD_H + 6, g.terrain.floorY - 4) : ty,
        byBoss: true,
      });
      a.n++;
      sfx.mortar();
    }
    return a.n >= n && a.t > 0.5 + n * 0.3 + 0.3;
  },

  // A dotted line flashes across the screen at your height (two lines in
  // later stages), each with one gap. Then the flak guns fire upwards and
  // the shells burst all along the line, sweeping right to left — except
  // in the gap.
  flak(e, a, dt, g) {
    const lines = e.phase === 1 ? 1 : 2;
    const warn = [0, 0.9, 0.8, 0.7][e.phase];
    if (!a.lines) {
      const top = HUD_H + 8;
      const low = bodyY(e) + FLAK_GUNS[0].y - 12; // the flak can't reach below its own guns
      const y0 = clamp(g.playerCenter().y, top, low);
      const ys = [y0];
      if (lines > 1) ys.push(y0 - 26 >= top ? y0 - 26 : y0 + 26);
      a.lines = ys.map((y) => {
        const gap = 18 + g.rand() * (VIEW_W - 64);
        return { y: Math.round(y), gap0: gap, gap1: gap + 30, next: VIEW_W - 6, count: 0 };
      });
      a.lowest = Math.max(...a.lines.map((L) => L.y));
      e.flak = a.lines;
      sfx.warning();
    }
    if (a.t < warn) return false;
    if (!a.firing) {
      a.firing = true;
      e.flakFiring = true;
      for (const gun of FLAK_GUNS) g.burst(e.x + gun.x, bodyY(e) + gun.y, 5, 40, [PAL.amberLight, ...SMOKE]);
      sfx.cannon();
    }
    // Bursts sweep from right to left along each line, one every 12 px.
    const sweep = (a.t - warn) * 520;
    let left = false;
    for (const L of a.lines) {
      while (L.next > 0 && VIEW_W - 6 - L.next <= sweep) {
        const x = L.next;
        L.next -= 12;
        // No burst reaches into the gap: the space between its posts is safe.
        if (x + FLAK_R > L.gap0 && x - FLAK_R < L.gap1) continue;
        g.blasts.blast(x, L.y, 0.35);
        g.burst(x, L.y, 3, 40, [PAL.amberLight, PAL.amber]);
        if (g.playerVulnerable() && g.touchesPlayer(x - FLAK_R, L.y - FLAK_R, FLAK_R * 2, FLAK_R * 2)) {
          g.hurtPlayer(1, e);
        }
        // Every other burst throws a hot fragment back and away from the
        // other line (the top line's go up, the bottom line's go down), so
        // no fragment can fall through the other line's gap.
        const up = L.y < a.lowest;
        if (L.count++ % 2 === 0) g.fireShot(x, L.y + (up ? -2 : 2), Math.PI * (up ? -0.62 : 0.62), 46, 'gravel', true);
      }
      if (L.next > 0) left = true;
    }
    if (!left && !a.done) {
      a.done = a.t;
      e.flak = null;
      e.flakFiring = false;
    }
    return !!a.done && a.t - a.done > 0.35;
  },

  // Pops floating mines out of a hatch on its deck (the hatch blinks
  // first). Mines drift, then burst after 3 s or when you get close.
  mines(e, a, dt, g) {
    const n = hard() ? (e.phase === 3 ? 6 : 4) : e.phase === 3 ? 5 : 3;
    pace(e, dt, g, 0.5);
    if (a.t < 0.5) {
      light(e, MINE_HATCH);
      return false;
    }
    a.n = a.n || 0;
    if (a.n < n && a.t >= 0.5 + a.n * 0.25) {
      g.spawnEnemy('mine', e.x + MINE_HATCH.x - 3, bodyY(e) + MINE_HATCH.y - 4, {
        // (the harder fight's: thrown further and evenly apart, and they
        // drift after you)
        vx: hard() ? -35 - (a.n / (n - 1)) * 110 : -20 - g.rand() * 55,
        vy: -55 - g.rand() * 35,
        seek: hard(),
        byBoss: true,
      });
      a.n++;
      sfx.mortar();
    }
    return a.n >= n && a.t > 0.5 + n * 0.25 + 0.4;
  },

  // The drone bay blinks and the armour over its core swings open while 2–3
  // drones launch. Each drone hunts you down (at its own height, so they
  // never overlap), blinks and fires once.
  drones(e, a, dt, g) {
    const n = e.phase === 3 ? 3 : 2;
    if (a.t < 0.5) {
      light(e, DRONE_BAY);
      e.hatchTarget = 1;
      return false;
    }
    a.n = a.n || 0;
    if (a.n < n && a.t >= 0.5 + a.n * 0.3) {
      g.spawnEnemy('drone', e.x + DRONE_BAY.x - 4, bodyY(e) + DRONE_BAY.y - 2, {
        vx: -35 - a.n * 10,
        vy: -45 - g.rand() * 20,
        byBoss: true,
        slot: a.n,
        slots: n,
        twice: hard(),
      });
      a.n++;
      sfx.mortar();
    }
    const end = 0.5 + n * 0.3 + 0.5;
    if (a.t > end) e.hatchTarget = 0;
    return a.t > end + 0.3;
  },

  // Rears up with a rumble, then slams down: a wave of dust rolls along the
  // floor both ways (fly above it), and the ground cracks open — at each
  // crack (marked with a "!" first, the first one under you) a rock spike
  // bursts up out of the canyon floor, then crumbles.
  stomp(e, a, dt, g) {
    const rise = 0.6;
    if (!a.started) {
      a.started = true;
      sfx.rumble();
    }
    if (a.t < rise) {
      e.lift = Math.min(7, (a.t / rise) * 7);
      e.wobble = 1;
      return false;
    }
    if (!a.slammed) {
      a.slammed = true;
      e.lift = 0;
      g.shake = Math.max(g.shake, 6);
      sfx.stomp();
      const feet = g.terrain.floorY - 2;
      g.burst(e.x + 10, feet, 12, 70, DUST);
      g.burst(e.x + CRAWLER_W - 10, feet, 12, 70, DUST);
      const speed = e.phase === 3 ? 130 : 110;
      e.waves.push({ x: e.x + 2, vx: -speed }, { x: e.x + CRAWLER_W - 2, vx: speed });
      const n = hard() ? (e.phase === 3 ? 8 : 6) : e.phase === 3 ? 6 : 4;
      const under = g.playerCenter().x;
      for (let i = 0; i < n; i++) {
        const x = i === 0 ? under : 10 + g.rand() * (VIEW_W - 20);
        e.spikes.push({ x: Math.round(clamp(x, 8, VIEW_W - 8)), t: -(0.1 + i * 0.3), chase: hard() });
      }
    }
    if (lastStand(e) && a.t > rise + 1.2) e.breachTarget = 1; // (the ground's bursting open: aim high)
    // It keeps walking while its spikes play out, and the stomp isn't over
    // (so no new attack starts) until the last spike has crumbled.
    pace(e, dt, g, 0.6);
    return a.t > rise + 1.0 && !e.spikes.length;
  },

  // Revs its engines (smoke, a blast of its horn, flashing lights), then
  // charges across the whole screen along the floor and walks back. Fly over
  // the top of it!
  charge(e, a, dt, g) {
    const rev = 1.0;
    if (!a.stage) {
      a.stage = 'rev';
      sfx.horn();
      sfx.rumble();
    }
    if (a.stage === 'rev') {
      e.slit = true;
      e.wobble = 1;
      e.step += dt * 14; // stamping in place
      e.walk = 1;
      if (Math.floor(a.t * 20) % 2 === 0) {
        g.particles.push({
          x: e.x + CRAWLER_W - 4, y: bodyY(e) + 14, vx: 30 + g.rand() * 20, vy: -20 - g.rand() * 20,
          life: 0.8, max: 0.8, color: SMOKE[Math.floor(g.rand() * 3)], size: 2,
        });
      }
      if (a.t >= rev) {
        a.stage = 'run';
        sfx.roar();
      }
    } else if (a.stage === 'run') {
      a.running = true;
      e.x -= 125 * SPEED[e.phase] * dt;
      e.step += dt * 16;
      e.walk = 1;
      g.shake = Math.max(g.shake, 1.5);
      if (Math.floor(a.t * 15) % 2 === 0) g.burst(e.x + CRAWLER_W - 6, g.terrain.floorY - 2, 2, 40, DUST);
      if (e.x <= 2) {
        e.x = 2;
        a.stage = 'brake';
        a.brake = a.t;
        a.running = false;
        if (lastStand(e)) e.hatchTarget = e.breachTarget = 1; // (spent: open all the way back)
        g.shake = Math.max(g.shake, 5);
        sfx.stomp();
      }
    } else if (a.stage === 'brake') {
      if (a.t - a.brake > 0.5) a.stage = 'back';
    } else if (walkTo(e, HOME_X, 60 * SPEED[e.phase], dt)) {
      return true;
    }
    return false;
  },

  // ---- the harder fight (the new look; owner, after v0.46.0) ----
  // Homing missiles: the box launcher on its back blinks, then lobs three
  // missiles up; each lights its motor and curves after you. They turn
  // slower than you can, so they can be dodged, shot down, or led into the
  // ground.
  missiles(e, a, dt, g) {
    const n = 3;
    pace(e, dt, g, 0.5);
    if (a.t < 0.6) {
      light(e, MORTAR_RACK);
      return false;
    }
    a.n = a.n || 0;
    if (a.n < n && a.t >= 0.6 + a.n * 0.3) {
      g.spawnEnemy('siegeMissile', e.x + MORTAR_RACK.x - 3 + (a.n - 1) * 2.5, bodyY(e) + MORTAR_RACK.y - 6, { slot: a.n, byBoss: true });
      g.burst(e.x + MORTAR_RACK.x, bodyY(e) + MORTAR_RACK.y - 2, 6, 45, [PAL.amberLight, ...SMOKE]);
      a.n++;
      sfx.rocket();
    }
    return a.n >= n && a.t > 0.6 + n * 0.3 + 0.8;
  },

  // Furnace beam (v0.49.0: aimed; owner: it always fired "at the one
  // point"): it digs in, its plates open and its core draws in fire. Two
  // dotted lines show the slice the fire will fill: they follow you, a
  // little ahead of where you're flying, then lock and flash. Then fire
  // pours out along them and keeps swinging after you as it burns, slower
  // than you can fly, so there's always a way out of it. Its core stays
  // open a while after, overheated: that's your chance.
  furnace(e, a, dt, g) {
    const warn = e.phase === 3 ? 1.15 : 1.3;
    const c = core(e);
    const pc = g.playerCenter();
    const LEAD = 0.25;
    if (!a.started) {
      a.started = true;
      a.ang = beamAim(c, pc.x, pc.y);
      a.turn = 0;
      e.hatchTarget = 1;
      sfx.inhale(warn);
      sfx.charge(warn);
    }
    const on = a.t >= warn && a.t < warn + BEAM_TIME;
    const locked = a.t >= warn - BEAM_LOCK;
    if (!locked) {
      const want = beamAim(c, pc.x + e.pvx * LEAD, clamp(pc.y + e.pvy * LEAD, HUD_H, g.terrain.floorY));
      a.ang += clamp(want - a.ang, -4 * dt, 4 * dt);
    } else if (!a.locked) {
      a.locked = true;
      sfx.tick();
    } else if (on) {
      // (it takes a moment to get swinging, and to swing back)
      const want = clamp((beamAim(c, pc.x, pc.y) - a.ang) * 6, -1, 1) * BEAM_TURN[e.phase];
      a.turn += clamp(want - a.turn, -1.2 * dt, 1.2 * dt);
      a.ang = clamp(a.ang + a.turn * dt, BEAM_LOW, BEAM_HIGH);
    }
    e.furnace = { t: a.t, warn, on, locked, ang: a.ang, power: clamp((a.t - warn) / 0.1, 0, 1) * clamp((warn + BEAM_TIME - a.t) / 0.15, 0, 1) };
    e.wobble = a.t < warn ? 0.6 : on ? 1 : 0;
    if (on) {
      if (!a.fired) {
        a.fired = true;
        sfx.fire(BEAM_TIME);
        sfx.cannon();
      }
      g.shake = Math.max(g.shake, 2);
      if (g.playerVulnerable() && e.furnace.power > 0.5 && inBeam(c, a.ang, g.playerHitbox())) g.hurtPlayer(2, e);
    }
    if (a.t > warn + BEAM_TIME + 1.4) {
      e.hatchTarget = 0;
      e.furnace = null;
      return true;
    }
    return false;
  },

  // Leap slam (stage 3): it crouches (a dotted column shows its way up),
  // jumps clean off the top of the screen, and its shadow follows you along
  // the ground; the shadow locks (red, the column it will fill dotted), and
  // it crashes down there: 3 blocks if it lands on you, dust waves both
  // ways. Its legs buckle and its core hangs open for a moment.
  leap(e, a, dt, g) {
    const CROUCH = 0.65, UP = 0.35, HUNT = 1.0, LOCK = 0.75, DOWN = 0.2, DAZED = 1.3;
    const set = (stage) => {
      a.stage = stage;
      a.s = 0;
    };
    if (!a.stage) {
      set('crouch');
      sfx.rumble();
      sfx.horn();
    }
    a.s += dt;
    a.air = a.stage === 'up' || a.stage === 'down';
    e.leap = a;
    if (a.stage === 'crouch') {
      e.lift = -5 * Math.min(1, a.s / 0.4);
      e.wobble = 1;
      if (a.s >= CROUCH) {
        set('up');
        sfx.explode(1);
        g.shake = Math.max(g.shake, 5);
        g.burst(e.x + 12, g.terrain.floorY - 2, 14, 80, DUST);
        g.burst(e.x + CRAWLER_W - 12, g.terrain.floorY - 2, 14, 80, DUST);
        for (const dx of [10, 30, 50, 66]) g.fx.dust(e.x + dx, g.terrain.floorY - 3, 0.7, DUST);
        g.fx.shock(e.x + CRAWLER_W / 2, g.terrain.floorY - 4, 46, 0.4);
      }
    } else if (a.stage === 'up') {
      // (fire from under its hull as it goes)
      for (const dx of [12, 32, 52]) g.fx.puff(e.x + dx, bodyY(e) + 40, 0, 260);
      e.lift = -5 + 165 * (a.s / UP) ** 1.4;
      if (a.s >= UP) set('hunt');
    } else if (a.stage === 'hunt') {
      e.lift = 160;
      // (never quite to the edge: there's always room beside it)
      const want = clamp(g.playerCenter().x - CRAWLER_W / 2, 26, VIEW_W - CRAWLER_W - 26);
      const d = want - e.x;
      e.x += clamp(d, -110 * dt, 110 * dt);
      if (a.s >= HUNT) {
        set('lock');
        sfx.warning();
        g.warn(e.x + CRAWLER_W / 2, HUD_H + 8, LOCK, 'down');
      }
    } else if (a.stage === 'lock') {
      if (a.s >= LOCK) set('down');
    } else if (a.stage === 'down') {
      e.lift = 160 * (1 - Math.min(1, a.s / DOWN));
      if (a.s >= DOWN) {
        set('dazed');
        e.lift = 0;
        e.hatchTarget = 1;
        g.shake = Math.max(g.shake, 9);
        sfx.stomp();
        sfx.quake();
        const feet = g.terrain.floorY - 2;
        for (const dx of [6, 24, 48, 66]) g.burst(e.x + dx, feet, 10, 90, DUST);
        for (const dx of [2, 18, 36, 54, 70]) g.fx.dust(e.x + dx, feet - 1, 0.9, DUST);
        g.fx.shock(e.x + CRAWLER_W / 2, feet, 70, 0.45);
        g.fx.flash(e.x + CRAWLER_W / 2, feet, 60, 'warm', 0.6, 0.18);
        e.waves.push({ x: e.x + 2, vx: -135 }, { x: e.x + CRAWLER_W - 2, vx: 135 });
      }
    } else if (a.stage === 'dazed') {
      e.lift = -4 * (1 - Math.min(1, Math.max(0, a.s - DAZED + 0.3) / 0.3)); // its legs buckle, then straighten
      if (a.s >= DAZED) {
        e.lift = 0;
        set('back'); // (its core stays open until it's back in place)
      }
    } else if (e.x >= HOME_X - 30 || walkTo(e, HOME_X, 55 * SPEED[e.phase], dt)) {
      e.leap = null;
      return true;
    }
    return false;
  },

  // Stage 3: everything at once — a mortar barrage during a flak wall.
  allguns(e, a, dt, g) {
    if (!a.parts) a.parts = [{ t: 0 }, { t: 0 }];
    if (lastStand(e) && a.t > 1.8) e.hatchTarget = 1; // (every gun has been firing: its core runs hot)
    if (!a.finished) a.finished = [false, false];
    let done = true;
    ['flak', 'mortars'].forEach((name, i) => {
      if (a.finished[i]) return;
      const part = a.parts[i];
      if (hard() && i && a.t < PAIR_GAP) {
        done = false;
        return;
      }
      part.t += dt;
      if (ATTACKS[name](e, part, dt, g)) a.finished[i] = true;
      else done = false;
    });
    return done;
  },

  // Two attacks together (the harder fight), the second PAIR_GAP after the
  // first.
  pair(e, a, dt, g) {
    let done = true;
    a.parts.forEach((p, i) => {
      if (p.done) return;
      if (a.t < i * PAIR_GAP) {
        done = false;
        return;
      }
      p.t += dt;
      if (ATTACKS[p.name](e, p, dt, g)) p.done = true;
      else done = false;
    });
    return done;
  },
};

// ---------------------------------------------------------------- the boss
export const SIEGE_CRAWLER_TYPE = {
  boss: true,
  name: 'SIEGE CRAWLER',
  title: 'THE WALKING FORTRESS',
  taunt: 'STEP INTO MY FUCKING SIGHTS',
  stageLines: [null, null, 'YOU SCRATCHED MY FUCKING PAINT', 'ALL GUNS. NOW.'],
  killLines: ['FLATTENED', 'FUCKING SHELLED', 'TARGET DOWN. FUCKING PATHETIC', 'GROUND INTO THE DIRT'],
  voice: 'metal',
  music: 'march',
  hp: 210,
  score: 6000,
  explodeSize: 2,

  // Its new-look pictures are painted as Rust Moon starts, never mid-game.
  prepare() {
    if (isNew()) for (const _ of this.preparing(look.k));
  },
  // The same a piece at a time (see ahead.js).
  *preparing(k) {
    for (let st = 0; st < 3; st++) {
      NEW.crawlerBody(st, k, TAKE);
      yield;
    }
    gear(k); // (its drones, mines, shells, dust and spikes)
    yield;
    NEW.movingParts(k); // (its legs, core, cannon and shadow)
  },
  // Everything its fight is about to need, handed to the graphics chip a
  // little at a time during the warning and at each stage break (a big
  // picture's first drawing is slower than the rest).
  pictures() {
    if (!isNew()) return [];
    const G = gear(look.k), P = NEW.movingParts(look.k);
    return [0, 1, 2].map((st) => NEW.crawlerBody(st, look.k, TAKE)).concat(P.near, P.far, P.eye, P.plates, P.barrel, P.breach.flat(), P.ring, P.shadow, G.beam, G.wave, G.spike, G.crack, G.drone, G.mine, G.shell, G.missile, G.flame, G.bolt);
  },

  init(e, g) {
    e.w = CRAWLER_W;
    e.h = CRAWLER_H;
    e.x = VIEW_W + 6;
    e.y = g.terrain.floorY - CRAWLER_H;
    e.mode = 'enter';
    e.timer = 0;
    e.phase = 1;
    e.ang = 0.25; // cannon angle (see aimTo)
    e.hatch = 0;
    e.hatchTarget = 0;
    e.recoil = 0;
    e.lift = 0;
    e.bob = 0;
    e.sink = 0;
    e.step = 0;
    e.walk = 0;
    e.wobble = 0;
    e.targetX = null;
    e.waves = [];
    e.spikes = [];
    e.flak = null;
    e.attack = null;
    e.last = null;
    e.idle = 1;
    e.lightT = 0;
    e.furnace = null;
    e.leap = null;
    e.pvx = e.pvy = 0;
    e.dealt = 0;
    e.shut = 0;
    e.breach = 0;
    e.breachTarget = 0;
    if (hard()) {
      e.hp = HARD_HP;
      e.stagesAt = HARD_STAGES; // (the health bar's notches too)
    }
  },

  update(e, dt, g) {
    e.timer += dt;
    e.wobble = 0;
    e.slit = false;
    e.walk = Math.max(0, e.walk - dt * 4);
    e.lightT = Math.max(0, e.lightT - dt);
    // Which way your ship is going (for the mortars that lead you).
    const at = g.playerCenter();
    if (e.pat && dt > 0) {
      e.pvx += (clamp((at.x - e.pat.x) / dt, -90, 90) - e.pvx) * Math.min(1, dt * 8);
      e.pvy += (clamp((at.y - e.pat.y) / dt, -90, 90) - e.pvy) * Math.min(1, dt * 8);
    }
    e.pat = at;
    e.recoil = Math.max(0, e.recoil - dt * 12);
    e.hatch += clamp(e.hatchTarget - e.hatch, -dt * 5, dt * 5);
    e.breach += clamp(e.breachTarget - e.breach, -dt * 5, dt * 5);
    e.bob = e.walk > 0.2 ? Math.round(Math.abs(Math.sin(e.step)) * 1) : 0;
    const set = (mode) => {
      e.mode = mode;
      e.timer = 0;
    };

    updateWaves(e, dt, g);
    updateSpikes(e, dt, g);
    if (e.phase === 3 && e.mode !== 'dying') burning(e, g);

    switch (e.mode) {
      case 'enter': {
        // The screen darkens and the ground shakes in time with its
        // footsteps as it marches in from the right.
        if (!e.entered) {
          e.entered = true;
          g.darkenTo(0.45);
          sfx.quake();
        }
        const before = Math.floor(e.step / Math.PI);
        walkTo(e, HOME_X, 24, dt);
        if (Math.floor(e.step / Math.PI) !== before) {
          g.shake = Math.max(g.shake, 3);
          sfx.stomp();
        }
        if (e.x <= HOME_X + 0.5) {
          set('intro');
          sfx.horn();
          g.shake = 6;
          g.showTitle(SIEGE_CRAWLER_TYPE);
        }
        break;
      }
      case 'intro':
        // Raises its cannon to the sky and blasts its horn.
        e.wobble = 1.5;
        e.slit = true;
        turnTo(e, e.timer < 1.6 ? Math.PI / 2 : 0.25, 2.5, dt);
        if (e.timer > 2.4) {
          g.darkenTo(0);
          set('taunt');
        }
        break;
      case 'taunt':
        // It holds back and taunts you once its name card has gone, and only
        // starts the fight when it's finished talking. (Skipped if you've
        // just died.)
        if (!g.title && !e.taunted) {
          e.taunted = true;
          if (g.state === 'playing') g.say(e, SIEGE_CRAWLER_TYPE.taunt);
        }
        if (e.taunted && g.bossMayAttack(e)) {
          set('fight');
          e.idle = 0.6;
        }
        break;
      case 'fight': {
        if (!e.attack) {
          // A ship hiding low at its feet gets walked over.
          const low = g.playerCenter();
          if (low.y > bodyY(e) + 20 && low.x > e.x - 50 && low.x < e.x + 6) {
            e.targetX = clamp(low.x - 4, LEFT_LIMIT[e.phase], HOME_X);
            walkTo(e, e.targetX, 28 * SPEED[e.phase], dt);
          } else {
            pace(e, dt, g);
          }
          e.hatchTarget = 0;
          e.breachTarget = lastStand(e) && e.idle < HARD_IDLE[3] - 0.25 ? 1 : 0; // (the last stage: its turret's wound shows between attacks)
          // Between attacks the cannon idly follows you.
          const pc = g.playerCenter();
          turnTo(e, aimTo(e, pc.x, pc.y), 1.2, dt);
          // A boss never starts an attack while its speech bubble is up
          // (e.g. gloating after a kill) — see Game.bossMayAttack.
          if (!g.bossMayAttack(e)) break;
          e.idle -= dt;
          if (e.idle <= 0) {
            startAttack(e, g);
            e.breachTarget = 0;
          }
        } else {
          e.attack.t += dt;
          if (ATTACKS[e.attack.name](e, e.attack, dt, g)) {
            e.attack = null;
            e.idle = (hard() ? HARD_IDLE : IDLE)[e.phase];
          }
        }
        break;
      }
      case 'transition':
        // Armour plates blow off; it's briefly untouchable and furious.
        e.wobble = 2;
        e.hatchTarget = 0;
        // It doesn't attack again until it's finished shouting.
        if (e.timer > 1.9 && g.bossMayAttack(e)) {
          set('fight');
          e.idle = 0.4;
        }
        break;
      case 'dying':
        dying(e, dt, g);
        break;
    }
  },

  // (whichever weak spot is open; the core if both or neither)
  aimPoint(e) {
    return e.breach >= 0.5 && e.hatch < 0.5 ? breachAt(e) : core(e);
  },

  // Supply pods fly in high, well above it.
  supplyY(e, g) {
    return HUD_H + 8 + g.rand() * 30;
  },

  // Where its speech bubble's tail points: the vision slit on its turret.
  voicePoint(e) {
    return { x: e.x + SLIT.x + 2, y: bodyY(e) + SLIT.y };
  },

  muzzle(e) {
    return muzzle(e);
  },

  onScreen(e) {
    return e.mode !== 'enter';
  },

  // Bumping into it pushes you clear of it: out of the front if you hit its
  // front, out of the back if you hit its back, otherwise (on top of it, or
  // when it's running you down, or at the edge of the screen) up and over
  // its turret, so it can never pin you.
  knockback(e, p) {
    const cx = p.x + p.w / 2;
    let x = null;
    if (e.attack && e.attack.air) {
      // (jumping or crashing down: out of the nearer side)
      x = cx < e.x + e.w / 2 ? e.x - 12 : e.x + e.w - 4;
      p.x = clamp(x, 2, VIEW_W - p.w - 2);
      return;
    }
    if (!(e.attack && e.attack.running)) {
      if (cx < e.x + 10) x = e.x - 12;
      else if (cx > e.x + e.w - 8) x = e.x + e.w - 4;
    }
    if (x !== null && x >= 2 && x <= VIEW_W - p.w - 2) p.x = x;
    else p.y = Math.max(HUD_H + 1, bodyY(e) - p.h + 2);
  },

  // Health blocks lost by touching it: 3 if it runs you down, 2 otherwise.
  contactDamage(e) {
    // (jumping up only shoves you aside: you had no time to get clear)
    if (e.attack && e.attack.stage === 'up') return 0;
    return e.attack && (e.attack.running || (e.attack.air && e.attack.stage === 'down')) ? 3 : 2;
  },

  isVulnerable(e) {
    return e.mode === 'fight' && (e.hatch >= 0.5 || e.breach >= 0.5);
  },

  // 'hit' = the open core, 'block' = armour, null = missed.
  hitTest(e, x, y, w, h) {
    if (e.mode === 'dying' || e.mode === 'enter') return null;
    const by = bodyY(e);
    // The open core counts from the front edge of the hull, so a shot at
    // its height can't clip the armour just in front of it first.
    if (e.mode === 'fight' && e.hatch >= 0.5 && rectsOverlap(x, y, w, h, e.x + 5, by + CORE.y - 5, CORE.x, 10)) return 'hit';
    // (and the hole in its turret from the turret's front)
    if (e.mode === 'fight' && e.breach >= 0.5 && rectsOverlap(x, y, w, h, e.x + 18, by + BREACH.top, BREACH.x - 10, BREACH.h)) return 'hit';
    for (const [px, py, pw, ph] of ARMOUR) {
      if (rectsOverlap(x, y, w, h, e.x + px, by + py, pw, ph)) return 'block';
    }
    return null;
  },

  onHit(e, g, x, y) {
    g.burst(x, y, 3, 50, [PAL.amberLight, PAL.cream]);
    const [two, three] = e.stagesAt || [0.66, 0.33];
    const next = e.phase === 1 && e.hp <= e.maxHp * two ? 2 : e.phase === 2 && e.hp <= e.maxHp * three ? 3 : 0;
    if (next && e.hp > 0) {
      e.phase = next;
      e.mode = 'transition';
      e.timer = 0;
      e.attack = null;
      e.aimLine = false;
      e.flak = null;
      e.flakFiring = false;
      e.furnace = null;
      e.leap = null;
      // Cracks still waiting to burst close up; spikes already standing
      // crumble as normal.
      e.spikes = e.spikes.filter((s) => s.t >= SPIKE_WARN);
      e.lift = 0;
      const by = bodyY(e);
      // Armour plates blow off all over the hull.
      for (let i = 0; i < 6; i++) {
        const px = e.x + 12 + g.rand() * 52;
        const py = by + 8 + g.rand() * 26;
        g.blasts.blast(px, py, 0.6);
        g.gore.chunks(px, py, 4, METAL, 110, false);
      }
      g.gore.chunks(e.x + 36, by + 24, 10, MOLTEN, 90, false);
      sfx.crack();
      sfx.horn();
      g.shake = 8;
      g.flash = 0.12;
      g.say(e, SIEGE_CRAWLER_TYPE.stageLines[next], 'roar');
      g.stageBonus(e, next);
    }
  },

  draw(e, ctx, snap, g) {
    const stage = Math.min(2, e.phase - 1);
    // (Drawing uses Math.random, never the game's own dice.)
    const wx = e.wobble ? Math.round((Math.random() - 0.5) * 2 * e.wobble) : 0;
    const x = snap(e.x) + wx;
    const y = snap(bodyY(e));
    drawWaves(e, ctx, g, snap);
    drawSpikes(e, ctx, snap, g);
    const nu = isNew();
    const walk = Math.min(1, e.walk);
    if (nu) {
      if (e.leap && e.leap.stage !== 'dazed' && e.leap.stage !== 'back') drawLeapShadow(ctx, e, e.leap, Math.max(0, e.lift) / 160, g);
      else if (e.mode !== 'dying' || e.timer < 3) NEW.picShadow(ctx, x, g.terrain.floorY, look.k);
      if (e.lift > 140) return; // (it's up above the screen)
      NEW.picLegs(ctx, x, y, e.step, walk, false, look.k);
    } else {
      drawLegs(ctx, x, y, e.step, walk, false);
    }
    if (e.turretGone) {
      ctx.drawImage(bodyPic(2), 0, 17, CRAWLER_W, 23, x, y + 17, CRAWLER_W, 23);
    } else {
      ctx.drawImage(bodyPic(stage), x, y);
    }
    if (nu) {
      NEW.picCore(ctx, x + CORE.x, y + CORE.y, e.hatch, g.time, e.flash > 0, look.k);
      if (!e.turretGone) NEW.picBarrel(ctx, x + PIVOT.x, y + PIVOT.y, e.ang + Math.PI, e.recoil, look.k);
      NEW.picLegs(ctx, x, y, e.step + 1, walk, true, look.k);
      // The hole in its turret: glowing, with a blinking ring, while it can
      // be hurt there (the same mark as Frostbreaker's open weak spots).
      if (e.breach > 0.05 && !e.turretGone) {
        const bx = x + BREACH.x, by = y + BREACH.y;
        NEW.picBreach(ctx, bx, by, e.breach, g.time, e.flash > 0, look.k);
        g.fx.glow(bx, by, 8 + e.breach * 8, 'warm', (0.3 + e.breach * 0.4) * (0.85 + 0.15 * Math.sin(g.time * 9)));
      }
      // Its lights: the red sensor on its roof (brighter while it takes
      // aim), its portholes, and the core's furnace while it's open.
      if (!e.turretGone) g.fx.glow(x + NEW.VISOR.x + 0.5, y + NEW.VISOR.y + 0.6, e.slit ? 7 : 4, 'red', e.slit ? 0.55 : 0.3);
      for (const hx of [31, 43, 55]) g.fx.glow(x + hx, y + 25.5, 4, 'red', 0.16);
      if (e.hatch > 0.05) g.fx.glow(x + CORE.x + 0.5, y + CORE.y + 0.5, 6 + e.hatch * 8, 'warm', 0.25 + e.hatch * 0.35);
    } else {
      drawCore(ctx, x + CORE.x, y + CORE.y, e.hatch, g.time, e.flash > 0);
      if (!e.turretGone) drawBarrel(ctx, x + PIVOT.x, y + PIVOT.y, e.ang + Math.PI, BARREL, e.recoil);
      drawLegs(ctx, x, y, e.step + 1, walk, true);
    }
    if (nu && e.furnace) {
      const cx = x + CORE.x + 0.5, cy = y + CORE.y + 0.5;
      if (e.furnace.on) drawFurnace(ctx, cx, cy, e.furnace, g);
      else if (e.furnace.t < e.furnace.warn) drawFurnaceCharge(ctx, cx, cy, e.furnace, g);
    }
    if (nu) {
      // The "!" over each crack, in front of its hull (they used to be
      // hidden behind it), blinking as fast as before.
      for (const s of e.spikes) {
        if (s.t >= 0 && s.t < SPIKE_WARN && Math.floor(s.t * 10) % 2 === 0) drawCrackTag(ctx, s.x, g.terrain.floorY - SPIKE_H - 8.5, g, snap);
      }
    }
    const blink = Math.floor(g.time * 16) % 2 === 0;
    // The vision slit glows while it's taking aim or revving (in the new
    // look, the sensor lens on its roof).
    if (e.slit && blink && !e.turretGone) {
      ctx.fillStyle = nu ? '#ffd6c8' : PAL.amberLight;
      if (nu) ctx.fillRect(x + NEW.VISOR.x, y + NEW.VISOR.y, 1.25, 1.25);
      else ctx.fillRect(x + SLIT.x, y + SLIT.y, SLIT.w, 1);
    }
    // A hatch or rack blinking: something's about to come out of it.
    if (e.lightT > 0 && blink && e.lightAt) {
      ctx.fillStyle = PAL.amberLight;
      fillDisc(ctx, x + e.lightAt.x + 0.5, y + e.lightAt.y + 0.5, 1.5);
    }
    // The cannon's aim line: dotted red along the barrel, to the edge.
    if (e.aimLine && Math.floor(g.time * 20) % 2 === 0) {
      // (One dashed stroke a pixel thick, stopping at the ground.)
      const m = muzzle(e);
      const d = aimDir(e.ang);
      let len = 300;
      if (d.y > 0) len = Math.min(len, (g.terrain.floorY - m.y) / d.y);
      ctx.save();
      ctx.strokeStyle = PAL.red;
      ctx.lineWidth = 1;
      ctx.setLineDash([1.5, 2.5]);
      ctx.beginPath();
      ctx.moveTo(m.x + d.x * 4, m.y + d.y * 4);
      ctx.lineTo(m.x + d.x * len, m.y + d.y * len);
      ctx.stroke();
      ctx.restore();
    }
    // Flak warning: a flashing dotted line across the screen, with a gap.
    if (e.flak && !e.flakFiring) {
      ctx.fillStyle = Math.floor(g.time * 12) % 2 === 0 ? PAL.red : PAL.redSoft;
      ctx.beginPath(); // (all the dashes filled in one go)
      for (const L of e.flak) {
        for (let px = 2; px < VIEW_W - 2; px += 3) {
          if (px > L.gap0 && px < L.gap1) continue;
          ctx.rect(px, L.y, 2, 1);
        }
        // Little posts either side of the gap.
        ctx.rect(Math.round(L.gap0), L.y - 2, 1, 5);
        ctx.rect(Math.round(L.gap1), L.y - 2, 1, 5);
      }
      ctx.fill();
    }
  },
};

// A drone flies to a spot at up to 60 px a second and slows into it. (Before
// v0.46.0 it overshot: drones slid through each other, and near the ground
// some dipped under the floor, where their shot was lost.)
function steer(e, tx, ty, dt) {
  const k = Math.min(1, dt * 7);
  e.vx += (clamp((tx - e.x) * 4, -60, 60) - e.vx) * k;
  e.vy += (clamp((ty - e.y) * 4, -60, 60) - e.vy) * k;
}

// The harder fight's next round, dealt from a shuffled hand (see
// HARD_ROUNDS).
function dealRound(e, g) {
  if (e.dealt !== e.phase) {
    e.dealt = e.phase;
    e.hand = [];
    e.shut = 0;
    if (e.phase > 1) return HARD_ROUNDS[e.phase][0]; // (a new stage opens with a new attack)
  }
  if (!e.hand.length) e.hand = HARD_ROUNDS[e.phase].slice(e.phase > 1 ? 1 : 0);
  let from = e.hand.filter((n) => n !== e.last);
  if (e.shut >= 2) {
    const open = from.filter((n) => OPENS.test(n));
    from = open.length ? open : ['cannon'];
  }
  if (!from.length) from = e.hand;
  const name = from[Math.floor(g.rand() * from.length)];
  const i = e.hand.indexOf(name);
  if (i >= 0) e.hand.splice(i, 1);
  return name;
}

function startAttack(e, g) {
  if (hard()) {
    const name = dealRound(e, g);
    e.last = name;
    e.shut = OPENS.test(name) ? 0 : e.shut + 1;
    const parts = name.split('+');
    e.attack = parts.length > 1 ? { name: 'pair', t: 0, parts: parts.map((n) => ({ name: n, t: 0 })) } : { name, t: 0 };
    return;
  }
  const options = MOVESETS[e.phase].filter((n) => n !== e.last);
  const name = options[Math.floor(g.rand() * options.length)];
  e.last = name;
  e.attack = { name, t: 0 };
}

// The stomp's dust waves roll along the floor; 2 blocks if one catches you.
const WAVE_H = 14;
function updateWaves(e, dt, g) {
  if (!e.waves.length) return;
  const floorY = g.terrain.floorY;
  for (const w of e.waves) {
    w.x += w.vx * dt;
    // It hurts only where it's drawn (v0.24.0; before, the 5 pixels just
    // ahead of its front hurt too): the crest and the dust trailing behind
    // it, each column as tall as it's always shown (see drawWaves).
    if (!g.playerVulnerable()) continue;
    const dir = Math.sign(w.vx);
    for (let i = 0; i < 12; i++) {
      const h = WAVE_H * (1 - (i + 1) / 12) * 0.75; // (its lowest, as it rolls)
      if (h >= 1 && g.touchesPlayer(dir < 0 ? w.x + i : w.x - i - 1, floorY - h, 1, h)) {
        g.hurtPlayer(2, e);
        break;
      }
    }
  }
  e.waves = e.waves.filter((w) => w.x > -12 && w.x < VIEW_W + 12);
}

function drawWaves(e, ctx, g, snap) {
  const floorY = g.terrain.floorY;
  // (Columns meet on whole screen pixels, so no faint seams show between
  // them; the same for the cracks and spikes below.)
  const m = crispOf(ctx);
  for (const w of e.waves) {
    if (isNew()) {
      drawWave(ctx, w, g, snap);
      continue;
    }
    const dir = Math.sign(w.vx);
    for (let i = 0; i < 12; i += FINE) {
      // A rolling crest: tallest at the front, trailing off behind (in
      // half-pixel columns).
      const h = snapFine(WAVE_H * (1 - i / 12) * (0.75 + 0.25 * Math.sin(g.time * 30 + i)));
      const px = snapFine(w.x - dir * i);
      ctx.fillStyle = DUST[i < 2 ? 2 : i < 6 ? 1 : 0];
      fillCrisp(ctx, m, px, floorY - h, FINE, h);
      if (h > 1) {
        ctx.fillStyle = i < 2 ? CREST : DUST[i < 6 ? 2 : 1];
        fillCrisp(ctx, m, px, floorY - h, FINE, FINE); // a lit crest
      }
    }
  }
}

// The stomp's ground eruptions. Each crack in the floor shows for
// SPIKE_WARN seconds with a "!" above it, then a rock spike shoots up
// (2 blocks if it catches you), holds a moment and crumbles.
const SPIKE_WARN = 0.75;
const SPIKE_UP = 0.1;
const SPIKE_HOLD = 0.45;
const SPIKE_H = 26;
const SPIKE_W = 8;
const SPIKE_ROCK = ['#2e1c1f', '#6b3d2e', '#8c5a3e', '#a8785a'];
const spikeHeight = (s) => (s.t < SPIKE_WARN ? 0 : SPIKE_H * Math.min(1, (s.t - SPIKE_WARN) / SPIKE_UP));
function updateSpikes(e, dt, g) {
  if (!e.spikes.length) return;
  const floorY = g.terrain.floorY;
  let finished = false;
  for (const s of e.spikes) {
    const before = s.t;
    s.t += dt;
    // (the harder fight: each crack opens under you as you go, so the
    // spikes burst up in a line behind you: keep moving)
    if (s.chase && before < 0 && s.t >= 0) s.x = Math.round(clamp(g.playerCenter().x, 8, VIEW_W - 8));
    if (s.t >= 0) s.x -= GROUND_SPEED * dt; // cracks and spikes are part of the ground
    if (before < SPIKE_WARN && s.t >= SPIKE_WARN) {
      sfx.crack();
      g.shake = Math.max(g.shake, 2);
      g.burst(s.x, floorY - 2, 8, 70, DUST);
    }
    const h = spikeHeight(s);
    // It hurts where it's drawn: wide at the base, a thin point on top.
    const base = h / 2;
    if (h > 4 && g.playerVulnerable() &&
        (g.touchesPlayer(s.x - SPIKE_W / 2 + 1, floorY - base, SPIKE_W - 2, base) ||
         g.touchesPlayer(s.x - 1, floorY - h, 2, h - base))) {
      g.hurtPlayer(2, e);
    }
    if (s.t > SPIKE_WARN + SPIKE_UP + SPIKE_HOLD) {
      s.done = true;
      finished = true;
      g.burst(s.x, floorY - SPIKE_H / 2, 10, 50, DUST); // crumbles to dust
    }
  }
  if (finished) e.spikes = e.spikes.filter((s) => !s.done);
}

function drawSpikes(e, ctx, snap, g) {
  const floorY = g.terrain.floorY;
  const m = crispOf(ctx);
  for (const s of e.spikes) {
    if (s.t < 0) continue;
    const h = Math.round(spikeHeight(s));
    if (isNew()) {
      if (h) drawSpike(ctx, s, h, g, snap);
      else drawCrack(ctx, s, Math.min(1, s.t / SPIKE_WARN), g, snap);
      continue;
    }
    if (!h) {
      // The crack: a jagged dark split in the ground, opening up.
      const open = Math.min(1, s.t / SPIKE_WARN);
      ctx.fillStyle = SPIKE_ROCK[0];
      for (let i = -4; i <= 4; i += FINE) {
        if (Math.abs(i) > 1 + open * 3) continue;
        const k = Math.round(i / FINE);
        fillCrisp(ctx, m, snap(s.x) + i, floorY + (((k % 5) + 5) % 5) * FINE, FINE, snapFine(2 - Math.abs(i) * 0.25));
      }
      if (Math.floor(g.time * 12) % 2 === 0) {
        ctx.fillStyle = DUST[1];
        ctx.fillRect(snapFine(s.x - 1 + Math.sin(g.time * 30) * 2), floorY - 2, FINE, FINE);
      }
      // A blinking "!" above the crack (moving with it, like the ground):
      // a red tag with rounded corners and a thin ink edge.
      if (Math.floor(s.t * 10) % 2 === 0) {
        const mx = Math.round(s.x);
        const my = floorY - SPIKE_H - 12;
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(mx - 2.5, my - 1, 6, 9);
        ctx.fillRect(mx - 3, my - FINE, 7, 8);
        ctx.fillStyle = PAL.red;
        ctx.fillRect(mx - 2, my - FINE, 5, 8);
        ctx.fillRect(mx - 2.5, my, 6, 7);
        drawText(ctx, '!', mx - 2, my + 1, PAL.cream);
      }
      continue;
    }
    // The spike, bursting up out of the ground: its picture, painted once,
    // shown from the tip down as far as it has risen. (Placed like the
    // spires, so it doesn't slide on the scrolling floor.)
    ctx.drawImage(SPIKE_PIC, 0, 0, SPIKE_PIC_W, h, snap(s.x) - SPIKE_PIC_W / 2, floorY - h, SPIKE_PIC_W, h);
  }
}

// The spike's picture: a jagged column of rock, wide at the base, pointed on
// top, in half-pixel rows: a thin dark edge, a lit left face and a shaded
// right face. (One picture instead of 150 strips a frame for each spike.)
const SPIKE_PIC_W = SPIKE_W + 2;
const SPIKE_PIC = (() => {
  const { canvas, ctx } = detailCanvas(SPIKE_PIC_W, SPIKE_H);
  const sx = SPIKE_PIC_W / 2;
  const h = SPIKE_H;
  for (let y = 0; y < h; y += FINE) {
    const half = snapFine(Math.max(0.5, (SPIKE_W / 2) * (y / h)) + ((Math.round(y / FINE) * 7) % 5 === 0 ? 0.5 : 0));
    ctx.fillStyle = SPIKE_ROCK[0];
    ctx.fillRect(sx - half - FINE, y, half * 2 + FINE * 2, FINE);
    ctx.fillStyle = SPIKE_ROCK[y < 3 ? 3 : 2];
    ctx.fillRect(sx - half, y, Math.max(FINE, half), FINE);
    ctx.fillStyle = SPIKE_ROCK[1];
    ctx.fillRect(sx, y, Math.max(FINE, half), FINE);
  }
  return canvas;
})();

// Stage 3: fires and smoke pour out of the holes in its hull.
function burning(e, g) {
  if (g.rand() > 0.35) return;
  const spots = [[31, 30], [55, 22], [20, 22], [62, 31]];
  const [sx, sy] = spots[Math.floor(g.rand() * spots.length)];
  const fire = g.rand() < 0.5;
  g.particles.push({
    x: e.x + sx, y: bodyY(e) + sy, vx: (g.rand() - 0.5) * 10 - 8, vy: -18 - g.rand() * 16,
    life: fire ? 0.35 : 0.9, max: fire ? 0.35 : 0.9,
    color: fire ? MOLTEN[Math.floor(g.rand() * 3)] : SMOKE[Math.floor(g.rand() * 3)], size: fire ? 1 : 2,
  });
}

// Its death: a chain of explosions runs over the hull, the turret is blown
// clean off and spins away, then the whole machine goes up in one huge blast
// and the wreck collapses.
function dying(e, dt, g) {
  e.waves = [];
  e.spikes = [];
  e.flak = null;
  e.furnace = null;
  e.leap = null;
  e.aimLine = false;
  e.hatchTarget = 1;
  e.wobble = 2;
  e.sink = Math.min(8, e.timer * 2.5); // its legs buckle
  g.shake = Math.max(g.shake, 2.5);
  const by = bodyY(e);
  e.boom = (e.boom || 0) - dt;
  if (e.boom <= 0) {
    e.boom = 0.12;
    const x = e.x + 8 + g.rand() * (CRAWLER_W - 16);
    const y = by + 8 + g.rand() * 30;
    g.blasts.blast(x, y, 0.5 + g.rand() * 0.5);
    g.gore.chunks(x, y, 3, METAL, 90, false);
    sfx.explode(0.6);
  }
  if (e.timer > 1.4 && !e.turretGone) {
    e.turretGone = true;
    g.gore.corpse(bodyPic(2), 18, 3, 32, 16, e.x + 34, by + 11, -24, -80, 3, false);
    g.blasts.blast(e.x + 34, by + 14, 1.2);
    g.gore.chunks(e.x + 34, by + 14, 14, METAL, 120, false);
    g.shake = 7;
    sfx.explode(1.4);
  }
  if (e.timer > 3.0) {
    const cx = e.x + CRAWLER_W / 2;
    const cy = by + 26;
    g.blasts.blast(cx, cy, 2.5);
    // The burnt-out hull drops onto the canyon floor and scrolls away.
    g.gore.corpse(bodyPic(2), 0, 17, CRAWLER_W, 23, cx, by + 28, -GROUND_SPEED, 6, 0, false, g.terrain.floorY);
    g.gore.chunks(cx, cy, 40, METAL, 140, false);
    g.gore.chunks(cx, cy, 16, MOLTEN, 110, false);
    g.flash = 0.3;
    g.shake = 9;
    sfx.explode(2);
    sfx.horn();
    g.finishBoss(e);
  }
}

// ---------------------------------------------------------------- its weapons
// Small enemies the Siege Crawler launches.
export const CRAWLER_MINIONS = {
  // A floating mine: drifts, blinks, and bursts after 3 s, or sooner (0.5 s
  // of fast blinking) when you come close, or at once if you touch it. 2
  // blocks if you're caught in the burst, and it throws fragments. Shoot it
  // first and it just breaks.
  mine: {
    sprite: 'mine',
    ownBlink: true, // (the new look: its drawing blinks its own warning)
    hp: 2,
    score: 20,
    harmless: true, // it hurts by bursting, not by ramming
    noDrop: true,
    explodeSize: 0.4,
    init(e) {
      e.fuse = e.seek ? 5 : 3;
    },
    update(e, dt, g) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.seek && e.t > 1) {
        const p = g.playerCenter();
        const dx = p.x - e.x - e.w / 2;
        const dy = p.y - e.y - e.h / 2;
        const d = Math.hypot(dx, dy) || 1;
        e.vx += ((dx / d) * 20 - e.vx) * Math.min(1, dt * 1.5);
        e.vy += ((dy / d) * 20 - e.vy) * Math.min(1, dt * 1.5);
      } else {
        e.vx += (-12 - e.vx) * Math.min(1, dt * 1.5);
        e.vy += (Math.sin(e.t * 3) * 6 - e.vy) * Math.min(1, dt * 2);
      }
      e.y = clamp(e.y, HUD_H + 2, g.terrain.floorY - e.h - 2);
      const cx = e.x + e.w / 2;
      const cy = e.y + e.h / 2;
      const pc = g.playerCenter();
      const d = Math.hypot(pc.x - cx, pc.y - cy);
      if (d < 22 && e.fuse > 0.5) e.fuse = 0.5; // you're close: it arms
      e.fuse -= dt;
      e.charge = e.fuse < 0.5 ? 1 : 0;
      const live = g.playerVulnerable();
      const touching = live && g.touchesPlayer(e.x, e.y, e.w, e.h);
      if (e.fuse > 0 && !touching) return;
      e.dead = true;
      g.blasts.blast(cx, cy, 0.7);
      g.burst(cx, cy, 10, 70);
      sfx.explode(0.5);
      if (live && (touching || g.touchesPlayer(cx - 12, cy - 12, 24, 24))) g.hurtPlayer(2, e);
      for (let k = 0; k < 6; k++) g.fireShot(cx, cy, (k * Math.PI) / 3 + 0.3, 50, 'gravel', true);
    },
    muzzle(e) {
      return { x: e.x + e.w / 2 - 1, y: e.y + e.h / 2 - 1 };
    },
    draw(e, ctx, snap, g, spr) {
      if (isNew()) {
        drawMine(ctx, e, g, snap);
        return;
      }
      ctx.drawImage(spr, snap(e.x), snap(e.y));
      // A slow red blink, fast once it's armed.
      const rate = e.fuse < 0.5 ? 16 : 3;
      if (Math.floor(g.time * rate) % 2 === 0) {
        ctx.fillStyle = PAL.amberLight;
        fillDisc(ctx, snap(e.x) + 3.5, snap(e.y) + 3.5, 1);
      }
    },
  },

  // A homing missile (the harder fight): thrown up out of the launcher, it
  // hangs, lights its motor and curves after you for a while, then flies
  // straight on. 2 blocks if it hits you; it bursts on the ground too.
  siegeMissile: {
    hp: 2,
    score: 30,
    harmless: true, // it hurts by bursting, not by ramming
    noTarget: true, // (rockets don't chase it)
    noDrop: true,
    explodeSize: 0.4,
    init(e) {
      e.w = 6;
      e.h = 6;
      e.ang = -Math.PI / 2 - 0.12;
      e.vx = -12;
      e.vy = -95;
    },
    update(e, dt, g) {
      const cx = e.x + e.w / 2;
      const cy = e.y + e.h / 2;
      if (e.t < MISSILE_LIGHT) {
        e.vy += 150 * dt; // (thrown up, slowing)
        e.ang += ((Math.PI + 0.1) * -1 - e.ang) * Math.min(1, dt * 3); // tips over towards you
      } else {
        const on = e.t - MISSILE_LIGHT;
        if (!e.lit) {
          e.lit = true;
          e.speed = 45;
          sfx.rocket();
        }
        e.speed = Math.min(105, e.speed + 170 * dt);
        const pc = g.playerCenter();
        // Close in, it commits: its nose flares and it flies straight on, so
        // a sidestep beats it. (It's faster than your ship: homing all the
        // way, it could only ever be shot down.)
        if (!e.locked && on > 0.35 && Math.hypot(pc.x - cx, pc.y - cy) < MISSILE_COMMIT) {
          e.locked = true;
          sfx.tick();
        }
        if (on < 2.4 && !e.locked) {
          // Each comes at its own height until it's close, so three never
          // fly as one.
          const far = clamp((Math.hypot(pc.x - cx, pc.y - cy) - 25) / 40, 0, 1);
          const want = Math.atan2(pc.y + [0, -20, 20][e.slot || 0] * far - cy, pc.x - cx);
          let d = want - e.ang;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          e.ang += clamp(d, -2.3 * dt, 2.3 * dt);
        }
        e.vx = Math.cos(e.ang) * e.speed;
        e.vy = Math.sin(e.ang) * e.speed;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const touch = g.playerVulnerable() && g.touchesPlayer(e.x, e.y, e.w, e.h);
      if (!touch && cy < g.terrain.floorY - 2 && !(e.t > 0.6 && g.terrain.solid(cx - 1, cy - 1, 2, 2)) && e.t < 6) return;
      e.dead = true;
      g.blasts.blast(cx, cy, 0.6);
      g.burst(cx, cy, 8, 70);
      sfx.explode(0.5);
      if (touch) g.hurtPlayer(2, e);
    },
    draw(e, ctx, snap, g) {
      drawMissile(ctx, e, e.t >= MISSILE_LIGHT, g, snap);
    },
  },

  // A drone: flies out to a spot in front of you, blinks, fires once and
  // climbs away.
  drone: {
    sprite: 'drone',
    ownBlink: true, // (the new look: its drawing blinks its own warning)
    hp: 1,
    score: 20,
    ram: 1,
    noDrop: true,
    explodeSize: 0.35,
    init(e) {
      e.mode = 'hunt';
    },
    draw(e, ctx, snap, g, spr) {
      if (isNew()) drawDrone(ctx, e, g, snap);
      else ctx.drawImage(spr, snap(e.x), snap(e.y));
    },
    update(e, dt, g) {
      const p = g.player;
      const inFront = p.x + p.w < e.x - 4;
      if (e.mode === 'hunt') {
        const tx = clamp(p.x + p.w + 46, 30, VIEW_W - 12);
        // Each takes its own height, evenly spread round yours (v0.46.0;
        // they used to share one spot and look like one drone), the first
        // on top: it leaves first, upwards, so they never cross. Near the
        // top or the ground the whole group shifts to fit.
        const spread = ((e.slots || 1) - 1) * (DRONE_GAP / 2);
        const mid = clamp(p.y + p.h / 2 - e.h / 2, HUD_H + 3 + spread, g.terrain.floorY - e.h - 3 - spread);
        const ty = mid - spread + (e.slot || 0) * DRONE_GAP;
        steer(e, tx, ty, dt);
        if (e.t - (e.since || 0) > 1.4 || (e.t - (e.since || -9) > 0.6 && Math.abs(tx - e.x) < 6 && Math.abs(ty - e.y) < 3)) {
          e.mode = 'aim';
          e.aim = 0;
          e.hold = { x: e.x, y: ty };
        }
      } else if (e.mode === 'aim') {
        steer(e, e.hold.x, e.hold.y, dt); // (settles at its own height as it blinks)
        e.charge = inFront ? 1 : 0;
        if (!inFront) e.mode = 'leave'; // you got behind it: no shot
        else if ((e.aim += dt) > 0.35) {
          e.charge = 0;
          g.fireAtPlayer(e.x - 1, e.y + e.h / 2, 85, 'orb', true);
          e.mode = 'leave';
          if (e.twice) {
            // (the harder fight: it moves with you and fires once more)
            e.twice = false;
            e.mode = 'hunt';
            e.since = e.t;
          }
        }
      } else {
        e.vy = Math.max(-70, e.vy - 120 * dt);
        e.vx = -25;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    },
  },
};
