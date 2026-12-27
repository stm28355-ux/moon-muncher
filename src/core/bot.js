// 通しのボット。心臓部と同じ関数で遊ぶ。
import { AREAS, KAIJU } from './kinds.js';
import { SEGMENT, DIRS, act, areaOf, canGulp, canStep, canTail, isOver, newGame, nextAreas, segmentOf } from './game.js';

const dirs = Object.keys(DIRS);
const d1 = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
// 食べられる物への近さ（何もない所で止まらないため）
const pull = (s) => { let m = 0; for (const it of s.items) if (it.size <= s.size) m = Math.max(m, it.size / (d1(it, s.path[0]) + 0.5)); return m / s.size; };

// 先を深さ n まで読む（幅 w を残す）。値は 大きさの伸び＋節の値打ち
export function look(s, n, w, worth) {
  const val = (q) => Math.log(q.size) + (canGulp(q) ? 0.02 * q.steps : 0) + worth * q.body.length + 0.15 * pull(q);
  let beam = dirs.filter((d) => canStep(s, d)).map((d) => ({ d, q: act(s, d) }));
  for (let k = 1; k < n; k++) {
    const next = [];
    for (const b of beam) { let any = false; for (const d of dirs) if (canStep(b.q, d)) { next.push({ d: b.d, q: act(b.q, d) }); any = true; } if (!any) next.push(b); }
    beam = next.map((b) => ({ ...b, v: val(b.q) })).sort((a, b) => b.v - a.v).slice(0, w);
  }
  return beam.map((b) => ({ ...b, v: b.v ?? val(b.q) })).sort((a, b) => b.v - a.v)[0]?.d ?? null;
}
const field = ({ pick, tail = true }) => (s) => {
  if (canGulp(s)) return 'gulp';
  if (s.steps <= 0) return canTail(s) && tail ? 'tail' : 'sleep';
  return pick(s) ?? 'sleep';
};
// 節の並べかえ：つまむ → つなぐ → 足す → 掛ける、の順
const RANK = { alien: 0, crab: 1, eagle: 1, mole: 2, hedgehog: 3, frog: 3, pill: 4, phoenix: 5, jelly: 6, turtle: 7, snake: 7, octopus: 7.5, bee: 7, rabbit: 8, elephant: 9, bat: 9, bear: 9, peacock: 9.5, puffer: 9.6, goat: 9.4, snail: 9.3, lizard: 9.2, parrot: 9.9, dragon: 10 };
export const sorted = (s) => s.body.map((_, i) => i).sort((a, b) => RANK[s.body[a].k] - RANK[s.body[b].k]);
const camp = (s, pick = 0) => ['go', nextAreas(s)[pick % nextAreas(s).length]];
// 歩いて近い、食べられる一番大きい物へ（先を読まない）
export function straight(s, like = (it) => it.size) {
  let best = null, v = -1;
  for (const it of s.items) if (it.size <= s.size) { const x = like(it, s) / (d1(it, s.path[0]) + 0.7); if (x > v) { v = x; best = it; } }
  const ok = dirs.filter((d) => canStep(s, d)); if (!ok.length) return null;
  if (!best) return ok[(s.turn * 7 + s.nid) % ok.length];
  const h = s.path[0];
  return ok.sort((a, b) => d1({ x: h.x + DIRS[a][0], y: h.y + DIRS[a][1] }, best) - d1({ x: h.x + DIRS[b][0], y: h.y + DIRS[b][1] }, best) || (s.dir === a ? -1 : 0))[0];
}
const once = (s) => { const mine = s.body[0]?.k; return (it) => (it.k ? (!mine || it.k === mine ? it.size * 30 : it.size * 0.01) : it.size); };
const SPIN = ['r', 'd', 'l', 'd', 'r', 'u', 'l', 'u'];
// 人のまねの遊び方。sort：場所のあいだに節を並べかえる。tail：false なら、しっぽをかじらない
export const PLAYERS = {
  まっすぐな人: { pick: (s) => straight(s, (it) => it.size * (it.k ? 2 : 1)) },            // 近くの大きい物へ。先は見ない
  全部盛りの人: { pick: (s) => straight(s, (it) => it.size * (it.k ? 40 : 1)) },            // 怪獣を見つけたら、まず食べに行く
  '1種類だけの人': { pick: (s) => straight(s, once(s)) },                                  // 始めの1匹と同じ怪獣だけ
  押すだけの人: { pick: (s) => { const d = SPIN[Math.floor(s.turn / 3) % 8]; return canStep(s, d) ? d : dirs.find((q) => canStep(s, q)) ?? null; } }, // 絵を見ずに歩く
  やり直す人: { sort: true, pick: (s) => look(s, 3, 20, 0.15) },                            // もどしながら3歩先まで試す
  手がかりだけの人: { pick: (s) => look(s, 1, 4, 0.1) },                                   // となりの札の、一番大きい数へ
  はじめての人: { tail: false, pick: (s) => straight(s, (it) => (it.k ? 0.3 : 1)) },          // 節もしっぽも知らない。一番近い物へ
  おぼえた人: { sort: true, pick: (s) => straight(s, (it) => it.size * (it.k ? 2 : 1)) },     // 並べ方だけ知っている。先は見ない
  上手な人: { sort: true, pick: (s) => look(s, 7, 40, 0.15) },
};
// その1歩で一番きいた節（それがないと、ふえる重さが一番へる節）。節がきいていなければ null
export function mainOf(p, q, d) {
  const got = q.size - p.size; if (got <= 0) return null; let best = null, drop = got * 0.05;
  p.body.forEach((o, i) => { const z = act({ ...p, body: p.body.filter((_, j) => j !== i), path: p.path.filter((_, j) => j !== i + 1) }, d).size - p.size; if (got - z > drop) { drop = got - z; best = KAIJU[o.k].name; } });
  return best;
}
export function playThrough(seed = 1, maxTurns = 400, player = 'まっすぐな人', { main = false } = {}) {
  const P = PLAYERS[player]; const move = field(P);
  let s = newGame(seed); const segs = []; let n = 0;
  while (!isOver(s) && n < maxTurns) {
    const i = segmentOf(s);
    segs[i] ??= { name: `${SEGMENT}${i + 1}`, area: s.area, turns: 0, actions: {}, size: 0, body: 0, left: 0 };
    if (s.phase === 'camp' && P.sort) s = act(s, ['order', sorted(s)]);
    const a = s.phase === 'camp' ? camp(s, seed + i) : move(s);
    const q = act(s, a); n++;
    if (q === s) break;
    if (DIRS[a] && main) { segs[i].turns++; const g = q.log.find((e) => e.e === 'grow'), k = g ? `${KAIJU[g.k].name}を食べる` : q.size > s.size ? mainOf(s, q, a) ?? '口だけ' : null; if (k) segs[i].actions[k] = (segs[i].actions[k] ?? 0) + 1; } else if (DIRS[a]) { segs[i].turns++; for (const ev of q.log) { const k = ev.e === 'work' && (ev.got.length || ev.v1 !== ev.v0 || ev.tear || ev.put || ev.cook?.length || ev.loop || ev.split) ? KAIJU[ev.k].name : null; if (k) segs[i].actions[k] = (segs[i].actions[k] ?? 0) + 1; } }
    if (a === 'tail') segs[i].tails = (segs[i].tails ?? 0) + 1;
    s = q; segs[i].size = s.size / AREAS[segs[i].area].goal; segs[i].body = s.body.length; segs[i].left = s.steps;
  }
  return { over: s.phase === 'end', stage: s.stage, turns: s.stats.steps, pts: s.size, segs, s };
}
