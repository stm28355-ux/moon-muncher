// 見せる物の総点検（手順22）。問題の一覧を返す。test/audit.test.js が「空であること」を見張る。
import { AREAS, KAIJU, TIERS, areasOf, tagOf } from './kinds.js';
import { H, W, canStep, enter, newGame } from './game.js';

export function auditShown() {
  const out = [], names = new Set(), all = Object.values(AREAS);
  for (const [k, q] of Object.entries(KAIJU)) {
    if (names.has(q.name)) out.push(`${q.name}：同じ名前が2つある`); names.add(q.name);
    if (!areasOf(k).length) out.push(`${q.name}：どの場所にもいない`);
    if (!tagOf(k) || !tagOf(k, 2)) out.push(`${q.name}：印がない`);
    if (/undefined|NaN/.test(q.say(1) + q.say(3) + tagOf(k, 3))) out.push(`${q.name}：説明がこわれている`);
  }
  for (const [id, a] of Object.entries(AREAS)) {
    for (let i = 1; i < a.foods.length; i++) if (a.foods[i][2] <= a.foods[i - 1][2]) out.push(`${a.name}：${a.foods[i][1]}が、前の物より軽い`);
    for (const f of [...a.foods, ...(a.far ?? [])]) { if (names.has(f[0])) out.push(`${f[1]}：絵の鍵が2つある`); names.add(f[0]); }
    if (a.tier && !all.some((q) => q.tier === a.tier - 1 && q.goal === a.start)) out.push(`${a.name}：始まりの重さが、前の場所の目当てと合わない`);
    if (!TIERS[a.tier].includes(id)) out.push(`${a.name}：道にない`);
  }
  return out;
}
// 種で作る盤の点検：始めに食べられる物・行き止まり・重なり・月へとどく重さがあるか
export function auditBoards(n = 200) {
  const out = [];
  for (const id of Object.keys(AREAS)) for (let seed = 1; seed <= n; seed++) {
    const s = enter({ ...newGame(seed), stage: AREAS[id].tier, size: AREAS[id].start }, id), say = (t) => out.push(`${AREAS[id].name} 種${seed}：${t}`);
    if (new Set(s.items.map((i) => i.x + i.y * W)).size !== s.items.length) say('物が重なっている');
    if (s.items.some((i) => i.x < 0 || i.y < 0 || i.x >= W || i.y >= H || (i.x === s.path[0].x && i.y === s.path[0].y))) say('盤の外か、始まりのマスに物がある');
    if (!['u', 'd', 'l', 'r'].some((d) => canStep(s, d))) say('始めから動けない');
    if (s.items.filter((i) => i.size <= s.size).length < 3) say('始めに食べられる物が3つない');
    const ks = s.items.filter((i) => i.k); if (ks.length !== 6) say(`怪獣が${ks.length}匹`); if (!ks.some((i) => i.size <= s.size)) say('始めに食べられる怪獣がいない');
  }
  return out;
}
