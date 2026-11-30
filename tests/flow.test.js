/*
 * 畫面流程：用範例資料從頭走一張 PI Run 單，中間刻意製造例外。
 *   開單（目的必選）→ 主管簽核 → Run 逾時（待確認）→ 查詢資料庫現況 →
 *   有人直接修改線上 → 還原被擋下 → 主管比對三份內容並核准覆蓋 → 還原 →
 *   結案（測試失敗、還原成功）→ 版本現況
 * 執行：node tests/flow.test.js      截圖在 tests/out/
 */
const L = require('./lib');

(async () => {
  const T = L.reporter('畫面流程（PI Run，含逾時與線上被改過）');
  const {b, p, errs, net} = await L.open(L.url('index.html'));
  const U = L.ui(p, T);
  const firstObj = async () => (await p.locator('#detail .objt tbody tr:not(.sub-row) .mono').first().innerText()).split('/').pop().replace(/\.[^.]+$/, '');

  /* 開單：第 2 步要選 Change Platform 單和目的，選完才會出現 Tag */
  await U.step('打開開單畫面', async () => {
    await p.getByRole('button', {name:'＋ 開單'}).click();
    await p.selectOption('#f-cid', 'C1234'); await p.selectOption('#f-fab', 'F99');
    await p.locator('input[value="CP-2410"]').check();
  });
  await U.has(/這張單的目的（必選）/, '開單：目的是必選的兩個選項');
  await U.has(/本輪已有 1 張單/, '開單：Change Platform 單旁邊顯示這一輪已有幾張單');
  T(!(await p.locator('#f-tag').count()), '開單：還沒選目的之前，不能選 Tag');
  await p.screenshot({path:L.shot('flow-1-open.png'), fullPage:true});
  await U.step('選目的、Tag、檔案並開單', async () => {
    await p.locator('input[data-bind="purpose"][value="restore"]').check();
    await p.selectOption('#f-tag', 'M1.1.0.0');
    await p.locator('input[data-bind="file"]:not([disabled])').first().check();
    await p.getByRole('button', {name:'開立 Auto DDL 單'}).click();
  });
  await U.has(/已開立 Auto DDL 單/, '開單完成，等主管簽核');

  /* 簽核 */
  await U.tool('主管 林經理');
  await U.step('主管簽核', () => p.locator('.next').getByRole('button', {name:'簽核', exact:true}).click());
  await U.tool('工程師 小陳');

  /* Run 逾時 → 待確認 → 查詢 */
  await U.tool('逾時（結果未確認）');
  await U.step('執行（模擬逾時）', () => p.locator('.next .btn.go').click());
  await U.has(/待確認/, '逾時：物件狀態顯示「待確認」');
  await p.screenshot({path:L.shot('flow-2-unknown.png'), fullPage:true});
  await U.step('查詢資料庫現況', () => p.locator('.next').getByRole('button', {name:'查詢資料庫現況'}).click());
  await U.has(/查詢後確認已部署/, '查詢後平台依實際內容判定成功');
  await U.tool('成功');

  /* 有人直接修改線上 → 還原被擋下 */
  await U.step('模擬有人直接修改線上物件', async () => {
    const name = await firstObj();
    await p.getByRole('button', {name:'原型工具'}).click();
    await p.locator('.tools select[data-bind="tcid"]').selectOption('C1234');
    await p.locator('.tools select[data-bind="tfab"]').selectOption('F99');
    await p.locator('.tools select[data-bind="tobj"]').selectOption(name);
    await p.locator('.tools').getByRole('button', {name:'直接修改'}).click();
    await p.getByRole('button', {name:'原型工具'}).click();
  });
  await U.step('工程師按還原', () => p.locator('#detail .objt').getByRole('button', {name:'還原', exact:true}).first().click());
  await U.has(/還原前核對擋下/, '還原前發現線上被改過：擋下，沒有覆蓋');

  /* 主管三選一 */
  await U.tool('主管 林經理');
  await U.has(/待主管決定/, '清單上看得到這張單在等主管決定');
  await U.step('主管打開決定視窗', () => p.locator('.next .btn').first().click());
  await U.has(/本輪還原基準/, '決定視窗列出三份內容');
  T(await p.getByRole('button', {name:'核准覆蓋還原'}).isDisabled(), '沒寫原因之前，不能按「核准覆蓋還原」');
  await p.screenshot({path:L.shot('flow-3-hold.png'), fullPage:true});
  await U.step('寫原因並核准', async () => { await p.fill('#h-reason', '臨時修補，可以覆蓋'); await p.getByRole('button', {name:'核准覆蓋還原'}).click(); });
  await U.tool('工程師 小陳');
  await U.has(/主管已核准覆蓋還原/, '工程師看到主管已核准');
  await U.step('依主管核准還原', () => p.locator('.next .btn.go').click());
  await U.has(/已存檔/, '被覆蓋的線上內容有存檔');

  /* 結案 */
  await U.step('打開結案視窗', () => p.locator('.next .btn.go').click());
  await U.has(/測試完成並還原/, '結案視窗：PI Run 的完成方式是「測試完成並還原」');
  T(await p.getByRole('button', {name:'確認結案'}).isDisabled(), '沒填測試結果與說明之前，不能確認結案');
  await p.screenshot({path:L.shot('flow-4-close.png'), fullPage:true});
  await U.step('填測試失敗並結案', () => U.close('fail', '計算錯誤，已還原'));
  await U.has(/結案結果/, '單子上顯示結案結果');
  await U.has(/測試失敗/, '保留「測試失敗、還原成功」這個事實');
  await U.has(/同一輪再開一張/, '結案後可以在同一輪再開一張單');
  await p.screenshot({path:L.shot('flow-5-closed.png'), fullPage:true});

  /* 版本現況 */
  await U.step('打開版本現況', () => p.getByRole('button', {name:'版本現況'}).click());
  for (const w of ['實際運行', '最新變更', '本輪還原基準', '最近結案']) await U.has(new RegExp(w), '版本現況每格分開顯示：' + w);
  await p.screenshot({path:L.shot('flow-6-version.png'), fullPage:true});

  await b.close();
  T.finish(errs, net);
})();
