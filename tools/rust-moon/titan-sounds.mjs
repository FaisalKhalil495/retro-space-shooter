// Records the Mesa Titan's sounds into one file to listen to:
//   node tools/rust-moon/titan-sounds.mjs <out.mp3>
// (big scream, rage scream, pain shrieks, fire breath, the death scream)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const b = await chromium.launch();
const page = await b.newPage();
page.on('pageerror', (e) => console.log('ERR', e.stack));
await page.goto(base + '?look=4');
await page.waitForTimeout(300);
const wav = await page.evaluate(async () => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const A = await import('/js/audio.js' + v);
  const buf = await A.recordSfx([
    [0.2, (s) => { s.rumble(); }],
    [1.0, (s) => s.scream('big')],
    [3.4, (s) => s.scream('rage')],
    [5.0, (s) => s.scream('pain')],
    [5.9, (s) => s.scream('pain')],
    [6.8, (s) => s.scream('pain')],
    [8.0, (s) => s.inhale(0.8)],
    [8.8, (s) => s.fire(1.1)],
    [10.8, (s) => s.scream('death')],
  ], 14.5);
  // 16-bit stereo wav
  const n = buf.length, ch = 2;
  const data = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const str = (o, t) => [...t].forEach((c, i) => data.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); data.setUint32(4, 36 + n * ch * 2, true); str(8, 'WAVEfmt ');
  data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, ch, true);
  data.setUint32(24, buf.sampleRate, true); data.setUint32(28, buf.sampleRate * ch * 2, true);
  data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true); str(36, 'data'); data.setUint32(40, n * ch * 2, true);
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    data.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true);
    data.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true);
    peak = Math.max(peak, Math.abs(L[i]));
  }
  console.log('peak', peak);
  return Array.from(new Uint8Array(data.buffer));
});
await b.close();
server.close();
const tmp = out.replace(/\.mp3$/, '') + '.wav';
fs.writeFileSync(tmp, Buffer.from(wav));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-b:a', '160k', out]);
fs.unlinkSync(tmp);
console.log('wrote', out);
