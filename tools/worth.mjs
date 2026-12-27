// 節の値打ち：同じ体に1つ足して、同じ盤を12歩あるいた時の伸び（なし との比）。同じ節だけ6つの体も測る
import { KAIJU } from '../src/core/kinds.js';
import { act, enter, newGame, canStep } from '../src/core/game.js';
import { look } from '../src/core/bot.js';
import { chunk, par, seedsOf, worker } from './pool.mjs';
const BASES = [['frog', 'snail', 'bee', 'rabbit'], ['frog', 'pill', 'snail', 'bee'], ['snail', 'bee', 'mole', 'frog'], ['hedgehog', 'frog', 'bear', 'octopus']];
const with_ = (k, i) => BASES.map((b) => (b.includes(k) ? b.map((z) => (z === k ? [k, 2] : z)) : [...b.slice(0, i), k, ...b.slice(i)]));
function walk(seed, body, area) {
  const g = newGame(seed); const stage = { pot: 0, yard: 1, sand: 1, town: 2, port: 2, mount: 3, isle: 3, space: 4 }[area];
  let s = enter({ ...g, begin: undefined, stage, size: 0, body: body.map((k) => (Array.isArray(k) ? { k: k[0], lv: k[1], n: 0 } : { k, lv: 1, n: 0 })) }, area); const s0 = s.size;
  for (let i = 0; i < 12; i++) { const d = look({ ...s }, 2, 8, 0); if (!d || !canStep(s, d)) break; const q = act(s, d); q.body = q.body.slice(0, body.length).map((z, i) => ({ ...z, lv: s.body[i].lv })); q.path = q.path.slice(0, body.length + 1); s = q; }
  return Math.log10(s.size / s0);
}
const job = ({ body, seeds, area }) => seeds.map((x) => walk(x, body, area));
if (!worker(job)) {
  const n = Number(process.argv[2] ?? 24), areas = ['yard', 'mount'];
  const mk = (name, bodies) => areas.flatMap((area) => bodies.flatMap((body) => chunk(seedsOf(n), 8).map((seeds) => ({ name, body, seeds, area }))));
  const jobs = [...mk('なし', BASES)];
  for (const k of Object.keys(KAIJU)) { jobs.push(...mk(`${k}:前`, with_(k, 0))); jobs.push(...mk(`${k}:後`, with_(k, 9))); jobs.push(...mk(`${k}:中`, with_(k, 2))); jobs.push(...mk(`${k}:だけ`, [[[k, 6]]])); jobs.push(...mk(`${k}:蛙と`, [['frog', [k, 5]]])); }
  const done = await par(jobs, import.meta.url, job);
  const avg = (name) => { const l = done.filter((_, i) => jobs[i].name === name).flat(); return l.reduce((a, b) => a + b, 0) / l.length; };
  const z = avg('なし'); console.log('なし', z.toFixed(2));
  const rows = Object.keys(KAIJU).map((k) => ({ k, name: KAIJU[k].name, 前: avg(`${k}:前`) - z, 中: avg(`${k}:中`) - z, 後: avg(`${k}:後`) - z, だけ: avg(`${k}:だけ`), 蛙と: avg(`${k}:蛙と`) }));
  for (const r of rows.sort((a, b) => Math.max(b.前, b.中, b.後) - Math.max(a.前, a.中, a.後))) console.log(r.k.padEnd(9), ['前', '中', '後', 'だけ', '蛙と'].map((c) => `${c} ${r[c].toFixed(2)}`).join('  '), r.name);
}
