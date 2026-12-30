# cut-faces.py <pictures folder> <out folder> [name ...]: cuts each person's six faces out of
# the plain background and lines them up exactly. (python3 with Pillow and numpy)
# -> <name>-<mood>.png, all the same size, see-through round the person.
import sys, os
import numpy as np
from PIL import Image
MOODS = ['calm', 'happy', 'angry', 'shocked', 'sad', 'determined']
src, out, names = sys.argv[1], sys.argv[2], sys.argv[3:]
names = names or sorted(f[:-4] for f in os.listdir(src) if f.endswith('.jpg'))
def grow(m):
    g = m.copy(); g[1:] |= m[:-1]; g[:-1] |= m[1:]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]; return g
def cut(cell):
    a = np.asarray(cell).astype(float)
    # the background, which shades a little from place to place: a smooth fit through its edge
    h, w, _ = a.shape; yy, xx = np.mgrid[0:h, 0:w]; yy = yy / h; xx = xx / w
    base = np.median(a[:, :12].reshape(-1, 3), axis=0)
    d = np.abs(a - base).max(axis=2); far = d < 14
    T = np.stack([np.ones_like(xx), xx, yy, xx * yy, xx * xx, yy * yy], axis=2)
    bg = np.stack([T @ np.linalg.lstsq(T[far], a[..., c][far], rcond=None)[0] for c in range(3)], axis=2)
    d = np.sqrt(((a - bg) ** 2).sum(axis=2))
    # clothes can be nearly the background's own blue: be strict from the shoulders down
    ys = np.where((d > 40).any(axis=1))[0]; low = yy * h > ys.min() + (ys.max() - ys.min()) * 0.62
    open_ = d < np.where(low, 6.5, 15); f = np.zeros_like(open_); f[0] = f[-1] = True; f[:, 0] = f[:, -1] = True; f &= open_
    while True:
        g = grow(f) & open_
        if (g == f).all(): break
        f = g
    # and close any nick it still made in them (a thin way in, not a real gap)
    body = np.pad(~f & low, 12); R = 4
    for _ in range(R): body = grow(body)
    for _ in range(R): body = ~grow(~body)
    body = body[12:-12, 12:-12]
    f &= ~(body & low)
    # gaps right through (inside an earplug's cord, behind a microphone's)
    left = (d < 9) & ~f & ~low; seen = np.zeros_like(left)
    for y, x in zip(*np.where(left)):
        if seen[y, x]: continue
        blob, todo = [], [(y, x)]; seen[y, x] = True
        while todo:
            v, u = todo.pop(); blob.append((v, u))
            for b, e in ((v + 1, u), (v - 1, u), (v, u + 1), (v, u - 1)):
                if 0 <= b < h and 0 <= e < w and left[b, e] and not seen[b, e]: seen[b, e] = True; todo.append((b, e))
        if len(blob) > 170: f[tuple(np.array(blob).T)] = True
    near = f
    for _ in range(3): near = grow(near)
    al = np.ones((h, w)); al[near] = np.clip((d[near] - 7) / 26, 0, 1); al[f] = np.clip((d[f] - 7) / 26, 0, 1)
    c = (a - (1 - al[..., None]) * bg) / np.maximum(al[..., None], 0.08)
    # (specks not joined to the person go)
    solid = al > 0.12; one = np.zeros_like(solid); one[h // 2, w // 2] = True; one &= solid
    while True:
        g = grow(one) & solid
        if (g == one).all(): break
        one = g
    keep = grow(grow(one)); al[~keep] = 0
    return np.dstack([np.clip(c, 0, 255), al * 255]).round().astype(np.uint8)
os.makedirs(out, exist_ok=True)
for n in names:
    im = Image.open(f'{src}/{n}.jpg').convert('RGB'); w, h = im.width // 3, im.height // 2
    six = [cut(im.crop((c * w, r * h, c * w + w, r * h + h))) for r in range(2) for c in range(3)]
    # line them up on the first: the shift that changes the shoulders and hair least
    a0 = six[0][..., 3].astype(float) / 255
    ys, xs = np.where(a0 > 0.5); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    for m, q in zip(MOODS, six):
        g0 = np.asarray(Image.fromarray(six[0]).convert('L')).astype(float); b0 = g0[y0 + 200:y1, x0:x1] if m != 'calm' else None
        best = (0, 0)
        if m != 'calm':
            g = np.pad(np.asarray(Image.fromarray(q).convert('L')).astype(float), 60); err = 1e18
            solid = q[..., 3] > 127 # (its box, leaving out stray specks)
            gx = np.where(solid.sum(axis=0) > 6)[0].min() - x0; gy = np.where(solid.sum(axis=1) > 6)[0].min() - y0
            for dy in range(gy - 6, gy + 7):
                for dx in range(gx - 8, gx + 9):
                    X, Y = x0 + dx + 60, y0 + 200 + dy + 60
                    if X < 0 or Y < 0: continue
                    p = g[Y:Y + b0.shape[0], X:X + b0.shape[1]]
                    if p.shape != b0.shape: continue
                    e = np.abs(p - b0).mean()
                    if e < err: err, best = e, (dx, dy)
        P = np.pad(q, ((60, 60), (60, 60), (0, 0))); X, Y = x0 + best[0] + 60 - 4, y0 + best[1] + 60 - 6
        o = P[Y:Y + (y1 - y0) + 8, X:X + (x1 - x0) + 8]; Image.fromarray(o).save(f'{out}/{n}-{m}.png')
    print(n, o.shape, 'last one moved', best, 'off by', round(err, 2))
