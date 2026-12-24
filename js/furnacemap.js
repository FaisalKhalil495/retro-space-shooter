// Made by tools/look/bake-warden.mjs: where each piece of the Furnace Eye is
// in img/furnace-eye.png: [x, y, width, height] in its sharp pixels (4 a game
// pixel), then where its corner goes in the boss's box, in game pixels.
export const FURNACE_K = 4;
export const FURNACE_SIZE = [1400, 680];
export const FURNACE_MAP = {
  body0: [2, 2, 164, 272, 40, 0],
  body1: [168, 2, 164, 256, 40, 2],
  body2: [334, 2, 164, 256, 40, 2],
  socket: [2, 534, 144, 144, 14, 16],
  iris0: [328, 534, 48, 48, 26, 28],
  iris1: [378, 534, 48, 48, 26, 28],
  iris2: [428, 534, 48, 48, 26, 28],
  lid0: [148, 534, 88, 88, 21, 23],
  lid1: [238, 534, 88, 88, 21, 23],
  ring0: [500, 2, 256, 256, 0, 2],
  ring1: [758, 2, 248, 256, 1, 2],
  ring2: [1008, 2, 248, 256, 1, 2],
  ring3: [2, 276, 256, 256, 0, 2],
  ring4: [260, 276, 256, 256, 0, 2],
  ring5: [776, 276, 256, 248, 0, 3],
  ring6: [1034, 276, 256, 248, 0, 3],
  ring7: [518, 276, 256, 256, 0, 2],
};
