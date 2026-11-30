# 程式地圖

給要修改原型的人看：檔案怎麼分、狀態長什麼樣、哪個函式負責哪件事、怎麼測、怎麼發布。
`index.html` 很大（約 1,700 行），不需要整份讀完；用這份地圖找到函式名稱，再到檔案裡搜尋。

---

## 1. 檔案

| 檔案 | 內容 |
|---|---|
| `index.html` | 原型本體。樣式、畫面、規則全部在這一個檔案，沒有框架、沒有建置步驟。 |
| `data.js` | 範例資料（`window.AUTODDL_DATA`）。格式見 `README.md`。 |
| `data.template.js` | 最小資料範本。 |
| `slides/index.html`、`slides/content.js` | 簡報。文字全在 `content.js`；畫面用 iframe 即時載入 `../index.html?embed=1`。 |
| `fonts/` | 英文字型（離線使用）。 |
| `tests/` | 自動測試，見 `tests/README.md`。 |
| `docs/` | 這些文件。 |

## 2. 原型怎麼運作

- **一份狀態、整頁重畫**：所有狀態在變數 `S`（`initState()` 從 `data.js` 建立）。任何操作改完 `S` 之後呼叫 `render()`，把導覽列、主畫面、視窗全部重新產生。
- **事件**：畫面上可以點的東西都有 `data-do="動作名稱"`（和選填的 `data-arg`），由一個總入口 `act(name, arg)` 處理。輸入欄位用 `data-bind="欄位名稱"`，由 `change`／`input` 事件處理。
- **規則和畫面分開（大部分）**：`createOrder`、`runObj`、`restoreObj`、`decideHold`、`closeOrder` 這些函式只管規則，回傳 `{ok, msg}`，不碰畫面。畫面函式（`…Html`）只負責顯示。**例外**：送 MR、開退版單、依序執行、全部還原的規則目前寫在 `act()` 裡；規則函式也直接讀 `S.role`、`S.who` 和原型工具的 `S.next`／`S.nextR`。搬到正式系統時，建議把這些抽成不碰畫面的模組，使用者和 DBA API 的結果用參數傳入。
- **不存檔**：重新整理頁面就回到 `data.js` 的初始狀態。
- **內容識別**：每一份 SQL 文字經過 `intern(text)` 變成一個 key，文字相同 key 就相同；比較兩份內容是否一致就是比 key。`hashOf(key)` 算出畫面上顯示的 7 碼內容代碼。換行符號和檔尾空白會先正規化。

## 3. 狀態 `S` 的主要欄位

| 欄位 | 內容 |
|---|---|
| `day`、`role`、`page`、`flt`、`sel`、`modal` | 今天（相對天數）、目前身分（`eng`／`mgr`／`aud` 稽核）、頁面、清單篩選、選取的單號、開啟中的視窗 |
| `who` | 每種身分目前是哪一個人（`{eng, mgr, aud}`）。人員清單在 `PEOPLE`（`data.js` 的 `people`，沒有就用預設，其中一位同時有工程師和主管身分）。`me()` 回傳目前操作的人 |
| `orders` | 所有單子（見下一節） |
| `live[cid][fab][obj]` | 各廠線上內容（key） |
| `rec[cid][fab][obj]` | 版本紀錄：`{key, tag, order, prev:{key, tag, order, outside, recTag}}`。`prev` 是退版目標 |
| `xtags[cid][tag]` | MR 合併後新增的 Tag |
| `mrs`、`ed` | MR 清單、上傳中的暫存（CID、branch、已上傳的檔案、確認、說明） |
| `form` | 開單表單：`{cid, fab, cp, purpose, tag, files}` |
| `next`、`nextR`、`mrule` | 原型工具的設定：下一次 Run 的結果、下一次還原的結果、D Tag 規則（`warn`／`block`） |

## 4. 單子與物件

**單子**：`id, day, purpose, cid, fab, tag, cp, sign, closed, result, log, objs`，`by`／`signBy`／`closeBy`（開單、簽核、結案的人）、`drift`（開單時線上有流程外修改的物件），以及 `src`（Tag 來自哪個 MR）、`dkeep`（用 D Tag 正式上線）、`from`（退版單退的是哪張單）、`exc`（例外退版的原因與存檔）。

- `purpose`：`keep` 正式上線／`restore` PI Run／`rollback` 退版。
- `sign`：待簽核／已簽核／已駁回。
- `result`：結案時寫入 `{out: done|partial, ver: pass|fail, note, reason}`。

**物件**（`objs` 裡的每一個）：

| 欄位 | 意思 |
|---|---|
| `path`、`obj`、`kind` | 檔案路徑、物件名稱、類型 |
| `newKey` | 這張單要部署的內容 |
| `prepared` | 開單時該廠的線上內容（差異比對用） |
| `st` | 狀態，見下表 |
| `cap` | 是否已經擷取過還原基準（第一次 Run 之後為 true） |
| `baseline`、`from` | 還原基準、它來自哪張單。`baseline` 是 `null` 表示原本沒有這個物件 |
| `before` | 這次執行前的線上內容 |
| `exp` | 平台預期現在的線上內容 |
| `runs`、`cseq`、`rseq` | 執行次數、擷取基準的先後、成功的先後（倒序還原用） |
| `blk` | 上次被執行前檢查擋下時的檢查清單 |
| `hold`、`ap`、`arc` | 等主管決定、主管的核准 `{code, reason}`、被覆蓋內容的存檔 |
| `undo` | 驗證失敗而且自動還原也失敗，等著補做還原 |
| `bout` | 擷取還原基準當下，線上不是版本紀錄的內容時，記下當時紀錄的 Tag（流程外版本）；同一輪後面的單沿用 |

**物件的狀態**

| `st` | 畫面顯示 | 意思 |
|---|---|---|
| `Wait` | Wait | 還沒執行 |
| `Success` | Success | 已部署 |
| `Fail` | Fail | 失敗，線上是執行前的內容（資料表驗證失敗例外） |
| `Unknown` | 待確認 | 逾時，不知道有沒有改到 |
| `Restored` | Restored | 已還原到還原基準 |
| `RestoreFail` | 還原失敗 | 還原沒成功，線上沒變 |
| `Kept` | 保留現況 | 主管決定不還原 |
| `Cancelled` | 取消 | 結案時沒做完 |
| `Manual` | 已變更待人工確認 | 資料表已更新但驗證失敗：資料庫已變更，不能重跑、不會標為取消 |

```mermaid
stateDiagram-v2
    [*] --> Wait
    Wait --> Success: Run 成功
    Wait --> Fail: 失敗／驗證失敗後自動還原
    Wait --> Unknown: 逾時
    Wait --> RestoreFail: 驗證失敗、自動還原也失敗
    Fail --> Success: 重跑成功
    Unknown --> Success: 查詢後是這次的內容
    Unknown --> Fail: 查詢後是執行前的內容
    Unknown --> Fail: 查詢後是第三份內容（同時送主管決定）
    Fail --> Kept: 第三份內容，主管決定保留現況
    Fail --> Success: 主管核准覆蓋後重新執行
    Wait --> Manual: 資料表已更新但驗證失敗
    Success --> Restored: 還原
    Success --> RestoreFail: 還原失敗
    Success --> Kept: 線上被改過，主管決定保留現況
    RestoreFail --> Restored: 再還原
    RestoreFail --> Fail: 再還原（補做自動還原）
    Restored --> Success: 正式上線的單可以再 Run
    Wait --> Cancelled: 中止或部分完成結案
    Fail --> Cancelled: 中止或部分完成結案
    Restored --> Cancelled: 正式上線的單，中止或部分完成結案
```

圖裡只畫主要的路。完整的條件以 `RULES.md` 和程式為準。

## 5. 函式地圖

**內容與資料**

| 函式 | 做什麼 |
|---|---|
| `intern`、`src`、`hashOf`、`kindOfContent` | 內容的 key、取回文字、內容代碼、從 `CREATE` 判斷類型 |
| `validateData` | 檢查 `data.js`，有問題顯示在畫面最上方 |
| `initState` | 從 `data.js` 建立初始狀態 |
| `liveOf`、`setLive`、`recOf` | 讀寫線上內容、讀版本紀錄 |
| `tagsOf`、`latestTag`、`nextTag`、`cmpTag` | Tag 清單（含 MR 新增的）、最新的 Tag、下一個版號、比較版號 |

**規則**

| 函式 | 做什麼 | 規則（`RULES.md`） |
|---|---|---|
| `contentChecks`、`historyChecks` | 上傳內容的檢查 | A2～A7 |
| `cpList`、`cpOf`、`roundCount` | 可以選的 Change Platform 單、查某張單、這一輪有幾張單 | B3、D3 |
| `filesFor`、`fileCheck` | 開單時可以列出的檔案、每個檔案能不能選 | B4～B7、B12 |
| `createOrder` | 開單 | B 區 |
| `signOrder`、`recompare` | 簽核或駁回、重新比對 | C 區 |
| `holds`、`holder`、`expected`、`drifted` | 物件有沒有被單子占用、被哪張單占用、平台預期、流程外修改 | D6、H1、H2 |
| `roundBase` | 找出這一輪的還原基準 | D9 |
| `runChecks`、`runObj`、`probeObj` | 執行前檢查、執行、逾時後查詢 | D 區 |
| `restoreObj`、`doRestore`、`decideHold` | 還原、主管三選一 | E 區 |
| `closeCheck`、`fullCheck`、`closeOrder` | 結案前要處理完的事、能不能以「完成」結案、結案 | F 區 |
| `rbItems`、`outsidePrev` | 已結案的單有哪些物件可以退版；部署前備份是不是流程外版本 | G2、G6 |
| `evidence`、`evidenceHtml` | 證據摘要 | I3 |
| `overdue` | 執行日已過幾天還沒結案 | I5 |

**畫面**

| 函式 | 做什麼 |
|---|---|
| `render`、`sideHtml`、`layerHtml` | 整頁重畫、導覽列、視窗與原型工具 |
| `listHtml`、`detailHtml`、`stageBar`、`planOf` | Order List、單子明細、階段列、每個物件的差異摘要 |
| `nextOf`（`nextOf0`）、`myTodo` | 「下一步」要顯示什麼（執行日已過時加上提醒）、輪到目前身分的單子 |
| `openHtml` | 開單頁 |
| `filesHtml`、`impactHtml`、`chgHtml`、`mrHtml` | 檔案與 MR 頁 |
| `verHtml`、`matchTag` | 版本現況、用內容找對應的 Tag |
| `act` | 所有按鈕的總入口。開退版單（`rbopen`、`rbcreate`、`rborder`、`rbocreate`）、MR（`mrsubmit`、`mrmerge`、`mrreject`、`mrfix`）、依序執行（`doRunAll`）、全部還原（`restoreAll`）的邏輯寫在這裡面 |

## 6. 簡報的嵌入模式

`slides/index.html` 每一頁的畫面是一個 iframe，載入 `index.html?embed=1`，再用 `postMessage` 指定要顯示哪個情境：

- 原型載入後先送出 `{type:'autoddl-ready'}`。
- 簡報送出 `{type:'autoddl-scene', id, scene, params, marks}`。
- 原型重建初始狀態、把畫面帶到那個情境（`SCENES` 裡定義）、只留下要展示的區塊、凍結畫面，再回覆 `{type:'autoddl-scene', id, rect}` 告訴簡報區塊的大小。
- 簡報送 `{type:'autoddl-reveal'}` 時，顯示編號標記。

現有的情境：`upload`、`old`、`mr`、`open`、`sign`、`order`、`blocked`、`log`、`version`、`rollback`、`exception`（對照表在 `README.md`）。
情境會自己從資料裡挑合適的單子，所以換了 `data.js`，簡報裡的畫面也會跟著換。

## 7. 改完之後

1. `node tests/run-all.js`（先在 `tests/` 裡 `npm install`）。規則測試一定要全過。
2. 動到畫面時，重新產生按鈕盤點：`node tests/ui-inventory.js`。
3. 規則有變：更新 `docs/RULES.md`、`DISCUSSION.md` 第二節、`README.md` 的用詞表；決定的來龍去脈記在 `docs/DECISIONS.md`。
4. commit、push。

線上可以直接打開的版本（Claude 的 artifact）要另外重新發布，連結在 `HANDOFF.md`。

## 8. 原型和正式系統的差別

原型裡這些都是模擬的，正式系統要接上真的：

- DBA API（執行、驗證、逾時）：用「原型工具」指定結果。
- 讀取各廠線上內容：直接讀 `S.live`。
- GitLab（commit、MR、審查、打 Tag）：按鈕模擬。
- Change Platform（讀單、回寫）：讀 `data.js`；回寫只寫在紀錄裡。
- 身分：用「原型工具」切換身分和人，沒有登入與權限。
- 部署前備份、被覆蓋內容的存檔：只存在記憶體。
