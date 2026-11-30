/*
 * 換資料：用 data.template.js（最小範本）取代 data.js，原型要能正常開啟並開單；
 * 資料檔寫錯時，畫面要直接說哪裡有問題。
 * 執行：node tests/template.test.js
 */
const fs = require('fs'), path = require('path');
const L = require('./lib');

(async () => {
  const T = L.reporter('換成自己的資料（data.template.js）');

  /* 1. 最小範本：能開、能開單 */
  let s = await L.open(L.harness('template', 'data.template.js'));
  let U = L.ui(s.p, T);
  await U.lacks(/資料檔有/, '最小範本沒有格式錯誤');
  await U.step('用範本資料開單', async () => {
    await s.p.getByRole('button', {name:'＋ 開單'}).click();
    await s.p.selectOption('#f-cid', 'C0001'); await s.p.selectOption('#f-fab', 'F01');
    await s.p.locator('input[value="CP-0001"]').check();
    await s.p.locator('input[data-bind="purpose"][value="keep"]').check();
    await s.p.selectOption('#f-tag', 'M1.1.0.0');
    await s.p.locator('input[data-bind="file"]:not([disabled])').first().check();
    await s.p.getByRole('button', {name:'開立 Auto DDL 單'}).click();
  });
  await U.has(/已開立 Auto DDL 單/, '用最小範本的資料可以開單');
  await s.b.close();
  const e1 = s.errs, n1 = s.net;

  /* 2. 寫錯的資料檔：單子指到不存在的 CID */
  const bad = path.join(L.OUT, 'data.bad.js');
  fs.writeFileSync(bad, fs.readFileSync(path.join(L.ROOT, 'data.template.js'), 'utf8').replace('"orders": []', '"orders": [ { "id": "1", "date": "2026-11-30", "cid": "C9999", "fab": "F01", "tag": "M1.0.0.0", "cp": "CP-0001", "sign": "待簽核", "objects": [] } ]'));
  s = await L.open(L.harness('bad', path.relative(L.ROOT, bad)));
  U = L.ui(s.p, T);
  await U.has(/資料檔有/, '資料檔寫錯時，畫面直接顯示錯誤');
  await U.has(/C9999/, '錯誤訊息指出是哪一筆（找不到 CID C9999）');
  await s.b.close();

  T.finish(e1.concat(s.errs), n1.concat(s.net));
})();
