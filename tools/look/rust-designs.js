// Rust Moon's enemies in the new look: the sheet's rows (the models
// themselves are the game's, js/rustmodels.js). Not loaded by the game:
// tools/look/rust-sheet.mjs and rust-sets-sheet.mjs draw them.
export * from '../../js/rustmodels.js';
import { sailSkiff, dustBat, sandGalleon, kiteGlider, harpoonGun, windmill, cliffTurret, dustSkimmer, mortarCrawler, rustRaider } from '../../js/rustmodels.js';

// What the sheet shows: [label, the game sprite it replaces, its box
// (w, h, pad), tilt, scale, a builder for frame i of n].
export const ROWS = [
  ['SAIL SKIFF', 'drifter_rust', [10, 8, 3], 0.38, 1.0, 8, (i, n) => sailSkiff((i / n) * ((Math.PI * 2) / 3))],
  ['DUST BAT', 'weaver_rust', [11, 9, 4], 0.6, 0.95, 10, (i, n) => dustBat((i / n) * Math.PI * 2, i % 5 === 2 ? 1 : 0)],
  ['SAND GALLEON', 'gunner_rust', [14, 11, 4], 0.38, 0.93, 2, (i) => sandGalleon(i ? 1.4 : 0)],
  ['KITE GLIDER', 'seeker_rust', [10, 7, 3], 0.38, 1.05, 6, (i, n) => kiteGlider((i / n) * (Math.PI / 2))],
  ['HARPOON GUN', 'sniper_rust', [14, 7, 3], 0.38, 0.97, 1, () => harpoonGun()],
  ['WINDMILL', 'spinner_rust', [11, 11, 2], 0.25, 0.98, 8, (i, n) => windmill((i / n) * (Math.PI / 2))],
  ['CLIFF TURRET', 'turretShut', [11, 7, 3], 0.3, 1.0, 4, (i) => cliffTurret(i / 3)],
  ['DUST SKIMMER', 'skimmer', [12, 6, 3], 0.38, 1.0, 1, () => dustSkimmer()],
  ['MORTAR CRAWLER', 'crawler', [14, 9, 3], 0.42, 0.95, 6, (i, n) => mortarCrawler((i / n) * Math.PI * 2)],
  ['RUST RAIDER', 'raider', [13, 9, 3], 0.62, 0.97, 1, () => rustRaider()],
];
