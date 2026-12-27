// 画面の入口。心臓部（core）を1手ずつ進め、view.js が動きにする。押した時の処理と、DOM の書きかえを分ける。
import * as G from '../core/game.js';
import { AREAS, KAIJU, TIERS, tagOf } from '../core/kinds.js';
import { rehearse } from '../core/peek.js';
import { VERSION } from '../version.js';
import { TEST, SCENE, SCENES, scene, now, loop } from './test.js';
import { load, save, wipe, loadSettings, saveSettings, loadRecords, saveRecords, addCount, setMax, exportText, importText } from './store.js';
import { wake, play, setAudio } from './audio.js';
import { setTier, tune } from './sound.js';
import { openDialog, closeDialog, dialogOpen, setDialogFace } from './dialog.js';
import { openGlossary, openZukan } from './glossary.js';
import { paint } from './figs.js';
import { num, time, weight } from './format.js';
import { startPlaylog, exportPlaylog, note, runStart, runResume, runInput } from './playlog.js';
import { menuTick, pad, startMenu } from './menu.js';
import { makePlacer } from './place.js';
import { nudge, watch } from '../core/features.js';
import { prefersCalm } from './fx.js';
import { makeView, stamp } from './view.js';
import { JP_FONT, ROLE, tab, word } from './letters.js';
import { INK, el as oval, f, l, pt } from './art/pen.js';
import { mini, moonAt } from './art/set.js';
import { ending, title } from './poster.js';

const $ = (q) => document.querySelector(q);
setDialogFace(({ title: t }) => `<header><h2>${t}</h2></header><button data-act="close" aria-label="閉じる">×</button><div data-dlg="body"></div><div data-dlg="foot"></div>`);
let s = null, screen = 'title', rec = loadRecords(), lapStart = now(), said = null, saidFor = 0, stopped = false;
rec.seen ??= []; rec.wins ??= 0; rec.far ??= [];
const STARS = AREAS.space.far.map((q) => q[0]); let star = null;
const stars = () => `<div class="stars">${AREAS.space.far.map(([k, n]) => `<span class="${rec.far.includes(k) ? 'got' : ''}"><canvas data-art="${k}"></canvas>${n}</span>`).join('')}</div>`; // 月の先の星6つ
const nextStar = () => { const q = AREAS.space.far.find(([k]) => !rec.far.includes(k)); return q ? `次の1本では、${weight(q[2])}の <em>${q[1]}</em>も 食べてみよう` : '月の先の星を、ぜんぶ食べた！'; };
const settings = { calm: prefersCalm(), ...loadSettings() };
setAudio(settings);
const view = makeView($('#stage')); view.setCalm(settings.calm);

// ---- 画面の切りかえ ----
function go(name) {
  screen = name; document.body.dataset.screen = name;
  $('#camp').hidden = name !== 'camp'; $('#end').hidden = name !== 'end'; if (name !== 'field') $('#cut').hidden = true;
  if (name === 'title') drawTitle(); if (name === 'camp') drawCamp(); if (name === 'end') drawEnd(); if (name === 'field') hud(true);
}
const screenFor = (q) => (q.phase === 'camp' ? 'camp' : q.phase === 'end' ? 'end' : 'field');
function fresh(seed = Date.now() % 1000000) { s = G.newGame(seed); runStart(seed, s); note('盤', `始める:${s.area}:${seed}`); lapStart = now(); }
function persist() { save(s); saveRecords(rec); }
function begin(q, { cold = false } = {}) { s = q; setTier(s.stage); said = null; stopped = false; view.set(s); go(screenFor(s)); if (cold) persist(); }

// ---- 1手 ----
const FIELD = new Set(['u', 'd', 'l', 'r', 'tail', 'undo', 'retry']);
function input(a) {
  if (view.zooming) return;
  if (view.busy) view.finish();
  const p = s, q = G.act(s, a);
  if (q === p) { play('no'); return; }
  const id = Array.isArray(a) ? a[0] : a;
  rec.miss = watch(rec.miss, p, a); s = q; runInput(a, s); note('盤', Array.isArray(a) ? a.join(':') : a);
  addCount(rec, id === 'u' || id === 'd' || id === 'l' || id === 'r' ? 'step' : id);
  for (const k of s.seen) if (!rec.seen.includes(k)) rec.seen.push(k);
  setMax(rec, 'size', s.size); setMax(rec, 'ratio', s.stats.best); setMax(rec, 'chain', s.stats.bestChain);
  said = null; persist();
  if (FIELD.has(id)) {
    if (id === 'undo' || id === 'retry') { play('undo'); view.set(s); stopped = false; hud(true); return; }
    if (id === 'tail') { play('tail'); view.set(s); stopped = false; const e = s.log[0]; say(`${KAIJU[e.k].name}を かじって、${G.EXTRA}歩ふえた${e.back ? '。しっぽは、また生えた' : ''}`); hud(true); return; }
    hud(true); view.run(p, s, () => { report(p); hud(true); }); return;
  }
  if (id === 'gulp') { view.keep(); if (s.phase !== 'end') play('gulp'); rec.laps.push(Math.round((now() - lapStart) / 1000)); lapStart = now(); if (s.phase === 'end') { rec.wins++; setMax(rec, 'final', s.size); rec.fast = Math.min(rec.fast ?? 1e9, s.stats.steps); saveRecords(rec); } document.body.dataset.screen = 'gulp'; const moon = s.phase === 'end'; view.zoomTo(moon ? 'moon' : 'gulp', moon ? view.moonMs() : 1500, () => { go(screenFor(s)); if (s.phase === 'end') play('end'); }); return; }
  if (id === 'go') { setTier(s.stage); view.set(s); stopped = false; document.body.dataset.screen = 'gulp'; $('#camp').hidden = true; screen = 'field'; play('cut'); view.zoomTo('enter', 1700, () => { const Q = AREAS[s.area]; if (Q.wrap) say('宇宙は、はしから <em>反対のはし</em>へ 抜けられる', 9000); else if (Q.mouth) say('口が大きくなった！ <em>両どなり</em>も いっぺんに食べる。2つなら2倍、3つなら3倍', 9000); go('field'); play('news'); }); return; }
  if (id === 'order') { play('put'); rehearsal(); drawTip(); }
}
// 1歩の後の一言（速報）
function report(p) {
  for (const x of s.log) for (const it of x.e === 'bite' ? [x.it] : x.e === 'work' ? x.got : []) if (STARS.includes(it.t) && !rec.far.includes(it.t)) { rec.far.push(it.t); star = it.t; }
  const e = s.log.find((x) => x.e === 'grow'), sum = s.log.find((x) => x.e === 'sum');
  if (star) { say(`<em>${foodName(star)}</em>を 初めて食べた！`); star = null; saveRecords(rec); play('news'); }
  else if (e) say(`<em>${KAIJU[e.k].name}</em>が${e.lv > 1 ? 'そだった' : '節になった'}。${KAIJU[e.k].say(e.lv)}`);
  else if (!G.canGulp(p) && G.canGulp(s)) play('news');
  else if (sum && sum.total / p.size >= 1) say(`くうくうの体重が <em>${(s.size / p.size).toFixed(1)}倍</em> になった！`, 2600);
}
function say(html, ms = 7000) { said = html; saidFor = ms; }

// ---- 帯とカチンコ ----
const put = (el, html) => { if (el.dataset.t !== html) { el.dataset.t = html; el.innerHTML = html; } };
function hud(force = false) {
  if (screen !== 'field' || !s) return;
  const wt = $('#wt b'), was = wt.textContent; put(wt, weight(view.size)); if (was !== wt.textContent) { wt.style.fontSize = ''; const over = wt.scrollWidth / (wt.parentElement.clientWidth - 34); if (over > 1) wt.style.fontSize = `${parseFloat(getComputedStyle(wt).fontSize) / over}px`; } const A = AREAS[s.area], ready = G.canGulp(s) && !view.busy, k = Math.log(Math.max(1, view.size / A.start)) / Math.log(A.goal / A.start);
  $('#gulp').classList.toggle('ready', ready); $('#gulp').disabled = !ready; $('#gulp s').style.width = `${Math.min(100, Math.max(0, k * 100))}%`;
  put($('#gulp span'), `${s.area === 'space' ? '月' : A.name}　${weight(A.goal)}`); if (!force) return;
  $('#undo').disabled = !G.canUndo(s);
  const stuck = G.isStuck(s), stop = (stuck || (s.steps <= 0 && !G.canGulp(s))) && !view.busy;
  if (stop && !stopped) { stopped = true; play('cut'); const z = s.body.at(-1); $('#cut').innerHTML = `<div class="clap"><div style="display:contents"></div></div>`; $('#cut').className = 'clap'; $('#cut').innerHTML = `<div><h2>カット！ ${stuck ? '動けない' : '月がしずんだ'}<small>まるのみまで あと ${weight(A.goal - s.size)}${s.body.length < 3 ? '<br>怪獣を食べて、節をふやそう' : ''}</small></h2>${stuck && G.canUndo(s) ? '<button class="btn" data-main data-act="undo">1歩もどす<small>ちがう道へ</small></button>' : z && !stuck ? `<button class="btn" data-main data-act="tail">しっぽをかじる<small>${KAIJU[z.k].name} −1　歩数 ＋${G.EXTRA}</small></button>` : ''}<button class="btn sub" data-act="retry">とりなおし<small>この場所の始めから</small></button></div>`; }
  $('#cut').hidden = !stop; if (!stop) stopped = false; news();
}
function about(cell) { // 指した物の説明
  const it = s.items.find((q) => q.x === cell.x && q.y === cell.y), i = s.path.findIndex((q) => q.x === cell.x && q.y === cell.y);
  if (i > 0 && s.body[i - 1]) { const o = s.body[i - 1]; return `<em>${KAIJU[o.k].name}</em>${o.lv > 1 ? ` ${o.lv}` : ''}：${KAIJU[o.k].say(o.lv)}`; }
  if (it) { const ok = G.canEat(s, it), far = ok ? '' : `。あと ${weight(it.size - s.size)} 重くなれば食べられる`; if (it.k) return `<em>${KAIJU[it.k].name}</em> ${weight(it.size)}${far || '。口で食べると節になる'}${it.mv === 'flee' ? '。近づくと、にげる' : it.mv === 'come' ? '。近づくと、寄って来る' : ''}：${KAIJU[it.k].say(1)}`; return `<em>${foodName(it.t)}</em> ${weight(it.size)}${far || '。食べられる'}`; }
  const n = (s.next ?? []).find((q) => q.x === cell.x && q.y === cell.y); if (n) return `次に、<em>${foodName(n.t)}</em> ${weight(n.size)} が落ちてくる`;
  if (i === 0) return `くうくう ${weight(s.size)}`; return null;
}
const NAMES = Object.fromEntries(Object.values(AREAS).flatMap((a) => [...a.foods, ...(a.far ?? [])]).map(([k, n]) => [k, n])); const foodName = (t) => NAMES[t] ?? 'いも';
let pointed = null, tipped = '';
const what = () => (s.area === 'space' ? '月' : AREAS[s.area].name);
function news() {
  if (screen !== 'field') return; const t = G.nextTask(s), tip = nudge(rec.miss, s)?.tell; let html = t.need ? `${t.text} <em>${weight(t.need)}</em>` : t.text;
  if (s.steps <= 5 && s.steps > 0 && !G.canGulp(s)) html = `月がしずむまで、あと <em>${s.steps}歩</em>。${html}`; else if (tip && ['eat', 'gulp', 'more'].includes(t.id) && !said && tipped !== `${s.stage}${tip}`) { tipped = `${s.stage}${tip}`; say(tip, 5000); }
  put($('#news p'), pointed ?? said ?? html); $('#news').classList.toggle('hot', !pointed && (t.id === 'gulp' || t.id === 'more' || t.id === 'stop' || t.id === 'stuck'));
}

// ---- 盤の押し ----
const stage = $('#stage'); let down = null;
const cellAt = (e) => view.G?.pick(e.clientX, e.clientY) ?? null;
const dirTo = (c) => (c ? Object.keys(G.DIRS).find((d) => { const q = G.ahead(s, d); return q && q.x === c.x && q.y === c.y; }) ?? null : null);
function point(c) { const d = dirTo(c); view.setHover(d); view.setFocus(c && !d && about(c) ? c : null); pointed = c ? about(c) : null; if (pointed && d && view.look4[d]?.ok && view.look4[d].pulls.length) { const m = view.look4[d], by = [...new Set(m.pulls.map((q) => KAIJU[q.k].name))].join('・'); pointed += `。${by}が ${m.pulls.length}つ つまむ`; } if (pointed && d && view.look4[d]?.full > 1) pointed = `いっぺんに ${view.look4[d].full}つ 食べて、<em>${view.look4[d].full}倍</em>。${pointed}`; news(); }
stage.addEventListener('pointerdown', (e) => { wake(); if (screen !== 'field' || e.button) return; down = { x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' }; });
stage.addEventListener('pointerup', (e) => {
  if (screen !== 'field' || !down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y, far = Math.hypot(dx, dy), touch = down.touch; down = null; if (view.zooming) return;
  if (far > 26) { input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u'); if (touch) point(null); return; }
  if (view.busy) view.finish(); const c = cellAt(e), d = dirTo(c); if (!d) { point(c); return; }
  if (!G.canStep(s, d)) { if (s.steps > 0) play('no'); point(c); return; } input(d); point(null);
});
stage.addEventListener('pointercancel', () => { down = null; });
stage.addEventListener('pointermove', (e) => { if (screen === 'field' && e.pointerType !== 'touch' && !view.busy) { const c = cellAt(e); point(c); stage.style.cursor = c && dirTo(c) && G.canStep(s, dirTo(c)) ? 'pointer' : ''; } });
stage.addEventListener('pointerleave', (e) => { if (screen === 'field' && e.pointerType !== 'touch') point(null); });
const KEYS = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', s: 'd', a: 'l', d: 'r', z: 'undo', Backspace: 'undo', ' ': 'gulp' };
addEventListener('keydown', (e) => {
  if (dialogOpen() || screen !== 'field' || e.ctrlKey || e.metaKey) return; const a = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!a) return; wake();
  if (a === 'gulp' && !$('#cut').hidden) return; e.preventDefault(); if (e.repeat && (view.busy || a === 'gulp')) return; if (e.target.blur && e.target !== document.body) e.target.blur(); if (a === 'undo' && !G.canUndo(s)) return; input(a);
});
function padTick() { const g = pad(); if (!g || screen !== 'field' || dialogOpen()) return; const d = Math.abs(g.x) > 0.6 ? (g.x > 0 ? 'r' : 'l') : Math.abs(g.y) > 0.6 ? (g.y > 0 ? 'd' : 'u') : ''; if (d && (d !== padTick.d || performance.now() > padTick.at)) { padTick.at = performance.now() + (d === padTick.d ? 190 : 330); if (!view.busy || d !== padTick.d) input(d); } padTick.d = d; if (g.hit(0) && G.canGulp(s)) input('gulp'); if (g.hit(1) && G.canUndo(s)) input('undo'); }

// ---- 次の場所と、ならべかえ ----
let show = null; const parade = document.createElement('div'); parade.id = 'parade'; let picked = null;
function drawCamp() {
  const list = G.nextAreas(s);
  $('#camp').innerHTML = `<h2>${AREAS[s.area].name}を まるのみ！</h2><div id="carts">${list.map((a) => `<button class="cart" data-act="go:${a}"><canvas width="640" height="305"></canvas><b>${AREAS[a].name}</b><div class="who">${AREAS[a].kaiju.map((k) => `<span><canvas data-art="@${k}"></canvas>${KAIJU[k].name}</span>`).join('')}</div></button>`).join('')}</div><div id="segs"></div><p id="tip"></p>`;
  [...$('#carts').querySelectorAll('.cart > canvas')].forEach((cv, i) => mini(cv.getContext('2d'), 640, 305, list[i], AREAS[list[i]].foods.map((q) => q[0]), i + 3));
  $('#camp').append(parade); paint($('#camp')); picked = null; layoutParade(); held = null; keysOver(); rehearsal(); drawTip();
}
function layoutParade() { const c = $('#carts')?.getBoundingClientRect(), t = $('#tip')?.getBoundingClientRect(); if (!c || !t) return; parade.style.top = `${c.bottom + 10}px`; parade.style.height = `${Math.max(40, t.top - c.bottom - 10)}px`; }
const row = () => { const r = parade.getBoundingClientRect(), n = s.body.length + 1, w = Math.min(r.height * 0.7, (view.w - 30) / (n + 0.35)); return { w, x0: view.w / 2 - ((n - 1) * w) / 2 + w * 0.1, y: r.top + r.height * 0.5 + w * 0.42, h: r.height }; };
const placer = makePlacer(parade, {
  pick: (p) => { const q = row(), i = Math.round((p.x - q.x0) / q.w) - 1; return i >= 0 && i < s.body.length && Math.abs(p.x - q.x0 - (i + 1) * q.w) < q.w * 0.48 ? { id: s.body[i].k, x: q.x0 + (i + 1) * q.w, y: q.y, spot: i } : null; },
  spotAt: (shown) => { const q = row(), i = Math.round((shown.x - q.x0) / q.w) - 1; return i >= 0 && i < s.body.length && Math.abs(shown.y - q.y) < q.h ? i : null; },
  holder: (i) => s.body[i]?.k ?? null, drop: (id, i) => { const from = s.body.findIndex((q) => q.k === id), idx = s.body.map((_, j) => j); [idx[from], idx[i]] = [idx[i], idx[from]]; picked = id; input(['order', idx]); },
  tap: (id) => { picked = picked === id ? null : id; if (id) play('pick'); drawTip(); },
});
// 矢印キーで節を選び、決定でつかむ。もう1つ選んで決定で入れかえる（見えない当たりを節の上に置く。指とマウスは placer）
let held = null;
function keysOver() { const q = row(); $('#segs').innerHTML = s.body.map((o, i) => `<button tabindex="-1" data-act="seg:${i}" aria-label="${KAIJU[o.k].name}"${held === i ? ' data-held' : ''} style="left:${q.x0 + (i + 0.54) * q.w}px;top:${q.y - q.w * 0.76}px;width:${q.w * 0.92}px;height:${q.w * 1.08}px"></button>`).join(''); }
function seg(i) { if (held === null || !s.body[held]) { held = i; picked = s.body[i].k; play('pick'); drawTip(); } else { const a = held; held = null; if (a !== i) { const idx = s.body.map((_, j) => j); [idx[a], idx[i]] = [i, a]; picked = s.body[a].k; input(['order', idx]); } } const l = $('#segs').children; [...l].forEach((e, j) => e.toggleAttribute('data-held', held === j)); }
function rehearsal() { if (!s.body.length) { show = null; return; } const r = rehearse(s.body); show = { ...r, t: -200, ev: r.log.filter((e) => e.e === 'work').slice(0, 60) }; }
function drawTip() {
  const o = s.body.find((q) => q.k === picked);
  put($('#tip'), o ? `<span><em style="font-style:normal;color:#d81e5a">${KAIJU[o.k].name}</em>：${KAIJU[o.k].say(o.lv)}</span>` : s.body.length > 1 ? '節は、引っぱって入れかえられる。前でつまんで、後ろでふやすと、よくふえる。場所を押すと、食べに行く' : '場所を押すと、食べに行く');
}
function drawParade(c, t) {
  const g = c.createLinearGradient(0, 0, 0, view.h); g.addColorStop(0, '#5a48c8'); g.addColorStop(0.5, '#d88ad8'); g.addColorStop(1, '#ffc09a'); c.fillStyle = g; c.fillRect(0, 0, view.w, view.h);
  const q = row(), n = s.body.length; const mat = oval(view.w / 2, q.y + q.w * 0.5, view.w * 0.62, q.w * 0.78); f(c, mat, '#ffe9c8'); l(c, mat, 4);
  const at = s.body.map((o, i) => placer.at(o.k, q.x0 + (i + 1) * q.w, q.y)), hy = q.y; const pts = [{ x: q.x0, y: hy }, ...at.map((p) => (p.held ? { x: p.x, y: q.y } : p))].sort((a, z) => a.x - z.x);
  if (n) for (const [w, col] of [[0.44, INK], [0.36, '#ff5a9e']]) l(c, pt(`M${pts[0].x} ${pts[0].y - q.w * 0.26}${pts.slice(1).map((p) => `L${p.x} ${p.y - q.w * 0.26}`).join('')}`), q.w * w, col);
  let cur = -1; const pop = []; if (show) { let tt = show.t; const st = show.ev.length > 14 ? 1900 / show.ev.length : 150; show.ev.forEach((e, k) => { const a = tt - k * st; if (a >= 0 && a < st) cur = e.i; if (a >= 0 && a < 620) { const r = e.v1 / e.v0, x = r > 1.004 ? `×${r >= 100 ? Math.round(r) : r.toFixed(1)}` : e.got.length ? `つまむ` : ''; if (x) pop.push([e.i, x, a / 620, r >= 3]); } }); if (tt > show.ev.length * st + 80) pop.push([-1, `${(show.ratio + 1).toFixed(1)}倍`, 0, true]); }
  const tiny = q.w < 60, low = !tiny && q.w < 100 && parade.getBoundingClientRect().bottom - q.y - q.w * 0.17 > 32; // せまい画面では、節の印を2段にずらす（下にすき間がある時だけ）
  s.body.forEach((o, i) => { const p = at[i], z = q.w * 0.76 * (1 + 0.1 * p.lift + (cur === i ? 0.2 : 0)); if (cur === i) f(c, oval(p.x, p.y - q.w * 0.28, z * 0.62), 'rgba(255,240,140,.8)'); if (picked === o.k) l(c, oval(p.x, p.y + 2, q.w * 0.46, q.w * 0.16), 4, '#ff4a9a'); stamp(c, `#${o.k}`, p.x, p.y - 8 * p.lift, z); if (o.lv > 1) word(c, `${o.lv}`, p.x + z * 0.36, p.y - 4, q.w * 0.22, { fill: '#ffd23c' });
    if (!tiny || (picked ? picked === o.k : cur === i)) tab(c, tagOf(o.k, o.lv), p.x, p.y + q.w * 0.17 + (low && i % 2 ? 17 : 0), Math.max(low ? 10.5 : 9.5, Math.min(15, q.w * 0.098)), ROLE[KAIJU[o.k].group], '#fff', 0); });
  view.drawKuu(q.x0, hy + q.w * 0.05, q.w * 0.98, { open: show && show.t < 0 ? 0.8 : 0.05, dir: 'l', blink: t % 3600 < 130 });
  for (const [i, x, k, hot] of pop) { const px = i < 0 ? q.x0 : at[i].x; c.globalAlpha = i < 0 ? 1 : Math.min(1, (1 - k) * 3); word(c, x, px, (i < 0 ? hy : at[i].y) - q.w * (i < 0 ? 0.95 : 0.8 + k * 0.1), q.w * (i < 0 ? 0.24 : 0.2), { fill: hot ? '#ffd23c' : '#fff' }); c.globalAlpha = 1; }
  if (n) tab(c, 'ためし食い', q.x0, hy + q.w * 0.17, Math.max(9, Math.min(15, q.w * 0.098)), '#d81e5a', '#fff', 0);
}

// ---- 始まりと終わり ----
function drawTitle() {
  const has = s && !G.isOver(s) && (s.stage || s.turn);
  $('#title').innerHTML = `<nav>${has ? `<button class="go" data-main data-act="continue"><span>つづきから　${AREAS[s.area].name}</span></button>` : ''}<button class="${has ? '' : 'go'}" ${has ? '' : 'data-main'} data-act="start">${has ? '新しく始める' : '<span>撮影開始</span>'}</button><button data-act="help">遊び方</button><button data-act="zukan">図鑑 ${rec.seen.length}/24</button><button data-act="records">記録</button><button data-act="settings">設定</button></nav>`;
}
function drawEnd() {
  $('#end').innerHTML = `<div class="sheet"><h2>月を まるのみ！</h2><dl><dt>くうくうの体重</dt><dd>${weight(s.size)}</dd><dt>一口で一番ふえた</dt><dd>${(s.stats.best + 1).toFixed(1)}倍</dd><dt>一番長い連鎖</dt><dd>${num(s.stats.bestChain)}連鎖</dd><dt>食べた物</dt><dd>${num(s.stats.bites + s.stats.grabs)}</dd><dt>通った場所</dt><dd style="font-size:15px">${s.route.map((a) => AREAS[a].name).join(' → ')}</dd><dt>節にした怪獣</dt><dd>${rec.seen.length} / 24種</dd></dl>${stars()}<p class="nx">${nextStar()}</p><div class="row"><button class="btn" data-main data-act="start">もう一本とる</button><button class="btn sub" data-act="title">ポスターへ</button></div></div>`; paint($('#end'));
}
function openRecords() {
  const r = rec, m = r.max; openDialog({ title: '記録', kind: 'records', body: (root) => { root.innerHTML = `<dl class="rec">${[['月をまるのみした回数', num(r.wins)], ['一番重い体重', weight(m.size ?? 10)], ['一口で一番ふえた', `${((m.ratio ?? 0) + 1).toFixed(1)}倍`], ['一番長い連鎖', `${num(m.chain ?? 0)}連鎖`], ['歩いた歩数', num(r.counts.step ?? 0)], ['まるのみした場所', num(r.counts.gulp ?? 0)], ['節にした怪獣', `${r.seen.length} / 24種`], ['遊んだ時間', time(r.playSec)]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><h3 style="margin:14px 0 4px">月の先の星</h3>${stars()}`; requestAnimationFrame(() => paint(root)); } });
}
function openSettings() {
  openDialog({ title: '設定', kind: 'settings', body: (el) => {
    el.innerHTML = `<div class="set-rows">
      <label><span>効果音の大きさ</span><input type="range" min="0" max="1" step="0.05" value="${settings.volume}" data-act="volume"></label>
      <label><span>流れる音の大きさ</span><input type="range" min="0" max="1" step="0.05" value="${settings.bgm}" data-act="bgm"></label>
      <label><span>音を切る</span><input type="checkbox" ${settings.mute ? 'checked' : ''} data-act="mute"></label>
      <label><span>ゆれと動きをへらす</span><input type="checkbox" ${settings.calm ? 'checked' : ''} data-act="calm"></label>
      ${screen === 'field' ? '<div><span>この場所</span><p style="margin:0"><button data-act="retry2">始めからやりなおす</button><button data-act="title">ポスターへもどる</button></p></div>' : screen === 'camp' ? '<div><span>撮影</span><p style="margin:0"><button data-act="title">ポスターへもどる</button></p></div>' : ''}
      <div><span>保存</span><p style="margin:0"><button data-act="export">書き出す</button><button data-act="import">読み込む</button></p></div>
      <textarea data-io rows="2" placeholder="書き出した文字列"></textarea>
      <div><span>操作の記録</span><p style="margin:0"><button data-act="playlog">書き出す</button></p></div>
      <div><span>記録と図鑑</span><p style="margin:0"><button data-act="reset">全部消す</button>　版 ${VERSION}</p></div></div>`;
    const io = el.querySelector('[data-io]'), on = (q, ev, fn) => el.querySelector(`[data-act=${q}]`)?.addEventListener(ev, fn), keep = () => { setAudio(settings); saveSettings(settings); };
    on('volume', 'input', (e) => { settings.volume = Number(e.target.value); keep(); play('work', 4); }); on('bgm', 'input', (e) => { settings.bgm = Number(e.target.value); keep(); });
    on('mute', 'change', (e) => { settings.mute = e.target.checked; keep(); }); on('calm', 'change', (e) => { settings.calm = e.target.checked; view.setCalm(settings.calm); keep(); });
    on('export', 'click', () => { io.value = exportText(s); io.select(); });
    on('import', 'click', () => { try { const q = importText(io.value); view.skip(); closeDialog('import'); runResume(q); begin(q, { cold: true }); } catch (err) { io.value = ''; io.placeholder = err.message; } });
    on('playlog', 'click', exportPlaylog);
    const twice = (q, text, fn) => { let armed = -1e9; const b = el.querySelector(`[data-act=${q}]`); b?.addEventListener('click', () => { if (performance.now() - armed > 3000) { armed = performance.now(); if (q !== "reset") b.style.width = `${b.getBoundingClientRect().width}px`; b.textContent = text; return; } fn(); }); }; // となりのボタンが動かないよう、幅は変えない
    twice('retry2', 'もう一度押す', () => { closeDialog('retry'); if (s.moves.length) input('retry'); });
    twice('reset', 'もう一度押すと消える', () => { wipe(); rec = { counts: {}, max: {}, playSec: 0, laps: [], miss: {}, seen: [], wins: 0, far: [] }; saveRecords(rec); s = null; closeDialog('reset'); fresh(); view.set(s); go('title'); });
  } });
}
let armStart = -1e9;
function start(btn) {
  if (screen === 'title' && s && !G.isOver(s) && (s.stage || s.turn) && performance.now() - armStart > 3000) { armStart = performance.now(); btn.textContent = 'もう一度押すと、今の回は消える'; return; }
  armStart = -1e9; view.keepShown(); fresh(); persist(); play('cut'); begin(s); view.zoomTo('enter', 1300, () => { hud(true); });
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; wake(); const a = el.dataset.act; if (dialogOpen() && !el.closest('.dlg')) return;
  if (a === 'gulp' || a === 'undo' || a === 'tail' || a === 'retry') { el.blur(); input(a); }
  else if (a.startsWith('go:')) input(['go', a.slice(3)]); else if (a.startsWith('seg:')) seg(Number(a.slice(4)));
  else if (a === 'start') start(el); else if (a === 'continue') { play('cut'); begin(s); } else if (a === 'title') { closeDialog('title'); view.skip(); if (view.busy) view.finish(); go('title'); }
  else if (a === 'help') openGlossary(); else if (a === 'zukan') openZukan(rec.seen); else if (a === 'settings') openSettings(); else if (a === 'records') openRecords();
});

// ---- 確かめの場面（?test=名前） ----
const walk = (seed, areas, tries = 40) => { let q = G.newGame(seed); q = { ...q, ...areas }; void tries; return q; };
const sample = (area, body, size, seed = 5) => { const st = TIERS.findIndex((t) => t.includes(area)); return G.enter({ ...G.newGame(seed), stage: st, size, seen: body.map((b) => b[0]), body: body.map(([k, lv = 1]) => ({ k, lv, n: 0 })), route: ['pot', 'yard', 'town', 'mount'].slice(0, st) }, area); };
void walk;
const spread = (q, n) => { for (let i = 0; i < n; i++) { const d = ['r', 'd', 'r', 'u', 'l', 'd'].find((x, j) => (i + j) % 3 && G.canStep(q, x)) ?? 'udlr'.split('').find((x) => G.canStep(q, x)); if (d) q = G.act(q, d); } return q; };
const MID = [['hedgehog'], ['frog'], ['octopus'], ['snail', 2]], BIG = [['alien'], ['eagle'], ['hedgehog'], ['octopus'], ['snake'], ['bat', 2], ['peacock'], ['dragon']];
scene('start', '始まりのポスター', () => { s = G.newGame(1); go('title'); });
scene('first', '始めの盤', () => { begin(G.newGame(1)); });
scene('play', '遊んでいる所', () => { begin(spread(sample('town', MID, AREAS.town.start * 4), 6)); });
for (const [a, body] of [['yard', MID.slice(0, 2)], ['sand', MID.slice(0, 3)], ['port', MID], ['mount', BIG.slice(1, 6)], ['isle', BIG.slice(1, 7)], ['space', BIG]]) scene(a, AREAS[a].name, () => { begin(spread(sample(a, body, AREAS[a].start * 3), 7)); });
scene('ready', 'まるのみできる所', () => { begin(spread(sample('yard', MID.slice(0, 2), AREAS.yard.goal * 1.2), 5)); });
scene('mouth', '大きな口で3つ食べる所', () => { const q = spread(sample('mount', BIG.slice(0, 5), AREAS.mount.start * 40, 8), 3), h = q.path[0], near = [[1, -1, 'forest'], [1, 0, 'hill'], [1, 1, 'lake'], [0, -1, 'hill'], [0, 1, 'rock']].map(([x, y, t], i) => ({ id: 800 + i, x: h.x + x, y: h.y + y, t, size: q.size * (0.3 + i * 0.1) })); begin({ ...q, items: [...q.items.filter((z) => !near.some((n) => n.x === z.x && n.y === z.y)), ...near], moves: [] }); });
scene('moon', '月をまるのみできる所', () => { begin(spread(sample('space', BIG, AREAS.space.goal * 1.5), 5)); });
scene('cut', '月がしずんだ所', () => { const q = spread(sample('sand', MID.slice(0, 2), AREAS.sand.start), 4); begin({ ...q, steps: 0 }); });
scene('stuck', '動けない所', () => { const q = sample('port', [], AREAS.port.start); begin({ ...q, steps: 4, path: [{ x: 0, y: 0 }], items: [{ id: 901, x: 1, y: 0, t: 'liner', size: 3e10 }, { id: 902, x: 0, y: 1, t: 'tank', size: 4e9 }], moves: [], begin: { ...q, begin: undefined } }); });
scene('camp', '次の場所を選ぶ', () => { begin(G.act({ ...sample('yard', MID, AREAS.yard.goal * 1.2) }, 'gulp')); });
scene('campbig', '次の場所を選ぶ（節が多い）', () => { begin(G.act({ ...sample('town', BIG, AREAS.town.goal * 1.2) }, 'gulp')); });
scene('end', '終わり', () => { rec = { ...rec, seen: Object.keys(KAIJU).slice(0, 14) }; begin(G.act({ ...sample('space', BIG, 2.2e33), route: ['pot', 'yard', 'town', 'mount', 'space'], stats: { bites: 91, grabs: 204, best: 41.3, bestChain: 128, steps: 88, tails: 2, retry: 1 } }, 'gulp')); });
scene('help', '遊び方', () => { begin(G.newGame(1)); return () => openGlossary('cycle'); });
scene('zukan', '図鑑', () => { rec = { ...rec, seen: ['frog', 'bee', 'hedgehog', 'dragon'] }; begin(G.newGame(1)); return () => openZukan(rec.seen); });
scene('settings', '設定', () => { begin(G.newGame(1)); return () => openSettings(); });
scene('records', '記録', () => { s = G.newGame(1); go('title'); return () => openRecords(); });

// ---- 始める ----
let after = null; s = load(); if (s) runResume(s); else fresh();
if (TEST && SCENES[SCENE]) { after = SCENES[SCENE].setup() ?? null; runResume(s); } else { view.set(s); go('title'); }
paint($('#tools')); after?.();
if (!TEST) startPlaylog();
startMenu({ on: () => (screen === 'title' ? $('#title') : screen === 'end' ? $('#end') : screen === 'camp' ? $('#camp') : !$('#cut').hidden ? $('#cut') : null) });
addEventListener('resize', () => { if (screen === 'camp') { layoutParade(); keysOver(); placer.snap(); } });
window.__scenes = Object.entries(SCENES).map(([name, v]) => ({ name, note: v.note }));
window.__view = view; window.__state = () => s;
if (TEST) window.__go = (name) => { closeDialog('test'); view.skip(); after = SCENES[name].setup() ?? null; runResume(s); after?.(); };
// 確かめの道具が、canvas の中の物の場所を知るため（tools/ops.mjs）
window.__spots = () => {
  if (screen === 'camp') { const q = row(), o = {}; s.body.forEach((b, i) => { const x = q.x0 + (i + 1) * q.w, p = placer.at(b.k, x, q.y); o[`節${i + 1}`] = { x: p.x, y: p.y - q.w * 0.3, w: q.w * 0.7, h: q.w * 0.7 }; o[`節${i + 1}の印`] = { x: p.x, y: p.y + q.w * 0.17, w: 60, h: 18 }; }); return o; }
  const G2 = view.G, d = Object.values(view.look4).filter((q) => q.ok).sort((a, z) => z.gain - a.gain)[0], o = {}; if (d) { const p = G2.at(d.x, d.y); o.となり = { x: p.x, y: p.y - p.k * 0.25, w: p.k * 0.9, h: p.k * 0.62 }; o.となりの札 = { x: p.x, y: p.y + p.k * 0.05, w: p.k, h: 20 }; }
  const h = G2.at(s.path[0].x, s.path[0].y); o.くうくう = { x: h.x, y: h.y - h.k * 0.4, w: h.k, h: h.k }; const mo = moonAt(G2, s.steps / (AREAS[s.area].steps + 6)); o.月 = { x: mo.x, y: Math.min(mo.y, G2.y0 - 24), w: mo.r * 2, h: mo.r * 2 };
  s.body.forEach((b, i) => { const c = s.path[i + 1], p = G2.at(c.x, c.y); o[`節${i + 1}`] = { x: p.x, y: p.y - p.k * 0.3, w: p.k * 0.8, h: p.k * 0.8 }; }); return o;
};
window.__ready = true;

let saveIn = 5000;
loop((dt) => {
  if (document.hidden && !TEST) return;
  padTick(); menuTick(dt); tune.tick(); view.step(dt); if (show) show.t += dt; if (said && !view.busy) { saidFor -= dt; if (saidFor <= 0) { said = null; news(); } }
  const c = view.ctx, t = settings.calm ? 0 : view.clock;
  if (screen === 'title' && !view.zooming) title(c, view.w, view.h, t); else if (screen === 'end' && !view.zooming) ending(c, view.w, view.h, t, s.body.map((q) => q.k)); else if (screen === 'camp' && !view.zooming) drawParade(c, view.clock); else { view.draw(); hud(); }
  rec.playSec += dt / 1000; saveIn -= dt; if (saveIn <= 0) { saveIn = 5000; if (!TEST) saveRecords(rec); }
});
