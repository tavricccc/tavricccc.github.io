Unfold 的視覺零件，取自 <https://github.com/tavricccc/unfold> 的 `app/src/kit`（427931b）。

和原版只差一行：`runtime.js` 圖表的 `palette` 先看 `--series-2` 到 `--series-5`，沒設才用原本的顏色。整批更新時要把這一行補回來。其他要改的，到 Unfold 改好再複製過來。網站這一側的接法在 `src/lib/visual.ts` 與 `src/lib/visual-block.mjs`。
