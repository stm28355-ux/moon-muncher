// 数字と補足の書き方は、ここの関数だけで作る（手順10）。画面で直に書かない。
// 倍率は小数1けた（×1.0）、払う物は −、増える物は ＋。名前は単独、補足は説明の後ろ。

export const num = (n) => Math.round(n).toLocaleString('ja-JP');
export const mult = (x) => `×${x.toFixed(1)}`;
export const gain = (n) => `＋${num(n)}`;
export const cost = (n) => `−${num(n)}`;
export const signed = (n) => (n < 0 ? cost(-n) : gain(n));
export const pct = (x) => `${Math.round(x * 100)}%`;
// 幅：同じなら1つだけ（＋8〜＋8 にしない）
export const range = (lo, hi, f = gain) => (lo === hi ? f(lo) : `${f(lo)}〜${f(hi)}`);

// 時間：45秒 / 4分05秒 / 1時間23分
export function time(sec) {
  const s = Math.max(0, Math.floor(sec));
  if (s < 60) return `${s}秒`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h}時間${m}分`;
  return `${m}分${String(s % 60).padStart(2, '0')}秒`;
}

// 名前と説明：「名前：説明」。補足は説明の後ろに「。補足」で（名前の隣にかっこで付けない）
export const line = (name, desc, note = '') => `${name}：${desc}${note ? `。${note}` : ''}`;

// 大きい数：1万からは「○.○万」。小数1けたより下は切り捨てる（四捨五入だと、目当てにとどいていない数が、とどいた数と同じ字になる）
export const man = (n) => (n < 10000 ? Math.floor(n).toLocaleString('ja-JP') : `${(Math.floor(n / 1000) / 10).toLocaleString('ja-JP')}万`);
// 体重：g → kg → t → 万t → 億t → 兆t → 京t → 垓t → 秭t → 穣t …。いつも4けたまで。3けたで切り捨て（目当てにとどいていない数が、とどいた数と同じ字にならない）
const UNITS = [[1e74, '無量大数t'], [1e70, '不可思議t'], [1e66, '那由他t'], [1e62, '阿僧祇t'], [1e58, '恒河沙t'], [1e54, '極t'], [1e50, '載t'], [1e46, '正t'], [1e42, '澗t'], [1e38, '溝t'], [1e34, '穣t'], [1e30, '秭t'], [1e26, '垓t'], [1e22, '京t'], [1e18, '兆t'], [1e14, '億t'], [1e10, '万t'], [1e6, 't'], [1e3, 'kg'], [1, 'g']];
export function weight(g) {
  const [u, name] = UNITS.find(([v]) => g >= v * 0.99999) ?? [1, 'g']; const v = g / u + 1e-9;
  const s = v >= 100 || u === 1 ? Math.floor(v) : Math.floor(v * 10) / 10;
  if (s >= 1e4) return `9,999${name}以上`;
  return `${s.toLocaleString('ja-JP')}${name}`;
}
