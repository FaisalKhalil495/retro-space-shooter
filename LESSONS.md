# Ember Drift — what we've learned (owner preferences + lessons)

This file is the project's memory of **how** we work and **why** things ended
up the way they are. `CLAUDE.md` is the rule book (the *what*: settled
decisions and numbers). This file is the *why*: the owner's tastes, what was
tried, what was rejected, and the lessons that should shape every future
stage — and, one day, a system for building more games.

**When to use it**
- Read it (with `CLAUDE.md`) before planning any stage.
- Update it with **every release** (the owner asked for this in v0.14.2):
  new preferences go in sections 1–3, new lessons in section 4, progress in
  section 7.
- At the end of every stage also add a retrospective (section 7) and move
  anything reusable into section 8 ("Recipe for future games").

Last updated: v0.28.0, after the owner's questions about the music and real apps.

---

## 1. How the owner likes to work

- **Phone only.** No computer. Every instruction and test step must be
  tappable on a phone. Give direct links, including shortcut links
  (e.g. `?start=boss` to jump to the boss) — the owner asked for these.
- **Plain English, short, concrete.** Numbers help: "about 4 per run",
  "1 in 4 big rocks", "25% of the level". Tables comparing *now vs. new*
  were well received and the owner explicitly asked for them.
- **Plan first, then build.** The owner usually says "analyse the current
  state, then plan". Show what exists today (with numbers), then the plan,
  then ask "Do you approve?". Don't build before approval.
- **One decision at a time.** When a plan has a real choice in it, ask one
  clear question (with a recommendation) rather than a list of options.
- **The owner edits plans by reply.** Expect short corrections like
  "Don't show STAGE BROKEN" or "Keep the time 25%" — apply exactly that,
  restate the revised plan briefly, and carry on.
- **Ask when it's ambiguous.** "Keep the time the same. 25%" could mean
  several things — asking once (with options) avoided building the wrong
  thing. Don't guess on numbers the owner has opinions about.
- **"Review the new update" after almost every release.** The owner asks
  for a code review after nearly every change, and those reviews found real
  bugs every time. Lesson: **review every release before handing it over**
  (see section 5), so the owner gets the fixed version first.
- **Claude merges.** Standing permission: open the pull request and merge it,
  then tell the owner it's live and saved, with phone test steps (what to
  tap, what success looks like, what failure looks like).
- **Phones cache old versions.** Once the owner tested an old copy (v0.4.2)
  and sent a screenshot of it. Always remind them to check the version label
  in the corner, and how to reload (⋮ → circular arrow in Chrome).
- **Plays and reports what feels wrong in the world.** Most Stage 3
  changes came from the owner describing a scene ("tanks jumping on
  towers", "enemies coming from behind, too low to shoot"). Turn each one
  into a general rule for the whole level (and future levels), not a
  one-off patch — then check every similar enemy against it.
- **Expects the docs to stay current.** Asked whether this file was being
  updated with every release (it wasn't, for a few releases). Update both
  `CLAUDE.md` and this file in the same release as the change.
- **Watches the budget.** After v0.24.0 the owner said their weekly usage
  was running low and asked to make the game presentable to show people
  (menus, saving, "coming soon" for levels 4–5) before building more
  levels. Plan in a few big releases, keep pictures and messages tight.
- **Prefers plain over arcade conventions.** "Enter your initials" puzzled
  the owner ("What is this?"); high scores take a first name instead (up
  to 8 letters). Explain any genre convention, or skip it.
- **Asks "have you added X?" after big pushes.** After several releases
  in a row the owner lost track of what was in ("Have you added the
  music?"). Answer with a short table of what plays/happens where, plus
  why they might not notice it (phones stay silent until the first tap;
  the Options volume; the iPhone silent switch). Each release message
  should end with a one-line "what's new" list the owner can scan.
- **Thinking about real apps.** After v0.28.0 the owner asked how to turn
  the game into an Android or iPhone app. App stores are still out of
  scope (CLAUDE.md); the answer laid out both paths (Android: a $25
  account, a Google-approved web-game wrapper, offline play for the app
  only, a privacy policy, Google's closed test with testers before going
  public, a signing key that must never go on GitHub; iPhone: $99 a year,
  a Mac or a paid cloud build service, Apple's manual review) and
  recommended finishing more levels first, then Android. Waiting on the
  owner's decision whether to add it to the plan.
- **Wants to understand the systems.** Questions like "how often do power-ups
  appear?" or "what are we supposed to get in the boss fight?" deserve a
  real audit of the code, with numbers — that's how the supply-pod bug
  (weapons never arriving) was found.

## 2. Gameplay taste (learned the hard way)

**Difficulty**
- Wants it **hard**. "Classic" was "far too easy"; Rockjaw had to become a
  modern console-style boss ("God of War-like", menacing, many tricks).
- But hard must be **fair** and **survivable**: after the hard rework the
  owner asked for a health bar and power-ups; after "came very close twice"
  asked for help that adapts to need. Pattern: *raise the threat, then add
  smart help*, never just make things easier.
- Help should be **earned or needed**, not random: smart supply pods that
  read your state, a bonus for breaking each boss stage, more drops when
  badly hurt, no wasted Repairs at full health.

**What the owner wants more of**
- **Things that shoot back.** Asked twice for more shooters ("more enemies
  that fire bullets", "more of these [gunships]").
- **Dangerous environment.** Rock fragments should actually hurt in levels —
  but not in a way that feels cheap (they were toned down once when they
  felt unfair at the boss).
- **Longer levels** (~3 minutes before the boss) with **no calm breaks**.
- **Bosses with personality**: talking, taunting, swearing, reacting to
  pain — in **comic-book speech bubbles**, not as screen titles or narrator
  captions. But **never while you're dodging**: bubbles during attacks were
  "distracting" (v0.10.4). Talk only in pauses (entrance, stage breaks,
  after a kill) and keep bubbles out of the space between ship and boss.
- **Rewards for progress**: e.g. a bonus every time a boss stage breaks.
- **A gamble / mystery**: loot hidden in big rocks with **no visual tell** —
  "I need to guess which rock" makes it interesting.
- **Real, useful loot** — actual power-ups and ammo, not abstract currencies.

**What the owner rejected or disliked**
- **v0.5.0 asteroid rework → "level 1 feels boring", reverted.** It added
  many systems at once (streakers, boulders, treasure rocks with glints,
  meteor showers, an "Ember Crystal" currency + "Ember Surge", named level
  sections). Lessons: don't stack many new systems in one release; avoid
  abstract meta-currencies; don't slow the action down with "sections".
- **Glints / tells on loot rocks** — rejected twice ("I don't want glints").
- **Banners** like "STAGE BROKEN!" — rejected. Keep rewards quiet (a small
  floating "+1000") and let the action speak.
- **Blood everywhere** — "distracting". Replaced by explosions; blood only
  for living creatures, and lightly except for the boss.
- **Things that don't make physical sense**: pods firing from behind
  ("their asses are facing me, not their guns"). Enemies should behave
  plausibly — guns fire where they point.
- **Wasted rewards**: a Repair at full health, ammo for a full weapon,
  a pod that swaps away the weapon you're saving. Every drop should be useful
  at the moment you get it.

**Worlds must make sense (Stage 3, Rust Moon)**
- **Every object belongs to its setting.** "What the hell are rocks doing
  on this planet?" — asteroids belong to level 1's space belt. On a planet
  the same loot gamble came back as supply drones carrying crates.
- **Ground units stay on the ground.** Tanks must never climb towers; they
  dig under them instead.
- **Flyers never pass through towers** (v0.14.3): everything that flies
  lifts over rock; a diving pod crashes into it.
- **An enemy only fires when you could shoot back** — no turrets behind
  taller towers, no tanks shooting from cover, no shots from behind you.
- **Turrets are never hidden**: always perched at least as high as every
  tower on screen, so a straight shot reaches them.
- **Pickups are never stuck among the towers**: cargo pods fly above the
  tallest possible tower; drops always appear above rock.
- **Ambushes from behind come only while the towers are short**, and fly
  above them — a threat you can't fight back against is just unfair.
- **Wants a story that holds together** (after v0.16.0). Asked "am I
  invading their world or are they invading?" and liked: **you defend
  the worlds; the enemies are the invaders**, ending at their homeworld.
  Check every new level's looks and boss against that story.
- **Likes choosing from many options.** Asked to see more Frostring looks
  ("generate more options"): eight sets, shown as two detailed pictures
  plus one overview of all eight, worked well.
- **Every level must look like its own world** (v0.16.0). Level 2 reused
  level 1's enemies unchanged; the owner wanted them to look different.
  A recolour wasn't enough ("change the shapes as well"), and a first
  reshape in the same style was rejected; out of four complete themed
  sets shown side by side the owner chose the **"Dust Pirates"** (patched desert
  raiders with canvas sails). Personality and a story beat a tidy look.
- **Every enemy must fight** (v0.15.0). Harmless loot carriers (the
  supply drones) were "no fun — they don't fire, they just come towards
  me". Loot belongs on enemies that shoot back (now the Rust Raiders), so
  earning it is part of the fight.
- **No idle enemies.** A crawler that popped up between towers and did
  nothing looked broken. Every enemy on screen should be doing something
  threatening, or be out of sight.
- **Hard targets must still die quickly once open**: turrets felt "very
  hard to kill" until their open window and hit area grew (1.2 s to kill).
- **A boss's last stage must stay readable** (v0.37.0). Frostbreaker's
  stage 3 ran three attacks at once, each starting 0.65 s after the last,
  with 0.65 s of rest: the warnings piled on top of each other and the
  owner said it "fired everything all at once". Hard means faster and
  meaner, not more at once: at most two attacks together (one that fills
  the screen, one aimed at you), the second starting only after the
  first's warning is over, a real rest between rounds, room to dodge, and
  a regular moment to punish it (its overheat after full steam). Two
  attacks that do the same job (cinders and rocket columns, both falling
  from the sky) is one too many. Measure by the numbers, not just "how
  many blocks a minute": v0.36.0 out-hit the Warden and still felt unfair.
- **Plan health from measurement, not from a guess**: the 180 HP proposed
  for v0.37.0 made a 56-s fight, because a fairer boss also gives more
  openings; it went to 270 to keep the promised length (and the owner was
  told).

**Numbers the owner has set (and cares about)**
- Level 1 ≈ 3 minutes before the boss, in three parts.
- Spread Shot and Rapid Fire should each be running **about 25%** of the
  level — the owner wants *more pickups* but not *more uptime*.
- Big rocks hold loot 35% of the time; small rocks never.
- Gunships doubled; groups hover in lanes and fire in turn.
- (Full list: `CLAUDE.md` → Decisions.)

## 3. Look, sound and presentation

- Modern retro **pixel art**, muted warm palette (deep blues, ambers, dusty
  reds). **No neon, no glow.** Original art and sound only (no Nokia assets).
- **Explosions** are the main "juice": flash → fireball cooling cream →
  amber → red → smoke; bigger enemies add a shockwave ring and wreckage.
- **Colour language must stay consistent**: amber "A" = ammo everywhere;
  white light = survival pod; a pod's light always shows what it gives.
- **Nothing may hide a threat**: effects, smoke and speech bubbles are drawn
  *under* bullets, rocks, enemies and pickups.
- **Double detail** (v0.20.0 on): pictures have twice the pixels each way
  but the game grid, sizes and hit areas never change. The owner chose it
  after seeing the *same moment* three ways (today / sharper scene only /
  everything redrawn) and then the current boss before-and-after: show
  real game moments, not separate sprites, when the question is "how will
  the game look".
- Swearing is welcome in boss lines and death quips (adult game).
- **Sound effects** are synthesised in code (warm, filtered, 16-bit
  feel). **Music must sound like a serious action game, never a toy**
  (v0.29.0): the owner rejected the warm-retro themes ("childish") and
  three heavier style samples, then approved six pieces written fresh,
  each in its own genre that fits its world (dark synth, desert metal,
  cold movie tension, monster metal, industrial march, epic orchestral
  in 7/8). Distorted guitars, real-sounding drums, orchestra (strings,
  brass, choir), stereo reverb and minor keys did it; square-wave leads,
  bright chimes and a thin mono mix are what sounded like a toy.
- **The title is the game's face.** The owner rejected the plain title
  lettering and a "simple" ship picture, and asked for an iconic,
  stylised logo ("like Star Fox") with the ship built in. Six complete
  start-screen designs, each with its own hand-drawn lettering, settled it
  (the owner called them all beautiful, picked the squadron badge). The
  ship as a small 3D model drawn as pixel art gives a dramatic angle for
  any poster; the logo is painted once, never per frame.
- **Screens are split by job**: the opening screen is only the badge and
  "tap to continue" (no buttons); the main menu is a vertical column of
  buttons with a small badge beside it.

## 4. Things that went wrong, and the lesson from each

| What happened | Lesson |
|---|---|
| v0.5.0 rework rejected as boring | Change one system at a time; let the owner feel each change before adding the next. Cheap reverts (each merge is a save point) made recovery easy — keep it that way. |
| Boss supply pods almost never gave weapons | Priority chains starve later items when an earlier condition is almost always true (shield lasts 10 s, pods come every 20 s). Simulate real timings, not just the rule on paper. |
| Tests missed the supply-pod bug | The test shortcut (`?start=boss`) handed the player a laser, hiding the bug. Test the real path the player takes, not only shortcuts. |
| Bonus items vanished off-screen | Test extremes: the boss at the screen edge, the player dying at the same moment, the last life. Several bugs only appeared there. |
| A fix's test passed on the old code too | Prove a new check would have **failed before the fix** (temporarily revert, run, restore). |
| Pod light promised a Laser but gave Repair | Anything that *shows* a reward must use the same function that *decides* it. Decide rewards at pickup time ("decide when grabbed") so they're never stale. |
| Fireballs hid bullets | Draw order is a fairness rule, not just a looks rule. |
| Speech bubble hid behind the boss | Big bosses leave no "free" space; placements need fallbacks and must not jump frame to frame. |
| The level test sometimes raced the live game | A test hook that "pauses" the game must actually stop the live loop (`window.__ember.frozen`). |
| Owner played an old cached version | Version label on screen + reload instructions in every hand-over. |
| Ambiguous request ("25%") | Ask with concrete options instead of guessing. |
| Speech bubbles distracted mid-fight | Anything that asks to be read must happen when the player isn't busy dodging. Flavour goes in pauses, never on top of the action. |
| A quick self-review missed bugs a deeper one found (v0.10.4) | Self-review every release at the **deeper** level, not the quick one. |
| A new check couldn't fail (the test player never dies, so no kill line) | When adding a check, also break the code on purpose and confirm the check fails. |
| Turrets got stuck at the left edge once their spire scrolled away (3B-1) | Don't make one object follow another that can be removed; give each its own movement and only *read* shared facts (like the spire's height). |
| Adding a floor nearly changed level 1 (dust puffs and bouncing shards at the screen's bottom edge) | When a new level adds a shared rule, check what it does on the old levels too; guard it so levels without that feature behave exactly as before. |
| Floor turrets sat 1 pixel too low for the ship's gun to ever hit them (v0.12.0 review) | For every enemy that can't move, check the ship can actually line up a shot on it from somewhere it's allowed to fly. Now an automatic check. |
| A test kept a reference to the ship from before a level reset, so it could never fail | Tests must re-read game objects after anything that rebuilds them (reset, respawn, next level). Breaking the code on purpose caught it. |
| The Siege Crawler's open core was almost unhittable: shots clipped the armour a pixel in front of it (v0.13.0, before release) | **Time the boss fight on autopilot and compare with the last boss.** A fight 10x longer than expected meant a bug, not a balance problem. A weak point's hit area must reach the edge a shot arrives from. |
| A check on the flak gap passed on broken code only by luck (the gap's position is random) | When a rule depends on random positions, pin the worst case in the test instead of hoping the dice land on it. |
| The boss's knock-back assumed you were always in front of it | Knock-backs, pushes and "away from" moves must work from every side, including behind a boss — and must fully clear it, not just nudge. |
| v0.13.0 review: the cannon couldn't aim low and close, leaving a safe spot right where you shoot the core | For every boss, look for **safe pockets** (low in front, behind, on top) and check at least one attack reaches each. A boss's weak spot must never also be a safe spot. |
| Boss drawing used the game's dice for its wobble | Drawing must never use the game's random numbers, or tests stop being repeatable. |
| Whole-level review (v0.13.2): enemies hid inside spires, drops landed in rock, a shut turret could be rammed to death, rockets chased junk | When a new obstacle arrives (spires), check **every** moving thing against it — walkers, drops, homing weapons — not just the player and bullets. Armour rules must cover every way of doing damage, ramming included. |
| A check passed on the old code by chance (the boss sometimes wandered into the ship anyway) | Test the decision itself (where it's heading), not just an outcome that luck can also produce. |
| The owner: "what the hell are rocks doing on this planet?" — level 1's asteroids had been copied onto Rust Moon (v0.12–0.13) | **Every object must make sense in its setting.** When reusing a system on a new level, re-dress it for that world (rocks → supply drones carrying crates) and keep what the owner liked about it (the loot gamble). |
| Ground tanks climbed towers (my v0.13.2 fix for them hiding inside rock) — the owner: "they're supposed to sit on the land" | A fix must keep the enemy true to what it is. Ground units stay on the ground (dig under obstacles); and an enemy only fires when you could shoot back. Check a fix's side effects on the threat level too (shell count dropped 18 → 8 until movement was rebalanced). |
| Turrets felt "very hard to kill": a 0.9 s window, a 5-px target, 4 hits | Measure **time-to-kill for a player arriving at a random moment**, not just perfect play (3.1 s → 1.2 s after the fix). Small armoured targets need generous windows and hit areas. |
| 6 of 15 turrets sat behind taller towers; half the cargo pods flew low among the towers | Test the **whole level as played**, not just each enemy alone: simulate the timeline and check every target can be shot and every pickup reached. Turn layout rules into code (a pattern that enforces them), not just careful level data. |
| v0.14.1 review: v0.14.0's "turrets never hidden" rule depended on where the ship was, so a turret could still end up hidden once the ship moved; and "no spire taller than 74 px" was only a promise in the level data | "Never hidden" and "always reachable" rules must cover **where the ship can go next**, not just where it is now — make them depend on the world, not the ship. Enforce limits in code (`addSpire` clamps to `MAX_SPIRE`), not by careful data. |
| Ambushers from behind came in low among the towers, where neither side could shoot (v0.14.2) | A random lane must be chosen **against the world at that moment** (the tallest tower on screen), and timed events must suit the layout around them (ambushes now wait for short towers). |
| v0.14.3: the dust skimmer's "spire ahead" check looked behind it — it flies left, so "ahead" is the lower x | For anything moving right-to-left, double-check "ahead" and "behind" in the code. The whole-level check (no flyer ever inside rock) caught it; a one-enemy test wouldn't have. |
| v0.14.3 review: lifting every flyer to the same "clear of the tower" height stacked two gunships of a group exactly on top of each other when you flew low | A rule that moves many things to the same place (a safe height, an edge, a lane) can make them **pile up**. After such a rule, check that enemies don't end up hidden behind one another (the whole-level overlap audit found it). |
| Supply drones that never fired were "no fun" (v0.14.0 → v0.15.0) | When re-dressing a system for a new world, keep the *fun* as well as the reward: an enemy that can't hurt you except by bumping is filler. Check every new enemy against "does it fight back?" |
| A fair-play rule (crawlers don't fire from cover) left 3 of 9 crawlers never firing and 9 of 16 pop-ups pointless | When a rule **stops** an enemy from acting, measure how often it now does nothing at all, and fix *where it appears*, not just what it may do. |
| A scripted edit that cut out "everything from the drone up to the dust skimmer" also deleted the cliff turret sitting between them (caught at once by a test crash, fixed before release) | After any scripted edit, read the diff's summary first: a far bigger change than expected means something else was caught in it. |
| Raiders in a convoy each picked their own speed, so one could catch up and merge with the one ahead once both were lifted over a tower | Ships in a formation share one speed, or their spacing isn't guaranteed. Random per-ship variation belongs in looks or timing, not in spacing. |
| A whole-level check failed about 1 run in 12 (v0.15.0 testing): ambush lanes were picked at the warning, but a taller tower could scroll in before the pods arrived | **A test that fails "sometimes" is a real bug until proven otherwise.** Loop the test to catch the failure, find the cause, then write a check that reproduces it every time. Anything decided early (at a warning) must be re-checked when it happens. |
| Two rounds of enemy redesigns were rejected (a recolour, then new shapes in one style) before the owner chose from four different sets | For anything visual and subjective, **show several clearly different directions at once, in one picture**, with a recommendation, instead of one design at a time. Draft them in a scratch tool first (cheap to iterate), self-critique and redraw the weak ones before showing. |
| v0.17.0 (before release): enemies looking 48 px either way for ice saw no free height inside a corridor of ice walls and just held still, sitting inside a slab | A look-ahead wider than the stretch your fairness rule covers can find "no way" where there is one. When a wide search fails, fall back to the narrow one the rule guarantees. |
| v0.17.0: slabs drifted through each other (different speeds), and slid in from above onto slabs that had drifted under them during the warning | When adding a new kind of obstacle, check it against **itself** too, not just against the player and enemies. Things that wait (behind a warning) must keep moving with the world, or the world moves into them. |
| v0.17.0: a test kept a reference to the level's terrain from before a reset (the same trap as in 3B-1) | In tests, never keep game objects in a variable across a reset; read them fresh each time (`g.terrain`, not a saved `t`). |
| v0.18.0 (before release): Rime Guards stacked into one ship — a group's lanes squashed together at the top or bottom of the screen, back-to-back groups shared lanes, and the ice-dodging rule (faster) pushed two guards into the same gap | Every enemy type that hovers needs its own **keep-apart rule**, and it must work *alongside* the other rules that move it (ice dodging, edges): separating sideways as well as up/down. Run the whole-level overlap audit for every new type, not just the first one that stacked. |
| v0.18.0: the "about to thaw" flicker reused the hit-flash picture, so the guard turned into a solid cream blob | Don't reuse one signal for two meanings. A warning needs its own look (here: flicking between the ice shell and the gunship inside). Look at screenshots of every new effect, not just the test results. |
| v0.19.0 (before release): the Glacier Warden's saw ring surrounds its hub, and at first the ring (and the hub's rim) counted as armour for shots — so no shot could ever reach a plate or the core. Its fight on autopilot timed out with the boss untouched | **Time every new boss on autopilot as soon as it runs**, before polishing anything: a fight that never ends is a bug, not a balance problem (the same lesson as the Siege Crawler's core, again). For a weak point inside other parts, check the whole path a shot takes to it. |
| v0.19.0: the 4-pixel-tall laser kept clipping a neighbouring plate with its bottom edge instead of reaching the core through the gap it had cut | Decide what a shot hits along its centre line (as the player aims), not its whole height; keep the full height only for bumping into things. |
| v0.19.0: "blocks per minute" against a player who never dodges showed the first Warden draft was gentler than the Siege Crawler (15 vs 21), and its saw blades never hit anyone (all thrown off to the sides) | Measure a new boss's damage against the last boss with the same autopilot; each level should step up. Every attack should be able to reach a player who doesn't move. |
| v0.19.0: the owner asked "what is the point of the ice?" — once one plate broke, the core stayed open for good (my own timing had shown the core open 80% of the fight and I tuned health instead of asking why) | **Every boss part needs a reason to exist in play**: if a mechanic can be beaten once and then ignored, it's decoration. When a measurement looks odd (core open 80%), question the design, not just the numbers. Fixed by turning plates (the gap moves away), plates as its ammunition, and refreezing every gap. |
| v0.19.1 (before release): a refreeze clock that kept counting while nothing was broken refroze the first gap instantly; and with the hub turning, 10-hit plates turned away before breaking, smearing damage over all six (8 s to the first core hit) | Timers for "after X happens" must start when X happens. When a target moves, check its hit points against how long it stays in your sights. |
| v0.19.2 review: when the Warden's ice ran out, its blizzard still glowed and whined for a fan it couldn't fire | When an attack can come to nothing (no ammunition, no target), make sure its **warning** is skipped too: a warning that's followed by nothing teaches the player to ignore warnings. |
| v0.19.2 review: a Prism check failed about 1 run in 30 — the Prism bobs, and now and then it sat just above the test ship's fixed line of fire for the whole second | Caught by looping the one check 30 times. A test of "shoot the thing" must aim at it the way a player would (track it), not fire along a fixed line and hope. |
| v0.20.0 (design): a double-detail version of the old blocky letters looked almost exactly like the old ones — same stroke, same square shapes — so it wouldn't have delivered the "sharper, more modern" look the owner had approved in the mock-up | Check a design against the picture that sold it before building it. Here the fix was smooth letters drawn as lines (our own design), which match what the owner saw. |
| v0.20.0 (before release): the score's 1-pixel text shadow, fine for blocky letters, smudged the thin smooth letters into dark blobs; a slashed zero read like a row of "no entry" signs | Shadows and details sized for chunky pixels need halving at double detail. Look at the real screen (screenshots), not just the design sheet. |
| v0.21.0 (testing the tests): one "deliberate break" (painting a rock one pixel wider) didn't break anything — the normal picture grew with it, so the rule still held; and another (a misspelt picture name) crashed the check instead of failing it | A break must violate the rule the check is about, or it proves nothing. And a check should report a bad case as a failure with a reason, not fall over. |
| v0.21.0: "Frostring rules" failed once in a full run (two Rime Guards overlapping 0.63 s, limit 0.6) — a v0.18.0 behaviour bug, nothing to do with the graphics. Running that one check 30–100 times (several at once) and logging the guards' last second showed three causes: a newcomer pushing into a held spot, a leaving guard held back by the push meant to separate them, and jams against the screen edge between ice. The first two fixes each made a *different* rare case worse; the general rule (the newer guard backs out after 0.3 s) fixed all of them | Never wave a rare failure away as a flake: loop the check, log the moments before it, find the cause. Prefer one general rule ("whoever's newer gives way") over a patch per case, and re-measure the whole distribution after every change, not just the case you fixed. |
| v0.21.1 review: making gore pieces half-pixel maps (for Rockjaw's finer teeth) silently halved the player's wing wreckage, which still used a one-pixel map | When a shared drawing rule changes, find **every** user of it (grep), not just the one you're redrawing. |
| v0.21.1 review: painting Rockjaw and the rocks one rectangle per half pixel made the game take about 0.6 s longer to start on a phone-speed processor (measured with the CPU slowed 4x) | Measure start-up after adding art painted by code. Write pixels straight into the picture's data and work out shared parts once; it ended faster than before (0.33 s vs 0.42 s). |
| v0.21.1 review: explosions and the engine flame showed faint stripes — half-pixel rows fall part-way through a screen pixel at scales like 7.5, leaving seams | At double detail, rows of a filled shape must meet on whole screen pixels (`fillCrisp`). Zoom right into screenshots of effects, not just sprites. |
| v0.21.1 review: my first Rime Guard fix let a guard that was only making way get thrown out of the level, sometimes still frozen | A rule that removes or changes an enemy must only blame the one causing the problem, and should let it come back once the problem's gone (now: it backs out until clear, then holds again). |
| v0.21.2 second review: with the processor slowed 4x the game drew about half as many frames as before double detail (64 vs 110 in a busy scene), yet the game's own code was only ~1 ms slower — the cost was the browser *painting*: mostly a full-screen sky gradient I'd added (one setting alone: 68 → 116 frames), plus the sun as 300 rows every frame | Measure frames per second on a slowed processor, not just how long our code takes; switch parts off one at a time to find the cost. Paint anything that never changes once into a picture (sky strip, sun, shot bodies) and copy it. Now level 1 draws faster than before double detail. Kept as `tools/speed-test.mjs`. |
| v0.22.0 review: several of Rust Moon's hand-drawn sharp sprites came out a little smaller than the normal ones (the drawing shrank inside the same canvas), so shots could hit empty space around them; level 1's sniper had the same slip, unnoticed since v0.21.0 | A sharp picture must fill **exactly** the same outline box as the normal one, not just the same canvas size. Now a test compares the outline boxes, and it caught the old sniper the first time it ran. |
| v0.22.0: speed checks of the same code differed by up to 10 frames from run to run, enough to look like a slowdown that wasn't there | Average several runs, or run the old version alongside, before deciding a change made the game slower. |
| v0.22.1 review: the Siege Crawler's new rock spikes and dust waves, built from half-pixel rows every frame, showed faint stripes — the very seams fixed for explosions in v0.21.1, back in new code | A lesson only sticks if a test enforces it. Any shape built from half-pixel rows or columns each frame uses `fillCrisp`; the smoke test now renders the spikes and waves at a 7.51 scale and fails on any stray colour inside them (proven on the striped version: 40 bad pixels). |
| v0.22.2 (owner): "the game stuttered a little" in the Siege Crawler's stage 2. The simulated phone couldn't show it (its software drawing makes every frame slow), but counting showed stage 2 made 3.5 MB of short-lived garbage a second (phones pause to clear it up) and stomp frames made 1,100 drawing calls: the stomp's spikes were 150 strips each, and every helper call read the screen's DOMMatrix, which creates garbage on each read | When frame timing can't be measured faithfully, measure what doesn't depend on the machine: drawing calls per frame and garbage per second (CDP sampling heap profiler, counting collected objects too). Fixes: read the transform once per batch as plain numbers (`crispOf`), paint repeated shapes once as pictures. Down to 2.0 MB/s and 490 calls. Added a `?fps` meter so the owner can show us stutters on the real phone. |
| v0.23.0 (sheet): my first drafts of six Frostring enemies drifted from the owner's chosen designs — new shapes, and grey bodies where the originals were amber hazard paint — because I drew them from scratch with shape tools | Double detail means the same design with more detail. Redraw on today's layout, row by row (old row r → new rows 2r and 2r+1), keep the colour balance, then add detail; compare old and new at phone size before showing anyone. |
| v0.23.2 review: the Glacier Warden's pictures were painted the moment it arrived; at double detail that froze the game for about 2 s on a phone-speed processor (it was already 0.6 s before) — a stutter right as the boss fight starts | Never paint big pictures mid-game. Paint them as the level starts (a boss's `prepare()`), and make the painter fast: test each shape once per spot, only inside a box round it, and read edges from that (2 s → 0.25 s, pixel-identical). Time any painting by code with the processor slowed 4x. |
| v0.23.2 review: the redrawn saw blade was smaller than the circle that hurts you, and the blizzard's warning streaks had been thinned to half | A redraw can quietly break fairness. Check that every hazard's drawing still covers the area that hurts, and that every warning is at least as easy to see as before. |
| v0.23.1: redrawing the Glacier Warden risked moving what shots hit: its plates, core and armour are judged from the same shapes the picture is painted from | Keep the hit map in whole game pixels and paint the picture from the same shapes at half-pixel centres; then check old against new on every pixel, plate combination and turn of the hub (4 million checks, no difference) before trusting the fight tests. |
| v0.23.0: the speed test's new "garbage a second" read 1.5 one run and 3.6 the next for the same code: the scene played live, with different explosions each time | Make a measurement repeatable before trusting it: seed every random number (Math.random too, before the page loads), freeze the game before the start tap, step it by fixed amounts. Now call counts come out identical run to run. |
| v0.22.1 review: the level test failed one run in thirty, and re-running the same start didn't repeat it: the "repeatable" test used real random dice, and the background kept rolling them while the test had the game frozen | A test with randomness must print its seed and be replayable with it. With a seed, the failing run (28) replayed exactly, and a trace showed the real cause in a minute: the autopilot, not the game. Then 80 seeds in a row passed. |
| v0.21.2 second review: round shapes sat a quarter pixel off-centre (orbs spilled half a pixel past their box), and the wingman drone's outline had a notch | Small geometry slips show at double detail; check shapes against the box they're meant to fill. |
| v0.24.0 review: Frostring still had a 50 ms hitch (processor slowed 4x) when an ice wall arrived: several new slabs were painted in the same game step, and the warm-up painted two small slabs, not enough to get the browser's painting code up to speed | Spread painting over several frames (one new slab per game step, drawn at once only if it's needed on screen first), and make a warm-up do the real job at full size a few times. Worst hitch 51 → 28 ms. |
| v0.24.0 review: the speed test drew about 38 frames in every scene, against 90–128 at v0.23.0, for old and new code alike: this session ran on a slower computer | Frame counts only mean something next to the old version run on the same computer at the same time. The drawing calls and garbage numbers don't depend on the computer. |
| v0.24.0 review: three hazards that weren't redrawn at all — sniper rounds, icicles and the Siege Crawler's dust wave — were drawn smaller than the area that hurt you (the wave hurt across a box above its slope) | When checking fairness, check every hazard in the game, not only the ones just redrawn. Make the hurt area follow the drawing (the wave now hurts only under its slope) or the drawing cover the hurt area. |
| v0.24.0 review: "anything still blurry?" was a one-off script I'd have had to remember to run | Turn a good one-off audit into a permanent test: the level test now draws every 8th step at double detail and fails, naming the line of code, if any picture is drawn without its sharp version. |
| v0.25.0: building menus as a picture sheet first and then as real code would have meant drawing everything twice | Build the menu screens as the real module from the start and render the picture sheet from it: the owner saw exactly what they got, and changes (names instead of initials) were made once. |
| v0.25.0: the first menu draft had sub-lines spilling past their buttons and help text running into the next column — invisible until rendered | Render every screen at its real size and look before showing anyone; text in our 6-pixel letters needs counting (characters x 6 game pixels). |
| v0.25.0: the Game Over buttons waited 1 s after opening (so a finger still holding Fire can't hit one) — and also after coming back from saving a score, where nothing was being held, so taps were silently ignored | A safety delay belongs to the moment it protects, not to every opening of the screen. The menus check plays every path with real taps, which is how this showed. |
| v0.26.0: the new music couldn't be listened to here, only measured | Measure what you can't hear: an analyser on the music bus gave each song's loudness (themes about 0.024, bosses 0.029), so the themes sit just under the boss music. The owner's ears decide the rest. |
| v0.26.0: the "every letter exists" check failed on note names like 'F#5' in the music | A check that scans all source text needs to know which text is never shown; say why where it skips a file. |
| v0.26.0: the link preview said "THREE WORLDS. THREE BOSSES. MORE COMING SOON" — the owner: "What the hell is this?" They don't want players told up front how many levels exist | Never advertise how much of the game is unfinished; say it at the end of the last level only. The level list now hides the coming-soon slots (they look locked) until level 3 is finished. |
| v0.26.0: the owner disliked the title lettering and wanted something iconic, "like Star Fox", with the ship built in | For the one image people see first, show several complete designs as real start screens (with the buttons in place) and let the owner pick; style can be borrowed, never a real logo. A small 3D model of the ship, drawn as pixel art, gave any angle cheaply. The owner liked all six and picked the squadron badge. |
| v0.26.0–v0.27.0: the owner rejected a poster of the plain in-game sprite ("simply showed my ship") and then the title lettering ("I hate the font") | For presentation pictures, a scaled-up sprite isn't enough: give the hero image its own art (a detailed model, a dramatic angle, a designed logo). Ask what "iconic" means to them by showing options, not by describing them. |
| v0.28.0: the owner asked whether the music was in, two releases after it shipped | People don't read changelogs closely. Say plainly how to notice each new thing (and what could hide it, like silent-until-tap audio), and keep a scannable "what's new" at the end of every release message. |
| LESSONS.md fell several releases behind | Update the lessons in the same release as the change, every time. |
| v0.29.0: "Music sucks. It's not a baby toy" — and three style samples (rock / synthwave / space opera, one shared tune) were rejected too | One tune in three costumes still sounds like one piece. Write each piece fresh in a genre that fits its world, let them sound different from each other, and send recordings to judge by ear (measured for loudness and phone-speaker balance first, since I can't hear them). |
| v0.29.0: the heavy instruments that made the music good took 4–12 minutes to record one minute of music on a server: a phone could never play them live | Write music as code but ship recordings made from that code (a rule change the owner approved): quality without a cost while playing. Keep the loop seamless by folding the reverb tail onto the loop start, and line up the loop from the file's own opening hit, not from what the decoder reports. |
| v0.30.0: the White Front preview's far view took almost a second to paint on a processor slowed 4x (thousands of single-pixel fillRects) | Paint big pictures made pixel by pixel into a pixel buffer first and put it on the canvas in one go: 934 ms → about 200 ms for the whole world, painted once as the level starts. |
| v0.30.0: in the real game, the distant landing ships (scenery) were as big and dark as real enemies | Anything in the background that moves like an enemy must be hazed with the sky's colour (more the further away), so the player never dodges scenery. Same rule as the pale wrecks. |
| v0.30.0: the autopilot shot every Needle Wing and Crest Bomber before it fired, so "every enemy fires its own bullet" couldn't be checked in a normal run | Check each enemy's attack on its own, left alone with a ship that doesn't shoot back, as well as in the full level. |
| v0.30.0: the smoke test crashed on this session's newer test browser (it won't resize a window that's full screen, which a tap on the game asks for), for the old version too | When a test fails, run the last released version through it the same way before blaming the change. Fixed in the test (leave full screen before turning the phone). |
| v0.31.0: the plan promised "harder than Frostring"; a non-dodging autopilot first said the White Front was easier (34 bullets a minute against 59: most Wolves died before firing), then gave numbers that swung 20% between identical runs | Measure difficulty with enough runs (8 seeds) and nothing random in the autopilot, and split the damage by cause: a third of Frostring's came from crashing into ice, which a person steers round. Then tune toughness and timing (not the approved behaviours) until the enemy-caused damage is clearly higher. |
| v0.31.1 review: a phone that had beaten Frostring before level 4 existed still had Frostring as its furthest level, so the new level stayed locked behind Frostring and its boss | When content is added to a game people have already finished, check what their saved progress unlocks. Save what was cleared, not just how far they got, so new levels open for players who'd finished. |
| v0.30.0: the White Front's battle (smoke puffs, snowflakes) cost 600 drawing calls a frame, the most of any scene | Pre-paint round puffs once per size and draw each with one call; put every same-coloured speck in one path. 602 → 342 calls. |
| v0.34.0: the owner found the drawn pixel title "does not look great" and asked to have ChatGPT paint one | A painted cover works on a pixel game's opening screen (like a box cover) if the game's own lettering goes on top (AI pictures garble words) and only that screen changes. Write the prompt for the owner (no text, dark space for the title, our palette, original design), then check the result against our rules: the first one's ship was someone else's (a Star Wars look) and not the player's ship, so it was redone with a screenshot of ours attached. Show a mock-up on the real screen before building. |
| v0.35.1: making Frostbreaker "a little bit" smaller (8%) shrank the gaps in its guard too, and its fight went from about 100 s to 145 s on the autopilot | When a boss is resized, re-check its hit map and re-measure the fight: a weak point a few pixels tall loses a whole row to rounding. Keep the gaps the same size in pixels (not in proportion), then retune its health. |
| v0.35.1: the owner asked to see the smaller boss beside the old one before it was built, but it had already gone live | Any change to how something looks goes out only after the owner has seen it beside the current one and said yes, even a "small" resize. Show the picture first, build after. |
| v0.36.0: the owner didn't enjoy Frostbreaker: one small place to hit pinned them low in front, and its ram charge drove off the left edge and came back from the right | Give a big boss weak points at different heights, each open while its own attack fires, so the player moves all over and every attack is also a chance. Ground vehicles must obey the world: they can charge, brake and reverse, but never vanish off one side and reappear on the other. |
| v0.35.0: for the main menu, two looks reusing the cover (dimmed behind see-through buttons, or beside a dark panel) were offered; the owner asked ChatGPT for a menu picture of its own and chose that | A screen with buttons wants its own picture, composed for it: tell the painter where the buttons and title go (here: right third dark and plain, upper left calm). Asking in the same ChatGPT chat kept the style and the ship the same. A second scene of the same ship (waiting in a hangar, after the cover's battle) makes the screens tell a story. |
| v0.33.0: Frostbreaker's core couldn't be hit at all at first: the painting's own lower plough sat in front of the bottom of the muzzle, and the muzzle's dark rim counted as armour | For a weak point inside a traced picture, print a map of what a shot hits at each height (blade, core, armour) before tuning anything; then decide the guard's shape from it (the blades now guard exactly the heights where the core can be seen). |
| v0.33.0: a first measure said Frostbreaker's fight lasted 116 s and the Warden's 115, but they came from different autopilots | Compare bosses only on the same autopilot, several seeds each (here: 91 s vs 93 s), then tune. |
| v0.33.0 self-review: a welding drone following its ship off-screen during a ram charge was dropped by the game without dying, and the ship would never send another | A helper that follows its owner must leave (and tell its owner) when the owner goes somewhere it can't follow; don't rely on a death hook for things the game can remove silently. |

## 5. Our working process (what works)

1. **Read** `CLAUDE.md` and this file.
2. **Analyse the current state** with real numbers from the code.
3. **Plan** in plain English with a now-vs-new comparison; one question;
   wait for approval.
4. **Build** in small, focused changes on the work branch.
5. **Test**: lint, the simulated-phone smoke test (Android + iPhone sizes,
   fake camera cutout), the autopilot level test, and screenshots of
   anything visual. Add a check for every new rule.
6. **Self-review before hand-over** (new from Stage 2's lessons): run a
   code review on the change, verify each finding, fix the real ones, and
   only then release. The owner shouldn't have to ask.
7. **Release**: bump the version (`tools/set-version.sh`), update
   `CLAUDE.md`, pull request, merge, fast-forward the branch.
8. **Hand over**: what changed (plain English), phone test steps with
   links, what success and failure look like, and that it's saved.
9. **End of stage**: full code review of the whole game, clean-up release,
   mark the stage done, and update this file.

## 6. Technical notes worth keeping

- **No engine, no build step**: plain JavaScript modules + HTML canvas,
  served as-is by GitHub Pages. Every import carries `?v=X.Y.Z` so phones
  fetch fresh files after each release.
- **Fixed game resolution** (208×144 "game pixels") scaled to the phone,
  with a fixed physics step (1/120 s) for steady behaviour on any phone.
- **Controls**: floating d-pad on the left half, big Fire/Special on the
  right, oversized touch areas, safe-area insets for the iPhone camera
  cutout, vibration on Android and sound feedback on iPhone.
- **Everything drawn in code**: sprites as text grids, rocks/boss painted by
  code, synthesised sound and music — tiny and instant to load.
- **Enemy types are plain objects with optional hooks** (update, draw,
  onDeath, hitTest, aimPoint, onScreen, contactDamage…). New enemies and
  bosses plug in without touching the core loop. Supply pods and stage
  bonuses live in the game core, so every boss gets them.
- **Tests**: Playwright drives a real Chromium on simulated phones; an
  invincible autopilot plays the whole level at high speed (and checks
  every picture it draws is sharp). The lint
  config is kept outside the repo (in the session scratchpad) — consider
  adding one to the repo so it's always available.
- **Ground (`js/terrain.js`)**: a level with `floor: N` gets a solid floor
  strip and rock spires (`spires` pattern). Everything on the ground
  scrolls at `GROUND_SPEED`; `terrain.solid()` stops shots on rock. Levels
  with `floor: 0` behave exactly as before. The Ember Mines' tunnels will
  build on this.
- **Boss toolkit** (from building the second boss): a boss is a plain enemy
  type with modes (enter → intro → taunt → fight ↔ transition → dying),
  a moveset per stage that never repeats the last attack, attacks as small
  functions that return true when done, and a warning flag for each
  attack that the tests can read. Shared help lives in Game (supply pods,
  stage bonuses, talking rules, player hitbox). Measuring each boss on
  autopilot (fight length, how long the weak point is open) keeps
  difficulty steps honest.
- **Terrain-aware enemies** (v0.14.3): a type marked `flies: true` is
  lifted over rock by the game core (`Game.keepAboveRock`, 10 px clear);
  `liftsOver(e)` and `onLift(e, d)` let a type opt out for a moment or
  shift its own planned path. `terrain.tallestOnScreen()` and
  `turretPerch()` let patterns choose lanes and perches that suit the
  towers on screen right now.
- **Double detail without touching game logic** (v0.20.0): every picture
  keeps its normal-size canvas (so all measuring code is unchanged) and
  carries a sharp version as `.hi`; one wrapper on the screen's drawing
  context (`useDetail`) draws the sharp one in its place, including part-
  of-picture draws (wreckage). Pictures painted by code use
  `detailCanvas(w, h)`, which paints in game pixels at double resolution.
  No game rule, speed or hit area had to change, and every old test still
  applied.
- **Per-level difficulty**: `shotSpeed` on a level scales every enemy shot
  (Rust Moon 1.1). An enemy whose gun isn't at its front-middle gives a
  `muzzle(e)` so the warning blink shows in the right place.

## 7. Stage retrospectives

### Stage 1 — First Flight (v0.1.0)
Built the foundation: ship, starfield, the full console-style control
layout, safe areas, "turn sideways" prompt, three basic enemies, lives,
score, game over, auto-pause. The owner approved the controls quickly
("controls are fine") — the up-front care on touch controls paid off.

### Stage 2 — The Outer Belt (v0.2.0 → v0.10.3)
The longest stage by far: about 20 releases, almost all driven by the
owner playing on the phone and reporting how it felt.
- v0.2–0.3: level 1 + Rockjaw built, then made **Hard** ("far too easy"),
  boss rebuilt as a 3-phase, 8-attack console-style boss; gore and
  swearing added.
- v0.4.x: health bar + automatic power-ups ("much more difficult now"),
  smart supply pods at the boss, gentler rock fragments.
- v0.5.0: big asteroid rework — **rejected and reverted**.
- v0.6.x: longer level (~3 min), Sniper and Spinner, more shooters,
  dangerous level rocks, gunships doubled.
- v0.7.x: pods only fire forwards, explosions instead of blood, loot in
  rocks.
- v0.8.x: loot only in big rocks (35%, no tells), no wasted Repairs.
- v0.9.x: boss pods take turns (survival / weapon) — fixed specials never
  arriving at the boss.
- v0.10.x: Rockjaw talks in speech bubbles; bonus for breaking each boss
  stage; full code review and clean-up; Stage 2 done.

**What worked:** short feedback loops (play → report → plan → build →
play); numbers in plans; reverting quickly when something felt wrong;
reviewing every release.
**What to do better in Stage 3:** self-review before hand-over; change
fewer things per release; test edge cases (screen edges, deaths, last
life) from the start; carry Stage 2's preferences into the first plan so
fewer rounds are needed.

### Stage 3 — Levels 2–5 (in progress, v0.11.0 → )
- 3A, v0.11.0: moving between levels (score, lives and special carry on).
- 3B-1, v0.12.x: Rust Moon — canyon floor, rock spires, cliff turrets,
  dust skimmers, mortar crawlers.
- 3B-2, v0.13.x: the Siege Crawler (3 stages, 7 attacks, stomp → ground
  spikes); a whole-level review found enemies hiding in rock, drops in
  rock and rockets chasing junk.
- v0.14.0: owner fixes — rocks replaced by supply drones, turrets never
  hidden, cargo pods above the towers.
- v0.14.1–0.14.2: tanks stay on the ground and dig under towers, only fire
  when you can shoot back; turrets much quicker to kill.
- v0.14.3: no flyer passes through a tower; ambushes from behind wait for
  short towers and fly above them.
- v0.14.4 (review of v0.14.3): gunships in a group no longer stack into
  one when lifted over a tower.
- v0.15.0: supply drones replaced by **Rust Raiders** (armed fighters
  carrying the same loot gamble); crawlers tunnel under rows of towers and
  only come up (and only arrive) where they have room to fire.
- v0.16.0: Rust Moon's own look, the **Dust Pirates** (sail skiffs, dust
  bats, sand galleons, kite gliders, harpoon guns, windmills), chosen by
  the owner from four sets.
- Story chosen: you defend the worlds; the enemies are the invaders.
- 3C-0: Frostring's look, the **Ice Harvesters**, chosen from eight sets
  (asked for more options after the first four).
- v0.17.0: the Frostring world: breakable drifting ice slabs (always a
  way through, never ice through ice, enemies steer round, items never
  inside), the ringed-planet backdrop, the Harvester look and a 3-minute
  timeline with the existing enemies. Built fairness rules in from the
  start (Rust Moon's lessons) and checked the whole level 26 times
  before the first hand-over.
- v0.18.0: Frostring's own enemies (Rime Guard, Cryo Layer with frost
  mines, Prism with shards), from the chosen designs. Every one fights
  back and every shot is warned; checks for each rule were broken on
  purpose to prove they catch it. Screenshots and the whole-level audit
  found two problems (stacking guards, a blob-like flicker) before
  hand-over.
- After v0.18.0 the owner said they'd pictured an icy *planet* (a
  Hoth-style ground battle), not a comet ring. Rather than rework
  Frostring, they chose to keep it and add the ice planet as a new
  level 4 after it (9 levels in all). Lesson: when a level's setting
  could be read two ways ("an icy world"), show a picture of the setting
  itself early, not just its enemies.
- v0.19.0: the Glacier Warden. The owner picked from four designs, asked
  for a mix of two (B's fins + D's claws), saw three mixes side by side
  and went back to the original B. Showing the mixes quickly was still
  right: it settled the choice in one round. Timing the fight on
  autopilot caught a boss that could never be hurt, and comparing
  damage per minute with the Siege Crawler caught one that was too gentle
  — both before the owner saw it.
- v0.19.1: the owner spotted that the Warden's ice plates had no real
  purpose. Redesigned with their approval: the plates turn, the core is
  only reachable through a gap facing you, the ice is its ammunition, and
  every gap refreezes. Tuned on autopilot to the core being open 35–40% of
  the time and the fight still about 1.2x the Siege Crawler's.
- 3D-0 (after v0.29.0): the White Front's choices took many rounds of
  pictures: ChatGPT art was tried and dropped for an all-code look (one
  consistent game), the owner's own enemy paintings were traced shape by
  shape and drawn sharp, the artillery was redesigned four times by feel
  ("not following the laws of gravity", "too slow", "it only blasts where
  its aim appears"), and every enemy got its own bullet. A playable
  preview page (not a still picture) is what let the owner judge feel.
  Lesson: check the real play screenshots, not only the sheets (an old
  bullet look survived in the preview because of a copy-paste slip).
- 3D-1 step 1, v0.30.0: the world and the six sky Wolves in the real game
  (the behaviour ported from the preview the owner played; the pictures
  baked into text grids by a tool, so the game loads no tracing code).
- 3D-2 step 2, v0.31.0: the ground Wolves, the Rocket Sled and the full
  231-enemy level. Porting from an approved preview was quick; the work
  was in measuring that the level is really harder than the last one.
- 3D music, v0.32.0: the White Front's theme, approved by ear on the first
  recording. Choosing a rhythm no other song used (12/8) kept it distinct
  even though it shares instruments with the other songs; measuring
  loudness and the bass/middle/treble balance against the approved songs
  before sending caught nothing this time, but it's cheap insurance when I
  can't listen myself.
- 3D boss, v0.33.0: Frostbreaker, from the owner's own painting. The
  owner rejected all eight designed bosses and brought a picture of what
  they wanted; tracing it shape by shape (as with the Wolves) kept their
  design exactly while the game's look stayed consistent. The fight plan
  was approved in words first ("the hard version"), then built to it and
  measured against the Warden on the same autopilot.
**So far:** the owner's feedback has been about the world making sense
(rocks on a planet, tanks on towers, enemies through towers) and about
fairness (hidden or unreachable enemies) rather than raw difficulty.
**For 3C/3D:** design each new level's enemies around its terrain from the
start, and run the whole-level checks (reachable targets, nothing inside
rock, pickups reachable) before the first hand-over.

### Double detail (done, v0.20.0 → v0.24.0)
- Step 1 (v0.20.0): foundation, lettering, skies of all three levels,
  shots, sparks, explosions, HUD, pickups, power-up orbs and the player's
  ship. Pictures first (letters + two ships), owner picked ship B; then
  built in one release. New checks were each proven to fail on a
  deliberately broken copy (wrong-size picture, screen not wrapped, a
  missing letter, the wrapper drawing at the wrong size).

- Step 2 (v0.21.0): level 1's seven enemies (hand-drawn at double
  detail), the asteroids and Rockjaw (painted by code in half-pixel
  steps). The first draft of the sheet had a pod that looked like a smiley
  face and a weaver that was just a cone — caught by looking at the sheet
  before sending it. Rockjaw's open-mouth fangs used to point into his
  jaw; at double detail they point into the mouth as intended.

- Step 3 (v0.22.0): Rust Moon's thirteen sprites (hand-drawn), the spires
  and canyon floor, and the Siege Crawler (painted by code). The review
  before release found ten slips, all fixed: half the new sprites were
  drawn a little smaller than their hit boxes, the cannon's light side
  flipped when it aimed down, a line setting leaked into other drawing,
  faint seams in the floor tiles and the hull's panel lines, and leg
  joints sitting a quarter pixel off. A new outline check then found the
  same slip in level 1's sniper (half a pixel short) from step 2.
  The owner's review request (v0.22.1) found more: the stomp's rock spikes
  and dust waves were striped (the v0.21.1 seam lesson hadn't been applied
  to these new shapes), crack edges blurred, the floor moved in whole-pixel
  jumps under smoothly gliding spires, and the level test failed about one
  run in thirty because its autopilot chased loose items while a slow
  cargo pod crossed the screen unopened.

- Step 4 (v0.23.0 → v0.23.2): Frostring's twelve sprites (hand-drawn on
  the old layouts after a first draft drifted from the chosen designs),
  ice slabs and their cracks, the Rime Guard's shell, and the Glacier
  Warden painted by code with its hit map checked pixel for pixel. The
  review found the Warden painted as it arrived (a 2 s freeze on a
  phone-speed processor), a saw blade drawn smaller than its hurt circle
  and thinned blizzard warnings; all fixed, and boss pictures are now
  painted as the level starts (`prepare()`).

- Step 5 (v0.24.0), the wrap-up review: a permanent check that every
  picture drawn during all three levels is sharp (it found nothing left,
  and was proven to fail on a deliberately blurry enemy); Rockjaw's pupil
  moved onto the half-pixel grid (it was smeared); three hazards whose
  drawing was smaller than the area that hurts (sniper rounds, icicles,
  the Siege Crawler's dust wave) fixed so you can see what hits you;
  spinning debris painted once as pictures; new ice slabs painted one per
  game step after a warm-up (the worst Frostring hitch halved); the Siege
  Crawler fight down from 686 to 584 drawing calls a frame. Start-up time
  unchanged (about 2 s on a slowed processor).

- **Looking back on double detail**: it worked because the game's rules
  never had to change — every picture kept its normal-size version for
  measuring and carried a sharp one for drawing. The cost was in the
  small things: seams, quarter-pixel slips, sprites a little smaller than
  their hit boxes, pictures painted mid-game, and hazards redrawn smaller
  than they hurt. Each was found once by looking closely and then made a
  test, so it can't come back. Showing the owner every picture sheet
  before building kept the designs theirs.

### Making it presentable (v0.25.0 → v0.28.0)
- The owner, short on weekly budget, asked to make the three finished
  levels feel like a complete game to show people before building more.
  Plan: 3 releases (menus and saving; music and polish; final review),
  one decision at a time, pictures before building.
- Built: an opening screen (the squadron badge with the ship), a vertical
  main menu, level select for practice, high scores with first names on
  our own keyboard, options (volumes, vibration, blood), a pause button
  and menu, game over with Continue and a boss checkpoint, a "to be
  continued" ending, level and title music, fades, a home-screen app
  icon and a link preview. Smoke test plays every menu with real taps.
- What the owner corrected: initials ("what is this?") became first
  names; the link preview must not count levels; the first title
  lettering was disliked, and six real start-screen designs (with the
  buttons in place) settled it at once.
- Reusable: see "Making a game presentable" in section 8.
- v0.29.0, the music redo: the owner found the music childish. Six new
  pieces (three levels, three bosses) written as code, approved by ear
  from recordings, then shipped as recordings (about 1 MB each) because
  they're too heavy to play live. The menus play The Outer Belt's.

### The new look (started after v0.37.0)
- The owner asked for a complete redesign: "a retro-style game created in
  2026". Looking at all four levels side by side showed why: level 4 has a
  living world, levels 1–3 are small sprites on an empty dark screen,
  enemies are single still pictures, every explosion is the same three
  circles, and nothing gives off light.
- R0, the look sample (v0.38.0): sprites made from small 3D models drawn
  as pixel art (your ship already was, for the title badge), so they bank,
  spin, flap and tumble as wrecks; warm light added on top; staged
  explosions; deaths by type; a seven-layer background. Built behind a
  hidden test link with a button to flip between today's look and the new
  one, so the owner judges it on their own phone at real speed.
- Lessons so far: 3D-made sprites need the finer art (4 pixels a game
  pixel) to read well: at today's 2 they turn to mush, while hand-drawn
  sprites hold up. Scenery must be pushed back hard (hazed towards the
  sky's colour, cool and dim) or it looks like the rocks that can hit you.
  Measure speed on the slowed-down test early: the first version drew at a
  third of today's speed, and the cure was in how lights are drawn, not in
  having fewer of them.
- The owner liked the sample and reported "occasional drops on frames"
  when a lot blows up. Measured, the cause was not the blasts themselves:
  310 animation pictures were being painted in the first 40 seconds, each
  the first time an enemy appeared or died (the worst frame took 617 ms on
  the slowed-down test). Lesson (the Glacier Warden taught it once
  already): **never paint a picture in the middle of play**; paint ahead,
  a few a frame, in the order the level needs them, and have a test count
  pictures painted mid-play. A deliberate split-second pause on every big
  kill also reads as a stutter: keep it for the huge blasts only.
- Enemy sets: the owner asked for more designs to compare, picked
  "Crimson Blades" from a table of six (v0.38.2), then saw it in play and
  asked for the previous design back (v0.38.3, the Slate Raiders). Lesson:
  a still picture in a table isn't the same as the set moving in the game.
  Next time, offer a short play of the top two (the test link's look
  button can switch sets) before building one in, and keep the old set
  one switch away so going back is quick.
- Finishing level 1, step 1, Rockjaw (v0.38.4): three designs on one
  sheet (shut, open, last stage, and at play size beside the ship); the
  owner chose "Faithful" over my pick. Lesson: for a boss players already
  know, offer the faithful remake alongside the bold ones; it may win.
- A boss-sized 3D picture takes about a third of a second to paint on a
  phone. Painting it in slices (a generator that pauses after a fixed
  amount of work, counted in pixels looked at, not triangles: a few huge
  triangles were one long slice) and placing points with plain arithmetic
  (thousands of small objects a picture made the browser pause to tidy
  up) kept every slice short. Even so, painting every frame slowed a slow
  phone's fight by a fifth; painting only in frames with time to spare,
  and fast only when the picture is needed now, cost nothing measurable.
  Never paint on the spot: show the nearest picture that's ready.
- Step 2, bullets (v0.38.5): the first draft had the pod's and the
  gunship's bullets as two red capsules, and the sniper's looked like a
  sausage; looking at the whole set side by side before sending caught
  it. Lesson: for "each one different", check shape *and* colour pairwise,
  and give heavy shots a heavy shape (a teardrop fireball) rather than a
  bigger copy of a light one. The owner approved the fixed sheet as it was.
- Your ship (v0.38.7, the Corsair) took five rounds of four designs. The
  owner liked round 1 best but said only "another round"; I then asked
  which way to lean ("less like a plane, more glowing energy, bolder"),
  which led to armoured starships ("too techy"), then "actual aircraft"
  led to tailless next-gen jets (none liked); shown round 1 again, the
  owner said "I like these more" and picked from a round made like it.
  Lessons: when a whole round is turned down, first ask which design came
  *closest* (and what to keep from it) before changing direction; words
  like "futuristic" or "techy" mean different things to each of us, so a
  picture of what they like (theirs, from a film, or ChatGPT) beats more
  direction questions; keep every round's sheet so the owner can point
  back at one. Also: a craft seen side-on is mostly its side view; a
  tailless jet is a sliver from the side, so judge designs at play size.
- Step 4, the score bar (v0.38.8): the owner didn't answer the first
  sheet (the ship redesign came up in between); redrawing it with the
  new ship before asking again kept the decision about what they'd
  actually see. A yes/no question with two buttons got an answer at once
  after a long open question had gone unanswered: on a phone, offer taps.
- A test that fails on code from an earlier release (the bomb's glow was
  drawn from a picture too small for it, v0.38.6) is still ours to fix in
  this release, not to wave through as "pre-existing".

#### Level 1's redesign, finished (v0.38.4 → v0.38.9) — retrospective
- What it took: five steps planned (Rockjaw, bullets and warnings,
  pickups and specials, score bar and writing, finishing), plus one the
  owner added on the way (the ship: five rounds of designs). Every step
  started with a comparison sheet, today beside new, cut from the real
  game, and nothing was built into the game until the owner said yes;
  the owner approved four of the five sheets as they were.
- The sheets that worked best were made by drawing the real game with
  the new code switched on (the HUD, the ship effects), not by mocking it
  up: what the owner approves is exactly what ships, and drafting the
  real code first cost nothing extra.
- Each step ended with the full tests, a level playthrough in the new
  look (LOOK=4) and a slowed-phone frame count; frames stayed within
  normal variation the whole way (about 485–492 per 30 s at level 1's
  busiest stretch).
- The end-of-stage review (code review over v0.38.3..v0.38.9) found two
  real fairness slips that every test missed: a warning arrow pointing
  the wrong way for pods rising from below, and Rockjaw's eye warning
  hidden while he flashed from hits. Lesson: when a redraw touches a
  warning, check every direction and every state it can be drawn in (hit
  flash, fallback pictures), not just the common one.
- Keep the "faded but still blinking" rule for safety blinks: a ghost of
  the ship is fine, a vanishing one is clearer; anything drawn with the
  ship (fire, lights) must fade with it.

- Stage review (v0.39.0): a second review over the *whole* new look
  (from v0.38.0, not just the last steps) found what the step reviews
  couldn't: work done for level 1 only (painting the ship's pictures as
  the level plays) that other levels quietly skipped. Lesson: when
  something is built for one level first, check every other level that
  shows it, and photograph them all in the review, not just the one
  being worked on.

#### Level 2's redesign (started after v0.39.0)
- The owner chose to redesign the whole game before the new look goes
  live for anyone, level by level, the same steps each time.
- Choosing its enemies: a first sheet of one set (the owner's old pick
  rebuilt), then on "show me more designs" a table of four complete sets
  side by side; the owner went back to the first. Showing alternatives
  is still worth it: the pick is then a real choice, not a default.
- "Plan first before you create": the owner wants the plan for a step
  approved before any building starts, even after picking the look.
- Step 1 (v0.40.0, the ten enemies): the models were built once for the
  sheet and then moved into the game unchanged (`js/rustmodels.js`), so
  what the owner approved is exactly what plays. A "how much of each
  picture lies inside the hit box" number (at least 70% every frame) is
  the useful check for models; "how much of the old sprite it covers"
  isn't, since the hit box is the whole box.
- A lag report (v0.40.1, "the game lags when I bomb a crowd"): recreate
  the exact moment as a repeatable test first, then switch off one effect
  at a time to find what costs (here the big soft lights, not the
  enemies or the game's thinking). Lessons: on a shared test computer,
  clock times for the same build wandered from 22 to 50 frames, so judge
  changes by counted work (drawing calls, pixels painted) and confirm
  with old and new run in turns; one idea that sounded right (painting
  lights small and stretching them once) measured worse and was dropped;
  in a crowd, give the first few the full show and the rest a plain one.
- Step 2 (v0.41.0, bullets): the first sheet gave each Dust Pirate its
  own bullet, but in level 1's language (glowing capsules, a glob, a star
  warning) with new colours; the owner: "too similar to stage 1". Lesson:
  a new world's pieces need a new *idea*, not a recolour; put the earlier
  level's version beside each new one on the sheet so the difference is
  judged directly. The second set ("scrap and gunpowder": real tumbling
  objects, smoke instead of light, a powder-flash warning) was approved
  at once.
- Step 3 (v0.42.0, the dusk canyon): three whole-screen concept pictures
  with the real enemies placed on them made the choice quick ("A").
  Building it, the first version drew about 25% fewer frames: big
  layered pictures stretched to the screen every frame. Fixed by making
  each moving layer once at the screen's own size and copying it pixel
  for pixel, and putting the slow layers into one picture repainted
  every sixth frame. Since whole-game clock times wander on this
  computer, a small timer that draws only the background, old and new in
  turns, settled it (the same cost as today's canyon). Also time how
  long a picture takes to paint when it's painted mid-game: the first
  spire painter was 3x slower than today's (a stutter as tall spires
  appear) until it was written as one plain loop with no per-pixel
  maths. And when a picture must keep an exact outline (spires hit where
  they show), work the outline out on the old grid and only shade at the
  new fineness, then test it cell for cell.
- Step 4 (v0.43.0, the boss): the owner turned down the Siege Crawler's
  redesigns, chose a new boss (the Mesa Titan) from four drawn ideas,
  then rejected three rounds of Titans built from code-made 3D shapes
  ("weird", "exactly the same", "horrible"). Lessons: a big living
  character built from simple code shapes reads as a pile of lumps; when
  offering variations make them clearly different (outline, proportions,
  pose), not the same body in new paint; and when code art keeps
  failing, offer the owner's route that worked before (their own
  painting, traced). The first AI painting was "too bulky"; a second
  prompt for four lean designs, run in a different AI tool (Nano Banana),
  gave one everyone liked. Tracing it as separate moving pieces, with
  light and shade taken from the painting and hidden parts filled by
  mirroring, kept the painting's look while letting it move.
- Building it: test what a player can actually reach, not just that the
  numbers work. The eye sat back on the side of the skull, behind the
  face, and the lifted brow still covered it, so shots never got there;
  later its hanging head covered its open heart. Both only showed up by
  listing what each stopped shot hit. And a fist moving to hover over
  you flew straight through you on the way (an unwarned hit): moving
  parts need their path checked, not just where they end up.
- The owner then turned down the traced painting itself ("looks
  horrible", "you just copy-paste the image"): they wanted the AI picture
  as *inspiration*, and the game's own pixel art. Lesson: when the owner
  brings an AI picture, ask whether it's the art or the idea; tracing it
  gave a muddy shrunk painting, not pixel art. What worked: draw it by
  code as clean shapes in flat tones lit from one side (a lit rim, a
  shadow rim, a dome, a dark line where shapes overlap, a dark outline),
  following the picture's forms, at 2 pixels a game pixel. My first two
  passes of my own were blocky and turtle-like; they only came right once
  I followed the forms of the design the owner liked instead of
  inventing loose shapes, and I judged each pass honestly before
  showing it. Three takes on one skeleton (bold, lean, armoured) made the
  choice easy; "make it look scary" meant dark values, fire light from
  inside, an open glowing mouth, longer spikes and claws.
- In play the owner still found the Brute "horrible" and asked to go
  back to the Siege Crawler and improve it, "just keep it basic" (v0.45.0).
  After five rounds of a brand-new boss, polishing the familiar one won in
  four short rounds. Lessons: when new designs keep missing, offer to
  improve what the owner already knows rather than inventing again; keep
  the silhouette they know and change one thing at a time (the owner
  turned down new legs at once and kept the rest of that round). Check a
  machine for accidental faces: a round dome with a slit like an eye over
  a long drooping barrel with a block on its end read as "an elephant"
  (an angular turret, a sensor on the roof and a gun with a muzzle brake
  fixed it). Asked to "think harder", look at it big first and list what's
  actually wrong (knees covering its weak spot, guns like a comb, no
  shadow), then fix those; and say plainly which changes are which, so a
  rejected one can go back alone.
- After a boss is redrawn, look at everything it throws too (v0.46.0): a
  sheet of all its attacks, asked for by the owner, showed its drones,
  mines, shells and dust were still the old drawings beside the new
  machine, and that its drones hovered on one spot looking like one. Make
  that sheet (warning and hit, from the real game) as part of every boss's
  redesign. Judge your own first drawings before showing them: mine had a
  drone like a fish and dust like potatoes (round shapes with a highlight
  each read as solid lumps; dust needs one ragged outline and bands).
- Making a boss harder (v0.47.0): measure blocks lost per attack and per
  stage before changing anything (stage 2 turned out easier than stage 1,
  and one attack never hit). Then test each new attack two ways: a pilot
  who does nothing must be hit, and one who reacts 0.3 s late must be able
  to get clear. That caught three unfair things no "never-dodging" number
  shows: homing missiles faster than the ship that could not be dodged at
  all (now they commit and fly straight when close), a jump that hurt a
  ship above it with no time to leave, and a landing that trapped you
  against the screen edge. A health bar's stage notches can move: give the
  richer stages more of it, or new attacks are barely seen.
- Lag hunting (v0.48.0): count who asks for each drawing call before
  guessing. The effects everyone suspects were a tenth of it; the boss's own
  legs, drawn line by line, were over a third. Things made of many lines
  (machines, score bars, buttons) should be pictures from the day they're
  built, and every new boss needs three numbers: calls a frame, the worst
  frame, and pictures made mid-fight (aim for none). A measuring tool can
  cause what it measures: ours let two screens of different sizes draw in
  turn, which repainted the background twice a second. And keep "typical"
  apart from "worst" and from "a one-off at the start": they have
  different cures.
- The furnace beam (v0.49.0): an attack that always covers the same area
  feels like it isn't aimed at all, however well it's warned; the owner
  noticed within a few fights. Give every big attack an aim: follow, lock
  (so the warning is honest), then chase slower than the ship can fly.
- "Pain in the ass" can mean "I can't hurt it", not "it hurts me too much"
  (Siege Crawler stage 3, v0.51.0). Measure how often a boss can be hit, and
  the longest wait, for every stage: the hardest stage should never be the
  one with the fewest openings. Put weak spots where the danger isn't (high
  while the ground erupts). Changing openings leaves the difficulty alone.

**Step 5, finishing (v0.52.0)**
- The owner turned down the brighter enemy edges ("I can see the enemies
  clearly"). My contrast numbers said all ten were weak; the owner's eyes
  on the real phone said otherwise. The before-and-after picture cost little
  and saved a change nobody wanted: always show, then build.
- Look at frame times in order, not just averages: "every sixth frame is
  twice as long" jumped out of a sorted list of times and named its own
  cause. A browser paints a canvas when it's first *used*, so splitting work
  between frames only helps if each piece is used in its own frame.
- The level-clear screen is free time: paint the next level there.
- Play every join of a level and photograph it: that's how the Belt's death
  line turned up on the moon.

#### Level 2's redesign, finished (v0.40.0 → v0.52.0) — retrospective
- Enemies, bullets and world each took one picture sheet and one or two
  tries. The boss took most of the time: three redesigns, a new boss traced
  from a painting, our own version of it, then back to the Siege Crawler
  improved. What the owner wanted was the boss they knew, better. For a
  redraw, always include "today's one, improved" among the choices.
- AI paintings are for inspiration only: never trace them into the game.
- Fights are best tuned from what the owner feels ("a pain in the ass",
  "not targeting me") turned into something measurable (how often it can be
  hurt, blocks lost a minute, whether standing still is hit), then checked.

#### Level 3's redesign (started after v0.52.0)
- The world came first this time: four concept pictures, each with its own
  kind of ice shown up close, so the owner could mix them (one's world,
  another's crystals). Always say that mixing is allowed.
- Shapes cut by flat planes, worked out pixel by pixel, look like real ice
  and are quick to paint (about 10 ms for the biggest); painting a few
  columns a frame as it drifts in costs nothing you can notice.
- Drawing calls and hand-stepped times said the new world was cheaper; live
  frame counts said slower, and they were right (big off-screen pictures
  copied every frame). Always finish with old and new live, in turns.
- Odd-shaped things need odd-shaped hit areas: test what's drawn against
  what hurts, and that walls have no holes.

- Frostring's enemies, first round: four complete sets of nine, all turned
  down ("They all suck. You don't need to copy the original"). Each kept
  the old nine shapes in the old little boxes with new paint, so none felt
  new. For a redesign start from an idea and a bold outline, not from the
  old sprite; and settle the style with a few enemies per idea before
  drawing a whole army.
- `tools/look/sculpt.mjs` (shapes described by distances, lit pixel by
  pixel) draws far richer creatures and blades than the triangle models at
  the same size. Too slow for a phone: bake its pictures into a file.
- The owner then went back to the first round and picked its set A (v0.54.0).
  Keep every rejected set: a "no" to a whole table can turn into a "yes" to
  one column once there's something to compare it with.
- Touch-ups that made the difference: a face with teeth you can see (flat,
  unshaded teeth keep their colour at this size; shaded ones vanish under
  outlines), stripes wound round a body so its rolling shows, bright steel
  where a dark part sat on dark space.
- To prove a redesign didn't change the fight, play old and new with the same
  dice and compare score, hits and positions: they must match exactly.
- Give each level's bullets one idea in a sentence ("they throw their tools")
  and check them against the harmless debris flying about: a mine's icicles
  looked just like the bits of a broken crystal.
- Watch animation as film strips from the real game, not as sheets of single
  pictures: that showed things popping in, snapping open and breaking up the
  wrong way round, which every sheet had hidden.
- Check fairness by machine over a whole level: where each shot starts and how
  long its warning showed. It found mines bursting off screen, there since
  v0.18.0.
- A new level's pictures must be done by the time the clear screen is tapped
  away: measure it at phone speed (one small piece a frame wasn't enough).

**The Furnace Eye (v0.56.0)**
- "Looks only" is a promise to prove, not to state: play the whole fight with
  the same dice in the old and new versions and compare every shot's place.
- Never compare timings from separate runs on a shared computer: they wander by
  a fifth. Put both versions in one browser, taking turns (tools/look/duel.mjs).
- Review in rounds: measure, fix the biggest thing, measure again. The biggest
  costs weren't the new boss at all but things around every boss: a glow behind
  the health bar as dear as the whole saw ring, a speech bubble of 230 shapes.
- A tool that only ever reaches stage 1 hides the worst moments (stage breaks).
- "Bigger than the ready-made size" checked before rounding down painted dozens
  of pictures that already existed. Round first, then look it up.
- An eye that follows a player who's always on one side is simply off centre.
  Check a "follows you" touch from where the player really is.
- Look at every new weapon next to the enemies already there: the first saw
  blades passed for frost mines.

**The screen that went black (v0.56.1)**
- What's painted once must survive the phone wiping it. An Android phone can
  reset its graphics chip at any moment; ordinary canvases come back blank, and
  the page isn't told unless it listens. Paint pictures on off-screen canvases
  with `willReadFrequently: true`, from day one in any new game.
- Make it happen before fixing it: killing the browser's graphics process gave
  the owner's exact screen, and showed the first fix I tried didn't work.
- The test browser had no graphics chip. For anything about how a phone draws,
  use one that does (tools/look/gpu-live.mjs), or the test proves nothing.
- A screenshot with the frame counter in it (`&fps`) was worth a page of
  description: "worst 877 ms" was the reset itself.

**Level 4's new battlefield (v0.58.0)**
- A finer drawing of the same scene doesn't read as new on a phone: the owner saw
  "exactly the same". To make a place new, change its colours, its sky and its
  landmarks, and show several that really differ.
- Look at small far-off shapes for the animal in them: four engine legs, a snout and
  a red lamp made a landing ship a flying pig (the Siege Crawler's turret was once an
  elephant).
- Fill shapes row by row between their edges, not by testing every dot of their box:
  a third off the painting time. Paint soft things at half the fineness.
- Before release, draw the background over bright magenta and count what shows
  through: finds every gap between layers at every screen size.

**Finishing level 3 (v0.57.0)**
- Changing how something is made can blind the checks that count it: after the
  black-screen fix two checks and a tool counted "0 pictures painted mid-play"
  because they watched the old way. When a number turns suspiciously good,
  suspect the measuring first.
- Play the join OUT of a level too: the longest freeze was on the way into the
  next one.
- Measure memory over a whole playthrough, not one level: what each level leaves
  behind adds up.
- Look at every screen with the longest text it can hold.

**Finishing level 4 (v0.64.0)**
- Look at the moments between the moments: the shaking screen's edges, the half second
  before a line appears, the card with the longest title. Everything I had checked
  stood still; every flaw left was in something moving or arriving.
- A dark frame hides behind dark levels. The first bright level showed a fault all
  four had had since the start.
- Ask "which way is it going?" of anything that moves: the fleeing ships flew
  backwards for thirty versions.
- "Painted" isn't "ready": a picture also has to be handed to the graphics chip, and
  that falls on whichever frame first shows it. Hand it over in a quiet moment.
- Difficulty takes a few rounds with the owner. Measure every boss the same way first,
  then change one thing at a time (see v0.62.0 below).

### Carry into Stage 3 (checklist for the plan)
- Each boss: 3+ phases, 5+ attacks, entrance + name card, roar, music,
  real movement, **speech bubbles in first person**, a **stage bonus** per
  broken stage, **alternating supply pods**, weak point / armour rule.
- Ask before giving a boss blood: Siege Crawler, Glacier Warden and Drill
  Worm read as machines → explosions by default.
- Plenty of shooters, every shot with a warning blink, guns fire where they
  point, nothing from off-screen without warning.
- Loot that's useful when you get it; mystery loot without tells is liked.
- No banners; quiet rewards; nothing drawn over bullets.
- Each level steps up in difficulty from the last; ~3 minutes, no calm
  breaks.
- One new system per release where possible.

## 8. Recipe for future games (reusable)

**Making a game presentable** (the order that worked here): opening
screen with a strong logo (tap to continue) → main menu (continue / new
game / levels / scores / options / help) → saving on the phone (progress,
scores, options; never trust what's stored, check it on loading) → pause
button + auto-pause → game over with continue → an ending that says
what's next only once the player gets there → music for every screen →
fades → home-screen icon and full-screen manifest → link-preview picture.
Draw menus with the game's own art so they match; find buttons by name in
tests, not by position.

**Music for an action game**: ask the genre per level and boss early, and
send recordings, not descriptions. Write the music as code (instruments
plus songs bar by bar) and record it to MP3 with a tool (headless
browser's offline audio + ffmpeg): rich sound, nothing to compute while
playing, still entirely your own. MP3 plays in Chrome, Chromium tests and
Safari (AAC doesn't decode in Chromium). Loop it in the game with the
buffer's loop points; fold the reverb tail onto the loop start; find the
first hit in the decoded audio to cancel any decoder delay.


The parts of this project that would carry over to any new game:

**Kick-off questions that worked** (asked one at a time at the start):
name; genre and inspiration; who plays and on what phones; difficulty;
number of levels/bosses; art style and palette; sound style; content
rating (blood, swearing); controls layout; saving progress and scores;
what's out of scope.

**Documents to create on day one**
- `CLAUDE.md` — the rule book: settled decisions, stage plan with status,
  code map, the owner's working rules.
- `LESSONS.md` — this file: preferences, lessons, retrospectives.

**Default tech recipe for a phone browser game**: plain JS + canvas, no
build step, GitHub Pages hosting from `main`, versioned imports, a fixed
low game resolution scaled up, a version label on screen, Playwright smoke
test on Android and iPhone sizes, an autopilot playthrough test, and
`?start=` shortcut links for testing.

**Default way of working**: work in stages; plan →
approve → build → self-review → release → phone test → feedback; one
decision at a time; Claude merges with standing permission; full review +
retrospective at the end of every stage.

**Visual choices** (art, looks, themes): draft several clearly different
complete sets in a scratch tool, critique and fix the weak ones, then show
them side by side in one picture (with the current look for comparison)
and a recommendation. One design at a time leads to rounds of rejections.

- **A weapon has to make sense** (owner, about a cannon lying on its own
  wheel). Before drawing a weapon, read what it really fires in the code,
  where the shot starts and which way it goes. Then draw it firing, with its
  real shot, and check: nothing of its own in the way, the shot leaves from
  the muzzle, what's carried is the size of what comes out. Drawing it firing
  showed four more mistakes that the still picture hid.

## v0.59.0: the Iron Wolves in the new look

- **Light added to a bright picture washes it out.** The soft lights made for
  dark space turned every blast in the snow to plain white. In daylight levels
  they're fainter and smaller.
- **Count what an enemy really fires.** The Rocket Sled fires five rockets; its
  launcher had always had four tubes. Pictures that empty, reload and aim make a
  weapon believable, and cost nothing when every pose is in one ready-made
  picture.
- **Film strips caught what a still picture couldn't**: a launch flash that hid
  the launcher, blasts gone white, a sled tumbling when it should dig in.
- **Measure a bullet's drawn size** (owner: "Review the size of the bullets").
  Drawn at a big zoom it's easy to make them too big: mine covered 2.4 times
  today's area and a third more than the other levels'. Compare with
  `tools/look/bullet-sizes.mjs`, and in a before-and-after picture show both at
  the SAME zoom (mine zoomed in more on the new ones, which hid the difference
  from the owner).

## v0.61.0: Frostbreaker in the new look

- **Trace the shape, sculpt the depth.** The owner's painting had already been
  traced shape by shape. Giving each traced shape a thickness and a place in
  depth kept the outline (92% of it, so shots still hit what you see) and gave
  it real light and shadow. It was right almost first time, unlike the boss that
  was cut out of a painting.
- **Paint a big thing once, then only what changes.** Render the ship with and
  without the part, and keep the pixels that differ: a cannon at 21 angles, a
  glowing core and opening valves always fit the hull exactly, and the whole boss
  is one 330 KB file.
- **Let the game's dice throw, the new look dress.** The old snow and sparks spend
  the game's dice. Keeping the throw and only changing what's shown is what let a
  whole boss be redrawn with the fight identical, step for step. Compare against a
  copy of the last version, not just drawn against not drawn.
- **A glow over a thing hides it.** The warm light drawn on top of the searchlight
  and the cannon washed them to tan. Put it behind them.

## v0.62.0: Frostbreaker's harder fight

- **Making a boss "fair" can make it dull.** v0.37.0 calmed it so much it became the
  weakest boss, and nobody measured it against the others afterwards. After any
  change to a boss, measure every boss the same way and compare.
- **Follow your own warnings.** A test pilot that simply did what the white lines said
  was hit every time: the lines jumped to the next gap before the last wall had gone
  by, vanished as the last wall was fired, and could point off the screen. None of it
  showed in the pictures. Every marked safe place needs a pilot that trusts it.
- **"Every attack is warned" isn't enough: can you SEE the warning?** (v0.62.1) White
  snow spraying on a white snowfield counted as one, and to the owner the ice came
  "suddenly". A warning needs contrast with its background and should show where the
  danger will go. When making an attack harder, look at its warning again too.
- **Fix what was named, nothing more.** (v0.62.2) The owner said the ice was sudden and
  fast; I fixed the warning, slowed the ice AND trimmed the rest of the fight, and it
  became "too easy and too simple". A clear warning alone was the cure. Change one
  thing, let the owner play it, then ask about the next.

## v0.65.0: the menus in the new look

- **Lay a new skin over the old behaviour.** The old menu still makes the list of
  buttons and what each does; the new look only moves and draws them. Nothing a button
  does could change by accident, and the test could compare every button's size with
  the old one's: it caught a DEL key that had become harder to hit.
- **Use the game's own best pictures in the menus.** The bosses in front of their
  worlds made better level cards than anything drawn specially.
- **A still screen should cost nothing.** Painted once and copied, the new menus take
  about half as long a frame as the plain old ones. But look at what happens on a tap
  too: repainting the whole screen for every letter typed would have stuttered.
- **Draw the empty and the full states.** No scores yet, an eight-letter name of Ms, a
  phone that can't vibrate: the ordinary picture showed none of what was wrong there.

## v0.66.0: the Corsair in the paintings

- **Edit a picture you already like, don't ask for a new one.** Today's painting plus a
  reference of the ship from four angles, and a prompt saying what must stay as it is,
  kept both scenes intact. ChatGPT held to the ship better
  than Gemini, and staying in the same chat kept it the same ship in both pictures.
- **Judge a painting on the real screen.** The opening one lost a wing on phones and had
  its words on the engine trail until it was moved; neither showed in the picture itself.

## v0.67.0: smooth changes between the menus

- **Keep a copy of the last picture and melt it away.** One copy of the screen gave every
  screen, the pause and Game Over a smooth change, without any of them knowing about it.
- **Film it frame by frame before calling it smooth.** The film showed the old title
  lying over the new one, and the bright game flashing through between two dark menus.
  Neither shows in a picture of the finished screens.
- **Old words out first, then the new ones in.** Melting two screens of words into each
  other is unreadable for a moment and looks cheap.
- **Measure the still screen too.** Splitting the background from the words made a menu
  that was just standing there three times as slow; the split is only needed while moving.

## The story and its people (after v0.67.0)

- **Write the whole story before drawing any of it**, and build it round what the game
  already has: every boss line stayed and gained a meaning. The owner approved it in two
  words.
- **People belong to ChatGPT, not to code.** I thought my sculpted portraits had come out
  well; the owner's answer was "What the fuck". Human faces drawn by code look odd to people
  even when every part is right. Ships, rocks and machines: code. Faces: the owner's
  paintings, cut out and placed by me.
- **Put a mock-up on the real game screen.** The words were first at the bottom, where they
  collided with the weapon slot and the boss's health bar; no loose picture would show that.

## v0.68.0: level 1's story in the game

- **Pick the painter by trying the pictures in the game**, then stay in the same chat: 30
  faces came back lined up almost to the pixel, first time, because each prompt said "just
  like the picture of Jonah's six faces".
- **Cutting people out of a dark background**: dark clothes vanish into it. Be strict from
  the shoulders down, line the moods up by the clothes (never by the outline's box: one
  stray speck cost Drift a shoulder), and look at all of them on a light background.
- **Words over a level must not change it.** The radio uses none of the game's dice, and a
  test plays the whole level with it on and off and compares.
- **A test can lean on something you never meant.** Two menu tests broke only because PLAY
  now opens the briefing first; the save they start from decides which level that is.
- **A check that waits in seconds fails on a slow computer.** Count frames instead; and run
  the old version alongside before blaming the new one.

## v0.69.0: level 2's story

- **An AI painter that refuses is telling you something.** "Interests of third-party content
  providers" meant the character looked like somebody else's. Rewording didn't help;
  giving him a look of his own did, and he came out better.
- **Tie a joke to what really happened.** "That was my best galleon!" only works just after
  you've shot one down.
- **Draft the next stage in a copy of the game** and photograph that: the storyboard is then
  the real thing, and building it is mostly putting the draft in.
