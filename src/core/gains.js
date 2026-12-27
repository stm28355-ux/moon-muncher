// 書いてある得（手順16）：遊び方・用語集にある「〜すると得」を1行ずつ。tools/gains.mjs が「有り ÷ 無し」を測る。
import { AREAS } from './kinds.js';
import { act, enter, isOver, newGame } from './game.js';
import { PLAYERS, sorted } from './bot.js';

// 1つの場所を、同じ遊び方で歩ききった時の重さ（けたの数で比べる。1けた＝1）
const TEAM = ['snail', 'octopus', 'hedgehog', 'frog', 'bat'];
const field = (seed, { body = [], area = 'town', stage = 2, pick = PLAYERS.手がかりだけの人.pick, tail = false, steps = 0, sort = null } = {}) => {
  let s = enter({ ...newGame(seed), stage, size: AREAS[area].start, body: body.map((k) => ({ k, lv: 1, n: 0 })) }, area); s = { ...s, steps: s.steps + steps };
  if (sort) s = { ...s, body: sort(s).map((i) => s.body[i]) };
  for (let i = 0; i < 60 && !isOver(s); i++) { const a = s.steps > 0 ? pick(s) : tail ? 'tail' : null; const q = a ? act(s, a) : s; if (q === s) break; s = q; }
  return Math.log10(s.size / AREAS[area].start);
};
const noKaiju = (s) => { const q = { ...s, items: s.items.map((i) => (i.k ? { ...i, size: s.size * 1e9 } : i)) }; return PLAYERS.手がかりだけの人.pick(q); };
// 大きな口をなしにして歩く（同じ場所・同じ種）
const smallMouth = (f) => { AREAS.mount.mouth = false; try { return f(); } finally { AREAS.mount.mouth = true; } };
export const GAINS = [
  { text: '輪の光る怪獣を食べると、節になる', what: '植木ばちを歩ききった重さ（けた）', on: (n) => field(n, { area: 'pot', stage: 0 }), off: (n) => field(n, { area: 'pot', stage: 0, pick: noKaiju }) },
  { text: '前でつまんで、後ろでふやす', what: 'まちを歩ききった重さ（けた）', on: (n) => field(n, { body: TEAM, sort: sorted, pick: noKaiju }), off: (n) => field(n, { body: TEAM, pick: noKaiju }) },
  { text: 'しっぽをかじると、3歩ふえる', what: 'まちを歩ききった重さ（けた）', on: (n) => field(n, { body: TEAM, tail: true, pick: noKaiju }), off: (n) => field(n, { body: TEAM, pick: noKaiju }) },
  { text: 'あまった歩数は、6歩まで次の場所へ', what: 'まちを歩ききった重さ（けた）', on: (n) => field(n, { steps: 6 }), off: (n) => field(n) },
  { text: '大きな口は、2つなら2倍、3つなら3倍', what: '山なみを歩ききった重さ（けた）', on: (n) => field(n, { body: TEAM, area: 'mount', stage: 3 }), off: (n) => smallMouth(() => field(n, { body: TEAM, area: 'mount', stage: 3 })) },
];
