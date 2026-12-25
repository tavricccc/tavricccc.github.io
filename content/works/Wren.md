---
date: 2026-12-15
icon: ./assets/wren.png
color: '#7b6be0'
description: 看清楚電腦和 coding agent 正在做什麼。
links:
  下載: https://github.com/tavricccc/wren/releases/latest
  原始碼: https://github.com/tavricccc/wren
---

Wren 是 Windows 11 的系統監控與啟動器。點一下系統匣圖示，就看得到誰在吃資源、是哪個 agent 啟動的，以及 AI agent 用了多少 token。

![Wren 的監控畫面：上方是 CPU、記憶體、GPU、網路和磁碟，下方是依 CPU 排序的程序](./assets/wren-monitor.png)

程序會歸到啟動它的 agent 底下，失去上層的開發工具另外列成一組，所以跑完沒收乾淨的東西一眼就找得到。佔住 port 3000 的是誰，也直接列出來。

## 用量

Token、請求數和費用可以依模型、供應商或 agent 分開看。電腦配對一次之後，每台都看得到所有電腦的用量。

![Wren 的用量分析：七天的 token、費用和快取命中率](./assets/wren-usage.png)

## 啟動器

按 Win 鍵，然後打字。

| 輸入 | 作用 |
| --- | --- |
| `ㄎㄓㄊ` | 用注音聲母找到控制台 |
| `12*(3+4)` | 計算並複製結果 |
| `:3000` | 查看或結束佔用 port 的程序 |
| `kill node` | 依名稱結束程序 |

需要 64 位元的 Windows 11 22H2 以上。
