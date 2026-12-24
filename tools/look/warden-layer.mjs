// Renders one layer of the Warden's designs into a file (several at once:
// warden-sheet.mjs starts these side by side). node warden-layer.mjs <take> <layer> <out> [eyeX eyeY]
import fs from 'node:fs';
import { layer } from './warden-designs.js';
const [,, take, what, out, ex, ey] = process.argv;
const p = layer(take, what, ex !== undefined ? [+ex, +ey] : undefined);
fs.writeFileSync(out, Buffer.concat([Buffer.from(new Uint32Array([p.W, p.H]).buffer), Buffer.from(p.data.buffer)]));
