# pack-faces.py <cut faces folder> [name ...]: each person's six faces (see cut-faces.py) side
# by side in one small picture for the game, img/face-<name>.webp, in the order of js/story.js's
# MOODS. The game mirrors nobody: villains must be turned round here first (--turn).
import sys, os
from PIL import Image, ImageOps
MOODS = ['calm', 'happy', 'angry', 'shocked', 'sad', 'determined']
turn = '--turn' in sys.argv
src, *names = [a for a in sys.argv[1:] if a != '--turn']
names = names or sorted({f.split('-')[0] for f in os.listdir(src)})
for n in names:
    six = [Image.open(f'{src}/{n}-{m}.png') for m in MOODS]
    if turn: six = [ImageOps.mirror(p) for p in six]
    w, h = six[0].size
    row = Image.new('RGBA', (w * 6, h))
    for i, p in enumerate(six): row.paste(p, (i * w, 0))
    to = f'img/face-{n}.webp'
    row.save(to, quality=84, alpha_quality=90, method=6)
    print(to, row.size, os.path.getsize(to) // 1024, 'KB')
