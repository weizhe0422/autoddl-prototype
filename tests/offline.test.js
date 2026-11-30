/*
 * 離線版基本檢查：直接用瀏覽器開 index.html，不連網路也能用。
 *   資料檔沒有錯誤、範例單子看得到、可以執行、版本現況可以退版、
 *   模擬流程外修改、開單畫面列得出檔案、Preview SQL 帶授權、字型從本機載入、沒有任何對外連線。
 * 執行：node tests/offline.test.js
 */
const L = require('./lib');

(async () => {
  const T = L.reporter('離線版基本檢查');
  const {b, p, errs, net} = await L.open(L.url('index.html'));
  const U = L.ui(p, T);
  await p.waitForTimeout(500);

  await U.has(/9020/, '清單上看得到範例單 9020');
  await U.lacks(/資料檔有/, 'data.js 沒有格式錯誤');

  await U.step('照「下一步」執行一個物件', () => p.locator('.next .btn.go').click());
  await U.has(/執行成功/, '照「下一步」可以執行物件');

  await U.step('打開版本現況', async () => { await p.getByRole('button', {name:'版本現況'}).click(); await p.selectOption('#v-cid', 'C5678'); });
  await U.has(/部署前備份是流程外版本，需要先決定|退回部署前備份/, '版本現況：有部署前備份的物件提供退版入口（流程外備份要走例外）');

  await U.step('模擬有人直接修改線上', async () => {
    await p.getByRole('button', {name:'原型工具'}).click();
    await p.locator('.tools').getByRole('button', {name:'直接修改'}).click();
    await p.getByRole('button', {name:'原型工具'}).click();
  });
  await U.has(/有人直接修改/, '原型工具可以模擬流程外修改');

  await U.step('開單畫面', async () => {
    await p.getByRole('button', {name:'＋ 開單'}).click();
    await p.selectOption('#f-cid', 'C1234'); await p.selectOption('#f-fab', 'F99');
    await p.locator('input[value="CP-2410"]').check();
    await p.locator('input[data-bind="purpose"][value="keep"]').check();
    await p.selectOption('#f-tag', 'M1.1.0.0');
  });
  const files = await p.locator('.tree label.f .mono').allInnerTexts();
  T(files.length > 0, '開單：選好 Tag 後列出可以選的檔案', files.join('、'));
  T(!(await p.locator('.tree').innerText()).includes('F12'), '開單：別廠（F12）的資料夾不會出現');

  await U.step('Preview SQL', async () => {
    await p.getByRole('button', {name:'Order List'}).click();
    await p.getByRole('button', {name:'全部'}).click();
    await p.locator('tr.row', {hasText:'9020'}).click();
    await p.getByRole('button', {name:'SQL'}).first().click();
  });
  await U.has(/GRANT EXECUTE ON FEE_CALC_SP TO APP_READ_ROLE/, 'Preview SQL 顯示實際執行的 SQL，包含授權');

  const loaded = await p.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family));
  T(loaded.length > 0, '字型從本機 fonts/ 載入', [...new Set(loaded)].join('、'));

  await b.close();
  T.finish(errs, net);
})();
