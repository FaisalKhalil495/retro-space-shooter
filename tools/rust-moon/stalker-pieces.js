// The Mesa Titan cut into the pieces that move in the fight, traced over the
// owner's painting (art/rust-moon/boss/owner-titan2.jpg), in its pixels.
// tools/rust-moon/bake-stalker.mjs paints each piece from the picture (as
// stalker-trace.js does) and bakes them into js/stalkerart.js.
//
// Each piece: `poly` its outline (what's hidden behind a piece in front of
// it in the picture is filled in by mirroring what shows, so nothing has a
// hole when the pieces move apart), `pivot` where it turns, `to` the joint
// at its far end (the next piece's pivot, or the middle of the hand).
// `depth` is the order in the picture, front first (what covers what).

export const PIECES = {
  // its head, thrust forward on its neck
  head: {
    depth: 0,
    poly: [[100, 300], [130, 250], [180, 213], [232, 188], [292, 228], [306, 300], [304, 392], [262, 432], [200, 447], [150, 442], [128, 402], [104, 352]],
    pivot: [290, 330],
  },
  // the near arm (on the left: towards you): forearm and hand, upper arm
  foreF: {
    depth: 1,
    poly: [[270, 575], [300, 590], [304, 640], [262, 692], [228, 760], [240, 790], [236, 880], [220, 962], [150, 968], [98, 905], [92, 830], [130, 780], [150, 760], [160, 700], [200, 622], [236, 580]],
    pivot: [258, 600],
    to: [172, 846],
  },
  upperF: {
    depth: 2,
    poly: [[270, 420], [345, 425], [350, 520], [330, 600], [290, 625], [240, 612], [236, 580], [262, 520], [270, 470]],
    pivot: [306, 448],
    to: [258, 600],
  },
  // the far arm (on the right): forearm (with the blade at its elbow) and
  // hand in front of its leg and body; its upper arm behind its shoulder
  foreB: {
    depth: 3,
    poly: [[690, 540], [722, 530], [752, 470], [770, 452], [790, 470], [792, 560], [776, 610], [766, 700], [740, 790], [716, 822], [692, 856], [688, 960], [662, 988], [598, 964], [588, 860], [640, 806], [660, 770], [672, 690], [668, 600], [676, 560]],
    pivot: [702, 548],
    to: [648, 892],
  },
  torso: {
    depth: 4,
    poly: [[230, 200], [300, 140], [420, 70], [560, 90], [650, 150], [770, 190], [760, 240], [808, 330], [800, 380], [740, 400], [690, 410], [640, 430], [622, 520], [612, 640], [600, 720], [590, 800], [540, 820], [450, 810], [400, 790], [355, 760], [390, 650], [380, 600], [345, 600], [345, 430], [300, 420], [300, 300], [290, 230]],
    pivot: [470, 760],
  },
  upperB: {
    depth: 5,
    poly: [[560, 380], [620, 380], [660, 420], [700, 470], [735, 520], [730, 565], [700, 575], [672, 560], [640, 510], [590, 450], [560, 420]],
    pivot: [596, 418],
    to: [702, 548],
  },
  // its legs (they only lift as it wades; the floor hides its feet)
  legF: {
    depth: 6,
    poly: [[360, 730], [410, 720], [450, 760], [452, 820], [410, 870], [380, 950], [350, 1010], [200, 1010], [212, 960], [270, 880], [310, 800]],
    pivot: [400, 770],
  },
  legB: {
    depth: 7,
    poly: [[470, 740], [560, 730], [610, 770], [620, 850], [640, 920], [660, 1010], [540, 1010], [520, 920], [470, 860], [460, 800]],
    pivot: [540, 770],
  },
};
// The brow over its eyes (part of its head): it lifts as the eye opens.
export const BROW = [[108, 300], [150, 262], [232, 250], [272, 282], [252, 298], [196, 296], [140, 322]];
// Places, in the picture's pixels: its eye, the seam in its chest (where its
// heart opens in stage 3), the knuckles' crystals (tip, base) on each hand.
export const MARKS = {
  eye: [212, 306],
  heart: [392, 476],
  seam: [[382, 430], [374, 470], [392, 505], [410, 520]],
  crystalsF: [[[96, 818], [138, 836]], [[92, 852], [136, 856]], [[100, 888], [140, 876]]],
  crystalsB: [[[634, 846], [606, 944]], [[664, 862], [638, 962]], [[694, 874], [672, 964]]],
  // stage 2: cracks of light across its stone (polylines)
  cracks: [
    [[330, 470], [360, 500], [352, 540]],
    [[520, 380], [560, 400], [600, 420]],
    [[480, 600], [520, 620], [560, 640]],
    [[600, 200], [640, 230], [680, 250]],
    [[420, 150], [450, 190], [440, 230]],
    [[470, 690], [500, 720]],
  ],
  // stage 3: more of them, wider
  cracks3: [
    [[300, 330], [330, 360], [340, 400]],
    [[560, 520], [590, 560]],
    [[700, 300], [740, 320]],
    [[360, 230], [380, 280]],
  ],
};
// What the pieces cover (game pixels = picture pixels x SCALE).
export const SCALE = 0.105;
