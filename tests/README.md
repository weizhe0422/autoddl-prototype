# 測試

用 Playwright 開啟原型，自動走過 SOP 的各種情境。改了 `index.html` 之後請重跑一次，確認規則沒有被改壞。

## 怎麼執行

需要 Node.js 18 以上，以及 Chrome 或 Chromium。

```bash
cd tests
npm install            # 只要做一次，安裝 Playwright（裝在 tests/node_modules，不進版控）
node run-all.js        # 全部測試
node rules.test.js     # 只跑其中一個
```

- 電腦裡沒有 Chrome 時：`npx playwright install chromium`。
- Playwright 或瀏覽器裝在別的位置時，用環境變數指定：`PLAYWRIGHT_PATH`、`CHROME_PATH`。
- 截圖和暫存檔在 `tests/out/`（不進版控）。
- 測試是照 repo 裡的範例資料 `data.js` 寫的（單號 9020、C1234、CP-2410…）。換成別的資料後，請先把範例資料換回來再跑。

## 每個檔案檢查什麼

| 檔案 | 檢查什麼 | 項數 |
|---|---|---:|
| `rules.test.js`（內容在 `rules.page.js`） | **SOP 規則**。不點畫面，直接呼叫原型裡的函式，確認規則由程式邏輯保證。對照 `docs/RULES.md`。 | 131 |
| `flow.test.js` | **畫面流程**。一張 PI Run 單從開單到結案，中間發生逾時、線上被人改過、主管核准覆蓋還原。 | 21 |
| `offline.test.js` | 離線版基本功能：不連網路、資料檔沒錯、能執行、能退版、Preview SQL、字型從本機載入。 | 9 |
| `mixed.test.js` | 程式物件和資料表開在同一張單：資料表先執行、PI Run 不能含資料表。 | 7 |
| `rollback.test.js` | 已結案之後的退版：從 Order List 退整張單；從版本現況退單一物件，包含線上有流程外修改的例外退版。 | 11 |
| `template.test.js` | 換資料：`data.template.js` 能正常使用；資料檔寫錯時畫面會說明。 | 4 |
| `slides.test.js` | 簡報裡每個即時畫面都載入完成，而且真的有內容。 | 15 |
| `v2.test.js` | **第二版介面**：v2 的規則程式和現在這版相同、131 項規則檢查在 v2 裡也全過、畫面流程（開始異動 → 簽核 → 執行 → 結案 → 證據頁、版本現況）、執行中畫面的按鈕數。 | 28 |
| `ui-inventory.js` | 不是測試。盤點目前每個畫面有幾個按鈕，寫回 `docs/UI-INVENTORY.md`。 | — |

合計 226 項。共用的工具在 `lib.js`。

## 四個驗收情境

這四個情境是外部檢視時提出、使用者同意的驗收標準，都在 `rules.test.js` 裡（說明文字以「情境 1～4」開頭）：

1. **A 廠 2.1、B 廠 2.2**：A 廠測試後，由平台帶回 2.1，不用人選版本。
2. **同一輪連測 2.3、2.4**：還原基準仍是 2.1。
3. **部分執行後中止**：沒做完的項目都有明確處置，結案反映實際結果。
4. **部署期間有人直接修改線上**：處理的人看得到差異、能選處理方式；核准之後線上又變，也會被發現。

## 為什麼規則測試不點畫面

外部檢視指出：有些規則原本只靠「畫面不讓你選」來保證，直接呼叫函式就繞得過去。
所以規則測試刻意繞過畫面，直接呼叫 `createOrder`、`runObj`、`restoreObj`、`closeOrder` 這些函式。
做法是 `lib.js` 的 `harness()`：複製一份 `index.html` 到 `tests/out/`，只多加一行讓測試可以呼叫裡面的函式；repo 裡的 `index.html` 不會被修改。

之後不管畫面怎麼重新設計，只要這些函式還在，`rules.test.js` 就應該繼續通過。
