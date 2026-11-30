/*
 * 第二版介面（v2/index.html）的檢查：
 *   1. v2 的規則程式和現在這版完全相同（改了 index.html 之後有沒有重新執行 node v2/build.js）
 *   2. 同一份 SOP 規則檢查（rules.page.js）在 v2 裡也全部通過
 *   3. 畫面流程：開始一次異動 → 主管簽核 → 依序執行 → 結案 → 證據頁、版本現況、本週摘要
 *   4. 盤點執行中畫面的按鈕數，和現在這版對照
 * 執行：node tests/v2.test.js      截圖在 tests/out/
 */
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const L = require('./lib');

const V2 = path.join(L.ROOT, 'v2', 'index.html');

/* 測試用的 v2：內容相同，只多一行讓測試可以直接呼叫裡面的函式 */
function harnessV2(){
  const dir = path.join(L.OUT, 'harness-v2');
  fs.mkdirSync(path.join(dir, 'v2'), {recursive:true});
  const html = fs.readFileSync(V2, 'utf8'), i = html.lastIndexOf('})();');
  fs.writeFileSync(path.join(dir, 'v2', 'index.html'), html.slice(0, i) + 'window.__ev = c => eval(c);\n' + html.slice(i));
  fs.copyFileSync(path.join(L.ROOT, 'data.js'), path.join(dir, 'data.js'));
  return pathToFileURL(path.join(dir, 'v2', 'index.html')).href;
}

/* 數出某個區塊裡看得到、可以點的東西（不含原型工具和標成「原型」的按鈕） */
const COUNT = sel => {
  const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const skip = el => (el.tagName !== 'SUMMARY' && el.closest('details:not([open])')) || el.closest('.tools') || el.closest('.proto') || el.classList.contains('tools-btn') || el.classList.contains('modal-bg');
  const root = document.querySelector(sel); if (!root) return null;
  const all = [...root.querySelectorAll('[data-do], [data-v], summary, select, input, textarea')].filter(el => vis(el) && !skip(el));
  const rows = all.filter(el => el.tagName === 'TR');
  return {buttons:all.length - rows.length, rows:rows.length, labels:all.filter(el => el.tagName !== 'TR').map(el => (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 30))};
};

(async () => {
  const T = L.reporter('第二版介面（v2）');

  /* 1. 規則程式和現在這版相同 */
  const v1 = fs.readFileSync(path.join(L.ROOT, 'index.html'), 'utf8'), v2 = fs.readFileSync(V2, 'utf8');
  const s = v1.indexOf('<script>\n(function(){'), m = v1.indexOf('/* ================= 投影片嵌入模式');
  T(s > 0 && m > s && v2.indexOf(v1.slice(s + 9, m)) >= 0, 'v2 的規則程式和現在這版完全相同（改了 index.html 要重新執行 node v2/build.js）');

  /* 2. 同一份 SOP 規則檢查 */
  {
    const {b, p, errs} = await L.open(harnessV2());
    const body = fs.readFileSync(path.join(__dirname, 'rules.page.js'), 'utf8');
    let lines = [];
    try { lines = await p.evaluate(src => window.__ev('(() => {' + src + '\n})()'), body); } catch (e) { T(false, '規則檢查中斷', e.message.split('\n')[0]); }
    const fail = lines.filter(l => /^FAIL/.test(l));
    T(lines.length > 100 && !fail.length, 'SOP 規則檢查在 v2 裡全部通過', lines.length - fail.length + '／' + lines.length + (fail.length ? '；' + fail[0] : ''));
    T(!errs.length, '規則檢查時頁面沒有錯誤', errs[0]);
    await b.close();
  }

  /* 3. 畫面流程 */
  const {b, p, errs, net} = await L.open(L.url('v2/index.html'));
  const U = L.ui(p, T);
  const role = async name => { await p.locator('.tools-btn').click(); await p.locator('.tools').getByRole('button', {name:name, exact:true}).click(); await p.locator('.tools-btn').click(); };

  await U.has(/你有 3 件事要處理/, '工程師首頁是「待我處理」，每件事一張卡片');
  T(await p.locator('.vcard').first().locator('.btn').count() === 1, '每張卡片只有一個按鈕（那件事的下一步）');
  T(await p.locator('#vnav button').count() === 3, '導覽列只有 3 個頁面');

  await U.step('開始一次異動：選 Change Platform 單和目的', async () => {
    await p.getByRole('button', {name:'開始一次異動'}).click();
    T(!(await p.locator('input[name="vpur"]').count()), '還沒選 Change Platform 單之前，看不到目的');
    await p.locator('input[value="C5678|CP-2440"]').check();
    T(!(await p.locator('#v-tag').count()), '目的沒有預設值：還沒選目的之前，看不到計畫');
    await p.locator('input[name="vpur"][value="keep"]').check();
  });
  T(await p.locator('#v-tag').inputValue() === 'M2.3.0.0', 'Tag 預設帶入最新的 M Tag', await p.locator('#v-tag').inputValue());
  const plan = await p.locator('.vplan li').allInnerTexts();
  T(plan.some(t => /簽核時主管會看到/.test(t)), '計畫裡標出線上有流程外修改的物件（F77 的 SHIP_FEE）');
  T(plan.length >= 1 && /T_SHIP/.test(plan[0]), '平台排好計畫：資料表排在最前面', plan.map(t => t.split('\n')[1]).join('、'));
  await p.screenshot({path:L.shot('v2-1-start.png'), fullPage:true});
  await U.step('送主管簽核', async () => { await p.getByRole('button', {name:'送主管簽核'}).click(); });
  await U.has(/等主管簽核/, '開單後直接到這次異動的頁面，狀態是等主管簽核');
  await U.has(/Change Platform 單 CP-2440/, '異動頁同時顯示 Change Platform 單號');

  await role('主管 林經理');
  await U.has(/打開並簽核/, '主管的待我處理：簽核要先打開看差異');
  await U.step('主管簽核', async () => { await p.locator('.vcard', {hasText:'CP-2440'}).getByRole('button', {name:'打開並簽核'}).click(); await p.locator('.next').getByRole('button', {name:'簽核', exact:true}).click(); });
  await U.has(/執行中/, '簽核後變成執行中');

  await role('工程師 小陳');
  await U.step('工程師打開這次異動，依序執行', async () => {
    await p.locator('.vcard', {hasText:'CP-2440'}).locator('.vlink').click();
    const n = await p.locator('.next .btn').count();
    if (n > 1) { await p.locator('.next').getByRole('button', {name:/依序執行/}).click(); await p.getByRole('button', {name:'確認執行'}).click(); }
    else await p.locator('.next .btn.go').click();
  });
  await U.step('點一列打開物件抽屜', async () => { await p.locator('tr.vrowc').first().click(); });
  T(await p.locator('.vdraw').count() === 1 && /看 SQL/.test(await p.locator('.vdraw').innerText()), '點一列：抽屜裡有差異、SQL 和這個物件的紀錄');
  await p.screenshot({path:L.shot('v2-2-drawer.png'), fullPage:true});
  await U.step('關閉抽屜並結案', async () => {
    await p.locator('.vdraw').getByRole('button', {name:'關閉'}).click();
    await p.locator('.next').getByRole('button', {name:'結案'}).click();
    await U.close('pass', '抽查運費計算正確');
  });
  await U.has(/已結案：完成並保留新版/, '結案後狀態寫成白話');

  await role('上三層主管／稽核');
  await U.has(/本週摘要/, '上三層主管與稽核的首頁是本週摘要');
  T(await p.locator('#vnav button').count() === 3, '主管與稽核的導覽列也只有 3 個頁面');
  await U.step('從摘要打開這次異動的證據', async () => { await p.locator('.vexl li', {hasText:'CP-2440'}).getByRole('button', {name:'打開'}).click(); });
  for (const q of ['誰核准的', '改了哪些物件', '改之前是什麼', '結果有沒有驗證', '有沒有例外'])
    T((await p.locator('.vev').innerText()).indexOf(q) >= 0, '證據頁回答：' + q);
  T(!(await p.locator('.next').count()), '上三層主管與稽核看不到任何操作按鈕（只有匯出）');
  await p.screenshot({path:L.shot('v2-3-evidence.png'), fullPage:true});

  /* 版本現況：重新整理回到範例資料（上面那張單已經把 F77 的流程外修改覆蓋掉了） */
  await p.evaluate(() => { location.reload(); });
  await p.waitForSelector('.vcard');
  await U.step('版本現況：有問題的格子排在最前面', async () => { await p.locator('#vnav').getByRole('button', {name:'版本現況'}).click(); });
  await U.has(/需要注意/, '版本現況先列出需要注意的格子');
  await U.step('點流程外修改的格子', async () => { await p.locator('.vcell.drift').first().click(); });
  await U.has(/線上被改過，走例外退版/, '流程外修改的格子只有一個出口：例外退版');

  /* 4. 執行中畫面的按鈕數（範例單 9020，6 個物件，其中 1 個 Fail） */
  await p.locator('#vnav').getByRole('button', {name:'待我處理'}).click();
  await p.locator('.vcard', {hasText:'CP-2430'}).locator('.vlink').click();
  const c = await p.evaluate(COUNT, '#vmain');
  T(c && c.buttons <= 4, '執行中畫面（9020）按鈕不超過 4 個，另外 6 列可以點開', c && (c.buttons + ' 個：' + c.labels.join('、') + '；可點的列 ' + c.rows));
  await p.screenshot({path:L.shot('v2-4-running.png'), fullPage:true});

  await b.close();
  T.finish(errs, net);
})();
