// 進む前の見せ方：となりの4マスへ進んだら、どうなるか。画面は、この結果をそのまま描く（心臓部を1歩進めて読むだけ）。
import { DIRS, H, W, act, canStep } from './game.js';

export function peek(s) {
  const out = {};
  if (s.phase !== 'field') return out;
  for (const [d, [dx, dy]] of Object.entries(DIRS)) {
    const x = s.path[0].x + dx, y = s.path[0].y + dy;
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const it = s.items.find((i) => i.x === x && i.y === y) ?? null;
    if (!canStep(s, d)) { out[d] = { d, x, y, it, ok: false, heavy: !!it && it.size > s.size }; continue; }
    const q = act(s, d), sum = q.log.find((e) => e.e === 'sum'), cells = [{ x, y }, ...s.path];
    const pulls = q.log.filter((e) => e.e === 'work').flatMap((e) => [...e.got, ...(e.tear ?? [])].map((g) => ({ i: e.i, k: e.k, from: cells[e.i + 1], to: { x: g.x, y: g.y }, id: g.id })));
    out[d] = { d, x, y, it, ok: true, gain: sum?.total ?? 0, ratio: (sum?.total ?? 0) / s.size, count: sum?.count ?? 0, pulls, grow: q.log.find((e) => e.e === 'grow') ?? null };
  }
  return out;
}
// ためし食い：並べかえの場で、今の並びにふくらみを1つ通してみる。節のまわりに小さい物を置いた、いつも同じ小さな盤を使う
export function rehearse(body) {
  const n = body.length, items = []; let id = 1;
  const row = Array.from({ length: n + 1 }, (_, i) => ({ x: Math.max(0, W - 2 - i), y: 3 }));
  items.push({ id: id++, x: W - 1, y: 3, t: 'ichigo', size: 40 });
  for (let i = 0; i <= n; i++) { const x = Math.max(0, W - 2 - i); if (!items.some((q) => q.x === x && q.y === 2)) items.push({ id: id++, x, y: 2, t: i % 3 ? 'cherry' : 'ichigo', size: 14 + (i % 4) * 6 }); if (i % 2 && !items.some((q) => q.x === x && q.y === 5)) items.push({ id: id++, x, y: 5, t: 'can', size: 170 }); }
  const s = { phase: 'field', area: 'pot', stage: 0, size: 100, steps: 12, turn: 0, dir: 'r', run: 2, seed: 1, nid: id, items, body: body.map((b) => ({ k: b.k, lv: b.lv, n: b.k === 'puffer' ? 2 : 0 })), path: row, seen: [], moves: [], log: [], next: null, stats: { bites: 0, grabs: 0, best: 0, bestChain: 0, steps: 0, tails: 0, retry: 0 } };
  const q = act(s, 'r');
  return { log: q.log, ratio: (q.size - s.size) / s.size };
}
