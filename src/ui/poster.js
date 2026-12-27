// 始まりのポスターと、終わりのポスター。くうくうの題字は、太い線で1文字ずつ描いている。
import { AREAS } from '../core/kinds.js';
import { INK, b, el, f, inn, l, poly, pt, rc } from './art/pen.js';
import { ART, kuu } from './art/kaiju.js';
import { FOOD } from './art/foods.js';
import { cloud } from './art/set.js';
import { JP_FONT, word } from './letters.js';

const KU = 'M30-92L-24-50L32-6', U = ['M-20-94L18-87', 'M-30-56C-2-72 34-68 32-42C30-18 10-2-14 4'];
// 斜めの立体の「くうくう」。x・y は左下、s は1文字の幅の割合
export function kuukuu(c, x, y, s, t = 0) {
  c.save(); c.translate(x, y); c.scale(s, s); c.transform(1, -0.07, -0.16, 1, 0, 0);
  const each = (w, col, dx, dy) => ['k', 'u', 'k', 'u'].forEach((k, i) => { c.save(); c.translate(52 + i * 92 + dx, dy + (i % 2 ? 4 : 0) + Math.sin(t / 500 + i) * 1.5); c.lineCap = 'butt'; c.lineJoin = 'miter'; c.strokeStyle = col; c.lineWidth = w; for (const d of k === 'k' ? [KU] : U) c.stroke(pt(d)); c.restore(); });
  for (let i = 13; i >= 0; i--) each(40, INK, i, i * 0.9); for (let i = 11; i >= 1; i--) each(27, '#c81e5a', i, i * 0.9); each(27, '#ffd23c', 0, 0);
  c.globalCompositeOperation = 'source-atop'; c.globalCompositeOperation = 'source-over'; each(7, 'rgba(255,255,255,.75)', -5, -6); c.restore();
}
const night = (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a22a0'); g.addColorStop(0.55, '#c84ab0'); g.addColorStop(1, '#ff9a5a'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
const rays = (c, x, y, r, n, col, t) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + t / 26000; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a, a + 3.1416 / n); c.fill(); } };
const put = (c, fn, x, y, s, r = 0) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); fn(c); c.restore(); };
function city(c, w, h, y, u) { let x = -20; for (let i = 0; x < w + 40; i++) { const k = ['bill', 'shop', 'house', 'bill', 'tower', 'house', 'stadium', 'bill', 'shop', 'tree'][i % 10], s = u * (1.05 + (i % 3) * 0.15); put(c, FOOD[k], x, y + (i % 2) * 8 * u, s); x += (k === 'bill' ? 74 : 88) * u; } }
// 体のつながり。点の列にそって、節の絵を置く
const body = (c, list, pts, z) => { for (const [lw, col] of [[0.62, INK], [0.5, '#ff5a9e']]) { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); l(c, p, z * lw, col); } list.map((k, i) => [k, pts[i + 1]]).reverse().forEach(([k, q]) => q && put(c, ART[k].seg, q[0], q[1] + z * 0.34, z / 100)); };
// かじったあとのある月。1枚だけ作って使い回す
let moonPic = null;
function bitten(r) {
  const n = Math.round(r * 2.4 * 2); if (moonPic?.width === n) return moonPic; const cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d'), z = n / 2.4; c.translate(n / 2, n / 2); c.scale(z, z);
  c.save(); c.translate(0, 1.095); c.scale(1 / 42, 1 / 42); FOOD.moonball(c); c.restore(); const cut = [[0.5, 0.98, 0.24], [0.62, 0.62, 0.27], [0.86, 0.34, 0.26], [1.0, 0.8, 0.5]];
  c.globalCompositeOperation = 'source-atop'; for (const [x, y, q] of cut) f(c, el(x, y, q + 0.075), INK); c.globalCompositeOperation = 'destination-out'; for (const [x, y, q] of cut) f(c, el(x, y, q), '#000'); return (moonPic = cv);
}
export const LINEUP = ['frog', 'snail', 'crab', 'elephant', 'peacock', 'dragon', 'jelly'];
export const placeOf = (w, h) => { if (w < h * 0.8) { const u = Math.min(w / 590, h / 1150); return { u, mx: w * 0.42, my: h * 0.5, r: 176 * u, title: { x: w * 0.06, y: h * 0.2, s: 1.34 * u } }; } const u = Math.min(h / 657, w / 1100); return { u, mx: w * 0.69, my: h * 0.42, r: 205 * u, title: { x: Math.max(26 * u, w * 0.045), y: h * 0.36, s: 1.42 * u } }; };
export function title(c, w, h, t, team = LINEUP) {
  const { u, mx, my, r, title: q } = placeOf(w, h); night(c, w, h); rays(c, mx, my, Math.hypot(w, h), 16, 'rgba(255,220,120,.16)', t);
  for (const [x, y, s] of [[0.06, 0.08, 1.2], [0.44, 0.1, 1], [0.93, 0.12, 1.3]]) cloud(c, x * w, y * h, s * u, t);
  l(c, pt(`M${mx} -5V${my - r}`), 3 * u, 'rgba(255,255,255,.8)'); c.drawImage(bitten(r), mx - r * 1.2, my - r * 1.2, r * 2.4, r * 2.4);
  city(c, w, h, h * 0.93, u); const z = 150 * u, sway = Math.sin(t / 700) * 5 * u, hx = mx + r * 0.98, hy = my + r * 0.98 + sway;
  const pts = [[hx, hy], [hx + 78 * u, hy + 66 * u], [hx + 20 * u, h * 0.86], [hx - 92 * u, h * 0.9], [hx - 205 * u, h * 0.855], [hx - 318 * u, h * 0.9], [hx - 430 * u, h * 0.86], [hx - 540 * u, h * 0.91]].map(([x, y], i) => [x, y + Math.sin(t / 500 + i) * 3 * u]);
  body(c, team.slice(0, 7), pts, z); c.save(); c.translate(hx, hy + z * 0.72); c.scale(z * 1.62 / 100, z * 1.62 / 100); c.rotate(-0.14); kuu(c, { open: 0.75 + 0.25 * Math.sin(t / 300), dir: 'l' }); c.restore();
  c.fillStyle = '#4a2a8a'; c.fillRect(0, h * 0.945, w, h); l(c, pt(`M0 ${h * 0.945}H${w}`), 4);
  c.save(); c.translate(q.x, q.y); c.transform(1, -0.07, -0.16, 1, 0, 0); const wd = 292 * u, hh = 58 * u; f(c, poly(-6, -170 * u, wd, -170 * u, wd - 12, -170 * u + hh, -18, -170 * u + hh), '#ff3a5a'); l(c, poly(-6, -170 * u, wd, -170 * u, wd - 12, -170 * u + hh, -18, -170 * u + hh), 4 * u); c.font = `900 ${40 * u}px ${JP_FONT}`; c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText('月食い怪獣', 22 * u, -170 * u + hh * 0.54); c.restore();
  kuukuu(c, q.x, q.y + 62 * u, q.s, t); word(c, 'MOON MUNCHER', q.x + 270 * u, q.y + 104 * u, 27 * u, { fill: '#fff', w: 0.3 });
  word(c, 'どんどん食べて、', q.x + 12 * u, q.y + 164 * u, 25 * u, { font: JP_FONT, align: 'left' }); word(c, 'あの月をまるのみしよう', q.x + 12 * u, q.y + 199 * u, 25 * u, { font: JP_FONT, align: 'left' }); if (w < h * 0.8) word(c, '横向きにすると、大きく見えるよ', w * 0.06, hy + 152 * u, 23 * u, { font: JP_FONT, align: 'left' });
}
// 終わり：月をのんで、まるくなったくうくう
export function ending(c, w, h, t, team) {
  const tall = w < h, u = tall ? Math.min(w / 620, h / 1300) : Math.min(h / 657, w / 1000); night(c, w, h); const cx = w * (tall ? 0.5 : 0.3), cy = h * (tall ? 0.2 : 0.55); rays(c, cx, cy - 60 * u, Math.hypot(w, h), 18, 'rgba(255,240,150,.24)', t);
  for (const [x, y, s] of [[0.08, 0.1, 1.1], [0.5, 0.09, 0.9], [0.9, 0.13, 1.2]]) cloud(c, x * w, y * h, s * u, t);
  city(c, w, h, h * 0.95, u * 0.8); const pts = [[cx, cy + 60 * u]]; team.forEach((_, i) => { const a = 0.5 + i * (5.2 / Math.max(6, team.length)); pts.push([cx + Math.cos(a) * 205 * u, cy + 40 * u + Math.sin(a) * 175 * u + Math.sin(t / 400 + i) * 4]); }); body(c, team, [pts[0], ...pts.slice(1)], 104 * u);
  c.save(); c.translate(cx, cy + 172 * u); c.scale(2.75 * u, 2.75 * u * (1 + Math.sin(t / 420) * 0.012)); kuu(c, { open: 0, dir: 'r', blink: t % 3000 < 1400 }); c.restore();
  const g = c.createRadialGradient(cx, cy + 90 * u, 5, cx, cy + 90 * u, 120 * u); g.addColorStop(0, 'rgba(255,250,190,.85)'); g.addColorStop(1, 'rgba(255,250,190,0)'); c.fillStyle = g; c.fillRect(cx - 130 * u, cy - 50 * u, 260 * u, 260 * u);
}
export const areaList = AREAS; export { b, inn, rc };
