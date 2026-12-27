// 遊んでいる時の手ごたえを、場所ごとに測る：1番と2番の札の差が5%もない割合（どこへ行っても同じ）・連鎖の長さ・まるのみした時の残りの歩数・口で食べた怪獣・右左の得。
// node tools/feel.mjs [種の数 120]
import { AREAS } from '../src/core/kinds.js';
import { act, canGulp, isOver, newGame, nextAreas } from '../src/core/game.js';
import { peek } from '../src/core/peek.js';
import { PLAYERS, sorted } from '../src/core/bot.js';
import { chunk, par, seedsOf, worker } from './pool.mjs';
const job = ({ who, seeds, side }) => seeds.map((seed) => {
  const P = PLAYERS[who], rows = []; let s = newGame(seed), r = null, wins = 0;
  for (let i = 0; i < 700 && !isOver(s); i++) {
    if (s.phase === 'camp') { const q = P.sort ? act(s, ['order', sorted(s)]) : s; const l = nextAreas(q); s = act(q, ['go', l[side < 0 ? (seed + i) % l.length : Math.min(side, l.length - 1)]]); continue; }
    if (!r || r.area !== s.area) rows.push(r = { area: s.area, steps: 0, same: 0, pick: 0, chain: 0, bites: 0, kaiju: 0, left: null });
    if (canGulp(s)) { r.left = s.steps; s = act(s, 'gulp'); if (s.phase === 'end') wins = 1; continue; }
    const g = Object.values(peek(s)).filter((q) => q.ok && q.gain > 0).map((q) => q.gain).sort((a, z) => z - a); if (g.length > 1) { r.pick++; if (g[1] > g[0] * 0.95) r.same++; }
    const d = s.steps > 0 ? P.pick(s) : null, q = d ? act(s, d) : act(s, 'sleep'); if (q === s) break;
    const sum = q.log.find((e) => e.e === 'sum'); r.steps++; if (sum) { r.bites++; r.chain += sum.count; } if (q.log.some((e) => e.e === 'grow')) r.kaiju++; s = q;
  }
  return { rows, wins };
});
if (!worker(job)) {
  const n = Number(process.argv[2] ?? 120), plan = [['手がかりだけの人', -1], ['やり直す人', -1], ['手がかりだけの人', 0], ['手がかりだけの人', 1]];
  const all = await par(plan.flatMap(([who, side], i) => chunk(seedsOf(n), 8).map((seeds) => ({ i, who, side, seeds }))), import.meta.url, job);
  const jobs = plan.flatMap((_, i) => chunk(seedsOf(n), 8).map(() => i));
  for (const i of [0, 1]) { console.log(`■ ${plan[i][0]}`);
    const rows = all.filter((_, j) => jobs[j] === i).flat().flatMap((q) => q.rows);
    for (const a of Object.keys(AREAS)) { const l = rows.filter((r) => r.area === a), w = l.filter((r) => r.left !== null), sum = (k, z = l) => z.reduce((t, r) => t + r[k], 0); if (l.length) console.log(`  ${AREAS[a].name.padEnd(5, '　')} 通過 ${Math.round((w.length / l.length) * 100)}%　残り ${(sum('left', w) / w.length).toFixed(1)}歩　差のない選び ${Math.round((sum('same') / sum('pick')) * 100)}%　連鎖 ${(sum('chain') / sum('bites')).toFixed(1)}　口で食べた怪獣 ${(sum('kaiju') / l.length).toFixed(1)}`); } }
  for (const i of [2, 3]) { const l = all.filter((_, j) => jobs[j] === i).flat(); console.log(`いつも${i === 2 ? '左' : '右'}：月まで ${Math.round((l.reduce((t, q) => t + q.wins, 0) / l.length) * 100)}%`); }
}
