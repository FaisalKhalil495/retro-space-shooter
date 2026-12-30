# Ember Drift — project rule book

Read this whole file at the start of every session and follow it.
Update it whenever a new decision changes the project.

## What the project is

**Ember Drift** is a side-scrolling space shooter that runs in a phone's web
browser, inspired by the original Space Impact on the Nokia 3310 (2000). The
player's ship flies left to right while the screen scrolls by itself, shooting
waves of enemy ships and fighting a boss at the end of each level.

The owner plays on an Android phone (Chrome). A friend plays on an iPhone 16 Pro
(Safari). Most phone shooters have tiny on-screen buttons you have to keep
looking down at, which covers the action. Ember Drift's controls must feel like
a real console controller, so you can play by feel while watching the game.

**The story** (owner, after v0.16.0): the player is the **defender**. The
enemies are **the invaders**, who have spread across many worlds; each level
is a world they've taken (their force there looks like it belongs to that
world, e.g. Rust Moon's Dust Pirates are raiders who joined them). The
player fights through world after world, beating each occupying force and
its boss, until level 9: **their homeworld** (the Hive World) and the Hive
Mother. Levels, looks, boss taunts and the ending screen should all fit
this story. (Frostring's looks: the invaders moving into the ice ring.)

**A full story with characters and conversations** (owner, after v0.67.0: "I want the
game to have a concrete story, characters, and conversations, like Star Fox games", before
any further level is designed): it's in `STORY.md`, **approved by the owner**
("Sounds good", embers being living eggs included). Every level, boss, line and ending follows
it; small changes to levels 1-4 to fit it are allowed. The faces: my sculpted
portraits (`tools/look/faces.js`) were **turned down** ("What the fuck. I know you tried your
best"); **the owner makes the characters with an AI painter** (prompts `art/story/prompts.md`). Of the
two sets of heroes, tried in the real screens, I picked **Gemini's** (`art/story/heroes-gemini.jpg`)
over ChatGPT's: they look at you and stay clear when small; the rest are made in the same Gemini
chat. The six villains the same way (`villains-gemini.jpg`). Then each person alone with six faces (calm, happy, angry, shocked, sad, determined).
**Our five are done** (`art/story/faces/*.jpg`; cut out by `tools/look/cut-faces.py`; ten beats of
mission 1 with them in the real game: `tools/look/story-sheet.mjs`); the villains' six faces come with
their levels.
**Level 1's story is built (v0.68.0, new look only; owner approved the storyboard; owner testing)**: the
**briefing** (hangar; you on the right, the speaker on the left, the one talking lit; words type out; a tap
finishes the line, the next goes on; SKIP) before mission 1, once: Continue and Restart never tell it again,
New Game and the test link do, practice never; **the radio**, 5 calls in quiet moments, each once a run;
**Rockjaw's joke** (he waits about 7 s for it before his first attack, once a run); **the talk after**, with
your ship's three notes and amber light, then level 2. Options: RADIO on/off. The level plays exactly the
same with it on or off (a test). **Level 2's story is built (v0.69.0; owner approved the storyboard; owner testing)**:
mission 1's talk goes on into mission 2's briefing, then the level; four calls (the galleon joke only just after
you've shot one down: `after`), the Siege Crawler waits about 4 s while Drift admits she's gorgeous, the talk
after happens on the moon itself (`out`: over the level's own background). **Villains talk from the same place as
your side (on the left), in red** (`CAST[...].foe`), not mirrored: on the right they got in the way of the pause
and Special buttons. **Grice's look**: Gemini refused the first (headscarf, goatee: too close to a film pirate);
now combed-back silver-black hair, a big waxed moustache, a sand coat, a red neck scarf (`faces/grice.jpg`).
Next: level 3 (Teague's faces first). (The radio's strip and the "SPREAD SHOT" messages want the same place: they go below it.) Steps: the characters' faces and a sample
conversation (a picture first) -> conversations built into levels 1-4 -> level 5.

## Out of scope (agreed)

- Nokia's name, logo, original sprites, original graphics, or original music
- Online multiplayer
- A shared online high-score table — **postponed, not rejected**. Scores are
  kept on each phone for now; revisit a shared table once the game is finished.
- Store apps (Google Play, Apple App Store) were out of scope until
  v0.29.0; they're now planned (stage A below), after levels 4 and 5.

## Decisions (settled — don't re-ask them)

### Gameplay
- Follows the original 3310 version: free movement in all directions, an
  auto-scrolling screen the player can't speed up, and enemies that follow
  fixed paths, chase the ship, or shoot at it.
- **9 levels** (8 until the owner added the ice planet as level 4, after
  v0.18.0), each in a different setting, with a boss at the end of each.
- Pickups give extra lives or special weapons: bombs, rockets, and a
  long-range laser. Rockets (v0.13.2) go for a boss's open weak spot first,
  prefer unarmoured targets, and never chase cargo pods, mines, mortar
  shells or saw blades (`noTarget`).
- The game keeps a score and a high-score table.
- **Difficulty: Hard** (changed from "Classic" after Stage 2 testing — the
  owner found level 1 and Rockjaw far too easy). Bosses should feel like
  modern console bosses: players who've met one before should groan when they
  see it again. Hard but **fair**: every attack has a clear warning (flash,
  sound or wind-up), the ship's hitbox stays smaller than its drawing, nothing
  hits from off-screen without warning. Level 1 is still the easiest level;
  each level after steps up.
- **Boss rule (all 9):** at least 3 phases, at least 5 different attacks, its
  own entrance with a title card, a roar, boss music, and real movement —
  never a target that just sits there. Standing still in front of a boss
  should be the most dangerous thing you can do.
- **Continue:** when all lives are lost, the player may continue from the start
  of the level they reached, but the score resets to zero.
- **Special weapons: carry one at a time.** A pickup gives a few shots
  (e.g. 3 bombs); picking up a different special replaces the current one.
  The Special button fires whatever is carried. A small icon + ammo count in a
  corner of the screen shows what you have.
- Level length: roughly 2–3 minutes each (Claude's call; adjust if it plays badly).
- Special weapon details (Claude's call, Stage 2): **Bombs** (3 shots) send out a
  shockwave that damages everything on screen and wipes enemy bullets.
  **Rockets** (4 shots) fire a pair that home in on enemies. **Laser** (3 shots)
  is a 0.8-second beam straight ahead that pierces everything. Pickups come
  from slow, harmless **cargo pods** you shoot open; the pod's light shows
  which pickup is inside. Extra lives are rare (one per level).
- Bosses are armoured except at a weak point/moment (Rockjaw: only while his
  jaw is open). Specials obey the same rule, so timing matters.
- **Boss checkpoint** (owner said yes, v0.25.1): if you lose your last
  life once the boss warning has started, Continue starts at the boss
  (score 0, 3 lives, no special; the boss's supply pods bring weapons),
  and the button says "BOSS  SCORE FROM 0". Restart Level from the pause
  menu still starts the level from its beginning.
- **Game over** (v0.25.0): the Game Over menu offers **Continue** (the
  same level from its start, score 0, 3 lives, no special) or **Quit to
  Title**; a score good enough for the table first offers **Save my
  score**. From the boss if you got that far (the boss checkpoint).
- **Rust Moon (level 2), step 3B-1, v0.12.0**: about 3 min, three parts
  with no calm breaks, each new enemy shown alone first (turret 0:08,
  skimmers 0:22, mortar 0:34); the same cargo-pod schedule as level 1; the
  boss event at 3:04 (v0.13.0). Enemy shots 10% faster (`shotSpeed: 1.1`).
  - **Ground**: the bottom 14 px is a canyon floor you can't fly into (it
    doesn't hurt). **Rock spires** stand on it: crashing costs 2 blocks and
    knocks you back the way you came (or up and over); shots stop on them
    with a dust puff; indestructible. Spires stay solid while you're
    flashing after a hit or respawn (they just don't hurt then; v0.12.1).
    Dropped items always appear above spires, never inside them.
    Pods diving from above crash into the ground (or into a spire in
    their way; v0.14.3); snipers leave upwards.
  - **Cliff turret** (on spires, or on a low rock mound on the floor, so
    the ordinary gun can always reach it): shut and armoured 1.6 s, hatch
    blinks 0.4 s, opens and fires 2 aimed shots at least 0.35 s apart,
    then stays open venting — **1.6 s open in all** (owner, v0.14.2: they
    were too hard to kill), then shuts. Only hurt while open (specials too;
    ramming a shut turret costs you 2 blocks and doesn't break it). **3 HP**,
    50 pts, 15% drop; your shots also count 2 px above its dome. Arriving at
    a random moment, roughly lined up, one dies in about 1.2 s / 9 shots
    (was 3.1 s / 24). Never fires at a ship that's behind it.
  - **Dust skimmer**: races in along the floor (hopping spires), swoops to
    your height, blinks 0.3 s, fires a 3-shot spread, climbs away. Only
    fires if you're in front of it. 2 HP, 40 pts, 10% drop.
  - **Mortar crawler**: a ground tank — it **never leaves the ground**
    (owner, v0.14.2). At a spire it digs under it in a puff of dirt (out of
    reach, can't fire, shown as a moving dirt mound) and pops out the other
    side — **only where it has room to fire** (48 px of open ground before
    the next spire; owner, v0.15.0: they kept popping up in gaps between
    towers doing nothing), so it tunnels under a whole row of close spires
    in one go. It **arrives only over open ground**: it waits (up to 10 s)
    until the newest spire is 60 px in from the right edge. It walks in the
    open, hurries past spires, and **only fires
    when you could shoot back** (never with a spire right in front of it).
    Lobs a shell every 1.8 s (about 19 shells a level; every crawler fires
    at least once). A red
    ring with a cross marks where it bursts (where you were at launch)
    0.9 s ahead; the burst costs 1 if you're on it and throws 4 fragments
    (1 each). A shell that touches you on the way bursts right there.
    Shells can be shot down. 3 HP, 50 pts, 15% drop.
  - **No rocks on this planet** (owner, v0.14.0: rocks belong to level
    1's asteroid field, not a planet). Their loot went to supply drones
    (v0.14.0), which the owner found no fun ("they don't fire, they just
    come towards me"), so since v0.15.0 it's carried by **Rust Raiders**:
    small armed fighters (rust-red, swept-back grey wings) flying in
    convoys of 1–4 in a gentle wave, the whole convoy at one speed (so its
    ships never merge). While you're in front of its nose a raider blinks
    0.3 s, then fires an aimed shot, and a second 1.5 s later (2 at most;
    never at a ship behind it); a convoy takes turns (each one's first shot
    0.45 s after the one before). Ram 2 blocks, 3 HP, 40 pts; they lift
    over spires like every flyer. **All raiders look the same**, about
    **35% carry loot** (50% when hurt), and about 30% of that is "A" ammo,
    the rest power-ups — the owner's guessing game, about 10 items a level
    (as the rocks gave).
  - **Turrets are never hidden** (owner, v0.14.0): a turret's spire (or
    mound) is at least as tall as every spire on screen when it arrives
    (`terrain.turretPerch`), so a straight shot always reaches it.
  - **Cargo pods fly above the towers** on levels with ground (their bottom
    stays above the tallest possible spire, `MAX_SPIRE` = 74 px in
    terrain.js; no spire is ever taller).
  - **No flying enemy ever passes through a tower** (owner, v0.14.3):
    pods, skimmers, gunships, seekers, snipers, spinners and weavers lift
    over any spire just ahead, keeping 10 px clear (`ROCK_CLEARANCE`); a
    sniper lifted mid-aim cancels its shot and aims again. Dive-bombers
    crash instead. Gunships in a group never stack up looking like one
    ship: the upper-lane one keeps above the lower one (v0.14.4).
  - **Ambushes from behind** (owner, v0.14.3) only come while the towers
    are short — every spire on screen 44 px or less (`SHORT_SPIRE`); an
    ambush waits up to 6 s for that — and their lanes are always above
    the tallest tower on screen (checked again as each pod arrives, in
    case a taller one came into view during the warning; v0.15.0). Level 2 ambushes at 0:46, 1:33, 1:57,
    2:31 and 2:53.
  - About 15 turrets, 20 skimmers, 9 mortars, 21 gunships, 10 snipers,
    6 spinners and 30 Rust Raiders.
  - **Its own look: the "Dust Pirates"** (owner, v0.16.0, chosen from four
    sets): the enemy types it shares with level 1 are desert raiders built
    from canvas, planks and rust-red metal: pod → sail skiff, weaver →
    dust bat (a creature, still bleeds lightly), gunship → sand galleon,
    seeker → kite glider, sniper → harpoon gun, spinner → windmill. Each
    is exactly the size of its level 1 cousin and behaves exactly the same.
    Cargo pods look the same on every level (their light is a signal).
- **The Siege Crawler** (boss of Rust Moon, step 3B-2, v0.13.0): a giant
  six-legged gunmetal war machine walking the canyon floor (gunmetal so it
  stands out against the red canyon). Name card "SIEGE CRAWLER / THE
  WALKING FORTRESS" (names too wide for big letters are drawn a size
  smaller), horn blast, its own boss song (an industrial war march), metallic
  voice blips. 210 HP (Rockjaw 200); on autopilot it lasts about 1.6x as
  long as Rockjaw. Machine: explosions, no blood.
  - **Weak point**: a core behind armour plates on the front of its hull,
    open only while the main cannon locks on and fires (and ~1 s after),
    and from stage 2 while drones launch. Specials obey the same rule.
  - **Attacks** (every one warned): **Cannon** (barrel tracks you, snaps
    on as it locks, then a dotted red aim line 0.8/0.7/0.6 s, a heavy shell
    costing 2; 3 shells in stage 3; it can aim anywhere above it and tip
    steeply down over its nose, so there's no safe spot low in front of it
    or behind it; between attacks it walks straight at a ship hiding low
    at its feet); **Mortar barrage** (3/4/5 shells on red rings, the first
    where you are); **Flak wall** (dotted line across the screen with a
    gap between two posts, 1 line then 2, bursts sweep right to left,
    1 block, never reaching into the gap; fragments fly away from the other
    line, so neither gap is crossed); stage 2+: **Mines** (drift,
    burst after 3 s or 0.5 s after you get close, or on touch, 2 blocks +
    fragments, shootable), **Drones** (hunt you, blink, fire once), **Stomp**
    (rears up 0.6 s, a dust wave rolls along the floor both ways, 2 blocks,
    fly above it; then the ground cracks open: each crack shows with a "!"
    for 0.75 s — the first one under you — before a rock spike bursts up out
    of the floor, 2 blocks, then crumbles; cracks and spikes scroll with
    the ground; it keeps walking while they play out, and starts no new
    attack until the last spike has gone; a stage break closes cracks still
    waiting, while standing spikes crumble as normal); stage 3: **Tread charge**
    (revs 1 s with horn and smoke, runs across the screen, 3 blocks, fly
    over it) and **All guns** (flak wall + mortars together).
  - Stages at 66% and 33%: armour blows off ("YOU SCRATCHED MY FUCKING
    PAINT"), then burning ("ALL GUNS. NOW."). Taunt "STEP INTO MY FUCKING
    SIGHTS"; kill lines include "FLATTENED". Talks only in pauses; stage
    bonuses; alternating supply pods (high on the screen).
  - Bumping into it pushes you clear: out of its front or back if you hit
    an end, otherwise (on top of it, while it's charging, or at the screen
    edge) up over its turret.
  - Death: chain explosions, the turret blows off and spins away, a huge
    blast, and the burnt-out hull drops onto the floor.
  - **Its new look: "the Invader" (v0.45.0)**. After the Mesa Titan (below)
    the owner asked to go back to the Siege Crawler and improve it, "just
    keep it basic". Same machine, same fight and hit areas, painted at the
    new look's fineness (`js/crawlerart2.js`, sheet `tools/look/
    crawler2-sheet.mjs`, three takes: A Armoured, B Invader, C Industrial;
    the owner picked **B**): dark gunmetal with the invaders' deep red
    panels along its side and turret, red portholes, red running lights
    along its skirt, red knee joints, a three-chevron emblem on its rear
    plate; a low angular tank turret with sloped faces, a hatch and a red
    sensor lens on its roof (owner: the round dome with its eye-slit and the
    drooping barrel with a square block "looks like an elephant"); a heavy
    gun with a fume extractor and a slotted muzzle brake (same pivot, angle
    and length); a twin anti-aircraft gun raked forward and a box launcher
    with three tubes on its back deck (instead of thin rods); a shadow on the
    ground; warning stripes on its core's plates. Its legs stay today's
    (the owner turned down walker legs under the hull). In the new look its
    sensor, portholes and open core glow; its sensor blinks while it takes
    aim (today's slit). Pictures painted as Rust Moon starts (`prepare`).
    Speed (4x-slowed processor, 30 s of the fight): 303 / 358 frames (the
    Brute's fight 242 / 257 on the same computer earlier; today's look
    514 / 510), its slowest frame about half the Brute's.
  - **Its weapons in the new look (v0.46.0)**, redrawn to match it (the
    owner approved the sheet, `tools/look/crawlergear-sheet.mjs`;
    `js/crawlergear.js`): drones as flat armoured wedges with a red sensor
    slit between two gun-and-jet booms (a first one, a round eye and a back
    fin, looked like a fish), their shot a red-hot bolt with a tail; mines
    as steel balls with red-tipped horns, glowing bright red once armed;
    the cannon's shell a steel round with a hot nose, trailing fire and
    smoke; the stomp's dust a breaking wave with a bright edge (a first one
    of round puffs looked like a pile of potatoes), its rock spikes dark
    canyon rock with hot cracks at the foot, the ground splitting open and
    glowing before each; the "!" over a crack is the new look's red tag with
    an arrow up, drawn in front of its hull (it could be hidden behind it).
    Speeds, damage and hurt areas unchanged. **Its drones never overlap**
    (owner, v0.46.0, both looks): each hovers at its own height, 15 px
    apart round yours, the first on top (it leaves first, upwards); the
    group shifts to fit near the top or the ground. They slow into their
    spot (`steer`; they used to overshoot, slide through each other, and
    near the ground dip under the floor, losing up to half their shots). Speed: the same as
    v0.45.0's fight (499 / 485 frames against 494 / 490 run in turns).
  - **The harder fight (v0.47.0; owner: "make the boss fight harder. Add
    new attacks or increase the existing ones"; plan and pictures approved
    before building; only in the new look: today's game keeps the old fight
    until the new look goes live).** Measured first: stage 2 was easier than
    stage 1 (18 blocks a minute against 25) and mines never hit.
    - **Three new attacks**: **Homing missiles** (stage 2+: the box
      launcher blinks 0.6 s, 3 missiles 0.3 s apart pop up, light and curve
      after you at up to 105 px/s, each at its own height; within 58 px one
      **commits**, its nose flaring white, and flies straight on, so a
      sidestep beats it; 2 hits to shoot down, 30 pts, 2 blocks, burst on
      the ground); **Furnace beam** (stage 2+: digs in, plates open and the
      core draws in fire 1.3 / 1.15 s, then 1.4 s of fire, 2 blocks; the
      core stays open 1.4 s after. **Aimed at you since v0.49.0** (owner:
      "every time it's firing at the one point, the flame should fire at me
      directly where I'm moving"; before, it always poured along the
      ground): its dotted lines follow you, a little ahead of where you're
      flying, lock and flash for the last 0.65 s, then the fire keeps
      swinging after you, at 0.3 / 0.36 radians a second: slower than you
      fly, so change direction as the lines lock. Standing still or flying
      straight on is always hit; a pilot who reacts 0.3 s late can dodge it
      from anywhere: both tested);
      **Leap slam** (stage 3: crouches 0.65 s, jumps off the top; its
      shadow hunts you 1 s, locks 0.75 s with the whole column washed red
      and a "!", then crashes down: 3 blocks, dust waves both ways; it
      always leaves room to escape at both edges; then its legs buckle and
      its core hangs open 1.3 s; jumping up through you only shoves you
      aside).
    - **Tougher old ones**: the cannon fires a **volley of 3 / 4 / 4 shells**
      by stage, 0.55 s apart (v0.50.0; owner: "fire 3 to 4 rockets
      consecutively at me. It will make it harder but it's okay"; it was
      1 / 2 / 3, 0.85 s apart), locking on afresh before each (0.4 s of aim
      line; the first as before), the 1st and 3rd straight at you, the 2nd
      and 4th where you're heading; standing still costs 4 blocks, never a
      whole life from full health; its core stays open all through it; mortars one more, the 2nd and 4th where you're
      heading; mines 4 / 6, thrown evenly apart and drifting after you
      (20 px/s, 5 s); drones fire twice; the stomp's 6 / 8 cracks open
      under you one after another (keep moving).
    - **Rounds** (`HARD_ROUNDS`): dealt like cards; stage 2 opens with the
      furnace beam, stage 3 with the leap; pairs from stage 2 (mines +
      cannon, drones + mortars, missiles + cannon, furnace + mortars, all
      guns), never more than two at once, the second 1 s after the first;
      never more than two rounds in a row with its core shut. Rests 0.9 /
      0.7 / 0.8 s. 300 HP, stages at 77% and 40% (`stagesAt`, which also
      places the health bar's notches) so the richer stages last longer.
    - Measured (never-dodging autopilot, 15 fights): about 28 / 39 / 46
      blocks a minute by stage (targets 28 / 34 / 42), the fight about
      1:51 (stages about 35 / 21 / 41 s plus pauses); since v0.50.0's volley
      about 39 / 39 / 44 and 1:43. **Stage 3 easier to
      hurt, not easier to survive (v0.51.0; owner: "the third stage is one
      pain in the ass. Don't reduce the difficulty. Increase its
      vulnerability"; plan approved first)**: measured, it was open 35% of
      the time, less than stages 1 and 2, with waits of up to 13 s, its
      stomp, all guns and charge never opening it. Now, in stage 3 only, a
      **second weak spot up high**, a glowing hole in its turret with a
      blinking amber ring (`BREACH`, `e.breach`, drawn by `picBreach`), is
      open once the stomp's ground erupts and during rests (from 0.25 s in);
      the core opens 1.8 s into all guns; both open after the charge, all
      the way back; the core stays open after the leap until it's back in
      place. No attack, speed, damage, warning, rest or health changed.
      Measured: something to hit 62% of the time, never more than 3 s
      without, stage 3 about 30 s (was about 45), about 44 blocks a minute
      as before. (The Glacier
      Warden measures 24 a minute, but the owner finds its fight tough enough:
      leave it, v0.55.1.)
      Speed (4x-slowed processor, 30 s of the fight, run in turns with
      v0.46.0): 407 / 397 frames against 342 / 344.
  - **The fight made smooth (v0.48.0; owner: "I have noticed some lags and
    hiccups")**. Measured frame by frame (`tools/look/boss-work.mjs`): over
    half the drawing was the boss's own body, drawn line by line every
    frame (its legs alone 223 of 590 calls), then the score bar (about 100);
    and pictures were painted mid-fight (over 600 smoke and fire discs, plus
    Rust Moon's enemies, which can't even turn up then: about 190-310
    pictures in the first 20 s of the boss link). Now its legs (40 poses of
    a stride), core, cannon and shadow are pictures (`movingParts`); the
    score bar, boss bar and touch controls are **stamps** (`js/stamp.js`);
    all the discs sit in one sheet; what the fight needs is painted as the
    level starts and handed to the graphics chip during the warning and
    each stage break (a boss type's `pictures()`, `Game.handOver`); small
    blasts in a crowd get fewer pieces; the canyon isn't drawn where nearer
    layers hide it, and its slow layers are repainted one at a time instead
    of three at once every sixth frame. Same look (compared side by side)
    and exactly the same fight. Calls a frame 590 -> about 180, the worst
    1,260 -> under 750; live on a 4x-slowed processor, 18 s: 359 / 392
    frames against 234 / 287, frames over 100 ms 0 against 24.
- **The Mesa Titan** (replaced by the Siege Crawler again in v0.45.0: the
  owner found the Brute "horrible" too; its code, `js/mesatitan.js`,
  `js/stalkerpics.js` and `js/stalkerart.js`, is kept but no longer loaded
  by the game) (Rust Moon's boss in the new look; owner, after
  v0.42.0: turned down three redesigns of the Siege Crawler ("I really
  don't like the design of this boss") and asked for a different kind of
  boss with a different weak spot and way of fighting; picked the Mesa
  Titan from four drawn ideas, `tools/look/rustboss-designs.js`, sheet
  `tools/look/rustboss-sheet.mjs`: Twin Warlords (the owner: suits a more
  high-tech level later), Mesa Titan, Harpoon Whaler, Dust Queen; then
  approved this fight plan). It replaces the Siege Crawler in the new
  look; today's game keeps the Siege Crawler until the new look goes live.
  Name card "MESA TITAN / THE RISEN CANYON": an invader war-giant of
  canyon rock bound in machinery, rising from behind the canyon wall on
  the right (waist up, about half the screen tall), wading left and right
  and leaning in (further each stage), long arms (telescoping forearms)
  reaching across the screen; touching its body costs 2 and pushes you
  back. Uses the Siege Crawler's war march for now (a song of its own
  later, if the owner wants one: recording first).
  - **Weak spots**: three crystals on each fist (a few hits each, +50; the
    fists are easiest to hit as they rest after a slam); a fist with no
    crystals is broken (dark, no crystal attacks). Once a hand is broken it
    uses its eye beam, and its visor lifts while the beam charges, fires
    and a moment after: only then can the eye be hit, and the eye drains
    its health (with both hands broken, beams come more often). Crystals
    grow back, a glow creeping in, about 8 s after a hand breaks (6 s by
    stage 3). Stage 3: after its body slam it's winded for 2 s and a heart
    crystal glows open in its chest. Low (fists), high (eye), middle
    (heart): you move all over.
  - **Attacks** (every one warned): stage 1 fist slam (a red ring on the
    floor where you are, 0.8 s, then the fist crashes down; a dust wave
    rolls along the floor: fly over), tower throw (rips a rock tower out
    and lobs it; a ring where it lands; it bursts into fragments), crystal
    spray (a fist glows, then flicks a fan of shards; only a fist with
    crystals), arm swipe (red markers show the band it sweeps through, then
    the arm sweeps across: fly above or below), eye beam (guide lines show
    the slice, centred on you; rock towers stop it); stage 2 (at 66%: "MY
    FUCKING HANDS!", its chest cracks open showing glowing machinery,
    crystals grow back bigger) rockfall clap (it claps overhead; rocks fall
    under red "!" marks, the first above you) and double slam (the second
    where you're heading); stage 3 (at 33%: "I'LL BURY YOU IN STONE") body
    slam (it falls on the canyon shoving a wall of rock across the floor:
    fly over; then winded, heart open) and fists that chase you (three
    slams in a row). Never more than two attacks at once, the second a
    second after the first; no safe spot once stage 3 is under way (a
    test). Taunt "THIS CANYON IS MY FUCKING BODY", kill line "BURIED IN
    STONE". Entrance: the ground shakes, rocks tumble off the wall, it
    rises with a roar, then the name card. Death: crystals shatter, cracks
    of light run over it, its head falls, it topples back behind the wall
    in a huge cloud of dust. Rock and machine: rock dust and explosions,
    no blood. Supply pods and stage bonuses as usual; health tuned so the
    fight lasts about 90 s on the test autopilot. Steps: a picture sheet of
    the finished Titan and its attacks → build (v0.43.0) → owner tests
    and tuning.
  - **Its look: the owner's own painting, traced** (after three rounds of
    code-built Titans the owner called weird, "exactly the same" and
    "horrible"; then a ChatGPT painting, "too bulky"; then four lean
    designs from Google's Nano Banana, of which the owner took my pick,
    **design 2, "the stalker"**: `art/rust-moon/boss/owner-titan2.jpg`): a
    hunched giant of canyon stone on a machine skeleton, spiked stone
    plates along its back, a skull-like head with fangs and glowing eyes,
    machinery ribs, a glowing seam in its chest, long clawed arms. Traced
    into the pieces that move (`tools/rust-moon/stalker-pieces.js`:
    head, brow, body, both upper arms, both forearms with their hands,
    both legs, each with its pivot), each pixel's material (stone,
    machinery, glow) and light and shadow taken from the painting and
    mapped onto the game's own colours; what one piece hides of another in
    the painting is filled in by mirroring what shows, so nothing has a
    hole when they move apart. Baked by `tools/rust-moon/bake-stalker.mjs`
    into `js/stalkerart.js` (4 pixels a game pixel, about 50 KB); the
    owner approved the sheet (`tools/rust-moon/stalker-sheet.mjs`).
  - **Built (v0.43.0, `js/mesatitan.js`; pictures `js/stalkerpics.js`)**:
    it stands full height on the canyon floor at the right (about 80 x 100
    game pixels, its feet hidden by the floor), and **rises out of the
    canyon floor** for its entrance (not from behind a wall: the painting
    is the whole giant); it dies toppling back and sinking into the floor,
    its head falling off. Its arms reach by bending at the elbow, and
    further by **telescoping their forearms out on pistons** (up to 140
    px, right across the screen). The screen turns each piece about its
    pivot as it's drawn (crisp: each of its pixels is a quarter of a game
    pixel); its body and head, which hold the stage's lean most of the
    time, are painted already turned once per stage (cheaper on a slow
    phone). Hit areas are the pieces' own pixels. As built: its eye and
    heart are set back in its skull and chest, so while one is open a
    shot at its height that meets stone in front of it counts (the brow
    and, as it lies winded, its hanging head would otherwise shield
    them). A broken hand brings its eye beam the very next round, then
    every other round (every round but one in three with both broken).
    The thrown tower is one of Rust Moon's own spires (`duskSpireImage`).
    The arm swipe strikes along a band aimed at you (its dotted edges and
    arrowheads shown first), out to the screen's edge, holds and pulls
    back. The slam's fist rises first and then moves across above you
    (never sweeping through you unwarned); its dust wave costs 1. 180 HP;
    crystals 3 / 4 / 4 hits; rest between rounds 1.8 / 1.5 / 1.25 s.
    Measured on the level test's autopilot (8 seeds): the fight about 85 s
    (55-118); a never-dodging mortal autopilot loses about 26 blocks a
    minute, against the Siege Crawler's 20 and the Glacier Warden's 26
    measured the same way (much of it from flying into the fists it aims
    at), so it may want easing after the owner's test. Speed (4x-slowed
    processor, 30 s of the fight): 394 frames, against 522 for Rust Moon's
    ordinary play in the new look (the test browser turns pictures in
    software; a phone's graphics chip does it far more cheaply).
  - **Its look now: "the Brute", our own pixel art** (owner, after
    v0.43.0: the traced painting "looks horrible", it was "copy-pasted";
    draw our own pixelated Titan inspired by the Nano Banana design). Three
    takes drawn by code with the same joints (`tools/rust-moon/
    titan-pixel.js`, sheet `titan-pixel-sheet.mjs`): A Brute, B Stalker, C
    Warlord; the owner asked for them scarier (dark stone, fire glowing
    through the cracks, burning eyes, an open glowing maw with long fangs,
    more and longer spikes, hooked claws), then picked **A, the Brute**
    (bone horns, four big slabs on its back, thick limbs, a bold outline,
    three flat tones). Shapes are flat-toned and lit from the upper left
    (a lit rim, a shadow rim, a gentle dome, cracks glowing with fire);
    painted at 2 pixels a game pixel (chunky pixel art), baked by
    `tools/rust-moon/bake-titan.mjs` into `js/stalkerart.js` with a jaw
    that drops open and its body in three looks (stage 2: seams of fire
    open across it; stage 3: slabs broken off, the fire inside showing).
  - **The Brute's fight (v0.44.0; the owner approved the plan and asked
    for screams):** its weak spot up high is its **mouth** (not the eye):
    once a hand is broken it **breathes fire**: its jaw drops, its throat
    blazes as it draws breath (guide lines show the slice, centred on
    you), then a widening stream of fire sweeps it (2 blocks; rock towers
    stop it); its mouth can be hit from the jaw dropping until a moment
    after. The arm swipe became a **backhand**: a red arc (dotted edges
    from its shoulder, a dotted rim just past you, arrowheads the way it
    goes) shows the slice, its arm winds back, then sweeps through it in
    0.38 s (2 blocks; anything in the swept slice is hit however fast it
    moves). New in stage 2, **crushing grab**: a red circle follows you
    0.55 s with its open claw looming, locks and shrinks for 0.6 s (0.5 s
    in stage 3), then the fist snaps shut: caught within 9 px, 3 blocks.
    New in stage 3, **lava geysers**: it screams, 5 cracks glow open in the
    floor (the first under you, a "!" over each) for 0.85 s, then columns
    of fire burst floor to sky for 0.65 s (2 blocks); slip between them.
    **Screams** (synthesised like every sound: a rasping voice through
    the throat's resonances, breath and a growl under it): a big one as it
    rises and when a stage breaks, a rage scream when a fist breaks, when
    it rears up to body-slam and as it calls the geysers, a pained shriek
    when its mouth or heart is hit (not more than one in 0.7 s), a long
    falling death scream; and the roar of its fire breath
    (`tools/rust-moon/titan-sounds.mjs` records them all to one file). Its
    burning eye glows brighter each stage. 165 HP. Measured (6 seeds): the
    fight about 90-100 s on the level test's autopilot; a never-dodging
    mortal autopilot loses about 22 blocks a minute (the Siege Crawler 20,
    the Glacier Warden 26: level 2 sits between them). Its fire breath
    and geysers are pictures painted once as the level starts (filling
    circles every frame cost a slow phone about a fifth of its frames);
    speed (4x-slowed processor, 30 s of the fight, run in turns with
    v0.43.0 on the same computer): 242 / 257 frames against 261 / 257.
- **Frostring (level 3), step 3C** (plan approved by the owner after
  v0.16.0). Steps: 3C-0 looks (done) → 3C-1 the level, in two releases:
  the world (v0.17.0, built) then the three new enemies (v0.18.0,
  built) → 3C-2 the boss (v0.19.0, built);
  the owner tests each. The boss event is at 3:04 (v0.19.0). After Rust
  Moon's boss, "TAP TO CONTINUE" goes on into Frostring; after the Glacier
  Warden it goes on into the White Front (v0.30.0; before that, the "to be
  continued" screen).
  - **Its look: the "Ice Harvesters"** (owner, chosen from eight sets): the
    invaders' mining crews strip-mining the ring, in yellow-and-black
    hazard paint with drills and saw blades: pod → drill pod, weaver →
    tunnel grub (a creature), gunship → ice cutter, seeker → rivet dart,
    sniper → core drill, spinner → saw disc, and the new Rime Guard,
    Cryo Layer (an ore hauler dropping mines) and Prism in the same style
    (all designs in `tools/frostring-look.json`; the six shared types are
    built into `js/sprites.js` as `FROST_ART`, skin 'frost', v0.17.0).
  - Open space in a frozen comet ring (no ground): deep blue space, a pale
    ringed giant planet far off, a band of ice dust, drifting snow (all
    dim). About 3 min in three parts with no calm breaks: slabs alone first
    (0:05), from above (0:17) and below (0:24); fields of ice and the first
    wall (1:10); corridors of ice walls (2:01, 2:33). Enemy shots 20%
    faster (`shotSpeed: 1.2`). Same cargo-pod schedule as levels 1–2.
  - **Drifting ice slabs** (v0.17.0, `Terrain.addSlab`): small (14–22 x
    10–16 px) or big (26–44 x 24–44), drifting left at 16–30 px/s; some
    slide in from above or below after a red "!" (0.9 s) that marks
    exactly where they'll appear (they drift along unseen meanwhile).
    Crashing costs 2 blocks and knocks you clear (back the way you came,
    or to the nearer open side). They stop shots both ways (enemy shots
    can't reach you through ice), but **your shots crack them** (cracks
    spread; 4–14 hits by size, about 6 small / 12 big) and a slab
    **shatters into harmless snow** (+10 points); a bomb shatters every
    slab it reaches; the laser cuts through; rockets ignore ice. **There's
    always a way through**: across any 44-px-wide stretch of the screen
    there's an open band at least 30 px tall (`SLAB_GAP`), checked before
    a slab is placed (or it waits and tries again) and kept while they
    drift (a faster slab slows behind a slower one rather than close a
    gap); ice never drifts through ice. Flyers and cargo pods steer
    around slabs (`flies`/`avoidsIce`, `Game.keepClearOfIce`); dive-bombers
    crash into them; dropped items are never inside ice (nudged out).
    Ice walls (`iceWall`) leave a gap (38–44 px) to fly through; walls in
    a corridor shift their gap only a little. Not level 1's rocks: no
    loot inside.
  - **Its own enemies** (v0.18.0), each shown alone first (Rime Guard
    0:12, Prism 0:28, Cryo Layer 0:40); they replace most of the gunships
    (3 left) and some pods:
    - **Rime Guard** (about 30): a gunship frozen in an ice shell, drifting
      in to hover. **Harmless while frozen** (owner's choice; ramming it
      still costs 2): your shots crack the shell (4 hits, +10 points; a
      bomb or the laser breaks it at once, rockets treat it as armour), or
      it thaws itself free after 5 s on screen (its last second: drips and
      flickers between ice and gunship). Free: tracks your height slowly,
      blinks 0.4 s, fires an aimed 3-shot burst every 1.8 s, only while
      you're in front (a burst stops if you slip behind it); leaves after
      3 bursts, or after 6 s with you behind it. 3 HP, 50 pts, ram 2; the loot gamble like the Rust
      Raiders (35%, 50% when hurt, 30% of it "A" ammo). Groups hover in
      separate lanes, and guards **never stack up** (one overlapping
      another moves away up/down and sideways, even when ice leaves one
      gap); v0.21.0/v0.21.1: a guard flying away passes one that's
      staying, which makes way; the one further back, if still wedged on
      top of a staying guard after 0.3 s, backs out to the right until
      it's clear and holds again there (if that's on screen) — about one
      guard every other level; the test allows 0.5 s of overlap).
    - **Cryo Layer** (about 10): an ore hauler crossing high up, dropping
      3–4 **frost mines** as it goes (about 34 a level). 5 HP, 60 pts,
      ram 2, 15% drop. A mine falls a little, then drifts left; come
      within 26 px and it blinks 0.5 s, then bursts into 6 icicles
      (1 block each); touch it and it bursts at once; shoot it and it
      breaks harmlessly (10 pts); it fizzles after 8 s, or at once inside
      ice. Rockets ignore mines.
    - **Prism** (about 14): an ice crystal drifting in. The first ordinary
      hit splits it into **two shards** that fly apart, blink 0.4 s, fire
      one aimed shot each (only if you're in front), then flee; the
      laser, a bomb or a rocket shatters it whole. 30 pts, +15 a shard;
      shards ram 1. Ice things shatter into ice dust (`gore.ice`), no
      explosion.
- **The Glacier Warden** (boss of Frostring, step 3C-2, v0.19.0; turning
  plates v0.19.1): the Ice
  Harvesters' flagship, look **"Saw Crown"** (owner's pick of four designs,
  after rejecting B+D mixes): a giant spinning saw ring (18 teeth, hazard
  rim) round a hub where **six wedge-shaped ice plates** cover a glowing
  furnace core, an engine body with two swept fins (ice tips) behind it.
  Name card "GLACIER WARDEN / KEEPER OF THE RING", an ice roar (horn +
  grinding saw + cracking ice), its own boss song (epic orchestral in 7/8,
  `music: 'glacier'`), metallic voice. 250 HP, plates 6 hits each; on
  autopilot the fight lasts about 1.2x the Siege Crawler's (115 s vs 94 s),
  with about the same damage per minute and the core reachable 35–40% of
  the time. Machine: explosions, no blood.
  - **Entrance**: a giant slab of ice drifts in, shudders, cracks and bursts
    — the Warden comes out of it spinning; then the name card.
  - **Plates and core — why the ice matters** (owner, v0.19.1: in v0.19.0
    one broken plate left the core open for good, so the plates were
    pointless): the six plates **turn round the core like a revolving
    door** (0.8 / 1.1 / 1.45 radians a second by stage; in stage 3 it
    suddenly reverses every 3–5 s with a grinding jolt you can see).
    The blizzard wind leaves your ship alone while it glides back in after
    a respawn. Your shots fly
    through the saw ring's open spokes (your ship still gets cut on it: 2
    blocks, shoved clear) and crack the plate facing you; a broken plate
    leaves a gap, and **the core can only be hit while a gap faces you** —
    break more plates for more and longer chances. A shot counts along its
    centre line. Breaking a plate: +50. **The ice is its ammunition**: the
    icicle fan fires one icicle from each whole plate (a stripped Warden
    fires thin fans), and with no whole plates it can't fan or raise an
    ice wall at all (and gives no warning for a fan it can't fire,
    v0.19.2). **Every broken plate refreezes**: 2.6 / 2.1 / 1.7 s
    after it breaks, frost creeps in from the rim for 2.5 s (frost blocks
    shots); knock the frost out and it starts again 0.6 s later. A bomb
    shatters every plate, the laser cuts through one to the core, rockets
    go for it once there's a gap (and never chase saw blades). Each stage
    starts with a fresh set frozen on.
  - **Movement**: drifts about the right of the screen, pushing in towards
    you (further each stage); never sits still.
  - **Attacks** (every one warned): **Icicle fan** (hub glows 0.5/0.45/0.4
    s, then one icicle from each whole plate, aimed at you in a fan; a
    second offset fan in stage 3);
    **Frost beam** (two dotted guide lines show the slice it will sweep,
    centred on you, 0.9/0.8/0.7 s, then the beam sweeps it, 2 blocks; ice
    stops it, so hide behind a slab or leave the slice); **Hailstorm** (red
    "!" marks along the top, the first right above you, then 2 chunks (3 in
    stage 3) fall straight down under each); **Ice wall** (hub glows, then a
    wall of ice freezes in front of it with a 36–40 px gap and drifts at
    you; breakable; if you're in its face the gap forms round you);
    **Saw blades** (teeth glint and the ring spins up 0.6 s, then 2/3/4
    blades, the first straight at you, curve back to the ring like
    boomerangs; 2 blocks; can't be shot down); stage 2+: **Frost mines**
    (a hatch blinks, 3–4 of the Cryo Layer's mines); stage 3:
    **Blizzard** (howl and snow streaks for 1 s, then 4 s of wind pushing
    you left at 34 px/s while it fires two fans; the wind itself doesn't
    hurt).
  - Stages at 66% and 33%: its plates blow off ("YOU CRACKED MY FUCKING
    ICE"), then burning ("FREEZE, YOU LITTLE SHIT"); the fins' ice tips go
    in stage 2, holes and fire in stage 3. Taunt "THIS RING IS FUCKING
    MINE"; kill lines include "FROZEN SOLID". Talks only in pauses; stage
    bonuses; alternating supply pods (on the other side of the screen from
    it).
  - No safe spot: in front, along the top, along the bottom and behind it
    all get hit within 25 s of stage 3 (a test checks).
  - Death: the plates shatter one by one, explosions run over it, the saw
    ring tears loose and spins away, a huge blast, and the burning engine
    body falls away down the screen — towards the ice planet (level 4).
- **Moving between levels** (Stage 3A, v0.11.0): after the level-clear
  screen, "TAP TO CONTINUE" flies you into the next level with your **score,
  lives and special weapon**; health refills to 5 blocks; timed power-ups
  don't carry. Game over's Continue restarts the current level fresh
  (score 0, 3 lives, no special). After the last level that exists comes
  the "to be continued" screen (v0.25.0). If you die in the seconds after a boss dies,
  the level still clears once you respawn.
- **Health bar** (owner request, v0.4.0): 3 lives, each with **5 health
  blocks**. Bullets/acid/gravel cost 1, small rocks and ramming small enemies
  2, big rocks 3, Rockjaw's bite charge 3, being sucked into his mouth 5
  (instant death — only while he's actually pulling you in; touching him
  before/after the pull is 2 like any scrape). 1 second of safety after a hit; red edge flash; warning
  beeps and smoke at 1 block.
- **Automatic power-ups** (round orbs, no button): Shield (absorbs 3 hits or
  10 s), Repair (+2 blocks), Spread Shot (3-way fire, 12 s), Rapid Fire
  (double rate, 12 s), Wingman drone (fires with you, 15 s). They stack;
  re-collecting resets the timer. Sources: cargo pods in the level, random
  drops from gunships (30%), seekers, rocks (see v0.7.0) and weavers (small
  chance), and boss supply pods.
- **Smart supplies** (owner request, v0.4.1; reworked v0.9.0): during a boss
  fight a supply pod arrives every 20 s (first one 3 s in), and pods take
  turns. What's inside is decided when it's shot open.
  **Survival pods** (1st, 3rd, 5th…): health <= 2 → Repair; no shield →
  Shield; not full health → Repair; otherwise Rapid Fire or Spread Shot.
  **Weapon pods** (2nd, 4th, 6th…): a Laser if you carry no special;
  otherwise an "A" ammo capsule (tops up whatever you carry when grabbed);
  if your special is already full, Rapid Fire (Spread Shot if Rapid is
  running); Repair instead when health <= 2. The pod's light always shows
  what it would give right now (ammo shows amber, like the "A" capsule).
  Survival pods have a white light. (Before v0.9.0 the Laser step sat
  behind "no shield → Shield", and a shield never outlasts the 20 s gap, so
  bosses effectively never gave specials.)
  During levels, when health is 2 blocks or fewer, drop chances rise
  (x2.5 + 6%) and 60% of drops are Repair — only for enemies that carry
  loot at all (plain pods and cargo pods never drop extra items). **At full health random drops
  never give Repair** (v0.8.0): its share goes to Spread and Rapid
  (Shield 20%, Spread 35%, Rapid 35%, Wingman 10%).
- **Rock fragments toned down** (owner request, v0.4.2): shooting a big rock
  breaks it into 2 blinking fragments that fly up/down away from the ship,
  slower, costing 1 block (a whole small rock still costs 2). Rockjaw's
  splitting rocks crack and flash for 0.5 s first, then burst into 2 slower
  pieces of gravel (was 3, no warning).
- **Tried and reverted (v0.5.0):** an asteroid rework (streakers, boulders,
  treasure rocks, level meteor showers, outward-bursting fragments, Ember
  Crystals + Ember Surge, level 1 split into 5 named sections). The owner
  found level 1 boring with it and asked to go back to v0.4.2. Don't
  reintroduce these without asking.
- **Longer, deadlier level 1** (owner request, v0.6.0): about 3 minutes
  before Rockjaw, in three parts with no calm breaks — 0:00–1:00 the opening,
  1:00–2:00 snipers, spinners and asteroid fields, 2:00–3:00 everything.
  Cargo pods spread out; a second Repair pod at 2:20. **Level rocks only**
  (Rockjaw's fight keeps the gentle v0.4.2 split): big rocks burst into 3
  blinking shards in all directions (some towards you), faster, 1 block each;
  small rocks crack into 2 pebbles (1 block each). More shooters: new
  **Sniper** (parks on the right, flashes a dotted red aim line for 0.6 s,
  then a fast shot along it; 3 shots, then leaves) and **Spinner** (rotating
  disc, 8-way star bursts about every 2 s, 3 bursts, then leaves); rows fire
  from the first and last pod; weavers spit 2 times in 3; seekers fire once
  as they pass; dive-bombers fire. Every shot is preceded by a blink warning
  (weavers too, since v0.10.3); a shooter that loses its chance stops
  blinking.
- **More gunships** (owner request, v0.6.1): gunships roughly doubled in
  level 1 (14 → 28), including groups of 3. Groups hover in separate lanes
  (above, level with and below the player) and fire in turn, not all at once.
- **v0.7.0 changes** (owner request):
  - **Pods only shoot out of their noses.** Pods ambushing from behind never
    fire (they only ram); pods from the front fire only while the player is
    still ahead of their gun; dive-bombers from above/below can fire.
  - **Rocks carry real loot** (no glints, nothing from v0.5.0). v0.8.0: loot
    is **only in big rocks, 35%** (50% when health <= 2); small rocks never
    drop. All rocks look alike — the owner wants to guess which one is
    loaded. Spread and Rapid should each run about 25% of the level (owner's
    target; 12 s each, timer resets on re-pickup). About 30% of
    rock drops are an amber **"A" ammo capsule**: when collected it tops up
    the special you carry at that moment (a random one if you carry none),
    so it never swaps your weapon away; the rest are power-ups. When hurt, 60%
    of drops are Repair. Fragments, pebbles and Rockjaw's rocks never drop.
    About 14 items per level if every big rock is broken (was about 2).
- **Bosses talk in speech bubbles** (owner request, v0.10.0): comic-book
  bubbles beside the boss, tail pointing at its mouth, words typed out with a
  low growl blip, about 2 s. **A boss only talks when it isn't attacking**
  (owner, v0.10.4 — bubbles mid-fight were distracting): after its name card
  it hangs back, says its taunt, then starts the fight; at a stage break it
  doesn't attack again until it has finished shouting; after a kill line it
  doesn't start a new attack until the bubble is gone. Bubbles sit **above**
  the boss, or **below** it if it's high on the screen (out of the space
  between you and it), two short lines at most. Round cream bubble for taunts, jagged amber
  bubble for roars. Drawn under pickups, enemies and bullets so they never
  hide anything. Name cards stay big titles; the boss's lines are spoken in
  first person (no narrator banners). Rockjaw: taunt "YOU ARE FUCKING
  DINNER" after his name card, "MY FUCKING EYE!" (stage 2), "NOW I EAT YOU
  WHOLE" (stage 3), and a kill line in a bubble when he kills you.
- **Stage bonus** (owner request, v0.10.0): breaking a boss into its next
  stage gives a score bonus (+1000, then +2000, shown as a small floating
  number — **no "STAGE BROKEN" banner**, owner's call) and two bonus items
  that burst from the wound and float to the ship (only while you're
  playing): a survival item (Repair if hurt, else Shield, or Rapid/Spread
  if a Shield is up) and a weapon item (Laser if no special, else ammo, or
  Rapid Fire / Spread Shot if the special is full). What they give is
  decided when grabbed, and they always show what they'd give right now,
  so they never swap your weapon or give a wasted Repair. They always
  appear on screen (even if his mouth is off the edge) and never scroll
  away. They arrive
  during the boss's roar, when he doesn't attack. Bubbles never hide behind
  the boss (placement keeps clear of his body); a boss only gloats once
  he's on screen; the opening taunt is skipped if you've just died.
- Level 1 enemies (Hard): some pods shoot, weavers spit acid, gunners fire 4
  faster shots, seekers steer harder; ambushes from behind, dive-bombers from
  top/bottom and pincers, each flagged by a red "!" warning marker first.

- **Boss code conventions** (for Stage 3+): a boss type can define
  `aimPoint(e)` (its mouth/weak point — speech tails and bonus items use it)
  and `onScreen(e)` (false during its entrance — hides the health bar and
  stops it gloating). Supply pods and stage bonuses live in Game: pods arrive
  automatically while a boss is in 'fight' or 'transition' mode (first 3 s
  in, then every 20 s; a boss can give `supplyY(e, g)` for how high they
  fly in), and a boss calls `g.stageBonus(e, stage)` when a stage breaks.
  Drawing code must use `Math.random()`, never `g.rand()` (the game's own
  dice), so drawing frames can't change what happens.
  **Every boss must check `g.bossMayAttack(e)` before starting any attack
  and before leaving a pause** (false while its speech bubble is up). Its
  opening taunt waits for the name card (`g.title`) to clear, then the boss
  holds back until it has finished talking. More optional hooks (v0.13.0):
  `voicePoint(e)` (where the speech tail points, if not its weak point),
  `knockback(e, p)` (how it shoves you when you touch it),
  `contactDamage(e)`, `music` (which boss song) and `voice` ('metal' for
  machines). Hazards a boss handles itself use `g.playerVulnerable()` and
  `g.touchesPlayer(x, y, w, h)` (one shared player hitbox, `g.playerHitbox()`).
  `fireShot` returns the shot, so a boss can give it more damage (`.dmg`).
  Enemy hooks for towers (v0.14.3): `flies: true` makes Game lift the enemy
  over spires (`Game.keepAboveRock`); `liftsOver(e)` can say "not now"
  (a diving pod; a skimmer hopping spires itself); `onLift(e, d)` lets a
  type shift its own planned path when lifted by `d` pixels.
  More hooks (v0.18.0): `shield(e, amount, game, hx, hy)` soaks up damage
  first (return true when it did: a frozen Rime Guard's shell, the
  Warden's ice plates);
  `gore: { ice: n }` makes it shatter into n ice chips instead of
  exploding; the shot kind `'icicle'` draws an ice spike.
  `prepare()` (v0.23.2): Game calls it as the boss's level starts, so
  pictures that take a while to paint (the Glacier Warden's) are ready
  before it arrives, never painted mid-game (a test checks).
  A hazard's drawing must cover the area that hurts (like the Warden's
  saw blades, whose teeth reach past their 4-pixel hurt circle), and
  warnings must stay as easy to see as before when redrawn.

### The 9 levels and bosses (in order)
1. **The Outer Belt** — asteroid field in deep blue space, distant amber sun.
   Easy opener. Boss: **Rockjaw**, a living asteroid; its mouth opens to spit
   rocks, and that's when it's vulnerable.
2. **Rust Moon** — low flight over dusty red canyons, turrets in the rock.
   Boss: **The Siege Crawler**, a giant walking tank firing upward.
3. **Frostring** — frozen comet ring, pale blues and whites, drifting ice.
   Boss: **The Glacier Warden**, an ice-armoured ship; chip armour off to
   expose the core.
4. **The White Front** (the ice planet; owner, after v0.18.0; named after
   v0.29.0) — the
   frozen planet below Frostring's ring, where the invaders are fighting
   their way across the surface: daylight snowfields and a battle going on
   around you (the owner's picture: a Hoth-style ground battle, but every
   design our own — no Star Wars walkers, snowspeeders or tow cables). You
   fly down to it after beating the Glacier Warden. Must feel clearly
   different from Frostring (space) and Rust Moon (the other ground
   level). Its own new enemies and its own boss (not a walking machine:
   that's the Siege Crawler). Plan, looks and boss to be agreed with the
   owner when we reach it. **Plan (owner agreed after v0.29.0)**: bright
   cold daylight (every level so far is dark); rolling snow drifts and
   ridges as the ground, with frozen wrecks (not Rust Moon's flat floor and
   towers); the battle as background only (the defenders' bunkers firing
   up at invader landing ships, explosions, smoke, tracers; never hurts);
   one new danger, invader artillery landing on warning rings. Steps:
   3D-0 choices from pictures (name done; a sheet of 4+ complete looks for
   the invaders' force here; 3 new enemy designs, each one shoots; a
   recording of the level music) → 3D-1 the world with today's enemy types
   in the new look → 3D-2 the three new enemies → 3D-3 the boss (4 designs
   to pick from, its song approved by ear) → review; then "to be continued"
   moves to after level 4.
   **Art direction (owner, final, after trying ChatGPT pictures)**: the
   **all-code look** ("left" sample: halo sun, ice mountains, a glacier of
   seracs with the defenders' bunkers, a frozen lake with ice spires,
   rolling snow drifts), so the whole game looks consistent; **no ChatGPT
   art** (owner: "screw ChatGPT") for the location. The ground is **flat**
   (owner), and the location is alive: landing ships, tracers, flak,
   searchlights, smoke, a waving flag, blowing snow (preview, all code,
   `tools/white-front/world2.js`). Ground decorations are scenery only:
   nothing collides with them (owner: a solid dark wreck hurt the ship
   and hid enemies from its shots), and the wrecks are faded and
   snow-dusted so they never look like an enemy.
   **The invaders here: the "Iron Wolves"** (owner's pick over the Siege
   Legion and three other armies): dark gunmetal armour, orange hazard
   stripes, red eye lamps; landing ships and wrecks in the same paint.
   Their shapes come from the owner's own paintings (ChatGPT, olive and
   cream; the owner's exception for enemy shapes), **traced shape by shape
   and drawn sharp by code** (`tools/white-front/wolves3/`: `vehicles.js`
   traced over each painting, `vec.js` turns shapes into double-detail
   pixels, `designs.js` the two drawn without a painting;
   `tools/white-front/bake-wolves.mjs` bakes them into the game as
   `js/wolfart.js`, shut and open). About 20–25%
   bigger than the old coast sprites. Like levels 2 and 3, level 4 has
   level 1's six kinds in this look plus its own (owner agreed, after
   counting: levels 1–3 have 9–11 types and 200–400 enemies; the preview
   had 6 types and a third of the enemies):
   pod → **Twin Dart** (pairs, aimed shots), sniper → **Needle Wing** (aim
   line, rail shot; owner: stays longer and fires more, so it parks on the
   right hovering gently and fires 5 shots, 0.85 s apart, about 7 s, was 2), seeker → **Wake Hunter** (crescent blades; locks on,
   dashes), gunship → **Crest Bomber** (target ring, bomb), weaver →
   **Wolf Hound** (a wolf's-head drone; its jaw drops before it spits),
   spinner → **Flak Star** (armoured octagon, a gun on each corner,
   8-way bursts); its own: **Shelf Skiff** (sled, twin guns, 3-shot
   spread) and **Snow Roller** (big snow-crusted drum wheel, rolling
   charges), and the artillery, the **Rocket Sled** (owner's pick; the
   Spotter was tried first and swapped out; made more aggressive after
   the owner's test: "it's easy to dodge"): a sled with a four-tube
   launcher that slides in and **holds its spot** (drives against the
   scroll) while it fires; its tubes glow 0.5 s, then a ripple of **5
   rockets visibly leaves the launcher** (0.15 s apart; muzzle flash,
   smoke trails), each **fired fast and steeply into the sky** (about
   380 px/s) to a peak just above the screen over its own **column**,
   then **dropping straight down the whole column from the sky to the
   snow** (owner: it used to burst only on its ring, so a ring above you
   missed you): it hits anything in its path on the way down and bursts
   on the snow (2 blocks if you're hit, or within 9 px of the burst).
   Each column shows as a dotted red line from the top of the screen to
   a ring on the snow (brightening and blinking as its rocket comes,
   about 1.6 s; it falls a little more gently than it climbs): where you're heading, where you are, 20 px either side of
   you and further ahead, so moving up or down doesn't help; slip between
   columns or get clear sideways. (Owner's notes along the way: "not
   following the laws of gravity", "too slow", "faster and more towards
   the sky".) No
   fragments). 3 salvos 1.8 s apart (it waits while you respawn), then it
   leaves; 6 hits to destroy; about 3 a minute. Cargo pods as on every
   level.
   **Every enemy has its own bullet** (owner, after the Rocket Sled), a
   different shape *and* colour each (owner: a sky and a ground enemy's
   still looked alike), all with a dark outline so they show on snow and
   sky: Twin Dart a red tracer bolt with a fading tail, Shelf Skiff a
   brass arrowhead, Needle Wing a long icy needle of light, Wolf Hound a
   wobbling red-hot glob of slag, Flak Star a round grey flak ball with
   an orange band and a blinking fuse, the Crest Bomber's bomb jagged
   spinning triangles of casing with a hot edge, the Snow Roller's charge
   white four-pointed ice crystals; the Rocket Sled keeps its rockets.
   The owner removed the big armoured sled (and with it the Anchor Gun).
   The real level needs about 220–250 enemies (harder than Frostring).
   (The ChatGPT experiments stay in `art/white-front/` and
   `tools/white-front/` for reference only.)
   **Step 1 built (v0.30.0)**: the world (`js/whitefront.js`: sky with the
   sun's halo and Frostring's ring, clouds, landing ships hazed with the
   sky's colour so they never look like enemies, searchlights, the glacier
   with the defenders' bunkers firing tracers and flak, the frozen lake,
   the flat snowfield at game y 131 (solid, harmless, `SNOW_FLOOR`), pale
   wrecks, tank traps, sandbags, a dish, craters, waving flags, smoke,
   falling and blowing snow) and the six sky Wolves with their bullets
   (`js/wolves.js`). About 3 min, about 165 enemies in three parts (Darts
   and Hounds; Needle Wing alone at 0:15, Bomber 0:30, Hunter 0:45, Flak
   Star 1:05; then everything), the same cargo-pod schedule as levels 1–3
   (pods fly at any height: no towers here), enemy shots 30% faster,
   its own music since v0.32.0 (Frostring's before), and (since v0.33.0)
   its boss, Frostbreaker, at 3:04, then "to be continued". Twin Darts carry the loot gamble (20%,
   35% when hurt, "A" ammo in it; about 10–15 items a level), the others
   drop rarely, Wolf Hounds never.
   **Step 2 built (v0.31.0)**: the ground Wolves and the artillery, as in
   the preview: **Shelf Skiff** (races in on the snow, brakes, blinks
   0.6 s, 3 brass arrowheads in a spread, twice; 5 hits, 40 pts),
   **Snow Roller** (blinks 0.8 s, sends a charge rolling along the snow
   that blinks a ring for its last 0.65 s and bursts into 5 ice crystals
   fanning upwards; twice; touching the charge bursts it (1 block),
   shooting it breaks it (10 pts); 5 hits, 60 pts), **Rocket Sled** (as
   described above; its rockets are out of reach of every weapon, the ring
   on the snow is drawn as wide as the 9-px burst; never two at once:
   5 a level, 1:12, 1:40, 2:01, 2:23, 2:40). Ground Wolves sit on the
   snow, scroll with it and cast a soft blue shadow; they leave once
   you're past them, never fire at a ship behind them, ram 2. First
   showings: Needle Wing 0:15, Skiff 0:24, Bomber 0:33, Roller 0:41,
   Hunter 0:46, Flak Star 1:05, Rocket Sled 1:12. 231 Wolves in all
   (72 Darts, 81 Hounds, 20 Skiffs, 20 Hunters, 10 Rollers, 9 Bombers,
   8 Needle Wings, 6 Flak Stars, 5 Rocket Sleds). **Harder than
   Frostring, measured** (a mortal autopilot that never dodges, 8 runs
   each): the enemies cost it about 11 blocks a minute against
   Frostring's 7 (leaving out its crashes into ice, which a person
   steers round), with 67 bullets and 16 bombs, charges and rockets a
   minute against 61 and 7; for that, tougher Wolves than the preview
   (Twin Dart 3 hits, Needle Wing 4, Crest Bomber 6, Flak Star 6, Skiff
   5), a Dart's first shot 0.2 s sooner and 4 in 5 Hounds spitting.
   v0.32.0 added the level's own music; v0.33.0 its boss.
   **Its boss's look (owner, after v0.32.0)**: no flying or hovering boss
   (four flying designs and four ground ones were shown, all in
   `tools/white-front/boss/`); the owner brought their own painting of a
   land battleship on four ski runners (`art/white-front/boss/
   owner-landship.png`: a drill cannon in an armoured plough nose, cream
   armour band, olive hull, a bridge with lit windows, masts, side engines,
   vents, smoking exhaust stacks), traced shape by shape like the Wolves
   (`tools/white-front/boss/landship.js`), in **its own colours, olive and
   cream** (owner's pick over the Wolves' gunmetal): the commander's own
   ship. About 125 x 38 game pixels; it slides on the snow, never flies or
   walks. **Its fight (owner approved the "hard version" after v0.32.0;
   owner: "very challenging", like the Glacier Warden, "hard but it was
   fun to finally defeat"):** name card "FROSTBREAKER / FLAGSHIP OF THE
   WHITE FRONT"; entrance: a ship's horn off-screen, smoke at the right
   edge, then it smashes through a snow drift on its runners. It slides
   back and forth on the right, surging and charging (further and faster
   each stage). **Weak point earned twice**: the drill cannon's core sits
   behind its plough blades, which you shoot apart to open a gap, and
   even then the core can only be hurt while the cannon spins up, fires
   and a moment after; small welding drones fly out to bolt the blades
   back (shoot them and the gap stays open); fresh blades each stage;
   specials obey the same rules. Attacks, each warned: **drill cannon**
   (barrel tilts, red aim line, heavy drill shell), **searchlight guns**
   (a beam sweeps the sky, tracer fire just behind it), **plough blast**
   (ploughs dig in, a fan of ice chunks); stage 2+: **ram charge** (horn,
   engines, it charges across pushing a wall of snow: fly over),
   **cinder rain** (stacks glow and smoke, burning cinders arc up and fall
   on red marks); stage 3: **full steam** (hiss, then scalding steam
   jets straight up from the side engines, the cannon firing faster) and
   **Rocket Sled support** (rocket columns called in mid-fight). Stage 1
   one attack at a time, stage 2 pairs, stage 3 three at once with blades
   rebuilding faster. Stages at 66% / 33%: "YOU HOLED MY FUCKING HULL"
   (nose armour blows off), "ALL ENGINES. BURN IT." (burning, a mast
   down); taunt "FULL AHEAD. CRUSH IT."; kill line "UNDER THE RUNNERS".
   No safe spot (high, low, in front, far left: a test, within 20 s of
   stage 3). Measured on autopilot: a bit longer than the Warden's fight,
   at least its hits a minute, core open about 30% of the time. Supply
   pods, stage bonuses, the boss checkpoint as usual. Death: engines blow
   one by one, masts topple, the bridge erupts, it slews sideways, the
   plough digs in, a huge blast, a burning wreck left on the snow. Its
   own boss song (`music: 'flagship'`, a battleship war anthem in 5/4, C
   minor) approved by ear before it was built.
   **Built (v0.33.0, `js/frostbreaker.js`)**: the painting baked at double
   detail (`tools/white-front/boss/bake-landship.mjs` -> `js/
   landshipart.js`: three hull looks, its guard blades as separate
   pictures, the places the game needs), 116 x 36 game pixels (owner,
   after v0.35.0: "a little bit" smaller; it was 126 x 39; approved from
   a side-by-side picture of both sizes after v0.35.1), its runners
   on the snow. The **guard: two cream plough blades in a V in
   front of the drill cannon's muzzle** (the top blade guards the core's
   upper rows, the lower one its lower rows; its own lower plough covers
   the muzzle's bottom), 6 hits each, +50 for one; the top gap is 3 px
   tall, the lower one 4 (both off: 9; kept the same when the ship was
   made smaller: a shot at a blade's height always reaches that blade,
   even past the hull's edge in front of it, and the core's front reaches
   past the tip of its lower plough). A drone sets out 2.4 / 2.0 / 1.4 s after a blade
   breaks and welds for 2.6 / 2.2 / 1.7 s (2 hits, 30 pts; a drone shot
   down means a fresh wait). The core is open only during the drill
   cannon (its aim line 0.85 / 0.75 / 0.6 s, and 1.5 s after the shell);
   a bomb blows both blades off, the laser cuts through one. The cannon
   doesn't tilt: it's part of the hull picture; the aim line (tracking,
   then locking with a click) shows where the shell goes, anywhere ahead
   of it. Rounds take turns with and without the drill cannon (it's what
   opens the core); stage 2 pairs (never the ram with the cannon), stage 3
   threes (never the ram with steam), staggered 0.8 / 0.65 s. The
   searchlight's slice is centred on you, even over its deck or behind
   it; a ship behind it gets crushed against the edge (it backs up).
   **Three weak points at three heights (v0.36.0; owner, after v0.35.1:
   one place to hit was no fun, "I want to move all over the area")**:
   the drill cannon's core (low, in front; as above), the **searchlight**
   on the bridge roof (middle height: the lamp and the bridge front it
   sits on, open while its beam shines and sweeps), and the **exhaust
   stacks** (high, at the back: open while they glow, during cinder rain
   and while it revs up to ram, so from stage 2). An open one glows with a
   warm halo and a blinking amber ring; shots reach the stacks past its
   thin masts (masts and small gun mounts in front of them don't stop
   shots). Its aim point (rockets, bonus items) is whichever is open,
   else the lower gap. **Its ram charge stays on screen** (v0.36.0; owner:
   vanishing off the left and coming back from the right "does not make
   any sense"): it charges to 10 px from the left edge pushing its snow
   wall (fly over), brakes in a spray of snow (0.5 s) and reverses back to
   the right. 210 HP (280 at first, 230 for v0.35.1's smaller ship).
   Measured (6 seeds, the level test's autopilot with specials): the
   fight about 100 s against the Warden's 93, a never-dodging mortal
   autopilot loses about 25 blocks a minute against the Warden's 19, a
   weak point open about 60% of the fight. Its drill shell is its own kind of shot (a shot
   with a `draw` of its own: Game.draw calls it).
   **Rework for fairness (v0.37.0; owner, after v0.36.0: the last stage
   "fired everything all at once"; new direction and every number below
   approved before building; this replaces the drones, fresh blades each
   stage, threes, Rocket Sled support and the faster cannon after steam
   above)**: never more than **two attacks at once** (one that fills the
   screen with one aimed at you; the ram and full steam always alone),
   the second of a pair starting 1.0 s after the first so their warnings
   never overlap; rest between rounds 1.3 / 1.1 / 1.0 s (was 0.95 / 0.8 /
   0.65); it pushes in no further than 84 / 72 / 64 px from the left edge
   (was 64 / 50 / 36; only the ram goes further). Stage 1 "Broadside":
   one at a time, cannon every other round; the **blades stay broken**
   (no welding drones). Stage 2 "Full Ahead": the nose armour and blades
   blow off for good; rounds: cannon, cannon + cinders, searchlight +
   cinders, plough, ram. Stage 3 "Last Stand": full steam alone **every
   third round**, after which it **overheats: the burning holes in its
   hull glow open for 2 s** (shots hurt it anywhere along its hull at
   heights 12–22 px from its top), holding still; other rounds cannon +
   cinders, cannon + plough, searchlight + cinders, searchlight + plough,
   ram. Numbers by stage: cannon aim 0.85 / 0.75 / 0.65 s, shells 1 / 1 /
   2 (the second with 0.45 s of its own aim); searchlight 0.6 s warning,
   sweep 1.7 / 1.55 / 1.4 s; plough 7 / 8 / 9 chunks, one fan; ram 140 /
   155 px/s; cinders 0.8 s warning, 5 / 6 of them 0.2 s apart; steam 0.9 s
   warning, 1.4 s of jets. Six kinds of danger (drill shell, tracers, ice
   chunks, cinders, steam, snow wall). 270 HP (180 was planned; measured,
   it made the fight 56 s, so raised to keep the promised length).
   Measured (6 seeds): the fight about 90 s, a weak point open about half
   of it, the never-dodging mortal autopilot losing about 12 blocks a
   minute (the Warden 19, v0.36.0's Frostbreaker 25).
5. **The Ember Mines** — underground tunnels lit by soft amber crystals;
   ceiling and floor squeeze the space. Boss: **The Drill Worm**, a mechanical
   worm bursting from walls above and below.
6. **Stormveil** — inside a gas giant's cloud layers, dusty-orange storm bands,
   lightning. Boss: **The Tempest Ray**, hides in clouds and calls lightning
   strikes (with warning flashes first).
7. **The Shipwreck Graveyard** — drifting wrecks; enemies ambush from behind
   debris. Boss: **The Scrap King**, built from salvage; throws debris and gets
   faster as pieces fall off.
8. **The Molten Deep** — lava tunnels deep underground, glowing deep red.
   Boss: **The Magma Leviathan**, rises from lava and sprays sweeping fire.
9. **The Hive World** — the invaders' strange, organic homeworld; hardest
   level. Boss: **The Hive Mother**, two phases: swarms of small ships, then
   fights directly.

### Progress, scores and modes
(Built in v0.25.0 — "the game is finished up to level 3" release, owner's
request after v0.24.0: make it presentable to show people, with levels 4
and 5 shown as coming soon. Menus approved from a picture sheet.)
- High scores are saved **on each phone** (no server) for now: the top 10,
  each with a **first name** of up to 8 letters (owner: names, not
  arcade initials), typed on the game's own A–Z keyboard (the phone's
  keyboard would cover the screen sideways); the last name is offered
  again. Saved in local storage (`js/save.js`), with the furthest level
  reached and the options.
- The game **remembers the furthest level reached** (reached by clearing
  the level before it), and the furthest level cleared (v0.31.1): when a
  new level comes out, a phone that had already cleared the last one has
  it unlocked at once (`catchUp` in save.js, run as the game opens; saves
  from before v0.31.1 with "finished" count as having cleared their
  furthest level), and "finished" is true only once the current last
  level is cleared. The title screen offers **Continue** from that
  level, or **New Game** from Level 1 (a brand-new player sees just
  **Play**). Starting mid-game starts the score at zero.
- **Practice mode** = the **Levels** screen: replay any level already
  reached; locked levels show a padlock, level 5 shows "COMING SOON"
  with no name (`COMING_SOON` in menu.js; a level without a boss would
  say "BOSS  COMING SOON", as level 4 did until v0.33.0). Practice scores never go on the high-score table;
  clearing a practice level goes back to the level list.
- **Opening screen** (v0.27.0, owner's pick "Squadron badge" from six
  designs): the **title badge** fills the screen over the drifting
  starfield — "EMBER DRIFT" in our own angular, forward-slanted lettering
  (metal face: pale above a dark horizon line, amber below; rust-red 3D
  side; ink outline; a glint) on an angular dark-metal plate with an
  amber border, and **your ship** (a 3D model of it, drawn as pixel art)
  crossing the plate's corner, its engine trail sweeping under it;
  "DEFEND THE WORLDS" and a blinking "TAP TO CONTINUE". No buttons: one
  tap (which also goes full screen) leads to the main menu. The owner
  hated the old title lettering; menu and in-game text keep our small
  smooth letters.
  **Painted cover (v0.34.0, owner: the drawn opening screen "does not look
  great")**: the opening screen is now a painting that fills the whole
  phone screen (`img/title-cover.jpg`, made by the owner with ChatGPT from
  a prompt I wrote: your ship racing right past the worlds the invaders
  hold, their warships far off; its first version had a white-and-red ship
  like a Star Wars fighter, so it was redone with our ship's steel blue and
  amber), darkened a little at the top, with our own "EMBER DRIFT"
  lettering on one line (the badge's letters, painted much sharper:
  `titleLogo()`), "DEFEND THE WORLDS" under it and "TAP TO CONTINUE" left
  of the ship. No words are ever taken from the AI picture (it garbles
  them; the name stays our own lettering everywhere). Only the opening
  screen: the menus and the game stay pixel art (the main menu keeps the
  small badge). Until the picture has loaded, the opening screen shows the
  badge as before. The owner's exception to "all artwork our own", like
  the Wolves' shapes.
  **Main menu painting (v0.35.0, owner: "improve this screen as well")**:
  its own ChatGPT painting from the same chat (`img/menu-cover.jpg`: your
  ship waiting on a launch platform in a hangar bay, looking out at the
  invaded worlds; right third dark for the buttons), the owner's pick "C"
  over the cover dimmed behind the buttons ("A") or beside a dark panel
  ("B"). The lettering stacked on two lines top left (`titleLogoStacked()`)
  with your best score under it in amber; the buttons in the same places
  as before, now dark see-through glass with thin amber edges (Continue/
  Play stays solid amber). On narrow screens (tablets) the painting is
  cropped from the right so the ship stays in view. The other menu
  screens keep the plain background for now.
- **Main menu** (owner: "vertically aligned"): one column of buttons on
  the right — Continue (the level's name under it) or Play, New Game,
  Levels, High Scores, Options, How to Play — and on the left the title
  with your best score under it (over its own painting since v0.35.0; the
  small badge before, and still while the painting loads). **Options**: music and sound volume
  (0–5, 4 is normal), the radio on/off (new look, v0.68.0), vibration on/off (Android; "not supported" on
  iPhone), blood on/off, and in the new look **Effects: High / Low**
  (v0.38.9; saved; Low: half the pieces in blasts and of your ship's
  smoke, faint lights left out; the game plays the same; measured on a
  slowed phone in the Rockjaw fight: about 6% more frames and a third
  fewer long stalls). **Help**: the controls, cargo pods, power-ups,
  ammo, and the boss rule.
- **Pause**: a small pause button at the top of the right margin (taps
  on it never reach Fire/Special); Resume, Restart Level (as the level
  started: with the score, lives and special you brought), Options, How to
  Play, Quit to Title. Switching apps or turning the phone upright opens it.
- **After the last level** (the White Front since v0.30.0; Frostring
  before): the level-clear screen, then "THE FRONT HOLDS / THE INVADERS
  RETREAT TO THE EMBER MINES / TO BE CONTINUED / LEVEL 5 COMING SOON" with
  the final score over the White Front at dusk (its landing ships climbing
  away); then the name for a high score, the table, and the title.

### Content rating: adults (18+)
- **Explosions, not blood** (owner request, v0.7.0 — blood everywhere was
  distracting): machines (pods, gunships, seekers, snipers, spinners, cargo
  pods) explode in pixel-art blasts — flash, fireball cooling from cream to
  amber to red, smoke, sparks; bigger ones add a shockwave ring and metal
  wreckage. Rocks crumble into stone dust. The player's ship sparks when hit
  and explodes with glass and wreckage on death (no blood).
- **Blood only for living creatures:** weavers bleed lightly (a small spurt
  when hit, a short puff on death, no stains). Rockjaw keeps the full gore:
  bleeds, loses teeth and an eye, long gory death. Future living bosses may
  bleed too; ask before adding blood to anything else.
- Blood uses deep, dark crimsons that fit the muted palette (no bright
  cartoon red, no neon).
- **Swearing is allowed** in on-screen text: boss taunts, death / game-over
  quips.
- **Blood: On / Off** in Options (v0.25.0; on by default).

### Look
- Modern retro **pixel art in colour**.
- **Double detail** (owner's choice after comparison pictures, after
  v0.19.2: "Option 2"): every picture is drawn with **twice the pixels each
  way** (half-pixel steps), while the game still works on its 208x144 grid —
  sizes, speeds and hit areas never change. A picture keeps its normal-size
  canvas and carries the sharp one as `.hi` (`js/detail.js`); things drawn
  by code use half-pixel steps (`FINE`). Outlines are one sharp pixel thin.
  New levels (4–9) are drawn at double detail from the start. Before each
  batch is built, the owner sees every redrawn picture beside the old one.
- **Lettering** (v0.20.0): our own smooth letters drawn as lines by the game
  (`js/font.js`), same on every phone, in the same 5x5 space as the old
  blocky ones (owner approved; a blocky double-detail font looked no
  different). Shadows are half a pixel.
- Level 1 at double detail (v0.21.0, owner approved the sheet): pod
  (seam, glowing engine), weaver (ribbed wings), gunship (glass dome,
  steel cannons), seeker, sniper (red sight), spinner (pale ring, steel
  spikes), cargo pod (rivets, framed window — the same on every level);
  asteroids with finer craters and grit; Rockjaw with tapering fangs that
  point into his mouth, a slit eye with a glint, throat ridges and thin
  glowing cracks (same shape, size and mouth position).
- Rust Moon at double detail (v0.22.0, owner approved the sheet): the six
  Dust Pirates (sail skiff, dust bat, sand galleon, kite glider, harpoon
  gun, windmill), cliff turret (shut and open), dust skimmer, mortar
  crawler, Rust Raider, the Siege Crawler's mines and drones; spires with
  rock layers and a lit edge; the canyon floor; the Siege Crawler's hull
  (rivets, rust streaks, portholes, drone bay, mine hatch, core recess),
  thinner legs and barrel, a muzzle with a dark bore; finer dust waves,
  cracks, spikes, mortar rings and aim lines (dotted). Shapes drawn every
  frame from half-pixel rows or columns use `fillCrisp` (no stripes), and
  the stomp's rock spikes are one picture painted once (v0.22.2); the
  floor scrolls as smoothly as the spires on it. Every hand-drawn
  sharp picture fills **exactly** the same outline box as its normal one
  (hit areas come from the normal one; a test checks).
- Frostring at double detail (v0.23.0, owner approved the sheet): the
  six Ice Harvesters, the Rime Guard (frozen and free), Cryo Layer, frost
  mine, Prism and shard, redrawn on today's layouts (amber hazard paint
  still the main colour, thin black diagonals, rivets, spiral drills, a
  bigger saw on the ice cutter, banded grub); ice slabs with a deep blue
  rim, a lit bevel and frost specks; cracks as thin splits with a pale lip,
  kept as a picture repainted only when a slab is hit; a Rime Guard's
  shell cracks pale with a blue edge (they show over the ship inside);
  thin meltwater drips.
- The Glacier Warden at double detail (v0.23.1): the same shapes painted
  in half-pixel steps (its hit map, `wardenAt`, is unchanged: checked
  pixel for pixel against the old one), with bolts on the saw ring, panel
  seams and rivets on the hull, glowing engine nozzles, bolts on the fins,
  ragged burning holes; plates with a facet line, glints and cracks with a
  lit edge; the core in a lit housing (painted once in its three looks);
  thrown saw blades as toothed discs painted in rotation frames (12 pixels
  across, teeth past the hurt circle; v0.23.2); the frost beam, its dotted
  guide lines and the entrance block's cracks drawn as lines; blizzard
  streaks as thick as before with a bright head. All of it, and the giant
  slab of ice it arrives in, is painted as Frostring starts (v0.23.2:
  painting it as it arrived froze the game for about 2 s on a phone-speed
  processor, 0.6 s before double detail).
- Double detail wrap-up (v0.24.0): nothing is drawn blurry any more (the
  level test checks every picture it draws); Rockjaw's pupil sits on the
  half-pixel grid; sniper rounds and icicles have heads covering the
  3-pixel square that hurts, and the Siege Crawler's dust wave hurts only
  under its slope (it used to hurt in a box above it); spinning debris
  (teeth, wreckage) is painted once as a picture and turned whole.
- **Your ship in the new look: the Corsair** (v0.38.7; the owner: today's
  ship "looks like an F-14 from the 90s", wanted a futuristic fighter that
  could take down the whole invader fleet). Picked after five rounds of
  four designs each (all kept in `tools/look/ship-designs*.js`, sheet by
  `tools/look/ship-sheet.mjs <out> <file>`): round 1 sci-fi fighters
  (liked best), round 2 armoured starships ("too techy"), round 3
  tailless next-gen jets (none), round 4 more like round 1 (the Corsair is
  its "N"), round 5 unusual outlines. `js/corsair.js`: dark gunmetal with
  amber light, a hooked armoured nose with a lit eye-slit, inverted gull
  wings (down to a bend, then up), an engine under each bend (a flame from
  each, `playerEngines` in models.js), glowing cannon rods on the
  wingtips, an amber band on each wing, a blade on its spine; the same
  size box (18 x 11) and hit area as before; it breaks into its two wings
  and body. Its grey was lightened one step so it shows against space.
  The Wingman drone wears its paint. Today's look keeps the old ship
  below; the title badge, home-screen icon and link preview switch to it
  in the finishing step, and the two painted screens (opening, main menu)
  still show the old ship until the owner remakes them (prompts from me).
- Your ship (today's look): **"B: detailed"** (owner's pick, v0.20.0): glass canopy with a
  frame, rivets, lit fin edge, glowing engine ring, smooth tapered flame.
- **Every level has its own look** (owner, v0.16.0): enemy types shared
  between levels get new shapes *and* colours that belong to that world
  (`level.skin`: '<sprite>_<skin>' art, e.g. 'gunner_rust'), same size
  and behaviour. Show the owner several complete sets side by side in one
  picture and let them choose before building.
- Muted, warm palette: deep space blues, soft ambers, dusty reds.
- **Level 1's enemies in the new look: the "Slate Raiders"** (the first
  new set, v0.38.0): slate-violet armour, dark machinery, red-lit glass.
  Pod (round cockpit, a three-bladed stabiliser spinning behind it),
  manta (a living thing with ribbed wings that beat), dart (rolls like a
  drill), gunship (red-lit dome, twin cannons that kick back), sniper
  (rail gun, red sight), spinner (disc with eight spikes). Same sizes and
  behaviour as before. After v0.38.1 the owner compared six complete sets
  (today's sprites, Slate Raiders, Crimson Blades, Stone Reavers, Hive
  Swarm, Brass Armada; all kept in `tools/look/sets.js`, table by
  `tools/look/sets-sheet.mjs`) and picked Crimson Blades (built v0.38.2),
  then disliked it in play and asked for the previous design back
  (v0.38.3). Lesson: a set that looks good in a table can still feel wrong
  in play. Unused sets may become later levels' looks (Hive Swarm suits
  the Hive World).
- **Rockjaw in the new look** (step 1 of finishing level 1's redesign,
  v0.38.4; the owner's pick "1 Faithful" of three designs, over my
  recommendation "2 Deep-sea predator" and "3 Armoured beast"; all in
  `tools/look/rockjaw-designs.js`, sheet by `tools/look/rockjaw-sheet.mjs`):
  today's Rockjaw rebuilt as a lit 3D rock (`js/rockjawart.js`):
  grey-mauve stone, craters, a heavy brow over a red slit eye, tapering
  fangs, a hollow red mouth; same size (radius 27; his pictures cover
  99.5% of the circle that hurts, a test checks), same mouth opening, same
  fight. His mouth opens in 8 steps; his eye's pupil follows your ship and
  blazes before a charge (the socket glows once the eye is gone); his
  throat glows as he opens; lava cracks (stage 2 and 3) pulse with light;
  he really turns as he rolls; a hit washes him pale (not a solid pale
  shape). Effects: his roar rolls out as a shockwave, dust bursts when his
  jaws slam shut, spat rocks leave a flash, gravel is tumbling lit stone
  chips (every gravel in the new look), the suck-in pulls lit dust, the
  stage breaks throw lit rock and lava (blood stays: he's alive), and he
  dies the same gory way, then splits into two lit halves that tumble away
  and blow. During his warning and fight the background's big planetoid
  fades out (it sat behind him looking like part of his body) and no near
  rock passes.
- **Level 1's bullets and warnings in the new look** (step 2 of finishing
  level 1, v0.38.5; the owner approved the sheet as it was,
  `tools/look/bullets-sheet.mjs`; `js/bullets.js`): every level 1 shooter
  fires its own bullet, a different shape and colour each, with a thin
  dark edge: pod a slim red tracer, manta a wobbling green acid glob with
  drips, gunship an orange plasma fireball (a teardrop), dart a spinning
  violet star, sniper a white-hot rail needle edged in red, spinner a
  turning rose ring. Each picture covers the 3-pixel square that hurts
  (a test checks every heading and frame); speeds, damage and hit areas
  are unchanged. A shot remembers who fired it (`shot.from`, the shooter's
  sprite). The "about to fire" blink is a star of light at the gun in that
  bullet's colour, blinking as fast as before; the "!" marker is a glowing
  red diamond tag (centred where the old tag was, blinking as before) with
  an arrow the way the danger goes: down for falling, up for rising, into
  the screen for an ambush from behind. Gravel stays stone chips.
- **Pickups, power-ups and special weapons in the new look** (step 3 of
  finishing level 1, v0.38.6; the owner approved the sheet,
  `tools/look/gear-sheet.mjs`; `js/gear.js`; every level in the new look):
  the rules stay (power-ups ROUND, weapon capsules SQUARE with their
  letter, 9 x 9, same places and effects). Orbs are glass spheres lit by
  the sun with the icon raised in cream and a soft halo of their colour;
  capsules are metal cartridges (steel bevel, coloured panel and letter,
  a light strip); grabbing one flashes its colour with a small ring. The
  shield is a bubble of faint hexagon cells, bright on the sun's side, its
  hits left as lights on its rim; the Wingman a small 3D drone in your
  ship's paint (it banks, its engine glows); rockets small 3D missiles
  trailing fire and smoke, bursting on a hit; the bomb a shockwave of
  light (white-hot edge, warm band, sparks; each bullet it wipes pops);
  the laser a layered beam (white-hot core, blue sheath, pulses, a star at
  the muzzle; bullets it wipes pop). The score bar's icons are step 4.
- **The score bar and on-screen writing in the new look** (step 4 of
  finishing level 1, v0.38.8; the owner approved the sheets,
  `tools/look/hud-sheet.mjs`; `js/hud.js`): same places and information
  as before. Dark see-through plates behind the score and the lives, a
  thin amber line under each; the score's leading zeros dimmed; health
  as five slanted lit cells (red and pulsing at 2 or less, the last one
  blinking as before; a lost one flashes pale and breaks); each running
  power-up as its orb with a ring that drains round it (blinking in its
  last 2 s; the shield's hits as dots under it); lives as small pictures
  of the Corsair; the special as its capsule with a row of ammo cells
  (filled = shots left, out of its most), an empty socket with none; the
  boss bar framed with steel end caps, notches at 66% and 33% (where it
  breaks into its next stage), a pale strip for the damage just done
  (waits 0.45 s after a hit, then eases down) and its name between two
  rules; messages in a rounded tag (red edge for warnings: hull critical,
  shield down, no special, death quips); score popups outlined, popping
  in and fading (big bonuses glow); the level banner slides in over a
  soft dark band, a light sweeps its letters, a rule grows from the
  middle and the name types out; the boss warning has hazard stripes
  running along both edges and red light pulsing in from the sides, with
  "WARNING" pulsing instead of switching off; the boss name card slides
  in on a dark plate, a rule draws out under the name and the title types
  out; level clear is a panel that opens, with the score counting up as
  the lives bonus is added. A smoke test checks it.
- **Your ship's effects in the new look** (step 5 of finishing level 1,
  v0.38.9; the owner approved the sheet, `tools/look/shipfx-sheet.mjs`):
  coming back after losing a life, the Corsair streaks in on a line of
  pale light with its flames long and arrives with a flash and a ring;
  while it's safe it still blinks plainly, but to a faint ghost (with its
  flames, fire and lights faded too) rather than vanishing, with a soft
  shimmer; at 2 health blocks or fewer pale smoke streams from its near
  engine; on the last block sparks spit from it, its flame stutters and a
  small fire flickers on the near wing (beeps as before). All drawing, on
  its own dice (`Game.shipFx`, `drawWingFire`, `fx.smoke`, `fx.spark`;
  `playerAt` in models.js places things on the ship).
- **Rust Moon's enemies in the new look** (step 1 of level 2's redesign,
  v0.40.0; the owner picked "A: the Dust Pirates rebuilt as models" over
  three other complete sets, then approved the plan): the ten as lit 3D
  models (`js/rustmodels.js`), lit by Rust Moon's low pale sun from the
  side with a warm dusty rim, in the boxes of today's sprites (same sizes,
  hit areas and behaviour; a test checks every frame keeps at least 70% of
  its picture inside the box). Sail skiff (patched hull, canvas sail, bow
  lantern, a plank propeller spinning at the stern), dust bat (ragged skin
  wings on finger bones that beat, big ears, glowing eyes, its jaw drops
  while it's about to spit), sand galleon (two sails, plank deck and keel,
  glowing portholes, brass-tipped cannons that kick back, it banks), kite
  glider (four canvas vanes on spars, rolling), harpoon gun (barbed
  harpoon on a steel shaft, scrap of sail, red sight), windmill (four
  framed canvas sails turning; its warning blink at its hub, where its
  star burst comes from), cliff turret (its lid swings back on a hinge in
  the last 0.14 s of its warning blink and the barrel slides out over its
  glowing core; the lid is fully up exactly while it can be hurt and
  slams shut the moment it's armoured; a test checks), dust skimmer and Rust Raider
  (they tilt as they climb and dive), mortar crawler (walks on six jointed
  legs; still a dirt mound while tunnelling). Deaths: the wooden craft
  throw splinters and burning canvas (thinned like a blast's pieces on a slow phone
  or with Effects: Low), rusty shards instead of level 1's
  grey, the galleon breaks into bow and stern, the windmill loses two
  sails, the turret's lid blows off, the crawler loses its legs, the
  raider its wings, the bat comes apart (its light blood as before).
  Lamps: bow and stern lanterns, warm exhausts, the turret's core while
  open. Their pictures are painted a few a frame from the level's start
  in the order it brings them on (`warm(k, ms, 2)`), like level 1's.
- **Rust Moon's bullets and warnings in the new look** (step 2 of level
  2's redesign, v0.41.0; the owner found a first set, glows and globs in
  new colours, "too similar to stage 1", and approved this second set,
  "scrap and gunpowder"; sheet `tools/look/rust-bullets-sheet.mjs`, art in
  `js/bullets.js`: `paintRust`, `drawRustBullet`, `drawRustShell`,
  `drawMortarRing`): level 1's invaders fire sleek glowing energy; the Dust
  Pirates throw crude real things that tumble and smoke, dark iron edged in
  pale warm light so it shows on the canyon. Sail skiff a red-hot iron
  bolt tumbling end over end (its glowing head is where it hurts), dust
  bat a spat clot of dust and grit (alive: no fire), sand galleon chain
  shot (two iron balls on a chain, whirling), kite glider a fire arrow
  (burning rag, iron head, fletching, smoke), harpoon gun a barbed steel
  harpoon on a rope (its red aim line kept), windmill a two-bladed tin
  propeller with red tips, cliff turret a chunk of molten slag with
  glowing cracks, dust skimmer shards of sand fused into glass, Rust
  Raider a scrap rocket sputtering flame and smoke; the mortar's shell a
  finned iron bomb and its target ring red dashes with a dark edge
  (closing in and blinking as before, its dashes closing up in the last
  third; the bomb round enough to cover its whole 4 x 4 box, washed pale
  when hit). Rust Moon's pictures are painted only as level 2 starts. The
  "about to fire" warning is a ragged powder flash with puffs
  of smoke in that shooter's colour (the windmill's at its hub, the
  turret's and crawler's at their guns), blinking as fast as before.
  Every picture covers the 3-pixel square that hurts (a test checks:
  it first caught the arrow, harpoon and shard leaving corners bare);
  speeds, damage and hit areas unchanged. The mortar's fragments stay
  stone chips.
- **Rust Moon's world in the new look: the dusk canyon** (step 3 of level
  2's redesign, v0.42.0; the owner's pick "A" of three concept pictures,
  over a dust storm and a red night): `js/canyon2.js` (`Canyon2`, which
  background.js hands over to, like `Belt2` on level 1): a dusk sky from
  violet to orange with a few stars, a low sun on the right with a warm
  halo, then layers moving at their own speeds: the furthest buttes in
  the haze, far flat-topped mesas with sunlit rims (on them a wrecked
  Dust Pirate sail ship), nearer rough canyon walls with rock layers lit
  on the slopes facing the sun, drifting bands of dust, dust devils
  spinning along the floor, and grains of sand blowing past in front.
  The sky, buttes and dust are painted into one screen-sized picture
  every sixth frame; the mesas and walls are copied from copies made at
  the screen's own size (measured: the background costs the same to draw
  as today's canyon). In `js/terrain.js`: the spires lit from the sun's
  side (`duskSpireImage`: exactly today's outline, a test checks, so they
  hit where they show; dark outline, a bright rim down the lit side, rock
  layers, grit; as quick to paint as today's), each throwing a long
  shadow to the left and rubble on the floor (`spireFoot`), the floor at
  dusk (`duskFloorTile`: a lit lip, sand ripples, specks, pebbles), dusk
  dust where shots hit rock, and the mortar crawler's tunnelling dirt in
  the same colours. Switching the look while playing redraws the spires
  in that look.
- **Big moments kept smooth** (v0.40.1; the owner: a bomb wiping out a
  screen full of enemies made the frame rate drop). Measured first: the
  big soft lights blasts leave behind were most of the cost (a bomb's
  dozen blasts painted the screen over with light up to 3 times a frame),
  then the fire and smoke puffs. Now: a light close to another of its
  colour joins it instead of being painted again; the fading lights share
  a budget of 0.8 screens' worth (a bit less with Effects: Low), shrinking
  together beyond it (one big light, a boss's blast, is never shrunk);
  **a crowd dying at once** (more than 4 kills within 0.5 s) gives the
  first 4 the full death and the rest one plain explosion each (no
  tumbling wrecks or follow-up blasts); while a phone struggles, fewer
  fire layers and puffs. Measured by work (`tools/look/bomb-work.mjs`:
  the same every run): light painted per frame 70% less on average, the
  worst frame 57% less, a third fewer drawing calls; by clock
  (`tools/look/bomb-bench.mjs`, old and new run in turns): about 28 ->
  48 frames in the 3 s after the bomb on a 4x-slowed processor.
- **Rust Moon's enemies keep their dark edges** (after v0.51.0): a brighter
  pale edge was offered in a before-and-after picture; the owner: "Don't
  need to put. I can see the enemies clearly." Don't offer it again.
- **Rust Moon smooth from start to finish** (v0.52.0, finishing level 2's
  redesign). Measured frame by frame first: every sixth frame took about
  twice as long as the rest (the slow far layers of the background repainted;
  the browser really paints a canvas only when it's first used, so v0.48.0's
  one layer a frame still landed in one), and going from level 1 into level
  2 stopped the game about 1.7 s on a 4x-slowed processor. Now those layers
  are repainted a strip a frame (`js/strips.js`, levels 1 and 2), and the next
  level's pictures are painted during the level-clear screen
  (`js/ahead.js`): the longest frame going into level 2 is 0.13 s. In a
  crowd the fading lights share 0.55 of a screen (was 0.8), blasts are a
  little lighter, and your bolts are one picture each: about a sixth fewer
  drawing calls on average, a fifth fewer at worst. Live on a 4x-slowed
  processor, 12 s: from 85 s 299 / 314 frames against 272 / 271, from 120 s
  255 against 247. The joins were played
  through (level start, boss warning, arrival, losing a life, Continue at
  the boss, its death, level clear, into level 3). What the game says when
  you die now names the world you're on ("ACROSS THE MOON", not the Belt).
- **Frostring's world in the new look: the Ring of Ice** (step 1 of level
  3's redesign, v0.53.0; the owner's pick of four concept pictures,
  `tools/look/frost-concepts.js`: "Ring of Ice and the Frozen Heart
  crystals"; B Comet's Tail, C Frozen Heart's cavern and D Harvest Yard
  unused): `js/icering.js` (`IceRing`): you fly low over a giant planet's
  rings as a small cold white sun comes up behind it (cold on purpose: Rust
  Moon has the warm low sun); the rings' far side arches over the sky, the
  near side is a plain of ice in perspective with seven rows of dim bergs,
  each at its own speed, glints twinkling on the sun's path, now and then a
  far-off tug of the Ice Harvesters towing a berg, flakes drifting in front.
  **The ice you fly round is clusters of crystals** (`js/ice.js`), each a
  real 3D shape cut by flat planes, thin parts pale and thick parts deep
  blue; same sizes, health, paths and "always a way through" as the slabs,
  but **only the ice you see stops shots and hurts** (not the box round it;
  a wall never has a hole the ship fits through: a test). Hit, it cracks;
  broken, it bursts into tumbling crystals. The Glacier Warden arrives in one
  giant crystal, and its walls are crystals too. Today's look keeps its slabs.
  Half the drawing calls of before (60-80 s in: 138 a frame against 275).
  Live on a 4x-slowed processor, from 120 s, 7 s: about 194 frames against
  210 (its three slowest rows of bergs are kept in one picture with the sky
  and only the part of a row on the screen is copied: copying pictures two
  screens wide every frame cost a third of the speed).
- **Frostring's enemies in the new look: the Ice Harvesters** (step 2 of level
  3's redesign, v0.54.0; the owner's pick, approved from a final sheet): lit
  3D models in hazard yellow and black (`js/frostmodels.js`), in the boxes of
  today's sprites; exactly the same fight (checked step by step against
  v0.53.0: same score, hits and positions). Drill pod (its drill spins), tunnel
  grub (a squirming worm with a round mouth of teeth that opens wide before it
  spits; bleeds lightly), ice cutter (its saw turns, guns kick back), rivet
  dart (rolls in its stripes), core drill (its bit races and its sight turns
  white-hot as it aims), saw disc, Rime Guard (inside a real crystal that
  cracks hit by hit and bursts; flickers and drips in its last second frozen),
  ore hauler (a heap of ice on its back, a mine in its claws until it lets go),
  frost mine (turns slowly, flashes orange-red once armed), Prism (rose, never
  mistaken for the ring's ice; snaps into its upper and lower halves). Deaths:
  drill, saw, gun pods, cab or blade break off, yellow and steel shards, the
  hauler spills its ice, Prisms burst into rose splinters.
  Live on a 4x-slowed processor, 8-9 s: from 60 s about 233 frames against
  252, from 118 s 240 against 245. The level-clear screen now paints about
  12 ms' worth a frame (`js/ahead.js`), so all of Frostring is ready in time.
- **Frostring's bullets and warnings in the new look: they throw their tools**
  (step 3 of level 3's redesign, v0.55.0; the owner approved the plan and the
  sheet; `js/frostbullets.js`): level 1 fires glowing energy, level 2 scrap
  and gunpowder, the miners their tools. Drill pod a turning drill bit, tunnel
  grub a stretching plum gob of slime, ice cutter small whirling saw blades,
  rivet dart a white-hot rivet with a cooling tail, core drill a red-hot drill
  rod with a corkscrew trail, saw disc its own hot-edged teeth, Rime Guard
  tumbling sticks of dynamite with sparking fuses, Prism halves a diamond of
  light with a coral edge, frost mine its own horns, red-hot at the root (were
  icicles). **Nothing that hurts looks like loose ice or a Prism's rose
  splinters** (those are harmless). "About to fire" is a shower of grinding
  sparks spraying forward and falling, in the bullet's colour (the grub drools
  slime; an armed mine flashes itself), blinking as fast as before. Speeds,
  damage, timing and hurt areas unchanged (checked step by step against
  v0.54.0). (The Glacier Warden's own icicles: see the Furnace Eye, below.)
- **The Glacier Warden in the new look: the Furnace Eye** (step 4 of level 3's
  redesign, v0.56.0; the owner's pick of three takes of today's shape; **looks
  only**: the fight, health, hit map and outline are today's, checked step by
  step against v0.55.1): black steel, hooked saw teeth hot along the edge, and
  behind six plates of real crystals a burning slit eye, **dead in the middle of
  the ring** (owner, v0.56.2: it slid 2.2 pixels towards your ship, always to
  its left; now it only glances up and down by 0.75, and its lid sits higher so
  the whole slit shows), that blinks, and blazes while it attacks. Plates crack with the furnace's light
  showing through, shatter into tumbling crystals, frost back over from the rim;
  fins lose their ice in stage 2, holes and fire in stage 3; dying, its eye goes
  dark, the ring tears off and the body falls away. Weapons to match: dark
  spears with a cold bright shell (never mistaken for harmless loose ice),
  red-hot saw blades (a first version looked like the frost mines), a layered
  frost beam, a star of frost gathering before it fires, teeth flashing before
  the blades. Warnings blink exactly as before.
  **Its fight reviewed for speed four times**, improving after each: the boss on
  one sheet; smaller lights; the name card, warning, health bar and jagged
  speech bubble (230 shapes a frame, every boss) as stamps; fire puffs just over
  the ready-made size no longer painted afresh (every level). Whole fight
  (boss-work, against v0.55.1): 147 drawing calls a frame against 174, 10% less
  paint, the most in one frame 571 against 749, stage breaks 285 against 462.
  By clock on the test computer (no graphics chip, which makes turned pictures
  dear): about 3% slower on average, its slowest frames shorter.
- **Frostring finished (v0.57.0)**: every join played through (into the level,
  boss warning, arrival, losing a life, Continue at the boss, its death, level
  clear, into level 4) and the whole level looked at again; play checked step by
  step against v0.56.2. Fixed: going on into level 4 stopped a slow phone for
  about a third of a second (its world and boss are now painted during level 3's
  clear screen, in both looks: longest frame 67 ms against 317); the clear
  screen's "NEXT LEVEL 4 THE WHITE FRONT" stuck out of its panel; the worlds
  you've left stayed in memory (playing on from level 1, 176 MB of pictures by
  level 4, now 109 MB).
- **Frostring reviewed (v0.55.1; owner: "review the performance, animation and
  code")**. Speed: the same as Rust Moon's busiest stretch (222 frames in 9 s
  each on a 4x-slowed processor) and faster than level 1 (207); the soft
  lights of blasts cost the most, then the background. Fixed: a frost mine
  that had drifted off the left edge could still burst and throw its spikes
  back onto the screen (both looks; now it's just gone); in every level a ship
  breaking up threw its front half backwards; a drill pod died in about four
  blasts that hid its drill (now one, the drill thrown clear, the rest blowing
  up once); the ore hauler's next mine popped into its claws (it comes down
  out of the hull); the Rime Guard never tilted as it climbed and dived; the
  grub's mouth snapped open (by way of half open); a mine burst with no flash
  (`fx.pop`); a Prism half's sparks were bigger than it is; wreck pieces fade
  out rather than vanish. Less work in every level: wrecks no longer paint a
  pale copy they never show (about a quarter fewer pictures kept), smoke and
  lights too thin to see aren't drawn (level 3's last minute: about 30% fewer
  blasts, 8% fewer drawing calls; live, 205 frames in 8 s against 199:
  hardly more than the measurements wander).
- **The White Front's world in the new look: the Last Fortress** (step 1 of level
  4's lift, v0.58.0; the owner's pick "B"; it replaces the snowfield with the ice
  cliff there, today's look keeps that): `js/fortress.js` (`Fortress`): the
  defenders' last city under a pale storm: the citadel with its lit shaft and
  beacon, armoured towers, smoke and fire on the broken ones, an energy shield that
  flickers and flares where it's struck, further along a second district with a
  great gun tower; the great wall with lit slits, guns firing tracers and flak at
  the landing ships coming down, two burning breaches; the plain; the flat snow
  (y 131 as before) with pale wrecks, tank traps, sandbags, streaming flags; snow
  driving past. Each layer at its own speed; the city goes round once in about 3
  minutes, so the citadel you start in front of is back for the boss. **All of it
  is scenery** (a test plays the same dice with and without it: the same game).
  Kept pale and misty so the grey Wolves stand out; landing ships redrawn as slim
  wedges (a first one, four engine legs and a snout, looked like a flying pig).
  "The front holds" shows it still standing. Work a frame (boss-work): paint 1.74
  screens against 2.87 (boss 1.93 against 3.07), calls 233 against 221; live on a
  4x-slowed processor about the same (208 frames in 10 s against 200). Pictures
  kept by level 4: 121 MB (level 3: 116).
- **The Iron Wolves in the new look** (step 2 of level 4's lift, v0.59.0; the
  owner's OK on the weapons sheet): black iron with a cold white edge along the
  top, burning red eyes, orange bands, fire in their engines; the same fight,
  sizes and hit areas (a test plays it drawn and not drawn: the same game).
  **Every weapon does what it shows**: the Dart, Needle Wing and Wake Hunter lean
  towards where they aim, the Skiff's turret tilts up at you, the Bomber's middle
  bomb lights, drops, and another takes its place, the Hound's jaw drops, the Flak
  Star's barrels point where its shots go, the Roller's drums turn only as it
  moves and its claw lets the charge go and takes the next, the Sled's **five**
  tubes (one a rocket; the approved picture had four) empty one by one and fill
  again. Snow flies behind the sleds. Each breaks up its own way (the Needle's gun
  snaps off, the Hunter's blades whirl away, the Bomber's bombs go off, the
  Hound's jaw drops, the Star flings its barrels, the Skiff's turret is thrown
  clear, the Roller's drums bounce off, the Sled's rockets cook off). The bomb and
  the charge are redrawn to match what's carried; the other bullets, step 3.
  **Light is fainter in daylight** (`fx.day`): added to pale sky and snow it only
  washed blasts out to white. As quick as before (10 s from 120 s on a 4x-slowed
  processor: 252 / 250 frames against 237 / 224).
- **The Iron Wolves' bullets and warnings in the new look: an army's shells**
  (step 3 of level 4's lift, v0.60.0; the owner approved the sheet, after asking
  for their size to be reviewed; `js/wolfbullets.js`): the shapes and colours each
  has always had, in steel, brass and hot metal: Twin Dart a red-hot shell,
  white at the nose; Needle Wing an icy needle; Wolf Hound a dripping gob of
  molten metal; Flak Star an iron grenade with a lit fuse; the bomb torn casing,
  hot along the tear; Skiff a steel-tipped brass arrow; the charge splinters of
  blue ice; the Sled finned rockets with red noses. **Sizes** (a test keeps
  them): 27 square game pixels on average, a little under levels 1-3's 29-33, as
  this level has the most of them in the air. A dark edge and a thin halo of its
  colour instead of a glow (daylight). Each Wolf's own flash at its weapon,
  leaning with it (a red star between the Dart's fangs, a blue ring closing on the
  Needle's muzzle, the Hunter's engine roaring up and all through its dash, arrows
  under the Bomber, a spark in each of the Star's barrels...), blinking as fast as
  before. Aim lines and target rings have a dark edge, and a locked aim line
  blinks red and amber rather than off; arrows run down a rocket's column.
  Frostbreaker's tracers, ice and target rings use them too (its own look is step
  4). Speeds, damage, timing and hurt areas unchanged; no more work to draw (290
  calls a frame against 289).
- **Frostbreaker in the new look** (step 4 of level 4's lift, v0.61.0; the owner
  approved the pictures; **looks only**: checked step by step against v0.60.0, the
  same fight): the owner's own painting sculpted with real depth, in its olive and
  cream and today's 116 x 36 box. **Its weapons do what they show**: the drill
  cannon turns on a bolted plate to follow you and the shell leaves its barrel (a
  short barrel sticks out in front: drawing only), its core blazes while it's open;
  the searchlight turns with its beam, its two guns just behind it, where the
  tracers go; the steam comes out of a valve that opens on top of each side engine;
  its stern engine fires as it rams, pushing a breaking wave of snow; cinders are
  burning lumps with tails; its shells steel drill bits, copper winding round them.
  Its stacks smoke all through the fight, snow flies off its runners. Damage: stage
  2, its nose armour flies off, pipes and ribs show, small fires; stage 3, its mast
  goes, side plates torn away, windows dark, burning; dying, its searchlight is
  thrown clear and a charred wreck burns on the snow. Open weak spots keep their
  blinking amber ring. Work a frame (whole fight): 200 drawing calls against 339,
  paint 1.98 screens against 1.93; by clock about 5% slower on the test computer
  (no graphics chip). Its sheet paints in 0.47 s on a 4x-slowed processor, a piece
  at a time during level 3's clear screen.
- **Frostbreaker's harder fight** (v0.62.0; owner: "This is the weakest boss",
  and measured it was; plan and pictures approved first; **only in the new look**:
  today's game keeps its old fight, step for step). Still never more than two
  attacks at once, the second 1 s after the first, every one warned. 290 HP; rests
  0.9 / 0.75 / 0.7 s; rounds dealt like cards (`HARD_ROUNDS`).
  - **Tougher old ones**: the cannon fires 2 / 3 / 4 shells 0.52 s apart, each with
    its own aim line, the 2nd and 3rd where you're heading (a volley never kills from
    full health); the searchlight, once it touches you, turns amber and **stays on
    you** (up to 2.4 s), slower than you fly, until you break away, every other burst
    where you're heading; two plough fans, the second filling the first's gaps; its
    steam jets **swing across at you** (one dotted line shows where they stop: get
    beyond it); one more cinder; two rams in stage 3.
  - **Drill torpedo** (stage 1+; two from stage 2, the second where you're heading):
    its cannon tips down and fires a drill that tunnels after you under the snow; a
    red ring and a column of arrows, 0.45 s, then it bursts up through the whole
    column (2 blocks): get clear sideways. A stage break stops it.
  - **Wolf escort** (stage 2+): a side door drops open and a Wake Hunter and two Twin
    Darts fly out; later ones come with the searchlight.
  - **Broadside** (stage 3, alone): three deck turrets rise and with the searchlight's
    guns fire four walls of shells (2 blocks), one gap in each. **White lines mark the
    gap; the next gap's lines grow out behind the last wall as it passes**, so the
    lines beside you are always right, and the gap is never off your screen.
  - Measured (12 fights): a pilot that aims but never dodges loses about 40 blocks a
    minute and takes about 2:10 (Siege Crawler 38, Rockjaw 37, Warden 20); one that
    flies about without dodging about 29 (it was 13; Siege Crawler 36, Rockjaw 34,
    Warden 23). It can be hurt about 60% of the time. Drawing it costs about the same
    (210 calls a frame against 200).
  - **Its ice is warned clearly, and fast (v0.62.1, v0.62.2)**: the owner found the
    ice blades came "suddenly and very fast": the plough's only warning was white snow
    on white snow for 0.5 s. Now blades of ice **grow out of the snow** at its plough
    for about 1 s (0.8 s for the second fan), pointing where each will fly, then lock
    and blink amber with dashes ahead of them (`iceFans`, `drawFlagIce`). v0.62.1 also
    slowed the ice and trimmed the whole fight; the owner: "too easy and too simple
    now. Bring back the speed of the previous ice and keep the warning same", so
    v0.62.2 put the speed and every other number back to v0.62.0's and kept the
    warning. Don't ease this fight again without asking.
  - **Its escort carries items (v0.63.0; owner: "the smaller enemies that appears from
    the ship should also carry some bonuses"; plan approved: two in every group)**: the
    Wake Hunter always a weapon item (`bonusWeapon`: Laser with no special, ammo for the
    one you carry, Rapid Fire or Spread Shot when it's full), one of the two Twin Darts,
    which look the same, a boost (Rapid Fire, Spread Shot, Wingman or Shield, one that
    isn't running; Repair on your last 2 blocks), the other nothing (`e.cargo`,
    `Game.dropCargo`, `boostPick`). About 4-5 items a fight from them (was 1-2). A test
    pilot that grabs and uses everything won 22% sooner, so its health went from 290 to
    **340**: now 8% sooner; one that never grabs anything needs about 25 s more. Attacks,
    speeds and warnings unchanged. The level's own Wolves keep their luck.
- **The White Front finished (v0.64.0)**: every join played through (out of Frostring,
  boss warning, arrival, name card, losing a life, saving a score and Continue at the
  boss, its death, level clear, "the front holds") and the whole level looked at again;
  play checked step by step against v0.63.0 (the same). Fixed: **a shaking screen
  showed the dark frame along its edges** (worst against the pale sky, but on every
  level; `Background.edges` fills them with the same scenery first); the Wolves' picture
  and the blasts' lights and discs reached the graphics chip at the first enemy and the
  first explosion, now while the level's name is up (every level); Frostbreaker's name
  card touched the screen's edge and stuck out of its plate; boss lines break into two
  even lines (it said "FULL AHEAD. CRUSH / IT."); in the ending the landing ships fled
  tail first and looked like toys (now nose up, engines burning, in the dusk) and a grey
  band showed before its words. Speed on a 4x-slowed processor, 9 s from 125 s: 150
  frames, between level 1 (145) and level 2 (160); level 3 172.
- **The menus in the new look** (v0.65.0; the owner approved a today-against-new
  picture of all eight screens): dark metal and glass with thin amber edges and cut
  corners, a lit strip down each button's left edge, a finger on one lighting it amber;
  over the hangar painting made very soft and dark, filling the whole phone (no more
  dark bars or busy space behind the words). **Levels**: a tall card for each world
  with its real picture and its boss, the furthest one reached in a bright frame,
  locked ones grey with a padlock. **High Scores**: the best run on its own card over
  the world it ended on (a score just saved blinks). **Options**: a row and a small
  picture for each, both choices shown (one tap anywhere on a switch flips it).
  **How to Play**: the new look's own pictures and a real boss with its weak spot
  ringed. **Pause** names the world. **Name entry**: three rows of bigger keys, OK is
  now SAVE. The main menu's buttons moved to the right edge, off the ship and planet;
  BACK is top left. Every button does what it did and is at least as easy to hit
  (a test). Today's look keeps today's menus. **Both paintings show the Corsair (v0.66.0)**: the
  owner had ChatGPT put it into today's two (`img/title-cover2.jpg`, `img/menu-cover2.jpg`;
  new look only; the title badge too). Still to come: the icon and link preview (drawn,
  waiting for the going-live day). **Smooth changes between screens (v0.67.0, new look
  only)**: the old screen melts away in about a quarter of a second and the new one's
  words glide a short way into place, from the right going in, from the left going back,
  never on top of the old words; into and out of a level through a quick dip to dark (the
  level's clock waits for it); Pause, Resume and Game Over melt too. Buttons work at once.
- **No neon colours.** Light is allowed since the new look (owner liked
  the sample, after v0.38.0): warm and soft, never neon.
- All names, ship, enemies, bosses, artwork and sounds are our own originals
  (owner's exceptions: the Wolves' and Frostbreaker's shapes traced from
  their paintings, the opening screen's painted cover, v0.34.0, and the
  main menu's painting, v0.35.0).

### Sound
- **Music: a serious action game, not a toy** (owner, after v0.28.0: the
  old warm-retro themes "sound childish"; three style samples were rejected
  too). v0.29.0 replaced every piece with heavier music, each in its own
  style (owner approved all six by ear before they went in):
  **The Outer Belt** a dark synth chase (D minor, 126 bpm: pulsing bass,
  pumping chords, a heroic lead); **Rust Moon** desert war metal (E with
  the desert "Phrygian dominant" scale, 150 bpm: galloping guitars, war
  drums, an oud, war horns, twin lead guitars); **Frostring** cold
  movie-style tension (B minor, 92 bpm half time: string ostinato, drone,
  cracking ice, choir, horns); **Rockjaw** monster metal (C#, 176 bpm:
  double kick, blast beats, horror choir and brass, a screaming solo);
  **Siege Crawler** an industrial war march (F minor, 116 bpm: machine-gun
  guitars, anvils, steam, sirens, a brass war theme); **Glacier Warden**
  epic orchestral in a lurching 7/8 (A minor, 150 bpm: strings, taiko,
  choir, brass, an icy spin-up); **The White Front** (v0.32.0, owner
  approved by ear) a winter battle charge in a rolling 12/8 (every beat in
  three, like a gallop across snow; G minor, dotted quarter 112, written
  as 84 bpm with 12 eighths a bar: wind and cracking ice, a lone horn
  call, marching snare drums with triplet ghost notes, a rolling
  staccato-string ostinato, high ice bells, heavy guitars and a heroic
  horn theme over choir, a screaming lead guitar for the climax, a
  half-time war-drum breakdown). Each is 45–65 s: an intro played once,
  then the rest loops seamlessly.
- The **menus play The Outer Belt's piece** (owner's pick; no separate
  title theme). A level's theme starts with the level and crossfades into
  the boss song at the boss warning; Game Over is silent. Level themes play
  a little quieter than boss songs.
- **Music is written as code but shipped as recordings** (owner, v0.29.0):
  the new instruments (distorted guitars, strings, brass, choir, stereo
  reverb) are far too heavy for a phone to play live (recording a minute
  took a server 4–12 minutes), so `tools/render-music.mjs` records each
  song from its code into `music/<name>.mp3` (about 1 MB each, 128 kbps);
  the game plays those. Still 100% our own music. Each level fetches and
  decodes its two songs as it starts. A new level's music: write it in
  `music/source/songs.js`, send the owner a recording, then record it in.
- **Sound effects** stay generated live by code (warm retro style: soft
  wave shapes through low-pass filters), so they load instantly.

### Screen and controls
- Played in **landscape** (phone held sideways).
- The game screen sits in the middle; controls live in the left and right
  margins so thumbs never cover the action.
- **Left:** a floating direction pad appears wherever the thumb lands; sliding
  steers in 8 directions.
- **Right:** big console-style **Fire** and **Special** buttons, angled where a
  thumb naturally rests. Holding Fire keeps firing.
- Touch areas are bigger than the visible buttons, so near-misses still count.
  Buttons light up when pressed.
- **Feedback:** buttons vibrate on Android. iPhone browsers don't support
  vibration, so on iPhone use stronger visual and sound feedback instead.
- Keep the controls and game clear of the iPhone 16 Pro's camera cutout
  (Dynamic Island) in landscape — respect the browser's safe-area insets on
  both sides, since the phone can be turned either way.
- Must work in **Chrome on Android** and **Safari on iPhone**.

### Technical approach
- Plain modern JavaScript + HTML canvas, no game engine and no build step.
  What's in the repository is exactly what runs in the browser. This keeps the
  game small and fast and gives full control over the touch controls.
- No passwords, API keys or secrets in the code, ever.
- **Every painted picture is made with `newPicture(w, h)`** (`js/picture.js`,
  v0.56.1), never `document.createElement('canvas')`. Android resets its
  graphics chip now and then, which wipes every ordinary canvas: the owner's
  sky, boss and ship vanished in mid-fight while the game played on (both
  looks had this). Off-screen canvases kept in ordinary memory survive, and
  the chip no longer holds over a thousand pictures of its own (1,226 -> 20).
  Only the screen and strips.js's strips stay on the chip. Same speed,
  measured with a (simulated) graphics chip. Chrome only: on Safari pictures
  stay ordinary canvases.

### Playing it on a phone (hosting and updates)
- The repository is **public** (decided so GitHub Pages works for free).
- **GitHub Pages** serves the `main` branch, root folder, at:
  **https://faisalkhalil495.github.io/retro-space-shooter/**
- `.nojekyll` in the root tells GitHub Pages to serve files exactly as they are.
- Update flow: Claude works on the session's own branch and pushes there. When
  a stage (or fix) is ready, **Claude opens a pull request into `main` and
  merges it itself** (the owner gave standing permission for this), then tells
  the owner in chat that it's live. About 1–2 minutes later the game link shows
  the new version. Each merge is a save point; if a version breaks, fix it or
  revert that merge to go back to the last working version.
- After a merge, bring the work branch up to date with `main` before new work
  (fast-forward; never rewrite history).
- Show a small version label in the game so the owner can tell whether the
  phone is showing the latest version (phones can keep an old copy for a few
  minutes).

## Stage plan

Approved by the owner. Keep the status column up to date.

**Order from here** (owner agreed, after v0.29.0): finish **levels 4 and 5**
(3D, 3E) → **Android app** on Google Play (stage A) → iPhone app (optional)
→ **levels 6–9** as free updates. Why: five levels and five bosses make a
complete-feeling store launch (three levels ending in "coming soon" invites
"too short" reviews, which stay forever), while waiting for all nine would
take months; new worlds as updates keep players coming back. Until then the
game is shared by its link and the home-screen install.

| # | Stage | What's in it | Status |
|---|-------|--------------|--------|
| 1 | **First Flight** | Pixel-art ship over a scrolling starfield; full control layout (floating d-pad, Fire + Special, oversized touch areas, light-up, Android vibration); centred game screen clear of the iPhone cutout; "turn sideways" prompt; 3 basic enemies (straight, weaving, shooting); lives, score, game over + tap to play again; auto-pause when switching apps. | Done (v0.1.0) |
| 2 | **The Outer Belt** | Full level 1 (2–3 min of planned waves + asteroids); pickups (extra life, bombs, rockets, laser) + corner ammo icon; boss Rockjaw; level-complete screen; basic sound effects (shots, explosions, button clicks — iPhone feedback relies on sound). | Done (v0.10.3, after a full code review) |
| 3 | **Levels 2–5** | Rust Moon, Frostring, the ice planet, Ember Mines + bosses; tunnel walls you can crash into; new enemy types per setting. Built in steps, owner tests each: 3A level flow → 3B Rust Moon (3B-1 level, 3B-2 Siege Crawler) → 3C Frostring + Glacier Warden → 3D the ice planet + its boss → 3E Ember Mines + Drill Worm → wrap-up review. | In progress — 3A done (v0.11.0), 3B done (Rust Moon v0.12.1, Siege Crawler v0.13.0, owner fixes to v0.16.0); 3C done (Frostring world v0.17.0, its enemies v0.18.0, Glacier Warden v0.19.0, turning plates v0.19.1, review fixes v0.19.2); 3D: choices done (3D-0), step 1 built (v0.30.0: the White Front's world and six sky Wolves), step 2 built (v0.31.0: the ground Wolves, the Rocket Sled, the full 231-enemy level; review fixes v0.31.1), its music (v0.32.0, owner approved by ear), its boss Frostbreaker built (v0.33.0; three weak points v0.36.0; fairness rework v0.37.0, owner testing). **Next: 3E Ember Mines** (owner, after v0.67.0: "I want to add more levels"; then: the story first, `STORY.md`; the level's plan after it) |
| G | **Double detail** | Every picture redrawn with twice the pixels each way (owner chose "Option 2" after v0.19.2). Steps, owner tests each: 1 foundation, lettering, skies, shots/sparks/explosions, HUD, pickups and your ship (v0.20.0) → 2 level 1 enemies, rocks, Rockjaw → 3 Rust Moon set, spires, Siege Crawler → 4 Frostring set, slabs, Glacier Warden → 5 review. Then the ice planet (3D). | Done (v0.24.0) — step 1 (v0.20.0), step 2 (v0.21.0: level 1 enemies, cargo pod, asteroids, Rockjaw; review fixes v0.21.1–v0.21.2), step 3 (v0.22.0: Rust Moon set, spires, floor, Siege Crawler; review fixes v0.22.1, smoother stage 2 v0.22.2), step 4 (v0.23.0: Frostring's enemies and ice; v0.23.1: the Glacier Warden; review fixes v0.23.2), step 5 wrap-up review (v0.24.0; owner testing) |
| R | **The new look** (owner, after v0.37.0: "a complete redesign"; levels 1–3 look empty beside level 4, and "the design of the third stage sucks") | The game should look like a retro game made in 2026: pixel-art sprites, with modern depth, light, motion and impact around them. Plan agreed: **R0** a look sample of level 1 for the owner to judge (built, v0.38.0, behind the hidden test link `?look=4`; the normal game is unchanged) → **R1** effects for the whole game (light, staged explosions, deaths by type, hit feel) → **R2** animated enemies and ship, a level at a time → **R3** new backgrounds for levels 1 and 2 → **R4** Frostring's new design (3–4 concept pictures first; real iceberg shapes, not rectangles) → **R5** the four bosses redrawn and animated → **R6** level 4's lift, menus and HUD, review. What stays: rules, difficulty, hit areas, controls, music, saves. Level 5 and the store app wait for it. To settle from the sample: "no glow effects" becomes "warm soft light, never neon" (if the owner approves); how fine the art is (today's 2 pixels a game pixel, or 4); an "Effects: High / Low" option for slow phones. | R0 done: the owner likes the new design (after v0.38.0); they saw frames drop a little in heavy blasts, fixed in v0.38.1 (pictures painted ahead of need, lighter blasts, effects that scale themselves down on a slow phone, no pause on ordinary kills). Level 1's enemies in the new look: Crimson Blades tried (v0.38.2, owner's pick from a table of six) and taken out again at the owner's request; the Slate Raiders are back (v0.38.3). **Finishing level 1's redesign** (owner, after v0.38.3: "complete the redesign of the first level"; plan approved, art at NEW FINE): step 1 Rockjaw (v0.38.4, owner approved) → 2 enemy bullets and warnings (v0.38.5, owner approved) → 3 pickups, power-ups and specials (v0.38.6, owner approved) → your ship redesigned on the owner's request: the Corsair (v0.38.7) → 4 score bar and on-screen writing (v0.38.8) → 5 finishing (v0.38.9: your ship's respawn and low-health effects, Effects High/Low, speed check (level 1 from 0 / 60 / 120 s and Rockjaw on a 4x-slowed processor: 522 / 518 / 396 / about 416 frames in 30 s; Rockjaw within 2% of v0.38.8 run alongside), full review of everything since v0.38.3) → **stage review (v0.39.0)**: a code review of the whole new look from v0.38.0 and a played-through check of levels 1–4 in it; fixed: your ship's pictures painted as levels 2–4 start (they were painted mid-game, a stutter at your death blast), the sniper's aim line as thick as today's, a Special pressed during a big blast's pause no longer lost, one explosion sound per rock Rockjaw smashes, the look button never over the pause button, the boss bar's lights and the HUD's line ends tidy, a bomb's own flash kept, the level-clear count from the bonus really added, Rockjaw's death the same however fast a phone paints, the safety shimmer softer, popups below the score bar (owner testing). **Level 1's redesign is complete** on the test link. **The owner decided (after v0.39.0) to redesign the whole game before switching the new look on for everyone**: it stays behind `?look=4` until every level is done; on the day it goes live, the title badge, home-screen icon and link preview change to the Corsair. Next: level 2 (Rust Moon), level by level like level 1. Its enemies: the owner picked **A, the Dust Pirates rebuilt as models** (`js/rustmodels.js`; sheet `tools/look/rust-sheet.mjs`) over three other complete sets (B Scrap Crawlers, C Brass Nomads, D Sand Brood: `tools/look/rust-sets.js`, table `tools/look/rust-sets-sheet.mjs`; unused sets may suit later levels). **Level 2's redesign** (plan approved): step 1 its ten enemies (v0.40.0; speed on a 4x-slowed processor, 30 s from the start: 644 frames, against level 1's 589 in the new look and 913 in today's; the owner then saw the game lag when a bomb wiped out a screenful of enemies: **v0.40.1** fixed it, see the Look notes) → 2 its bullets and warnings (v0.41.0, owner approved) → 3 the canyon world (background, spires, floor; the owner picked concept "A: Dusk canyon" of three pictures, `tools/look/canyon-concepts.js`, sheet `tools/look/canyon-sheet.mjs`, over "B: Dust storm" and "C: Red night"; built v0.42.0, owner testing) → 4 the boss: the owner turned down the Siege Crawler's redesigns and picked a new boss, the **Mesa Titan** (see its entry; fight plan approved; its look traced from the owner's own painting, design 2; built v0.43.0; the owner then asked for our own pixel art: "the Brute", with new moves and screams, v0.44.0; the owner then asked to improve the Siege Crawler itself instead: its new look "the Invader", v0.45.0, and its weapons to match, v0.46.0; then a harder fight, v0.47.0; the fight made smooth, v0.48.0; its furnace fire aimed at you, v0.49.0; its cannon fires volleys, v0.50.0; a second weak spot in stage 3, v0.51.0) → 5 finishing (v0.52.0: smoother, the joins checked, stage review; brighter enemy edges offered and turned down). **Level 2's redesign is complete** on the test link (owner testing). Next: level 3, Frostring (its world first: the owner picked the Ring of Ice with the Frozen Heart's crystals from four concept pictures, built v0.53.0 → its enemies: four complete sets shown (`tools/look/frost-sets.js`, table and scenes `tools/look/frost-sets-sheet.mjs`: A Ice Harvesters rebuilt, B Furnace Guild, C Cold Guard, D Bone Hunters); the owner: "They all suck. You don't need to copy the original": **enemies in the redesign needn't keep the old sprites' shapes, ideas or sizes**; four fresh ideas shown next, four enemies each, drawn a new way (`tools/look/sculpt.mjs`; `tools/look/frost-fresh.js`, sheet `frost-fresh-sheet.mjs`: 1 Shatterborn, 2 The Abyss, 3 War Masks, 4 Night Talons); the owner then went back to the first four and picked **A, the Ice Harvesters rebuilt as models** (`frost-sets.js`, set A), over all of them; plan approved; the final set drawn as `js/frostmodels.js` (sheets `tools/look/frost-final-sheet.mjs`: the set, how they die, in the game's world), its grub, core drill and rivet dart touched up; owner approved, built v0.54.0) → their bullets and warnings (plan approved: they throw their tools; `js/frostbullets.js`, sheet `tools/look/frost-bullets-sheet.mjs`; owner approved, built v0.55.0; reviewed on the owner's request, v0.55.1) → the Glacier Warden redrawn (**looks only**: owner, after v0.55.1: "The fight was already tough. Focus on looks only"; its fight, health and hit areas stay exactly as they are; plan approved: three takes of today's shape in one picture (`tools/look/warden-designs.js`, drawn with sculpt.mjs, sheet `warden-sheet.mjs`: A Saw Crown, B Furnace Eye, my pick, C Ice Breaker); the owner picked **B, the Furnace Eye**; built with its weapons and effects, v0.56.0; the black screen fixed, v0.56.1; its eye centred, v0.56.2) → finishing (v0.57.0)). **Level 3's redesign is complete** on the test link (owner testing). Next: **level 4's lift** (plan approved after v0.57.0; the Wolves' and Frostbreaker's shapes and colours, all behaviour, the boss fight, difficulty and music stay; a picture for the owner before building each of steps 1-4, a test after each): 1 the world (finer mountains and ice, sunlight on the snow, softer smoke, bunkers and landing ships paler and hazier so the grey Wolves stand out: the biggest problem; lighter to draw, it paints nearly twice as much a frame as level 3) → 2 the nine Wolves (twice the detail, lit, brighter edges, glowing red eyes, burning engines, moving parts, each its own death) → 3 bullets and warnings (same shapes and colours, sharper, a little light, each its own "about to fire" flash) → 4 Frostbreaker (finer, a cannon that turns to aim, lit windows, smoking stacks, snow off its runners, damage by stage, better effects) → 5 finishing. Step 1's first picture, the same place drawn more finely, was turned down ("Today and New looks exactly the same"; lesson: a finer drawing of the same layout and colours doesn't read as new on a phone: change colours, sky and landmarks), so three really different battlefields were drawn (`tools/look/front-concepts.js`, sheet `front-concepts-sheet.mjs`: A Dawn Assault, B The Last Fortress, C The Frozen Sea); the owner picked **B**, built v0.58.0. Step 2, the nine Wolves: the owner turned down a Snow Roller whose cannon lay on its wheel ("the weapons should try to make sense"), so every weapon was checked against what it really does in the game and drawn firing (`tools/look/wolf-weapons.mjs`); owner approved, built v0.59.0 (owner testing). Step 3, their bullets and warnings: owner approved after a review of their size (the first drawing covered 2.4 times today's area), built v0.60.0 (owner testing). Step 4, Frostbreaker: owner approved the pictures, built v0.61.0. The owner: "This is the weakest boss", and measured it is (a pilot flying about without dodging loses 13 blocks a minute, against Rockjaw 34, the Siege Crawler 35, the Warden 24). A harder fight was planned and its three new attacks approved from pictures (`tools/look/frostbreaker-new.mjs <folder>`); built v0.62.0, its ice clearly warned v0.62.1, v0.62.2, its escort carries items v0.63.0, see its entry (owner testing). Step 5, finishing: v0.64.0. **Level 4's lift is complete** on the test link (owner testing). **The menus** (plan approved after v0.64.0): 1 buttons, panels and a calm full-width background (the hangar painting, very soft and dark) → 2 Levels as five tall cards, each world with its boss → 3 High Scores, Options, How to Play, Pause, Game Over, name entry → 4 the Corsair on the icon, link preview and both paintings (prompts for the owner) → 5 smooth changes between screens, checks. Every button does what it does today; its touch area is at least as big. Steps 1-3 built, v0.65.0 (owner approved the picture of all eight screens; owner testing). Step 4 started: the Corsair's icon (climbing out of a burning world's glow; `icon-mask-512.png` is the one for phones that cut icons round) and link preview are drawn and wait in `art/going-live/icons/` (`tools/make-icons.mjs corsair <folder>`; into `icons/`, the manifest's maskable entry and the paintings on the day it goes live); the title badge shows the Corsair in the new look already. The owner makes the two paintings in ChatGPT by editing today's (prompts `art/going-live/prompts.md`, the ship from four angles `corsair-reference.png`): opening screen first (done: the owner sent two, asked me to pick, and it's in as `img/title-cover2.jpg`, new look only, framed so its lower wing shows on phones and with TAP TO CONTINUE under its engine trail), then the main menu in the same chat (done: `img/menu-cover2.jpg`). Both built in, v0.66.0 (owner testing). Step 5, smooth changes and a check of every menu on Android, iPhone and tablet: v0.67.0 (owner testing). **The menus are complete** on the test link. Going live was offered and **put off by the owner** (after v0.67.0: "I don't want to go live right now. I want to add more levels"): the new look stays behind `?look=4`; don't offer it again until they bring it up or level 5 is done. Next: level 5 (3E). |
| A | **Store apps** | After levels 4 and 5 (owner, after v0.29.0): the game wrapped as a real app with **Capacitor** (all files, music included, packed inside: works offline, native feel, vibration on iPhone too). **Android (Google Play) first**, then iPhone (App Store) if the owner wants it. Claude makes the app build, privacy policy page, screenshots and store text; the owner makes the accounts and pays (Play $25 once; Apple $99 a year, iPhone builds done by a cloud service since there's no Mac). Google needs 12 testers for 14 days before a new account's first game goes public: the owner gathers them meanwhile. Check the stores' current rules before starting. Age rating about 17+/18+ (blood, swearing). | Planned, after 3E |
| 4 | **Levels 6–9** | Stormveil, Shipwreck Graveyard, Molten Deep, Hive World + bosses (two-phase Hive Mother); ending screen. Shipped as free app updates after the store launch. | |
| 5 | **Menus & Progress** | Title screen, pause button/menu, continue option, "Continue from Level X" remembered, Practice mode, high-score table on the phone. | Done early (v0.25.0 menus and saving, v0.25.1 boss checkpoint, v0.27.0 squadron-badge opening screen and vertical main menu; owner's "make it presentable" request) |
| 6 | **Music & Polish** | Warm retro music per level + boss music; screen shake, explosions, transitions; "Add to Home Screen" full-screen support (extra Claude suggested); final check on both phones. | Done early for levels 1–3 (v0.26.0: level and title themes, fades between menus and game, home-screen icon and full-screen app, link preview; v0.28.0 final review on both phone sizes; v0.29.0 all-new action music, recorded). New levels add their own music as they're built. |

Testing: Claude checks each stage on a simulated phone screen before handing
it over. The owner tests on Android; ideally the friend checks iPhone each stage.

## Code map

- `LESSONS.md` — the owner's preferences, lessons learned, stage
  retrospectives and a reusable recipe for future games.
- `STORY.md` — the story: heroes, villains, the nine missions with their conversations,
  how it's shown in the game.
- `index.html` — the page: canvas, the "turn sideways" screen, CSS.
- `js/main.js` — start-up, screen sizing, game loop, which screen is up
  (`mode`: menu / play / paused / over), the pause button, menu taps,
  applying options, full screen.
- `js/titleart.js` — the title badge (plate, lettering, trail, ship),
  painted pixel by pixel at double detail: `titleBadge()` (the opening
  screen, 208x144) and `menuBadge()` (the main menu, 104x48), each painted
  once; `paintBadge`/`paintSky` also make the link preview. Since v0.34.0
  also the opening screen's painted cover (`cover`, `drawCover`: loaded as
  the game opens, cropped to fill any screen, keeping the ship in view;
  main.js draws it behind everything, without the bezel) and `titleLogo()`
  (the lettering alone, 6 sharp pixels a game pixel).
  `img/title-cover.jpg` — the cover (JPEG, about 200 KB);
  `img/menu-cover.jpg` — the main menu's painting (v0.35.0, about 170 KB;
  `cover.menu`, `titleLogoStacked()`). `img/title-cover2.jpg`, `img/menu-cover2.jpg` —
  the same two with the Corsair, loaded instead in the new look (v0.66.0).
  `js/shipmodel.js` — your ship as a small 3D model, lit and drawn as
  pixel art from any angle (`renderShip`).
- `js/menu.js` — every menu screen (opening screen 'splash', main menu 'title', levels, scores, options, help,
  pause, game over, name entry, "to be continued", the test-link start),
  drawn in game pixels with our lettering; buttons act when the finger
  lifts on them. `js/save.js` — what's remembered on the phone.
- `js/menuskin.js` — (v0.65.0) the menus in the new look. menu.js still decides which
  buttons there are and what they do (`Menu.list`); `place` says where they go and
  `drawMenu` draws the screens (`SCREENS`), each painted once into one picture the size
  of the phone's screen and painted again only when something on it changes; what
  changes all the time is drawn on top (`LIVE`, `changes`). `menu.view`: how far left
  and right it may reach (main.js). `img/worlds.jpg`: the worlds' pictures, side by
  side, from `tools/look/bake-worlds.mjs <folder>` (then joined and saved as a JPEG:
  `ffmpeg -i <folder>/world%d.png -vf tile=5x1 ...`; a new level adds its own).
  `tools/look/menu-sheet.mjs <out.png> [w h safe look]`: every screen as it's drawn.
- `js/story.js` — (v0.68.0) every word of the story in the game: `CAST`, `MOODS`, `STORY[level]` (`brief`,
  `radio` calls with `at` / `by` seconds, `boss.arrive` / `boss.taunt`, `after`). A new level's story goes
  here and nowhere else. `js/talk.js`: a conversation in the hangar (`Talk`; menu screen 'talk', opened by
  main.js `brief` / `openTalk`). `js/radio.js`: the calls (`Game.radio`): `quiet()` finds the moment, `holds`
  makes a boss wait, `draw` the words (under enemies), `drawFace` the face in the left margin (main.js).
  `js/faces.js`: the people, `img/face-<name>.webp` (made by `tools/look/cut-faces.py`, then
  `tools/look/pack-faces.py`). audio.js: `sfx.talk(who)` (`VOICES`), `radioClick`, `hum`.
- `js/change.js` — (v0.67.0) smooth changes between screens in the new look: main.js
  sees that the screen or the game's mode is not the one last drawn, `beginChange` keeps
  a copy of the canvas, `drawChange` melts it away on top. `change`: on, dip (through the
  dark: main.js holds the game's clock), and x, y, a (how far off its place the new menu
  is and how solid: menuskin.js). `fade > 0` at that moment means dip. Nothing else needs
  to know: a new screen or button gets it by itself.
- `js/config.js` — version, game-pixel size (208×144), palette, player tuning.
- `js/layout.js` — where the game screen and thumb zones go (safe areas).
- `js/controls.js` — floating d-pad, Fire/Special, near-miss touch areas, drawing them.
- `js/feedback.js` — vibration (Android) and its strengths.
- `js/game.js` — game state: player, shots, enemies, pickups, collisions,
  damage/armour, lives, score, HUD, banners, level clear.
- `js/enemies.js` — enemy types (incl. asteroids, seekers, snipers, spinners,
  cargo pods; Rust Moon's cliff turrets, dust skimmers, mortar crawlers and
  shells, Rust Raiders; Frostring's Rime Guards, Cryo Layers and frost
  mines, Prisms and their shards) and how they move/shoot.
- `js/bosses.js` — Rockjaw (3 phases, 8 attacks, entrance, transitions,
  gory death).
- `js/crawler.js` — the Siege Crawler (3 stages, 7 attacks + paired attacks,
  entrance, transitions, death) and its mines and drones.
  `js/crawlerart.js` — its hull (3 damage looks) painted by code at double
  detail straight into its pixels; legs and cannon drawn each frame as
  lines, core hatch in half-pixel steps.
- `js/warden.js` — the Glacier Warden (3 stages, 7 attacks, plates that
  refreeze, entrance from a slab of ice, transitions, death) and its saw
  blades. `js/wardenart.js` — its body (3 damage looks), the saw ring in
  rotation frames, the six plates (whole, cracked, refreezing, hit; painted
  each frame into one small picture), the core (3 looks) and the thrown
  saw blade (rotation frames), all painted by code at double detail, plus
  the hit map (`wardenAt`, in whole game pixels) that says what a shot
  reaches.
- `js/weapons.js` — special weapons (bombs, rockets, laser), pickups, corner icon.
- `js/powerups.js` — automatic power-ups (shield, repair, spread, rapid,
  wingman), their orbs, timers and HUD icons.
- `js/waves.js` — enemy formations. `js/levels.js` — level timelines + runner.
  A level ends with a `'boss'` event or an `'end'` event (no boss: cleared
  once every enemy, including ones still due to arrive, has gone; 8 s max).
- `js/background.js` — starfield, sun, dust band, distant rocks, Rust Moon
  canyon (sky bands, mesas, walls, dust devils), Frostring (ringed planet,
  drifting snow) (per-level theme); the White Front hands over to
  `js/whitefront.js`: its world, painted once (`whiteFrontArt()`: sky,
  clouds, far view, snowfield strip, landing ships, searchlight beam; the
  far view painted into a pixel buffer for speed) and the live battle
  (`WhiteFront`, with its own dice: ships, tracers, flak, smoke, flags,
  snow; round puffs are pictures painted once per size). Terrain's
  `snow` option: the floor is solid there but drawn by the background,
  and shots stopping on it throw up snow.
- `js/wolves.js` — the Iron Wolves (level 4): their pictures (from
  `js/wolfart.js`, made by `tools/white-front/bake-wolves.mjs`; the normal
  size made from the sharp grid), the six sky types plus the Crest
  Bomber's bomb, the ground types (Shelf Skiff, Snow Roller and its
  charge) and the Rocket Sled with its rockets (`wolfRocket`: out of reach
  via `under`, draws its own column and ring; `WOLF_TYPES`, spread into
  `ENEMY_TYPES`), and their bullets (`tracer`, `rail`, `slag`, `flak`,
  `shard`, `slug`, `ice`), painted once in 16 headings or a few frames
  (`drawWolfShot`, which Game.draw calls for those kinds).
- `js/ironwolves.js` — (v0.59.0) the Iron Wolves in the new look: loads
  `img/iron-wolves.png` (`loadIron`, `forgetIron`), picks each one's frame
  (`POSE`), draws it (`drawIron`, `drawIronBomb`, `drawIronCharge`,
  `ironLaunch`) and breaks it up (`ironDeath`, `FALLS`); wolves.js calls it while
  the new look is on. `js/ironmap.js` (where every frame is) and the picture are
  made by `tools/look/bake-wolves-new.mjs` (25 s) from
  `tools/look/wolf-designs.js` (the sculptures; `FRAMES`: every pose, in the order
  `POSE` counts them; `WRECKS`: the pieces; `gun` / `at`: the model's muzzle and
  where the game starts the shot).
- `js/wolfbullets.js` — (v0.60.0) the Iron Wolves' bullets and warnings in the
  new look: `wolfBullets(k)` ({ shots, warn }, each set painted when first asked
  for), `wolfBulletSteps(k)` (a set at a time: ahead.js, or all as level 4
  starts), `wolfShot(k, kind, angle, t)`, `wolfAim`, `wolfRing`, `wolfColumn`.
  wolves.js draws the shots, lines and rings, ironwolves.js the flashes
  (`MUZZLE`: where each goes). `tools/look/bullet-sizes.mjs`: how big every
  level's bullets are drawn.
- `js/corsair.js` — your ship in the new look (v0.38.7): the Corsair's
  model, paint (`CORSAIR_MAT`), engine places and the parts that break
  away; models.js bakes it (bank frames, wreck, lives icon `lifeShip`).
- `js/rustmodels.js` — (v0.40.0) Rust Moon's Dust Pirates as models
  (`DUST` paints, `DUST_LOOK` light, one builder per enemy; helpers `rod`,
  `patch`, `prop`); models.js bakes them (`drifter_rust` ... `raider`,
  frames and wrecks) and `LEVEL_MODELS[2]` says which sprite each one
  draws; Game.modelOf / drawModel use it (frames by state: the bat's jaw,
  the turret's lid `e.lid`, banking, walking; `LAMPS` for their
  lights, `WOODEN` for splinters). `tools/look/rust-designs.js` re-exports
  them with the sheet's rows.
- `js/frostmodels.js` — (v0.54.0) Frostring's Ice Harvesters as models
  (`FROST` paints, `FROST_LOOK` light, one builder per enemy, `FROST_WRECKS`:
  the bits each breaks into); models.js bakes them (`LEVEL_MODELS[3]`; the
  Rime Guard in its crystal is `rimeIced`, painted by `icedGuard`), Game's
  `drawModel` picks their frames, `LAMPS` their lights. The side you see is
  built towards +z and turned round by `seen()`. Sheets:
  `tools/look/frost-final-sheet.mjs <set> <deaths> <scene>`.
- `js/frostbullets.js` — (v0.55.0) Frostring's bullets and warning sparks:
  `frostBullets(k)` ({ shots, sparks } by the shooter's sprite, each set
  painted when first asked for), `frostBulletSteps(k)` (paints them a set at a
  time: ahead.js, or all as the level starts), `drawFrostBullet`,
  `FROST_COLOR`, `FROST_LIGHT`.
- `js/furnaceeye.js` — (v0.56.0) the Glacier Warden in the new look: loads
  `img/furnace-eye.png` (hull in three stages, ring in 8 frames, eye, lids; made
  with `js/furnacemap.js`, where each piece is, by `tools/look/bake-warden.mjs`
  from `tools/look/warden-designs.js`), paints the plates, spears, blades and
  warnings (`furnaceStep(k)` a part at a time), puts it all on one sheet
  (`buildSheet`), and draws it: `drawFurnace`, `drawSpear`, `drawThrown`.
  warden.js uses it while the new look is on (today's look keeps wardenart.js,
  which still holds the hit map for both).
- `js/hud.js` — (v0.38.8) the score bar, special slot, boss bar,
  messages, popups, level banner, warning, name card and level-clear
  screen in the new look (`Game.drawHudNew` passes it what to show;
  `Game.updateHud` keeps when each health cell was lost and the boss
  bar's pale strip; `showToast(text, bad)` marks warnings); `drawText`
  takes a line weight for outlines.
- `js/frostbreaker.js` — Frostbreaker, the White Front's boss (3 stages,
  6 attacks in rounds of one or two, entrance through a snow drift, guard
  blades in stage 1, the overheat after full steam, death and a burning
  wreck), its
  pictures made from `js/landshipart.js` (baked by
  `tools/white-front/boss/bake-landship.mjs` from `landship.js`; parts
  are tagged there: `nose`, `mast`, `blade0/1`, `hole2/3`), its hit map
  (`scan`: blades first, the core only at heights no blade guards, then
  armour), and its helpers `cinder` and `frostWreck`.
- `js/flagship.js` — (v0.61.0) Frostbreaker in the new look: loads
  `img/frostbreaker.png` (`loadFlagship`, `forgetFlagship`; `fresh()`: is it being
  drawn), paints what it throws on one sheet (`pictures`, `flagStep(k)`), draws it
  (`drawFlagship`, `drawFlagWreck`, `drawFlagCinder`, `drawFlagDrill`), its pieces
  (`flingOff`), and turns the snow, sparks and scraps frostbreaker.js throws with
  the game's dice into its own (`restyle`, `scraps`). frostbreaker.js calls it
  while the new look is on and still decides everything, hits included. The picture
  and `js/frostmap.js` (where each piece is) are made by
  `tools/look/bake-frostbreaker.mjs` (50 s) from `tools/look/frostbreaker-design.js`
  (the sculpture; `ship({ stage, aim, core ... })`): a hull a stage, and only the
  pixels that change for everything that moves or lights up.
  `tools/look/frostbreaker-sheet.mjs <out.png> [scene ...]`: every attack, stage
  break and its death from the real fight.
- `js/crawlerart2.js` — (v0.45.0) the Siege Crawler in the new look, in
  three takes ('A', 'B', 'C'; the game uses 'B', the Invader): its body in
  three damage looks painted at fineness k (`crawlerBody`, the same outline
  as crawlerart.js except its angular turret, gun mantlet and back-deck
  guns: `solid2`), `crawlerFront` (A's hip caps), and drawn each frame
  `drawLegs`, `drawBarrel`, `drawCore`, `drawShadow`, `drawExtras` (A's
  aerial, C's smoke); crawler.js uses it while the new look is on.
  In the game (v0.48.0): `picLegs`, `picCore`, `picBarrel`, `picShadow`
  copy its moving parts from pictures (`movingParts(k)`, painted from the
  same drawing code).
- `js/stamp.js` — (v0.48.0) `stamp(ctx, m, key, x, y, w, h, paint)`: a piece
  made of many shapes that rarely changes, painted once at the screen's own
  size per state (`key`) and copied pixel for pixel after that. Use it for
  anything on the screen like that; never for something whose key changes
  every frame.
- `js/ice.js` — (v0.53.0) broken ice: `crystalShape(w, h, seed)` (a cluster
  filling a box, with `mask`: which whole pixels are ice; long ones get a row
  of hearts), `bergShape`, `IcePicture(shape, k)` (painted from the left a
  few columns at a time: `step(n)`, `all()`), `splinterArt(k)` (tumbling
  crystals), `CRYSTAL_BITS` (their colours). terrain.js: `crystals` (is its
  ice crystals just now), `inCrystal`, `drawCrystal`, `iceBits`.
- `js/fortress.js` — (v0.58.0) level 4's background in the new look: `fortArt(k)`,
  `fortStep(k)` (a piece at a time: ahead.js), `Fortress`, `drawStill` (behind the
  ending, menu.js). `Layer` in it paints a picture dot by dot (`all`, `poly` filled
  row by row, `wrap`: what runs off one end comes in at the other, `cell`: coarser
  dots for soft things). The storm and city are in `Strips`; the rest is copied
  through `device`. `tools/look/front-shots.mjs <out.png> [seconds ... boss]`: level
  4 as it's really drawn, at chosen moments.
- `js/icering.js` — (v0.53.0) Frostring's background in the new look (`ringArt`,
  `ringStep`; layers copied with canyon2.js's `device`).
- `js/strips.js` — (v0.52.0) `Strips`: a background's slowest layers kept as
  one screen-sized picture, repainted a strip a frame (belt2.js, canyon2.js).
- `js/ahead.js` — (v0.52.0) `paintAhead(level, k)`: the next level's pictures,
  a piece a frame during the level-clear screen (Game.draw calls it). A level
  given a new look adds its own list to `WORK` there.
- `js/crawlergear.js` — (v0.46.0) what the Siege Crawler throws, in the new
  look: `gear(k)` paints every picture once (as Rust Moon starts, from its
  `prepare`), and `drawDrone`, `drawMine`, `drawCrawlerShot` (the shell and
  the drones' bolts; Game.draw calls it), `drawWave`, `drawSpike`,
  `drawCrack`, `drawCrackTag`; v0.47.0: `drawMissile`, `drawFurnace` /
  `drawFurnaceCharge` (`beamHalf` is both what's drawn and what hurts),
  `drawLeapShadow`. An enemy type's `ownBlink` means its new-look
  drawing blinks its own warning (Game leaves out the ordinary blink).
  `tools/look/crawler-attacks.mjs <dir>` makes pictures of all 11 attacks,
  warning and hit, from the real game.
- `js/mesatitan.js` — (v0.43.0; the Brute v0.44.0; not loaded since
  v0.45.0) the Mesa Titan, Rust Moon's boss in the
  new look until v0.45.0 (`levels.js` `bossNew` / `bossOf(level)`: today's look keeps
  the Siege Crawler): its rig (`pose`: hands ease to where they're wanted,
  each arm reaches them by bending and telescoping), its pixel-exact hit
  areas (`thingAt`: crystals, the open eye or heart, stone), 7 attacks
  (`ATTACKS`: slam, throw, spray, backhand, breath, clap, grab, geysers,
  body; the double slam and chasing fists are slams grouped by `of`),
  rounds (`startRound`), hazards (rings, dust waves, the rock wall,
  backhand arcs, grab circles, geyser vents, fire-breath guides), its
  death, and its thrown tower (`titanTower`). Each attack marks when its warning starts (`a.warned`)
  and when it can hurt (`a.live`) for the tests; `forceRound` and
  `runningAttacks` are for the tests. `js/stalkerpics.js` paints its
  pieces from `js/stalkerart.js` (`piece`, `turned`, `solidAt`) and the
  things the fight adds (crystals, throat fire, heart, piston tubes,
  rocks, shards). `js/stalkerart.js` is baked by `tools/rust-moon/
  bake-titan.mjs` from our drawing `tools/rust-moon/titan-pixel.js`
  (`design(kind, stage)`, `paintPiece`; the traced painting's tools,
  `stalker-pieces.js` / `bake-stalker.mjs`, are kept for reference).
  audio.js: `sfx.scream(kind)`, `sfx.fire(dur)`, and `recordSfx(plan,
  seconds)` (records sounds to a buffer, for previews).
- **The new look (the look sample, v0.38.0; only drawn with `?look=2` or
  `?look=4` in the link, where a button beside the pause button switches
  TODAY / NEW / NEW FINE while you play)**: `js/look.js` (which look, and
  how fine its art: `look.k` pixels a game pixel); `js/model.js` (small 3D
  models drawn as pixel art from any angle: five shades with dither, a
  warm rim of light on the sun's side, coloured outlines; `Mesh` helpers,
  `rockMesh`, `renderModel`); `js/models.js` (your ship, level 1's
  enemies (the Slate Raiders; v0.38.2's Crimson Blades are kept in `tools/look/sets.js`) and asteroids as models, baked into animation frames the first
  time they're needed: `art(name, k)`, and tumbling wrecks:
  `wreckArt`); `js/fx.js` (light added on top of the picture, staged
  explosions, sparks, shards, wrecks, the split-second pause on a big
  kill; its own dice, never the game's); `js/belt2.js` (level 1's layered
  background; its far layers are repainted only every sixth frame). In
  `js/game.js`: `newDeath` (how each kind of thing dies), `modelOf` /
  `drawModel`. `js/rockjawart.js` (v0.38.4: Rockjaw as a 3D model; his
  pictures, 8 mouth steps x 3 damage stages, 16 roll turns and the two
  halves he splits into, are painted a slice at a time by `paintRockjaw`,
  which Game.draw calls: fast while the stage he's in, or about to reach,
  isn't painted, otherwise only in frames with time to spare; nothing of
  his is painted on the spot: `jawPicture` gives the nearest ready
  picture, or none and bosses.js draws his old one; `forgetRockjaw` frees
  them when another level starts). `js/bullets.js` (v0.38.5: level 1's
  bullets, the glints and the "!" tag, painted once at the look's
  fineness: `bulletArt(k)`, `drawBullet`). `js/gear.js` (v0.38.6: the
  orbs, capsules, shield bubble, drone and rocket pictures (`gearArt(k)`,
  painted as a level starts) and the bomb and laser drawn as light
  (`drawBomb`, `drawLaser`, `drawShield`); weapons.js and powerups.js call
  them in the new look; `fx.puff` is a rocket's exhaust). `renderSteps` in model.js paints a
  model a slice at a time (its pauses are counted in pixels looked at);
  triangles flagged `out` are skipped when facing away. `tools/look/
  sheet.mjs` (every model's frames as a picture)
  and `tools/look/shots.mjs` (screenshots of a level in a given look; it
  finishes Rockjaw's pictures before each). `LOOK=4` runs the level test
  in the new look.
  `tools/look/frames.mjs` (EFFECTS=low to measure with Effects: Low; LEVEL=2 for Rust Moon) plays a stretch live with the processor slowed
  and reports frame times and how many pictures were painted mid-play
  (v0.38.1: `Frames` paints each picture on first use, and `warm()`
  paints the rest a few a frame in the order the level needs them; `fx.q`
  thins blasts out by itself while frames come slowly).
  The speed test takes `LOOK=4 ONLY=1`.
  `js/canyon2.js` (v0.42.0): Rust Moon's dusk canyon in the new look
  (`DUSK` colours, `canyonArt(k)` its layers painted once, `paintPic`,
  `rampPix`); its spires, floor and spire shadows are in terrain.js.
  `tools/look/bomb-bench.mjs [look] [level]` (v0.40.1) plays the owner's
  slow moment live, slowed 4x (a screen of enemies and a bomb; PROFILE=1,
  SKIP=lights|blobs|... to leave one effect out); `tools/look/bomb-work.mjs`
  counts the same moment's drawing calls and pixels painted, which,
  unlike clock times on a shared computer, come out the same every run. Lesson from its first measure:
  stretching and smoothing a soft light every frame is what costs a slow
  phone; keep lights at several ready-made sizes and draw them unsmoothed.
- `js/terrain.js` — solid things in the way: floor strip, rock spires
  (Rust Moon), drifting breakable ice slabs (Frostring: `addSlab`,
  `canPlace`, `freeBand`, `slabAt`, `freeY`/`clearOfIce`); `solid()` for
  shots, `tallestOnScreen()`, `openAtEdge()`, `turretPerch()`.
  `spireImage(w, h, seed)` paints a spire at double detail; the floor is
  one pre-painted strip (`floorTile`) copied once per frame; `slabImage`
  paints a slab of ice at double detail, and its cracks are a picture
  repainted only when they change (`slabCrackImage`). New slabs are
  painted one per game step (several arriving together would make a
  hitch), and `warmUp()` paints a few unseen ones as an icy level starts
  so the browser has the painting code up to speed.
- `js/sprites.js` — pixel art as text grids (plus each level's own look
  for shared enemy types, e.g. Rust Moon's `RUST_ART`), and `HI_ART`: the
  double-detail grids (exactly twice the size and filling the same
  outline box; tests check).
  `js/rockart.js` — asteroids and Rockjaw drawn by code.
- `js/picture.js` — (v0.56.1) `newPicture(w, h)`: the canvas every painted
  picture is made on, which survives the graphics chip being reset. Tests that
  count pictures set `pictureWatch.made` (counting `createElement` misses them).
  A new level lets go of the last one's: `forgetModels(level)` (models.js),
  `forgetDevices()` (canyon2.js); `forgetStamps()` as a level is cleared.
- `js/font.js` — the lettering: our own smooth letters drawn as lines
  (paths on a 10x10 half-pixel grid), in the old 5x5 space.
- `js/detail.js` — double detail: `useDetail(ctx)` (the screen draws a
  picture's sharp `.hi` version in its place), `detailCanvas(w, h)` (paint a
  picture by code at double detail), `DETAIL`, `FINE` (half a pixel),
  `snapFine`, `crispOf(ctx)` (the transform as plain numbers, taken once
  per batch: reading a DOMMatrix makes garbage), `fillCrisp` (rows of a
  shape meet on whole screen pixels,
  so no faint seams show at scales like 7.5 screen pixels per game pixel),
  `pixels(canvas)` (paint a whole picture straight into its pixel data —
  much faster at start-up than one fillRect per pixel; it starts blank,
  `{ keep: true }` paints over what's already there) and `grit(x, y,
  seed)` (the shared speckle pattern for rock and rust).
- `js/audio.js` — all sound effects, synthesised in code (incl. boss roar,
  growl, jaw snap, inhale, splat).
- `js/music.js` — plays the recorded music: `startMusic(name)` (crossfades
  from whatever is playing; 'title' plays The Outer Belt's), `stopMusic`,
  `musicPlaying`, `preloadMusic(names)` (Game asks for its level's theme
  and boss song as it starts; only songs in use stay decoded, about 20 MB
  each), `musicState()` (for tests). Songs: `belt`, `rust`, `frost`,
  `front` (a level names its theme as `music` in levels.js) and `rockjaw`,
  `march`, `glacier`, `flagship` (a boss type names its song as `music`). It finds each
  file's opening hit to line up the loop, whatever silence a phone's
  decoder adds at the start.
- `js/tracks.js` — made by `tools/render-music.mjs`: each song's file (with
  a ?h= that changes only when it's recorded again) and its loop points.
- `music/source/soundtrack.js` (the instruments: drums, guitars, basses,
  synths, strings, brass, choir, reverb and echo) and
  `music/source/songs.js` (the eight songs, written bar by bar) — the music's
  code; not loaded by the game. `music/*.mp3` — the recordings.
- `tools/render-music.mjs [name ...]` — records songs into `music/*.mp3`
  and rewrites `js/tracks.js` (headless browser + ffmpeg; minutes per
  song, three at a time): folds the reverb ringing past the end onto the
  loop's start, takes a little deep bass off (phone speakers), sets every
  song to the same loudness (-14 LUFS).
- `manifest.webmanifest` + `icons/` — the home-screen app (opens full
  screen, sideways, with the game's own icon: your ship) and the picture a
  shared link shows (`icons/preview.png`, 1200x630, named in index.html's
  `og:` tags: the title badge on space). `tools/make-icons.mjs` redraws
  them from the game's art.
- `js/gore.js` — blood (creatures only), chunks/debris, stains, screen-glass
  smears, boss corpses; pixel-map pieces (teeth, wreckage) are painted
  once as small pictures (`pieceImage`).
- `js/blasts.js` — explosions: fireballs, shockwave rings, smoke, rock dust.
- `js/speech.js` — comic-book speech bubbles for talking bosses.
- `js/util.js` — small shared helpers (clamp, overlaps, pixel discs).
- `tools/set-version.sh X.Y.Z` — bump the version everywhere (do this for every
  release so phones fetch fresh files).
- `tools/smoke-test.mjs` — simulated-phone test (Android + iPhone sizes):
  `PLAYWRIGHT_PATH=/opt/node22/lib/node_modules/playwright node tools/smoke-test.mjs <screenshot-dir>`
- The smoke test's "menus" check (v0.25.0) plays every menu with real
  taps: the opening screen leads to the main menu (buttons found by name),
  options saved, the pause button, game over -> save score (a
  typed name) -> continue, the boss checkpoint (proven to fail without it), the level reached remembered, practice,
  "to be continued" -> table -> title, and all of it still there after
  reopening (proven to fail when the level reached isn't saved).
- The smoke test's "home-screen app" check (v0.26.0): manifest (full
  screen, landscape), every icon and the link preview at their stated
  sizes.
- The smoke test's "music" check (v0.29.0, in a browser allowed to play
  sound): all eight recordings decode, fill their loop and aren't silent at
  either end of it; the menus play The Outer Belt's; level 2 plays its
  theme looping; the boss warning switches to the Siege Crawler's song at
  once (it was loaded as the level started); level 4 plays its own theme, and its boss warning switches to Frostbreaker's song at once.
- The smoke test's "Frostbreaker rules" check (v0.33.0): a blade takes
  shots first, the core only through a gap and only while the cannon
  fires (both gaps), the searchlight only while it shines and the stacks
  only while they glow (v0.36.0), the ram charge never leaves the screen
  and comes back (v0.36.0), a bomb and the laser, rockets, every attack
  warns at least 0.3 s, flying over the ram charge is safe, no safe spot
  within 20 s of stage 3 (front, top, low, far left, over it, behind it),
  bumping costs 2; v0.37.0: a broken blade stays broken, stage 2 starts
  with no blades, the overheat after full steam takes hits only while it
  glows, and left alone for 90 s in each stage it never runs more than
  1 / 2 / 2 attacks at once, never starts a pair's second within 1 s, keeps
  out of the left (84 / 72 / 64 px) except when ramming, and steams at
  least 3 times in stage 3.
- The smoke test's "Siege Crawler in the new look" check (v0.45.0; it
  replaced v0.43.0's "Mesa Titan rules"): Rust Moon's boss in the new look
  is the Siege Crawler, its pictures are painted as the level starts and
  none during its fight, the fight (every stage) and its death draw them
  without a script error, and its core blocks shots while shut and takes
  them while open, its turret blocks; v0.46.0: its weapons' pictures are
  painted as the level starts and cover all of what hurts (the shell's and
  bolt's square at every heading, the dust wave's slope, the spike), and
  its 2 or 3 drones hover apart and all fire, wherever your ship is (proven
  to fail with the old shared spot). The level test (LOOK=4) expects the
  Siege Crawler on Rust Moon.
- The smoke test's "Siege Crawler's harder fight" check (v0.47.0): today's
  look keeps 210 HP; left alone 80 s a stage it runs at most 1 / 2 / 2
  attacks at once, a pair's second 1 s after the first, every round turns
  up, never 3 in a row with its core shut; a simulated pilot who sees
  everything 0.3 s late gets clear of the leap and the furnace beam from
  anywhere, one who does nothing is hit (the leap leaves a gap at both
  screen edges on purpose, so ships there are left out), and flying straight
  on doesn't escape the furnace's fire either (v0.49.0); the cannon's volley
  is 3 / 4 / 4 shells, hits a ship that stays put or flies straight on without
  killing it, and can be dodged (v0.50.0); stage 3 can be hurt 55-72% of the
  time and never shuts for more than 5 s, the turret's wound opens in stage 3
  only and takes hits only while open (v0.51.0); missiles can be shot down; jumping
  up never hurts; a stage break in mid-beam is clean; no safe spot within
  25 s of stage 3.
- The smoke test's "Siege Crawler's fight stays light" check (v0.48.0):
  through all three stages, under 260 drawing calls a frame on average and
  900 at worst, hardly any picture made mid-fight and no enemy pictures
  painted, and its moving parts look as they did drawn from scratch.
- The smoke test's "Frostring's world in the new look" check (v0.53.0): the
  ice drawn is the ice that stops shots, no wall has a hole the ship fits
  through, crystals are always painted as far as they can be seen, the rows
  of bergs join up, today's look still draws slabs, and level 2's clear
  screen paints all of it (the Glacier Warden too).
- The smoke test's "Frostring's enemies in the new look" check (v0.54.0):
  every picture at least 70% inside its enemy's box, all drawn in play and
  dying without a script error, the crystal cracks hit by hit, the grub's
  mouth, the drill's sight, the hauler's claws, an armed mine (and none
  bursting off the left edge, v0.55.1) and a Prism's
  two halves all show, nothing left to paint after the level's list, today's
  look unchanged.
- The smoke test's "Frostring's bullets in the new look" check (v0.55.0):
  every picture covers the square that hurts, each of the nine shooters fires
  its own and shows its own sparks, the Warden's icicles aren't touched.
- The smoke test's "Glacier Warden in the new look" check (v0.56.0): loaded and
  handed over before it arrives, spears and blades cover what hurts, its picture
  matches its hit map, the eye stays in the middle and glances up and down after
  your ship, all seven attacks and its death
  draw without an error, today's look keeps today's Warden.
- The smoke test's "leaving Frostring for level 4" check (v0.57.0): in both
  looks nothing of level 4 is left to paint after level 3's clear screen, its
  last line fits its panel, and only the level you're on is kept in memory.
- The smoke test's "White Front's world in the new look" check (v0.58.0): the same
  game with and without the scenery, its layers join up, its strips fit, nothing of
  it painted in mid-play, everything far off paler than the Wolves, the ending draws
  over it, today's look keeps today's battlefield.
- The smoke test's "Iron Wolves in the new look" check (v0.59.0): the picture is
  loaded as level 4 starts, every frame at least 55% inside its enemy's box
  (worst now 73%), all nine drawn from it doing everything they do, none painted
  mid-play, each breaking into its own pieces, the Flak Star's barrels in line
  with its shots, the same game drawn and not drawn, today's look unchanged.
- The smoke test's "Iron Wolves' bullets in the new look" check (v0.60.0): every
  picture covers what hurts, their average size stays between 20 and 31 square
  game pixels, all painted as level 4 starts and none mid-play, each Wolf fires
  its own and shows its own flash, today's look draws none of them.
- The smoke test's "Frostbreaker in the new look" check (v0.61.0): loaded and
  painted before it arrives, at least 88% of today's outline covered (now 92%),
  every attack in its stages drawn from the new pictures with none made mid-fight,
  its cannon and guns pointing the way their shots go, steam, shells and cinders
  covering what hurts, its pieces and wreck, the same fight drawn and not drawn,
  let go on another level, today's look unchanged.
- The smoke test's "Frostbreaker's harder fight" check (v0.62.0): today's look keeps
  270 HP and its old attacks; left alone 80 s a stage at most 1 / 2 / 2 attacks at
  once, a pair's second 1 s after, every round turns up, open 45-78% of the time;
  2 / 3 / 4 shells, never a kill from full health; a ship that stays put is hit, one
  that reacts 0.3 s late gets clear of the torpedo, steam and broadside (by following
  the white lines); its ice is shown at least 0.85 s before it flies (v0.62.1); a stage break stops its torpedoes; every escort carries exactly two items and drops them clear of the ship (v0.63.0); no safe spot within 25 s.
- The smoke test's "level 4 finished" check (v0.64.0): on levels 1 to 4 no bare edge
  shows while the screen shakes, the first pictures are handed over before they're
  needed, no boss line leaves a short word alone, the name cards fit, the ending draws
  (it fails on v0.63.0).
- The smoke test's "menus in the new look" check (v0.65.0): on an Android phone, an
  iPhone with its camera cutout and a tablet, with real taps: every button on screen,
  clear of the others, at least as big to a finger as in today's look and hit at its
  corners, every one doing its job, each screen painted once and not every frame.
- The smoke test's "smooth changes" check (v0.67.0): every change stepped a frame at a
  time, no frame does more than 45% of it (it fails with the melting switched off), each
  ends, a quick second tap works, a level starts only once the menu has gone, today's
  look has none.
- The smoke test's "the story" check (v0.68.0): real taps through the briefing, SKIP, told once, New Game tells
  it again; every line fits and has its letters and face; levels 1 and 2 with the radio on and off are the same
  game; each boss waits for the joke once (fails if it doesn't wait or it's repeated); the talk after leads through
  mission 2's briefing into level 2 with your score; nothing of it in today's look.
- The smoke test's "paintings" check (v0.66.0): in both looks each screen loads its own
  painting (one that failed to load would quietly show the old badge), and the parked
  ship's nose stays clear of the menu's buttons on phones.
- The smoke test's "graphics chip reset in mid-game" check (v0.56.1): the
  graphics process is killed in the middle of play, in both looks, and the
  whole picture must come back (proven to fail on v0.56.0).
- The smoke test's "smooth going in the new look" check (v0.52.0): on levels
  1 and 2 never more than one background strip is painted a frame and the
  strips fit together exactly; after level 1's clear screen nothing of level
  2 is left to paint; the death lines name the right world.
- The smoke test's "Rockjaw in the new look" check (v0.38.4): nothing of
  his is painted on the spot, all his pictures get painted, they cover at
  least 97% of the circle that hurts (shut, open, every stage, rolling),
  and a fight through every stage to his death draws only his new
  pictures and ends with both halves flying.
- The smoke test's "level 1 bullets in the new look" check (v0.38.5):
  every bullet picture covers the square that hurts, and each of the six
  shooters fires its own bullet and shows its own glint in the game.
- The smoke test's "pickups and special weapons in the new look" check
  (v0.38.6): every orb and capsule drawn from its new picture and still
  collected by flying into it; the shield, drone and rockets drawn from
  theirs; the bomb and laser run with no script error.
- The smoke test's "score bar and on-screen writing in the new look"
  check (v0.38.8): the lives drawn as the Corsair, a lost health cell
  noted, the boss bar's pale strip waits after a hit then eases down,
  banner, message, warning, name card and level clear draw without a
  script error, and today's look still draws its own.
- The smoke test's "Effects option and your ship's effects in the new
  look" check (v0.38.9): Effects only offered in the new look, saved,
  Low makes blasts lighter; the respawn streak and low-health smoke run
  without errors.
- The smoke test's "Rust Moon's enemies in the new look" check (v0.40.0):
  every frame keeps at least 70% of its picture inside the enemy's box,
  every frame and wreck paints, each of the ten is drawn from its model
  in play and dies without a script error, the turret's lid is fully up
  exactly while it can be hurt, the bat's jaw-open frames are used, and a
  tunnelling crawler is still its dirt mound.
- The smoke test's "Rust Moon's bullets in the new look" check (v0.41.0):
  every Rust Moon bullet picture covers the square that hurts at every
  heading and turn (the mortar's bomb its whole 4 x 4 box), and on level 2 each of the nine
  shooters fires its own bullet, shows its own powder flash, and the
  mortar's shell is drawn as the new bomb.
- The smoke test's "Rust Moon's world in the new look" check (v0.42.0):
  level 2 in the new look draws the dusk canyon, the new spires (their
  outline exactly today's), floor and spire shadows; the moving layers
  join up where they repeat; switching to today's look draws today's
  floor and spires, and back again. The level test counts a picture
  drawn no bigger than its own pixels on the screen as sharp (the
  canyon's screen-sized copies).
- The smoke test's "double detail" check: sharp pictures exactly twice
  the size and (except your ship) filling the same outline box, the screen
  draws them, the Siege Crawler's rock spikes and dust waves show no faint
  stripes at a screen scale like 7.5, the Glacier Warden is painted as
  Frostring starts (before it arrives), and every all-capitals string in
  the code uses letters the font has.
- `tools/level-test.mjs` — invincible autopilot plays levels 1, 2, 3 and 4
  with all four bosses (level 4 v0.30.0–v0.33.0: all nine Wolves
  appear, about 230 of them, the cargo pods, the loot gamble, the level
  clears; and each Wolf, left alone with a ship that doesn't shoot,
  attacks its own way with its own bullet) at high
  speed; checks pickups, specials, bosses,
  talking, stage bonuses, new enemies and level clears (same command
  style). It also draws every 8th step at double detail and fails if any
  picture is drawn without its sharp version, naming the line of code that
  drew it (v0.24.0).
  It freezes the live game loop (`window.__ember.frozen = true`; while
  frozen nothing moves, not even the background) and drives the game
  itself. The game's dice come from a seed, printed at the top of every
  run: a fresh one each time for variety, and `SEED=n` before the command
  replays a run exactly (v0.22.1; before that, rare failures couldn't be
  replayed). Its autopilot shoots open cargo pods ahead of it before
  chasing loose items.
- `tools/look/faces.js` — the story's people as sculpted portraits (drawn with sculpt.mjs):
  `PEOPLE` (each one's face numbers, paints and hair, hats, clothes), `MOODS` (calm, smile,
  shock, angry, sad), `portrait(name, { size, mood })`. Baked by `tools/look/faces-sheet.mjs
  <folder> <size> [name.mood ...]` (about 1 s each); pictures for the owner by
  `cast-sheet.mjs` (everybody) and `talk-sheet.mjs` (a briefing and radio calls over the real
  game). They look left; our side is drawn mirrored, on the left. Radio: the face in the side
  margin (ours left, theirs right), the words in a strip just under the score bar, drawn under
  enemies and bullets.
- `tools/look/film.mjs <out-prefix> [level]` (v0.55.1) — film strips from the
  real game (new look, levels 1 to 4): every enemy living, attacking
  (`-live.png`) and dying (`-die.png`), a picture every few steps. Look at them
  after any change to how an enemy moves or dies.
- `tools/look/boss-work.mjs count|time [look] [seed]` (v0.48.0) — plays the
  whole Siege Crawler fight (`LEVEL=3`: the Glacier Warden's) by hand-stepping and reports, for each stage and
  attack, drawing calls, paint, light, pictures and sound parts made
  (`count`: the same every run, also says which code draws the most) or
  milliseconds (`time`), and the slowest frames. About 20 s each. `FROM=60
  SECS=45` (and `LEVEL=1`) plays a stretch of a level instead (v0.52.0).
- `tools/look/duel.mjs <old folder> <new folder>` (v0.56.0) — two versions in one
  browser taking turns through the Glacier Warden's fight (`LEVEL=4`:
  Frostbreaker's): the clock to trust.
- `tools/look/gpu-reset.mjs` and `tools/look/gpu-live.mjs` (v0.56.1; run with
  `xvfb-run -a`) — a reset in mid-fight, and live frame times, in a browser that
  draws through a (simulated) graphics chip; the other tests' browser has none.
- `tools/speed-test.mjs` — how fast the game draws on a slow phone (six
  busy scenes, the White Front's added in v0.30.0, processor slowed 4x, frames in 3 s), and two steady numbers
  per scene (v0.23.0): drawing calls a frame and garbage (short-lived
  memory) a second. Every random number in the page is seeded and the game
  is frozen before the start tap, so the calls and garbage come out the
  same every run; frame counts vary by about 10, so average a few runs (or
  compare against a copy of the old version run alongside). Run it before
  and after any change to drawing and compare; v0.23.0: frames about
  128 / 124 / 120 / 95 / 90, calls 299 / 354 / 294 / 586 / 692, garbage
  4.4 / 3.1 / 3.0 / 4.5 / 4.5 MB a second; v0.23.1: the Glacier Warden
  341 calls, 4.2 MB; v0.24.0: calls 299 / 354 / 294 / 343 / 584, garbage
  4.0 / 2.9 / 2.5 / 3.6 / 4.3 MB (frames 35–47 on that session's slower
  computer, the same as v0.23.2 run alongside: frame counts only compare
  on the same computer); v0.28.0: calls 303 / 358 / 298 / 348 / 590 (+4:
  the pause button), garbage 3.8 / 2.9 / 2.6 / 3.7 / 4.4 MB; v0.30.0:
  the White Front 342 calls, 3.0 MB (frames about 107, like the Siege
  Crawler's on the same computer); v0.31.0 (the full level, rockets in
  the scene): 420 calls, 6.3 MB (frames 83–87 against the Siege
  Crawler's 97 on that computer; the extra garbage is the busier scene's
  explosions and number-crunching, nothing kept); v0.33.0: a seventh
  scene, Frostbreaker: 205 calls, 2.4 MB (frames 63 against the White
  Front busy scene's 65 on that computer).
  Rule: nothing big is repainted every frame if it never changes (paint it
  once into a picture), and no full-screen gradients per frame.
- The smoke test leaves full screen before turning the phone upright
  (v0.30.0: newer test browsers won't resize a full-screen window), and
  (v0.31.1) checks old saves get a newly added level unlocked; after
  reopening, it waits 0.9 s before tapping the opening screen (which takes
  taps after 0.4 s of its own: 0.5 s failed when loading was slow).
- `tools/serve.mjs` — the tests' tiny web server (this computer only; refuses
  paths outside the repository).
- Testing aids: add `?fps` to the URL to show, in the left margin, frames
  a second, how many frames came late while playing (each one is a small
  stutter) and the longest (v0.22.2: for the owner to check smoothness on
  the phone); add `?safe=62` to the URL to fake an iPhone camera cutout;
  `?start=boss` jumps straight to the boss with a laser loaded;
  `?start=60` starts 60 seconds into the level; `?level=2` starts on level 2
  (combine them: `?level=2&start=boss`); `?level=3` is Frostring,
  `?level=4` the White Front; `?look=4` (or 2) draws the new look's
  sample (level 1 has its models; other levels get its effects only). With
  `?level` or `?start` the title screen is skipped: a "TEST START" screen
  starts that level with one tap (and doesn't change what's saved beyond
  the level reached). Tests start a game with `window.__ember.play()`.
- `tools/frostring-look.json` — the owner's chosen Frostring designs (all
  nine).

## HOW TO WORK WITH ME — these rules apply for the whole project, every session
- I'm not an experienced coder. Assume I don't know the technical details, but work at full strength. Just keep me in the loop in language I can follow.
- Write to me in plain English. No jargon. If a technical term is worth using, use it and explain it in one line the first time.
- When you make a significant decision, tell me what you chose and why in a sentence or two.
- When I need to do something myself, give me the exact thing to type or tap, and tell me what I should see when it works.
- I'm working only from my phone, through the Claude app, with no computer. Every instruction and every test step must be something I can do on my phone.
- Don't assume I know the terminal, git, GitHub, package managers, or deployment. Walk me through anything I have to do.
- One thing at a time. Don't stack three decisions into one message.
- If I ask for something that's a bad idea, say so and tell me why.

## BUILD RULES
- Build it properly. Use the approach you'd actually recommend, and tell me in one line what you picked and what it gets us.
- Tell me when you go beyond what I asked (extra features, a refactor, a restructure) and what changed, so nothing surprises me later.
- The game and its menus must be genuinely well designed, modern, and feel great on a phone. It must work in Chrome on Android and Safari on iPhone.
- When you add a library or service, say in one line what it does and why.
- Never put passwords, API keys, or secrets directly in the code.
- After each stage works, save the progress in GitHub so we can go back if something breaks later, and tell me in plain English that it's saved.
- If you're unsure what I meant, ask instead of guessing.

## Working process (every session)
1. Read this file **and `LESSONS.md`** (the owner's preferences and what
   we've learned — read it before planning anything).
2. After each stage: stop, describe what was built in one short paragraph, and
   give exact phone test steps (what to tap, what success looks like, what
   failure looks like). Wait for the owner to test before moving on.
3. If something doesn't work: say what you're seeing and what you're trying.
   If going round in circles, say so and offer options, including going back
   to the last version that worked.
4. The owner also prefers: always ask before starting anything big.
5. Review every release yourself before handing it over (code review,
   verify findings, fix the real ones) — the owner shouldn't have to ask.
6. **At the end of every stage:** full code review + clean-up release, mark
   the stage done, and **update `LESSONS.md`** (retrospective, new
   preferences, new lessons, anything reusable for future games).
