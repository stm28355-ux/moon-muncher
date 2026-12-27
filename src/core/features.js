// 仕組みの一覧と、「まだ使っていない」の知らせ。気付かれない仕組みは、ないのと同じ：
// Oden Orbit の土産とヒント・Reel Rewind の見立て・仮面市長の「待つ」・Starmine Summer の星屋は、どれも人が一度も使わず、点を下げた。
// 使わないと損をする仕組みを1行ずつ書く。使えるのに使わない手番が wait 回たまったら、nudge が知らせる文を1つ返す（1回使えば、もう出ない）。
// 遊んだ記録（tools/replay.mjs）も、この一覧で「使えたのに使わなかった物」を数える。
import { canGulp } from './game.js';
export const FEATURES = [
  { id: 'undo', name: '1歩もどす', can: (s) => s.phase === 'field' && s.moves.length > 2, did: (a) => a === 'undo', wait: 40, tell: '進んだ後でも、「1歩もどす」で、何回でもやりなおせる' },
  { id: 'order', name: 'ならべかえ', can: (s) => s.phase === 'camp' && s.body.length > 1, did: (a) => Array.isArray(a) && a[0] === 'order', wait: 1, tell: '場所をまるのみした後、節は引っぱって並べかえられる' },
  { id: 'gulp', name: 'まるのみ', can: (s) => canGulp(s) && s.stage < 4, did: (a) => a === 'gulp', wait: 3, tell: 'まるのみできる。早く次へ行くと、あまった歩数を持っていける' },
];

// mem：{ 仕組み: 使えるのに使わなかった手番。1度使ったら -1 }。手番ごとに1回呼ぶ
export function watch(mem, before, input, list = FEATURES) {
  const out = { ...mem };
  for (const f of list) {
    if (out[f.id] === -1) continue;
    if (f.did(input, before)) out[f.id] = -1;
    else if (f.can(before)) out[f.id] = (out[f.id] ?? 0) + 1;
  }
  return out;
}
// 今知らせる文（なければ null）。一度に1つだけ、一番長く気付かれていない物
export function nudge(mem, s, list = FEATURES) {
  const l = list.filter((f) => (mem[f.id] ?? 0) >= f.wait && (f.id === 'order' ? s.body?.length > 1 : f.can(s))).sort((a, b) => mem[b.id] - mem[a.id]);
  return l[0] ?? null;
}
// 使えたのに、一度も使わなかった物
export const unused = (mem, list = FEATURES) => list.filter((f) => (mem[f.id] ?? 0) > 0);
