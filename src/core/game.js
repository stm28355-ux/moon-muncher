// 心臓部：くうくうが1歩すすむと、口で食べた物が、体の節を順に通る。節は通られるたびに働く。
// 決まりは純粋な関数。state を書き換えず、新しい state を返す。何が起きたかは log に順に残す（画面はそれを動かすだけ）。
import { rand } from './rng.js';
import { AREAS, KAIJU, KAT, TIERS } from './kinds.js';

export const SAVE_VERSION = 1;
export const W = 12, H = 7;
export const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
export const EXTRA = 3;      // しっぽをかじると増える歩数
export const MAX_CHAIN = 400; // 1歩で節が働く数の上限（止まらない形の歯止め）

const at = (s, x, y) => s.items.find((i) => i.x === x && i.y === y);
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export const SEGMENT = '場所';
export const segmentOf = (s) => s.stage;
export const isOver = (s) => s.phase === 'end' || s.phase === 'sleep';
export const areaOf = (s) => AREAS[s.area];
// c から (dx, dy) のマス。宇宙は、はしから反対のはしへ抜けられる。盤の外なら null（台の外から入ってくる途中の体は、抜けない）
const to = (s, c, dx, dy) => {
  let x = c.x + dx, y = c.y + dy;
  if (areaOf(s).wrap && c.x >= 0) { x = ((x % W) + W) % W; y = ((y % H) + H) % H; }
  return inside(x, y) ? { x, y } : null;
};
// 2マスのはなれ方（横・たて）。宇宙は、はしを抜ける近い方
export function gap(s, a, b) {
  const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
  return areaOf(s).wrap && a.x >= 0 && b.x >= 0 ? [Math.min(dx, W - dx), Math.min(dy, H - dy)] : [dx, dy];
}
export const range = (s, a, b) => { const [dx, dy] = gap(s, a, b); return dx + dy; };
// となりのマス
export const ahead = (s, d) => to(s, s.path[0], ...DIRS[d]);
// その向きへ進むと、口に入る物。4つめの場所からは口が大きく、進んだ先の両どなりの食べ物も入る（怪獣は、正面だけ）
export function mouthful(s, d) {
  const c = ahead(s, d); if (!c) return [];
  const [dx, dy] = DIRS[d], it = at(s, c.x, c.y), out = it && canEat(s, it) ? [it] : [];
  if (areaOf(s).mouth) for (const q of [-1, 1]) { const z = to(s, c, dy * q, dx * q), o = z && at(s, z.x, z.y); if (o && !o.k && canEat(s, o)) out.push(o); }
  return out;
}

export function newGame(seed = 1) {
  return enter({ v: SAVE_VERSION, seed, stage: 0, size: AREAS.pot.start, body: [], extra: 0, route: [], nid: 1,
    stats: { bites: 0, grabs: 0, best: 0, bestChain: 0, steps: 0, tails: 0, retry: 0 }, seen: [] }, 'pot');
}

// 場所に入る。盤は種から作り、始めに全部見えている
export function enter(p, area) {
  const A = AREAS[area];
  const s = { ...p, area, phase: 'field', steps: A.steps + (p.carry ?? 0), carry: 0, turn: 0, dir: null, run: 0, log: [], route: [...p.route, area], size: Math.max(p.size, A.start) };
  const L = layout(s.seed + p.stage * 977 + area.length * 31, area, s.nid, p.route);
  s.items = L.items; s.nid = L.nid;
  s.path = Array.from({ length: s.body.length + 1 }, (_, i) => ({ x: L.start.x - i, y: L.start.y })); // 体は、左の台の外から入ってくる
  s.seed = L.seed; s.next = A.drop ? plan(s) : null;
  s.moves = []; s.begin = { ...s, begin: undefined, route: p.route }; // 「この場所をもう一度」のための始まりの形
  return s;
}

// 盤に出る怪獣6匹。植木ばちは、2種＋よそから3匹＋もう1匹。ほかは、その場所の3種＋うち2種がもう1匹（育つ）＋よそから1匹。よそから来るのは、通らなかった場所の怪獣が先
const mix = (l, next) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function cast(area, route, next) {
  const A = AREAS[area], all = Object.entries(AREAS), kin = (ok) => all.filter(ok).flatMap(([, q]) => q.kaiju);
  const own = mix(A.kaiju, next).slice(0, A.tier ? 3 : 2), missed = kin(([id, q]) => q.tier < A.tier && q.tier > 0 && !route.includes(id));
  let far = mix(A.tier === 0 ? kin(([, q]) => q.tier === 1) : missed, next); if (far.length < 3) far = [...far, ...mix(kin(([, q]) => q.tier < A.tier), next).filter((k) => !far.includes(k))];
  if (A.tier === 0) return [...mix([...own, far[0]], next), ...mix([far[1], far[2], own[0]], next)];
  const two = [...own, ...far].slice(0, 3); return [...mix(two, next), ...mix([two[0], two[1], far.find((k) => !two.includes(k))], next)];
}
export function layout(seed, area, nid = 1, route = []) {
  const A = AREAS[area];
  let r; const next = () => { [r, seed] = rand(seed); return r; };
  const start = { x: 1 + Math.floor(next() * 3), y: 1 + Math.floor(next() * (H - 2)) };
  const free = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x !== start.x || y !== start.y) free.push({ x, y, d: Math.abs(x - start.x) + Math.abs(y - start.y) });
  const items = [];
  const put = (o, want) => { // want：始まりからの近さの望み。近い所から遠い所へ、だんだん大きい物を置く
    let best = 0, score = 1e9;
    for (let i = 0; i < free.length; i++) { const v = Math.abs(free[i].d - want) + next() * 5; if (v < score) { score = v; best = i; } }
    const [c] = free.splice(best, 1);
    items.push({ id: nid++, x: c.x, y: c.y, ...o });
  };
  const ks = cast(area, route, next);
  // はしご：lo（start の半分）から hi（一番重い食べ物）まで。k は 0〜1 の所
  const lo = Math.log(A.start * 0.45), hi = Math.log(A.foods.at(-1)[2] * 1.2), w = (k) => Math.exp(lo + (hi - lo) * k);
  ks.slice(0, KAT.length).forEach((k, i) => put({ k, size: round(w(KAT[i])), ...(A.kmove?.[i % 3] ? { mv: A.kmove[i % 3] } : {}) }, 2 + i * 1.8));
  for (let i = 0; i < A.n; i++) {
    const k = (i / (A.n - 1)) ** 1.25, size = w(k) * (0.88 + next() * 0.24);
    const f = A.foods.reduce((a, b) => (Math.abs(Math.log(b[2] / size)) < Math.abs(Math.log(a[2] / size)) ? b : a));
    put({ t: f[0], size: round(size), ...(A.move?.[f[0]] ? { mv: A.move[f[0]] } : {}) }, Math.min(11, 1 + k * 10));
  }
  for (const [t, , size] of A.far ?? []) put({ t, size }, 9);
  // 始めの1歩で、かならず何か食べられる（植木ばち。ない盤が 400回に5回あった）
  const by = (q) => Math.abs(q.x - start.x) + Math.abs(q.y - start.y) === 1;
  if (A.tier === 0 && !items.some((q) => by(q) && q.size <= A.start)) { const m = items.find((q) => !q.k && q.size <= A.start), c = free.find(by) ?? items.find(by); [m.x, m.y, c.x, c.y] = [c.x, c.y, m.x, m.y]; }
  return { items, nid, start, seed };
}
export const round = (v) => { if (v <= 0) return 0; const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 2); return Math.round(v / p) * p; };

const fine = (v) => { if (v <= 0) return 0; const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 6); return Math.round(v / p) * p; }; // 体重は細かく持つ（3けたに丸めると、軽い物を食べても ＋0 になる）

// 保存や書き出しから読んだ物が、遊べる形かどうか
export function sane(o) {
  try {
    const food = new Set(['imo', ...Object.values(AREAS).flatMap((a) => [...a.foods, ...(a.far ?? [])]).map((f) => f[0])]), cell = (q) => Number.isInteger(q.x) && Number.isInteger(q.y);
    const ok = (s) => !!AREAS[s.area] && TIERS[s.stage]?.includes(s.area) && s.size > 0 && s.steps >= 0 && s.body.every((b) => KAIJU[b.k] && b.lv > 0) && s.path.length === s.body.length + 1 && s.path.every(cell) && s.items.every((i) => cell(i) && i.size > 0 && (i.k ? KAIJU[i.k] : food.has(i.t)));
    return ['field', 'camp', 'end', 'sleep'].includes(o.phase) && ok(o) && ok(o.begin) && Array.isArray(o.moves) && Array.isArray(o.route) && Array.isArray(o.seen) && o.stats.steps >= 0;
  } catch { return false; }
}
export const canEat = (s, it) => it.size <= s.size;
export function canStep(s, d) {
  if (s.phase !== 'field' || s.steps <= 0 || !DIRS[d]) return false;
  const c = ahead(s, d); if (!c) return false;
  const it = at(s, c.x, c.y);
  return !it || canEat(s, it);
}
// 歩数はあるのに、まわりが重い物ばかりで動けない
export const isStuck = (s) => s.phase === 'field' && s.steps > 0 && !canGulp(s) && !Object.keys(DIRS).some((d) => canStep(s, d));
export const canGulp = (s) => s.phase === 'field' && s.size >= areaOf(s).goal;
export const canTail = (s) => s.phase === 'field' && s.steps <= 0 && s.body.length > 0;

const clone = (s) => ({ ...s, items: s.items.map((i) => ({ ...i })), body: s.body.map((b) => ({ ...b })), path: s.path.slice(), stats: { ...s.stats }, seen: s.seen, log: [] });

// 1手。入力：'u' 'd' 'l' 'r'・'gulp'（まるのみ）・'tail'（しっぽをかじる）・['go', 場所]・['order', 並び]・'retry'
export function act(s, a) {
  if (Array.isArray(a)) return a[0] === 'go' ? go(s, a[1]) : a[0] === 'order' ? order(s, a[1]) : s;
  if (DIRS[a]) return canStep(s, a) ? note(step(s, a), a) : s;
  if (a === 'gulp') return gulp(s);
  if (a === 'tail') return canTail(s) ? note(tail(s), a) : s;
  if (a === 'undo') return undo(s);
  if (a === 'sleep') return s.phase === 'field' && (s.steps <= 0 || isStuck(s)) && !canGulp(s) ? { ...s, phase: 'sleep', log: [] } : s;
  if (a === 'retry') return s.phase === 'sleep' || s.phase === 'field' ? { ...s.begin, begin: s.begin, route: [...s.begin.route, s.area], log: [], stats: { ...s.stats, retry: s.stats.retry + 1 } } : s;
  return s;
}
export const canAct = (s, a) => act(s, a) !== s;
// 1手もどす：この場所の始まりから、最後の1手を抜いてやり直した形
const note = (q, a) => { q.moves = [...q.moves, a]; return q; };
export const canUndo = (s) => s.phase === 'field' && s.moves.length > 0;
function undo(s) {
  if (!canUndo(s)) return s;
  let q = { ...s.begin, begin: s.begin, route: s.route };
  for (const a of s.moves.slice(0, -1)) q = act(q, a);
  return { ...q, log: [], stats: { ...q.stats, retry: s.stats.retry } };
}

function step(p, d) {
  const s = clone(p);
  s.run = s.dir === d ? s.run + 1 : 1; s.dir = d;
  const head = ahead(p, d), its = mouthful(p, d).map((q) => s.items.find((z) => z.id === q.id));
  s.path.unshift(head);
  s.steps--; s.turn++; s.stats.steps++;
  let grown = null;
  for (const it of its) {
    s.items.splice(s.items.indexOf(it), 1);
    s.stats.bites++;
    s.log.push({ e: 'bite', it, x: it.x, y: it.y });
    grown ??= it.k ?? null;
  }
  if (its.length) chain(s, its.map((it) => ({ v: it.size, base: it.size, src: 'mouth', at: 0, it })));
  if (grown) {
    const same = s.body.find((q) => q.k === grown);
    if (same) same.lv++; else s.body.push({ k: grown, lv: 1, n: 0 });
    if (!s.seen.includes(grown)) s.seen = [...s.seen, grown]; s.log.push({ e: 'grow', k: grown, lv: same ? same.lv : 1, i: same ? s.body.indexOf(same) : s.body.length - 1 });
  }
  s.path.length = Math.min(s.path.length, s.body.length + 1);
  while (s.path.length < s.body.length + 1) s.path.push({ ...s.path[s.path.length - 1] });
  roam(s);
  return s;
}

// 口に入った物を、順に体へ通す。1つが最後まで通ると、大きさに足される
function chain(s, first) {
  const S0 = s.size, full = first.length; let work = 0, grabs = 0; const used = {}; // full：いっぺんに口に入れた数。その1歩は、つまんだ物もふくめて全部が full 倍
  const queue = first; let total = 0, count = 0;
  while (queue.length) {
    const b = queue.shift(); count++;
    b.id = count; s.log.push({ e: 'in', b: b.id, at: b.at, v: b.v, src: b.src });
    for (let i = b.at; i < s.body.length && !b.dead; i++) {
      const times = b.more?.at === i ? 1 + b.more.n : 1; b.more = null;
      for (let t = 0; t < times && !b.dead; t++) {
        if (work >= MAX_CHAIN) break; work++;
        const seg = s.body[i], cell = s.path[i + 1] ?? s.path[s.path.length - 1];
        const ev = { e: 'work', b: b.id, i, k: seg.k, v0: b.v, got: [] };
        const take = (it) => { const j = s.items.indexOf(it); if (j < 0) return false; s.items.splice(j, 1); grabs++; ev.got.push(it); return true; };
        const bulge = (v, src, it) => queue.push({ v, base: v, src, at: i + 1, it });
        const room = () => Object.values(DIRS).map(([dx, dy]) => to(s, cell, dx, dy)).find((q) => q && !at(s, q.x, q.y) && !s.path.some((z) => z.x === q.x && z.y === q.y));
        const c = {
          b, n: seg.lv, S: () => s.size, S0: () => S0, len: () => s.body.length, straight: () => s.run, grabs: () => grabs, left: () => s.steps,
          limit: (key, n) => { const id = key + i; used[id] = (used[id] ?? 0) + 1; return used[id] <= n; },
          near: (r) => s.items.filter((it) => !it.k && range(s, it, cell) <= r && it.size <= s.size).sort((p, q) => q.size - p.size),
          lines: () => Object.values(DIRS).map(([dx, dy]) => { for (let n = 1; n < (dx ? W : H); n++) { const z = to(s, cell, dx * n, dy * n), it = z && at(s, z.x, z.y); if (it) return it.size <= s.size && !it.k ? it : null; } return null; }).filter(Boolean),
          grab: (it) => { if (take(it)) bulge(it.size, 'grab', it); },
          same: () => (b.it && !b.it.k ? s.items.filter((q) => q.t === b.it.t && !q.k && q.size <= s.size).sort((p, q) => q.size - p.size) : []),
          reborn: (r) => { const q = b.it, fr = room(); if (!q || q.k || !fr) return; const it = { id: s.nid++, ...fr, t: q.t, size: round(q.size * r) }; s.items.push(it); (ev.put ??= []).push(it); },
          absorb: (it) => { if (take(it)) { b.v += it.size; b.base = Math.max(b.base, it.size); } },
          add: (r) => { b.v += b.base * r; }, mul: (r) => { b.v *= r; }, when: (ok, r) => { if (ok) b.v *= r; },
          every: (n, r) => { seg.n = (seg.n + 1) % n; if (seg.n === 0) b.v *= r; ev.n = seg.n; },
          again: (n) => { b.more = { at: i + 1, n }; },
          mimic: () => { const q = s.body[i - 1]; if (q && q.k !== 'parrot') { ev.as = q.k; KAIJU[q.k].work({ ...c, n: q.lv }); } },
          dig: (r) => { const fr = room(); if (fr) { const it = { id: s.nid++, ...fr, t: 'imo', size: round(s.size * r) }; s.items.push(it); (ev.put ??= []).push(it); } },
          tear: (r, n) => { if (!c.limit('t', 1)) return; for (let q = 0; q < n; q++) { const it = s.items.filter((z) => !z.k && range(s, z, cell) <= r && z.size > s.size).sort((p, z) => p.size - z.size)[0]; if (!it) return; it.size = round(it.size - s.size); grabs++; (ev.tear ??= []).push({ id: it.id, x: it.x, y: it.y, size: it.size, v: s.size }); bulge(s.size, 'grab', { ...it, k: undefined }); } },
          coil: () => s.path.slice(1, s.body.length + 1).filter((q, j) => j !== i && Math.max(...gap(s, q, cell)) <= 1).length,
          loop: (n) => { if (!c.limit('l', n)) return; ev.loop = true; queue.push({ v: b.v, base: b.base, src: b.src, it: b.it, at: 0 }); b.dead = true; },
          beam: () => { const [dx, dy] = DIRS[s.dir], h = s.path[0], l = []; for (let n = 1; n < (dx ? W : H); n++) { const z = to(s, h, dx * n, dy * n), it = z && at(s, z.x, z.y); if (it && !it.k && it.size <= s.size) l.push(it); } const it = l.sort((p, q) => q.size - p.size)[0]; if (it) c.grab(it); }, // くうくうの正面の列
          split: (n) => { if (b.half) return; b.v /= n; b.half = true; for (let q = 1; q < n; q++) queue.push({ v: b.v, base: b.base, src: b.src, it: b.it, at: i + 1, half: true }); ev.split = n; },
        };
        KAIJU[seg.k].work(c);
        ev.v1 = b.v; s.log.push(ev);
      }
    }
    if (!b.dead) { const v = fine(b.v * full); s.size = fine(s.size + v); total += v; s.log.push({ e: 'gain', b: b.id, v, size: s.size }); }
  }
  s.stats.grabs += grabs; s.stats.best = Math.max(s.stats.best, total / S0); s.stats.bestChain = Math.max(s.stats.bestChain, work); // 連鎖は、働いた節の数
  s.log.push({ e: 'sum', total, count: work, lumps: count, full });
}

// 動く物は、1歩ごとに決まった向きへ。ふさがっていたら向きを変える。落ちてくる物は、前の番から場所が見えている（s.next）
function roam(s) {
  const A = areaOf(s), on = (x, y) => !inside(x, y) || at(s, x, y) || s.path.some((p) => p.x === x && p.y === y);
  for (const it of s.items) {
    if (!it.mv) continue;
    const from = { x: it.x, y: it.y };
    if (Array.isArray(it.mv)) {
      if (s.turn % it.mv[2]) continue;
      let [dx, dy] = it.mv;
      let z = to(s, it, dx, dy);
      if (!z || on(z.x, z.y)) { it.mv = [-dx, -dy, it.mv[2]]; [dx, dy] = it.mv; z = to(s, it, dx, dy); if (!z || on(z.x, z.y)) continue; }
      it.x = z.x; it.y = z.y;
    } else {
      const q = s.turn % 2 ? null : drift(s, it);
      if (!q) continue; it.x = q.x; it.y = q.y;
    }
    s.log.push({ e: 'move', id: it.id, from, to: { x: it.x, y: it.y } });
  }
  if (!A.drop) return;
  if (s.next && s.turn % A.drop.every === 0) {
    for (const n of s.next) if (!on(n.x, n.y)) { const it = { id: s.nid++, ...n }; s.items.push(it); s.log.push({ e: 'drop', it }); }
    s.next = null;
  }
  if (!s.next) s.next = plan(s);
}
// 自分で動く怪獣（にげる・寄って来る）が、今の体から見て次に動くマス。4マス以内に来ると、2歩に1回動く。動かないなら null
export function drift(s, it) {
  const h = s.path[0], d0 = range(s, it, h); if (d0 > 4 || typeof it.mv !== 'string') return null;
  const w = it.mv === 'flee' ? 1 : -1, on = (q) => at(s, q.x, q.y) || s.path.some((p) => p.x === q.x && p.y === q.y);
  return Object.values(DIRS).map(([dx, dy]) => to(s, it, dx, dy)).filter((z) => z && !on(z) && w * (range(s, z, h) - d0) > 0)[0] ?? null;
}
// つぎに落ちてくる物。種から決め、今の体重に合わせる
function plan(s) {
  const { n, t, up, row } = areaOf(s).drop, A = areaOf(s), out = [];
  for (let i = 0; i < n; i++) {
    let r; [r, s.seed] = rand(s.seed); const x = Math.floor(r * W); [r, s.seed] = rand(s.seed);
    const y = row === 'shore' ? H - 1 : Math.floor(r * H); [r, s.seed] = rand(s.seed);
    const f = A.foods[Math.min(A.foods.length - 1, t + Math.floor(r * up) + Math.floor(s.turn / 8))];
    if (!out.some((q) => q.x === x && q.y === y)) out.push({ x, y, t: f[0], size: round(f[2]) });
  }
  return out;
}

function tail(s) {
  if (!canTail(s)) return s;
  const q = clone(s), z = q.body[q.body.length - 1];
  const back = z.k === 'lizard' && !z.used; // とかげは、場所ごとに1回だけ、また生える
  if (back) z.used = true; else if (z.lv > 1) z.lv--; else { q.body.pop(); q.path.length = q.body.length + 1; }
  q.steps += EXTRA; q.stats.tails++; q.log = [{ e: 'tail', k: z.k, back }];
  return q;
}
function gulp(s) {
  if (!canGulp(s)) return s;
  const last = s.stage === TIERS.length - 1;
  return { ...s, phase: last ? 'end' : 'camp', carry: Math.min(6, s.steps), log: [{ e: 'gulp', area: s.area }] };
}
export const nextAreas = (s) => (s.phase === 'camp' ? TIERS[s.stage + 1] : []);
function go(s, area) {
  if (!nextAreas(s).includes(area)) return s;
  return enter({ ...s, stage: s.stage + 1, begin: undefined, body: s.body.map((b) => ({ ...b, n: 0, used: undefined })) }, area);
}
function order(s, idx) {
  if (s.phase !== 'camp' || idx.length !== s.body.length || new Set(idx).size !== idx.length || idx.some((i) => !s.body[i])) return s;
  return { ...s, body: idx.map((i) => s.body[i]), log: [] };
}

// 今やること。画面の速報の帯に出す
export function nextTask(s) {
  const A = areaOf(s), last = s.stage === TIERS.length - 1, what = last ? '月' : A.name;
  if (s.phase === 'camp') return { id: 'camp', text: '次に食べに行く場所をえらぶ。節は、引っぱって並べかえられる' };
  if (canGulp(s)) return s.steps > 0 && last ? { id: 'more', text: '月をまるのみできる！ まだ食べて、もっと重くなってもいい' } : { id: 'gulp', text: `${what}を まるごと まるのみできる！${last || !s.steps ? '' : s.steps > 6 ? ` のこり${s.steps}歩のうち 6歩まで、次の場所へ` : ` のこりの${s.steps}歩は、次の場所へ`}` };
  if (s.steps <= 0) return { id: 'stop', text: '月がしずんだ' };
  if (isStuck(s)) return { id: 'stuck', text: 'まわりが重い物ばかりで、動けない' };
  if (!s.stage && !s.turn) return { id: 'first', text: 'どんどん食べて、あの月をまるのみしよう。となりのマスを押すと、1歩すすむ' };
  if (!s.body.length) return { id: 'kaiju', text: '輪の光る怪獣を食べると、体の節になって生える' };
  if (!s.stage && s.stats.grabs === 0) return { id: 'work', text: '何か食べると、それが節を順に通って、節が働く' };
  return { id: 'eat', text: `${what}をまるのみするには、あと`, need: A.goal - s.size };
}
