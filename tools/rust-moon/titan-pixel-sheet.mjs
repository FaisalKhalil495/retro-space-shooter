// The three pixel-art takes on the Mesa Titan (tools/rust-moon/
// titan-pixel.js) side by side: close up, at play size in the dusk canyon
// beside your ship, and mid-attack (eye open, an arm shooting out on its
// piston, the other fist raised).
// node tools/rust-moon/titan-pixel-sheet.mjs <out.jpg>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/opt/node22/lib/node_modules/playwright');
const { serve } = await import('../serve.mjs');
const { server, base } = await serve();
const out = process.argv[2];
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1900, height: 1200 } });
page.on('pageerror', (e) => console.log('ERR', e.stack));
page.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text()));
await page.goto(base + '?look=4');
await page.waitForTimeout(300);
const ref = 'data:image/jpeg;base64,' + fs.readFileSync(new URL('../../art/rust-moon/boss/owner-titan2.jpg', import.meta.url)).toString('base64');
const url = await page.evaluate(async ({ ref }) => {
  const v = new URL(document.querySelector('script[type=module]').src).search;
  const { art } = await import('/js/models.js' + v);
  const { canyonArt } = await import('/js/canyon2.js' + v);
  const T = await import('/js/terrain.js' + v);
  const TP = await import('/tools/rust-moon/titan-pixel.js?' + Date.now());
  const K = 4; // (the scene's fineness)
  const KA = 2; // (the Titan's: chunky pixel art)
  const refImg = new Image();
  refImg.src = ref;
  await refImg.decode();
  const toCanvas = (r) => {
    const c = document.createElement('canvas');
    c.width = r.w; c.height = r.h;
    const x = c.getContext('2d');
    const d = x.createImageData(r.w, r.h);
    new Uint32Array(d.data.buffer).set(r.buf);
    x.putImageData(d, 0, 0);
    return { c, x0: r.x0, y0: r.y0, k: r.k };
  };
  // its crystals (in the game they're drawn by the fight; here as a sketch)
  const crystals = (take, side) => ({
    ...take,
    style: { ...take.style, outline: 1 },
    pal: { ...take.pal, crys: ['#fff6c0', '#ffd448', '#f2a428', '#b06c14'] },
    pieces: { c: TP.J['crys' + side].map(([tip, base]) => {
      const mx = (tip[0] + base[0]) / 2, my = (tip[1] + base[1]) / 2;
      const dx = tip[0] - base[0], dy = tip[1] - base[1], l = Math.hypot(dx, dy);
      const nx = (-dy / l) * 1.6, ny = (dx / l) * 1.6;
      return { pts: [base, [mx + nx, my + ny], tip, [mx - nx, my - ny]], m: 'crys', t: -0.4, flat: true };
    }) },
  });
  const paint = (take) => {
    const P = {};
    for (const n of Object.keys(take.pieces)) P[n] = toCanvas(TP.paintPiece(take, n, KA));
    P.crysF = toCanvas(TP.paintPiece(crystals(take, 'F'), 'c', KA));
    P.crysB = toCanvas(TP.paintPiece(crystals(take, 'B'), 'c', KA));
    return P;
  };
  const J = TP.J;
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  // Draws the Titan at (ox, oy) in game pixels, posed.
  function titan(x, P, ox, oy, pose = {}) {
    const put = (pic, pivot, at, a = 0) => {
      x.save();
      x.translate(ox + at[0], oy + at[1]);
      x.rotate(a);
      x.drawImage(pic.c, pic.x0 - pivot[0], pic.y0 - pivot[1], pic.c.width / pic.k, pic.c.height / pic.k);
      x.restore();
    };
    const arm = (side) => {
      const sh = J['sh' + side], el = J['el' + side], ha = J['ha' + side];
      const A = pose['arm' + side];
      const up = A ? A.up - ang(sh, el) : 0;
      const fo = A ? A.fore - ang(el, ha) : 0;
      const L1 = Math.hypot(el[0] - sh[0], el[1] - sh[1]);
      const ua = ang(sh, el) + up;
      const E = [sh[0] + Math.cos(ua) * L1, sh[1] + Math.sin(ua) * L1];
      const fa = ang(el, ha) + fo;
      const ext = A ? A.ext || 0 : 0;
      const F = [E[0] + Math.cos(fa) * ext, E[1] + Math.sin(fa) * ext];
      return { up, fo, E, F, fa, ext, sh };
    };
    const aF = arm('F'), aB = arm('B');
    const piston = (a) => {
      if (!a.ext) return;
      x.save();
      x.translate(ox + a.E[0], oy + a.E[1]);
      x.rotate(a.fa);
      x.fillStyle = '#140a10'; x.fillRect(0, -1.5, a.ext, 3);
      x.fillStyle = '#5e5c66'; x.fillRect(0, -1, a.ext, 2);
      x.fillStyle = '#9a98a0'; x.fillRect(0, -1, a.ext, 0.5);
      x.fillStyle = '#f28a16';
      for (let d = 6; d < a.ext; d += 9) x.fillRect(d, -1, 1, 2);
      x.restore();
    };
    put(P.upperB, J.shB, aB.sh, aB.up);
    put(P.legB, J.hipB, J.hipB);
    put(P.legF, J.hipF, J.hipF);
    put(P.torso, J.torso, J.torso);
    piston(aB);
    put(P.foreB, J.elB, aB.F, aB.fo);
    put(P.crysB, J.elB, aB.F, aB.fo);
    put(P.head, J.head, J.head);
    if (pose.eye) {
      x.fillStyle = '#ffd040';
      x.beginPath(); x.ellipse(ox + J.eye[0], oy + J.eye[1], 2.4, 1.6, 0, 0, 7); x.fill();
      x.fillStyle = '#fff6c0';
      x.beginPath(); x.ellipse(ox + J.eye[0], oy + J.eye[1], 1.1, 0.8, 0, 0, 7); x.fill();
    }
    if (P.jaw) put(P.jaw, J.jaw, J.jaw, pose.eye ? -0.4 : 0);
    put(P.brow, J.head, [J.head[0], J.head[1] - (pose.eye && !P.jaw ? 3.4 : 0)]);
    put(P.upperF, J.shF, aF.sh, aF.up);
    piston(aF);
    put(P.foreF, J.elF, aF.F, aF.fo);
    put(P.crysF, J.elF, aF.F, aF.fo);
    // its lights (in the game, the soft lights the new look adds): burning
    // eye, glowing throat, the seam in its chest
    x.save();
    x.globalCompositeOperation = 'lighter';
    const glow = (gx, gy, r, rgb, a) => {
      const gr = x.createRadialGradient(ox + gx, oy + gy, 0, ox + gx, oy + gy, r);
      gr.addColorStop(0, `rgba(${rgb},${a})`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = gr;
      x.fillRect(ox + gx - r, oy + gy - r, r * 2, r * 2);
    };
    glow(J.eye[0], J.eye[1], pose.eye ? 9 : 5, '255,80,30', pose.eye ? 0.7 : 0.55);
    glow(17, 41.5, 6, '255,110,40', 0.3);
    glow(41, 50, 10, '255,150,50', 0.3);
    x.restore();
  }
  const A = canyonArt(K);
  const floorPic = T.duskFloorTile(14, K);
  const ship = art('player', K).frames.get(3);
  const OX = 208 - 86 + 3, OY = 130 - 106 + 4;
  function scene(P, pose, withShip = true) {
    const c = document.createElement('canvas');
    c.width = 208 * K; c.height = 144 * K;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(A.sky.hi, 0, 0, 208 * K, 144 * K);
    for (const [p, y0, off] of [[A.vfar, A.VF0, 30], [A.far, A.F0, 120], [A.mid, A.M0, 60], [A.dust, A.D0, 0]]) x.drawImage(p.hi, off * K, 0, 208 * K, p.hi.height, 0, y0 * K, 208 * K, p.hi.height);
    x.scale(K, K);
    x.drawImage(floorPic.hi, 0, 130, 208, 14);
    x.save();
    x.beginPath(); x.rect(0, 0, 208, 131); x.clip();
    titan(x, P, OX, OY, pose);
    x.restore();
    if (withShip) x.drawImage(ship.hi, 30, 66, ship.width, ship.height);
    return c;
  }
  function closeUp(P) {
    const Z = 6;
    const c = document.createElement('canvas');
    c.width = 92 * Z; c.height = 112 * Z;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.fillStyle = '#2a1a2c'; x.fillRect(0, 0, c.width, c.height);
    x.scale(Z, Z);
    titan(x, P, 0, 0, {});
    return c;
  }
  const takes = TP.TAKES.map((t) => ({ t, P: paint(t) }));
  const colW = 600, gap = 20, lab = 40;
  const sceneH = Math.round((colW * 144) / 208);
  const cuH = Math.round((colW * 112) / 92);
  const W = 3 * colW + 4 * gap;
  const H = 80 + lab + cuH + gap + lab + sceneH + gap + lab + sceneH + 30;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#100a12'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#e3a857'; x.font = 'bold 32px sans-serif';
  x.fillText('MESA TITAN  ·  THREE PIXEL-ART TAKES, OUR OWN DRAWING', gap, 48);
  x.imageSmoothingEnabled = true;
  x.drawImage(refImg, W - gap - 54, 8, 54, 72);
  x.font = '16px sans-serif'; x.fillStyle = '#b08a60';
  x.fillText('inspired by', W - gap - 150, 44);
  x.imageSmoothingEnabled = false;
  const attack = {
    eye: 1,
    armF: { up: Math.PI - 0.35, fore: Math.PI - 0.25, ext: 55 },
    armB: { up: -1.9, fore: -1.6 },
  };
  takes.forEach(({ t, P }, i) => {
    const px = gap + i * (colW + gap);
    let y = 80;
    const label = (s) => { x.fillStyle = '#e3a857'; x.font = 'bold 22px sans-serif'; x.fillText(s, px + 4, y + 28); };
    label(t.name + '  (CLOSE UP)');
    x.drawImage(closeUp(P), px, y + lab, colW, cuH);
    y += lab + cuH + gap;
    label('IN THE GAME, REAL SIZE');
    x.drawImage(scene(P, {}), px, y + lab, colW, sceneH);
    y += lab + sceneH + gap;
    label('ATTACKING (EYE OPEN, ARM OUT)');
    x.drawImage(scene(P, attack, false), px, y + lab, colW, sceneH);
  });
  return c.toDataURL('image/jpeg', 0.9);
}, { ref });
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close(); server.close();
