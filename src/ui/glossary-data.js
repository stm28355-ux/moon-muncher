// 遊び方と用語集の中身。図が先（canvas の data-fig に、本物の絵で描く。figs.js）、文は3行まで。数は心臓部の表から作る。
import { AREAS, KAIJU, TIERS } from '../core/kinds.js';
import { EXTRA } from '../core/game.js';
import { weight } from './format.js';

const fig = (name) => () => `<canvas data-fig="${name}" width="1120" height="488"></canvas>`;
const group = (g) => Object.values(KAIJU).filter((k) => k.group === g).length;
export const GLOSSARY = [
  { cat: '遊び方', items: [
    { id: 'cycle', name: 'ひとまわり', fig: fig('cycle'), text: ['自分より軽い物は、口で食べられる。食べた分だけ重くなる。', '重くなると、今いる場所ごと、まるのみできる。', `${TIERS.length}つの場所を通って、最後に月をまるのみしよう。`] },
    { id: 'walk', name: '歩く', fig: fig('walk'), text: ['となりのマスを押すと、1歩すすむ。矢印キーと WASD でも歩ける。', '黄色い矢印の先には、食べられる物がある。札は、食べた時にふえる重さ。', '自分の体の上は、ふんで歩ける。'] },
    { id: 'moon', name: '月と残りの歩数', fig: fig('moon'), text: ['歩くと、月が1歩ぶんしずむ。月の上の数が、残りの歩数。', '月がしずんだら、もう歩けない。', 'あまった歩数は、6歩まで次の場所へ持っていける。'] },
  ] },
  { cat: '体', items: [
    { id: 'seg', name: '節', fig: fig('seg'), text: ['輪の光る怪獣を口で食べると、体の後ろに、節になって生える。', '食べた物は、前の節から順に体を通る。通るたびに節が働く。', '同じ怪獣をもう1匹食べると、その節が育って、働きが強くなる。'] },
    { id: 'grab', name: 'つまむ', fig: fig('grab'), text: ['節が、口を使わずに、そばの物を取る。', 'つまんだ物も、つまんだ節の後ろを通る。だから、つまむ節は前にあると得。', '「2マス以内」は、その節から数える。節は、怪獣はつままない。'] },
    { id: 'order', name: 'ならべかえ', fig: fig('order'), text: ['場所をまるのみした後、節を引っぱって並べかえられる。', `つまむ怪獣は${group('つまむ')}種、ふやす怪獣は${group('ふやす')}種、つなぐ怪獣は${group('つなぐ')}種。`, '前でつまんで、後ろでふやすのが、はじめの一歩。'] },
    { id: 'tail', name: 'しっぽをかじる', fig: fig('tail'), text: [`月がしずんだ時、一番後ろの節を1つ失って、${EXTRA}歩ふやせる。`, '育った節は、1つ分だけ小さくなる。'] },
  ] },
  { cat: '場所', items: [
    { id: 'gulp', name: 'まるのみ', fig: fig('gulp'), text: ['場所より重くなると、その場所ごと、まるのみできる。', `植木ばちは ${weight(AREAS.pot.goal)}、まちは ${weight(AREAS.town.goal)}、月は ${weight(AREAS.space.goal)}。`, '早くまるのみするほど、歩数があまる。'] },
    { id: 'drop', name: '落ちてくる物', fig: fig('drop'), text: ['砂はまと火の島では、白い輪の所に、次に物が落ちてくる。', '動く物には、向きの矢印が付いている。', '宇宙では、はしから反対のはしへ抜けられる。'] },
    { id: 'mouth', name: '大きな口', fig: fig('mouth'), text: ['山なみ・火の島・宇宙では、進んだ先の両どなりの食べ物も、いっぺんに食べる。', 'いっぺんに2つ食べると、その1歩でふえる重さが全部2倍。3つなら3倍。', '怪獣を食べられるのは、正面だけ。'] },
    { id: 'unit', name: '重さ', fig: fig('unit'), text: ['1000g で 1kg、1000kg で 1t。', 'その先は、1万t・1億t・1兆t・1京t と、1万倍ごとに変わる。'] },
  ] },
];
