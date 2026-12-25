---
date: 2026-12-19
icon: ./assets/rusttree.png
color: '#3b74e0'
description: 看清楚是什麼塞滿了硬碟，然後清掉它。
links:
  下載: https://github.com/tavricccc/RustTree/releases/latest
  原始碼: https://github.com/tavricccc/RustTree
---

硬碟滿了，Windows 卻不告訴你為什麼。RustTree 幾秒就能掃完，再把所有檔案按大小畫成一張圖，忘了刪的光碟映像檔一眼就看得到。

![RustTree 的畫面：上面是依大小排列的資料夾，下面每個檔案佔多少空間，方塊就有多大](./assets/rusttree-map.png)

它怎麼掃得這麼快、方塊又是怎麼排的，寫在[[把硬碟畫成一張圖]]。

## 清理

「清理」會整理出暫存檔、快取、當機報告和編譯產物。刪除前會先問，而且只會移到資源回收筒；系統需要的項目在這裡刪不掉。

![「清理」分頁，列出暫存檔、快取和編譯產物](./assets/rusttree-cleanup.png)

RustTree 完全不連網。需要 64 位元的 Windows 10 或 11。
