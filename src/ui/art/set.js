// 撮影所のセット：描き割りの空・糸でつった月・ベニヤの台・場所ごとの床と背景・まわりの機材。
import { AREAS } from '../../core/kinds.js';
import { INK, b, both, el, f, inn, l, poly, pt, rc } from './pen.js';
import { FOOD } from './foods.js';

export const W = 12, H = 7;
const rnd = (n) => { let q = n; return () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; }; };

// 画面の割り方。w・h は画面の大きさ。盤は手前ほど広い台
export function geom(w, h) {
  const bar = w <= 640 ? 116 : Math.round(Math.min(92, Math.max(58, h * 0.135))), rim = Math.round(Math.max(12, h * 0.042));
  const a = 0.87, z = 1.1, y1 = h - bar - rim, wide = (w - 16) / (W * z);
  const y0 = Math.round(Math.max(h * (h < 460 ? 0.225 : 0.232), y1 - H * wide * 1.75)), row = (y1 - y0) / H; // たて長の画面では、盤をのばさず、空を広くする
  const cw = Math.min(row * 1.62, wide), cx = w / 2;
  const S = (v) => a + (z - a) * (v / H), Y = (v) => { const t = v / H; return y0 + ((y1 - y0) * (a * t + ((z - a) * t * t) / 2)) / (a + (z - a) / 2); };
  return { w, h, bar, rim, y0, y1, cw, cx, S, Y, X: (u, v) => cx + (u - W / 2) * cw * S(v),
    at(x, y) { const s = S(y + 0.5); return { x: cx + (x + 0.5 - W / 2) * cw * s, y: Y(y + 0.86), s: s * cw / 84, k: s * cw, mid: Y(y + 0.5) }; }, // マス(x,y)の足もと
    pick(px, py) { if (py < y0 || py > y1) return null; for (let y = 0; y < H; y++) if (py < Y(y + 1)) { const x = Math.floor((px - cx) / (cw * S(y + 0.5)) + W / 2); return x >= 0 && x < W ? { x, y } : null; } return null; } };
}
const quad = (G, x0, y0, x1, y1) => poly(G.X(x0, y0), G.Y(y0), G.X(x1, y0), G.Y(y0), G.X(x1, y1), G.Y(y1), G.X(x0, y1), G.Y(y1));

const LOOK = { // 空の上・下、床、床の濃い色、台の横板
  pot: ['#5a48c8', '#ff9ec0', '#b87848', '#8a5230', '#e2703c'], yard: ['#4a5ae0', '#ffb4b0', '#7ed957', '#4fae3a', '#eab36c'],
  sand: ['#4a7af0', '#ffd0a0', '#ffe3a0', '#e8bd6c', '#eab36c'], town: ['#5a3cc0', '#ff9a8c', '#c9c2dc', '#a49bc4', '#eab36c'],
  port: ['#3a5ad8', '#ffc09a', '#58c8ec', '#34a4d8', '#eab36c'], mount: ['#4a4ad0', '#ffb8c8', '#9adf6a', '#62b84a', '#eab36c'],
  isle: ['#6a3cc0', '#ff8a6a', '#4cc0e6', '#2c98d0', '#eab36c'], space: ['#2a1a6a', '#8a4ac8', '#4a3a9c', '#382a80', '#eab36c'],
};
export const look = (area) => LOOK[area];

export function sky(c, G, area) {
  const [top, low] = LOOK[area]; const g = c.createLinearGradient(0, 0, 0, G.y0 + 30); g.addColorStop(0, top); g.addColorStop(1, low);
  c.fillStyle = g; c.fillRect(0, 0, G.w, G.y0 + 60);
  c.save(); c.globalAlpha = 0.14; c.strokeStyle = '#fff'; const r = rnd(9); // 描き割りの筆あと
  for (let i = 0; i < 46; i++) { const y = r() * G.y0, x = r() * G.w, n = 60 + r() * 200; c.lineWidth = 4 + r() * 9; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + n / 2, y - 6, x + n, y + 3); c.stroke(); } c.restore();
  if (area === 'space') { const q = rnd(5); for (let i = 0; i < 70; i++) f(c, el(q() * G.w, q() * G.y0, 1 + q() * 1.8), q() < 0.3 ? '#ffd23c' : '#fff'); }
}

// 背景の板（空の前・盤の奥）
function flats(c, G, area) {
  const y = G.y0 + 4, u = G.y0 / 152, r = rnd(area.length * 77 + 3), w = G.w;
  const wood = (x, hh) => { c.globalAlpha = 1; l(c, pt(`M${x} ${y}V${y - hh}`), 3, '#c98a4c'); };
  const ridge = (col, hh, n, seed, line = 3) => { const q = rnd(seed), p = new Path2D(); p.moveTo(-10, y + 12); for (let i = 0; i <= n; i++) p.lineTo((i / n) * (w + 20) - 10, y - (q() * 0.6 + 0.4) * hh * (i % 2 ? 1 : 0.5)); p.lineTo(w + 10, y + 12); p.closePath(); f(c, p, col); l(c, p, line); };
  const soft = (col, hh, n, seed) => { const q = rnd(seed), p = new Path2D(); p.moveTo(-10, y + 12); let x = -10; const st = (w + 20) / n; for (let i = 0; i < n; i++) { const a = hh * (0.55 + q() * 0.45); p.bezierCurveTo(x + st * 0.1, y - a, x + st * 0.9, y - a, x + st, y - hh * 0.25); x += st; } p.lineTo(w + 10, y + 12); p.closePath(); f(c, p, col); l(c, p, 3); };
  if (area === 'pot') { // 庭の柵と葉
    soft('#3c9a5a', 46 * u, 9, 4); for (let x = -8; x < w; x += 34 * u) { const p = poly(x, y + 10, x, y - 38 * u, x + 11 * u, y - 48 * u, x + 22 * u, y - 38 * u, x + 22 * u, y + 10); b(c, p, '#fff4e4', { sh: 3, line: 2.6 }); } f(c, rc(0, y - 26 * u, w, 7 * u, 0), '#fff4e4'); l(c, pt(`M0 ${y - 26 * u}H${w}M0 ${y - 19 * u}H${w}`), 2);
  } else if (area === 'yard') { soft('#58b868', 60 * u, 6, 11); for (let i = 0; i < 9; i++) { const x = (i + 0.3 + r() * 0.4) * w / 9, s = u * (0.55 + r() * 0.2); c.save(); c.translate(x, y + 2); c.scale(s, s); (i % 3 === 1 ? FOOD.tree : FOOD.house)(c); c.restore(); }
  } else if (area === 'sand' || area === 'port' || area === 'isle') {
    f(c, rc(-5, y - 30 * u, w + 10, 44 * u, 0), area === 'isle' ? '#2c88c8' : '#3aa8e0'); l(c, pt(`M0 ${y - 30 * u}H${w}`), 3);
    for (let i = 0; i < 24; i++) { const x = r() * w, yy = y - 24 * u + r() * 22 * u; l(c, pt(`M${x} ${yy}q8 -5 16 0t16 0`), 2.4, 'rgba(255,255,255,.75)'); }
    const put = (k, x, s, dy = 0) => { c.save(); c.translate(x * w, y - 22 * u + dy); c.scale(s * u, s * u); FOOD[k](c); c.restore(); };
    if (area === 'sand') { put('yacht', 0.12, 0.5); put('islet', 0.32, 0.8, 4); put('yacht', 0.62, 0.4); put('light', 0.9, 0.8, 4); }
    if (area === 'port') { put('crane', 0.08, 0.9, 10); put('crane', 0.17, 0.75, 10); put('liner', 0.36, 0.55); put('bridge', 0.6, 1.0, 6); put('crane', 0.9, 0.9, 10); }
    if (area === 'isle') { put('volcano', 0.14, 1.1, 8); put('islet', 0.33, 0.7); put('berg', 0.63, 0.6); put('volcano', 0.88, 0.85, 8); }
  } else if (area === 'town') { for (const [seed, col, hh] of [[3, '#8a6ad8', 74], [8, '#6a4ac0', 52]]) { const q = rnd(seed); let x = -10; while (x < w) { const bw = (26 + q() * 40) * u, bh = (0.4 + q() * 0.6) * hh * u; const p = rc(x, y - bh, bw, bh + 12, 1); f(c, p, col); l(c, p, 2.6); for (let i = 0; i < bw / 11 - 1; i++) for (let j = 0; j < bh / 13 - 1; j++) if (q() < 0.6) f(c, rc(x + 5 + i * 11, y - bh + 6 + j * 13, 5, 6, 0), '#ffe680'); x += bw + q() * 6; } }
  } else if (area === 'mount') { ridge('#8a7ad8', 92 * u, 18, 5); ridge('#5a9a78', 50 * u, 26, 12); soft('#6cc060', 26 * u, 10, 2);
  } else { // 宇宙：黒い布のひだ
    for (let x = -10; x < w; x += 46 * u) { const p = pt(`M${x} ${y + 12}V${y - 14 * u}Q${x + 23 * u} ${y - 30 * u} ${x + 46 * u} ${y - 14 * u}V${y + 12}Z`); b(c, p, '#3a2a88', { sh: 8, line: 2.6 }); }
  }
}

// 台の上の床。マスが数えられるくらいに、うすい市松
function ground(c, G, area) {
  const [, , lite, dark] = LOOK[area], q = quad(G, 0, 0, W, H), r = rnd(area.length * 31 + 7);
  const gr = c.createLinearGradient(0, G.y0, 0, G.y1); gr.addColorStop(0, dark); gr.addColorStop(0.35, lite); gr.addColorStop(1, lite); f(c, q, gr);
  inn(c, q, () => {
    const spot = (n, fn) => { for (let i = 0; i < n; i++) { const u = r() * W, v = r() * H; fn(G.X(u, v), G.Y(v), G.S(v) * G.cw / 84, r); } };
    if (area === 'town') { for (const v of [2, 5]) { f(c, quad(G, -0.1, v, W + 0.1, v + 1), '#8d86a8'); for (let u = 0.2; u < W; u += 1) f(c, quad(G, u, v + 0.46, u + 0.5, v + 0.54), '#fff'); } for (const u of [3, 8]) { f(c, quad(G, u, -0.1, u + 1, H + 0.1), '#8d86a8'); for (let v = 0.2; v < H; v += 1) f(c, quad(G, u + 0.47, v, u + 0.53, v + 0.5), '#fff'); } for (const [u, v] of [[0, 0], [4, 0], [9, 0], [0, 3], [4, 3], [9, 3], [0, 6], [4, 6], [9, 6]]) f(c, quad(G, u + 0.08, v + 0.1, u + (u === 4 ? 3.9 : 2.9), Math.min(H, v + (v === 6 ? 1 : 1.9))), '#b8dc8c'); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x + y) % 2) f(c, quad(G, x, y, x + 1, y + 1), area === 'space' ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.17)');
    if (area === 'pot') { spot(70, (x, y, s) => f(c, el(x, y, 5 * s, 3 * s), 'rgba(80,40,20,.35)')); spot(26, (x, y, s) => { f(c, el(x, y, 9 * s, 4.5 * s), '#6cae44'); }); }
    if (area === 'yard' || area === 'mount') { spot(60, (x, y, s) => l(c, pt(`M${x - 5 * s} ${y - 6 * s}L${x - 2 * s} ${y}L${x} ${y - 9 * s}L${x + 2 * s} ${y}L${x + 6 * s} ${y - 6 * s}`), 2 * s, 'rgba(30,110,40,.45)')); if (area === 'yard') spot(18, (x, y, s) => { for (const a of [0, 1.57, 3.14, 4.71]) f(c, el(x + Math.cos(a) * 3.4 * s, y + Math.sin(a) * 2.4 * s, 2.8 * s, 2 * s), '#fff'); f(c, el(x, y, 2 * s), '#ffd23c'); }); }
    if (area === 'mount') { const p = new Path2D(); p.moveTo(G.X(5, 0), G.Y(0)); p.bezierCurveTo(G.X(7, 2), G.Y(2), G.X(3, 4), G.Y(4), G.X(6, 7.2), G.Y(H) + 9); l(c, p, G.cw * 0.42, '#5cc4ee'); l(c, p, G.cw * 0.12, 'rgba(255,255,255,.55)'); }
    if (area === 'sand') { spot(60, (x, y, s) => f(c, el(x, y, 3 * s, 1.8 * s), 'rgba(190,130,50,.4)')); const p = new Path2D(); p.moveTo(G.X(-0.2, 6), G.Y(6.35)); for (let u = 0; u < W + 1; u++) p.quadraticCurveTo(G.X(u + 0.5, 6), G.Y(u % 2 ? 6.02 : 6.3), G.X(u + 1, 6), G.Y(6.2)); p.lineTo(G.X(W + 1, H), G.Y(H) + 9); p.lineTo(G.X(-1, H), G.Y(H) + 9); p.closePath(); f(c, p, '#58c8ec'); l(c, p, 7, '#fff'); }
    if (area === 'port' || area === 'isle') { spot(54, (x, y, s) => l(c, pt(`M${x} ${y}q${7 * s} ${-5 * s} ${14 * s} 0t${14 * s} 0`), 2.4 * s, 'rgba(255,255,255,.6)')); if (area === 'port') { f(c, quad(G, 0, 0, W, 0.9), '#d8d2e8'); f(c, quad(G, 0, 0.9, W, 1.02), '#a89cc4'); for (let u = 0.4; u < W; u += 1.5) f(c, quad(G, u, 0.72, u + 0.2, 0.92), '#ffd23c'); } }
    if (area === 'space') { spot(90, (x, y, s, q2) => f(c, el(x, y, (1 + q2() * 2) * s), q2() < 0.25 ? '#ffd23c' : 'rgba(255,255,255,.8)')); spot(7, (x, y, s) => f(c, el(x, y, 70 * s, 26 * s, -0.2), 'rgba(255,110,200,.13)')); }
  });
  l(c, q, 4);
}

function studio(c, G) { // 床・三脚カメラ・監督のいす・照明の足
  const g = c.createLinearGradient(0, G.y0, 0, G.h); g.addColorStop(0, '#9a86d8'); g.addColorStop(1, '#c9b6f2'); c.fillStyle = g; c.fillRect(0, G.y0, G.w, G.h - G.y0);
  l(c, pt(`M0 ${G.y0}H${G.w}`), 3); const r = rnd(4);
  for (let i = 0; i < 9; i++) { const y = G.y0 + (G.h - G.y0) * ((i + 1) / 10) ** 1.3; l(c, pt(`M0 ${y}H${G.w}`), 1.6, 'rgba(60,30,120,.16)'); }
  const u = G.h / 657, side = (G.w - G.cw * W * 1.0) / 2;
  const at = (x, y, s, fn) => { c.save(); c.translate(x, y); c.scale(s * u, s * u); fn(); c.restore(); };
  if (side > 60 * u) {
    l(c, pt(`M0 ${G.h * 0.6}C${side * 0.6} ${G.h * 0.56} ${side * 0.1} ${G.h * 0.78} ${side * 0.8} ${G.h * 0.82}`), 5 * u); // ケーブル
    at(side * 0.4, G.y1 + 4, 1.45, () => { // カメラ
      l(c, pt('M0-62L-26 0M0-62L24 0M0-62L3 2'), 7); l(c, pt('M0-62L-26 0M0-62L24 0M0-62L3 2'), 2.6, '#8a86a8');
      for (const [x, y, q] of [[-14, -106, 16], [13, -110, 18]]) { b(c, el(x, y, q), '#3c3458', { sh: 3 }); for (let i = 0; i < 5; i++) f(c, el(x + Math.cos(i * 1.257) * q * 0.58, y + Math.sin(i * 1.257) * q * 0.58, q * 0.2), '#c9b6f2'); }
      b(c, rc(-26, -94, 48, 32, 4), '#5a4e86', { gl: [-17, -88, 4] }); b(c, poly(22, -86, 44, -94, 44, -62, 22, -70), '#3c3458', { sh: 0 }); f(c, el(-16, -70, 4), '#ff4a6a'); });
    at(G.w - side * 0.42, G.y1 + 2, 1.4, () => { // 監督のいす
      l(c, pt('M-24 0L24-40M24 0L-24-40M-24-40V-84M24-40V-84'), 7); l(c, pt('M-24 0L24-40M24 0L-24-40M-24-40V-84M24-40V-84'), 3, '#e0a060');
      b(c, rc(-28, -46, 56, 9, 3), '#ff5a7a', { sh: 2 }); b(c, rc(-28, -84, 56, 20, 3), '#ff5a7a', { sh: 3 }); f(c, rc(-16, -78, 32, 7, 2), '#fff');
      b(c, poly(-14, -46, -8, -58, 16, -66, 16, -40, -8, -46), '#ffd23c', { sh: 2 }); });
    at(side * 0.36, G.y0 + (G.y1 - G.y0) * 0.44, 1.05, () => { both((s) => l(c, pt(`M0-40L${s * 18} 0`), 5)); l(c, pt('M0 0V-92'), 5); b(c, poly(-20, -116, 14, -126, 24, -92, -10, -84), '#ffd23c', { sh: 4 }); b(c, el(19, -108, 8, 18, -0.28), '#fffbe0', { sh: 0 }); });
    at(G.w - side * 0.36, G.y0 + (G.y1 - G.y0) * 0.42, 1.05, () => { b(c, rc(-26, -30, 52, 30, 2), '#e0a868', { sh: 4 }); l(c, pt('M-26-30L26 0M26-30L-26 0'), 2.4, '#a06a34'); b(c, rc(-18, -54, 36, 24, 2), '#7ac0f0', { sh: 3 }); l(c, pt('M-18-42H18'), 2.4); });
  }
}
// 台：横板と、場所の札
function table(c, G, area) {
  const col = LOOK[area][4], y = G.y1, xl = G.X(0, H), xr = G.X(W, H);
  f(c, el(G.cx, y + G.rim, (xr - xl) * 0.53, G.rim * 0.7), 'rgba(50,20,110,.28)');
  const side = poly(G.X(0, 0) - 9, G.y0, xl - 10, y, xl, y, G.X(0, 0), G.y0), sr = poly(G.X(W, 0) + 9, G.y0, xr + 10, y, xr, y, G.X(W, 0), G.y0);
  for (const p of [side, sr]) { f(c, p, '#c98a4c'); l(c, p, 3); }
  const front = poly(xl - 10, y, xr + 10, y, xr + 7, y + G.rim, xl - 7, y + G.rim); f(c, front, col); inn(c, front, () => { const r = rnd(3); for (let i = 0; i < 26; i++) { const x = xl + r() * (xr - xl), yy = y + r() * G.rim; l(c, pt(`M${x} ${yy}q40 3 90 0`), 1.6, 'rgba(120,60,20,.35)'); } f(c, rc(xl - 20, y, xr - xl + 40, 4, 0), 'rgba(255,255,255,.5)'); }); l(c, front, 3.4);
}
// 盤ひとそろいの板（空と月より手前）
export function board(c, G, area) { flats(c, G, area); studio(c, G); table(c, G, area); ground(c, G, area); }

// ---- 動く物 ----
export function moonAt(G, k) { const r = Math.min(46, G.y0 * 0.33), t = 1 - Math.max(0, Math.min(1, k)); return { x: G.w * (0.2 + 0.6 * t), y: r + 8 + (G.y0 - r * 0.6 - 8) * t ** 1.8 * 0.98, r }; }
export function moon(c, x, y, r, t, string = true) {
  const a = Math.sin(t / 900) * 0.03; c.save(); if (string) { l(c, pt(`M${x} -5L${x + a * 40} ${y - r}`), 1.8, 'rgba(255,255,255,.75)'); } c.translate(x + a * 40, y);
  const g = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.9); g.addColorStop(0, 'rgba(255,246,180,.6)'); g.addColorStop(1, 'rgba(255,246,180,0)'); c.fillStyle = g; c.fillRect(-r * 2, -r * 2, r * 4, r * 4);
  c.translate(0, r * 1.095); c.scale(r / 42, r / 42); FOOD.moonball(c); c.restore();
}
export function cloud(c, x, y, s, t) { c.save(); const d = Math.sin(t / 1300 + x) * 3; both((q) => l(c, pt(`M${x + q * 18 * s} -5L${x + q * 18 * s + d} ${y - 8 * s}`), 1.4, 'rgba(255,255,255,.6)')); c.translate(x + d, y); c.scale(s, s); const p = new Path2D(); for (const [a, q, r] of [[-26, 2, 13], [-8, -7, 17], [14, -4, 16], [30, 4, 11], [2, 5, 16]]) p.addPath(el(a, q, r)); l(c, p, 6); f(c, p, '#fff'); for (const [a, q, r] of [[-22, 10, 10], [4, 14, 14], [26, 11, 9]]) f(c, el(a, q, r, r * 0.4), '#e0d4fa'); c.restore(); }
export function lights(c, G, t) { // 上のすみの照明と光のすじ
  c.save(); c.globalCompositeOperation = 'screen'; both((s) => { const x = G.cx + s * G.w * 0.47, a = Math.sin(t / 2600 + s) * 0.02; const g = c.createLinearGradient(x, 0, G.cx, G.y1); g.addColorStop(0, 'rgba(255,240,170,.34)'); g.addColorStop(1, 'rgba(255,240,170,0)'); f(c, poly(x - 14, 20, x + 14, 20, G.cx + (0.36 + a) * G.w * -s * 0.2, G.y1, G.cx + (0.36 + a) * G.w * s * 0.9, G.y1), g); }); c.restore();
  both((s) => { c.save(); c.translate(G.cx + s * G.w * 0.47, 10); c.scale(s * G.h / 657, G.h / 657); c.rotate(0.5); b(c, rc(-22, -20, 40, 34, 5), '#4a3e70', { gl: [-12, -12, 4] }); b(c, el(-2, 16, 21, 8), '#fff8c8', { sh: 0 }); c.restore(); });
}
// 場所の小さな見本（行き先を選ぶ台車）
export function mini(c, w, h, area, foods, seed = 1) {
  const G = { w, h, y0: h * 0.4, y1: h * 0.94, cw: w / 13, cx: w / 2, rim: 0 }; const S = (v) => 0.87 + 0.23 * (v / H), Y = (v) => G.y0 + (G.y1 - G.y0) * (v / H); Object.assign(G, { S, Y, X: (u, v) => G.cx + (u - W / 2) * G.cw * S(v) });
  sky(c, G, area); flats(c, G, area); f(c, rc(0, G.y0, w, h, 0), '#c98a4c'); ground(c, G, area);
  const r = rnd(seed), list = foods.map((k, i) => ({ k, x: 0.09 + (0.82 * i) / (foods.length - 1), y: 0.62 + (i % 2) * 0.27 + r() * 0.03, s: 0.5 + (0.45 * i) / foods.length })).sort((p, q) => p.y - q.y);
  for (const o of list) { c.save(); c.translate(o.x * w, o.y * h); c.scale(o.s * h / 160, o.s * h / 160); FOOD[o.k](c); c.restore(); }
}
export const areaName = (a) => AREAS[a].name;
