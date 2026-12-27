// 絵の道具：ソフビ人形とミニチュアの見た目。太い墨の線・右下の影・左上のつや。
// 絵は 100×100 の箱で描く。x は真ん中が 0、y は足もとが 0 で上がマイナス。
export const INK = '#2a1838';
export const el = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); return p; };
export const rc = (x, y, w, h, r = 3) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
export const pt = (d) => new Path2D(d);
export const poly = (...a) => { const p = new Path2D(); for (let i = 0; i < a.length; i += 2) i ? p.lineTo(a[i], a[i + 1]) : p.moveTo(a[i], a[i + 1]); p.closePath(); return p; };
// 塗り＋影＋つや＋線。o：line 線の太さ（0 なら線なし）、sh 影のずれ、gl つや [x, y, 大きさ]
export function b(c, path, col, o = {}) {
  const { line = 3.2, sh = 6, gl = null } = o;
  c.fillStyle = col; c.fill(path);
  if (sh) {
    c.save(); c.clip(path);
    const q = new Path2D(); q.rect(-300, -300, 600, 600); q.addPath(path, new DOMMatrix([1, 0, 0, 1, -sh, -sh * 1.1]));
    c.fillStyle = 'rgba(50,10,90,.24)'; c.fill(q, 'evenodd'); c.restore();
  }
  if (line) { c.strokeStyle = INK; c.lineWidth = line; c.lineJoin = c.lineCap = 'round'; c.stroke(path); }
  if (gl) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(gl[0], gl[1], gl[2], gl[2] * 0.55, -0.6, 0, 7); c.fill(); }
}
export const f = (c, path, col) => { c.fillStyle = col; c.fill(path); };
export const l = (c, path, w = 3, col = INK) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(path); };
// 図形の中だけに描く
export const inn = (c, path, fn) => { c.save(); c.clip(path); fn(); c.restore(); };
// ゆるい目。k：dot 点・sleepy 半目・big 白目つき・line 線・angry つり目
export function eyes(c, x, y, gap, r = 4, k = 'dot') {
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    if (k === 'big') { f(c, el(ex, y, r * 1.9), '#fff'); l(c, el(ex, y, r * 1.9), 2); f(c, el(ex + r * 0.3, y + r * 0.3, r), INK); f(c, el(ex, y - r * 0.3, r * 0.35), '#fff'); }
    else if (k === 'sleepy') { f(c, el(ex, y, r * 1.6), '#fff'); inn(c, el(ex, y, r * 1.6), () => { f(c, el(ex, y + r * 0.5, r * 0.9), INK); }); l(c, pt(`M${ex - r * 1.8} ${y - r * 0.2}H${ex + r * 1.8}`), 2.6); }
    else if (k === 'line') l(c, pt(`M${ex - r} ${y}q${r} ${r * 1.1} ${r * 2} 0`), 2.6);
    else if (k === 'angry') { f(c, el(ex, y, r), INK); l(c, pt(`M${ex - r * 1.6} ${y - r * (s < 0 ? 2.2 : 1)}L${ex + r * 1.6} ${y - r * (s < 0 ? 1 : 2.2)}`), 2.8); }
    else { f(c, el(ex, y, r, r * 1.15), INK); f(c, el(ex - r * 0.3, y - r * 0.4, r * 0.35), '#fff'); }
  }
}
export const mouth = (c, x, y, w = 5) => l(c, pt(`M${x - w} ${y}q${w} ${w * 0.9} ${w * 2} 0`), 2.4);
export const cheeks = (c, x, y, gap, col = 'rgba(255,90,130,.55)') => { for (const s of [-1, 1]) f(c, el(x + s * gap, y, 4.5, 3), col); };
export const both = (fn) => { for (const s of [-1, 1]) fn(s); };
// 左右を返して描く
export const flip = (c, s, fn) => { c.save(); c.scale(s, 1); fn(); c.restore(); };

// 絵の置き場：1度描いたら、同じ大きさの間は使い回す
const box = new Map();
export function sprite(key, px, draw, { w = 1.7, h = 1.7, foot = 0.22 } = {}) {
  const k = `${key}@${Math.round(px)}`; let v = box.get(k);
  if (!v) {
    if (box.size > 900) box.clear();
    const cv = document.createElement('canvas'); cv.width = Math.ceil(px * w); cv.height = Math.ceil(px * h);
    const c = cv.getContext('2d'); c.translate(cv.width / 2, cv.height * (1 - foot / h)); c.scale(px / 100, px / 100); draw(c);
    v = { cv, ox: cv.width / 2, oy: cv.height * (1 - foot / h) }; box.set(k, v);
  }
  return v;
}
