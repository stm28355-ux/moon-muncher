import test from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARY } from '../src/ui/glossary-data.js';
import { KAIJU } from '../src/core/kinds.js';

const items = GLOSSARY.flatMap((g) => g.items);

test('用語集の項目は、図があり、説明は3行まで', () => {
  for (const it of items) {
    assert.match(it.fig(), /<(svg|img|canvas)/, it.name);
    assert.ok(it.text.length >= 1 && it.text.length <= 3, it.name);
  }
});

test('先頭は遊びのひとまわり', () => {
  assert.equal(items[0].id, 'cycle');
});

test('画面に出る言葉は、用語集にある', () => {
  for (const n of ['節', 'つまむ', 'まるのみ', 'しっぽをかじる', 'ならべかえ']) assert.ok(items.some((it) => it.name === n), n);
  for (const k of Object.values(KAIJU)) assert.ok(k.say(1).length <= 46, `${k.name}：説明が長い（${k.say(1).length}字）`);
});
