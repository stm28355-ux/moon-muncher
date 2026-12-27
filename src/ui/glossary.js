// 遊び方と用語集・怪獣図鑑。どこからでも開けて、閉じると元の画面。押しても一覧は作り直さず、印を付け替えるだけ。
import { AREAS, KAIJU, areasOf, tagOf } from '../core/kinds.js';
import { GLOSSARY } from './glossary-data.js';
import { openDialog } from './dialog.js';
import { paint } from './figs.js';
import { ROLE } from './letters.js';

export const items = () => GLOSSARY.flatMap((g) => g.items);
export function openGlossary(first = 'cycle', onClose) {
  return openDialog({ title: '遊び方', kind: 'glossary', onClose, body: (root) => {
    root.innerHTML = `<div class="gl"><nav>${items().map((it) => `<button data-act="gl:${it.id}" data-gl="${it.id}">${it.name}</button>`).join('')}</nav><div data-gl-view></div></div>`;
    const view = root.querySelector('[data-gl-view]');
    const show = (id) => {
      const it = items().find((x) => x.id === id) ?? items()[0];
      view.innerHTML = `${it.fig()}<h3>${it.name}</h3>${it.text.map((t) => `<p>${t}</p>`).join('')}`; paint(view);
      for (const b of root.querySelectorAll('[data-gl]')) b.toggleAttribute('aria-current', b.dataset.gl === it.id);
    };
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-gl]'); if (b) show(b.dataset.gl); }); show(first);
  } });
}
const HINT = { つまむ: '口を使わずに、物を取る', ふやす: 'ふくらみを重くする', つなぐ: 'ほかの節を、もう一度働かせる' };
export function openZukan(seen, first) {
  return openDialog({ title: `怪獣図鑑　${seen.length} / ${Object.keys(KAIJU).length}`, kind: 'zukan', body: (root) => {
    root.innerHTML = `<div class="zk"><div class="all">${Object.keys(HINT).map((g) => `<h3><b style="background:${ROLE[g]}">${g}</b>${HINT[g]}</h3><div class="set">${Object.entries(KAIJU).filter(([, k]) => k.group === g).map(([id, k]) => `<button data-act="zk:${id}" data-zk="${id}" class="${seen.includes(id) ? 'got' : ''}" aria-label="${k.name}" title="${k.name}"><canvas data-art="@${id}"></canvas></button>`).join('')}</div>`).join('')}</div><div class="one"></div></div>`;
    const one = root.querySelector('.one');
    const show = (id) => {
      const k = KAIJU[id];
      one.innerHTML = `<div class="pair"><canvas data-art="@${id}"></canvas><canvas data-art="#${id}"></canvas></div><h3>${k.name}</h3><p><em style="background:${ROLE[k.group]}">${tagOf(id)}</em></p><p>${k.say(1)}。</p><p>育つと：${k.say(2)}。</p><p>いる場所：${areasOf(id).map((a) => AREAS[a].name).join('・')}</p>${seen.includes(id) ? '' : '<p>まだ節にしたことがない。</p>'}`;
      paint(one); for (const b of root.querySelectorAll('[data-zk]')) b.toggleAttribute('aria-current', b.dataset.zk === id);
    };
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-zk]'); if (b) show(b.dataset.zk); });
    requestAnimationFrame(() => paint(root.querySelector('.all'))); show(first ?? seen.at(-1) ?? 'frog');
  } });
}
