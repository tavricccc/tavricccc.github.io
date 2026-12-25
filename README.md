# tavricccc.github.io

Tavric 的網站：<https://tavricccc.github.io/>

## 發布一篇文章

1. 在 Plinth 寫好筆記，新增屬性 `publish`（核取方塊）並打勾。
2. 雙擊 `發布.cmd`。

一兩分鐘後就會上線。取消打勾再發布一次，文章就會收回（Git 歷史裡仍會留著舊內容）。先看成果用 `預覽.cmd`，在 Plinth 存檔後頁面會跟著更新。

只有打勾的筆記會離開電腦。`%%註解%%` 和下表以外的屬性不會公開；連到未發布筆記的連結只留下文字。

| 屬性 | 作用 |
| --- | --- |
| `title` | 標題，不寫就用檔名 |
| `date` | 日期，不寫就用檔案建立的日期 |
| `updated` | 更新日期 |
| `description` | 首頁和搜尋結果用的一句話，不寫就取第一段 |
| `slug` | 網址，例如 `my-note` |
| `cover` | 封面圖，最新一篇會放在首頁最上面 |
| `icon`、`color` | 作品用：圖示，和圖示後面的底色（例如 `'#3b74e0'`，要加引號） |
| `links` | 頁面旁的連結，例如 `下載: https://…` |
| `draft` | 打勾時只在預覽看得到 |

筆記庫預設在 `%LOCALAPPDATA%\plinth\Cloud`，可以用環境變數 `PLINTH_LIBRARY` 改。

## 內容放在哪裡

- `content/notes/`：從 Plinth 複製過來的，不要手改，下次發布會被蓋掉。
- `content/works/`：做的軟體，直接改 md。
- `content/`：其他手寫的文章。

## 能寫什麼

Plinth 的 Markdown 語法、LaTeX（`$…$`、`$$…$$`）、Mermaid，以及 `visual` 互動圖：圖表、流程、時間軸、比較、逐步解說、測驗、可以拖拉的模擬。寫法見 [docs/visuals.md](docs/visuals.md)，可以直接叫 agent 照著寫。

## 開發

需要 Node.js 24 以上。`npm test` 測 Markdown 語法與同步，`npm run build` 產生 `dist/`。合入 `main` 後由 GitHub Actions 部署。

字體的授權在 `public/fonts/OFL.txt`。
