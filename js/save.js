// What the game remembers on this phone (no server): the furthest level
// reached, the top 10 scores and the player's settings. Kept in the
// browser's local storage; if that's unavailable (a private window), the
// game still works and simply forgets when closed.

const KEY = 'emberDrift.save.v1';
export const TOP = 10; // high-score places

const DEFAULTS = () => ({
  reached: 1, // furthest level reached (1..)
  scores: [], // [{ name: 'ABC', score, level }], best first
  settings: { music: 4, sound: 4, vibrate: true, blood: true, effects: 'high', radio: true }, // volumes 0..5; effects 'high' or 'low' (the new look); radio: the calls while you fly
  lastName: '', // the name last put on the table (offered again next time)
  finished: false, // reached the end of the last level so far (then levels to come show as coming soon)
  told: [], // the missions whose briefing you've seen (the story, new look)
  cleared: 0, // the furthest level cleared (unlocks the next one when it's added)
});

function load() {
  const d = DEFAULTS();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object') {
      if (Number.isInteger(raw.reached) && raw.reached >= 1) d.reached = raw.reached;
      if (Array.isArray(raw.scores)) {
        d.scores = raw.scores
          .filter((s) => s && typeof s.name === 'string' && Number.isFinite(s.score))
          .slice(0, TOP);
      }
      if (raw.settings && typeof raw.settings === 'object') Object.assign(d.settings, raw.settings);
      if (d.settings.effects !== 'low') d.settings.effects = 'high';
      if (Array.isArray(raw.told)) d.told = raw.told.filter(Number.isInteger);
      if (raw.finished === true) d.finished = true;
      if (Number.isInteger(raw.cleared) && raw.cleared >= 0) d.cleared = raw.cleared;
      // (Saved before v0.31.1: "finished" meant the last level then, which
      // was the furthest one reached, had been cleared.)
      else if (d.finished) d.cleared = d.reached;
      if (typeof raw.lastName === 'string') d.lastName = raw.lastName.replace(/[^A-Z]/g, '').slice(0, 8);
    }
  } catch {
    // Nothing saved yet, or storage is blocked: start fresh.
  }
  return d;
}

export const save = load();

export function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage full or blocked: the game carries on without saving.
  }
}

// A new level has come out since the player last cleared the last one: it's
// unlocked (they've reached it), and they haven't finished the game any more.
export function catchUp(maxLevel) {
  const reached = Math.min(Math.max(save.reached, save.cleared + 1), maxLevel);
  const finished = save.cleared >= maxLevel;
  if (reached !== save.reached || finished !== save.finished) {
    save.reached = reached;
    save.finished = finished;
    store();
  }
}

// Remember that the player has got as far as level n.
export function reachLevel(n, maxLevel) {
  const lv = Math.min(n, maxLevel);
  if (lv > save.reached) {
    save.reached = lv;
    store();
  }
}

// Would this score make the high-score table?
export function isHighScore(score) {
  if (score <= 0) return false;
  return save.scores.length < TOP || score > save.scores[save.scores.length - 1].score;
}

// Put a score on the table; returns its place (0 = top), or -1.
export function addScore(name, score, level) {
  if (!isHighScore(score)) return -1;
  save.lastName = name;
  const entry = { name, score, level };
  save.scores.push(entry);
  save.scores.sort((a, b) => b.score - a.score);
  save.scores.length = Math.min(save.scores.length, TOP);
  store();
  return save.scores.indexOf(entry);
}

export function bestScore() {
  return save.scores.length ? save.scores[0].score : 0;
}
