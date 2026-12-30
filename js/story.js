// The story's words (STORY.md, v0.68.0): who says what in each mission, in the
// new look. Pictures of the people: faces.js. Briefings and the talks after a
// mission: talk.js. Calls during a level: radio.js.
//
// A line: [who, mood, first line, second line, { them, me }]. `them` / `me`:
// how the one listening looks while it's said (left / you, on the right).
// The lettering has capitals, digits and . , ' ! ? : - + / only.

export const CAST = {
  drift: { name: 'DRIFT' }, // (you)
  magpie: { name: 'MAGPIE' },
  stroud: { name: 'STROUD' },
  pell: { name: 'PELL' },
  minnow: { name: 'MINNOW' },
};
// The six faces in each picture, in order.
export const MOODS = ['calm', 'happy', 'angry', 'shocked', 'sad', 'determined'];

export const STORY = {
  1: {
    brief: [
      ['stroud', 'calm', 'THE LANTERN IS TRAPPED.', 'THIS SHIP HAS AIR FOR TWO DAYS.'],
      ['stroud', 'determined', "THERE'S ONE ROAD OUT, THROUGH THE BELT.", 'THE INVADERS HOLD IT.'],
      ['magpie', 'determined', 'SO SEND ME.'],
      ['stroud', 'calm', "YOUR SHIP'S IN PIECES", "ON PELL'S FLOOR."],
      ['pell', 'calm', "RESTING. IT'S RESTING."],
      ['stroud', 'determined', 'THAT LEAVES PIKE.', '', { me: 'shocked' }],
      ['magpie', 'angry', '...THE JONAH?', "WE'RE ALL DEAD.", { me: 'sad' }],
      ['drift', 'happy', 'MORNING, MAGPIE.', '', { them: 'determined' }],
    ],
    // Calls while you fly: from `at` seconds into the level, in the first
    // quiet moment; not at all if there's been none by `by`.
    radio: [
      { at: 2.6, by: 9, lines: [
        ['minnow', 'happy', "HI! I'M MINNOW! I'M YOUR RADIO!", "YOU'RE DOING GREAT!"],
        ['drift', 'calm', "I HAVEN'T DONE ANYTHING YET."],
      ] },
      { at: 20.2, by: 27, lines: [
        ['pell', 'calm', "POD COMING OUT. IT'S SEALED.", 'SHOOT IT OPEN.'],
        ['drift', 'calm', 'WHY IS IT SEALED?'],
        ['pell', 'happy', "IT'S CALLED QUALITY."],
      ] },
      { at: 58, by: 72, lines: [
        ['magpie', 'happy', 'STILL ALIVE, JONAH?', 'I HAD MONEY ON YOU.'],
        ['drift', 'happy', 'SORRY TO DISAPPOINT.'],
      ] },
      { at: 106, by: 122, lines: [
        ['minnow', 'shocked', 'DRIFT, THAT BIG ROCK...', "ROCKS DON'T HAVE HEARTBEATS. RIGHT?"],
        ['drift', 'shocked', "...NO. THEY DON'T."],
      ] },
      { at: 156, by: 172, lines: [
        ['minnow', 'shocked', "THE HEARTBEAT'S GETTING LOUDER."],
        ['stroud', 'determined', 'EYES FRONT, PIKE.'],
      ] },
    ],
    boss: {
      // above his name card (one line: the card comes up to just below it)
      arrive: [['minnow', 'happy', "IT'S TALKING! I BUILT A TRANSLATOR!"]],
      // once he's said his taunt (he waits for them to finish)
      taunt: [
        ['stroud', 'angry', 'MINNOW.', 'WHO TAUGHT IT TO SPEAK?'],
        ['minnow', 'sad', 'I NEEDED RECORDINGS, CAPTAIN.', 'PELL TALKS THE MOST.'],
        ['pell', 'angry', "I'VE NEVER SAID THAT", 'IN MY FUCKING LIFE.'],
      ],
    },
    after: [
      ['stroud', 'happy', "ROAD'S OPEN.", 'GOOD WORK, PIKE.'],
      ['drift', 'sad', 'IT CAME STRAIGHT FOR ME.', 'IT IGNORED THE LANTERN.', { them: 'shocked' }],
      ['stroud', 'sad', '...GET SOME SLEEP, PILOT.', '', { me: 'calm' }],
      ['hum', 'calm', 'YOUR SHIP HUMS THREE LOW NOTES.', '', { me: 'shocked' }],
      ['drift', 'happy', 'YEAH.', 'ME TOO.'],
    ],
  },
};
