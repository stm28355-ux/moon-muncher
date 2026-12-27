// 押して通す確かめ（手順13）。本物のブラウザ（画面なし）で、始める道・閉じる道を押して通し、エラーがないかを見る。
// 6つの組に分け、保存を分けた別々のタブで同時に走らせる（1組ずつだと16秒、同時だと約5秒）。node tools/check.mjs（合わない所があれば終わりの番号が 1）
import { launch, attach, sleep } from './cdp.mjs';
import { serve } from './serve.mjs';
import { read } from './replay.mjs';

const server = await serve();
const conn = await launch();
const errors = [];
const bad = [];
const out = [];
const ok = (name, v) => { out.push(`${v ? '○' : '×'} ${name}`); if (!v) bad.push(name); };
const GROUPS = {
  始める: async ({ p, open, click, has, st, key, mouse, spot, calm }) => {
    await open('?test=start');
    await click('[data-act=start]'); await calm();
    ok('撮影開始で、植木ばちから始まる', (await p.evaluate('document.body.dataset.screen')) === 'field' && (await st('s.area')) === 'pot');
    const q = await spot('となり'); await mouse('mousePressed', q.x, q.y); await mouse('mouseReleased', q.x, q.y); await calm();
    ok('となりのマスを押すと、1歩すすむ', (await st('s.turn')) === 1);
    for (const k of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { await key(k); await calm(); }
    const n = await st('s.moves.length'); ok(`矢印キーで歩ける（${n}歩）`, n >= 3);
    await click('#undo'); ok('1歩もどす', (await st('s.moves.length')) === n - 1);
    await key('z', 'KeyZ', 90); ok('Z でももどる', (await st('s.moves.length')) === n - 2);
    await p.evaluate('localStorage.getItem("moon-muncher-test")'); const size = await st('s.size');
    await open('?test'); ok('読み込み直すと「つづきから」がある', await has('[data-act=continue]')); await click('[data-act=continue]'); ok('続きは同じ体重', (await st('s.size')) === size);
    await click('[data-act=settings]'); await click('[data-act=title]'); ok('ポスターへ戻れる', (await p.evaluate('document.body.dataset.screen')) === 'title' && !(await has('.dlg')));
    await click('[data-act=start]'); ok('途中の回があると、「新しく始める」は1回では効かない', (await st('s.size')) === size); await click('[data-act=start]'); await calm(); ok('2回目で新しく始まる', (await st('s.size')) === 10 && (await st('s.turn')) === 0);
  },
  窓: async ({ p, open, click, has, st, key, mouse, spot, calm }) => {
    await open('?test=play');
    await click('[data-act=help]'); await click('[data-gl=grab]'); ok('遊び方で選べる', (await p.evaluate('document.querySelector("[data-gl-view] h3").textContent')) === 'つまむ');
    await p.evaluate('document.querySelector(".dlg-back").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))'); ok('窓の外で閉じる', !(await has('.dlg')));
    await click('[data-act=zukan]'); await click('[data-zk=bear]'); ok('図鑑で、まだ会っていない怪獣の働きが読める', (await p.evaluate('document.querySelector(".zk .one").textContent')).includes('口で食べた')); await key('Escape', 'Escape', 27); ok('Esc で閉じる', !(await has('.dlg')));
  },
  まるのみ: async ({ p, open, click, has, st, key, mouse, spot, calm }) => {
    await open('?test=ready'); await key(' ', 'Space', 32); await calm(); ok('Space でまるのみ → 場所えらび', (await p.evaluate('document.body.dataset.screen')) === 'camp');
    const a = await spot('節1'), b = await spot('節2'), was = await st('s.body.map((q) => q.k).join()'); await mouse('mousePressed', a.x, a.y); for (let i = 1; i <= 6; i++) await mouse('mouseMoved', a.x + ((b.x - a.x) * i) / 6, a.y); await mouse('mouseReleased', b.x, b.y); await sleep(250);
    ok('節を引っぱって入れかえる', (await st('s.body.map((q) => q.k).join()')) !== was);
    const tip = async () => p.evaluate('document.querySelector("#tip").textContent'); const t0 = await tip(); await mouse('mousePressed', a.x, a.y); await mouse('mouseReleased', a.x, a.y); ok('節を押すと、働きが出る', (await tip()) !== t0);
    const was2 = await st('s.body.map((q) => q.k).join()'); for (const k of ['ArrowDown', 'ArrowDown']) await key(k); const on1 = await p.evaluate('document.querySelector("[data-pick]")?.dataset.act ?? ""'); await key('Enter', 'Enter', 13); await key(on1 === 'seg:0' ? 'ArrowRight' : 'ArrowLeft'); await key('Enter', 'Enter', 13); await sleep(200); ok(`キーだけで節を入れかえる（${on1}）`, on1.startsWith('seg:') && (await st('s.body.map((q) => q.k).join()')) !== was2);
    await click('.cart'); await calm(); ok('場所を押すと、次の場所が始まる', (await st('s.stage')) === 2 && (await p.evaluate('document.body.dataset.screen')) === 'field');
    ok('遊んだ回を組み立て直せる', (await p.evaluate('JSON.parse(localStorage.getItem("moon-muncher-test-runs") || "[]")')).every((x) => read(x).same));
  },
  カチンコと終わり: async ({ p, open, click, has, st, key, mouse, spot, calm }) => {
    await open('?test=cut'); ok('月がしずむと、カチンコが出る', await has('#cut:not([hidden]) [data-act=tail]')); await click('[data-act=tail]'); ok('しっぽをかじると、歩数がふえる', (await st('s.steps')) === 3 && !(await has('#cut:not([hidden])')));
    await open('?test=stuck'); ok('歩数があっても動けないと、カチンコが出る', await has('#cut:not([hidden]) [data-act=retry]')); await click('#cut [data-act=retry]'); ok('とりなおすと動ける', !(await has('#cut:not([hidden])')));
    await open('?test=play'); const far = await p.evaluate('(() => { const s = __state(), h = s.path[0], it = s.items.filter((i) => Math.abs(i.x - h.x) + Math.abs(i.y - h.y) > 2)[0], q = __view.G.at(it.x, it.y); return { x: q.x, y: q.y - q.k * 0.2 }; })()'); await p.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [far] }); await p.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(250); ok('指で押した物の説明が、指をはなしても残る', (await p.evaluate('document.querySelector("#news p").textContent')).includes('食べられる') || (await p.evaluate('document.querySelector("#news p").textContent')).includes('：'));
    await open('?test=cut'); await click('#cut [data-act=retry]'); ok('とりなおすと、場所の始めへ', (await st('s.turn')) === 0 && (await st('s.steps')) > 20);
    await open('?test=moon'); await key(' ', 'Space', 32); await sleep(300); ok('月の見せ場が、始めから動く', (await st('v.zooming')) && (await p.evaluate('document.body.dataset.screen')) === 'gulp'); await calm(); ok('月をまるのみすると、終わりのポスター', (await p.evaluate('document.body.dataset.screen')) === 'end'); await click('#end [data-act=start]'); await calm(); ok('もう一本とる', (await st('s.area')) === 'pot');
    ok('まるのみした回数が残る', (await p.evaluate('JSON.parse(localStorage.getItem("moon-muncher-test-records")).wins')) >= 1);
  },
  キーとコントローラー: async ({ p, open, click, has, st, key, mouse, spot, calm }) => {
    await open('?test=first');
    const picked = () => p.evaluate('document.querySelector("[data-pick]")?.dataset.act ?? ""');
    await click('[data-act=settings]'); await key('ArrowDown'); const k1 = await picked(); await key('ArrowDown'); const k2 = await picked(); ok(`矢印キーで窓の中を選べる（${k1} → ${k2}）`, k1 && k2 && k1 !== k2);
    await p.evaluate('window.__pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }; navigator.getGamepads = () => [window.__pad]; 1');
    const press = async (i) => { await p.evaluate(`__pad.buttons[${i}].pressed = true; 1`); await sleep(120); await p.evaluate(`__pad.buttons[${i}].pressed = false; 1`); await sleep(120); };
    await sleep(400); await press(13); const k3 = await picked(); ok(`コントローラーで窓の中を選べる（${k2} → ${k3}）`, k3 && k3 !== k2); await press(1); ok('B で窓が閉じる', !(await has('.dlg')));
    const t1 = await st('s.turn'); for (const i of [15, 13, 14, 12]) { await press(i); await calm(); } ok('コントローラーの十字で歩ける', (await st('s.turn')) > t1);
  },
  消す: async ({ p, open, click, has, st, key, mouse, spot, calm }) => {
    await open('?test=yard'); await key('ArrowRight'); await calm(); const m0 = await st('s.moves.length'); await click('[data-act=settings]'); const x0 = await p.evaluate('document.querySelector(".dlg [data-act=title]").getBoundingClientRect().x'); await click('.dlg [data-act=retry2]'); ok('始めからやりなおすは、1回押しただけでは戻らない（となりも動かない）', (await st('s.moves.length')) === m0 && x0 === await p.evaluate('document.querySelector(".dlg [data-act=title]")?.getBoundingClientRect().x')); await click('.dlg [data-act=retry2]'); await calm(); ok('2回押すと、場所の始めにもどる', m0 > 0 && (await st('s.moves.length')) === 0);
    await open('?test=settings'); await p.evaluate('document.querySelector("[data-io]").value = "こわれた字"; 1'); await click('[data-act=import]'); ok('こわれた字を読み込むと、日本語で言う', (await p.evaluate('document.querySelector("[data-io]").placeholder')).startsWith('読み込めない'));
    await open('?test=settings'); await p.evaluate(`document.querySelector("[data-io]").value = JSON.stringify({ game: 'moon-muncher', ...window.__state(), items: null }); 1`); await click('[data-act=import]'); ok('中身のたりない文字列では、盤が入れかわらない', (await p.evaluate('document.querySelector("[data-io]").placeholder')).startsWith('中身がたりない'));
    await open('?test=mouth'); ok('大きな口：右へ進むと3つ', (await p.evaluate('__view.look4.r.full')) === 3); { const n = await st('s.stats.bites'); await key('ArrowRight'); await sleep(200); ok('いっぺんに3つ食べる', (await st('s.stats.bites')) >= n + 1); }
    await open('?test=start'); await click('#title [data-act=settings]'); await click('[data-act=reset]'); ok('全部消すは1回では効かない', await has('.dlg')); await click('[data-act=reset]'); ok('2回目で消えて、ポスターへ', !(await has('.dlg')) && (await p.evaluate('document.body.dataset.screen')) === 'title');
  },
};
async function hand() {
  const { browserContextId } = await conn.send('Target.createBrowserContext'); // 保存を分ける
  await conn.send('Browser.setDownloadBehavior', { behavior: 'deny', browserContextId }).catch(() => {});
  const { targetId } = await conn.send('Target.createTarget', { url: 'about:blank', browserContextId });
  const p = await attach(conn, targetId);
  await p.send('Runtime.enable');
  const open = async (q) => {
    await p.send('Page.navigate', { url: `http://localhost:${server.address().port}/${q}` });
    await sleep(100);
    for (let i = 0; i < 50 && !(await p.evaluate('window.__ready === true').catch(() => false)); i++) await sleep(100);
  };
  // 見えていない物・押せない物は、人には押せない。e.click() は隠れたボタンも押せてしまい、確かめが素通りする（Cuckoo Cipher 1.0.0）
  const click = (sel) => p.evaluate(`(() => { const e = document.querySelector('${sel}'); if (!e) throw new Error('押す物がない：${sel.replaceAll("'", '')}'); const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden' || e.disabled) throw new Error('見えていない・押せない物を押そうとした：${sel.replaceAll("'", '')}'); e.click(); })()`, { gesture: true });
  const has = (sel) => p.evaluate(`!!document.querySelector('${sel}')`);
  const st = (js) => p.evaluate(`(() => { const s = window.__state(), v = window.__view; return ${js}; })()`);
  const key = async (k, code = k, vk = 0) => { await p.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, text: k === 'Enter' ? '\r' : k.length === 1 ? k : undefined }); await p.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk }); };
  const mouse = (type, x, y) => p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const spot = (n) => p.evaluate(`window.__spots()['${n}'] ?? null`);
  const calm = async () => { for (let i = 0; i < 160 && (await st('v.busy || v.zooming')); i++) await sleep(60); };
  await p.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 657, deviceScaleFactor: 1, mobile: false });
  return { p, open, click, has, st, key, mouse, spot, calm };
}
try {
  conn.on((m) => {
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value).join(' '));
  });
  await Promise.all(Object.entries(GROUPS).map(async ([name, go]) => { try { await go(await hand()); } catch (e) { ok(`${name}：とちゅうで止まった（${e.message.split('\n')[0]}）`, false); } }));
  ok(`エラー 0（${errors.length}）`, !errors.length);
  console.log(out.join('\n'));
  if (errors.length) console.log(errors.join('\n'));
} finally { await conn.close(); server.close(); }
process.exitCode = bad.length ? 1 : 0;
