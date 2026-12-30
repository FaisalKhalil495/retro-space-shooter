// The story's people (v0.68.0): painted by the owner with an AI painter
// (art/story/faces), cut out and packed by tools/look/cut-faces.py and
// pack-faces.py into one picture each, six moods side by side.
import { newPicture } from './picture.js?v=0.68.0';
import { CAST, MOODS } from './story.js?v=0.68.0';

const pics = {}; // who -> { img, ready, w, h }
let loading = null;
// Fetches them all (about 600 KB); resolves once they can be drawn.
export function loadFaces() {
  if (loading) return loading;
  loading = Promise.all(Object.keys(CAST).map((who) => {
    const img = new Image();
    const p = (pics[who] = { img, ready: false, w: 0, h: 0 });
    img.src = `img/face-${who}.webp?v=0.68.0`;
    return img.decode().then(() => {
      p.w = img.width / MOODS.length;
      p.h = img.height;
      p.ready = true;
    }, () => {}); // (couldn't be fetched: the words come without the face)
  }));
  return loading;
}
// Someone's face in a mood, as { img, x, w, h } (null: not here yet).
export function face(who, mood) {
  const p = pics[who];
  if (!p || !p.ready) return null;
  return { img: p.img, x: Math.max(0, MOODS.indexOf(mood)) * p.w, w: p.w, h: p.h };
}
// The same, standing in the dark while someone else talks. (Safari can't
// darken a picture as it draws it, so it's painted once.)
const dim = new Map();
export function dimFace(who, mood) {
  const f = face(who, mood);
  if (!f) return null;
  const key = who + mood;
  let pic = dim.get(key);
  if (!pic) {
    pic = newPicture(f.w, f.h);
    const c = pic.getContext('2d');
    c.drawImage(f.img, f.x, 0, f.w, f.h, 0, 0, f.w, f.h);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(9, 12, 26, 0.64)';
    c.fillRect(0, 0, f.w, f.h);
    dim.set(key, pic);
  }
  return { img: pic, x: 0, w: f.w, h: f.h };
}
export function forgetDim() {
  dim.clear();
}
