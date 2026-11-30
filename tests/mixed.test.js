/*
 * 程式物件與資料表開在同一張單：
 *   只有一個「開單」入口、資料表固定排最前面、PI Run 不能包含資料表、
 *   資料表全部成功之前，程式物件不能執行。
 * 執行：node tests/mixed.test.js
 */
const L = require('./lib');

(async () => {
  const T = L.reporter('程式物件＋資料表同一張單');
  const {b, p, errs, net} = await L.open(L.url('index.html'));
  const U = L.ui(p, T);

  const nav = (await p.locator('.side').innerText()).replace(/\n/g, ' | ');
  T(/＋ 開單/.test(nav) && !/Major|Minor|Proc\/View/.test(nav), '導覽列只有一個「＋ 開單」入口', nav);

  await U.step('選 C5678 · F77 · CP-2440 · 正式上線 · M2.3.0.0', async () => {
    await p.getByRole('button', {name:'＋ 開單'}).click();
    await p.selectOption('#f-cid', 'C5678'); await p.selectOption('#f-fab', 'F77');
    await p.locator('input[value="CP-2440"]').check();
    await p.locator('input[data-bind="purpose"][value="keep"]').check();
    await p.selectOption('#f-tag', 'M2.3.0.0');
  });
  const tree = (await p.locator('.tree').innerText()).replace(/\n/g, ' ');
  T(/程式物件/.test(tree) && /資料表/.test(tree), '檔案樹用「程式物件／資料表」標示 /MAJOR 與 /MINOR', tree);

  await U.step('兩個資料夾全選', async () => {
    for (const v of ['MAJOR/', 'MINOR/']){ const c = p.locator('input[data-bind="dir"][value="' + v + '"]'); if (await c.count() && await c.isEnabled()) await c.check(); }
  });
  const order = (await p.locator('.planlist li .mono').allInnerTexts()).map(x => x.split('\n')[0]);
  T(order.join(',') === 'T_SHIP,SHIP_FEE', '資料表自動排在最前面', order.join(' → '));

  await U.step('改成 PI Run', () => p.locator('input[data-bind="purpose"][value="restore"]').check());
  await U.has(/PI Run 不能包含資料表/, 'PI Run 不能包含資料表');
  T(await p.getByRole('button', {name:'開立 Auto DDL 單'}).isDisabled(), 'PI Run 含資料表時不能開單');
  await p.locator('input[data-bind="purpose"][value="keep"]').check();
  await p.screenshot({path:L.shot('mixed-1-open.png'), fullPage:true});

  await U.step('開單', () => p.getByRole('button', {name:'開立 Auto DDL 單'}).click());
  await U.has(/程式物件 \+ 資料表 · 單號/, '單子標題顯示「程式物件 + 資料表」');

  await U.tool('主管 林經理');
  await U.step('主管簽核', () => p.locator('.next').getByRole('button', {name:'簽核', exact:true}).click());
  await U.tool('工程師 小陳');

  await U.step('跳過資料表，直接 Run 程式物件', async () => {
    const rows = p.locator('#detail .objt tbody tr:not(.sub-row)'), n = await rows.count();
    for (let i = 0; i < n; i++){ if (/SHIP_FEE\.prc/.test(await rows.nth(i).innerText())){ await rows.nth(i).getByRole('button', {name:'Run'}).click(); break; } }
  });
  await U.has(/資料表還沒全部成功/, '資料表全部成功之前，程式物件被執行前檢查擋下');
  await p.screenshot({path:L.shot('mixed-2-blocked.png'), fullPage:true});

  await b.close();
  T.finish(errs, net);
})();
