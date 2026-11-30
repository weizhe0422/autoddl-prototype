# Auto DDL 改版原型（離線版）

Auto DDL 改版的原型：把部署 stored procedure 的 SOP 做進系統。
這是離線版，不需要網路，也不需要安裝任何東西。畫面上的所有資料都放在 `data.js`，替換成公司內部資料即可使用。

**第一次看這個專案，或要接續討論，請先讀 [`HANDOFF.md`](HANDOFF.md)。**

## 檔案

| 檔案 | 用途 |
|---|---|
| `HANDOFF.md` | 交接總覽：現況、文件地圖、下一個題目、待確認的事。 |
| `DISCUSSION.md` | 團隊討論清單：已經決定的事、需要一起決定的事。 |
| `docs/` | 背景與既定事實、SOP 規則清單、決定紀錄、目前的畫面與按鈕、程式地圖、外部檢視的紀錄。 |
| `index.html` | 原型本體。直接用瀏覽器開啟。（`index.html?embed=1` 是給簡報用的嵌入模式。） |
| `data.js` | 資料檔，目前是虛構的範例資料。 |
| `data.template.js` | 最小資料範本：一個系統、一個廠、一個物件。 |
| `slides/` | 改版簡報（17 頁）。開啟 `slides/index.html`，詳見下方「簡報」。 |
| `fonts/` | 英文字型（Host Grotesk、EB Garamond、JetBrains Mono，皆為 SIL OFL 授權）。中文使用電腦內建的微軟正黑體、新細明體。 |
| `tests/` | 自動測試（需要 Node.js 和 Playwright），見 `tests/README.md`。只是要看原型的話用不到。 |

## 使用方式

1. 把 `index.html`、`data.js`、`fonts/`、`slides/` 複製到內部環境，放在同一層。
2. 用 Edge 或 Chrome（111 版以後）開啟 `index.html`。
3. 右下角的「原型工具」可以切換工程師／主管身分、指定下一次 Run 和還原的結果、模擬有人直接修改線上物件、把日期往後推一天、復原至初始狀態。

注意：操作過程不會存檔，重新整理頁面就會回到 `data.js` 的初始狀態。

## 替換成公司資料

> 這個 GitHub repo 是公開的。換成公司資料的 `data.js` 請只留在內部環境，**不要 commit 回這個 repo**。

1. 把 `data.template.js` 另存成 `data.js`，取代原本的範例。
2. 依照下方的結構填入資料。
3. 重新整理 `index.html`。如果資料有錯，畫面最上方會列出「資料檔有 N 個問題」以及問題所在。

### 共通規則

- **所有 SQL 都放完整的文字**，例如 `"CREATE OR REPLACE PROCEDURE ...\nEND;"`。
- **平台用「文字是否完全相同」判斷版本是否一致**，例如線上內容和 Tag 裡的檔案是否相同。換行符號（CRLF／LF）和檔尾空白會自動忽略，其他差異（包含空白、大小寫）都會被視為不同版本。
- **物件名稱取自檔名**，去掉副檔名。例如 `MAJOR/ALL/XXX_SP.sp` 的物件名稱是 `XXX_SP`。
- **物件類型取自檔案內容**中的 `CREATE ... PROCEDURE／VIEW／FUNCTION／TABLE`。畫面上稱為「程式物件」（Procedure／View／Function，放在 `/MAJOR`）和「資料表」（Table，放在 `/MINOR`）；類型和資料夾不符、或讀不出類型的檔案不會出現在開單清單。
- **開單只有一個入口**，程式物件和資料表可以開在同一張單：資料表固定排在最前面，資料表全部成功之前，程式物件不能執行；資料表不提供還原與退版（待決議），所以 PI Run 不能包含資料表。
- **日期**一律用 `YYYY-MM-DD`。
- **Tag** 用 `M` 開頭代表 master，`D` 開頭代表 develop，例如 `M1.1.0.0`。

### 結構

```js
window.AUTODDL_DATA = {
  today: "2026-11-30",                 // 原型裡的「今天」；Change Platform 單的執行日要等於今天才能 Run
  roles: { eng: "工程師 小陳", mgr: "主管 林經理" },     // 畫面上顯示的名字
  // people（選填）：可以操作的人和他們的身分，用來檢查職務分離（同一個人不能開單又簽核）。
  // 沒填時用預設：上面兩位，加上「工程師 B」「資深 D（代理主管，同時是工程師和主管）」「稽核（唯讀）」。
  // people: [{ name: "工程師 小陳", roles: ["eng"] }, { name: "資深 小王", roles: ["eng", "mgr"] }, { name: "稽核 小李", roles: ["aud"] }],
  grants: { read: "APP_READ_ROLE", write: "APP_WRITE_ROLE" }, // Preview SQL 附加的授權帳號

  systems: {                           // 每個 CID
    "C1234": {
      name: "訂單計價系統",
      fabs: ["F99", "F12"],            // 這個系統部署的廠區
      tags: {                          // GitLab 每個 Tag 的檔案：路徑 → 檔案內容
        "M1.1.0.0": {
          "MAJOR/ALL/XXX_SP.sp": "CREATE OR REPLACE PROCEDURE XXX_SP ...",
          "MAJOR/F99/YY_SP.sp":  "CREATE OR REPLACE PROCEDURE YY_SP ...",
          "MINOR/ALL/T_ORDER_HIST.sql": "CREATE TABLE T_ORDER_HIST ..."
        }
      }
    }
  },

  changeTickets: {                     // Change Platform 單，依 CID 分
    "C1234": [ { id: "CP-2410", fab: "F99", date: "2026-11-30",
                 status: "已核准",               // 只有「已核准」的單會出現在開單畫面，執行前也會再核對
                 objects: ["XXX_SP", "V_ORDER_SUM"] } ]   // 核准的物件範圍：不在範圍內的檔案不能選、不能執行
  },

  live: {                              // 各廠資料庫裡「現在實際的內容」：CID → 廠 → 物件 → 內容
    "C1234": { "F99": { "XXX_SP": "CREATE OR REPLACE PROCEDURE XXX_SP ..." } }
  },

  records: {                           // Auto DDL 的版本紀錄：每個廠、每個物件最後一次經 Auto DDL 結案的版本
    "C1234": { "F99": { "XXX_SP": {
      content: "...",                  // 當時部署的內容
      tag: "M1.0.0.0",
      order: "1101",                   // Auto DDL 單號
      prev: {                          // 選填：那次部署前自動備份的內容，「退回部署前備份」用的就是它
        content: "...",
        tag: "M0.9.0.0",               // 備份剛好等於某個 Tag 時填；部署前就有流程外修改時填 ""
        order: "1101",
        outside: false,                // 部署前的線上內容是不是流程外版本
        recordTag: "M0.9.0.0"          // 當時紀錄中應該是哪個 Tag
      }
    } } }
  },

  orders: [                            // Auto DDL 單（可以是空陣列）
    {
      id: "9020", date: "2026-11-29",
      type: "",                        // 選填，畫面會依物件自動顯示「程式物件」或「資料表」
      purpose: "keep",                 // keep 正式上線／restore PI Run（在正式環境測試，測完還原）／rollback 退版
      cid: "C2001", fab: "F99", tag: "M1.4.0.0", cp: "CP-2430",
      sign: "已簽核",                  // 待簽核／已簽核／已駁回（舊資料寫「已退單」也可以）
      closed: false,
      objects: [                       // 依執行順序排列
        {
          path: "MAJOR/ALL/FEE_CALC_SP.sp",   // 要在這個 Tag 裡找得到；或改用 content 直接提供內容
          status: "Success",           // Wait／Success／Fail／Restored
          runs: 1,                     // 已執行次數
          before: "...",               // 開單時該廠線上的內容；新建的物件填 null
          backup: "...",               // 部署前備份：第一次 Run 前自動備份的內容；還沒 Run 填 null
          note: ""
        }
      ],
      log: [ { date: "2026-11-29", who: "eng", text: "開單：..." } ]   // who：eng／mgr／sys
    }
  ]
};
```

### 從內部系統取得資料的建議

- **systems.tags**：從 GitLab 每個 Tag 匯出 `/MAJOR`、`/MINOR` 底下的檔案內容。可以用 `git archive <tag>`，或 GitLab API 的 repository files。
- **live**：從各廠資料庫取出物件目前的內容。Procedure／Function 可以查 `ALL_SOURCE`，或用 `DBMS_METADATA.GET_DDL`；View、Table 用 `DBMS_METADATA.GET_DDL`。
  - 平台是逐字比對文字，所以取出的格式要和 GitLab 檔案一致（例如有沒有 `CREATE OR REPLACE`、結尾的 `/`）。
  - 如果兩邊格式不同，請先統一，否則每個物件都會被判定為「有差異」或「流程外修改」。
- **records**：從 Auto DDL 的歷史單據整理。目前的 Auto DDL 沒有部署前備份，所以 `prev` 可以先不填，畫面上就不會出現退版按鈕。
- **changeTickets**：從 Change Platform 匯出各 CID、各廠還能用的單。要包含核准狀態（`status`）和核准的物件範圍（`objects`）；少了這兩個欄位，開單時不會出現這張單。
- **orders**：可以先留空，在原型裡自己開單。

## 簡報

`slides/index.html` 是改版說明簡報，同樣離線可用。用方向鍵、空白鍵、滑鼠滾輪或左右滑動換頁。

- **投影片上的文字**全部在 `slides/content.js`：標題、說明、待決定事項等等，改完重新整理即可。
- **操作示範頁的畫面不是截圖**，而是直接載入上一層的 `index.html`，讀同一份 `data.js`。所以把 `data.js` 換成公司資料後，簡報裡的系統、物件、版本、單號也會跟著換。
- 每一頁示範用 `scene` 指定要顯示的畫面，平台會從資料裡自動挑一筆適合的來示範。要指定某一筆，在 `params` 填入，例如 `params: { order: "9020" }` 或 `params: { cid: "C1234" }`。
- 如果資料裡找不到可以示範的情境，畫面會顯示「這份資料裡找不到…可以示範的情境」，補上對應的資料即可。

| scene | 顯示的畫面 | 需要的資料 | 可以框出的位置（mark） |
|---|---|---|---|
| `upload` | 上傳新版：影響範圍、差異、確認 | 任一 CID 有 M 或 D Tag | `impact`、`diff`、`confirm` |
| `old` | 上傳舊檔被擋下 | 某個程式物件檔案在較舊的 Tag 裡內容不同 | `block`、`revert` |
| `mr` | 緊急修正的 MR 等主管審 | 同 `upload` | `review` |
| `open` | 開單四步與執行順序 | 某廠有今天執行的 Change Platform 單，且 M Tag 有和線上不同的檔案 | `cp`、`tree`、`order` |
| `sign` | 主管簽核 | 一張待簽核的單 | `next`、`diff` |
| `order` | 單子執行中 | 一張已簽核、未結案的單（預設挑物件最多的） | `next`、`fail`、`run` |
| `blocked` | 執行前檢查擋下 | 一張已簽核、還有物件沒 Success 的單 | `block`、`exit` |
| `log` | 單子的紀錄 | 一張已簽核、至少兩個物件沒 Success 的單 | `skip` |
| `version` | 版本現況 | 任何版本紀錄 | `rollback`、`drift` |
| `rollback` | 退回部署前備份 | 某物件的版本紀錄有 `prev`，且線上沒有流程外修改 | `target`、`cp` |
| `exception` | 流程外修改的例外退版 | 某物件的版本紀錄有 `prev` | `choose`、`reason` |

## 畫面上的用詞

| 用詞 | 意思 |
|---|---|
| 程式物件／資料表 | Procedure、View、Function／Table（GitLab 資料夾仍是 `/MAJOR`、`/MINOR`） |
| 部署前備份 | 每個物件第一次 Run 前，平台自動備份的線上內容；還原和退版都回到它 |
| 一輪 | 同一張 Change Platform 單、同一個廠。同一輪開了好幾張 Auto DDL 單（例如先測 2.3 再測 2.4），還原基準都是這一輪第一次變更前的內容 |
| 還原基準 | 這一輪第一次變更前的內容（畫面寫「本輪第一次變更前（單號 X）」）。原本不存在的物件，還原就是移除 |
| 還原 | 單子還沒結案，把物件回到還原基準 |
| 退版 | 已經結案，回到最近一次部署前備份。可以在已結案的單子上「退回這張單部署前的版本」一次退整張單，或在版本現況逐個物件退版 |
| 駁回 | 主管不同意這張單，要重新開單 |
| 要求修改 | MR 審查沒過，作者修改後重新上傳 |
| 執行前檢查 | 每次 Run 前平台自動做的檢查：已簽核；Change Platform 單查得到、已核准、廠區相同、物件在核准範圍、執行日是今天；線上內容和平台預期相同；檔案內容建立的物件就是檔名那個；沒有其他單在用 |
| 待確認 | DBA API 逾時，不知道有沒有改到。要先「查詢資料庫現況」，平台依實際內容判定成功或失敗 |
| 還原失敗 | 還原時 DBA API 回傳錯誤，線上沒變。可以再還原一次；處理完才能結案 |
| 保留現況／取消 | 主管決定不還原、保留線上現況；結案時沒完成的物件標為取消 |
| 已變更待人工確認 | 資料表已更新但驗證失敗：資料庫已經變了，不能重跑、不會標為取消，結案時照實寫入版本紀錄 |
| 證據摘要 | 每張單一頁，列出平台核對 SOP 的結果，給主管和稽核看 |
| 流程外版本 | 不是經過 Auto DDL 部署、或和版本紀錄不同的內容。部署前備份是流程外版本時，退版要走例外 |
| 結案方式 | 完成並保留新版（正式上線）／測試完成並還原（PI Run）／中止或部分完成。都要填驗證或測試結果；中止或部分完成要寫一個整體原因 |
| 流程外修改 | 線上內容沒有經過 Auto DDL 部署 |
| 內容代碼 | 例如 `a267dcf`，由內容算出；內容相同，代碼就相同 |
| PI Run | 在正式環境測試，測完要全部還原才能結案 |
| 正式版／開發版 | M 開頭（master）／D 開頭（develop）的 Tag |

## 兩個退版入口

退回的目標相同（本輪還原基準），開出來的都是退版單：要選 Change Platform 單、要主管簽核、不審內容。

| | Order List（已結案的單） | 版本現況 |
|---|---|---|
| 單位 | 一張單，它部署的物件一次退 | 一個廠的一個物件 |
| 範圍 | 只退「這張單仍是最後一次部署」的物件 | 任何有部署紀錄的物件，不管是哪張單上的 |
| 順序 | 照部署順序倒過來 | 只有一個物件，沒有順序問題 |
| 線上有流程外修改 | 該物件跳過，提示到版本現況走例外退版 | 走例外退版：選退回哪一版、填原因，被覆蓋的內容存檔 |

整張撤掉用 Order List；單一物件或線上被人改過，用版本現況。

## 原型的限制

- 執行結果由「原型工具」決定，沒有呼叫 DBA API。
- MR 的審查、合併和打 Tag 都是模擬的，沒有真的連 GitLab。
- 操作不會存檔，重新整理就會恢復初始資料。
- 上傳的檔案只存在瀏覽器記憶體裡，不會離開這台電腦。
