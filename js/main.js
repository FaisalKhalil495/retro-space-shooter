import { VERSION, VIEW_W, VIEW_H, PAL } from './config.js?v=0.69.0';
import { look, isNew, setLook } from './look.js?v=0.69.0';
import { readSafeArea, computeLayout } from './layout.js?v=0.69.0';
import { Controls } from './controls.js?v=0.69.0';
import { Game } from './game.js?v=0.69.0';
import { unlockAudio, suspendAudio, setVolumes, sfx } from './audio.js?v=0.69.0';
import { startMusic, stopMusic, musicPlaying, musicState } from './music.js?v=0.69.0';
import { useDetail } from './detail.js?v=0.69.0';
import { Menu } from './menu.js?v=0.69.0';
import { save, store, reachLevel, catchUp, isHighScore, addScore } from './save.js?v=0.69.0';
import { buzz, canVibrate, setVibrate, HAPTIC } from './feedback.js?v=0.69.0';
import { Background } from './background.js?v=0.69.0';
import { LEVELS } from './levels.js?v=0.69.0';
import { drawCover } from './titleart.js?v=0.69.0';
import { change, beginChange, drawChange } from './change.js?v=0.69.0';
import { forgetMenu } from './menuskin.js?v=0.69.0';
import { STORY } from './story.js?v=0.69.0';
import { Talk } from './talk.js?v=0.69.0';
import { loadFaces } from './faces.js?v=0.69.0';
import { paintAhead } from './ahead.js?v=0.69.0';

const canvas = document.getElementById('screen');
const ctx = useDetail(canvas.getContext('2d', { alpha: false }));
const rotateOverlay = document.getElementById('rotate');

const controls = new Controls(canvas);
// Testing aids: "?start=boss" jumps straight to the boss (with a laser
// loaded); "?start=60" starts 60 seconds into the level; "?level=2" starts
// on level 2 (they combine: "?level=2&start=boss"). With either, the game
// skips the title screen: one tap starts that level.
const params = new URLSearchParams(location.search);
const startParam = params.get('start');
const startAt = startParam === 'boss' ? 'boss' : Number(startParam) || 0;
const urlLevel = Math.min(LEVELS.length, Math.max(1, Math.round(Number(params.get('level')) || 1)));
// Levels added since this phone last cleared the last one are unlocked
// (before any menu reads what's saved).
catchUp(LEVELS.length);
const testStart = params.has('level') || params.has('start');
const game = new Game({ startAt, level: urlLevel });

// The sky behind the menus (its own dice, never the game's), and the one
// behind the "to be continued" screen.
const titleBg = new Background(Math.random, LEVELS[0].background);
const endBg = new Background(Math.random, { space: '#111829', sun: false, dust: true, dustColor: '#1a2640' });

// 'menu': title and its screens, no game running; 'play': playing;
// 'paused': the game frozen under the pause menu; 'over': game over, the
// game's wreckage still settling under its menu.
let mode = 'menu';
let layout = null;
let dpr = 1;
let testFreeze = false; // automated tests drive the game themselves
let fade = 0; // 1 = the screen just changed: it fades in from dark

function applySettings() {
  setVolumes(save.settings.music, save.settings.sound);
  setVibrate(save.settings.vibrate);
}
applySettings();

const menu = new Menu({
  canVibrate,
  // (fresh: New Game, which tells the story from the start again)
  play: (level, practice, fresh) => (practice || !brief(level, fresh) ? startLevel(level, practice) : null),
  quickStart: () => (startAt || !brief(urlLevel, true) ? startLevel(urlLevel, false, startAt) : null),
  // The opening screen's tap: on to the main menu (and full screen, which
  // a phone only allows straight after a tap).
  toMenu() {
    goFullscreen();
    fade = isNew() ? 0 : 1; // (the new look: one painting melts into the other)
    menu.open('title');
  },
  setting(key, value) {
    save.settings[key] = value;
    store();
    applySettings();
  },
  resume: () => resume(),
  restart() {
    game.reset(game.carry); // the level again, as it started
    if (isNew()) fade = 1;
    resume();
  },
  quit: () => showTitle(),
  continueLevel() {
    // The same level, score from 0, 3 lives; from the boss if you got that
    // far (the boss checkpoint).
    game.startAt = menu.info.boss ? 'checkpoint' : 0;
    game.reset();
    game.startAt = 0;
    if (isNew()) fade = 1;
    mode = 'play';
    menu.screen = null;
    forgetMenu();
    controls.releaseAll();
  },
  enterName(name) {
    const place = addScore(name, menu.info.score, menu.info.level);
    if (menu.info.after === 'end') menu.open('scores', { place });
    else menu.open('gameover', { newBest: false, place });
  },
  endDone() {
    if (isHighScore(menu.info.score)) menu.open('entry', { after: 'end' });
    else showTitle();
  },
});
menu.open(testStart ? 'quick' : 'splash', { level: urlLevel });
if (isNew()) loadFaces(); // (the story's people, ready before the first briefing)

// The story (the new look): the briefing before a mission, unless you've
// seen it (Continue never tells it again), and the talk after it. False:
// nothing to tell.
let retell = false; // (a New Game: every briefing again, seen or not)
function brief(level, again) {
  retell = !!again;
  const story = isNew() && STORY[level];
  if (!story || (!again && save.told.includes(level))) return false;
  goFullscreen();
  fade = 0;
  openTalk(level, story.brief, () => startLevel(level, false));
  return true;
}
function openTalk(level, lines, done, after = false) {
  const out = after && STORY[level].out;
  const world = out ? (c, snap) => { game.bg.draw(useDetail(c), snap); game.terrain.draw(c, snap); } : null;
  menu.open('talk', { afterMission: after, talk: new Talk(lines, ['MISSION ' + level, LEVELS[level - 1].name], () => {
    if (!save.told.includes(level)) {
      save.told.push(level);
      store();
    }
    done();
  }, world) });
}

function startLevel(level, practice, at = 0) {
  game.radio.newRun();
  game.levelIndex = level - 1;
  game.startAt = at;
  game.practice = practice;
  game.reset();
  if (!practice) reachLevel(level, LEVELS.length);
  fade = 1;
  mode = 'play';
  menu.screen = null;
  forgetMenu();
  controls.releaseAll();
  lastTime = performance.now();
}

function showTitle() {
  stopMusic(0.3);
  fade = 1;
  mode = 'menu';
  menu.open('title', { place: -1, after: null });
}

// After a level-clear screen: the next level, or (after the last one) the
// "to be continued" screen; a practice run goes back to the level list.
game.onLevelDone = () => {
  if (game.practice) {
    stopMusic(0.3);
    fade = 1;
    mode = 'menu';
    menu.open('levels');
  } else if (game.levelIndex + 1 < LEVELS.length) {
    reachLevel(game.levelIndex + 2, LEVELS.length);
    const n = game.level.number;
    const after = isNew() && STORY[n] && STORY[n].after;
    const before = isNew() && STORY[n + 1] && (retell || !save.told.includes(n + 1)) && STORY[n + 1].brief;
    if (!after && !before) return game.nextLevel();
    const go = () => {
      fade = 1;
      mode = 'play';
      menu.screen = null;
      controls.releaseAll();
      game.nextLevel();
      lastTime = performance.now();
    };
    const next = () => {
      fade = 1;
      if (before) openTalk(n + 1, before, go);
      else go();
    };
    stopMusic(1.5); // (it's quiet when the fight is over)
    fade = 1;
    mode = 'menu';
    if (after) openTalk(n, after, next, true);
    else next();
  } else {
    save.finished = true; // (the level list now says what's coming)
    save.cleared = Math.max(save.cleared, game.level.number); // (the next level, once it's added, is unlocked)
    store();
    stopMusic(0.5);
    fade = 1;
    mode = 'menu';
    menu.open('end', { score: game.score, level: game.level.number, after: 'end', place: -1 });
  }
};

// ---- sizing ----
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  const w = window.innerWidth;
  const h = window.innerHeight;
  shown = null; // (a new size wipes the canvas)
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  layout = computeLayout(w, h, readSafeArea());
  controls.setLayout(layout);
  // (the new look's menus use the whole width of the phone, clear of a camera)
  const side = Math.min(75, layout.leftZone.w / layout.scale);
  menu.view = { L: -side, R: VIEW_W + side };
  checkOrientation();
}

const isPortrait = () => window.innerHeight > window.innerWidth;

function checkOrientation() {
  const portrait = isPortrait();
  rotateOverlay.hidden = !portrait;
  if (portrait) pause();
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 150));
window.visualViewport?.addEventListener('resize', resize);

// ---- full screen, pause ----
async function goFullscreen() {
  // Android Chrome can hide its address bar and lock to landscape. iPhone
  // Safari doesn't allow this for web pages, so it quietly does nothing there.
  const el = document.documentElement;
  try {
    if (!document.fullscreenElement && el.requestFullscreen) {
      await el.requestFullscreen({ navigationUI: 'hide' });
      setTimeout(resize, 300); // the screen size changes after going full screen
    }
    await screen.orientation?.lock?.('landscape');
  } catch {
    // Not supported or not allowed: the game still works in the normal view.
  }
}

function pause() {
  if (mode !== 'play') return;
  mode = 'paused';
  controls.releaseAll();
  menu.open('pause', { level: game.level.number });
}

function resume() {
  mode = 'play';
  menu.screen = null;
  forgetMenu();
  controls.releaseAll();
  lastTime = performance.now();
}

// Pause automatically when the player switches apps, locks the phone or
// gets a call, so they never come back to a lost life.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    suspendAudio(); // (any tap wakes the sound again)
  }
});
window.addEventListener('blur', pause);
window.addEventListener('pagehide', pause);

// The pause button: top of the right margin, above Special. (A finger on
// it never reaches the Fire and Special buttons.)
function pauseRect() {
  const z = layout.rightZone;
  return { x: z.x + z.w - 48, y: z.y + 10, w: 38, h: 38 };
}
// Testing aid (the look sample): with ?look in the link, a button beside
// the pause button switches between today's look and the new one while
// you play, so the two can be compared on the spot.
const lookTest = params.has('look');
const LOOKS = [[1, 'TODAY'], [2, 'NEW'], [4, 'NEW FINE']];
const lookNow = () => LOOKS.findIndex((l) => l[0] === (isNew() ? look.k : 1));
function lookRect() {
  const z = layout.rightZone;
  // (never reaching into the pause button's touch area, 10 px round it)
  const right = pauseRect().x - 10 - 4;
  return { x: z.x + 8, y: z.y + 10, w: Math.max(20, Math.min(Math.max(60, z.w - 66), right - z.x - 8)), h: 38 };
}
window.addEventListener('pointerdown', (e) => {
  if (!lookTest || mode !== 'play' || !layout) return;
  const r = lookRect();
  if (e.clientX > r.x && e.clientX < r.x + r.w && e.clientY > r.y - 8 && e.clientY < r.y + r.h + 8) {
    e.stopImmediatePropagation();
    e.preventDefault();
    sfx.click();
    setLook(LOOKS[(lookNow() + 1) % LOOKS.length][0]);
    game.rebuildBackground();
  }
}, true);
window.addEventListener('pointerdown', (e) => {
  if (mode !== 'play' || !layout) return;
  const r = pauseRect();
  const m = 10; // a near miss still counts
  if (e.clientX > r.x - m && e.clientX < r.x + r.w + m && e.clientY > r.y - m && e.clientY < r.y + r.h + m) {
    e.stopPropagation();
    e.preventDefault();
    buzz(HAPTIC.button);
    sfx.click();
    pause();
  }
}, true);

// ---- menu taps ----
const menuShown = () => mode !== 'play' && menu.screen !== null;
const toGame = (e) => [(e.clientX - layout.game.x) / layout.scale, (e.clientY - layout.game.y) / layout.scale];
canvas.addEventListener('pointerdown', (e) => {
  if (!menuShown() || isPortrait()) return;
  menu.down(...toGame(e));
});
canvas.addEventListener('pointerup', (e) => {
  unlockAudio(); // browsers only allow sound after a touch
  if (!menuShown() || isPortrait()) return;
  if (menu.up(...toGame(e))) {
    buzz(HAPTIC.button);
    sfx.click();
    if (mode === 'play') goFullscreen(); // just started playing
  }
});

// Stop the browser's own touch gestures (zoom, text selection, pull-to-refresh).
for (const type of ['touchstart', 'touchmove', 'gesturestart', 'dblclick', 'contextmenu']) {
  document.addEventListener(type, (e) => e.cancelable && e.preventDefault(), { passive: false });
}

// ---- main loop ----
const STEP = 1 / 120; // physics runs in small fixed steps for smooth, even motion
let lastTime = performance.now();

// Testing aid: ?fps shows how smoothly the game runs on this phone: frames
// a second, how many frames came late while playing (each one is a small
// stutter) and the longest one. Any screen refresh rate (60, 90, 120 Hz).
const meter = params.has('fps') ? { n: 0, t0: 0, fps: 0, avg: 16.7, late: 0, worst: 0 } : null;
function measure(now, ms) {
  meter.n++;
  if (now - meter.t0 >= 1000) {
    meter.fps = Math.round((meter.n * 1000) / (now - meter.t0));
    meter.n = 0;
    meter.t0 = now;
  }
  const playing = mode === 'play' && game.state === 'playing';
  if (playing && ms > meter.avg * 1.7 && ms > 20 && ms < 1000) {
    meter.late++;
    meter.worst = Math.max(meter.worst, Math.round(ms));
  }
  if (ms < meter.avg * 2) meter.avg += (ms - meter.avg) * 0.05;
}

function stepGame(dt, input) {
  let left = dt;
  while (left > 1e-6) {
    const step = Math.min(STEP, left);
    const held = game.update(step, input);
    // One-shot presses only count once per frame (one pressed during the
    // new look's split-second pause on a big blast waits for it to end).
    if (!held) {
      input.special = false;
      input.tap = false;
    }
    left -= step;
  }
}

function frame(now) {
  if (meter) measure(now, now - lastTime);
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  controls.enabled = mode === 'play';
  if (testFreeze) {
    // (A test is driving the game itself.)
  } else if (mode === 'play') {
    // (A level starts once the menu has melted into the dark.)
    if (!change.dip || !isNew()) stepGame(dt, controls.read());
    if (game.state === 'gameover') {
      mode = 'over';
      stopMusic(1.5);
      menu.open('gameover', {
        level: game.level.number, score: game.score, quip: game.quip, practice: !!game.practice, boss: game.reachedBoss,
        newBest: !game.practice && isHighScore(game.score), place: -1, after: 'gameover',
      });
    }
  } else if (mode === 'over') {
    // The wreckage settles under the Game Over menu.
    stepGame(dt, { ...NO_INPUT });
  } else if (mode === 'menu') {
    menuBg().update(dt); // the stars drift behind the menus
    const after = menu.screen === 'talk' && menu.info.afterMission; // (the talk after a mission: quiet, and time to paint what's next)
    if (after) paintAhead(game.level.number + 1, look.k);
    else if (musicPlaying() !== 'title') startMusic('title'); // (once sound is allowed)
  }
  if (!testFreeze && mode !== 'play') menu.update(dt);

  render(dt);
  requestAnimationFrame(frame);
}

const NO_INPUT = { dx: 0, dy: 0, fire: false, special: false, tap: false };
const menuBg = () => (menu.screen === 'end' || menu.info.after === 'end' ? endBg : titleBg);

// What's on the screen, for telling when it changes. (Game Over's buttons, and
// the ending's, come a little after the rest: they fade in too.)
const late = () => (menu.screen === 'gameover' || menu.screen === 'end') && menu.list().length > 0;
let shown = null; // the scene last drawn (null: nothing on the canvas now)

function render(dt) {
  const L = layout;
  const scene = { mode, screen: mode === 'play' ? null : menu.screen, late: late(), talk: menu.screen === 'talk' ? menu.info.talk : null };
  if (shown && isNew() && !testFreeze && (shown.screen !== scene.screen || shown.late !== scene.late || shown.mode !== scene.mode || shown.talk !== scene.talk)) {
    beginChange(canvas, shown, scene, fade > 0);
  }
  shown = scene;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = PAL.void;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // The opening screen and the main menu: each one's painting fills the
  // whole screen (no bezel).
  const coverScreen = mode === 'menu' && (menu.screen === 'splash' || menu.screen === 'title');
  const wide = menuShown() && menu.wide; // (a menu in the new look: over the whole screen)
  const covered = coverScreen && drawCover(ctx, canvas.width, canvas.height, dt, menu.screen === 'title');

  // Screen bezel, like a handheld console.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = L.game;
  if (!covered && !(wide && mode === 'menu')) {
    ctx.fillStyle = PAL.bezel;
    roundRect(ctx, g.x - 6, g.y - 6, g.w + 12, g.h + 12, 10);
    ctx.fill();
  }

  // Game world, scaled up from game pixels.
  const k = L.scale * dpr; // device pixels per game pixel
  const snap = (v) => Math.round(v * k) / k;
  if (mode !== 'menu' && game.radio.up) {
    // (whoever is on the radio, in the left margin)
    ctx.setTransform(k, 0, 0, k, Math.round(g.x * dpr), Math.round(g.y * dpr));
    game.radio.drawFace(ctx, L.leftZone.w / L.scale);
  }
  ctx.save();
  ctx.setTransform(k, 0, 0, k, Math.round(g.x * dpr), Math.round(g.y * dpr));
  ctx.beginPath();
  ctx.rect(0, 0, VIEW_W, VIEW_H);
  ctx.clip();
  if (mode === 'menu') {
    if (!covered && !wide) menuBg().draw(ctx, snap);
  } else game.draw(ctx, snap);
  if (wide) {
    ctx.restore(); // (no longer kept inside the game screen)
    ctx.save();
    menu.over = mode !== 'menu';
  }
  if (menuShown()) {
    ctx.setTransform(k, 0, 0, k, Math.round(g.x * dpr), Math.round(g.y * dpr));
    menu.slide = change;
    menu.draw(ctx);
  }
  if (fade > 0 && !isNew()) {
    // Fading in from dark after changing between the menus and the game.
    ctx.fillStyle = PAL.void;
    ctx.globalAlpha = Math.min(1, fade);
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
    fade -= dt * 2.5;
  }
  ctx.restore();

  // Controls on top, in CSS pixels.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (mode === 'play') {
    controls.draw(ctx, dt);
    drawPauseButton();
    if (lookTest) {
      const r = lookRect();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = PAL.bezel;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.strokeStyle = PAL.amberSoft;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = PAL.amberLight;
      ctx.font = 'bold 11px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText((LOOKS[lookNow()] || [0, 'NEW'])[1], r.x + r.w / 2, r.y + 17);
      ctx.fillStyle = PAL.textDim;
      ctx.font = '9px ui-monospace, Menlo, monospace';
      ctx.fillText('TAP TO SWITCH', r.x + r.w / 2, r.y + 30);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }
  }

  // Version label, bottom of the left margin.
  ctx.fillStyle = PAL.textDim;
  ctx.globalAlpha = 0.7;
  ctx.font = '10px ui-monospace, Menlo, monospace';
  ctx.fillText('v' + VERSION, L.leftZone.x + 8, L.leftZone.y + L.leftZone.h - 8);
  if (meter && !wide) {
    ctx.fillText(`${meter.fps} fps`, L.leftZone.x + 8, L.leftZone.y + L.leftZone.h - 46);
    ctx.fillText(`late ${meter.late}`, L.leftZone.x + 8, L.leftZone.y + L.leftZone.h - 34);
    ctx.fillText(`worst ${meter.worst} ms`, L.leftZone.x + 8, L.leftZone.y + L.leftZone.h - 22);
  }
  ctx.globalAlpha = 1;

  if (isNew()) {
    // Smooth changes, over the whole screen: up out of the dark, and what was
    // there before melting away.
    if (fade > 0) {
      ctx.fillStyle = PAL.void;
      ctx.globalAlpha = Math.min(1, fade);
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.globalAlpha = 1;
      if (!change.dip) fade -= dt * 2.5;
    }
    drawChange(ctx, dt, mode !== 'play');
  }
}

// Two bars on a dark rounded square, quiet so it doesn't distract.
function drawPauseButton() {
  const r = pauseRect();
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = PAL.bezel;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.strokeStyle = PAL.blueDark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PAL.cream;
  ctx.fillRect(r.x + r.w / 2 - 7, r.y + 11, 5, r.h - 22);
  ctx.fillRect(r.x + r.w / 2 + 2, r.y + 11, 5, r.h - 22);
  ctx.globalAlpha = 1;
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

resize();
requestAnimationFrame(frame);

// Small hook so automated tests can inspect the game. Harmless for players.
window.__ember = {
  game,
  controls,
  menu,
  get mode() { return mode; },
  // Start a level as the Play button does (default: the one in the link).
  play(level = urlLevel, practice = false) {
    unlockAudio();
    startLevel(level, practice, level === urlLevel ? startAt : 0);
  },
  get layout() { return layout; },
  set frozen(v) { testFreeze = v; }, // stop the live loop stepping the game
  get music() { return { name: musicPlaying(), ...musicState() }; }, // what's playing
};
