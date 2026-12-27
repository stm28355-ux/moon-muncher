// 画面の採点（手順34、game-ui の U2〜U7）で測る物の一覧。測るのは npm run ui。結果は docs/plan.md の「画面の採点」に書かれる。
// 場所の書き方：CSS のセレクタ、または canvas の中の物は '@名前'（src/ui/main.js の window.__spots が返す）。
export const SAMPLE = false;
// よくやる操作（回数はボットの1回分）
export const OPS = [
  { name: '1歩すすむ', scene: 'play', times: 80, steps: ['@となり'], look: ['@となりの札'] },
  { name: '1歩もどす', scene: 'play', times: 15, steps: ['#undo'], look: ['#news p'] },
  { name: '節を入れかえる', scene: 'camp', times: 6, steps: [{ from: '@節1', to: '@節2' }], look: ['@節1の印'] },
  { name: 'まるのみする', scene: 'ready', times: 5, steps: ['#gulp'], look: ['#gulp span'] },
  { name: '次の場所をえらぶ', scene: 'camp', times: 4, steps: ['.cart'], look: ['.cart .who'] },
  { name: 'しっぽをかじる', scene: 'cut', times: 4, steps: ['#cut [data-act=tail]'], look: ['#cut [data-act=tail] small'] },
];
export const STATE = [
  { name: '体重', scene: 'play', at: '#wt b' }, { name: '残りの歩数', scene: 'play', at: '@月' }, { name: '節の並び', scene: 'play', at: '@節1' },
  { name: 'まるのみできる重さ', scene: 'play', at: '#gulp span' }, { name: '今やること', scene: 'play', at: '#news p' }, { name: '節の働き', scene: 'camp', at: '@節1の印' },
];
export const DRAG = [{ name: '節を入れかえる', scene: 'camp', from: '@節1', to: '@節2' }];
export const spots = () => window.__spots();
