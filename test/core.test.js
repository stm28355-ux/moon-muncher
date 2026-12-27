import test from 'node:test';
import assert from 'node:assert/strict';
import { EXTRA, MAX_CHAIN, act, drift, gap, mouthful, sane, canGulp, canStep, canUndo, isStuck, newGame, nextAreas, nextTask, segmentOf } from '../src/core/game.js';
import { AREAS, KAIJU } from '../src/core/kinds.js';
import { peek, rehearse } from '../src/core/peek.js';
import { PLAYERS, playThrough } from '../src/core/bot.js';

const freeze = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(freeze); } return o; };
// 小さな盤：頭は (2,3)、右 (3,3) に 60 の物。体は左へまっすぐ
const tiny = (body, items = [], o = {}) => ({ ...newGame(1), size: 100, steps: 9, run: 0, dir: null, body: body.map(([k, lv = 1]) => ({ k, lv, n: 0 })), path: Array.from({ length: body.length + 1 }, (_, i) => ({ x: Math.max(0, 5 - i), y: 3 })), items: [{ id: 901, x: 6, y: 3, t: 'can', size: 60 }, ...items.map((it, i) => ({ id: 910 + i, t: 'seed', ...it }))], ...o });
const gain = (s) => act(s, 'r').size - s.size;

test('act は state を書き換えない（凍らせた state で、最後まで進む）', () => {
  let s = freeze(newGame(3));
  for (let i = 0; i < 40; i++) { const d = ['r', 'd', 'u', 'l'].find((q, j) => (i + j) % 4 !== 3 && canStep(s, q)); s = freeze(d ? act(s, d) : act(s, 'tail')); }
  assert.ok(s.turn > 10);
});
test('同じ種なら同じ結果', () => assert.deepEqual(playThrough(7), playThrough(7)));
test('ない手・できない手は、state がそのまま返る', () => {
  const s = newGame(1); for (const a of ['none', 'gulp', 'tail', 'undo', ['go', 'yard'], ['order', []], 'sleep']) assert.equal(act(s, a), s, String(a));
});
test('自分より軽い物だけ食べられる。重い物のマスには入れない', () => {
  assert.equal(gain(tiny([])), 60);
  const heavy = tiny([]); heavy.items[0].size = 101; assert.equal(canStep(heavy, 'r'), false);
  heavy.items[0].size = 100; assert.equal(canStep(heavy, 'r'), true);
});
test('自分の体の上は歩ける', () => { const s = tiny([['bee']]); assert.equal(canStep(s, 'l'), true); assert.equal(act(s, 'l').steps, 8); });
test('口で食べた怪獣は節になり、同じ怪獣は育つ。つまむ節は、怪獣を取らない', () => {
  const s = tiny([['bee']]); s.items[0] = { id: 1, x: 6, y: 3, k: 'frog', size: 50 }; const q = act(s, 'r'); assert.deepEqual(q.body.map((b) => b.k), ['bee', 'frog']);
  s.items[0].k = 'bee'; assert.equal(act(s, 'r').body[0].lv, 2);
  const g = act(tiny([['frog']], [{ x: 5, y: 2, t: undefined, k: 'snail', size: 40 }]), 'r'); assert.equal(g.body.length, 1); assert.equal(g.size, 160); assert.ok(g.items.some((i) => i.k === 'snail'));
});
test('並び順で、ふえ方がちがう（つまむ節が前だと、後ろの節がつまんだ物にも働く）', () => {
  const near = [{ x: 5, y: 2, size: 50 }]; const a = gain(tiny([['frog'], ['snail']], near)), z = gain(tiny([['snail'], ['frog']], near)); assert.ok(a > z, `${a} > ${z}`);
});
test('節の働き：1つずつ', () => {
  assert.equal(gain(tiny([['snail']])), 90); assert.equal(gain(tiny([['bee']])), 96); assert.equal(gain(tiny([['bear']])), 120); assert.equal(gain(tiny([['bat']])), 60); assert.equal(gain(tiny([['elephant']])), 132);
  assert.equal(gain(tiny([['rabbit'], ['snail']])), 203); assert.equal(gain(tiny([['snail'], ['parrot']])), 135); assert.equal(gain(tiny([['dragon'], ['snail']])), 90); assert.equal(gain(tiny([['snail'], ['dragon']])), 135);
  assert.equal(gain(tiny([['jelly'], ['bee']])), 132); assert.equal(Math.round(gain(tiny([['turtle']]))), 89); assert.equal(gain(tiny([['crab']], [{ x: 5, y: 2, size: 500 }])), 160); assert.equal(gain(tiny([['alien']], [{ x: 11, y: 3, size: 90 }, { x: 11, y: 0, size: 95 }])), 150);
  assert.equal(gain(tiny([['pill']], [{ x: 11, y: 6, t: 'can', size: 30 }])), 90); assert.equal(act(tiny([['mole']]), 'r').items.some((i) => i.t === 'imo'), true); assert.equal(act(tiny([['phoenix']]), 'r').items.some((i) => i.size === 60), true);
});
test('どの怪獣も、働くと何かが起きる（ない時と結果がちがう）', () => {
  const items = [{ x: 5, y: 2, size: 45 }, { x: 4, y: 5, size: 70 }, { x: 5, y: 5, size: 900 }, { x: 9, y: 1, t: 'can', size: 40 }];
  const run = (body) => { let s = tiny(body, items, { dir: 'r', run: 1 }); s = act(s, 'r'); s.items.push({ id: 990, x: 7, y: 3, t: 'can', size: 60 }); s = act(s, 'r'); s.items = s.items.filter((i) => i.x !== 8 || i.y !== 3); s.items.push({ id: 991, x: 8, y: 3, t: 'can', size: 60 }); s = act(s, 'r'); return s.size + s.items.length * 0.001; };
  const base = run([['frog'], ['bee'], ['snail']]); for (const k of Object.keys(KAIJU)) if (!['bee', 'snail', 'frog'].includes(k)) assert.ok([run([[k], ['frog'], ['bee'], ['snail']]), run([['frog'], ['bee'], ['snail'], [k]])].some((v) => v !== base), KAIJU[k].name);
});
test('止まらない形でも、1歩の働きに上限がある', () => { const s = tiny([['alien', 9], ['jelly', 9], ['rabbit', 9], ['dragon', 9], ['parrot', 9], ['rabbit', 9], ['dragon', 9]], Array.from({ length: 30 }, (_, i) => ({ x: i % 12, y: i < 12 ? 0 : i < 24 ? 1 : 6, size: 20 }))); const q = act(s, 'r'); assert.ok(Number.isFinite(q.size)); assert.ok(q.log.filter((e) => e.e === 'work').length <= MAX_CHAIN); });
test('ふやす節は、もとの重さに掛ける：重い物を食べるほど、たくさんふえる', () => {
  const eat = (size) => { const s = tiny([['bee'], ['octopus'], ['snake'], ['turtle']]); s.items[0].size = size; return gain(s); }; assert.ok(eat(80) > eat(20) * 3.5);
});
test('宇宙は、はしから反対のはしへ抜けられる。ほかの場所は抜けられない', () => {
  const s = tiny([['bee']]); s.items = []; s.path = [{ x: 0, y: 0 }, { x: 1, y: 0 }]; assert.equal(canStep(s, 'l'), false); assert.equal(canStep(s, 'u'), false);
  const q = act({ ...s, area: 'space' }, 'l'); assert.deepEqual(q.path[0], { x: 11, y: 0 }); assert.deepEqual(act({ ...s, area: 'space' }, 'u').path[0], { x: 0, y: 6 }); assert.equal(peek({ ...s, area: 'space' }).l.x, 11);
});
test('歩数があっても、まわりが重い物ばかりなら「動けない」と知らせる', () => {
  const s = tiny([]); s.path = [{ x: 0, y: 0 }]; s.items = [{ id: 1, x: 1, y: 0, size: 900 }, { id: 2, x: 0, y: 1, size: 900 }]; assert.equal(isStuck(s), true); assert.equal(nextTask(s).id, 'stuck'); assert.equal(act(s, 'sleep').phase, 'sleep');
});
test('連鎖は、働いた節の数', () => { const q = act(tiny([['bee'], ['snail'], ['bear']]), 'r'); assert.equal(q.stats.bestChain, 3); assert.equal(q.log.find((e) => e.e === 'sum').count, 3); });
test('1歩もどすと、食べる前の形に戻る。何回でも戻せる', () => {
  let s = newGame(5); const all = [s]; for (let i = 0; i < 12; i++) { const d = ['r', 'd', 'l', 'u'].find((q, j) => canStep(s, q) && (i + j) % 3); s = act(s, d); all.push(s); }
  const pic = (q) => JSON.stringify([q.size, q.steps, q.items, q.body, q.path, q.seed]);
  for (let i = 11; i >= 0; i--) { s = act(s, 'undo'); assert.equal(pic(s), pic(all[i])); } assert.equal(canUndo(s), false);
});
test('先の見せ方（peek）は、本当に進んだ結果と同じ', () => {
  for (let seed = 1; seed <= 12; seed++) { let s = newGame(seed); for (let i = 0; i < 16; i++) { const m = peek(s), ok = Object.values(m).filter((q) => q.ok); if (!ok.length) break; for (const q of ok) assert.ok(Math.abs(act(s, q.d).size - s.size - q.gain) <= s.size * 0.02 + q.gain * 0.02, q.d); s = act(s, ok.sort((a, b) => b.gain - a.gain)[0].d); } }
});
test('まるのみ → 場所えらび → 次の場所。あまった歩数は6歩まで', () => {
  let s = { ...newGame(2), size: AREAS.pot.goal }; assert.ok(canGulp(s)); s = act(s, 'gulp'); assert.equal(s.phase, 'camp'); assert.deepEqual(nextAreas(s), ['yard', 'sand']); assert.equal(nextTask(s).id, 'camp');
  s = act(s, ['go', 'sand']); assert.equal(segmentOf(s), 1); assert.equal(s.steps, AREAS.sand.steps + 6); assert.equal(act(s, ['go', 'yard']), s);
});
test('しっぽをかじると歩数がふえ、節が1つへる', () => { const s = tiny([['bee'], ['snail', 2]], [], { steps: 0 }); const q = act(s, 'tail'); assert.equal(q.steps, EXTRA); assert.equal(q.body[1].lv, 1); assert.equal(act({ ...q, steps: 0 }, 'tail').body.length, 1); });
test('とりなおすと、場所の始まりに戻る', () => { let s = newGame(4); const a = JSON.stringify(s.items); for (const d of ['r', 'd', 'r']) s = act(s, d); s = act(s, 'retry'); assert.equal(JSON.stringify(s.items), a); assert.equal(s.stats.retry, 1); assert.equal(s.moves.length, 0); });
test('ためし食い：並びをかえると、数が変わる', () => { const b = (...l) => l.map((k) => ({ k, lv: 1 })); assert.notEqual(rehearse(b('hedgehog', 'snail')).ratio, rehearse(b('snail', 'hedgehog')).ratio); for (const k of Object.keys(KAIJU)) assert.ok(rehearse(b(k, 'bee')).ratio > 0, k); });
test('通しのボットが止まらずに進み、区切りごとに数えられる', () => { for (let seed = 1; seed <= 12; seed++) { const r = playThrough(seed, 600); assert.ok(r.turns > 5); assert.ok(r.segs.length >= 1); } });

test('始めの1歩で、かならず何か食べられる', () => {
  for (let seed = 1; seed <= 400; seed++) { const q = newGame(seed); assert.ok(['u', 'd', 'l', 'r'].some((d) => act(q, d).size > q.size), `種${seed}`); }
});
test('大きな口：山なみ・火の島・宇宙では、両どなりの食べ物も口に入り、いっぺんに食べた数だけ倍になる', () => {
  const side = [{ x: 6, y: 2, size: 20 }, { x: 6, y: 4, size: 10 }], big = (o = {}, l = side) => tiny([], l, { area: 'mount', stage: 3, ...o });
  assert.equal(gain(tiny([], side)), 60); assert.equal(gain(big()), (60 + 20 + 10) * 3); assert.equal(gain(big({}, [side[0], { ...side[1], size: 500 }])), 80 * 2);
  assert.equal(mouthful(big({}, [{ x: 6, y: 2, k: 'frog', size: 20 }]), 'r').length, 1); assert.equal(peek(big()).r.full, 3); // 怪獣は、正面だけ
  const none = big(); none.items = none.items.filter((i) => i.y !== 3); assert.equal(gain(none), 60); // 正面が空でも、両どなりは食べる
  const S = tiny([], [{ x: 5, y: 6, size: 20 }, { x: 4, y: 6, size: 20 }, { x: 6, y: 6, size: 20 }], { area: 'space', stage: 4, path: [{ x: 5, y: 0 }] }); assert.equal(mouthful(S, 'u').length, 3); // はしの向こうも
});
test('宇宙のはし：つまむ・動く物・怪獣も、反対のはしへ抜ける', () => {
  const S = (l, o = {}) => tiny([['hedgehog']], l, { area: 'space', stage: 4, path: [{ x: 0, y: 3 }, { x: 0, y: 2 }], ...o }), s = S([]); s.items = [];
  assert.deepEqual(gap(s, { x: 0, y: 0 }, { x: 11, y: 6 }), [1, 1]); assert.deepEqual(gap({ ...s, area: 'yard' }, { x: 0, y: 0 }, { x: 11, y: 6 }), [11, 6]);
  const g = (area) => { const q = S([{ x: 11, y: 3, size: 30 }], { area, stage: area === 'space' ? 4 : 1 }); q.items = [q.items[1], { id: 5, x: 1, y: 3, t: 'seed', size: 10 }]; return act(q, 'r').items.length; }; assert.equal(g('yard'), 1); assert.equal(g('space'), 0);
  const f = S([]); f.items = [{ id: 7, x: 11, y: 3, k: 'frog', size: 10, mv: 'flee' }]; assert.deepEqual(drift(f, f.items[0]), { x: 11, y: 2 }); assert.equal(drift({ ...f, area: 'yard' }, f.items[0]), null);
  const c = S([]); c.items = [{ id: 8, x: 11, y: 5, t: 'comet', size: 1e30, mv: [1, 0, 1] }]; assert.equal(act(c, 'r').items[0].x, 0);
});
test('読み込んだ物が、遊べる形かどうか', () => {
  let s = newGame(5); assert.ok(sane(JSON.parse(JSON.stringify(s)))); for (const d of ['r', 'd', 'l', 'u', 'r']) s = act(s, d); assert.ok(sane(JSON.parse(JSON.stringify(s))));
  const camp = act({ ...s, size: AREAS.pot.goal }, 'gulp'); assert.ok(sane(camp)); assert.ok(sane(act(camp, ['go', 'yard'])));
  for (const bad of [{ v: 1 }, { ...s, items: null }, { ...s, area: 'x' }, { ...s, begin: undefined }, { ...s, body: [{ k: 'x', lv: 1 }] }, { ...s, size: NaN }, { ...s, path: [] }]) assert.equal(sane(bad), false);
});
test('ほとんどの場所で、どの向きの札も同じ数、にはならない（手がかりだけの人。後半）', () => {
  let pick = 0, same = 0; for (let seed = 1; seed <= 40; seed++) { let s = { ...newGame(seed) }; for (let i = 0; i < 300 && !['end', 'sleep'].includes(s.phase); i++) { if (s.phase === 'camp') { s = act(s, ['go', nextAreas(s)[i % nextAreas(s).length]]); continue; } if (canGulp(s)) { s = act(s, 'gulp'); continue; }
    const l = Object.values(peek(s)).filter((q) => q.ok).sort((a, z) => z.gain - a.gain); if (s.stage > 2 && l[1]?.gain > 0) { pick++; if (l[1].gain > l[0].gain * 0.95) same++; } const d = s.steps > 0 ? PLAYERS['手がかりだけの人'].pick(s) : 'tail', q = d ? act(s, d) : s; if (q === s) break; s = q; } }
  assert.ok(pick > 60, `数が足りない（${pick}）`); assert.ok(same / pick < 0.42, `${Math.round((same / pick) * 100)}%`);
});
