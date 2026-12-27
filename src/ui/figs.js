// 遊び方の図。本物の絵で描く。canvas[data-fig] と canvas[data-art] を見つけて描き入れる。
import { INK, el, f, l, poly, pt } from './art/pen.js';
import { EXTRA } from '../core/game.js';
import { ART, kuu } from './art/kaiju.js';
import { FOOD } from './art/foods.js';
import { mini } from './art/set.js';
import { JP_FONT, tab, word } from './letters.js';

const put = (c, fn, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); fn(c); c.restore(); };
const K = (c, x, y, s, o = {}) => put(c, (z) => kuu(z, o), x, y, s), S = (c, k, x, y, s) => put(c, ART[k].seg, x, y, s), A = (c, k, x, y, s) => put(c, ART[k].stand, x, y, s), F = (c, k, x, y, s) => put(c, FOOD[k], x, y, s);
const ground = (c, col = '#8fdc68') => { const g = c.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, '#6a5ae0'); g.addColorStop(1, '#ffb4c8'); c.fillStyle = g; c.fillRect(0, 0, 560, 244); c.fillStyle = col; c.fillRect(0, 150, 560, 100); l(c, pt('M0 150H560'), 3); };
const tube = (c, x0, x1, y) => { l(c, pt(`M${x0} ${y}H${x1}`), 42); l(c, pt(`M${x0} ${y}H${x1}`), 34, '#ff5a9e'); };
const arrow = (c, x, y, s = 1, col = '#ffd23c') => { const p = poly(x, y - 9 * s, x + 18 * s, y - 9 * s, x + 18 * s, y - 20 * s, x + 40 * s, y, x + 18 * s, y + 20 * s, x + 18 * s, y + 9 * s, x, y + 9 * s); f(c, p, col); l(c, p, 3); };
const FIG = {
  cycle: (c) => { ground(c); F(c, 'ichigo', 48, 206, 0.8); K(c, 146, 212, 1, { open: 0.8, dir: 'l' }); arrow(c, 206, 170); K(c, 312, 214, 1.4); arrow(c, 384, 170); c.save(); c.beginPath(); c.rect(440, 116, 108, 84); c.clip(); c.translate(440, 116); mini(c, 108, 84, 'yard', ['tree', 'house']); c.restore(); l(c, pt('M440 116H548V200H440Z'), 4); F(c, 'moonball', 500, 88, 0.72); word(c, '食べる', 98, 34, 22, { font: JP_FONT }); word(c, '重くなる', 312, 34, 22, { font: JP_FONT }); word(c, '場所ごと', 410, 34, 0.1, { font: JP_FONT }); },
  walk: (c) => { ground(c); c.fillStyle = 'rgba(255,255,255,.35)'; for (const x of [30, 250, 470]) c.fillRect(x, 156, 110, 80); F(c, 'cherry', 85, 220, 1); K(c, 280, 226, 1.05, { dir: 'l' }); F(c, 'car', 480, 218, 0.95); tab(c, '＋10g', 85, 118, 22, '#fff', INK); arrow(c, 200, 180, -1); word(c, '重すぎる', 480, 128, 20, { font: JP_FONT, fill: '#ff8aa8' }); },
  moon: (c) => { ground(c); for (let i = 0; i < 9; i++) f(c, el(120 + i * 46, 60 + (i * i) * 1.6, 4), '#fff'); F(c, 'moonball', 92, 112, 1); word(c, '12', 92, 64, 38); F(c, 'house', 470, 178, 0.9); F(c, 'tree', 540, 176, 0.9); K(c, 260, 224, 0.95); },
  seg: (c) => { ground(c); A(c, 'hedgehog', 70, 214, 1); l(c, el(70, 212, 48, 17), 5, '#ff4a9a'); arrow(c, 136, 176); tube(c, 250, 460, 180); S(c, 'snail', 460, 216, 0.95); S(c, 'hedgehog', 370, 216, 0.95); K(c, 268, 220, 1.15, { dir: 'l', open: 0.5 }); word(c, '節', 416, 92, 26, { font: JP_FONT }); },
  grab: (c) => { ground(c); tube(c, 110, 330, 180); S(c, 'snail', 330, 216, 0.95); S(c, 'frog', 224, 216, 0.95); K(c, 116, 220, 1.1, { dir: 'l' }); F(c, 'ichigo', 440, 128, 0.7); const p = pt('M224 160Q330 40 436 100'); c.setLineDash([12, 8]); l(c, p, 9); l(c, p, 5, '#5cd84a'); c.setLineDash([]); word(c, '×1.5', 330, 112, 28, { fill: '#ffd23c' }); },
  order: (c) => { ground(c); tube(c, 90, 450, 190); K(c, 96, 228, 1.05, { dir: 'l' }); S(c, 'frog', 210, 224, 0.95); S(c, 'bee', 320, 224, 0.95); S(c, 'snail', 440, 196, 1.05); const p = pt('M440 78C400 30 260 30 214 92m-4 -20l4 22l20 -8'); l(c, p, 9); l(c, p, 5, '#ffd23c'); },
  tail: (c) => { ground(c); K(c, 120, 222, 1.15, { open: 0.9 }); S(c, 'pill', 240, 216, 0.95); arrow(c, 306, 176); F(c, 'moonball', 440, 134, 1); word(c, `＋${EXTRA}歩`, 440, 178, 34, { fill: '#ffd23c' }); },
  gulp: (c) => { ground(c); K(c, 170, 238, 1.95, { open: 1 }); c.save(); c.translate(350, 70); c.rotate(0.12); c.beginPath(); c.rect(0, 0, 160, 110); c.clip(); mini(c, 160, 110, 'town', ['shop', 'bill', 'tower']); c.restore(); c.save(); c.translate(350, 70); c.rotate(0.12); l(c, pt('M0 0H160V110H0Z'), 5); c.restore(); },
  drop: (c) => { ground(c, '#ffe3a0'); l(c, el(160, 206, 52, 18), 5, '#fff'); c.globalAlpha = 0.55; F(c, 'boat', 160, 150, 0.9); c.globalAlpha = 1; l(c, pt('M160 160v28m-9 -9l9 9l9 -9'), 5, '#fff'); F(c, 'tug', 380, 216, 1); l(c, pt('M440 180h38m-12 -11l12 11l-12 11'), 6, '#fff'); },
  mouth: (c) => { ground(c); K(c, 150, 236, 1.7, { open: 1, dir: 'r' }); F(c, 'rock', 330, 172, 0.8); F(c, 'hill', 350, 206, 0.9); F(c, 'forest', 330, 240, 0.8); l(c, pt('M262 120Q292 178 262 236'), 6, '#ffd23c'); word(c, '×3', 468, 150, 64, { fill: '#ffd23c' }); },
  unit: (c) => { ground(c); [['ichigo', '28g', 0.7], ['bike', '40kg', 0.8], ['house', '60t', 0.9], ['fuji', '2兆t', 1], ['pluto', '1,300京t', 1.1]].forEach(([k, t, s], i) => { F(c, k, 58 + i * 110, 212, s); tab(c, t, 58 + i * 110, 64, 15, INK); }); },
};
export function paint(root) {
  for (const cv of root.querySelectorAll('canvas[data-fig]')) { const c = cv.getContext('2d'); c.save(); c.scale(cv.width / 560, cv.height / 244); FIG[cv.dataset.fig](c); c.restore(); }
  for (const cv of root.querySelectorAll('canvas[data-art]')) { const k = cv.dataset.art, c = cv.getContext('2d'), z = Math.min(2, devicePixelRatio || 1), w = (cv.clientWidth || cv.width) * z; cv.width = cv.height = w; c.scale(w / 100, w / 100); c.translate(50, 84); const s = 0.78; c.scale(s, s); (k[0] === '@' ? ART[k.slice(1)].stand : k[0] === '#' ? ART[k.slice(1)].seg : FOOD[k])(c); }
}
export const FIGS = Object.keys(FIG);
