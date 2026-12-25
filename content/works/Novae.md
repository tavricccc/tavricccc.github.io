---
date: 2026-07-02
icon: ./assets/novae.svg
color: '#e58a35'
description: 讓校園提案看得到走到哪一步。
links:
  介紹: https://tavricccc.github.io/novae-website/
  原始碼: https://github.com/tavricccc/novae
---

Novae 是給校園社群用的開源 Web App。學生可以提出公共議題、回報壞掉的設施、附議和討論；校方在同一個地方發公告、處理案件。

校園裡的意見常散在表單、貼文、私訊和紙本裡，提的人不知道走到哪一步，處理的人也很難把公開提案和私密案件放在同一套權限下。Novae 把期限和狀態放到每個成員都看得見的地方，需要保密的權益案件則只有作者和管理員看得到。

```mermaid
flowchart LR
    A[提出議題] --> B{期限內<br>附議達標？}
    B -->|是| C[校方處理]
    B -->|否| D[未通過]
    C --> E[公布結果]
```
