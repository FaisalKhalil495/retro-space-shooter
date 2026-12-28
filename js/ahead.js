import { ENEMY_TYPES } from './enemies.js?v=0.62.0';
import { LEVELS, bossOf } from './levels.js?v=0.62.0';
import { bulletArt } from './bullets.js?v=0.62.0';
import { frostBulletSteps } from './frostbullets.js?v=0.62.0';
import { canyonStep } from './canyon2.js?v=0.62.0';
import { ringStep } from './icering.js?v=0.62.0';
import { frontStep } from './whitefront.js?v=0.62.0';
import { fortStep } from './fortress.js?v=0.62.0';
import { wolfBulletSteps } from './wolfbullets.js?v=0.62.0';
import { loadIron } from './ironwolves.js?v=0.62.0';
import { isNew } from './look.js?v=0.62.0';
import { warm } from './models.js?v=0.62.0';

// The next level's pictures, painted while the level-clear screen is up
// (v0.52.0, the new look only): starting Rust Moon used to stop the game for
// about a second on a slow phone while its canyon and its boss were painted,
// and its enemies were still being painted as they flew in. Whatever isn't
// done when you tap to go on is painted as the level starts, as before.
let job = null;
let jobKey = '';

function* rustMoon(k) {
  while (canyonStep(k)) yield;
  yield;
  const art = bulletArt(k);
  void art.rust; // (painted when first asked for)
  yield;
  void art.rustGlint;
  yield;
  yield* ENEMY_TYPES[bossOf(LEVELS[1])].preparing(k);
  yield;
  while (warm(k, 6, 2)) yield;
}
function* frostring(k) {
  while (ringStep(k)) yield;
  yield;
  yield* ENEMY_TYPES[bossOf(LEVELS[2])].preparing(k);
  yield;
  yield* frostBulletSteps(k);
  yield;
  while (warm(k, 6, 3)) yield;
}
// (level 4 is painted ahead in both looks: v0.57.0, it stopped the game for
// about a third of a second on a slow phone)
function* whiteFront(k) {
  if (isNew()) loadIron(); // (the Iron Wolves' picture)
  while (isNew() ? fortStep(k) : frontStep()) yield;
  yield;
  yield* ENEMY_TYPES[LEVELS[3].boss].preparing(k); // (Frostbreaker)
  yield;
  if (isNew()) yield* wolfBulletSteps(k);
}
const WORK = { 2: rustMoon, 3: frostring, 4: whiteFront };

// Does the next bit of work for level `number` (about 12 ms of it), if it has
// any: call it once a frame. Returns false when there's nothing left to do.
export function paintAhead(number, k) {
  const key = number + '@' + k;
  if (jobKey !== key) {
    jobKey = key;
    job = WORK[number] ? WORK[number](k) : null;
  }
  // (several small pieces a frame while they're quick: Frostring has a lot to
  // paint, and one a frame wasn't done by the time you tapped to go on)
  const until = performance.now() + 12;
  do {
    if (job && job.next().done) job = null;
  } while (job && performance.now() < until);
  return !!job;
}
