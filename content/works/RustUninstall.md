---
date: 2026-12-19
icon: ./assets/rustuninstall.png
color: '#e2694f'
description: 移除 Windows 程式，連同殘留一起清掉。
links:
  下載: https://github.com/tavricccc/RustUninstall/releases/latest
  原始碼: https://github.com/tavricccc/RustUninstall
---

Windows 的解除安裝程式很少自己收尾。RustUninstall 先跑官方的解除安裝，等它真的結束，再把留下的資料夾、捷徑和登錄檔列給你看。

![殘留項目依信心度分組：確定的預設勾選，範圍較廣的留給你決定](./assets/rustuninstall-leftovers.png)

確定是殘留的會先勾好，範圍比較廣的不勾，看過路徑再決定。檔案移到資源回收筒，登錄檔刪除前會自動匯出一份 `.reg` 備份。

需要 64 位元的 Windows 10 或 11。
