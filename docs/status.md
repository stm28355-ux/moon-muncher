# 今の状況（途中で会話が要約されても、ここから続ける）

始め：2026-12-27 13:37（週 75%・5時間枠 50%）。上限はどちらも 95%。週は 22:00、5時間枠は 15:40 に戻る。14:13 の時点で 67%・77%。

## できた

- 企画（docs/plan.md）・心臓部（src/core/：kinds 表・game 決まり・peek 先の見せ方とためし食い・bot 人のまね9人・audit・gains・features）
- 絵（src/ui/art/：pen 道具・kaiju 24匹とくうくう・foods 63・set 撮影所のセット）・画面（src/ui/：view 盤の再生・main 入口・poster 始まりと終わり・figs 遊び方の図・glossary 遊び方と図鑑・sound 音・letters 字）
- 確かめの道具：`npm test`・`npm run check`（押して通す32こ、全部○）・`node tools/monkey.mjs 20`（変な所なし）・`node tools/bot.mjs --seeds 60 --short`・`npm run gains`・`tools/ops.mjs`（採点の操作は書いた。`npm run ui` はまだ回していない）
- 試しの道具は scratchpad：rep.mjs（置きかえ）・tile.mjs（写真を並べる）。`python` はこの PC では動かない（見せかけ）。写真は `node tools/snap.mjs <フォルダ> 場面 場面…`（同時に撮れる）

## 今の数（60回、とりなおしなし）

まっすぐ 17%・全部盛り 15%・1種類 5%・押すだけ 0%・やり直す 90%・手がかり 40%・はじめて 0%・おぼえた 27%・上手 97% が月まで。場所1の通過は、手がかり 98%・まっすぐ 83%。
単調さ：60回をまとめると「ずっと続く作業」78%。カエラ・ダンゴロン・ミツバドン（植木ばちの怪獣）が最後まで一番きく。→ 植木ばちの顔ぶれを種ごとに変える・1回ごとに数える、の2つで直す途中。

## 次にやること（14:55 書きかえ）

下請けの確かめ1回目（28件。scratchpad の report1/報告.md）は、全部直した。直した所の一覧は docs/decisions.md の頭と git log。
5時間枠が 86% なので、下請け2回目は 15:40 に枠が戻ってから出す（1回で約10%）。

1. 4つの大きさの写真を目で見る（scratchpad/shots。窓が縦に流れるのは、スマホの遊び方・図鑑・設定だけで、中で流せる）
2. 下請け2回目（xhigh。HEAD の写しを scratchpad/look2 に作り、直した所の一覧を渡す。report2/報告.md に書かせる）→ 再現して直す
3. 採点 U1〜U14（plan.md）・ボットの表（`node tools/bot.mjs --seeds 60 --short > a.txt; node scratchpad/bots.mjs a.txt`）・`npm run gains`・単調さ（41%・44% に書きかえ）→ sheet.html と tools/worth.mjs の片づけ（worth は残すなら README に1行）・README（feel.mjs を足す）→ 履歴に PC のユーザー名がないか → 1.0.0
4. GitHub 公開（Pages は main の /）→ 公開ページと CI を見る → ふり返り・成績表・顔の一覧（`顔を並べる.mjs --add`）・企画の棚・手順書・記憶
