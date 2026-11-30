# ChatGPT 第二輪檢視（2026-11-30）

- **來源**：repo 改成公開之後，使用者請 ChatGPT 讀程式再檢視一次，貼回對話的回覆。原文照貼，沒有修改。
- **檢視的對象**：commit `2ec8219`（第一輪的修正還沒推上去之前的版本）。所以文中有些問題，在它檢視的同時已經在修了。
- **注意**：文中的程式位置連結指向 `2ec8219` 那一版的行號，和現在的 `index.html` 對不上，請用函式名稱搜尋。
- **每一點怎麼處理**：見 [`README.md`](README.md)。

---

已成功取得 repo，檢視的是 commit **`2ec8219`**。我讀了原型程式、資料格式及討論文件，並執行 **12 個函式層情境測試**。以下結果來自原型邏輯，實際 Oracle、GitLab 與 DBA API 串接仍待驗證。

**這次確認了幾個會影響 SOP 正確性的程式問題，建議先修正，再擴充介面。**

**1. 找不到 Change Platform 單時，執行檢查仍可能通過**

`cpOf()` 找不到單號時，會用 Auto DDL 開單日期代替。若今天開單，`runChecks()` 就會判定「CP 執行日是今天」。

我以不存在的 CP 單號測試，部署函式回傳成功。CP 廠區與目標廠區不同的輸入，也能通過函式檢查。

建議修改為：

- 查不到 CP 單或無法取得最新狀態，回傳明確的檢查失敗。
- 執行前核對核准狀態、廠區、物件範圍與時間。
- CP 資料模型補上核准範圍與狀態，目前主要只有單號、廠區及日期。

目前畫面會篩選 CP，但執行函式仍需要完整檢查，才能支援日後的 API、批次執行及資料異常。 [程式位置](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L595)

**2. 新增 procedure 會漏掉占用保護**

`baseline === null` 同時表示「還沒備份」和「部署前物件不存在」。`holder()` 卻只將 baseline 非 null 的物件視為占用中。

我重現了以下結果：

> 第一張單新增 `DEMO_SP` 並成功，仍未結案。第二張單可以再次部署同一個物件。

建議把備份狀態明確拆開。

| 欄位 | 用途 |
|---|---|
| `baselineCaptured` | 是否已完成部署前擷取 |
| `baselineExists` | 部署前物件是否存在 |
| `baselineContent` | 存在時的完整內容 |

占用判定應依作業狀態與目標物件身分。新增物件的還原基準則記為「原先不存在」，並定義對應的移除與驗證流程。 [程式位置](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L533)

**3. 從 GitLab 直接選 Tag，會漏掉檔名與 SQL 物件名稱的檢查**

上傳流程有 `contentChecks()`，會檢查檔名與 SQL 內的物件名稱。然而，從現有 GitLab Tag 開單時，沒有套用相同檢查。

我將測試檔 `DEMO_SP.sp` 的內容設成建立 `OTHER_SP`，原型仍允許開單、簽核，最後回報 `DEMO_SP` 部署成功。

建議所有來源都經過同一套檢查，並將解析後的 **Schema、物件類型、物件名稱** 與核准目標核對。包含多個 SQL 動作的檔案，也需要明確列出每個動作的對象。 [開單邏輯](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L569) · [既有內容檢查](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L860)

**4. 結案會接受未完成或已經變動的現況**

上一輪畫面問題已在程式中確認，而且還有另一個情境。

| 測試 | 實際結果 |
|---|---|
| PI Run 中一個物件 Restored，另一個仍 Wait | 可以結案 |
| 正式部署全部 Success，結案前又被外部修改 | 仍可結案，版本紀錄寫入預定版本，與線上內容不同 |

原因是 `closeCheck()` 主要看物件狀態。PI Run 只要沒有 Success 項目，就通過還原條件。正式上線則沒有在結案時確認最新實際內容。

建議結案檢查納入：

- 所有項目都有明確結果，包含完成、取消或中止。
- 對應本次執行內容的驗證證據。
- 結案時現況與預期一致，或已有完成的例外處置。
- PI Run 的測試結果及還原結果分別保存。

同時，實際部署紀錄應在每次執行後更新，結案再更新驗收狀態。現在 `records` 到結案才更新，正是版本現況同時顯示新內容與舊 Tag 的原因。 [結案邏輯](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L662) · [版本畫面](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L1070)

**5. 未結案的強制還原，缺少已結案退版已有的例外保護**

這點需要補充上一輪的判斷。程式其實已有一條完整度較高的「例外退版」流程，包含原因、主管簽核及被覆蓋內容存檔。

但未結案的 `forceRestore()` 只檢查主管身分及 `hold`，就直接覆寫。我模擬「送主管決定後，又被外部修改一次」，主管仍能直接還原，也沒有在這條流程保存被覆蓋內容。

建議讓兩種入口共用例外處置，核准綁定當時檢視的現況指紋，執行前再核對，並保存原因與被覆蓋內容。 [強制還原](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L638) · [既有例外退版](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L1279)

**6. 廠別專用版本與 ALL 共用版本的規則前後不一致**

上傳影響分析會顯示「該廠有自己的版本，ALL 這份不會套用」。但開單時，`filesFor()` 同時提供 ALL 與廠別版本，只禁止兩份一起選。

我建立兩份同名物件後確認，使用者仍可單獨選 ALL 並部署到已有專用版的廠區。

這與你最初的跨廠選版問題高度相關。需要先決定規則：

- 若廠別版本優先，就在各入口一致地解析出適用版本。
- 若允許刻意改用共用版，就將它列為明確的版本切換，顯示差異並記錄處置。

影響分析、開單選檔與執行檢查應共用同一個版本選擇邏輯。 [檔案選擇](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L554) · [影響分析](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L905)

**另外兩個可直接修正的問題。**

| 問題 | 原因與建議 |
|---|---|
| 相同 SQL 可能被判為不同內容 | 初始資料經 `intern()` 共用 key，但 MR 合併會另建 `RAW\|b…`。比較時用 key，導致相同文字仍可能顯示有差異。建議所有內容經過同一個正規化與識別流程。 [位置](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L1238) |
| 「全部還原」採正序執行 | `restoreAll` 從第一個物件往後跑，與畫面建議從最後執行的物件往回還原不一致。應依實際執行歷程及相依關係產生還原順序。 [位置](https://github.com/weizhe0422/autoddl-prototype/blob/2ec8219535a930eb6d3b8dbdc731a135f6c63148/index.html#L1309) |

**也確認了原型已具備的保護，這部分可以保留。**

既有物件在未結案且尚未還原時，另一張單會被擋下。同一張單還原後重跑，也會保留原始備份。因此，上一輪提到「另開單可能直接覆蓋」的疑慮，對既有物件已有保護。

仍需要補的是你定義的 **「一張進版申請單為一輪」**。現在 baseline 綁在 Auto DDL 單的物件上，下一版應明確建立「一輪異動 → 每個目標的固定基準 → 多次候選版本執行」的關係。

我建議第一批修改集中在上面 **1–6 項**，把它們變成回歸測試。尤其是 **CP 合法性、目標物件識別、還原基準與結案證據**，應由共用的流程邏輯保證，讓單筆、批次、重試和例外操作都遵守相同 SOP。
