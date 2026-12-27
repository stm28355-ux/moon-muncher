// 通しのボットを何回か回し、場所ごとの通過を出す。--mono <ファイル> で単調さの記録も書く。人ごと・種ごとに分けて同時に回す。
// --mono では、1歩ごとに「一番きいた節」を1つ数える（働いた節を全部数えると、節が多い後半ほど同じに見える）。
// node tools/bot.mjs [--seeds 40] [--who 人,人] [--short] [--mono <scratchpad>/mono.json]
import { writeFileSync } from 'node:fs';
import { PLAYERS, playThrough } from '../src/core/bot.js';
import { SEGMENT } from '../src/core/game.js';
import { chunk, par, seedsOf, worker } from './pool.mjs';

const job = ({ who, seeds, main }) => seeds.map((s) => { const { s: _, ...r } = playThrough(s, 600, who, { main }); return r; });
if (!worker(job)) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
  const seeds = Number(arg('--seeds', 40)), mono = arg('--mono', null), all = arg('--who', '') ? arg('--who').split(',') : Object.keys(PLAYERS);
  const jobs = all.flatMap((who) => chunk(seedsOf(seeds), 4).map((l) => ({ who, seeds: l, main: !!mono })));
  const done = await par(jobs, import.meta.url, job), of = (who) => done.filter((_, i) => jobs[i].who === who).flat();
  for (const who of all) {
    const rs = of(who), pass = [0, 1, 2, 3, 4].map((i) => { const on = rs.filter((r) => r.segs[i]); return on.length ? `${Math.round((on.filter((r) => r.segs[i + 1] || (i === 4 && r.over)).length / on.length) * 100)}%` : '−'; });
    console.log(`${who}：月まで ${Math.round((rs.filter((r) => r.over).length / seeds) * 100)}%　場所ごとの通過 ${pass.join('・')}　歩いた歩数の真ん中 ${rs.map((r) => r.turns).sort((a, b) => a - b)[Math.floor(seeds / 2)]}`);
  }
  const runs = of(all.includes('やり直す人') ? 'やり直す人' : all[0]), segs = [0, 1, 2, 3, 4].map((i) => ({ name: `${SEGMENT}${i + 1}`, actions: {} }));
  for (const r of runs) r.segs.forEach((g, i) => { for (const [k, v] of Object.entries(g.actions)) segs[i].actions[k] = (segs[i].actions[k] ?? 0) + v; });
  if (!process.argv.includes('--short')) for (const g of segs) console.log(`  ${g.name}  ${Object.entries(g.actions).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v}`).join('・')}`);
  if (mono) { // 1回ごとに数えた「ずっと続く作業」の平均（遊ぶ人が感じるのは、1回の中のくり返し。8割以上の場所に出てくる種類の割合）
    const one = runs.filter((r) => r.over).map((r) => { const g = r.segs.map((q) => q.actions), all = {}; let sum = 0; for (const a of g) for (const [k, v] of Object.entries(a)) { (all[k] ??= [0, 0]); all[k][0] += v; all[k][1]++; sum += v; } return Object.values(all).filter(([, n]) => n >= g.length * 0.8).reduce((t, [v]) => t + v, 0) / sum; });
    console.log(`1回ごとに数えた「ずっと続く作業」：平均 ${Math.round((one.reduce((a, v) => a + v, 0) / one.length) * 100)}%（月まで行った ${one.length} 回）`);
    writeFileSync(mono, JSON.stringify({ game: '月食い怪獣くうくう', unit: SEGMENT, segments: segs }, null, 1)); console.log(`単調さの記録：${mono}`); }
}
