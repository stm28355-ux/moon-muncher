// 中身の表：場所・食べ物・怪獣。重さは全部グラム。数はここに1回だけ書き、画面・図鑑・テストはここから作る。
export const KG = 1e3, T = 1e6, MAN = 1e10, OKU = 1e14, CHO = 1e18, KEI = 1e22; // トン・万トン・億トン・兆トン・京トン

// 場所。start：入った時の重さ、goal：場所ごとの重さ（自分がこれより重くなると、場所ごとまるのみ）、steps：歩ける数
// foods：[絵の鍵, 名前, およその重さ]。軽い順。数は layout が、はしごの形に置く
export const AREAS = {
  pot: { name: '植木ばち', tier: 0, start: 10, goal: 8 * KG, steps: 31, n: 34, kaiju: ['frog', 'bee', 'snail', 'pill'],
    foods: [['seed', 'たね', 5], ['cherry', 'さくらんぼ', 10], ['ichigo', 'いちご', 28], ['mush', 'きのこ', 80], ['potato', 'じゃがいも', 220], ['tulip', '花', 600], ['can', 'じょうろ', 1800]] },
  yard: { kmove: ['flee', '', ''], name: 'にわ', tier: 1, start: 8 * KG, goal: 300 * T, steps: 29, n: 38, kaiju: ['rabbit', 'mole', 'hedgehog'],
    foods: [['ball', 'ボール', 4 * KG], ['gnome', '石のこびと', 12 * KG], ['bike', '自転車', 40 * KG], ['bench', 'ベンチ', 150 * KG], ['car', '車', 1.2 * T], ['tree', '木', 9 * T], ['house', '家', 60 * T]] },
  sand: { drop: { every: 4, n: 3, t: 0, up: 3, row: 'shore' }, name: '砂はま', tier: 1, start: 8 * KG, goal: 300 * T, steps: 26, n: 38, kaiju: ['crab', 'puffer', 'octopus'],
    foods: [['shell', '大きな貝', 4 * KG], ['melon', 'すいか', 11 * KG], ['parasol', 'パラソル', 35 * KG], ['boat', 'ボート', 200 * KG], ['palm', 'やしの木', 1.5 * T], ['yacht', 'ヨット', 10 * T], ['light', '灯台', 70 * T]] },
  town: { move: { train: [1, 0, 1] }, kmove: ['flee', '', ''], name: 'まち', tier: 2, start: 300 * T, goal: 5000 * MAN, steps: 22, n: 38, kaiju: ['bat', 'elephant', 'snake'],
    foods: [['train', '電車', 150 * T], ['shop', '商店', 500 * T], ['tower', '鉄塔', 3500 * T], ['bill', 'ビル', 2.5 * MAN], ['bridge', '橋', 15 * MAN], ['stadium', '球場', 90 * MAN], ['dam', 'ダム', 700 * MAN]] },
  port: { move: { tug: [0, 1, 1], tanker: [1, 0, 2], liner: [-1, 0, 2] }, name: 'みなと', tier: 2, start: 300 * T, goal: 5000 * MAN, steps: 20, n: 38, kaiju: ['goat', 'bear', 'parrot'],
    foods: [['tug', '小さな船', 150 * T], ['crane', 'クレーン', 700 * T], ['tank', 'タンク', 4000 * T], ['liner', '客船', 3 * MAN], ['tanker', 'タンカー', 25 * MAN], ['wharf', '倉庫の島', 120 * MAN], ['airport', '海の空港', 800 * MAN]] },
  mount: { mouth: true, move: { cloud: [1, 0, 1] }, kmove: ['flee', 'come', ''], name: '山なみ', tier: 3, start: 5000 * MAN, goal: 50 * CHO, steps: 15, n: 46, kaiju: ['peacock', 'eagle', 'turtle'],
    foods: [['rock', '大岩', 2500 * MAN], ['hill', '丘', 1.2 * OKU], ['forest', '森', 7 * OKU], ['lake', '湖', 50 * OKU], ['cloud', '雷雲', 400 * OKU], ['peak', '雪の山', 3000 * OKU], ['fuji', '富士山', 2 * CHO]] },
  isle: { mouth: true, drop: { every: 3, n: 2, t: 1, up: 4, row: 'any' }, kmove: ['', 'come', ''], name: '火の島', tier: 3, start: 5000 * MAN, goal: 50 * CHO, steps: 12, n: 46, kaiju: ['phoenix', 'dragon', 'lizard'],
    foods: [['reef', 'さんご礁', 2500 * MAN], ['berg', '氷山', 1.5 * OKU], ['geyser', '温泉の谷', 8 * OKU], ['islet', '小島', 60 * OKU], ['typhoon', '台風', 500 * OKU], ['volcano', '火山', 3500 * OKU], ['bigisle', '大きな島', 2.5 * CHO]] },
  space: { mouth: true, move: { comet: [1, 1, 1], aster: [-1, 0, 1], ice: [0, 1, 1] }, kmove: ['flee', 'come', ''], wrap: true, name: '宇宙', tier: 4, start: 50 * CHO, goal: 7350 * KEI, steps: 8, n: 46, kaiju: ['alien', 'jelly'],
    foods: [['comet', 'すい星', 25 * CHO], ['aster', '小惑星', 200 * CHO], ['potato2', 'いびつな星', 2500 * CHO], ['ring', '輪の星', 4 * KEI], ['ice', '氷の星', 40 * KEI], ['ceres', 'ケレス', 94 * KEI], ['pluto', '冥王星', 1300 * KEI]],
    far: [['mercury', '水星', 3.3e4 * KEI], ['mars', '火星', 6.4e4 * KEI], ['earth', '地球', 6e5 * KEI], ['neptune', '海王星', 1e7 * KEI], ['jupiter', '木星', 1.9e8 * KEI], ['sun', '太陽', 2e11 * KEI]] },
};
export const TIERS = [['pot'], ['yard', 'sand'], ['town', 'port'], ['mount', 'isle'], ['space']];

// 怪獣。name は呼び名、of はもとの生き物、group は役目（つまむ・ふやす・つなぐ）。
// say(n)：節の働き（1文。n は節の育ち。同じ怪獣をもう1匹食べると1つ育つ）
// work(c)：通る物が節を通った時の働き。c は game.js が渡す（c.n が育ち）
const x = (v) => '×' + (Math.round(v * 100) / 100).toFixed(1);
const p = (v) => Math.round(v * 1000) / 10 + '%';
// 「ふやす」のうち、足し算の節。もとの重さ（食べた物・つまんだ物の重さ）に掛ける。体重に掛けると、後半は何を食べても同じ数だけふえた（0.2.0）
export const ADD = { bee: 0.6, octopus: 0.5, snake: 0.35, turtle: 0.06 };
export const KAIJU = {
  frog: { name: 'カエラ', of: 'かえる', group: 'つまむ', say: (n) => `節から${n + 1}マス以内の、食べられる一番重い物を${n}つ、舌でつまむ`, work: (c) => { for (let i = 0; i < c.n; i++) { const it = c.near(c.n + 1)[0]; if (it) c.grab(it); } } },
  bee: { name: 'ミツバドン', of: 'はち', group: 'ふやす', say: (n) => `通る物に、食べた物の重さの${p(ADD.bee * n)}を足す`, work: (c) => c.add(ADD.bee * c.n) },
  snail: { name: 'マイマイン', of: 'かたつむり', group: 'ふやす', say: (n) => `通る物を ${x(1 + 0.5 * n)} にする`, work: (c) => c.mul(1 + 0.5 * c.n) },
  pill: { name: 'ダンゴロン', of: 'だんごむし', group: 'つまむ', say: (n) => `食べた物と同じ物を、盤のどこからでも${n + 1}つ転がして、まきこむ`, work: (c) => { for (const it of c.same().slice(0, c.n + 1)) c.absorb(it); } },
  rabbit: { name: 'ウサドン', of: 'うさぎ', group: 'つなぐ', say: (n) => `すぐ後ろの節を、あと${n + 1}回はたらかせる`, work: (c) => c.again(c.n + 1) },
  mole: { name: 'モグラス', of: 'もぐら', group: 'つまむ', say: (n) => `となりの空きマスに、体重の25%のいもを${n}つ掘り出す`, work: (c) => { for (let i = 0; i < c.n; i++) c.dig(0.25); } },
  hedgehog: { name: 'ハリゴン', of: 'はりねずみ', group: 'つまむ', say: (n) => `節から2マス以内の、体重の半分より軽い物を${n + 2}つまで、つまむ`, work: (c) => { for (const it of c.near(2).filter((q) => q.size <= c.S() / 2).slice(0, c.n + 2)) c.grab(it); } },
  crab: { name: 'カニバサ', of: 'かに', group: 'つまむ', say: (n) => `節から3マス以内の、重すぎて食べられない物から、体重と同じ重さを1歩に${n}回ちぎり取る`, work: (c) => c.tear(3, c.n) },
  puffer: { name: 'フグドン', of: 'ふぐ', group: 'ふやす', say: (n) => `3回に1回、通る物を ${x(1 + 2 * n)} にする`, work: (c) => c.every(3, 1 + 2 * c.n) },
  octopus: { name: 'タコラス', of: 'たこ', group: 'ふやす', say: (n) => `この1歩でつまんだ数 × 食べた物の重さの${p(ADD.octopus * n)}を足す`, work: (c) => c.add(ADD.octopus * c.n * c.grabs()) },
  goat: { name: 'ヤギロック', of: 'やぎ', group: 'ふやす', say: (n) => `同じ向きに続けて歩いた歩数 × ${p(0.2 * n)} ふやす（4歩まで）`, work: (c) => c.mul(1 + 0.2 * c.n * Math.min(4, c.straight())) },
  bear: { name: 'クマゴロン', of: 'くま', group: 'ふやす', say: (n) => `口で食べた物だけ、${x(1 + n)} にする`, work: (c) => c.when(c.b.src === 'mouth', 1 + c.n) },
  parrot: { name: 'オウムラ', of: 'おうむ', group: 'つなぐ', say: (n) => `すぐ前の節のまねを${n}回する`, work: (c) => { for (let i = 0; i < c.n; i++) c.mimic(); } },
  bat: { name: 'コウモリガ', of: 'こうもり', group: 'ふやす', say: (n) => `つまんだ物だけ、${x(1 + 0.8 * n)} にする`, work: (c) => c.when(c.b.src !== 'mouth', 1 + 0.8 * c.n) },
  elephant: { name: 'ゾウガロス', of: 'ぞう', group: 'ふやす', say: (n) => `体重の半分より重い物だけ、${x(1 + 1.2 * n)} にする`, work: (c) => c.when(c.b.base >= c.S0() / 2, 1 + 1.2 * c.n) },
  snake: { name: 'ニョロガ', of: 'へび', group: 'ふやす', say: (n) => `まわり8マスに集まった節の数 × 食べた物の重さの${p(ADD.snake * n)}を足す`, work: (c) => c.add(ADD.snake * c.n * c.coil()) },
  peacock: { name: 'クジャーク', of: 'くじゃく', group: 'ふやす', say: (n) => `節の数 × ${p(0.12 * n)} ふやす`, work: (c) => c.mul(1 + 0.12 * c.n * c.len()) },
  eagle: { name: 'ワシゴン', of: 'わし', group: 'つまむ', say: (n) => `上下左右をまっすぐ見て、一番近い物を1つずつつまむ（1歩に${n}回）`, work: (c) => { if (c.limit('e', c.n)) for (const it of c.lines()) c.grab(it); } },
  turtle: { name: 'カメドス', of: 'かめ', group: 'ふやす', say: (n) => `残りの歩数 × 食べた物の重さの${p(ADD.turtle * n)}を足す`, work: (c) => c.add(ADD.turtle * c.n * c.left()) },
  phoenix: { name: 'ホウオウガ', of: 'ひのとり', group: 'つなぐ', say: (n) => `通る物を ${x(1 + 0.5 * n)} にし、同じ食べ物を節のとなりに出す（1歩に2回）`, work: (c) => { c.mul(1 + 0.5 * c.n); if (c.limit('p', 2)) c.reborn(1); } },
  dragon: { name: 'リュウオン', of: 'りゅう', group: 'つなぐ', say: (n) => `通る物を、先頭の節へもどす（1歩に${n}回）`, work: (c) => c.loop(c.n) },
  lizard: { name: 'トカゲラ', of: 'とかげ', group: 'ふやす', say: (n) => `通る物を ${x(1 + 0.35 * n)} にする。場所ごとに1回、かじっても、また生える`, work: (c) => c.mul(1 + 0.35 * c.n) },
  alien: { name: 'ピポラ', of: 'うちゅうじん', group: 'つまむ', say: (n) => `くうくうが進んだ向きの、まっすぐ先にある食べられる物を、重い順に${n + 1}つ吸いよせる`, work: (c) => { if (c.limit('b', 1)) for (let i = 0; i <= c.n; i++) c.beam(); } },
  jelly: { name: 'クラゲス', of: 'くらげ', group: 'つなぐ', say: (n) => `通る物を${n + 1}つに分ける。後ろの節が、その数だけ働く`, work: (c) => c.split(c.n + 1) },
};
// 怪獣が盤に出る時の重さ（場所のはしごの、下から何割の所か。0＝start の半分、1＝一番重い食べ物）
export const KAT = [0.02, 0.14, 0.27, 0.42, 0.57, 0.72];
// 節の上に出す短い印（図と一緒に見る）
const TAGS = { frog: (n) => `つまむ ${n}`, bee: (n) => `＋${p(ADD.bee * n)}`, snail: (n) => x(1 + 0.5 * n), pill: (n) => `同じ物 ${n + 1}`, rabbit: (n) => `後ろ もう${n + 1}回`, mole: (n) => `いも ${n}`, hedgehog: (n) => `つまむ ${n + 2}`,
  crab: (n) => `ちぎる ${n}`, puffer: (n) => `3回め ${x(1 + 2 * n)}`, octopus: (n) => `つまむほど ＋${p(ADD.octopus * n)}`, goat: (n) => `まっすぐ ${x(1 + 0.8 * n)}`, bear: (n) => `口なら ${x(1 + n)}`, parrot: () => '前の まね',
  bat: (n) => `つまめば ${x(1 + 0.8 * n)}`, elephant: (n) => `重い物 ${x(1 + 1.2 * n)}`, snake: (n) => `とぐろ ＋${p(ADD.snake * n)}`, peacock: (n) => `節の数 ＋${p(0.12 * n)}`, eagle: () => 'まっすぐ つまむ', turtle: (n) => `残り歩数 ＋${p(ADD.turtle * n)}`,
  phoenix: (n) => `${x(1 + 0.5 * n)} もう1つ出す`, dragon: () => '先頭へ もどす', lizard: (n) => x(1 + 0.35 * n), alien: (n) => `正面から ${n + 1}`, jelly: (n) => `${n + 1}つに わける` };
export const tagOf = (k, n = 1) => TAGS[k](n);
// 出る場所。ほかの場所にも、たまにまぎれこむ（game.js の cast）
export const areasOf = (k) => Object.entries(AREAS).filter(([, a]) => a.kaiju.includes(k)).map(([id]) => id);
