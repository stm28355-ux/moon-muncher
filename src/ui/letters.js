// 字の描き方（斜め・ふちつき・はしを切った札）。盤とポスターの両方で使う
import { INK, f, l, poly } from './art/pen.js';
export const JP_FONT = '"Yu Gothic UI", Meiryo, "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif';
// 節の役目の色。体の下の札・図鑑の見出しと印で、同じ色を使う
export const ROLE = { つまむ: '#12794a', ふやす: '#b5480a', つなぐ: '#2a5bd7' };
export const NUM_FONT = `"Arial Black", ${JP_FONT}`;
export function word(c, t, x, y, px, { fill = '#fff', edge = INK, w = 0.26, skew = -0.16, font = NUM_FONT, align = 'center', base = 'middle' } = {}) {
  c.save(); c.translate(x, y); c.transform(1, 0, skew, 1, 0, 0); c.font = `900 ${px}px ${font}`; c.textAlign = align; c.textBaseline = base; c.lineJoin = 'round';
  if (w) { c.strokeStyle = edge; c.lineWidth = px * w; c.strokeText(t, 0, 0); } c.fillStyle = fill; c.fillText(t, 0, 0); const m = c.measureText(t).width; c.restore(); return m;
}
export function tab(c, t, x, y, px, bg, fg = '#fff', line = 2.4) {
  c.save(); c.font = `900 ${px}px ${NUM_FONT}`; const w = c.measureText(t).width + px * 1.1, h = px * 1.5; c.translate(x, y);
  const p = poly(-w / 2 + 4, -h / 2, w / 2 + 4, -h / 2, w / 2 - 4, h / 2, -w / 2 - 4, h / 2); f(c, p, bg); if (line) l(c, p, line); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, px * 0.06); c.restore(); return w;
}
