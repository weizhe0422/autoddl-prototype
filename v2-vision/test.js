/*
 * v2（時間線版）的測試：node v2-vision/test.js
 * 規則本身由舊版的 tests/rules.test.js 檢查（core.js 是從 index.html 原封不動抽出來的）。
 * 這裡檢查：core.js 是最新的、v2 的三個規則改動、兩個畫面的流程、每個畫面的按鈕數。
 */
const path = require('path'), { spawnSync } = require('child_process');
const { url, shot, open, reporter } = require('../tests/lib.js');
const T = reporter('v2 時間線版（全景、異動頁）');

(async () => {
  const chk = spawnSync(process.execPath, [path.join(__dirname, 'build-core.js'), '--check'], {encoding:'utf8'});
  T(chk.status === 0, 'core.js 和 index.html 的規則函式一致（沒有手動改過）', (chk.stderr || '').trim());

  const {b, p, errs, net} = await open(url('v2-vision/index.html'), {width:1300, height:900});
  const ev = s => p.evaluate(s);
  const go = (n, a) => p.evaluate(([n, a]) => go(n, a), [n, a]);
  const role = r => p.evaluate(r => { S.role = r; render(); }, r);
  /* 畫面上可以按的按鈕（不含「原型工具」），以及可以點的列／格子 */
  const count = () => p.evaluate(() => {
    const vis = el => el.offsetParent !== null && !el.closest('#tools');
    return {btn:[...document.querySelectorAll('button')].filter(vis).length, rows:[...document.querySelectorAll('[data-do="row"],[data-do="cell"],[data-do="obj"]')].filter(vis).length};
  });
  const text = () => p.locator('body').innerText();
  const counts = [];
  const note = async (label) => { const c = await count(); counts.push([label, c.btn, c.rows]); };
  const reset = () => ev("S = initState(); scan(); render();");

  /* ---------- 全景 ---------- */
  T(/流程外修改/.test(await text()) && (await ev("cellState('C5678','F77').cls")) === 'bad', '全景：資料裡 F77 的流程外修改，開啟時的掃描就標成異常');
  T((await ev("cellState('C1236','F77').word")) === '等人決定', '全景：有異動等主管簽核的格子是「等人決定」');
  await role('pri'); await note('全景（Principal）');
  await role('aud'); await note('全景（稽核／上層主管）');
  T((await count()).btn === 0, '稽核／上層主管在全景沒有任何按鈕');
  await role('eng');

  /* 定期掃描：有人直接改線上，掃描前看不到，掃描後變紅 */
  await ev("S.tcid='C2001'; S.tfab='F12'; S.tobj='FEE_CALC_SP'; act('tamper');");
  T((await ev("cellState('C2001','F12').cls")) === 'ok', '直接修改線上後，定期掃描還沒跑：格子仍是一致');
  await go('scan');
  T((await ev("cellState('C2001','F12').cls")) === 'bad' && /流程外修改/.test(await ev("cellState('C2001','F12').why")), '定期掃描跑完：格子變成異常，寫出流程外修改');
  await reset();

  /* 時間線：只有自己廠的版本；退回上一格 */
  await go('cell', 'C5678|F12'); await go('obj', 'SHIP_FEE');
  const line = await ev("lineOf('C5678','F12','SHIP_FEE').map(c => c.t).join(' → ')");
  T(/Tag M2\.3\.0\.0/.test(line), '時間線：F12 的 SHIP_FEE 有上一格和最近結案的版本', line);
  await note('全景：選了一個物件，準備退回上一格');
  const n0 = await ev('S.orders.length');
  await p.locator('#bar [data-do="rb"]').click();
  const rb = await ev("(o => ({p:o.purpose, fab:o.fab, sign:o.sign, cp:o.cp, from:o.objs[0].newKey === recOf('C5678','F12','SHIP_FEE').prev.key}))(order(V().id))");
  T((await ev('S.orders.length')) === n0 + 1 && rb.p === 'rollback' && rb.fab === 'F12' && rb.from && rb.sign === '待簽核' && !!rb.cp, '退回上一格：開出退版單，目標是 F12 自己的部署前備份，等主管簽核', JSON.stringify(rb));
  await reset();

  /* 線上有流程外修改：不能一鍵退版，要選版本、寫原因 */
  const dObj = await ev("Object.keys(V().drift).filter(k => k.indexOf('C5678|F77|') === 0).map(k => k.split('|')[2])[0]");
  await go('map'); await go('cell', 'C5678|F77'); await go('obj', dObj);
  const can = await ev(`canRollback('C5678','F77','${dObj}')`);
  if (!can){
    await p.locator('#bar [data-do="rb"]').click();
    T(/不能一鍵退版/.test(await text()) && await p.locator('#bar [data-do="rb"]').isDisabled(), '流程外修改的物件：要先選版本、寫原因，按鈕才能按');
    await p.locator('input[data-bind="rbt"][value="prev"]').check();
    await p.fill('textarea[data-bind="rbreason"]', '線上被直接修改，退回部署前備份');
    await p.locator('#bar [data-do="rb"]').click();
    T(!!(await ev('order(V().id) && order(V().id).exc')), '例外退版單：記下原因，流程外內容已存檔');
  } else T(true, '（F77 的流程外修改物件不能退版：' + can + '）');
  await reset();

  /* ---------- 開單頁：從 CP 單開始，平台帶好，只調整要改的 ---------- */
  await go('map');
  await note('全景（工程師，含「平台已經準備好的異動」）');
  await p.locator('[data-do="new"][data-arg="C5678|CP-2440"]').click();
  T(/開單/.test(await p.locator('#crumb').innerText()) && (await ev("V().view")) === 'new', '準備好的異動 →「檢視並開單」：打開開單頁');
  const nf = await ev("({tag:V().nf.tag, files:V().nf.files.map(objName)})");
  T(nf.tag === 'M2.3.0.0' && nf.files[0] === 'T_SHIP' && nf.files.indexOf('SHIP_FEE') > 0, '開單頁：平台帶入最新 M Tag 和合法檔案，資料表排第一', JSON.stringify(nf));
  await note('開單頁：平台帶好，等選目的');
  T(await p.locator('#bar [data-do="create"][data-arg="restore"]').isDisabled() && /PI Run 不能包含資料表/.test(await text()), '有資料表時，「開單：PI Run」不能按，並說明原因');
  T(!(await p.locator('#bar [data-do="create"][data-arg="keep"]').isDisabled()), '「開單：正式上線」可以按');
  T((await p.locator('input[data-bind="nffile"]').evaluateAll(els => els.map(e => e.value))).every(v => /\/(ALL|F77)\//.test(v)), '開單頁只列出 F77 和 ALL 的資料夾，沒有別廠');
  /* 取消勾選資料表 → PI Run 可以按 */
  await p.locator('input[data-bind="nffile"][value="MINOR/ALL/T_SHIP.sql"]').uncheck();
  T(!(await p.locator('#bar [data-do="create"][data-arg="restore"]').isDisabled()), '取消勾選資料表後，PI Run 可以按');
  await p.locator('input[data-bind="nffile"][value="MINOR/ALL/T_SHIP.sql"]').check();
  /* 調整順序：資料表和程式物件不能互換 */
  await p.locator('[data-do="nfrow"][data-arg="1"]').click();
  T(await p.locator('#bar [data-do="nfmv"][data-arg="-1"]').isDisabled(), '程式物件不能移到資料表前面（上移不能按）');
  await p.locator('#bar [data-do="nfdone"]').click();
  /* 換 Tag：檔案依新的 Tag 重新帶 */
  await p.selectOption('#nf-tag', 'M2.2.0.0');
  T((await ev("V().nf.tag")) === 'M2.2.0.0', '可以改選 Tag，檔案依新 Tag 重新帶入');
  await p.selectOption('#nf-tag', 'M2.3.0.0');
  await p.locator('#bar [data-do="create"][data-arg="keep"]').click();
  const st = await ev("(o => ({cp:o.cp, fab:o.fab, tag:o.tag, objs:o.objs.map(x => x.obj), purpose:o.purpose, sign:o.sign}))(order(V().id))");
  T(st.cp === 'CP-2440' && st.fab === 'F77' && st.tag === 'M2.3.0.0' && st.objs[0] === 'T_SHIP' && st.purpose === 'keep' && st.sign === '待簽核' && (await ev("V().view")) === 'chg', '開單：開出正式上線的異動，進到異動頁等主管簽核', JSON.stringify(st));
  await reset();
  /* 從上方「＋ 開單」進來：先選 CP 單 */
  await go('map'); await p.locator('#crumb [data-do="new"]').click();
  T(await p.locator('#bar [data-do="create"]').count() === 0 && /先選一張 Change Platform 單/.test(await p.locator('#bar').innerText()), '從「＋ 開單」進來：先選 CP 單，還沒有開單按鈕');
  await p.selectOption('#nf-cp', 'C1236|CP-2422');
  T((await ev("V().nf.fab")) === 'F99' && (await ev("V().nf.files.length")) > 0, '選了 CP 單：平台帶入廠和檔案');
  await role('mgr');
  T((await p.locator('#crumb [data-do="new"]').count()) === 0, '主管看不到「＋ 開單」');
  await role('eng'); await reset(); await go('map');

  /* ---------- 全景最上面：進行中的異動，點一下就進去執行 ---------- */
  T((await p.locator('a.oline').count()) === (await ev("S.orders.filter(o => !o.closed && o.sign !== '已駁回').length")), '全景最上面列出每一張進行中的異動');
  T(/輪到你/.test(await p.locator('a.oline').first().innerText()), '輪到工程師的異動排在最前面，標「輪到你」');
  await p.locator('a.oline[data-arg="9020"]').click();
  T((await ev("V().view")) === 'chg' && (await ev("V().id")) === '9020', '點一行就進到那張異動的異動頁');
  await go('map');

  /* ---------- 異動頁：9020（正式上線，一個 Fail） ---------- */
  await go('open', '9020');
  await note('異動頁：執行中（9020，6 個物件，一個 Fail）');
  T((await p.locator('#bar .btn.go').count()) === 1, '異動頁底部只有一個主要按鈕');
  T(/重新執行 #3 FEE_RULE_SP/.test(await p.locator('#bar').innerText()), '主要按鈕就是建議的下一步：重新執行 #3');
  /* Senior：點一列，同一個按鈕變成「執行這一個」 */
  await p.locator('[data-do="row"][data-arg="4"]').click();
  T(/執行這一個：#5 FEE_POST_SP/.test(await p.locator('#bar').innerText()), '點選第 5 列：同一個位置的按鈕變成「執行這一個：#5」');
  await p.locator('#bar .btn.go').click();
  T((await ev("order('9020').objs[4].st")) === 'Success' && (await ev("order('9020').log.some(l => /未照開單順序/.test(l[2]))")), '不照順序執行：成功，紀錄寫下「未照開單順序」');
  /* 其他做法 → 依序執行剩下的 */
  await p.locator('#bar [data-do="more"]').click();
  await p.locator('#bar .menu button', {hasText:'依序執行'}).click();
  T((await ev("order('9020').objs.every(x => x.st === 'Success')")), '其他做法 → 依序執行剩下的：全部 Success');
  T(/結案/.test(await p.locator('#bar .btn.go').innerText()), '全部完成後，主要按鈕變成「結案」');
  await note('異動頁：全部完成，可以結束');
  await p.locator('#bar .btn.go').click();
  T(await p.locator('#bar [data-do="closeDo"]').isDisabled(), '結束：沒填驗證結果和說明，不能確認');
  await p.locator('input[data-bind="cver"][value="pass"]').check();
  await p.fill('textarea[data-bind="cnote"]', '帳務抽查 20 筆正確');
  await p.locator('#bar [data-do="closeDo"]').click();
  T((await ev("order('9020').closed")) && (await ev("recOf('C2001','F99','FEE_RULE_SP').tag")) === 'M1.4.0.0', '結束：版本紀錄更新為 M1.4.0.0，時間線多一格');
  T((await ev("stepsOf(order('9020')).every(s => s.st === 'done')")), '六步全部打勾');
  await role('aud');
  T((await p.locator('#bar .btn').count()) === 0 && /唯讀：這一頁就是稽核證據/.test(await text()) && (await p.locator('details.log[open]').count()) === 1, '稽核／上層主管：同一頁、沒有按鈕、完整紀錄直接展開');
  await note('異動頁：稽核／上層主管看已結束的異動');
  await p.screenshot({path:shot('v2-audit.png'), fullPage:true});
  await role('eng'); await reset();

  /* ---------- 逾時：平台自動重查 ---------- */
  await go('open', '1234');
  await ev("S.next = 'Timeout'");
  await p.locator('#bar .btn.go').click();
  T((await ev("order('1234').objs[1].st")) === 'Success' && (await ev("order('1234').log.some(l => /平台自動查詢資料庫現況/.test(l[2]))")), '逾時：平台自動查詢資料庫現況，判定 Success，不用人按');
  await reset();
  await go('open', '1234');
  await ev("S.next = 'Timeout'; V().probeFail = true;");
  await p.locator('#bar .btn.go').click();
  T((await ev("order('1234').objs[1].st")) === 'Unknown' && /查詢資料庫現況/.test(await p.locator('#bar .btn.go').innerText()), '自動查詢也查不到：才變成工程師要按的「查詢資料庫現況」');
  await reset();

  /* ---------- 還原前發現線上被改過：Principal 也能決定 ---------- */
  await go('open', '1234');
  await ev("S.next = 'Success'");
  await p.locator('#bar .btn.go').click();                       /* 執行 YY_SP */
  await ev("S.tcid='C1234'; S.tfab='F99'; S.tobj='XXX_SP'; act('tamper');");
  await p.locator('[data-do="row"][data-arg="0"]').click();       /* 選 XXX_SP */
  await p.locator('#bar .btn.go').click();                       /* 還原這一個 → 被擋下送決定 */
  T((await ev("order('1234').objs[0].hold")), '還原前發現線上被改過：平台沒有覆蓋，送決定');
  await role('eng');
  T(!/核准覆蓋還原/.test(await p.locator('#bar').innerText()), '工程師看不到例外決定的按鈕');
  await role('pri');
  await note('異動頁：Principal 做例外決定（三選一）');
  T(await p.locator('#bar [data-arg="0|approve"]').isDisabled(), 'Principal：核准覆蓋還原要先寫原因');
  await p.locator('#bar [data-arg="0|keep"]').click();
  T((await ev("order('1234').objs[0].st")) === 'Kept' && (await ev("order('1234').log.some(l => l[1] === 'pri' && /保留現況/.test(l[2]))")), 'Principal 決定保留現況：紀錄寫的是 Principal');
  await reset();
  const fn = await ev(`(() => { const o = order('1234'), out = {}; ['eng','aud','mgr','pri'].forEach(r => { o.objs[0].hold = true; S.role = r; out[r] = decideHold(o, 0, 'keep', '').ok; }); S.role = 'eng'; return out; })()`);
  T(!fn.eng && !fn.aud && fn.mgr && fn.pri, '函式層：例外決定只有主管和 Principal 可以做（工程師、稽核都被擋）', JSON.stringify(fn));
  await reset();

  /* ---------- 主管簽核 ---------- */
  await role('mgr'); await go('open', '9012');
  await note('異動頁：主管簽核');
  await p.locator('#bar .btn.go').click();
  T((await ev("order('9012').sign")) === '已簽核', '主管：底部主要按鈕就是「簽核」');

  await p.screenshot({path:shot('v2-sign.png'), fullPage:true});
  T.note('按鈕數（不含原型工具）：');
  counts.forEach(c => T.note('  ' + c[0] + '：按鈕 ' + c[1] + '，可點的列／格子 ' + c[2]));
  await b.close();
  T.finish(errs, net);
})().catch(e => { console.error(e); process.exitCode = 1; });
