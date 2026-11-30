/*
 * SOP 規則檢查：直接呼叫原型裡的函式，確認規則由程式邏輯保證（不靠畫面把按鈕藏起來）。
 * 檢查內容在 rules.page.js；對照文件是 docs/RULES.md。
 * 執行：node tests/rules.test.js
 */
const fs = require('fs'), path = require('path');
const L = require('./lib');

(async () => {
  const T = L.reporter('SOP 規則（函式層）');
  const {b, p, errs, net} = await L.open(L.harness('rules'));
  const body = fs.readFileSync(path.join(__dirname, 'rules.page.js'), 'utf8');
  try {
    T.lines(await p.evaluate(src => window.__ev('(() => {' + src + '\n})()'), body));
  } catch (e) {
    T(false, '檢查中斷', e.message.split('\n')[0]);
  }
  await b.close();
  T.finish(errs, net);
})();
