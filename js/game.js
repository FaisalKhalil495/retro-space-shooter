import { VIEW_W, VIEW_H, HUD_H, PAL, PLAYER } from './config.js?v=0.69.0';
import { SPRITES } from './sprites.js?v=0.69.0';
import { ENEMY_TYPES, SHELL_TIME, RIME_SHELL, meltwater } from './enemies.js?v=0.69.0';
import { LEVELS, LevelRunner, bossOf } from './levels.js?v=0.69.0';
import { Background } from './background.js?v=0.69.0';
import { wolfBulletSteps } from './wolfbullets.js?v=0.69.0';
import { forgetFlagship } from './flagship.js?v=0.69.0';
import { iron, loadIron, forgetIron, ironDeath } from './ironwolves.js?v=0.69.0';
import { WOLF_SHOT_KINDS, drawWolfShot } from './wolves.js?v=0.69.0';
import { Weapons, SPECIALS, drawCapsule, pickupInfo } from './weapons.js?v=0.69.0';
import { drawText, drawTextCentered, textWidth } from './font.js?v=0.69.0';
import { buzz, HAPTIC } from './feedback.js?v=0.69.0';
import { sfx } from './audio.js?v=0.69.0';
import { clamp, rectsOverlap, fillDisc } from './util.js?v=0.69.0';
import { FINE, snapFine, fillCrisp, crispOf, detailCanvas } from './detail.js?v=0.69.0';
import { stamp, forgetStamps } from './stamp.js?v=0.69.0';
import { paintAhead } from './ahead.js?v=0.69.0';
import { CRYSTAL_BITS, splinterArt } from './ice.js?v=0.69.0';
import { Gore, FLESH, METAL, ROCK, GLASS } from './gore.js?v=0.69.0';
import { Blasts } from './blasts.js?v=0.69.0';
import { Speech } from './speech.js?v=0.69.0';
import { Radio } from './radio.js?v=0.69.0';
import { Terrain, ROCK_CLEARANCE, ICE_COLORS } from './terrain.js?v=0.69.0';
import { startMusic, stopMusic, preloadMusic } from './music.js?v=0.69.0';
import { PowerUps, POWERUPS, drawOrb, randomPowerup } from './powerups.js?v=0.69.0';
import { look, isNew } from './look.js?v=0.69.0';
import { Fx, SHARDS, warmFx } from './fx.js?v=0.69.0';
import { forgetDevices } from './canyon2.js?v=0.69.0';
import { art, wreckArt, forgetModels, hasModel, hasWreck, warm, playerEngines, playerAt, lifeShip, LEVEL_MODELS } from './models.js?v=0.69.0';
import { paintRockjaw, rockjawReady, forgetRockjaw } from './rockjawart.js?v=0.69.0';
import { drawCrawlerShot } from './crawlergear.js?v=0.69.0';
import { bulletArt, drawBullet, BULLET_LIGHT, RUST_KEY, RUST_LIGHT, drawRustBullet, drawRustShell, drawMortarRing } from './bullets.js?v=0.69.0';
import { frostBullets, frostBulletSteps, drawFrostBullet, FROST_LIGHT } from './frostbullets.js?v=0.69.0';
import { drawSpear } from './furnaceeye.js?v=0.69.0';
import { gearArt, ORB_LIGHT, CAP_LIGHT } from './gear.js?v=0.69.0';
import { drawScoreBar, drawSpecialSlot, drawBossBar, drawToast, drawPopup, drawBanner, drawWarning, drawTitleCard, drawClear } from './hud.js?v=0.69.0';

const DIAG = Math.SQRT1_2;
const SPARK_COLORS = [PAL.amberLight, PAL.amber, PAL.amberSoft, PAL.red, PAL.cream];
const BLOCK_COLORS = [PAL.grey, PAL.cream, PAL.bluePale];
const DUST_COLORS = ['#7a4632', '#9a6a4a', '#c4a68e'];
// A broken-off piece of the player's wing, for the death explosion (a map
// of half pixels, like every gore piece).
const WING = {
  rows: ['kkkk....', 'kaaabk..', 'kaabbbkk', 'kabbbbck', '.kbbdcck', '..kkkkk.'],
  colors: { k: PAL.ink, a: PAL.bluePale, b: PAL.blue, c: PAL.amberSoft, d: PAL.blueDark },
};
const LIFE_BONUS = 500;
const TITLE_TIME = 3.3; // seconds a boss name card stays up
const SUPPLY_EVERY = 20; // seconds between supply pods in a boss fight
const LIFT_LOOK = 48; // how far ahead (either way) flying enemies look for spires (and ice)
const ICE_CLEARANCE = 4; // how far flying enemies keep from a slab of ice
const SLAB_SCORE = 10;
const FIRST_SUPPLY = 3; // the first one comes early
const SMART_POD = { color: PAL.cream, light: '#ffffff' }; // white light on a survival supply pod

// Things the game says when you die. Adults-only humour, as agreed.
let lastLevel = 0; // (whose pictures are in memory)
const DEATH_PLACE = { 1: 'BELT', 2: 'MOON', 3: 'RING', 4: 'SNOW' };
const deathLines = (level) => [
  `SPLATTERED ACROSS THE ${DEATH_PLACE[level] || 'SKY'}`,
  'WHAT A FUCKING MESS',
  'SPACE MEAT',
  'THAT LOOKED PAINFUL AS HELL',
  'SHIT. TRY AGAIN.',
  'THEY WILL NEED A MOP',
];

// Enemy shots' round bodies, painted once (in two blink colours) and copied
// each frame: an ordinary round, a heavy cannon shell and a chip of rock.
function shotBody(size, layers) {
  const { canvas, ctx } = detailCanvas(size, size);
  for (const [color, r] of layers) {
    ctx.fillStyle = color;
    fillDisc(ctx, size / 2, size / 2, r);
  }
  return canvas;
}
export const SHOT_ART = {
  orb: [PAL.amberLight, PAL.cream].map((core) => shotBody(4, [[PAL.redDark, 2], [PAL.red, 1.5], [core, 0.75]])),
  shell: [PAL.amberLight, PAL.cream].map((core) => shotBody(6, [[PAL.ink, 3], [PAL.red, 2.25], [core, 1]])),
  gravel: (() => {
    const c = shotBody(4, [[PAL.ink, 2], ['#9c8478', 1.25]]);
    const ctx = c.hi.getContext('2d');
    ctx.fillStyle = '#c4a68e';
    ctx.fillRect(1 * 2, 1 * 2, 2, 1); // a lit corner (in sharp pixels)
    return c;
  })(),
};

// The new look on Rust Moon: which craft are wooden (they burst into
// splinters and canvas), and each one's lamp: [where (front, back or the
// turret's core), size, colour, strength, height down its box].
const WOODEN = new Set(['drifter_rust', 'gunner_rust', 'seeker_rust', 'sniper_rust', 'spinner_rust']);
const RUST_NAMES = new Set(Object.values(LEVEL_MODELS[2]).filter((n) => n !== 'carrier')); // (cargo pods are the same on every level)
// (Frostring's Ice Harvesters, js/frostmodels.js)
const FROST_NAMES = new Set([...Object.values(LEVEL_MODELS[3]).filter((n) => n !== 'carrier'), 'rimeGuard']);
const CROWD_TIME = 0.5; // (seconds: deaths closer together than this make a crowd)
const CROWD_FULL = 4; // (how many in a crowd get the full show)
const TURRET_LIFT = 0.14; // (its lid swings up over the last 0.14 s of its warning)
const LAMPS = {
  drifter_rust: ['front', 5, 'amber', 0.35, 0.65],
  gunner_rust: ['back', 7, 'amber', 0.35, 0.5],
  seeker_rust: ['front', 5, 'amber', 0.4, 0.5],
  sniper_rust: ['back', 5, 'amber', 0.3, 0.6],
  skimmer: ['back', 6, 'warm', 0.45, 0.55],
  raider: ['back', 6, 'warm', 0.45, 0.5],
  turret: ['core', 9, 'amber', 0.5],
  // Frostring's: furnace-warm exhausts, a Prism's heart
  drifter_frost: ['back', 6, 'warm', 0.4, 0.5],
  gunner_frost: ['back', 8, 'warm', 0.45, 0.5],
  seeker_frost: ['back', 6, 'warm', 0.5, 0.5],
  sniper_frost: ['back', 6, 'warm', 0.4, 0.5],
  rimeGuard: ['back', 6, 'warm', 0.45, 0.5],
  cryoLayer: ['back', 6, 'warm', 0.4, 0.4],
  prism: ['heart', 8, 'warm', 0.35],
};

// Your ship's bolt in the new look: a long tapering tail of light, a hot
// head (from its front edge: 5 pixels of tail behind it).
function paintBolt(c) {
  for (const [color, x, y, w, h] of [['rgba(227,168,87,0.35)', 0, 0.5, 6, 1], ['#e3a857', 4, 0.25, 4, 1.5], ['#ffe2a6', 7, 0, 4.5, 2], ['#fffaf0', 8.5, 0.5, 3, 1]]) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
}

export class Game {
  constructor({ startAt = 0, level = 1 } = {}) {
    this.rand = Math.random;
    this.startAt = startAt; // testing aid: skip ahead in the level
    this.levelIndex = Math.min(LEVELS.length, level) - 1;
    this.weapons = new Weapons(this);
    this.powerups = new PowerUps(this);
    this.gore = new Gore(this.rand);
    this.blasts = new Blasts(this.rand);
    // The new look (the look sample): its effects, and explosions asked for
    // anywhere in the game go to them.
    this.fx = new Fx();
    const oldBlast = this.blasts.blast.bind(this.blasts);
    const oldDust = this.blasts.dust.bind(this.blasts);
    this.blasts.blast = (x, y, size) => (isNew() ? this.fx.explode(x, y, size, { shards: null }) : oldBlast(x, y, size));
    this.blasts.dust = (x, y, size) => (isNew() ? this.fx.dust(x, y, size) : oldDust(x, y, size));
    this.speech = new Speech();
    this.radio = new Radio(this); // (the story's calls while you fly: the new look)
    // Where a speech bubble's tail points (a boss's mouth, or wherever its
    // voice comes from). Made once, used every frame.
    this.voicePointOf = (e) => (e.T.voicePoint ? e.T.voicePoint(e) : this.aimPoint(e));
    // What a pod's light shows. A weapon pod shows exactly what it would
    // give if shot open right now (ammo shows the colour of your special).
    this.pickupInfo = (kind) => {
      if (kind === 'smart') return SMART_POD;
      if (kind === 'weapon') return this.pickupInfo(this.weaponSupply()); // ammo shows amber, like the "A" capsule
      return POWERUPS[kind] || pickupInfo(kind);
    };
    this.reset();
  }

  get level() {
    return LEVELS[this.levelIndex];
  }

  // Start (or restart) the current level. With carry, it's the next level of
  // a run: score, lives and the special weapon come along; health refills.
  // Without it, it's a fresh start (new game, or retry after game over).
  reset(carry = null) {
    this.carry = carry; // (kept, so Restart Level starts it the same way)
    this.score = carry ? carry.score : 0;
    this.supplyCount = 0; // boss supply pods so far (they take turns)
    this.clearPending = false; // the boss is dead; clear the level when alive
    this.lives = carry ? carry.lives : PLAYER.lives;
    this.health = PLAYER.health;
    this.hurtFlash = 0;
    this.lowBeep = 0;
    this.state = 'playing'; // 'playing' | 'dying' | 'gameover' | 'clear'
    this.stateTimer = 0;
    this.time = 0;
    this.player = {
      x: -18,
      y: VIEW_H / 2 - 5,
      w: SPRITES.player.width,
      h: SPRITES.player.height,
      invuln: PLAYER.respawnInvuln,
      cooldown: 0,
      entering: 0.5,
      moveX: 0,
      bank: 0,
    };
    this.fx.reset();
    this.fx.day = this.level.number === 4; // (the White Front: daylight)
    this.showFirst = []; // (see handOver)
    this.bullets = [];
    this.enemyShots = [];
    this.enemies = [];
    this.pickups = [];
    this.particles = [];
    this.popups = [];
    this.deaths = []; // (when recent kills happened: see newDeath)
    this.timers = [];
    this.toast = null;
    this.shake = 0;
    this.flash = 0;
    this.boss = null;
    this.warning = null;
    this.banner = { t: 0 };
    this.bonus = 0;
    this.markers = [];
    this.darken = 0;
    this.darkenTarget = 0;
    this.title = null;
    this.quip = '';
    // (the new look's score bar: when each health cell was lost, and the
    // pale strip on the boss bar easing down after a hit)
    this.hud = { health: PLAYER.health, lost: [], trail: 1, hold: 0 };
    this.gore.reset();
    this.blasts.reset();
    this.speech.reset();
    this.radio.reset();
    startMusic(this.level.music); // the level's theme (a restart keeps it playing)
    // The scenery stands on the same ground line as the solid terrain.
    this.bg = new Background(this.rand, { ...this.level.background, floor: this.level.floor || 0 });
    this.terrain = new Terrain(this.level.floor || 0, { snow: !!(this.level.background && this.level.background.whiteFront), canyon: !!(this.level.background && this.level.background.canyon), frost: !!(this.level.background && this.level.background.frost) });
    if (this.level.background && this.level.background.frost) this.terrain.warmUp(); // (a level of ice)
    this.weapons.reset();
    this.powerups.reset();
    if (carry && carry.weapon) {
      this.weapons.kind = carry.weapon;
      this.weapons.ammo = carry.ammo;
    }
    this.runner = new LevelRunner(this, this.level);
    // A boss whose pictures take a moment to paint gets them painted now, as
    // the level starts, rather than as it arrives (a pause mid-game).
    const boss = this.level.boss && ENEMY_TYPES[bossOf(this.level)];
    if (boss && boss.prepare) boss.prepare();
    if (lastLevel !== this.level.number) {
      // (a different level from the last one played: its pictures can go)
      lastLevel = this.level.number;
      forgetModels(lastLevel);
      forgetDevices();
    }
    if (this.level.number !== 4) {
      forgetIron(); // (the Iron Wolves' picture)
      forgetFlagship();
    } else if (isNew()) loadIron();
    if (this.level.number !== 1) forgetRockjaw(); // (the new look's Rockjaw: big pictures, no longer needed)
    if (isNew()) {
      // (the new look's bullets, glints and "!" tags, and its pickups,
      // drone and rockets: painted now, never mid-play)
      bulletArt(look.k);
      if (this.level.number === 2) bulletArt(look.k).rust && bulletArt(look.k).rustGlint; // (Rust Moon's bullets and powder flashes)
      if (this.level.number === 3) for (const _ of frostBulletSteps(look.k)); // (Frostring's tools and sparks)
      if (this.level.number === 4) for (const _ of wolfBulletSteps(look.k)); // (the Iron Wolves' shells and flashes)
      // (the blasts' discs and lights, and the Wolves' big picture, are handed
      // to the graphics chip while the level's name is up, not at the first
      // enemy or explosion)
      this.showFirst = warmFx().reverse();
      if (this.level.number === 4) loadIron()?.then(() => iron.pic && this.level.number === 4 && this.showFirst.push(iron.pic));
      gearArt(look.k);
      lifeShip(look.k);
      art('gravel', look.k).sets.forEach((set) => set.all()); // (gravel chips: any level may throw some)
      // Your ship's bank frames and the pieces it breaks into (level 1
      // paints them a few a frame as it plays; other levels don't, so now).
      if (this.level.number !== 1) {
        art('player', look.k).frames.all();
        wreckArt('player', look.k).forEach((part) => part.frames.all());
      }
    }
    preloadMusic([this.level.music, boss && boss.music].filter(Boolean)); // (its theme and boss song, ready in time)
    this.reachedBoss = false; // (the boss checkpoint: Continue starts here)
    if (this.startAt === 'checkpoint') {
      // Continuing after a game over at the boss: straight to the boss,
      // with nothing carried (the boss's supply pods bring weapons).
      this.runner.skipTo(this.runner.endsAt - 0.5);
      this.banner = null;
    } else if (this.startAt) {
      this.runner.skipTo(this.startAt === 'boss' ? this.runner.endsAt - 0.5 : this.startAt);
      this.banner = null;
      this.weapons.kind = 'laser';
      this.weapons.ammo = 3;
    }
  }

  // ---- helpers used by enemies, patterns and weapons ----
  spawnEnemy(type, x, y, opts = {}) {
    const T = ENEMY_TYPES[type];
    const spr = T.sprite ? SPRITES[this.spriteName(T.sprite)] : null; // (its size: this level's look)
    const e = {
      type,
      T,
      x,
      y,
      w: spr ? spr.width : 8,
      h: spr ? spr.height : 8,
      hp: T.hp,
      t: 0,
      flash: 0,
      ...opts,
    };
    T.init(e, this);
    e.maxHp = e.hp;
    this.enemies.push(e);
    if (T.boss) this.boss = e;
    return e;
  }

  // magnet: the pickup floats towards the ship so it can't be missed.
  spawnPickup(kind, x, y, magnet = false) {
    y = Math.min(y, this.terrain.groundTop(x, 9) - 12); // never inside the ground or a spire
    y = this.terrain.clearOfIce(x - 1, 11, y - 1, 11) + 1; // ...or a slab of ice
    if (kind) this.pickups.push({ kind, x, y, baseY: y, t: 0, magnet });
  }

  // Something a character says, in a comic-book speech bubble beside them.
  say(speaker, text, style = 'talk', dur) {
    this.speech.say(speaker, text, style, dur);
    if (speaker.T.boss && speaker.mode === 'taunt') this.radio.bossSpoke(); // (your side has something to say about that)
  }

  // Is this character's speech bubble still up?
  isSpeaking(e) {
    return this.speech.isSpeaking(e);
  }

  // Shared rule for every boss: it may not start an attack while it's
  // talking (owner, v0.10.4 — bubbles mid-fight were distracting). A boss
  // checks this before starting any attack, and before leaving a pause.
  // (Nor while the radio talks about its opening taunt: the story, v0.68.0.)
  bossMayAttack(e) {
    return !this.isSpeaking(e) && !this.radio.holds;
  }

  // Breaking a boss into its next stage: a score bonus, and two bonus items
  // burst out of the wound and float to the ship (one to keep you alive, one
  // for your special weapon).
  // What the two items are is decided when you grab them (and they always
  // show what they'd give right now), so they stay right even if things
  // change on the way: you take a hit, die and respawn, or pick up a special.
  stageBonus(e, stage) {
    this.readyPictures(); // (a pause with no attacks: time to have the next stage's pictures at hand)
    const m = this.aimPoint(e);
    const bonus = stage === 2 ? 1000 : 2000;
    this.score += bonus;
    // Keep the items and the bonus number on screen even if his mouth is off
    // the edge (after a charge).
    const x = clamp(m.x - 6, 4, VIEW_W - 14);
    const y = clamp(m.y - 4, HUD_H + 10, VIEW_H - 18);
    this.popups.push({ x: clamp(m.x, 16, VIEW_W - 16), y: y - 12, text: '+' + bonus, t: 1.5 });
    this.spawnPickup('bonusSurvival', x, y - 6, true);
    this.spawnPickup('bonusWeapon', x, y + 6, true);
    this.burst(m.x, m.y, 12, 70);
  }

  // Stage-bonus survival item: Repair if you're hurt, else a Shield, or Rapid
  // Fire / Spread Shot if a Shield is already up.
  // If the weapon item is about to give the same power-up, it gives the
  // other one, so the two items never show the same thing.
  survivalPick() {
    if (this.health < PLAYER.health) return 'repair';
    if (!this.powerups.has('shield')) return 'shield';
    const pick = this.powerups.has('rapid') ? 'spread' : 'rapid';
    if (pick !== this.weaponPick()) return pick;
    return pick === 'rapid' ? 'spread' : 'rapid';
  }

  // Bonus items stand in for whatever they'd give right now.
  resolvePickup(kind) {
    if (kind === 'bonusSurvival') return this.survivalPick();
    if (kind === 'bonusWeapon') return this.weaponPick();
    return kind;
  }

  // Specials and extra lives go to the weapon system; the rest are
  // automatic power-ups.
  collectPickup(kind) {
    if (isNew()) {
      // (the new look) A flash and a small ring of its colour as you grab it.
      const p = this.player;
      const col = ORB_LIGHT[kind] || CAP_LIGHT[kind] || 'warm';
      this.fx.flash(p.x + p.w / 2, p.y + p.h / 2, 26, col, 0.75, 0.25);
      this.fx.shock(p.x + p.w / 2, p.y + p.h / 2, 16, 0.3);
    }
    if (POWERUPS[kind]) this.powerups.collect(kind);
    else this.weapons.collect(kind);
  }

  // Tough enemies and big rocks sometimes leave a power-up behind.
  // When you're hurt (2 health blocks or fewer), drops get more likely and
  // lean towards Repair. At full health they never give Repair (it would be
  // wasted); Spread Shot and Rapid Fire get its share.
  maybeDrop(e) {
    if (e.cargo) return this.dropCargo(e);
    if (e.byBoss || e.T.noDrop) return;
    // Only enemies that carry loot can drop it (never plain pods or cargo
    // pods, whose contents are fixed).
    let chance = e.T.dropChance || 0;
    if (!chance) return;
    const hurt = this.health <= 2;
    if (hurt) chance = e.T.hurtDropChance ?? chance * 2.5 + 0.06;
    if (!chance || this.rand() >= chance) return;
    let kind;
    if (hurt && this.rand() < 0.6) kind = 'repair';
    else if (e.T.ammoLoot && this.rand() < 0.3) kind = 'ammo'; // special ammo, see weapons.js
    else kind = randomPowerup(this.rand, this.health >= PLAYER.health);
    this.spawnPickup(kind, e.x + e.w / 2 - 4, e.y + e.h / 2 - 4);
  }

  // Frostbreaker's escort (v0.63.0): what each fighter carries was settled as
  // it flew out ('weapon', 'boost' or 'none'), no luck in it.
  dropCargo(e) {
    if (e.cargo === 'none') return;
    const b = this.boss;
    let y = e.y + e.h / 2 - 4;
    if (b) y = Math.min(y, b.y - 14); // (never down inside the ship it came from)
    // (the weapon item shows, and gives, whatever suits you as you grab it)
    this.spawnPickup(e.cargo === 'weapon' ? 'bonusWeapon' : this.boostPick(), e.x + e.w / 2 - 4, y);
  }

  // A boost: Repair on your last 2 health blocks, else a power-up that isn't
  // running yet, isn't lying about already and isn't what the weapon item
  // would give.
  boostPick() {
    if (this.health <= 2) return 'repair';
    const all = ['rapid', 'spread', 'wingman', 'shield'];
    const other = all.filter((k) => !this.powerups.has(k) && k !== this.weaponPick() && !this.pickups.some((p) => !p.taken && p.kind === k));
    const from = other.length ? other : all;
    return from[Math.floor(this.rand() * from.length)];
  }

  // Boss supply pods take turns: survival, weapon, survival, weapon...
  nextSupplyKind() {
    this.supplyCount++;
    return this.supplyCount % 2 === 0 ? 'weapon' : 'smart';
  }

  // What a boss supply pod holds, decided when it's shot open (null for an
  // ordinary cargo pod, whose contents are fixed).
  supplyContents(drop) {
    if (drop === 'smart') return this.smartSupply();
    if (drop === 'weapon') return this.weaponSupply();
    return null;
  }

  // What a survival supply pod gives you: whatever keeps you alive best.
  smartSupply() {
    if (this.health <= 2) return 'repair';
    if (!this.powerups.has('shield')) return 'shield';
    if (this.health < PLAYER.health) return 'repair';
    return this.rand() < 0.5 ? 'rapid' : 'spread';
  }

  // What a weapon supply pod gives you: special weapon ammo. With no special
  // you get a Laser (best against Rockjaw's open jaw); otherwise an "A" ammo
  // capsule that tops up whatever you carry when you grab it, so it can never
  // swap your weapon. If your special is already full, ammo would be wasted,
  // so you get Rapid Fire (or Spread Shot if Rapid is running). On your last
  // 2 health blocks it gives Repair instead.
  weaponSupply() {
    if (this.health <= 2) return 'repair';
    return this.weaponPick();
  }

  // The weapon item to hand out: a Laser if you have no special, ammo for the
  // one you carry, or Rapid Fire / Spread Shot if your special is full.
  weaponPick() {
    const w = this.weapons;
    if (!w.kind) return 'laser';
    if (w.ammo >= SPECIALS[w.kind].max) return this.powerups.has('rapid') ? 'spread' : 'rapid';
    return 'ammo';
  }

  fireAtPlayer(x, y, speed, kind = 'orb', byBoss = false) {
    const p = this.player;
    const a = Math.atan2(p.y + p.h / 2 - y, p.x + p.w / 2 - x);
    return this.fireShot(x, y, a, speed, kind, byBoss);
  }

  // kind: 'orb' (glowing enemy bullet), 'gravel' (a stone), 'fast' (sniper
  // round) or 'shell' (a heavy cannon shell).
  fireShot(x, y, angle, speed, kind = 'orb', byBoss = false) {
    speed *= this.level.shotSpeed || 1; // later levels shoot a little faster
    const shot = { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, t: 0, kind, byBoss, from: this.shooter ? this.shooter.T.sprite : null };
    this.enemyShots.push(shot);
    return shot;
  }

  // Flying enemies never pass through rock spires: they lift up over any
  // spire near them (and any turret on it), looking well ahead either way so
  // the climb is smooth. A type can opt out at times (liftsOver(e) false,
  // e.g. a dive-bomber, which crashes into rock instead) and react to being
  // lifted (onLift(e, d), e.g. to move its whole weave up or re-aim).
  keepAboveRock(e, dt) {
    if (e.T.liftsOver && !e.T.liftsOver(e)) return;
    const clear = this.terrain.groundTop(e.x - LIFT_LOOK, e.w + LIFT_LOOK * 2) - e.h - ROCK_CLEARANCE;
    if (e.y <= clear) return;
    const inRock = this.terrain.hits(e.x, e.y, e.w, e.h);
    const d = inRock ? e.y - clear : Math.min(e.y - clear, 120 * dt);
    e.y -= d;
    if (e.T.onLift) e.T.onLift(e, d);
  }

  // A level can give the enemy types it shares with others its own look
  // (level.skin, e.g. 'rust' draws 'gunner_rust' instead of 'gunner').
  spriteName(name) {
    const skin = this.level.skin;
    return skin && SPRITES[name + '_' + skin] ? name + '_' + skin : name;
  }

  // Flying enemies never pass through a slab of ice either: they steer up or
  // down (whichever is nearer and on screen) around any slab near them. A
  // type can opt out at times (liftsOver(e) false: a dive-bomber crashes into
  // ice instead) and react to being moved (onLift(e, d), d > 0 when moved up).
  keepClearOfIce(e, dt) {
    if (e.T.liftsOver && !e.T.liftsOver(e)) return;
    // Look well ahead (and behind) so it turns early; if ice fills every
    // height across that whole stretch, just keep clear of what's right here
    // (there's always room there).
    const t = this.terrain;
    const want = t.freeY(e.x - LIFT_LOOK, e.w + LIFT_LOOK * 2, e.y, e.h, ICE_CLEARANCE) ?? t.freeY(e.x - 2, e.w + 4, e.y, e.h, 1) ?? e.y;
    if (want === e.y) return;
    const inIce = this.terrain.slabAt(e.x, e.y, e.w, e.h);
    const d = inIce ? e.y - want : clamp(e.y - want, -120 * dt, 120 * dt);
    e.y -= d;
    if (e.T.onLift) e.T.onLift(e, d);
  }

  // A shot (or a weapon) hitting a slab of ice: it cracks, and shatters into
  // harmless snow once it's taken enough.
  chipSlab(s, dmg, x, y) {
    if (s.dead) return;
    s.hp -= dmg;
    s.flash = 0.06;
    this.burst(x, y, 2, 30, this.terrain.iceBits.slice(1));
    if (isNew()) this.fx.flash(x, y, 6, 'pale', 0.35, 0.07);
    if (s.hp > 0) {
      sfx.iceChip();
      return;
    }
    s.dead = true;
    this.score += SLAB_SCORE;
    sfx.shatter();
    const n = Math.min(40, Math.round((s.w * s.h) / 18));
    for (let i = 0; i < n; i++) {
      this.burst(s.x + this.rand() * s.w, s.y + this.rand() * s.h, 1, 40, this.terrain.iceBits);
    }
    if (this.terrain.crystals) this.burstCrystal(s.x, s.y, s.w, s.h);
  }

  // A cluster of crystals bursts apart (the new look): crystals tumbling
  // away, glittering splinters and a little frost. (Only drawing.)
  burstCrystal(x, y, w, h) {
    const fx = this.fx;
    const R = Math.random;
    const cx = x + w / 2, cy = y + h / 2, big = Math.sqrt(w * h);
    const from = () => [x + w * (0.12 + R() * 0.76), y + h * (0.12 + R() * 0.76)];
    const art = splinterArt(look.k);
    for (let i = 0; i < Math.ceil((big / 4) * fx.share) + 1; i++) {
      const [px, py] = from();
      const d = Math.hypot(px - cx, py - cy) || 1;
      const v = 26 + R() * 50;
      fx.piece(art[big > 18 ? (i % 3 === 0 ? 2 : 1) : i % 2], px, py, ((px - cx) / d) * v - 10, ((py - cy) / d) * v - 12, { life: 0.45 + R() * 0.45, burn: false, blast: 0, spin: 6 + R() * 10, pull: 50 });
    }
    for (let i = 0; i < Math.ceil((big / 6) * fx.share); i++) {
      const [px, py] = from();
      fx.debris(px, py, 4, CRYSTAL_BITS, 40 + Math.min(50, big));
      if (i % 3 === 0) fx.dust(px, py, 0.1 + Math.min(50, big) / 160, SHARDS.ice, false);
    }
    fx.flash(cx, cy, Math.min(50, big) * 0.9, 'pale', 0.5, 0.16);
  }

  // The middle of the player's ship (what enemies aim at).
  playerCenter() {
    const p = this.player;
    return { x: p.x + p.w / 2, y: p.y + p.h / 2 };
  }

  // Boss supply pods: one every 20 s of fighting (the first 3 s in), taking
  // turns survival / weapon (see nextSupplyKind). Every boss gets them; a
  // boss type's supplyY(e) says how high they fly in (away from it).
  updateSupplies(dt) {
    const b = this.boss;
    if (!b || (b.mode !== 'fight' && b.mode !== 'transition')) return;
    if (b.supplyT === undefined) b.supplyT = FIRST_SUPPLY;
    b.supplyT -= dt;
    if (b.supplyT > 0) return;
    b.supplyT = SUPPLY_EVERY;
    const y = b.T.supplyY ? b.T.supplyY(b, this) : HUD_H + 8;
    this.spawnEnemy('carrier', VIEW_W + 8, y, { drop: this.nextSupplyKind() });
  }

  // The player's hitbox: smaller than the drawing, so scrapes that look like
  // near-misses really are misses. Everything that can hit you uses this.
  playerHitbox() {
    const p = this.player;
    return { x: p.x + 5, y: p.y + 3, w: p.w - 9, h: p.h - 6 };
  }

  // Can you be hurt right now? (In play, not flying in, not flashing.)
  playerVulnerable() {
    const p = this.player;
    return this.state === 'playing' && !(p.entering > 0) && !(p.invuln > 0);
  }

  // Does a rectangle touch the player's hitbox?
  touchesPlayer(x, y, w, h) {
    const b = this.playerHitbox();
    return rectsOverlap(b.x, b.y, b.w, b.h, x, y, w, h);
  }

  // A flashing warning marker, shown before something arrives there.
  warn(x, y, dur = 0.8, dir = 'down') {
    this.markers.push({ x, y, t: 0, dur, dir });
  }

  darkenTo(v) {
    this.darkenTarget = v;
  }

  // A boss's big name card. (A boss waits for g.title to clear before its
  // opening taunt.)
  showTitle(T) {
    this.title = { T, t: 0 };
  }

  later(delay, fn) {
    this.timers.push({ t: delay, fn });
  }

  // A short message under the score bar; bad: a warning (the new look gives
  // it a red edge).
  showToast(text, bad = false) {
    this.toast = { text, t: 1.4, bad };
  }

  // The best target near a point (for homing rockets). Real fighters only:
  // never cargo pods, mines, mortar shells or a boss's saw blades. A boss
  // with its weak spot open comes first; armoured targets come after open
  // ones.
  nearestEnemy(x, y) {
    const b = this.boss;
    if (b && this.bossOnScreen() && b.mode !== 'dying' && b.T.isVulnerable && b.T.isVulnerable(b)) return b;
    let best = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      if (e.dead || e.mode === 'dying' || e.under || e.T.harmless || e.T.noTarget || e.x > VIEW_W || e.x + e.w < 0) continue;
      const tp = this.aimPoint(e);
      let d = Math.hypot(tp.x - x, tp.y - y) + (tp.x < x ? 80 : 0); // prefer targets ahead
      if (e.T.isVulnerable && !e.T.isVulnerable(e)) d += 60; // armour up: try something else first
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  aimPoint(e) {
    return e.T.aimPoint ? e.T.aimPoint(e) : { x: e.x + e.w / 2, y: e.y + e.h / 2 };
  }

  // Has the boss finished its entrance? (Each boss type can say.)
  bossOnScreen() {
    const b = this.boss;
    return !!b && (!b.T.onScreen || b.T.onScreen(b));
  }

  // Does a rectangle touch this enemy? Returns 'hit', 'block' or null.
  contact(e, x, y, w, h) {
    if (e.T.hitTest) return e.T.hitTest(e, x, y, w, h);
    const i = e.T.inset ?? 1;
    return rectsOverlap(x, y, w, h, e.x + i, e.y + i, e.w - i * 2, e.h - i * 2) ? 'hit' : null;
  }

  // Does one of your shots (bullet, rocket, laser) touch this enemy? An
  // enemy type can give a more forgiving area for your shots (shotTest) than
  // for bumping into your ship.
  shotContact(e, x, y, w, h) {
    return e.T.shotTest ? e.T.shotTest(e, x, y, w, h) : this.contact(e, x, y, w, h);
  }

  hits(e, x, y, w, h) {
    return this.shotContact(e, x, y, w, h) !== null;
  }

  // Hit an enemy with something that has a position (shot, rocket, beam).
  strike(e, x, y, w, h, amount) {
    const res = this.shotContact(e, x, y, w, h);
    if (res === 'hit') this.damage(e, amount, x + w, y + h / 2);
    else if (res === 'block') this.blocked(x + w, y + h / 2);
    return res;
  }

  // Damage an enemy. Bosses ignore damage while armoured. An enemy with a
  // shell that soaks up hits (shield: a frozen Rime Guard's ice) takes them
  // there first.
  damage(e, amount, hx = e.x + e.w / 2, hy = e.y + e.h / 2) {
    if (e.dead || e.mode === 'dying' || e.under) return; // (underground: out of reach, no sparks)
    if (e.T.shield && e.T.shield(e, amount, this, hx, hy)) return;
    if (e.T.isVulnerable && !e.T.isVulnerable(e)) {
      this.blocked(e.x + e.w / 3, e.y + e.h / 2);
      return;
    }
    e.hp -= amount;
    if (isNew()) this.fx.hit(hx, hy, e.T.organic ? 'flesh' : e.T.gore && e.T.gore.rock ? 'rock' : e.T.gore && e.T.gore.ice ? 'ice' : 'metal');
    if (e.T.onHit) e.T.onHit(e, this, hx, hy, amount);
    else if (e.T.organic) this.gore.blood(hx, hy, 2, 45, 0, 1.2, false);
    // Flash pale when hit, but not on every tick of a laser, or the enemy
    // would turn into a solid white shape.
    if (!(e.flashCd > 0)) {
      e.flash = 0.06;
      e.flashCd = 0.13;
    }
    sfx.hit();
    if (e.hp <= 0) {
      if (e.T.boss) this.startBossDeath(e);
      else this.killEnemy(e);
    }
  }

  blocked(x, y) {
    if (isNew()) this.fx.hit(x, y, 'block');
    else if (this.rand() < 0.6) {
      this.burst(x, y, 3, 50, BLOCK_COLORS);
    }
    sfx.block();
  }

  // ---- simulation ----
  update(dt, input) {
    if (isNew()) {
      // A split-second pause on a big kill (the new look): the whole
      // picture holds, so the blast lands with weight.
      if (this.fx.stop > 0) {
        this.fx.stop -= dt;
        return true; // (held: a Special or tap pressed now waits for the next step)
      }
      this.fx.update(dt);
    }
    this.time += dt;
    if (this.bg.b2) this.bg.b2.calm = !!this.boss || this.reachedBoss; // (the new look's belt: keep big scenery out of a boss fight)
    this.bg.update(dt);
    this.updateEffects(dt);

    for (const tm of this.timers) {
      tm.t -= dt;
      if (tm.t <= 0) {
        tm.done = true;
        tm.fn();
      }
    }
    this.timers = this.timers.filter((tm) => !tm.done);
    for (const m of this.markers) m.t += dt;
    this.markers = this.markers.filter((m) => m.t < m.dur);
    this.darken += clamp(this.darkenTarget - this.darken, -dt * 0.8, dt * 0.8);
    if (this.title && (this.title.t += dt) > TITLE_TIME) this.title = null;
    this.gore.update(dt);
    this.blasts.update(dt);
    this.speech.update(dt);
    this.radio.update(dt);

    if (this.state === 'gameover') {
      this.stateTimer += dt;
      this.moveWorld(dt);
      return; // (the Game Over menu takes it from here)
    }

    if (this.state === 'clear') {
      this.stateTimer += dt;
      // The ship flies off to the right in triumph.
      const p = this.player;
      if (this.stateTimer > 1.2) p.x += (this.stateTimer - 1.2) * 160 * dt;
      p.moveX = 1;
      this.moveWorld(dt);
      if (input.tap && this.stateTimer > 3) {
        if (this.onLevelDone) this.onLevelDone(); // the menus decide what's next
        else this.nextLevel();
      }
      return;
    }

    if (this.state === 'playing') {
      if (this.clearPending) {
        this.clearPending = false;
        this.levelClear();
        return;
      }
      this.updatePlayer(dt, input);
    } else if (this.state === 'dying') {
      this.stateTimer += dt;
      if (this.stateTimer > 1.4) {
        if (this.lives > 0) this.respawn();
        else {
          this.state = 'gameover';
          this.stateTimer = 0;
          this.speech.reset(); // the Game Over card shows the line instead
        }
      }
    }

    this.runner.update(dt);
    this.weapons.update(dt);
    this.powerups.update(dt, input);
    if (this.state === 'playing' && this.health === 1) {
      // Warning beeps and smoke when you're on your last health block.
      this.lowBeep -= dt;
      if (this.lowBeep <= 0) {
        this.lowBeep = 1.1;
        sfx.lowHealth();
      }
      const p = this.player;
      if (this.rand() < dt * 25) {
        this.particles.push({
          x: p.x + 4 + this.rand() * 6, y: p.y + 3, vx: -25 - this.rand() * 15, vy: -8 + this.rand() * 6,
          life: 0.5, max: 0.5, color: this.rand() < 0.3 ? PAL.amber : PAL.grey, size: this.rand() < 0.5 ? 2 : 1,
          low: true, // (the new look draws its own smoke instead)
        });
      }
    }
    this.moveWorld(dt);
    this.collide();
  }

  updatePlayer(dt, input) {
    const p = this.player;
    p.invuln = Math.max(0, p.invuln - dt);

    if (p.entering > 0) {
      // Glide in from the left edge after (re)spawning.
      p.entering -= dt;
      p.x += (22 - p.x) * Math.min(1, dt * 9);
      p.moveX = 1;
      return;
    }

    let { dx, dy } = input;
    if (dx && dy) {
      dx *= DIAG;
      dy *= DIAG;
    }
    p.moveX = dx;
    p.bank += clamp(-dy - p.bank, -dt * 7, dt * 7); // (it tilts as it climbs and dives)
    p.x = clamp(p.x + dx * PLAYER.speed * dt, 2, VIEW_W - p.w - 2);
    p.y = clamp(p.y + dy * PLAYER.speed * dt, HUD_H + 1, this.terrain.floorY - p.h - 1);

    p.cooldown -= dt;
    if (input.fire && p.cooldown <= 0) {
      this.bullets.push({ x: p.x + p.w - 3, y: p.y + 5, vy: 0 });
      if (this.powerups.has('spread')) {
        this.bullets.push({ x: p.x + p.w - 4, y: p.y + 4, vy: -55 });
        this.bullets.push({ x: p.x + p.w - 4, y: p.y + 6, vy: 55 });
      }
      p.cooldown = this.powerups.fireInterval();
      if (isNew()) this.fx.flash(p.x + p.w + 1, p.y + 6, 8, 'amber', 0.55, 0.06);
      sfx.shoot();
    }
    if (input.special) this.weapons.fire();
  }

  moveWorld(dt) {
    this.terrain.update(dt);
    for (const b of this.bullets) {
      b.x += PLAYER.bulletSpeed * dt;
      b.y += (b.vy || 0) * dt;
      // Shots crack ice, and stop against solid rock with a puff of dust.
      const slab = this.terrain.slabAt(b.x, b.y, 7, 2);
      if (slab) {
        b.dead = true;
        this.chipSlab(slab, 1, b.x + 6, b.y + 1);
      } else if (this.terrain.solid(b.x, b.y, 7, 2)) {
        b.dead = true;
        this.burst(b.x + 6, b.y + 1, 3, 30, this.terrain.dust || DUST_COLORS);
      }
    }
    this.bullets = this.bullets.filter((b) => b.x < VIEW_W + 8 && b.y > -4 && b.y < VIEW_H + 4 && !b.dead);

    for (const e of this.enemies) {
      e.t += dt;
      e.flash = Math.max(0, e.flash - dt);
      e.flashCd = (e.flashCd || 0) - dt;
      const ex = e.x;
      const ey = e.y;
      this.shooter = e; // (shots fired now remember who fired them: the new look gives each its own bullet)
      e.T.update(e, dt, this);
      this.shooter = null;
      if (dt > 0) {
        // (how fast it's really moving: wrecks keep going the same way)
        e.dvx = (e.x - ex) / dt;
        e.dvy = (e.dvy || 0) * 0.8 + ((e.y - ey) / dt) * 0.2;
      }
      if (e.T.flies && this.terrain.floor && !e.dead) this.keepAboveRock(e, dt);
      if ((e.T.flies || e.T.avoidsIce) && this.terrain.slabs.length && !e.dead) this.keepClearOfIce(e, dt);
    }
    this.updateSupplies(dt);
    this.enemies = this.enemies.filter(
      (e) => !e.dead && (e.T.boss || (e.x > -e.w - 30 && e.x < VIEW_W + 90 && e.y > -60 && e.y < VIEW_H + 60)),
    );

    for (const s of this.enemyShots) {
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (this.terrain.solid(s.x - 1, s.y - 1, 2, 2)) {
        s.dead = true;
        this.burst(s.x, s.y, 2, 25, this.terrain.slabAt(s.x - 1, s.y - 1, 2, 2) ? this.terrain.iceBits.slice(1) : this.terrain.dust || DUST_COLORS);
      }
    }
    this.enemyShots = this.enemyShots.filter(
      (s) => !s.dead && s.x > -6 && s.x < VIEW_W + 6 && s.y > -6 && s.y < VIEW_H + 6,
    );

    const p = this.player;
    for (const pk of this.pickups) {
      pk.t += dt;
      pk.x -= 20 * dt;
      if (pk.magnet && pk.t > 0.35 && this.state === 'playing') {
        const dx = p.x + p.w / 2 - (pk.x + 4);
        const dy = p.y + p.h / 2 - (pk.baseY + 4);
        const d = Math.hypot(dx, dy) || 1;
        pk.x += (dx / d) * 90 * dt;
        pk.baseY += (dy / d) * 90 * dt;
      }
      // A slab drifting into an item nudges it out of the way.
      if (!pk.magnet && this.terrain.slabs.length) pk.baseY = this.terrain.clearOfIce(pk.x - 1, 11, pk.baseY - 5, 19) + 5;
      pk.y = pk.baseY + Math.sin(pk.t * 3) * (pk.magnet ? 1 : 4);
    }
    // Homing bonus items never scroll away; everything else does.
    this.pickups = this.pickups.filter((pk) => !pk.taken && (pk.magnet || pk.x > -12));
  }

  updateEffects(dt) {
    for (const q of this.particles) {
      q.life -= dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (!q.noDrag) {
        q.vx *= 1 - 2.2 * dt;
        q.vy *= 1 - 2.2 * dt;
      }
    }
    this.particles = this.particles.filter((q) => q.life > 0);
    for (const pp of this.popups) {
      pp.life ??= pp.t;
      pp.t -= dt;
      pp.y -= 10 * dt;
    }
    this.popups = this.popups.filter((pp) => pp.t > 0);
    if (this.toast && (this.toast.t -= dt) <= 0) this.toast = null;
    this.updateHud(dt);
    if (this.banner && (this.banner.t += dt) > 3.6) this.banner = null;
    if (this.warning && (this.warning.t += dt) > 2.6) this.warning = null;
    this.shake = Math.max(0, this.shake - dt * 14);
    // Pick this frame's shake offset here (not when drawing), so a paused
    // game's frozen picture stays still.
    this.shakeX = (this.rand() - 0.5) * this.shake * 2;
    this.shakeY = (this.rand() - 0.5) * this.shake * 2;
    this.flash = Math.max(0, this.flash - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
  }

  collide() {
    // Player shots hitting enemies.
    for (const b of this.bullets) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (this.strike(e, b.x, b.y, 7, 2, 1)) {
          b.dead = true;
          break;
        }
      }
    }

    const p = this.player;
    if (this.state !== 'playing' || p.entering > 0) return;

    // Pickups: generous grab area (the whole ship).
    for (const pk of this.pickups) {
      if (rectsOverlap(p.x, p.y, p.w, p.h, pk.x - 1, pk.y - 1, 11, 11)) {
        pk.taken = true;
        this.collectPickup(this.resolvePickup(pk.kind));
      }
    }

    // Anything hitting the player (see playerHitbox).
    const { x: hx, y: hy, w: hw, h: hh } = this.playerHitbox();
    // Crashing into a rock spire or a slab of ice: 2 blocks, and you're
    // knocked clear of it, back the way you came (or up and over a spire, or
    // to the nearer open side of a slab, if that's blocked, so it can never
    // pin you against the screen edge). They stay solid while you're
    // flashing after a hit or a respawn; they just don't hurt then.
    const rock = this.terrain.hits(hx, hy, hw, hh);
    if (rock) {
      const ice = rock.ty !== undefined;
      const top = ice ? rock.y : rock.top;
      const bottom = ice ? rock.y + rock.h : this.terrain.floorY;
      const onTop = p.y + p.h / 2 < top + 4;
      const below = ice && p.y + p.h / 2 > bottom - 4;
      const fromRight = p.x + p.w / 2 > rock.x + rock.w / 2;
      if (!onTop && !below) {
        p.x = fromRight ? Math.min(VIEW_W - p.w - 2, rock.x + rock.w + 2) : Math.max(2, rock.x - p.w - 4);
      }
      if (onTop || below || this.terrain.hits(p.x + 5, hy, hw, hh)) {
        if (ice) p.y = this.terrain.clearOfIce(p.x, p.w, p.y, p.h, 2);
        else p.y = Math.max(HUD_H + 1, top - p.h - 2); // up and over
      }
      if (p.invuln > 0) return;
      this.hurtPlayer(2, rock);
      return;
    }
    if (p.invuln > 0) return;
    for (const s of this.enemyShots) {
      if (rectsOverlap(hx, hy, hw, hh, s.x - 1.5, s.y - 1.5, 3, 3)) {
        s.dead = true;
        this.hurtPlayer(s.dmg || 1, s);
        return;
      }
    }
    for (const e of this.enemies) {
      if (e.dead || e.T.harmless) continue;
      if (this.contact(e, hx, hy, hw, hh)) {
        const dmg = e.T.contactDamage ? e.T.contactDamage(e, this) : e.T.ram ?? 2;
        if (e.T.boss) {
          // Bounced off the boss: knocked back so you don't keep scraping it.
          if (e.T.knockback) e.T.knockback(e, p);
          else p.x = clamp(p.x - 14, 2, VIEW_W - p.w - 2);
        } else if (e.T.isVulnerable && !e.T.isVulnerable(e)) {
          // Rammed something armoured (a shut turret): it shrugs you off.
          p.x = clamp(p.x - 12, 2, VIEW_W - p.w - 2);
          this.blocked(p.x + p.w, p.y + p.h / 2);
        } else {
          this.killEnemy(e);
        }
        if (dmg > 0) this.hurtPlayer(dmg, e); // (0: only shoved aside)
        return;
      }
    }
  }

  killEnemy(e) {
    e.dead = true;
    this.radio.shotDown(e.type);
    this.score += e.T.score;
    const size = e.T.explodeSize ?? (e.T.hp > 1 ? 0.8 : 0.4);
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;
    const gore = e.T.gore || {};
    // Ice shatters, rocks crumble into dust; everything else explodes.
    if (isNew()) {
      this.newDeath(e, size, cx, cy);
    } else if (gore.ice) {
      this.burst(cx, cy, gore.ice, 55, ICE_COLORS.slice(1));
      sfx.shatter();
    } else {
      if (gore.rock) this.blasts.dust(cx, cy, size);
      else this.blasts.blast(cx, cy, size);
      this.burst(cx, cy, Math.round(6 + size * 10), 60 + size * 20);
      sfx.explode(size);
    }
    if (gore.blood) {
      // Only living creatures bleed (lightly; no stains left behind).
      this.gore.blood(cx, cy, gore.blood, 70, null, Math.PI, false);
      this.gore.chunks(cx, cy, gore.flesh || 0, FLESH, 70, false);
    }
    if (gore.metal && !isNew()) this.gore.chunks(cx, cy, gore.metal, METAL, 80, false);
    if (gore.rock && !isNew()) this.gore.chunks(cx, cy, gore.rock, ROCK, 60, false);
    if (e.T.onDeath) e.T.onDeath(e, this);
    this.maybeDrop(e);
    if (e.T.score >= 40) {
      this.popups.push({ x: e.x + e.w / 2, y: e.y, text: '+' + e.T.score, t: 0.8 });
      this.shake = Math.max(this.shake, 1.5);
    }
  }

  // The new look: how each kind of thing dies. Small ships either blow
  // apart or spin out trailing fire and blow up a moment later; gunships
  // break in two; living things come apart without a fireball; rocks
  // crumble into tumbling pieces and dust.
  newDeath(e, size, cx, cy) {
    const fx = this.fx;
    const gore = e.T.gore || {};
    let name = this.modelOf(e);
    const vx = e.dvx || 0;
    const vy = e.dvy || 0;
    const R = Math.random;
    const sh = RUST_NAMES.has(name) ? SHARDS.rust : FROST_NAMES.has(name) ? SHARDS.haz : this.level.number === 4 ? SHARDS.iron : SHARDS.metal; // (each world's craft: its own shards)
    if (name === 'prism' || name === 'prismShard') {
      // A Prism snaps in two (its band flies off), or shatters: rose splinters.
      const whole = name === 'prism' && !e.split;
      const bits = art('gemBit', look.k).sets;
      for (let i = 0; i < Math.ceil((whole ? 7 : 3) * fx.share); i++) {
        const a = R() * Math.PI * 2;
        const v = 25 + R() * 45;
        fx.piece({ frames: bits[i % 2], size: 7 }, cx, cy, Math.cos(a) * v, Math.sin(a) * v, { life: 0.35 + R() * 0.35, burn: false, blast: 0, spin: 8 + R() * 8, pull: 30 });
      }
      fx.debris(cx, cy, Math.round((whole ? 8 : 4) * fx.share), SHARDS.rose, 60);
      if (name === 'prism') fx.debris(cx, cy, Math.round(4 * fx.share), SHARDS.haz, 55);
      fx.flash(cx, cy, whole ? 14 : 9, 'warm', 0.6, 0.12);
      sfx.shatter();
      return;
    }
    if (name === 'frostMine') {
      // Broken harmlessly: bits of its steel shell and horns, a puff of frost.
      fx.dust(cx, cy, size * 0.8, SHARDS.ice);
      fx.debris(cx, cy, Math.ceil(5 * fx.share), SHARDS.haz, 60);
      sfx.shatter();
      return;
    }
    if (name === 'rimeIced') {
      // (rammed while still frozen: the crystal bursts, and the ship in it)
      this.burstCrystal(e.x, e.y, e.w, e.h);
      name = 'rimeGuard';
    }
    if (gore.ice) {
      fx.dust(cx, cy, size, SHARDS.ice);
      fx.debris(cx, cy, gore.ice, SHARDS.ice, 60);
      sfx.shatter();
      return;
    }
    sfx.explode(size);
    // A crowd dying at once (a bomb wiping out a screenful): only the first
    // few get the full show (wrecks tumbling away, blasts after); the rest
    // one plain explosion each. A dozen full deaths at once, each with its
    // follow-up blasts, made a slow phone stutter (after v0.40.0).
    const now = this.time;
    this.deaths = (this.deaths || []).filter((t) => t <= now && now - t < CROWD_TIME);
    this.deaths.push(now);
    if (this.deaths.length > CROWD_FULL && !gore.rock) {
      if (e.T.organic) fx.debris(cx, cy, 3, SHARDS.flesh, 50);
      else fx.explode(cx, cy, size * 0.85, { vx: vx * 0.3, vy: vy * 0.3, shards: e.T.harmless ? SHARDS.steel : WOODEN.has(name) ? SHARDS.wood : sh });
      return;
    }
    if (gore.rock) {
      fx.dust(cx, cy, size);
      fx.debris(cx, cy, Math.round(gore.rock * 0.7), SHARDS.rock, 55);
      const bits = art('rockBit', look.k).sets;
      for (let i = 0; i < (size >= 1 ? 5 : 2); i++) {
        const a = R() * Math.PI * 2;
        fx.piece({ frames: bits[i % bits.length] }, cx, cy, vx * 0.5 + Math.cos(a) * (20 + R() * 30), vy * 0.5 + Math.sin(a) * (20 + R() * 30), { life: 0.6 + R() * 0.5, burn: false, blast: 0, spin: 8 + R() * 8, pull: 0 });
      }
      return;
    }
    if (this.level.number === 4 && ironDeath(e, size, this)) return; // (the Iron Wolves: each comes apart its own way)
    if (WOODEN.has(name)) {
      // (the Dust Pirates' craft: splinters of plank and burning canvas;
      // fewer on a slow phone or with Effects: Low, like a blast's pieces)
      const q = fx.share;
      fx.debris(cx, cy, Math.round((4 + size * 5) * q), SHARDS.wood, 70, true);
      fx.debris(cx, cy, Math.round((2 + size * 3) * q), SHARDS.canvas, 50, true);
    }
    if (e.T.organic) {
      // (its blood comes from the caller, as always)
      if (name && hasWreck(name)) {
        const parts = wreckArt(name, look.k);
        parts.forEach((part, i) => fx.piece(part, cx, cy, vx * 0.5 + (R() - 0.5) * 50, vy * 0.3 + (i - 1) * 34 + (R() - 0.5) * 20, { life: 0.7 + R() * 0.3, burn: false, blast: 0, spin: 9 + R() * 6, pull: 50 }));
      }
      fx.debris(cx, cy, 5, SHARDS.flesh, 50);
      return;
    }
    if (name && hasWreck(name)) {
      const parts = wreckArt(name, look.k);
      if (parts.length === 1 && size < 0.7 && R() < 0.5) {
        // Spins out, burning, and blows up a moment later.
        fx.flash(cx, cy, 16, 'hot', 0.8, 0.1);
        fx.debris(cx, cy, 3, sh, 60, true);
        fx.piece(parts[0], cx, cy, vx * 0.75, vy + (R() - 0.5) * 60, { life: 0.4 + R() * 0.3, blast: size, spin: 16 + R() * 10, pull: 110 * (R() < 0.5 ? -1 : 1), shards: sh });
        return;
      }
      if (parts.length > 1) {
        // Breaks apart: each piece burns away on its own, with blasts between.
        // (A small one, a drill pod: one blast, its drill thrown clear, the
        // rest blowing up once. Any more only hid the drill, and rows of
        // pods made a phone paint four blasts each.)
        const small = size < 0.5;
        fx.explode(cx, cy, size * 0.75, { vx, vy, shards: sh });
        // (The first part is its front, so it's thrown the way it faced; the
        // second goes the other way, a third between them.)
        const ahead = e.flip ? 1 : -1;
        parts.forEach((part, i) => {
          const dx = [ahead, -ahead, ahead * 0.3][i % 3];
          const dy = [-0.8, 1, -1][i % 3];
          fx.piece(part, cx + dx * 3, cy, vx * 0.4 + dx * (18 + R() * 16), vy * 0.4 + dy * (22 + R() * 18), { life: (small && i === 0 ? 0.8 : 0.45) + i * 0.25 + R() * 0.15, blast: small && i === 0 ? 0 : size * 0.6, burn: !(small && i === 0), spin: 7 + R() * 5, pull: 40, shards: sh });
        });
        if (!small) fx.explode(cx + (R() - 0.5) * 8, cy + (R() - 0.5) * 6, size * 0.4, { delay: 0.14, shards: null });
        if (!small) fx.explode(cx + (R() - 0.5) * 10, cy + (R() - 0.5) * 8, size * 0.4, { delay: 0.3, shards: null });
        if (name === 'cryoLayer') {
          // (its load of ice spills out)
          const ice = splinterArt(look.k);
          for (let i = 0; i < Math.ceil(5 * fx.share); i++) fx.piece(ice[i % 2], cx + (i - 2) * 2.5, cy - 3, vx * 0.4 + (i - 2) * 18, -30 - R() * 30, { life: 0.5 + R() * 0.4, burn: false, blast: 0, spin: 6 + R() * 6, pull: 90 });
        }
        return;
      }
    }
    fx.explode(cx, cy, size, { vx: vx * 0.3, vy: vy * 0.3, shards: e.T.harmless ? SHARDS.steel : sh });
  }

  // A fresh background (the look was switched while playing: a test aid).
  rebuildBackground() {
    this.bg = new Background(this.rand, { ...this.level.background, floor: this.level.floor || 0 });
  }

  // Which of the new look's models draws this enemy (null: its usual
  // picture). Levels 1 to 3 are built so far.
  modelOf(e) {
    if (!isNew()) return null;
    const n = this.level.number;
    if (n === 2) {
      if (e.under) return null; // (a crawler tunnelling: its dirt mound)
      return (e.T.sprite && LEVEL_MODELS[2][e.T.sprite]) || null;
    }
    if (n === 3) {
      if (e.type === 'rimeGuard') return e.frozen ? 'rimeIced' : 'rimeGuard';
      return (e.T.sprite && LEVEL_MODELS[3][e.T.sprite]) || null;
    }
    if (n !== 1) return null;
    if (e.type === 'rockBig') return 'rockBig';
    if (e.type === 'rockSmall' || e.type === 'rockShard' || e.type === 'rockSpit') return 'rockSmall';
    return e.T.sprite && hasModel(e.T.sprite) ? e.T.sprite : null;
  }

  // Draws an enemy from its model: the right frame of its animation.
  drawModel(e, name, ctx, snap) {
    const A = art(name, look.k);
    let f;
    if (A.sets) {
      const set = A.sets[(e.variant || 0) % A.sets.length];
      const sp = 3 + ((e.variant || 0) % 3) * 1.6 + (e.w < 20 ? 3 : 0);
      f = set.get(Math.floor(e.t * sp + (e.seedFr ?? (e.seedFr = Math.random() * 24))) % set.length);
    } else if (name === 'drifter' || name === 'drifter_rust' || name === 'drifter_frost') f = A.frames.get(Math.floor(e.t * 16) % 8);
    else if (name === 'weaver') f = A.frames.get(((Math.floor(e.t * 11 + (e.phase || 0) * 2) % 10) + 10) % 10);
    else if (name === 'weaver_frost') {
      // (its mouth opens before it spits, by way of half open)
      const wide = e.charge ? 2 : 0;
      if (e.jaw !== wide) {
        if (e.jaw !== undefined) e.jawAt = this.time;
        e.jaw = wide;
      }
      const row = e.jawAt !== undefined && this.time - e.jawAt < 0.07 ? 1 : wide;
      f = A.frames.get(((Math.floor(e.t * 11 + (e.phase || 0) * 2) % 10) + 10) % 10 + row * 10);
    } else if (name === 'weaver_rust') f = A.frames.get(((Math.floor(e.t * 11 + (e.phase || 0) * 2) % 10) + 10) % 10 + (e.charge ? 10 : 0)); // (its jaw drops before it spits)
    else if (name === 'spinner_frost') f = A.frames.get(Math.floor(e.spin * 10) % 8);
    else if (name === 'seeker_frost') f = A.frames.get(Math.floor(e.t * 20) % 8);
    else if (name === 'sniper_frost') f = A.frames.get((Math.floor(e.t * (e.aimLine > 0 ? 26 : 9)) % 6) + (e.aimLine > 0 ? 6 : 0)); // (its drill races and its sight lights as it takes aim)
    else if (name === 'gunner_frost') {
      const bank = clamp(Math.round(-(e.dvy || 0) / 14), -1, 1) + 1;
      const kick = e.mode === 'hold' && e.shots > 0 && e.fireTimer > 0.72 ? 3 : 0;
      f = A.frames.get(bank * 6 + kick + (Math.floor(e.t * 18) % 3));
    } else if (name === 'rimeGuard') {
      const bank = clamp(Math.round(-(e.dvy || 0) / 14), -1, 1);
      const kick = e.burstLeft > 0 && e.burstLeft < 3 && e.burstGap > 0.06 ? 1 : 0; // (its guns kick back)
      f = A.frames.get((bank < 0 ? 2 : bank > 0 ? 4 : 0) + kick);
    }
    else if (name === 'rimeIced') {
      // (in its last second frozen, the ice and the ship flicker in turn)
      if (e.thaw < 1 && Math.floor(e.thaw * 12) % 2 === 0 && !(e.flash > 0)) {
        f = art('rimeGuard', look.k).frames.get(0);
        ctx.drawImage(f, snap(e.x + (e.w - f.width) / 2), snap(e.y + (e.h - f.height) / 2));
        meltwater(ctx, snap(e.x), snap(e.y) + e.h, this.time);
        return;
      }
      f = A.frames.get(clamp(Math.floor(RIME_SHELL - e.shell), 0, 3));
    } else if (name === 'cryoLayer') f = A.frames.get(e.dropped >= e.mines || e.dropTimer > 0.6 ? 1 : e.dropTimer > 0.42 ? 2 : 0); // (its claws: just let go, the next mine coming down, a mine held)
    else if (name === 'frostMine') f = A.frames.get((Math.floor(e.t * 5) % 4) + (e.fuse > 0 && Math.floor(e.fuse * 16) % 2 === 0 ? 4 : 0)); // (armed: it flashes, fast)
    else if (name === 'prism') f = A.frames.get(Math.floor(e.t * 7) % 8);
    else if (name === 'prismShard') f = A.frames.get((Math.floor(e.t * 14) % 4) + ((e.half ??= e.vy > 0 ? 4 : 0)));
    else if (name === 'spinner' || name === 'spinner_rust') f = A.frames.get(Math.floor(e.spin * 6.5) % 8);
    else if (name === 'seeker' || name === 'seeker_rust') f = A.frames.get(Math.floor(e.t * 20) % 6);
    else if (name === 'turret') {
      // Its lid shows exactly when it can be hurt: fully up whenever it's
      // open, swinging up only in the last moment of its warning blink,
      // and slammed shut the moment it's armoured again.
      e.lid = e.open ? 1 : e.mode === 'charge' && e.timer < TURRET_LIFT ? 0.95 * (1 - e.timer / TURRET_LIFT) : 0;
      f = A.frames.get(e.open ? 3 : Math.min(2, Math.floor(e.lid * 3)));
    } else if (name === 'skimmer') f = A.frames.get(clamp(Math.round(-(e.dvy || 0) / 25), -1, 1) + 1);
    else if (name === 'raider') f = A.frames.get(clamp(Math.round(-(e.dvy || 0) / 7), -1, 1) + 1);
    else if (name === 'crawler') f = A.frames.get(Math.floor(e.t * 9) % 6);
    else if (name === 'gunner' || name === 'gunner_rust') {
      const bank = clamp(Math.round(-(e.dvy || 0) / 9), -2, 2) + 2;
      const kick = e.mode === 'hold' && e.shots > 0 && e.fireTimer > 0.72 ? 5 : 0;
      f = A.frames.get(bank + kick);
    } else f = A.frames.get(0);
    if (!f) f = (A.frames || A.sets[0]).get(0); // (never without a picture)
    if (e.flash > 0) f = f.flash;
    const fx = this.fx;
    if ((name === 'sniper' || name === 'sniper_rust' || name === 'sniper_frost') && e.aimLine > 0) {
      // Its aim: a thin red beam of light along the shot's path, blinking.
      const on = Math.floor(e.aimLine * 20) % 2 === 0;
      const x0 = e.x;
      const y0 = e.y + e.h / 2;
      ctx.save();
      ctx.strokeStyle = on ? '#ff7a5a' : '#9e2f2f';
      ctx.lineWidth = on ? 1 : 0.75; // (at least as easy to see as today's 1-px line)
      ctx.lineCap = 'butt';
      ctx.setLineDash([2.5, 1.5]);
      ctx.beginPath();
      ctx.moveTo(x0 + Math.cos(e.aimAngle) * 4, y0 + Math.sin(e.aimAngle) * 4);
      ctx.lineTo(x0 + Math.cos(e.aimAngle) * 260, y0 + Math.sin(e.aimAngle) * 260);
      ctx.stroke();
      ctx.restore();
      fx.glow(x0, y0, 7, 'red', on ? 0.7 : 0.3);
    }
    const x = snap(e.x) - A.pad;
    const y = snap(e.y) - A.pad;
    if (e.flip) {
      ctx.save();
      ctx.translate(x + f.width, y);
      ctx.scale(-1, 1);
      ctx.drawImage(f, 0, 0);
      ctx.restore();
    } else ctx.drawImage(f, x, y);
    // Its engine's light, and (a cargo pod) the light in its window.
    const lamp = LAMPS[name];
    if (lamp) {
      // (lanterns, exhausts, the turret's core while it's open, a Prism's heart)
      const [where, r, color, power, dy] = lamp;
      if (where === 'heart') fx.glow(e.x + e.w / 2, e.y + e.h / 2, r, color, power);
      else if (where === 'core') {
        if (e.lid > 0.3) fx.glow(e.x + e.w / 2 + (e.flip ? 1 : -1), e.y + e.h * 0.55, r * e.lid, color, power);
      } else {
        const front = where === 'front' ? !e.flip : e.flip;
        fx.glow(front ? e.x - 1 : e.x + e.w + 1, e.y + e.h * dy, r, color, power + Math.random() * 0.1);
      }
    } else if (name === 'frostMine') {
      if (e.fuse > 0) fx.glow(e.x + e.w / 2, e.y + e.h / 2, 9, 'red', 0.7);
    } else if (name === 'rimeIced') {
      if (e.thaw < 1) meltwater(ctx, snap(e.x), snap(e.y) + e.h, this.time);
    } else if (name === 'spinner' || name === 'spinner_rust' || name === 'spinner_frost') {
      fx.glow(e.x + e.w / 2, e.y + e.h / 2, e.charge ? 11 : 6, e.charge ? 'amber' : name === 'spinner' ? 'red' : 'warm', e.charge && Math.floor(this.time * 16) % 2 ? 0.9 : 0.4);
    } else if (name === 'carrier') {
      const info = this.pickupInfo(e.drop);
      const on = Math.floor(e.t * 4) % 2;
      ctx.fillStyle = on ? info.light : info.color;
      ctx.fillRect(snap(e.x) + 4, snap(e.y) + 3.5, 5, 1.5);
      fx.glow(e.x + 6.5, e.y + 4.25, 7, 'amber', on ? 0.4 : 0.22);
    } else if (!A.sets && name !== 'weaver' && !RUST_NAMES.has(name) && !FROST_NAMES.has(name)) {
      const back = e.flip ? e.x - 1 : e.x + e.w + 1;
      fx.glow(back, e.y + e.h / 2, name === 'gunner' ? 8 : 6, 'red', 0.45 + Math.random() * 0.15);
    }
  }

  startBossDeath(e) {
    e.mode = 'dying';
    e.timer = 0;
    e.flash = 0;
    e.attack = null;
    this.enemyShots = [];
    this.markers = [];
    this.timers = [];
    this.darkenTo(0);
    stopMusic(2.5);
    // Everything else on screen breaks apart too (no points for those).
    for (const o of this.enemies) {
      if (o !== e && !o.dead) {
        o.dead = true;
        this.burst(o.x + o.w / 2, o.y + o.h / 2, 8, 50);
      }
    }
    sfx.roar();
  }

  finishBoss(e) {
    e.dead = true;
    this.boss = null;
    this.score += e.T.score;
    this.burst(e.x + e.w / 2, e.y + e.h / 2, 70, 130);
    this.popups.push({ x: e.x + e.w / 2, y: e.y + e.h / 2, text: '+' + e.T.score, t: 1.5 });
    this.shake = 7;
    this.flash = 0.2;
    sfx.explode(2);
    buzz([80, 40, 120]);
    // A few seconds later the level is cleared — as soon as you're alive
    // (if a leftover shot got you just after the boss died, it waits for
    // your respawn rather than never clearing).
    this.later(3, () => {
      this.clearPending = true;
    });
  }

  // After a level-clear screen: on to the next level with your score, lives
  // and special weapon. After the last level that exists so far, back to
  // level 1 for a fresh run.
  nextLevel() {
    this.startAt = 0;
    this.radio.newRun();
    if (this.levelIndex + 1 < LEVELS.length) {
      const carry = { score: this.score, lives: this.lives, weapon: this.weapons.kind, ammo: this.weapons.ammo };
      this.levelIndex++;
      this.reset(carry);
    } else {
      this.levelIndex = 0;
      this.reset();
    }
  }

  levelClear() {
    if (isNew()) forgetStamps(); // (the level's cards and lettering: what's still needed is painted again now, on a still screen)
    if (this.state !== 'playing') return;
    this.state = 'clear';
    this.stateTimer = 0;
    this.bonus = this.lives * LIFE_BONUS;
    this.score += this.bonus;
    this.player.invuln = 99;
    sfx.levelClear();
  }

  // Pictures about to be needed for the first time are drawn once, a speck
  // under the sky, two a frame: that hands them to the graphics chip now
  // rather than in the middle of an attack.
  handOver(ctx) {
    for (let i = 0; i < 2 && this.showFirst.length; i++) ctx.drawImage(this.showFirst.pop(), 0, 0, 0.25, 0.25);
  }
  readyPictures() {
    const T = ENEMY_TYPES[bossOf(this.level)];
    this.showFirst = isNew() && T.pictures ? T.pictures().concat(warmFx()).reverse() : [];
  }

  startWarning() {
    this.readyPictures();
    this.reachedBoss = true;
    this.warning = { t: 0 };
    sfx.warning();
    startMusic(ENEMY_TYPES[bossOf(this.level)].music);
  }

  // Something hit the player. The shield soaks it up if it's running;
  // otherwise health blocks are lost, and at zero a life is lost.
  hurtPlayer(amount, source = null) {
    const p = this.player;
    if (this.powerups.absorb()) {
      p.invuln = 0.35;
      this.burst(p.x + p.w / 2, p.y + p.h / 2, 10, 70, [PAL.bluePale, PAL.cream]);
      return;
    }
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.killPlayer(source);
      return;
    }
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    p.invuln = PLAYER.hurtInvuln;
    this.hurtFlash = 0.4;
    this.shake = Math.max(this.shake, 2 + amount);
    this.burst(cx, cy, 10, 70);
    this.gore.chunks(cx, cy, 4, GLASS, 60, false);
    buzz(HAPTIC.hurt);
    sfx.hurt();
    if (this.health === 1) {
      this.showToast('HULL CRITICAL', true);
      this.lowBeep = 0.6;
    }
  }

  killPlayer(source = null) {
    const p = this.player;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    if (isNew()) {
      // The new look: the ship breaks into its wings and hull, burning.
      this.fx.explode(cx, cy, 1.6, { shards: SHARDS.steel });
      wreckArt('player', look.k).forEach((part, i) => this.fx.piece(part, cx, cy, -20 + (i - 1) * 26, (i - 1) * 42 + (Math.random() - 0.5) * 20, { life: 0.6 + i * 0.2, blast: 0.5, spin: 9, pull: 30, shards: SHARDS.steel }));
    } else {
      this.burst(cx, cy, 36, 95);
      // A big explosion: cockpit glass and wreckage spinning away.
      this.blasts.blast(cx, cy, 1.6);
      this.gore.chunks(cx, cy, 10, GLASS, 90, false);
      this.gore.chunks(cx, cy, 14, METAL, 90, false);
      this.gore.piece(cx, cy, WING.rows, WING.colors, -30 + this.rand() * 20, -40, 5);
      this.gore.piece(cx, cy, WING.rows, WING.colors, 10 + this.rand() * 20, 35, -4);
    }
    const byBoss = source && (source.byBoss || (source.T && source.T.boss));
    // Only a boss that's on screen and alive gets to gloat.
    const bossTalks = byBoss && this.boss && this.boss.mode !== 'dying' && this.bossOnScreen();
    const lines = bossTalks ? this.boss.T.killLines : deathLines(this.level.number);
    this.quip = lines[Math.floor(this.rand() * lines.length)];
    this.shake = 5;
    buzz(HAPTIC.hurt);
    sfx.playerDie();
    this.lives--;
    this.health = 0;
    this.state = 'dying';
    this.stateTimer = 0;
    // A boss says its kill line in a speech bubble; anything else gets a
    // caption at the top of the screen.
    if (bossTalks) this.say(this.boss, this.quip);
    else if (this.lives > 0) this.showToast(this.quip, true);
  }

  respawn() {
    const p = this.player;
    p.x = -18;
    p.y = VIEW_H / 2 - p.h / 2;
    p.entering = 0.5;
    p.invuln = PLAYER.respawnInvuln;
    p.cooldown = 0;
    this.health = PLAYER.health;
    this.enemyShots = [];
    this.state = 'playing';
  }

  // (low: not drawn in the new look, where something better shows instead;
  // they're still thrown, so the dice fall the same in both looks)
  burst(x, y, n, speed, colors = SPARK_COLORS, low = false) {
    for (let i = 0; i < n; i++) {
      const a = this.rand() * Math.PI * 2;
      const v = speed * (0.25 + this.rand() * 0.75);
      const life = 0.3 + this.rand() * 0.45;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life,
        max: life,
        color: colors[Math.floor(this.rand() * colors.length)],
        size: this.rand() < 0.3 ? 2 : 1,
        low,
      });
    }
  }

  // ---- drawing (in game pixels) ----
  draw(ctx, snap) {
    // The new look's pictures are painted a few a frame, ahead of need
    // (more in the quiet moment as a level starts).
    // (Rust Moon's enemies can't turn up once its boss is on its way: none
    // of theirs are painted then, only the supply pod's)
    if (isNew() && (this.level.number === 2 || this.level.number === 3)) {
      const boss = this.reachedBoss || this.startAt === 'boss';
      const n = this.level.number;
      warm(look.k, this.time < 1.8 ? 9 : 2.5, boss ? (n === 3 ? 'boss3' : 'boss') : n);
    }
    if (this.showFirst.length) this.handOver(ctx);
    if ((isNew() || this.level.number === 3) && this.state === 'clear' && this.stateTimer > 0.6) paintAhead(this.level.number + 1, look.k); // (the next level's pictures, while there's time)
    if (isNew() && this.level.number === 1) {
      // Rockjaw's big pictures are painted a slice at a time: once the
      // enemies' pictures are done, or sooner once his warning has started.
      // Quickly (and before anything else) only while the stage he's in, or
      // about to reach, isn't painted yet; otherwise only in frames with
      // time to spare (a phone already struggling keeps every millisecond
      // for the fight: painting regardless slowed a slow phone's fight).
      const near = this.boss || this.reachedBoss;
      const stage = this.boss && this.boss.phase ? Math.min(2, this.boss.phase - 1) : 0;
      const behind = near && (!rockjawReady(look.k, stage) || (this.boss && this.boss.hp < this.boss.maxHp * (0.9 - stage * 0.33) && stage < 2 && !rockjawReady(look.k, stage + 1)));
      const left = behind ? 1 : warm(look.k, this.time < 1.8 ? 9 : 2.5);
      const spare = this.fx.pace < 24;
      if ((!left || near) && (behind || spare)) paintRockjaw(look.k, behind ? 6 : 2.5);
    }
    ctx.save();
    if (this.shake > 0) {
      const sx = snap(this.shakeX || 0);
      const sy = snap(this.shakeY || 0);
      this.bg.edges(ctx, sx, sy);
      ctx.translate(sx, sy);
    }
    this.bg.draw(ctx, snap);
    this.terrain.draw(ctx, snap);
    this.gore.drawBack(ctx, snap);
    if (this.darken > 0.01) {
      ctx.fillStyle = `rgba(5, 6, 12, ${this.darken})`;
      ctx.fillRect(-10, -10, VIEW_W + 20, VIEW_H + 20);
    }

    // Speech bubbles go under pickups, enemies, rocks and bullets, so a
    // bubble can never hide anything that matters.
    this.radio.draw(ctx);
    this.speech.draw(ctx, snap, this.voicePointOf);

    for (const pk of this.pickups) {
      const blink = !pk.magnet && pk.x < 40 && Math.floor(pk.t * 8) % 2 === 0;
      const lit = Math.floor(pk.t * 4) % 2 === 0;
      const kind = this.resolvePickup(pk.kind);
      const G = isNew() && gearArt(look.k);
      if (G && (G.orb[kind] || G.capsule[kind])) {
        // (the new look: a glass orb or a metal capsule, glowing its colour)
        ctx.drawImage((G.orb[kind] || G.capsule[kind])[lit ? 1 : 0], snap(pk.x), snap(pk.y));
        this.fx.glow(pk.x + 4.5, pk.y + 4.5, lit ? 11 : 9, ORB_LIGHT[kind] || CAP_LIGHT[kind], lit ? 0.5 : 0.32);
      } else if (POWERUPS[kind]) drawOrb(ctx, kind, snap(pk.x), snap(pk.y), lit);
      else drawCapsule(ctx, kind, snap(pk.x), snap(pk.y), lit);
      if (blink) {
        ctx.fillStyle = PAL.cream;
        ctx.fillRect(snap(pk.x) + 3, snap(pk.y) - 1.5, 3, FINE);
      }
    }

    for (const e of this.enemies) {
      const spr = e.T.sprite ? SPRITES[this.spriteName(e.T.sprite) + (e.flash > 0 ? 'Flash' : '')] : null;
      const model = this.modelOf(e);
      if (model) this.drawModel(e, model, ctx, snap);
      else if (e.type === 'mortarShell' && isNew() && this.level.number === 2) {
        // (the new look on Rust Moon: a finned iron bomb, a dashed ring)
        drawMortarRing(ctx, Math.round(e.tx), Math.round(e.ty), Math.max(0, SHELL_TIME - e.t) / SHELL_TIME, e.t);
        drawRustShell(ctx, e, look.k, snap);
      } else if (e.T.draw) e.T.draw(e, ctx, snap, this, spr);
      else if (e.flip) {
        ctx.save();
        ctx.translate(snap(e.x) + e.w, snap(e.y));
        ctx.scale(-1, 1);
        ctx.drawImage(spr, 0, 0);
        ctx.restore();
      } else ctx.drawImage(spr, snap(e.x), snap(e.y));
      const glints = model && this.level.number === 1 && bulletArt(look.k).glint[e.T.sprite];
      const flashKey = model && this.level.number === 2 && (e.T.sprite === 'crawler' ? 'crawler' : RUST_KEY[e.T.sprite]);
      const powder = flashKey && bulletArt(look.k).rustGlint[flashKey];
      const sparks = e.charge && model && this.level.number === 3 && frostBullets(look.k).sparks[e.T.sprite];
      if (sparks) {
        // (the new look on Frostring) Grinding sparks spraying off its tool in
        // its bullet's colour (the grub drools), blinking as fast as the old
        // blink (the saw disc's at its hub, where its burst comes from).
        const m = model === 'spinner_frost' ? { x: e.x + e.w / 2, y: e.y + e.h / 2 } : { x: e.flip ? e.x + e.w + 1 : e.x - 1, y: e.y + e.h / 2 };
        const on = Math.floor(this.time * 20) % 2 === 0;
        const f = sparks[on ? 1 + (Math.floor(this.time * 10) % 2) : 0];
        ctx.drawImage(f, snap(m.x - f.width / 2), snap(m.y - f.height / 2));
        this.fx.glow(m.x, m.y, on ? 9 : 6, FROST_LIGHT[e.T.sprite], on ? 0.7 : 0.35);
      } else if (e.charge && powder) {
        // (the new look on Rust Moon) A ragged powder flash with puffs of
        // smoke at its gun, in its bullet's colour, blinking as fast as the
        // old blink (the windmill's at its hub, where its burst comes from).
        const mz = e.T.muzzle && e.T.muzzle(e);
        const m = model === 'spinner_rust' ? { x: e.x + e.w / 2, y: e.y + e.h / 2 } : mz ? { x: mz.x + 1, y: mz.y + 1 } : { x: e.flip ? e.x + e.w + 1 : e.x - 1, y: e.y + e.h / 2 };
        const on = Math.floor(this.time * 20) % 2 === 0;
        const f = powder[on ? 1 + (Math.floor(this.time * 10) % 2) : 0];
        ctx.drawImage(f, snap(m.x - f.width / 2), snap(m.y - f.height / 2));
        this.fx.glow(m.x, m.y, on ? 9 : 6, RUST_LIGHT[flashKey] || 'warm', on ? 0.7 : 0.35);
      } else if (e.charge && glints) {
        // (the new look) A star of light at its gun in its bullet's colour,
        // growing and blinking as fast as the old blink.
        const m = e.T.sprite === 'spinner' ? { x: e.x + e.w / 2, y: e.y + e.h / 2 } : { x: e.flip ? e.x + e.w + 1 : e.x - 1, y: e.y + e.h / 2 };
        const on = Math.floor(this.time * 20) % 2 === 0;
        const f = glints[on ? 1 + (Math.floor(this.time * 10) % 2) : 0];
        ctx.drawImage(f, snap(m.x - f.width / 2), snap(m.y - f.height / 2));
        this.fx.glow(m.x, m.y, on ? 9 : 6, BULLET_LIGHT[e.T.sprite], on ? 0.7 : 0.35);
      } else if (e.charge && !(e.T.ownBlink && isNew()) && model !== 'frostMine' && Math.floor(this.time * 20) % 2 === 0) {
        // Blinking muzzle: a warning that this enemy is about to fire.
        // (An enemy whose gun isn't at its front-middle says where it is.)
        const m = model === 'spinner_rust' || model === 'spinner_frost' ? { x: e.x + e.w / 2 - 1, y: e.y + e.h / 2 - 1 } : e.T.muzzle ? e.T.muzzle(e) : { x: e.flip ? e.x + e.w : e.x - 2, y: e.y + e.h / 2 - 1 }; // (the windmill and the saw disc fire from their hubs)
        ctx.fillStyle = PAL.amberLight;
        ctx.fillRect(snap(m.x) + FINE, snap(m.y), 1, 2);
        ctx.fillRect(snap(m.x), snap(m.y) + FINE, 2, 1);
      }
    }

    // Explosions sit under bullets and the player, so they never hide a shot.
    this.blasts.draw(ctx, snap);
    const fresh = isNew();
    if (fresh) this.fx.draw(ctx, snap);

    for (const s of this.enemyShots) {
      const x = snap(s.x);
      const y = snap(s.y);
      const own = fresh && this.level.number === 1 && s.kind !== 'gravel' && BULLET_LIGHT[s.from];
      const rust = fresh && this.level.number === 2 && s.kind !== 'gravel' && RUST_KEY[s.from] && RUST_LIGHT[RUST_KEY[s.from]];
      const frost = fresh && this.level.number === 3 && FROST_LIGHT[s.from];
      // (the Iron Wolves' carry a thin halo of their own: it's daylight there)
      if (fresh && !WOLF_SHOT_KINDS.has(s.kind)) this.fx.glow(s.x, s.y, s.dmg > 1 ? 9 : 6, own || rust || frost || (s.kind === 'gravel' ? 'warm' : s.kind === 'icicle' ? 'cool' : 'red'), s.kind === 'gravel' ? 0.22 : own || rust || frost ? 0.42 : 0.5);
      // (the new look's levels 1 to 3: each enemy's own bullet)
      if (own && drawBullet(ctx, s, look.k, snap)) continue;
      if (rust && drawRustBullet(ctx, s, look.k, snap)) continue;
      if (frost && drawFrostBullet(ctx, s, look.k, snap)) continue;
      if (fresh && this.level.number === 2 && drawCrawlerShot(ctx, s, this, snap)) continue; // (the Siege Crawler's shells, its drones' bolts)
      // Shots are drawn in half-pixel steps (double detail).
      if (s.draw) {
        // (a boss's own kind of shot draws itself: Frostbreaker's drill shell)
        s.draw(ctx, s, snap);
        continue;
      }
      if (WOLF_SHOT_KINDS.has(s.kind)) {
        // The Iron Wolves' bullets: a different shape and colour each.
        drawWolfShot(ctx, s, snap);
        continue;
      }
      if (s.kind === 'gravel') {
        // A chip of rock (the new look: a tumbling stone, lit like the rest).
        if (fresh) {
          const sets = art('gravel', look.k).sets;
          const set = sets[s.chip ?? (s.chip = Math.floor(Math.random() * sets.length))];
          ctx.drawImage(set.get(Math.floor(s.t * 14) % set.length), x - 3, y - 3);
        } else ctx.drawImage(SHOT_ART.gravel, x - 2, y - 2);
        continue;
      }
      if (s.kind === 'shell') {
        // Heavy cannon shell: a fat round with a smoky trail.
        const sp = Math.hypot(s.vx, s.vy) || 1;
        const dx = s.vx / sp;
        const dy = s.vy / sp;
        for (let i = 12; i >= 1; i--) {
          ctx.fillStyle = i > 6 ? '#4d3f45' : PAL.redDark;
          const sz = i > 8 ? FINE * 2 : FINE * 3;
          ctx.fillRect(snapFine(s.x - dx * i) - sz / 2, snapFine(s.y - dy * i) - sz / 2, sz, sz);
        }
        ctx.drawImage(SHOT_ART.shell[Math.floor(s.t * 12) % 2 ? 0 : 1], x - 3, y - 3);
        continue;
      }
      if (s.kind === 'icicle' && fresh) {
        drawSpear(ctx, s, snap); // (the Glacier Warden's, in the new look)
        continue;
      }
      if (s.kind === 'icicle') {
        // A shard of ice: a dark-edged pale spike pointing the way it flies
        // (dark edges so it shows on ice as well as on space), tapering to
        // its tail. Its head is centred where it hurts and covers the
        // 3-pixel square that does.
        const sp = Math.hypot(s.vx, s.vy) || 1;
        const dx = s.vx / sp;
        const dy = s.vy / sp;
        for (let i = 6; i >= 0; i--) {
          const sz = i === 0 ? 3 : snapFine(2.5 - i * 0.2);
          ctx.fillStyle = PAL.ink;
          ctx.fillRect(snapFine(s.x - dx * i * 0.75) - sz / 2, snapFine(s.y - dy * i * 0.75) - sz / 2, sz, sz);
        }
        for (let i = 6; i >= 0; i--) {
          const sz = i === 0 ? 2 : i < 2 ? 1 : FINE;
          ctx.fillStyle = i === 0 ? ICE_COLORS[4] : i < 3 ? ICE_COLORS[3] : ICE_COLORS[2];
          ctx.fillRect(snapFine(s.x - dx * i * 0.75) - sz / 2, snapFine(s.y - dy * i * 0.75) - sz / 2, sz, sz);
        }
        continue;
      }
      if (s.kind === 'fast') {
        // Sniper round: a short streak with a tapering trail along its path
        // (its head covers the 3-pixel square that hurts).
        const sp = Math.hypot(s.vx, s.vy) || 1;
        const dx = s.vx / sp;
        const dy = s.vy / sp;
        for (let i = 9; i >= 0; i--) {
          ctx.fillStyle = i < 2 ? PAL.cream : i < 5 ? PAL.redSoft : PAL.redDark;
          const sz = i < 2 ? 3 : i < 5 ? 2 : i < 8 ? 1.5 : 1;
          ctx.fillRect(snapFine(s.x - dx * i * 0.75) - sz / 2, snapFine(s.y - dy * i * 0.75) - sz / 2, sz, sz);
        }
        continue;
      }
      // An ordinary round: a red ball with a blinking hot core.
      ctx.drawImage(SHOT_ART.orb[Math.floor(s.t * 12) % 2 ? 0 : 1], x - 2, y - 2);
    }

    this.weapons.draw(ctx, snap);
    this.drawPlayer(ctx, snap);
    this.powerups.draw(ctx, snap);

    const boltAt = fresh && this.bullets.length ? crispOf(ctx) : null;
    for (const b of this.bullets) {
      const x = snap(b.x);
      const y = snap(b.y);
      if (fresh) {
        // (one picture: dozens fly at once)
        stamp(ctx, boltAt, 'bolt', x - 5, y, 11.5, 2, paintBolt);
        this.fx.glow(b.x + 4, b.y + 1, 7, 'amber', 0.5);
        continue;
      }
      // A bolt: a thin amber tail into a rounded cream head.
      ctx.fillStyle = PAL.amberSoft;
      ctx.fillRect(x, y + FINE, 4, 1);
      ctx.fillStyle = PAL.amber;
      ctx.fillRect(x + 2.5, y + FINE, 1.5, 1);
      ctx.fillStyle = PAL.cream;
      ctx.fillRect(x + 3.5, y, 3, 2);
      ctx.fillRect(x + 6.5, y + FINE, FINE, 1);
    }

    const newLook = isNew();
    for (const q of this.particles) {
      if (q.low && newLook) continue;
      ctx.globalAlpha = Math.min(1, (q.life / q.max) * 1.6);
      ctx.fillStyle = q.color;
      // Sparks are half the size they used to be (double detail).
      ctx.fillRect(snap(q.x), snap(q.y), q.size * FINE, q.size * FINE);
    }
    ctx.globalAlpha = 1;
    this.gore.draw(ctx, snap);
    if (fresh) {
      this.bg.drawFront(ctx, snap);
      // (the warning markers' red light, lit this frame with the tag)
      for (const m of this.markers) {
        if (Math.floor(m.t * 10) % 2 === 0) this.fx.glow(m.x + 0.5, clamp(m.y + 3.5, 6, VIEW_H - 6), 14, 'red', 0.55);
      }
      this.fx.drawLights(ctx);
    }

    for (const m of this.markers) {
      if (Math.floor(m.t * 10) % 2) continue;
      if (fresh) {
        // (the new look) A glowing red tag, centred where the old one was,
        // and an arrow the way the danger will go: down for something
        // falling, up for something rising, into the screen for an ambush
        // from behind.
        const M = bulletArt(look.k).marker;
        const cx = m.x + 0.5;
        const cy = clamp(m.y + 3.5, 6, VIEW_H - 6); // (the whole tag on screen)
        ctx.drawImage(M.tag, snap(cx - 6), snap(cy - 6));
        const arrow = m.dir === 'left' ? [M.right, 9, 0] : m.dir === 'up' ? [M.up, 0, -8.5] : m.dir === 'right' ? [M.left, -9, 0] : [M.down, 0, 8.5];
        const [a, ax, ay] = arrow;
        // (kept on screen: a tag at the top edge points down into it)
        const px = Math.min(VIEW_W - 3, Math.max(3, cx + ax));
        const py = Math.min(VIEW_H - 3, Math.max(3, cy + ay));
        ctx.drawImage(a, snap(px - 3), snap(py - 3));
        continue;
      }
      const x = Math.round(m.x);
      const y = Math.round(m.y);
      // A red tag with rounded corners and a thin ink edge.
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(x - 2.5, y - 1, 6, 9);
      ctx.fillRect(x - 3, y - FINE, 7, 8);
      ctx.fillStyle = PAL.red;
      ctx.fillRect(x - 2, y - FINE, 5, 8);
      ctx.fillRect(x - 2.5, y, 6, 7);
      drawText(ctx, '!', x - 2, y + 1, PAL.cream);
    }

    for (const pp of this.popups) {
      if (isNew()) drawPopup(ctx, pp.text, snap(pp.x), snap(Math.max(14, pp.y)), (pp.life ?? pp.t) - pp.t, pp.life ?? pp.t); // (kept below the score bar)
      else drawTextCentered(ctx, pp.text, snap(pp.x), snap(pp.y), PAL.amberLight);
    }
    ctx.restore();

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(242, 207, 138, ${this.flash * 1.5})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    this.gore.drawLens(ctx);

    if (this.hurtFlash > 0) {
      // Red flash around the screen edges when you take a hit.
      const a = Math.min(0.75, this.hurtFlash * 2);
      ctx.fillStyle = `rgba(158, 47, 47, ${a})`;
      ctx.fillRect(0, 0, VIEW_W, 5);
      ctx.fillRect(0, VIEW_H - 5, VIEW_W, 5);
      ctx.fillRect(0, 5, 5, VIEW_H - 10);
      ctx.fillRect(VIEW_W - 5, 5, 5, VIEW_H - 10);
      ctx.fillStyle = `rgba(158, 47, 47, ${a * 0.5})`;
      ctx.fillRect(5, 5, VIEW_W - 10, 3);
      ctx.fillRect(5, VIEW_H - 8, VIEW_W - 10, 3);
    }

    this.drawHud(ctx);
  }

  drawPlayer(ctx, snap) {
    const p = this.player;
    if (this.state !== 'playing' && this.state !== 'clear') return;
    // Blink while invulnerable (the new look keeps a ghost of the ship in
    // the "off" blinks, with a shimmer of light: still plainly blinking).
    const off = this.state === 'playing' && p.invuln > 0 && p.entering <= 0 && Math.floor(p.invuln * 12) % 2 === 0;
    if (off && !isNew()) return;
    // Engine flame flickers, longer when pushing forward.
    const len = 2 + (p.moveX > 0 ? 3 : p.moveX < 0 ? 0 : 1) + (Math.floor(this.time * 30) % 2);
    if (isNew()) {
      // The new look: the ship (the Corsair) banks as it climbs and dives,
      // and each of its two engines, under the bends of its wings, throws
      // a flame and light.
      const A = art('player', look.k);
      const i = clamp(Math.round(3 + p.bank * 3), 0, 6);
      const f = A.frames.get(i);
      const x = snap(p.x);
      const y = snap(p.y);
      const fxs = this.shipFx(p, i, len);
      const L = (len * 1.3 + Math.random() * 1.0) * fxs.flame;
      if (p.entering > 0) {
        // a streak of light along the path it flies back in on
        const q = Math.min(1, p.entering / 0.4);
        const sy = y + 5.5;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const [h, c, a] of [[3.4, '#3a5a94', 0.35], [1.8, '#8fb4e8', 0.55], [0.7, '#f6faff', 0.85]]) {
          ctx.globalAlpha = a * q;
          ctx.fillStyle = c;
          ctx.fillRect(0, sy - h / 2, Math.max(0, x + 4), h);
        }
        ctx.restore();
      }
      if (off) ctx.globalAlpha = 0.3;
      for (const [ex, ey] of playerEngines(i)) {
        for (const [w, h, c] of [[L, 1.9, '#c8553f'], [L * 0.8, 1.45, '#f2864e'], [L * 0.58, 1.0, '#ffcf8a'], [L * 0.3, 0.6, '#fff6e0']]) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(x + ex + 0.5, y + ey - h / 2);
          ctx.lineTo(x + ex + 0.5, y + ey + h / 2);
          ctx.lineTo(x + ex + 0.5 - w, y + ey);
          ctx.fill();
        }
        this.fx.glow(p.x + ex - 1, p.y + ey, 6 + len * 0.8, 'warm', off ? 0.14 : 0.45);
      }
      ctx.drawImage(f, x - A.pad, y - A.pad);
      if (fxs.fire) this.drawWingFire(ctx, x + fxs.fire[0], y + fxs.fire[1], off ? 0.3 : 1);
      ctx.globalAlpha = 1;
      if (p.invuln > 0 && this.state === 'playing') this.fx.glow(p.x + 9, p.y + 5.5, 14, 'cool', 0.09 + 0.05 * Math.sin(this.time * 14)); // (a soft shimmer, never a glare over the ship)
      return;
    }
    drawShip(ctx, snap(p.x), snap(p.y), len);
  }

  // The new look's effects round your ship, from what's happening to it:
  // a streak of light as it flies back in, a flash as it arrives; smoke
  // from its near engine at 2 health blocks or fewer, and on the last one
  // sparks, a stuttering flame and a fire on the near wing. (All drawing:
  // its own dice, Math.random, never the game's.) Returns how long the
  // flames are (1 = as normal) and where the wing fire is.
  shipFx(p, i, len) {
    const fx = this.fx;
    const now = this.time;
    const dt = Math.min(0.05, Math.max(0, now - (this.shipFxT ?? now)));
    this.shipFxT = now;
    const out = { flame: 1, fire: null };
    const [ex, ey] = playerEngines(i)[1]; // the near engine
    if (p.entering > 0) {
      out.flame = 1.8;
      // (the streak itself is drawn with the ship; its light here)
      const q = p.entering / 0.5;
      fx.glow(p.x + 4, p.y + ey, 14, 'cool', 0.5 * q);
      this.shipWasEntering = true;
    } else if (this.shipWasEntering) {
      this.shipWasEntering = false;
      fx.flash(p.x + 9, p.y + 5.5, 22, 'cool', 0.7, 0.25);
      fx.shock(p.x + 9, p.y + 5.5, 16, 0.35);
    }
    if (this.state !== 'playing' || this.health > 2) return out;
    const last = this.health <= 1;
    const rnd = Math.random;
    // smoke from the near engine
    if (rnd() < dt * (last ? 40 : 24)) fx.smoke(p.x + ex - 1, p.y + ey, -24 - rnd() * 14, -6 + rnd() * 4, 1.0 + rnd() * 0.8, last && rnd() < 0.5 ? 0.06 : 0);
    if (!last) return out;
    if (rnd() < dt * 9) fx.spark(p.x + ex + 1, p.y + ey, -40 - rnd() * 50, -30 + rnd() * 60, 0.25 + rnd() * 0.2);
    if (rnd() < 0.22) out.flame = 0.35; // a stuttering engine
    out.fire = playerAt(i, [-4.6, -1.0, 6.4]);
    return out;
  }

  // A small fire flickering on your damaged wing (new look).
  drawWingFire(ctx, x, y, a = 1) {
    const t = this.time;
    for (const [h, w, c] of [[4.4, 2.8, '#c8553f'], [3.1, 1.9, '#f2864e'], [1.8, 1.1, '#ffcf8a']]) {
      const k = 0.75 + 0.25 * Math.sin(t * 31 + h * 3) + Math.random() * 0.15;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x + w / 2, y);
      ctx.lineTo(x - w * 0.4, y - h * k);
      ctx.closePath();
      ctx.fill();
    }
    this.fx.glow(x, y - 1.5, 7, 'warm', 0.5 * a);
  }

  // The new look's score bar: a lost health cell flashes and breaks; the
  // boss bar's pale strip (the damage just done) waits a moment, then eases
  // down to the health left.
  updateHud(dt) {
    const h = this.hud;
    if (!h) return;
    if (this.health < h.health) for (let i = Math.max(0, this.health); i < h.health; i++) h.lost[i] = this.time;
    h.health = this.health;
    const b = this.boss;
    const frac = b ? Math.max(0, b.hp) / b.maxHp : 1;
    if (frac > h.trail) h.trail = frac;
    if (b && b.flash > 0) h.hold = 0.45;
    if ((h.hold -= dt) <= 0) h.trail = Math.max(frac, h.trail - dt * 0.35);
  }

  drawHudNew(ctx) {
    const k = look.k;
    const pw = this.powerups;
    const powerups = [];
    for (const kind of ['shield', 'spread', 'rapid', 'wingman']) {
      const t = pw.timers[kind] || 0;
      if (t <= 0) continue;
      powerups.push({ kind, frac: t / POWERUPS[kind].dur, blink: t < 2 && Math.floor(this.time * 8) % 2 === 0, hits: kind === 'shield' ? pw.shieldHits : 0 });
    }
    drawScoreBar(ctx, { k, score: this.score, health: this.health, max: PLAYER.health, lives: this.lives, time: this.time, lost: this.hud.lost, powerups });
    const W = this.weapons;
    if (this.state !== 'clear') drawSpecialSlot(ctx, { k, kind: W.kind, ammo: W.ammo, max: W.kind ? SPECIALS[W.kind].max : 0, time: this.time });
    const boss = this.boss;
    if (boss && this.bossOnScreen()) drawBossBar(ctx, { name: boss.T.name, frac: Math.max(0, boss.hp) / boss.maxHp, trail: this.hud.trail, flash: boss.flash > 0, time: this.time, notches: boss.stagesAt });
    if (this.toast) drawToast(ctx, this.toast.text, 1.4 - this.toast.t, 1.4, this.toast.bad, this.radio.bottom);
    if (this.banner) drawBanner(ctx, this.level.number, this.level.name, this.banner.t);
    if (this.warning) drawWarning(ctx, ENEMY_TYPES[bossOf(this.level)].name, this.warning.t, this.time);
    if (this.title) drawTitleCard(ctx, this.title.T.name, this.title.T.title, this.title.t, TITLE_TIME);
    if (this.state === 'clear') drawClear(ctx, { t: this.stateTimer, name: this.level.name, lives: this.lives, bonusEach: LIFE_BONUS, bonus: this.bonus, score: this.score, next: this.nextLine(), time: this.time });
  }

  // The level-clear screen's line about what comes next (long level names
  // drop the "LEVEL n" part so the line still fits).
  nextLine() {
    const next = LEVELS[this.levelIndex + 1];
    let line = this.practice ? 'PRACTICE COMPLETE' : next ? 'NEXT  LEVEL ' + next.number + '  ' + next.name : 'MORE LEVELS COMING SOON';
    if (next && textWidth(line) > (isNew() ? 148 : VIEW_W - 8)) line = 'NEXT  ' + next.name; // (inside its panel in the new look)
    if (next && textWidth(line) > VIEW_W - 8) line = next.name;
    return line;
  }

  drawHud(ctx) {
    if (isNew()) return this.drawHudNew(ctx);
    const score = String(this.score).padStart(6, '0');
    drawText(ctx, score, 3.5, 2.5, PAL.ink); // a half-pixel shadow
    drawText(ctx, score, 3, 2, PAL.cream);

    // Health: 5 blocks next to the score. Amber when healthy, red when low,
    // and the last one blinks.
    const hx = 42;
    const low = this.health <= 2;
    for (let i = 0; i < PLAYER.health; i++) {
      const x = hx + i * 6;
      // A small rounded block with a thin ink edge, lit along the top.
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(x - FINE, 2 - FINE, 6, 6);
      const full = i < this.health;
      const blinkOff = this.health === 1 && Math.floor(this.time * 6) % 2 === 0;
      ctx.fillStyle = !full ? '#232c4a' : blinkOff ? PAL.redDark : low ? PAL.red : PAL.amber;
      ctx.fillRect(x, 2, 5, 5);
      if (full && !low) {
        ctx.fillStyle = PAL.amberLight;
        ctx.fillRect(x, 2, 5, FINE);
        ctx.fillStyle = PAL.amberDark;
        ctx.fillRect(x, 6.5, 5, FINE);
      }
    }
    this.powerups.drawHud(ctx, hx + PLAYER.health * 6 + 5);

    const icon = SPRITES.lifeIcon;
    for (let i = 0; i < Math.max(0, this.lives); i++) {
      ctx.drawImage(icon, VIEW_W - 4 - (i + 1) * (icon.width + 3), 2);
    }

    if (this.state !== 'clear') this.weapons.drawHud(ctx);

    // Boss health bar along the bottom.
    const boss = this.boss;
    if (boss && this.bossOnScreen()) {
      const w = 90;
      const x = Math.round(VIEW_W / 2 - w / 2);
      const y = VIEW_H - 8;
      drawTextCentered(ctx, boss.T.name, VIEW_W / 2, y - 7, PAL.amberLight);
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(x - 1, y - 1, w + 2, 6);
      ctx.fillStyle = PAL.redDark;
      ctx.fillRect(x, y, w, 4);
      ctx.fillStyle = boss.flash > 0 ? PAL.cream : PAL.red;
      ctx.fillRect(x, y, Math.round((w * Math.max(0, boss.hp)) / boss.maxHp), 4);
      ctx.fillStyle = PAL.redSoft;
      ctx.fillRect(x, y, Math.round((w * Math.max(0, boss.hp)) / boss.maxHp), 1);
    }

    if (this.toast) {
      const w = textWidth(this.toast.text) + 8;
      ctx.fillStyle = 'rgba(14, 18, 34, 0.8)';
      ctx.fillRect(Math.round(VIEW_W / 2 - w / 2), 14, w, 11);
      drawTextCentered(ctx, this.toast.text, VIEW_W / 2, 17, PAL.amberLight);
    }

    if (this.banner) {
      const t = this.banner.t;
      if (t > 0.4 && t < 3.4 && (t > 0.8 || Math.floor(t * 10) % 2 === 0)) {
        drawTextCentered(ctx, 'LEVEL ' + this.level.number, VIEW_W / 2 + 1, 51, PAL.redDark, 2);
        drawTextCentered(ctx, 'LEVEL ' + this.level.number, VIEW_W / 2, 50, PAL.amber, 2);
        drawTextCentered(ctx, this.level.name, VIEW_W / 2, 66, PAL.cream);
      }
    }

    if (this.warning) {
      const on = Math.floor(this.warning.t * 4) % 2 === 0;
      ctx.fillStyle = 'rgba(122, 58, 54, 0.55)';
      ctx.fillRect(0, 52, VIEW_W, 30);
      ctx.fillStyle = PAL.red;
      for (let x = (Math.floor(this.time * 40) % 8) - 8; x < VIEW_W; x += 8) {
        ctx.fillRect(x, 52, 4, 2);
        ctx.fillRect(x + 4, 80, 4, 2);
      }
      if (on) drawTextCentered(ctx, 'WARNING', VIEW_W / 2, 57, PAL.amberLight, 2);
      drawTextCentered(ctx, ENEMY_TYPES[bossOf(this.level)].name + ' APPROACHES', VIEW_W / 2, 71, PAL.cream);
    }

    if (this.title) {
      // Boss title card.
      const t = this.title.t;
      const T = this.title.T;
      // Big letters, or a size smaller if the name wouldn't fit.
      const px = textWidth(T.name, 3) <= VIEW_W - 12 ? 3 : 2;
      const cx = Math.round(Math.max(VIEW_W * 0.4, textWidth(T.name, px) / 2 + 6));
      if (t > 0.3 || Math.floor(t * 20) % 2 === 0) {
        drawTextCentered(ctx, T.name, cx + 2, 34, PAL.ink, px);
        drawTextCentered(ctx, T.name, cx + 1, 33, PAL.redDark, px);
        drawTextCentered(ctx, T.name, cx, 32, PAL.amber, px);
        if (t > 0.6) drawTextCentered(ctx, T.title, cx, 54, PAL.cream);
      }
    }

    if (this.state === 'clear') {
      const t = this.stateTimer;
      const k = Math.min(1, t * 1.5);
      ctx.fillStyle = `rgba(11, 15, 28, ${0.5 * k})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      drawTextCentered(ctx, 'LEVEL CLEAR', VIEW_W / 2 + 1, 31, PAL.redDark, 2);
      drawTextCentered(ctx, 'LEVEL CLEAR', VIEW_W / 2, 30, PAL.amber, 2);
      drawTextCentered(ctx, this.level.name, VIEW_W / 2, 46, PAL.cream);
      if (t > 0.8) {
        drawTextCentered(ctx, `LIVES BONUS ${this.lives} X ${LIFE_BONUS}`, VIEW_W / 2, 64, PAL.bluePale);
      }
      if (t > 1.4) drawTextCentered(ctx, 'SCORE ' + score, VIEW_W / 2, 76, PAL.amberLight);
      if (t > 2) drawTextCentered(ctx, this.nextLine(), VIEW_W / 2, 96, PAL.textDim);
      if (t > 3 && Math.floor(this.time * 2.5) % 2 === 0) {
        drawTextCentered(ctx, 'TAP TO CONTINUE', VIEW_W / 2, 112, PAL.amberLight);
      }
    }
  }
}

// Your ship with its engine flame (len: how long the flame is, 2..6), its
// top-left at (x, y).
function drawShip(ctx, x, y, len) {
  // A tapered flame in half-pixel rows: longest in the middle, with a
  // bright core and a white-hot spot at the nozzle.
  // (Rows meet on whole screen pixels, so no seams show between them.)
  const m = crispOf(ctx);
  for (let r = 0; r < 6; r++) {
    const k = 1 - Math.abs(r + 0.5 - 3) / 3.2;
    const L = snapFine(len * (0.45 + 0.55 * k));
    const ry = y + 4 + r * FINE;
    ctx.fillStyle = PAL.amberSoft;
    fillCrisp(ctx, m, x - L, ry, L, FINE);
    if (r >= 1 && r <= 4) {
      const L2 = snapFine(L * 0.6);
      ctx.fillStyle = PAL.amberLight;
      fillCrisp(ctx, m, x - L2, ry, L2, FINE);
    }
    if (r === 2 || r === 3) {
      ctx.fillStyle = PAL.cream;
      fillCrisp(ctx, m, x - 1, ry, 1, FINE);
    }
  }
  ctx.drawImage(SPRITES.player, x, y);
}
