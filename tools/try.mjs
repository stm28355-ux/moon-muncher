// ためしの測り（1.0.0 の前に bot.mjs へまとめる）
import { PLAYERS, playThrough } from '../src/core/bot.js';
import { chunk, par, seedsOf, worker } from './pool.mjs';
const job = ({ who, seeds }) => seeds.map((x) => { const r = playThrough(x, 400, who); delete r.s; return r; });
if (!worker(job)) {
  const n = Number(process.argv[2] ?? 40), only = process.argv[3]?.split(',');
  const all = Object.keys(PLAYERS).filter((w) => !only || only.includes(w));
  const jobs = all.flatMap((who) => chunk(seedsOf(n), 5).map((seeds) => ({ who, seeds })));
  const t = Date.now(); const done = await par(jobs, import.meta.url, job);
  const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1];
  for (const who of all) {
    const rs = done.filter((_, i) => jobs[i].who === who).flat();
    console.log(`${who}：月まで ${Math.round(100 * rs.filter((r) => r.over).length / n)}%`);
    for (let i = 0; i < 5; i++) { const g = rs.map((r) => r.segs[i]).filter(Boolean); if (g.length) console.log(`  場所${i + 1} 着いた ${g.length} 抜けた ${rs.filter((r) => r.stage > i || r.over).length}  大きさ/目当て ${mid(g.map((x) => x.size)).toFixed(2)}  節 ${mid(g.map((x) => x.body))}  歩 ${mid(g.map((x) => x.turns))}  かじった ${(g.reduce((a, x) => a + (x.tails ?? 0), 0) / g.length).toFixed(1)}`); }
  }
  console.log(`${Date.now() - t}ms`);
}
