/*
 * 已結案之後的退版（從 Order List）：
 *   把範例單 9020 跑完並結案 → 「退回這張單部署前的版本」→ 開出退版單（照部署順序倒過來）→
 *   主管簽核 → 執行 → 結案 → 版本現況的最近結案變成退版單。
 * 接著從版本現況退單一物件：一般退版、線上有流程外修改的例外退版。
 * 執行：node tests/rollback.test.js
 */
const L = require('./lib');

(async () => {
  const T = L.reporter('已結案之後的退版');
  const {b, p, errs, net} = await L.open(L.url('index.html'));
  const U = L.ui(p, T);

  /* 一直按「下一步」的主要按鈕，直到結案 */
  const runToClose = async note => {
    for (let i = 0; i < 12; i++){
      const go = p.locator('.next .btn.go');
      if (!(await go.count())) break;
      const label = await go.innerText();
      await go.click();
      if (/結案/.test(label)){ await U.close('pass', note); break; }
      const c = p.getByRole('button', {name:'確認執行'});
      if (await c.count()) await c.click();
    }
  };

  await U.step('把範例單 9020 跑完並結案', () => runToClose('驗證通過（測試）'));
  await U.has(/9020 已結案/, '9020 只按「下一步」就能跑完並結案');

  await p.getByRole('button', {name:'全部'}).click();
  await p.locator('tr.row', {hasText:'9020'}).click();
  await U.has(/退回這張單部署前的版本（6 個）/, '已結案的單提供「退回這張單部署前的版本」');

  await U.step('打開退版視窗', () => p.locator('.next').getByRole('button', {name:/退回這張單部署前的版本/}).click());
  await p.screenshot({path:L.shot('rollback-1-dialog.png')});
  await U.step('開立退版單', () => p.getByRole('button', {name:/開立退版單/}).click());
  await U.has(/已開立退版單 9021/, '開出退版單 9021，等主管簽核');

  const seq = (await p.locator('#detail .objt tbody tr:not(.sub-row) td:nth-child(3) .mono').allInnerTexts()).map(x => x.split('/').pop());
  T(seq.join(',') === 'V_FEE_DAILY.sql,FEE_POST_SP.sp,FEE_RATE_FN.fnc,FEE_RULE_SP.sp,V_FEE_SUM.sql,FEE_CALC_SP.sp', '退版單照部署順序倒過來排', seq.join(' → '));

  await U.tool('主管 林經理');
  await U.has(/不審內容/, '主管看到這是退版單：不審內容');
  await U.step('主管簽核', () => p.locator('.next').getByRole('button', {name:'簽核', exact:true}).click());
  await U.tool('工程師 小陳');

  await U.step('執行退版單並結案', () => runToClose('退版後驗證正常（測試）'));
  await U.has(/9021 已結案/, '退版單跑完並結案');

  await p.getByRole('button', {name:'版本現況'}).click();
  await p.selectOption('#v-cid', 'C2001');
  const cells = ((await p.locator('main').innerText()).match(/最近結案\s*Tag 部署前備份 · 單號 9021/g) || []).length;
  T(cells === 6, '版本現況：6 個物件的最近結案都變成退版單 9021', cells + ' 個');

  /* 從版本現況退單一物件：一般退版，以及線上有流程外修改的例外退版 */
  await p.selectOption('#v-cid', 'C5678');
  await U.step('版本現況：一般退版', async () => {
    await p.getByRole('button', {name:/^退回部署前備份/}).first().click();
    await p.getByRole('button', {name:'開立退版單', exact:true}).click();
  });
  await U.has(/已開立退版單 9022/, '版本現況：單一物件可以開退版單，不用選版本');
  await p.getByRole('button', {name:'版本現況'}).click();
  await p.selectOption('#v-cid', 'C5678');
  await U.step('版本現況：例外退版', async () => {
    await p.getByRole('button', {name:'線上有流程外修改，需要先決定'}).first().click();
    T(await p.getByRole('button', {name:'開立例外退版單'}).isDisabled(), '例外退版：沒選版本、沒寫原因之前不能開單');
    await p.locator('input[data-bind="rbt"]').first().check();
    await p.fill('#rb-reason', '線上的臨時修改要撤掉（測試）');
    await p.screenshot({path:L.shot('rollback-2-exception.png')});
    await p.getByRole('button', {name:'開立例外退版單'}).click();
  });
  await U.has(/已開立例外退版單 9023/, '例外退版：選了版本、寫了原因才開得出單');
  await U.has(/已存檔/, '例外退版：流程外的內容存檔在單子上');

  await b.close();
  T.finish(errs, net);
})();
