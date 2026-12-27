// 盤の絵と動き。心臓部の log を順に再生する。決まりは持たない（数は全部、心臓部と peek から）。
import { AREAS, KAIJU, tagOf } from '../core/kinds.js';
import { canGulp } from '../core/game.js';
import { peek } from '../core/peek.js';
import { fitCanvas } from './canvas.js';
import { easeInOut, easeOut, makeFx } from './fx.js';
import { play } from './audio.js';
import { weight } from './format.js';
import { INK, el, f, l, poly, pt, sprite } from './art/pen.js';
import { ART, kuu } from './art/kaiju.js';
import { FOOD } from './art/foods.js';
import { JP_FONT as JP, tab, word } from './letters.js';
import { board, cloud, geom, lights, moon, moonAt, sky } from './art/set.js';

export const fx = makeFx();
const draws = { ...Object.fromEntries(Object.entries(FOOD).map(([k, fn]) => [k, fn])), ...Object.fromEntries(Object.entries(ART).flatMap(([k, a]) => [[`@${k}`, a.stand], [`#${k}`, a.seg]])) };
const dimmed = (fn) => (c) => { fn(c); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(58,34,120,.42)'; c.fillRect(-200, -200, 400, 400); };
// 絵を置く。k：'seed'・'@frog'（立ち姿）・'#frog'（節の姿）。s は 100 の箱を何 px にするか
let base = 100;
export function stamp(c, k, x, y, s, { dim = false, alpha = 1, sx = 1, sy = 1, rot = 0 } = {}) {
  const v = sprite(dim ? `${k}~` : k, base, dim ? dimmed(draws[k]) : draws[k], { w: 1.9, h: 1.7, foot: 0.24 }), q = s / base;
  c.save(); if (alpha < 1) c.globalAlpha = alpha; c.translate(x, y); if (rot) c.rotate(rot); c.scale(q * sx, q * sy); c.drawImage(v.cv, -v.ox, -v.oy); c.restore();
}

export function makeView(canvas) {
  let G = null, back = null, D = null, s = null, look4 = {}, hover = null, focus = null, clock = 0, line = [], zoom = null, shown = 0, calm = false, snap = null;
  const fit = () => { if (!pic) return; G = geom(pic.w, pic.h); back = null; base = Math.round(Math.max(70, G.cw * 1.15 * pic.k)); };
  let pic = null; pic = fitCanvas(canvas, fit); fit();
  const ctx = pic.ctx;
  const bg = (area) => { // 動かない絵は1枚にまとめる
    if (back?.area === area && back.w === pic.w && back.h === pic.h) return back;
    const mk = (fn) => { const cv = document.createElement('canvas'); cv.width = pic.w * pic.k; cv.height = pic.h * pic.k; const c = cv.getContext('2d'); c.scale(pic.k, pic.k); fn(c); return cv; };
    back = { area, w: pic.w, h: pic.h, sky: mk((c) => sky(c, G, area)), set: mk((c) => board(c, G, area)) }; return back;
  };
  // 画面に出している形。s から作り、再生の間だけ少しずつ s に近づける
  const fresh = (q) => ({ items: new Map(q.items.map((it) => [it.id, { it, x: it.x, y: it.y, size: it.size, a: 1, z: 1 }])), body: q.body.map((o) => ({ ...o })), path: q.path, old: q.path, move: 1, size: q.size, steps: q.steps, pulse: [], bite: 0, dir: q.dir ?? 'r', q });
  const rank = (size, area) => { const A = AREAS[area], lo = Math.log(A.start * 0.4), hi = Math.log(A.foods.at(-1)[2]); return Math.max(0, Math.min(1, (Math.log(size) - lo) / (hi - lo))); };
  const headAt = () => { const p = D.path[0], o = D.old[0], k = easeOut(D.move), A = G.at(o.x, o.y), B = G.at(p.x, p.y); return { x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, k: A.k + (B.k - A.k) * k, z: Math.max(p.y, o.y) }; };
  const segAt = (i) => { const p = D.path[i + 1] ?? D.path.at(-1), o = D.old[Math.min(i + 1, D.old.length - 1)], k = easeOut(D.move), A = G.at(o.x, o.y), B = G.at(p.x, p.y); return { x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, k: A.k + (B.k - A.k) * k, z: p.y }; };

  function set(q, { quiet = false } = {}) { s = q; D = fresh(q); shown = quiet ? shown : q.size; line = []; look4 = peek(q); }
  // 1手の再生。line：[時刻, すること]
  function run(p, q, done) {
    finish(); s = q; look4 = {}; const old = p.path; D = fresh(p); D.old = old; D.path = q.path.length ? q.path : p.path; D.move = 0; D.dir = q.dir ?? 'r'; D.steps = q.steps;
    let t = 0; const at = (ms, fn) => line.push([ms, fn]); line = [];
    const works = q.log.filter((e) => e.e === 'work').length, sum = q.log.find((e) => e.e === 'sum'); let n = 0;
    const step = works > 10 ? Math.max(9, Math.min(80, 1500 / works)) : 95;
    at(0, () => play('step'));
    t = 120;
    for (const e of q.log) {
      if (e.e === 'bite') { D.eat = e.it.id; at(t, () => { D.items.delete(e.it.id); D.bite = 1; play('bite'); puff(G.at(e.x, e.y), 7); }); t += 60; }
      if (e.e === 'work') { const m = n++, big = e.got.length || e.tear; at(t, () => work(e, m)); t += big ? step * 1.5 : step * Math.max(0.45, 1 - m * 0.02); }
      if (e.e === 'gain') at(t + 30, () => { D.size = e.size; });
      if (e.e === 'sum') { at(t + 60, () => total(e, sum.total / p.size)); t += 90; }
      if (e.e === 'grow') { at(t + 40, () => grow(e, q)); t += 160; }
    }
    const mv = q.log.filter((e) => e.e === 'move' || e.e === 'drop'); let drops = 0;
    for (const e of mv) at(t, () => { if (e.e === 'move') { const o = D.items.get(e.id); if (o) { o.fx = o.x; o.fy = o.y; o.x = e.to.x; o.y = e.to.y; o.t = 0; } } else { D.items.set(e.it.id, { it: e.it, x: e.it.x, y: e.it.y, size: e.it.size, a: 1, z: 1, fall: 0 }); if (!drops++) play('drop'); } });
    at(t + (mv.length ? 140 : 20), () => { const keep = D; set(q, { quiet: true }); D.pulse = keep.pulse; for (const [id, o] of keep.items) { const v = D.items.get(id); if (v) { v.fx = o.fx; v.fy = o.fy; v.t = o.t; v.fall = o.fall; } } D.move = keep.move; D.old = keep.old; done?.(); });
    line.sort((a, z) => a[0] - z[0]); line.t = 0; line.busy = t;
  }
  function finish() { if (!line.length) return; const l2 = line; line = []; const last = l2.at(-1)[1]; D.move = 1; last(); D.old = D.path; }
  const puff = (p, n, col = '#fff') => fx.burst(n, (r) => ({ x: p.x, y: p.y - p.k * 0.3, vx: (r() - 0.5) * 260, vy: -60 - r() * 190, g: 520, ms: 420, draw: (c, o) => { const q = el(o.x, o.y, 5 * o.out + 1.5); f(c, q, col); l(c, q, 2); } }));
  function work(e, m) {
    D.pulse[e.i] = 1; const at = segAt(e.i); const got = e.got.length || e.tear?.length; play(got ? 'grab' : 'work', m);
    for (const it of e.got) { const o = D.items.get(it.id); const from = G.at(it.x, it.y); D.items.delete(it.id); const k = it.k ? `@${it.k}` : it.t, sz = from.k * (0.6 + 0.45 * rank(it.size, s.area)); void o; fx.fly({ from: { x: from.x, y: from.y }, to: { x: at.x, y: at.y - at.k * 0.3 }, high: 40, ms: 240, draw: (c, v) => stamp(c, k, v.x, v.y, sz * (1 - v.k * 0.55), { rot: v.k * 5 }) }); }
    for (const it of e.tear ?? []) { const o = D.items.get(it.id); if (o) { o.size = it.size; o.hit = 1; } puff(G.at(it.x, it.y), 5, '#ffd23c'); }
    for (const it of e.put ?? []) D.items.set(it.id, { it, x: it.x, y: it.y, size: it.size, a: 1, z: 1, fall: 0.6 });
    const plus = ['bee', 'octopus', 'snake', 'turtle', 'pill'].includes(e.as ?? e.k); const r = plus ? 1 + (e.v1 - e.v0) / D.size : e.v1 / e.v0; let t = '';
    if (plus && e.v1 > e.v0) t = `＋${weight(e.v1 - e.v0)}`; else if (r > 1.004) t = `×${r >= 100 ? Math.round(r) : r.toFixed(1)}`; else if (e.loop) t = 'もどす'; else if (e.split) t = `${e.split}つに`; else if (KAIJU[e.k].group === 'つなぐ' && e.k !== 'parrot') t = 'もう一回';
    if (t && m < 60) fx.add({ x: at.x, y: at.y - at.k * 0.95 - (m % 3) * 9, vy: -42, ms: 640, draw: (c, v) => { c.globalAlpha = v.out; word(c, t, v.x, v.y, Math.min(30, G.cw * 0.27) * (1 + Math.max(0, 0.4 - v.k * 4)), { fill: r >= (plus ? 1.5 : 3) ? '#ffd23c' : '#fff' }); c.globalAlpha = 1; } });
  }
  function total(e, ratio) {
    const h = headAt(), hot = ratio >= 1; play(hot ? 'big' : 'gain'); if (hot && !calm) fx.shake(Math.min(12, 4 + ratio * 1.5));
    const px = Math.min(G.cw * 0.62, G.cw * (0.27 + Math.min(0.35, ratio * 0.12)));
    fx.add({ x: Math.max(G.cw * 1.4, Math.min(pic.w - G.cw * 1.4, h.x)), y: Math.max(40, h.y - h.k * 1.25), vy: -26, ms: 1000 + Math.min(500, ratio * 200), draw: (c, v) => { c.globalAlpha = v.out; const z = 1 + Math.max(0, 0.5 - v.k * 5); word(c, `＋${weight(e.total)}`, v.x, v.y, px * z, { fill: hot ? '#ffd23c' : '#fff' }); if (e.count > 1) word(c, `${e.count}連鎖`, v.x, v.y - px * 0.95 * z, px * 0.58 * z, { fill: '#ff8ac0' }); c.globalAlpha = 1; } });
    if (hot) fx.burst(14, (r) => ({ x: h.x, y: h.y - h.k * 0.4, vx: (r() - 0.5) * 560, vy: -120 - r() * 300, g: 700, ms: 700, draw: (c, v) => { const q = poly(v.x, v.y - 9, v.x + 3, v.y - 3, v.x + 9, v.y, v.x + 3, v.y + 3, v.x, v.y + 9, v.x - 3, v.y + 3, v.x - 9, v.y, v.x - 3, v.y - 3); f(c, q, '#ffd23c'); l(c, q, 2); } }));
  }
  function grow(e, q) { play('grow'); D.body = q.body.map((o) => ({ ...o })); D.path = q.path; D.pulse[e.i] = 1.8; const p = segAt(e.i); puff(p, 12, '#ff8ac0'); fx.add({ x: p.x, y: p.y - p.k, vy: -30, ms: 1100, draw: (c, v) => { c.globalAlpha = v.out; word(c, e.lv > 1 ? `${KAIJU[e.k].name} そだった` : KAIJU[e.k].name, v.x, v.y, G.cw * 0.26, { fill: '#ff8ac0', font: JP }); c.globalAlpha = 1; } }); }

  function drawField(c, t, { hud = true } = {}) {
    const area = s.area, B = bg(area), all = AREAS[area].steps + 6, m = moonAt(G, D.steps / all), last = area === 'space';
    c.drawImage(B.sky, 0, 0, pic.w, pic.h);
    for (let i = 0; i < Math.min(all, D.steps); i++) { const q = moonAt(G, i / all); f(c, el(q.x, q.y, 2.6), 'rgba(255,255,255,.8)'); } // 残りの道
    for (const [x, y, z] of [[0.1, 0.32, 1.05], [0.42, 0.24, 0.72], [0.7, 0.2, 0.9], [0.9, 0.42, 0.7]]) cloud(c, x * pic.w, y * G.y0, z * G.y0 / 152, t);
    moon(c, m.x, m.y, m.r * (last ? 1.12 : 1), calm ? 0 : t);
    c.drawImage(B.set, 0, 0, pic.w, pic.h);
    if (hud) { const y = Math.min(m.y, G.y0 - 24); word(c, `${D.steps}`, m.x, y, m.r * 0.95, { fill: D.steps <= 5 ? '#ff4a6a' : '#fff', w: 0.24 }); word(c, '歩', m.x + m.r * (D.steps > 9 ? 0.98 : 0.68), y + m.r * 0.22, m.r * 0.42, { font: JP, w: 0.3 }); }
    drawBoard(c, t, hud); lights(c, G, calm ? 0 : t);
  }
  function drawBoard(c, t, hud) {
    const area = s.area, live = !line.length && s.phase === 'field', can = (o) => o.size <= D.size;
    // 足もとの印：食べられる物は明るい輪、怪獣は回る輪
    for (const o of D.items.values()) {
      const p = pos(o), k = p.k; if (o.fall !== undefined && o.fall < 1) continue;
      if (o.it.k) { c.save(); c.setLineDash([k * 0.13, k * 0.09]); c.lineDashOffset = -t / 40; l(c, el(p.x, p.y - k * 0.03, k * 0.45, k * 0.2), 4, can(o) ? '#ff4a9a' : 'rgba(255,90,160,.55)'); c.restore(); }
      else if (can(o)) { f(c, el(p.x, p.y - k * 0.02, k * 0.42, k * 0.17), 'rgba(255,255,255,.62)'); } else f(c, el(p.x, p.y - k * 0.02, k * 0.36, k * 0.13), 'rgba(40,16,90,.22)');
    }
    for (const n of (live && s.next) || []) { const p = G.at(n.x, n.y); l(c, el(p.x, p.y - p.k * 0.04, p.k * 0.34, p.k * 0.15), 2.4, '#fff'); stamp(c, n.t, p.x, p.y - p.k * (0.15 + 0.06 * Math.sin(t / 260)), p.k * 0.55, { alpha: 0.5 }); const y = p.y - p.k * 0.86; l(c, pt(`M${p.x} ${y}v${p.k * 0.16}m-5 -5l5 5l5 -5`), 3, '#fff'); }
    // 体の管
    const pts = [headAt(), ...D.body.map((_, i) => segAt(i))];
    for (const [w, col] of [[0.5, INK], [0.4, '#ff5a9e']]) for (let i = 1; i < pts.length; i++) { const [A, Z] = [pts[i - 1], pts[i]]; if (Math.hypot(A.x - Z.x, A.y - Z.y) > 2) l(c, pt(`M${A.x} ${A.y - A.k * 0.26}L${Z.x} ${Z.y - Z.k * 0.26}`), A.k * w, col); }
    const list = [];
    for (const o of D.items.values()) list.push({ z: o.y + 0.02, fn: () => item(c, o, t, can(o), area) });
    pts.slice(1).forEach((p, i) => list.push({ z: p.z + 0.1 - i * 0.001, fn: () => seg(c, p, i, t) }));
    list.push({ z: pts[0].z + 0.2, fn: () => head(c, pts[0], t) });
    list.sort((a, z) => a.z - z.z).forEach((o) => o.fn());
    // 重さの札は、絵を全部描いた後に（背の高い物が手前にあっても読める）。くうくうの顔にはかぶせない
    for (const o of D.items.values()) if (!can(o) && !(o.fall < 1)) { const p = pos(o), h = pts[0]; if (Math.abs(p.x - h.x) < p.k * 0.7 && p.y < h.y && h.y - p.y < p.k * 0.9) continue; tab(c, weight(o.size), p.x, p.y + p.k * 0.03, Math.max(9.5, p.k * 0.138), 'rgba(42,24,56,.88)', '#fff', 0); }
    if (live && hud) marks(c, t);
  }
  const pos = (o) => { const A = G.at(o.x, o.y); if (o.fx === undefined || (o.t ?? 1) >= 1) return A; const B = G.at(o.fx, o.fy), k = easeInOut(o.t); return { x: B.x + (A.x - B.x) * k, y: B.y + (A.y - B.y) * k, k: A.k }; };
  function item(c, o, t, ok, area) {
    const p = pos(o), r = rank(o.size, area), z = p.k * (o.it.k ? 0.86 : 0.58 + 0.5 * r) * (1 + 0.2 * (o.hit ?? 0)), hop = ok && !calm ? Math.abs(Math.sin(t / 330 + o.it.id * 1.7)) * p.k * 0.05 : 0;
    const fall = o.fall !== undefined && o.fall < 1 ? (1 - easeOut(o.fall)) * G.y1 * 0.6 : 0, half = o.it.t === 'imo' ? 0.9 : 1;
    stamp(c, o.it.k ? `@${o.it.k}` : o.it.t, p.x, p.y - hop - fall, z * half, { dim: !ok, sy: 1 + hop / p.k * 0.6 });
    if (Array.isArray(o.it.mv) && !line.length) { const [dx, dy] = o.it.mv, y = p.y - z * 0.4; l(c, pt(`M${p.x + dx * z * 0.52} ${y + dy * z * 0.5}m${-dx * 6 - Math.abs(dy) * 6} ${-dy * 6 - Math.abs(dx) * 6}l${dx * 6 + Math.abs(dy) * 6} ${dy * 6 + Math.abs(dx) * 6}l${-dx * 6 + Math.abs(dy) * 6} ${-dy * 6 + Math.abs(dx) * 6}`), 3.4, '#fff'); }
  }
  function seg(c, p, i, t) {
    const o = D.body[i], q = Math.max(0, D.pulse[i] ?? 0), w = calm ? 0 : Math.sin(t / 420 + i) * 0.02, z = p.k * 0.8 * (1 + q * 0.32);
    if (q > 0.05) { c.save(); c.globalAlpha = Math.min(1, q); f(c, el(p.x, p.y - p.k * 0.3, z * 0.62), 'rgba(255,240,140,.75)'); c.restore(); }
    stamp(c, `#${o.k}`, p.x, p.y + p.k * 0.04, z, { sx: 1 + w, sy: 1 - w }); if (o.lv > 1) word(c, `${o.lv}`, p.x + z * 0.3, p.y - p.k * 0.06, p.k * 0.24, { fill: '#ffd23c' });
  }
  function head(c, p, t) {
    const A = AREAS[s.area], g = Math.max(0, Math.min(1, Math.log(D.size / A.start) / Math.log(A.goal / A.start))), z = p.k * (0.95 + 0.22 * g), open = D.eat && D.move < 1 ? 1 : D.bite > 0 ? 0.6 * D.bite : canGulp(s) && !line.length ? 0.5 + 0.5 * Math.sin(t / 160) : 0;
    c.save(); c.translate(p.x, p.y + p.k * 0.05); const w = D.bite > 0 ? D.bite * 0.12 : calm ? 0 : Math.sin(t / 380) * 0.018; c.scale((z / 100) * (1 + w), (z / 100) * (1 - w)); kuu(c, { open, dir: D.dir ?? 'r', blink: !calm && t % 3700 < 130, sad: s.steps <= 0 && !canGulp(s) && !line.length }); c.restore();
  }
  // 進む前の見せ方：矢印・増える重さ・どの節が何をつまむか
  function marks(c, t) {
    const h = G.at(s.path[0].x, s.path[0].y), cur = look4[hover] ?? null, bob = calm ? 0 : Math.sin(t / 240) * 3;
    if (cur?.ok) for (const g of cur.pulls) { const A = G.at(g.from.x, g.from.y), B = G.at(g.to.x, g.to.y); c.save(); c.setLineDash([9, 7]); c.lineDashOffset = -t / 28; const p = pt(`M${A.x} ${A.y - A.k * 0.35}Q${(A.x + B.x) / 2} ${Math.min(A.y, B.y) - A.k * 0.9} ${B.x} ${B.y - B.k * 0.3}`); l(c, p, 7); l(c, p, 3.6, ART[g.k].col ?? '#ffd23c'); c.restore(); l(c, el(B.x, B.y - B.k * 0.28, B.k * 0.42, B.k * 0.36), 3.6, '#ffd23c'); }
    for (const m of Object.values(look4)) {
      const p = G.at(m.x, m.y), on = m.d === hover; if (!m.ok) { if (on && m.heavy) l(c, pt(`M${p.x - 13} ${p.y - p.k * 0.45 - 13}l26 26m0 -26l-26 26`), 7, '#ff3a5a'); continue; }
      const [dx, dy] = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[m.d], ax = h.x + dx * (h.k * 0.68 + bob), ay = m.d === 'u' ? h.y - h.k * 1.17 - bob : m.d === 'd' ? h.y + h.k * 0.24 + bob : h.y - h.k * 0.32, z = G.cw * 0.115;
      if (on) l(c, el(p.x, p.y - p.k * 0.03, p.k * 0.47, p.k * 0.23), 4.5, '#ffd23c');
      const a = poly(ax + dx * z, ay + dy * z, ax - dx * z * 0.6 + dy * z, ay - dy * z * 0.6 + dx * z, ax - dx * z * 0.6 - dy * z, ay - dy * z * 0.6 - dx * z); f(c, a, m.gain ? '#ffd23c' : '#fff'); l(c, a, 3);
      if (m.gain) { const hot = m.ratio >= 1, y = p.y + p.k * 0.05; tab(c, `＋${weight(m.gain)}`, p.x, y, Math.max(11, p.k * (hot ? 0.21 : 0.165)), hot ? '#ffd23c' : m.grow ? '#ff5a9e' : '#fff', hot ? INK : m.grow ? '#fff' : INK); if (m.count > 1) tab(c, `${m.count}連鎖`, p.x, y - p.k * (hot ? 0.24 : 0.2), Math.max(9, p.k * 0.12), INK, '#fff', 0); }
    }
    if (focus) l(c, el(G.at(focus.x, focus.y).x, G.at(focus.x, focus.y).y - 3, h.k * 0.47, h.k * 0.22), 3, '#fff');
  }

  function step(dt) {
    clock += dt; if (!D) return;
    D.move = Math.min(1, D.move + dt / 130); D.bite = Math.max(0, D.bite - dt / 170); D.pulse = D.pulse.map((v) => Math.max(0, (v ?? 0) - dt / 210));
    for (const o of D.items.values()) { if (o.t !== undefined) o.t = Math.min(1, o.t + dt / 200); if (o.fall !== undefined) o.fall = Math.min(1, o.fall + dt / 260); if (o.hit) o.hit = Math.max(0, o.hit - dt / 200); }
    if (line.length) { line.t += dt; while (line.length && line[0][0] <= line.t) { const L = line, [, fn] = L.shift(); fn(); if (line !== L) break; } }
    shown = Math.abs(Math.log(D.size / shown)) < 0.01 ? D.size : Math.exp(Math.log(shown) + (Math.log(D.size) - Math.log(shown)) * Math.min(1, dt / 90));
    fx.step(dt); if (zoom) { zoom.t += dt; if (zoom.t >= zoom.ms) { const z = zoom; zoom = null; z.done?.(); } }
  }
  function draw() {
    if (!D || !G) return; const c = ctx; c.clearRect(0, 0, pic.w, pic.h); const o = fx.offset();
    if (zoom?.kind === 'gulp') { // 場所ごと口の中へ
      const k = zoom.t / zoom.ms, e = easeInOut(Math.min(1, k * 1.35)), z = 1 - e * 0.97, mx = pic.w / 2, my = pic.h * 0.62; const g = c.createLinearGradient(0, 0, 0, pic.h); g.addColorStop(0, '#5a3cc0'); g.addColorStop(1, '#ff9ec0'); c.fillStyle = g; c.fillRect(0, 0, pic.w, pic.h);
      const R = pic.h * (0.25 + 0.85 * easeOut(Math.min(1, k * 1.6))) / 100; c.save(); c.translate(mx, pic.h * 1.02); c.scale(R, R * (k > 0.8 ? 1 + Math.sin((k - 0.8) * 30) * 0.05 : 1)); kuu(c, { open: k < 0.78 ? 1 : 0, dir: 'r' }); c.restore();
      if (k < 0.78) { c.save(); c.translate(mx, my); c.rotate(e * 2.4); c.scale(z, z); c.drawImage(snap, -pic.w / 2, -my, pic.w, pic.h); c.restore(); } return;
    }
    if (zoom?.kind === 'enter') { // 前の場所が、次の盤の1マスになる
      const k = easeInOut(Math.min(1, zoom.t / zoom.ms)), p = G.at(s.path[0].x, s.path[0].y), cell = p.k, z = Math.exp(Math.log(pic.w / cell) * (1 - k));
      c.save(); c.translate(p.x + (pic.w / 2 - p.x) * (1 - k), p.y + (pic.h * 0.75 - p.y) * (1 - k)); c.scale(z, z); c.translate(-p.x, -p.y); const items = D; drawField(c, clock, { hud: false }); void items;
      if (snap && k < 0.93) { const h = cell * pic.h / pic.w; c.globalAlpha = Math.min(1, (1 - k) * 5); c.drawImage(snap, p.x - cell / 2, p.y - h * 0.86, cell, h); c.globalAlpha = 1; } c.restore(); return;
    }
    c.save(); c.translate(o.x, o.y); drawField(c, clock); fx.draw(c); c.restore();
  }
  return {
    get G() { return G; }, get w() { return pic.w; }, get h() { return pic.h; }, get k() { return pic.k; }, ctx, get busy() { return line.length > 0; }, get zooming() { return !!zoom; }, get clock() { return clock; }, get size() { return shown; }, get look4() { return look4; }, get state() { return s; },
    set, run, finish, step, draw, setHover(d) { hover = d; }, get hover() { return hover; }, setFocus(p) { focus = p; }, setCalm(v) { calm = v; fx.setCalm(v); },
    keep() { const cv = document.createElement('canvas'); cv.width = canvas.width; cv.height = canvas.height; const c = cv.getContext('2d'); c.scale(pic.k, pic.k); const h = hover; hover = null; drawField(c, clock, { hud: false }); hover = h; snap = cv; },
    zoomTo(kind, ms, done) { zoom = { kind, ms: calm ? 1 : ms, t: 0, done }; }, skip() { if (zoom) { const z = zoom; zoom = null; z.done?.(); } },
    drawKuu(x, y, z, o) { ctx.save(); ctx.translate(x, y); ctx.scale(z / 100, z / 100); kuu(ctx, o); ctx.restore(); }, tag: tagOf,
  };
}
