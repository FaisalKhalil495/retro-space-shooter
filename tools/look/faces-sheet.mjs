// Bakes portraits of the story's people: node tools/look/faces-sheet.mjs <folder> <size> [name.mood ...]
// (size: in game pixels, 4 sharp ones each; with no names, everybody calm).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { portrait, PEOPLE } from './faces.js';
const [dir, size, ...who] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
for (const w of who.length ? who : Object.keys(PEOPLE)) {
  const [name, mood = 'calm'] = w.split('.');
  const p = portrait(name, { size: +size, mood });
  const pam = Buffer.concat([Buffer.from(`P7\nWIDTH ${p.W}\nHEIGHT ${p.H}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n`), Buffer.from(p.data.buffer)]);
  execFileSync('convert', ['pam:-', `${dir}/${name}-${mood}-${size}.png`], { input: pam });
}
