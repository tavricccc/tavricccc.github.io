# 互動圖怎麼寫

在 Markdown 裡寫一個 `visual` 區塊，發布後就是一張可以操作的圖。可以自己寫，也可以把這份文件交給 agent，跟它說要一張什麼圖。每一種的完整範例在 `content/視覺元件.md`，用 `預覽.cmd` 開 `/visuals/` 看成品。

寫錯時預覽和發布會停下來，並說出是哪一行、錯在哪裡。

````markdown
```visual diagram
layout: flow
nodes:
  - { id: a, label: 油價上漲, icon: fuel }
  - { id: b, label: 物價上漲, icon: shopping-cart }
edges:
  - { from: a, to: b, label: 轉嫁 }
steps:
  - { text: 從油價開始。, focus: [a] }
  - { text: 成本轉嫁給消費者。, reveal: [b, a>b], focus: [b] }
```
````

## 選哪一種

| 要說的事 | 種類 |
| --- | --- |
| 東西怎麼運作、怎麼組成 | `sketch` |
| 讀者要動手調、會動、圖和數字一起變 | `jsx` |
| 比較數字 | `chart` |
| 什麼時候發生 | `timeline` |
| 幾個選項的同幾項性質 | `compare` |
| 步驟、因果、分支 | `diagram` |
| 系統有哪些部分、之間傳什麼 | `architecture` |
| 彼此無關的幾個重點 | `points` |
| 逐句讀一段文字 | `passage` |
| 程式一步步執行 | `code` |
| 考考讀者 | `quiz` |

位置、大小、箭頭都要有意義。如果把方塊隨便換位置也不影響意思，就是選錯了，改用文字。只是簡單流程時，`mermaid` 就夠了。

## 共通規則

- 除了 `sketch` 和 `jsx`，內容都是 YAML。文字含有 `: `、`#`，或以 `[`、`*`、`>` 開頭時要加引號。
- `steps` 可省略。有兩步以上才會出現「上一步／下一步」。每步的 `text` 是圖下面那句話，`reveal` 列出這一步才出現的 id，`focus` 列出要強調的 id。沒被 `reveal` 過的東西一開始就在。
- 每一種都可以加 `title`。文字裡可以用 `**粗體**` 和 `$公式$`。
- 高度會自己決定；真的不合適再寫成 `visual chart height=420`。
- 顏色跟著網站走，不要自己指定。

## 各種類的欄位

有 `?` 的可以省略。

| 種類 | 欄位 |
| --- | --- |
| `chart` | `type`（`bar`、`stacked`、`line`、`pie`）、`labels`、`series: [{ id, name, values }]`、`unit?`、`yMin?`、`yMax?`、`marks?: [{ id, label, series?, text }]` |
| `diagram` | `layout`（`flow`、`down`、`tree`、`cycle`、`hub`、`free`）、`nodes: [{ id, label, text?, icon?, shape? }]`、`edges: [{ from, to, label?, dashed? }]`。`free` 的節點要有 0 到 100 的 `x`、`y`。`shape` 有 `terminal`、`decision`、`io`、`store`、`box`。連線的 id 是 `起點>終點` |
| `architecture` | `groups?: [{ id, label }]`、`nodes: [{ id, label, kind, group? }]`、`edges`、`direction?`（`down`、`right`）。`kind` 有 `user`、`client`、`mobile`、`service`、`api`、`function`、`module`、`file`、`doc`、`db`、`cache`、`queue`、`storage`、`external`、`process`、`tool` |
| `timeline` | `events: [{ id, when, title, at?, text?, icon? }]`、`spans?: [{ id, from, to, label }]`（`from`、`to` 填事件的 id）。每個都有數字 `at` 時，間隔會照實際年份 |
| `compare` | `columns: [{ id, title, icon? }]`、`rows: [{ id, label, cells }]`。單格的 id 是 `列.欄` |
| `points` | `items: [{ id, title, text, icon? }]`、`center?` |
| `passage` | `text`，要解說的字寫成 `[[id|文字]]`；`notes: [{ id, text }]`、`source?` |
| `code` | `lines`、`states: [{ id, lines, vars?, output?, note? }]`、`language?`。`states` 的 `lines` 從 1 開始數 |
| `quiz` | `questions`，每題都要有 `id`、`prompt`、`explanation`，可以加 `hint`。題型 `type` 見下 |

`quiz` 的題型：

- `choice`（預設）：`options`、`answer`，`answer` 是從 0 開始的清單，多個就是複選。
- `blank`：`prompt` 裡每個空格寫 `___`，`blanks` 依序列出每格可接受的答案。
- `short`：`accept` 列出可接受的答案。
- `match`：`pairs: [{ left, right }]`，右邊會自動打亂。

## sketch：畫一張圖

一個有 `viewBox` 的 `<svg>`，前面可以加標題和步驟：

````markdown
```visual sketch
---
title: 電池與燈泡
steps: [電池推動電荷。, 電荷沿著電線走。]
---
<svg viewBox="0 0 640 220">
  <rect class="card" x="30" y="70" width="140" height="80" rx="12"/>
  <text class="term" x="100" y="116" text-anchor="middle">電池</text>
  <g data-step="1"><path class="line arrow hot" d="M170 110H440"/></g>
</svg>
```
````

- `data-step="1"`：第二步才出現並留著（從 0 開始數）；`data-step="1-2"`：只在這幾步出現。
- 外觀用 class，不寫顏色和字型：`card`（有框的物件）、`soft`（淡底區塊）、`solid`（實心小記號）、`line`（可加 `arrow`、`arrows`、`dash`、`flow`）、`term`（名稱）、`gloss`（解釋）、`note`（這一步的註記）、`big`（關鍵數字），重點再加 `hot`。
- 圖示：`<g data-icon="sun" data-x="120" data-y="80" data-size="40"></g>`。
- 字高 15，一個中文字寬 15。手機上整張圖會縮小，`viewBox` 寬度盡量在 480 以內，字才不會太小。

## jsx：寫一張會動的圖

定義 `function App()`。Preact hooks 和下面的零件都已經在裡面，不能 `import`、連網或載入圖片。

- `const [v, set] = useSteps(S)`：`S` 是每一步的完整狀態，換步時數字會自己滑過去；`set({ x: 3 })` 是讀者的操作。`useStep()` 是第幾步，`useClock(true)` 是一直走的秒數。
- `<Scene w={800} h={440} label="…">`：畫布，寬高直接寫數字，高度才會自動算對。
- `<Controls>`（最多三個）：`<Slider label value min max step unit onChange />`、`<Choice label options value onChange />`、`<Toggle label value onChange />`、`<Button label onClick />`、`<Value label value unit digits />`。
- 畫布裡：`<Label x y>`、`<Line from to dashed />`、`<Arrow from to label />`、`<Dot x y r label place />`、`<Shape points fill />`、`<Icon name x y size />`、`<Show when>`、`<Drag x y onMove label>`，以及一般 svg 元素。
- 座標圖：`<Axes x={[0, 10]} y={[0, 60]} at={[左, 上, 寬, 高]} xLabel yLabel>`，裡面放 `<Curve f />`、`<Area f from to />`，座標用資料的單位。
- 顏色只用 `accent`、`soft`、`ink`、`muted`、`faint`、`line`、`fill`、`paper`。
- 數量要照真正的公式算，標籤在每一步和滑桿兩端都不能疊在一起。

````markdown
```visual jsx
---
steps: [正方形的邊長是 2。, 邊長加倍，面積變四倍。]
---
const S = [{ a: 2 }, { a: 4 }];
function App() {
  const [v, set] = useSteps(S);
  const w = v.a * 50;
  return <>
    <Scene w={480} h={300} label="邊長和面積">
      <Shape points={[[240 - w / 2, 150 - w / 2], [240 + w / 2, 150 - w / 2], [240 + w / 2, 150 + w / 2], [240 - w / 2, 150 + w / 2]]} fill="soft" color="accent" />
      <Label x={240} y={150}>{(v.a * v.a).toFixed(1)}</Label>
    </Scene>
    <Controls><Slider label="邊長" value={v.a} min={1} max={5} step={0.1} onChange={(a) => set({ a })} /></Controls>
  </>;
}
```
````

## 圖示

user, users, baby, person-standing, graduation-cap, crown, factory, building-2, landmark, store, banknote, coins, piggy-bank, trending-up, trending-down, scale, gavel, vote, handshake, briefcase, ship, truck, train-front, plane, car, anchor, flag, shield, swords, castle, church, tent, house, hospital, school, wheat, tractor, sprout, tree-pine, trees, leaf, mountain, waves, droplet, cloud-rain, cloud, sun, moon, snowflake, thermometer, wind, flame, zap, globe, map, compass, map-pin, atom, flask-conical, test-tube, microscope, dna, heart-pulse, brain, bone, bug, fish, bird, rabbit, egg, apple, magnet, battery, lightbulb, plug, gauge, timer, clock, hourglass, rocket, orbit, telescope, satellite, book-open, scroll, scroll-text, feather, pen-tool, message-circle, quote, newspaper, music, palette, camera, laptop, smartphone, cpu, database, lock, key, search, eye, target, puzzle, star, heart, check, x, triangle-alert, circle-question-mark, recycle, package, gem, pickaxe, hammer, wrench, fuel, trash-2, smile, frown, calendar, shopping-cart, receipt, percent, ruler, sigma, calculator, pi, infinity, sailboat, mountain-snow, tree-deciduous, flower, shell, skull, hand, mic, megaphone, radio, tv, bus, bike, footprints, utensils, milk, wine, coffee, shirt, syringe, pill, stethoscope, biohazard, radiation, earth, sunrise, rainbow, server, monitor, folder, file-code, file-text, code, terminal, layers, hard-drive, inbox, workflow, git-branch
