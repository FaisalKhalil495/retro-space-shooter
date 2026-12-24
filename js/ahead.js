import { ENEMY_TYPES } from './enemies.js?v=0.53.0';
import { LEVELS, bossOf } from './levels.js?v=0.53.0';
import { bulletArt } from './bullets.js?v=0.53.0';
import { canyonStep } from './canyon2.js?v=0.53.0';
import { ringStep } from './icering.js?v=0.53.0';
import { warm } from './models.js?v=0.53.0';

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
}
const WORK = { 2: rustMoon, 3: frostring };

// Does the next bit of work for level `number`, if it has any: call it once
// a frame. Returns false when there's nothing left to do.
export function paintAhead(number, k) {
  const key = number + '@' + k;
  if (jobKey !== key) {
    jobKey = key;
    job = WORK[number] ? WORK[number](k) : null;
  }
  if (job && job.next().done) job = null;
  return !!job;
}
