/*
 * 盤點目前畫面上有哪些可以按、可以填的東西（討論「按鈕越少越好」時的基準）。
 * 做法：用範例資料把原型帶到各個狀態，數出畫面上看得到的按鈕與輸入欄位。
 * 「原型工具」只是示範用的，不算在內。
 *
 * 執行：node tests/ui-inventory.js
 * 結果會寫回 docs/UI-INVENTORY.md 裡「自動產生」的那一段，其他文字不會動。
 */
const fs = require('fs'), path = require('path');
const L = require('./lib');
const DOC = path.join(L.ROOT, 'docs', 'UI-INVENTORY.md'), A = '<!-- 自動產生：開始 -->', B = '<!-- 自動產生：結束 -->';

/* 在瀏覽器裡執行：把原型帶到某個狀態 */
const SETUP = `
  const proc = (n, v) => 'CREATE OR REPLACE PROCEDURE ' + n + ' IS\\nBEGIN\\n  NULL; -- ' + v + '\\nEND;';
  const fresh = () => { S = initState(); S.modal = null; };
  const mk = (cid, fab, cp, purpose, tag, files) => { S.role = 'eng'; S.form = {type:'', cid, fab, cp, purpose, tag, files}; const r = createOrder(); if (!r.ok) throw new Error(r.msg); S.form = {type:'', cid:'', fab:'', cp:'', purpose:'', tag:'', files:[]}; return order(S.sel); };
  const sign = o => { S.role = 'mgr'; signOrder(o, true); S.role = 'eng'; };
  const show = (page, role) => { S.page = page; S.role = role || 'eng'; S.flt = 'open'; render(); };
  /* 示範單：C1234 · F99 · CP-2410 · M1.1.0.0，取前兩個可以部署的程式物件 */
  const demo = purpose => { fresh(); const f = {cid:'C1234', fab:'F99', cp:'CP-2410', tag:'M1.1.0.0'};
    const files = filesFor(f).filter(p => fileCheck(f, p)[0] !== 0 && kindOfContent(tagsOf(f.cid)[f.tag][p]) !== 'TABLE').slice(0, 2);
    return mk(f.cid, f.fab, f.cp, purpose, f.tag, files); };
  const tamperObj = (o, i) => setLive(o.cid, o.fab, o.objs[i].obj, intern(src(liveOf(o.cid, o.fab, o.objs[i].obj)).join('\\n') + '\\n-- 線上直接修改'));
`;

/* 每個狀態：名稱、身分、怎麼到達、要數哪個區塊 */
const STATES = [
  ['導覽列（每一頁都有）', '工程師', `fresh(); show('list');`, '#side'],
  ['Order List：清單', '工程師', `fresh(); show('list'); S.flt = 'mine'; render();`, '#main > section:not(#detail)'],
  ['單子明細：等主管簽核', '工程師', `const o = demo('keep'); show('list');`, '#detail'],
  ['單子明細：等主管簽核', '主管', `const o = demo('keep'); show('list', 'mgr');`, '#detail'],
  ['單子明細：執行中（範例單 9020，6 個物件，其中 1 個 Fail）', '工程師', `fresh(); S.sel = '9020'; show('list');`, '#detail'],
  ['單子明細：被執行前檢查擋下', '工程師', `const o = demo('keep'); sign(o); tamperObj(o, 0); runObj(o, 0); show('list');`, '#detail'],
  ['單子明細：Run 逾時，結果待確認', '工程師', `const o = demo('keep'); sign(o); S.next = 'Timeout'; runObj(o, 0); S.next = 'Success'; show('list');`, '#detail'],
  ['單子明細：PI Run 已部署，等還原', '工程師', `const o = demo('restore'); sign(o); o.objs.forEach((x, i) => runObj(o, i)); show('list');`, '#detail'],
  ['單子明細：還原前發現線上被改過', '主管', `const o = demo('restore'); sign(o); runObj(o, 0); tamperObj(o, 0); restoreObj(o, 0); show('list', 'mgr');`, '#detail'],
  ['視窗：主管決定（三份內容、三個選項）', '主管', `const o = demo('restore'); sign(o); runObj(o, 0); tamperObj(o, 0); restoreObj(o, 0); show('list', 'mgr'); act('holdDlg', '0');`, '.modal'],
  ['單子明細：全部 Success，可以結案', '工程師', `const o = demo('keep'); sign(o); o.objs.forEach((x, i) => runObj(o, i)); show('list');`, '#detail'],
  ['視窗：依序執行的確認', '工程師', `const o = demo('keep'); sign(o); show('list'); act('confirmRun');`, '.modal'],
  ['視窗：結案（完成並保留新版）', '工程師', `const o = demo('keep'); sign(o); o.objs.forEach((x, i) => runObj(o, i)); show('list'); act('closeDlg', 'done');`, '.modal'],
  ['視窗：結案（中止或部分完成）', '工程師', `const o = demo('keep'); sign(o); runObj(o, 0); show('list'); act('closeDlg', 'partial');`, '.modal'],
  ['單子明細：已結案', '工程師', `const o = demo('keep'); sign(o); o.objs.forEach((x, i) => runObj(o, i)); closeOrder(o, {out:'done', ver:'pass', note:'驗證通過', reason:''}); S.sel = o.id; show('list'); S.flt = 'all'; render();`, '#detail'],
  ['視窗：退回這張單部署前的版本', '工程師', `const o = demo('keep'); sign(o); o.objs.forEach((x, i) => runObj(o, i)); closeOrder(o, {out:'done', ver:'pass', note:'驗證通過', reason:''}); S.sel = o.id; show('list'); act('rborder');`, '.modal'],
  ['視窗：紀錄', '工程師', `fresh(); S.sel = '9020'; show('list'); act('log');`, '.modal'],
  ['視窗：比對線上（逐行差異）', '工程師', `fresh(); S.sel = '9020'; show('list'); act('diff', '0');`, '.modal'],
  ['視窗：Preview SQL', '工程師', `fresh(); S.sel = '9020'; show('list'); act('preview', '0');`, '.modal'],
  ['開單：剛打開', '工程師', `fresh(); show('open');`, '#main'],
  ['開單：全部選完（2 個檔案）', '工程師', `fresh(); S.form = {type:'', cid:'C5678', fab:'F77', cp:'CP-2440', purpose:'keep', tag:'M2.3.0.0', files:['MINOR/ALL/T_SHIP.sql', 'MAJOR/ALL/SHIP_FEE.prc']}; show('open');`, '#main'],
  ['檔案與 MR：剛打開', '工程師', `fresh(); show('files');`, '#main'],
  ['檔案與 MR：選好 branch、上傳了一個檔案', '工程師', `fresh(); const e = edState(); e.cid = 'C1234'; e.branch = 'master'; const f = edFiles(); e.cur = Object.keys(f).filter(p => /XXX_SP/.test(p))[0]; e.chg[e.cur] = textOf(f[e.cur]) + '\\n-- 修改'; show('files');`, '#main'],
  ['檔案與 MR：有一筆緊急修正等審核', '主管', `fresh(); const e = edState(); e.cid = 'C1234'; e.branch = 'master'; const f = edFiles(); e.cur = Object.keys(f).filter(p => /XXX_SP/.test(p))[0]; e.chg[e.cur] = textOf(f[e.cur]) + '\\n-- 修改'; e.seen = {[e.cur]:true}; e.msg = '緊急修正'; e.urg = true; act('mrsubmit'); show('files', 'mgr');`, '#main'],
  ['版本現況', '工程師', `fresh(); S.vcid = 'C5678'; show('ver');`, '#main'],
  ['視窗：退版（一般）', '工程師', `fresh(); S.vcid = 'C5678'; show('ver'); act('rbopen', 'C5678|F12|SHIP_FEE');`, '.modal'],
  ['視窗：退版（線上有流程外修改的例外）', '工程師', `fresh(); S.vcid = 'C5678'; show('ver'); act('rbopen', 'C5678|F77|SHIP_FEE');`, '.modal']
];

/* 在瀏覽器裡執行：數出某個區塊裡看得到的按鈕與輸入欄位 */
const COLLECT = sel => {
  const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const skip = el => el.closest('.tools') || el.classList.contains('tools-btn') || el.classList.contains('modal-bg');
  const clean = s => (s || '').trim().replace(/\s+/g, ' ');
  const out = {buttons:[], inputs:[], missing:false};
  const roots = [...document.querySelectorAll(sel)];
  if (!roots.length){ out.missing = true; return out; }
  roots.forEach(root => {
    root.querySelectorAll('[data-do]').forEach(el => {
      if (!vis(el) || skip(el)) return;
      let t = clean(el.innerText).slice(0, 40) || el.getAttribute('aria-label') || el.title || '（圖示）';
      if (el.tagName === 'TR') t = '（點一列選取單子）';
      out.buttons.push({t:t, off:!!el.disabled});
    });
    root.querySelectorAll('select, input, textarea').forEach(el => {
      if (!vis(el) || skip(el) || el.hasAttribute('data-do')) return;
      const lab = clean(((el.labels && el.labels[0] && el.labels[0].innerText) || '').trim().split('\n')[0]) || el.getAttribute('aria-label') || el.placeholder || '';
      const kind = el.tagName === 'SELECT' ? '下拉選單' : el.tagName === 'TEXTAREA' ? '文字' : ({radio:'單選', checkbox:'勾選', file:'上傳檔案', text:'文字', search:'搜尋'})[el.type] || el.type;
      out.inputs.push({t:kind + (lab ? '「' + lab.slice(0, 24) + '」' : ''), off:!!el.disabled});
    });
  });
  return out;
};

const tally = list => { const m = new Map(); list.forEach(x => { const k = x.t + (x.off ? '（不能按）' : ''); m.set(k, (m.get(k) || 0) + 1); }); return [...m].map(([k, n]) => '`' + k.replace(/`/g, "'") + '`' + (n > 1 ? ' ×' + n : '')); };

(async () => {
  const {b, p, errs} = await L.open(L.harness('inventory'));
  const rows = [], detail = [];
  for (const [name, role, setup, sel] of STATES){
    let c;
    try {
      await p.evaluate(code => window.__ev('(() => {' + code + '\n})()'), SETUP + setup);
      c = await p.evaluate(COLLECT, sel);
    } catch (e) { c = {buttons:[], inputs:[], missing:true, err:e.message.split('\n')[0]}; }
    if (c.missing) console.log('!! 無法到達：' + name + (c.err ? '（' + c.err + '）' : ''));
    const bt = tally(c.buttons), it = tally(c.inputs);
    rows.push('| ' + name + ' | ' + role + ' | ' + c.buttons.length + ' | ' + bt.length + ' | ' + c.inputs.length + ' |');
    detail.push('**' + name + '（' + role + '）**\n\n- 按鈕：' + (bt.join('、') || '沒有') + '\n- 輸入：' + (it.join('、') || '沒有'));
  }
  await b.close();
  const md = '以下由 `tests/ui-inventory.js` 用範例資料產生（不含右下角的「原型工具」）。\n「按鈕數」是畫面上看得到、可以點的數量（表格每一列的按鈕都算）；「種類」是把相同文字的按鈕算成一種。\n\n' +
    '| 畫面／狀態 | 身分 | 按鈕數 | 種類 | 輸入欄位 |\n|---|---|---:|---:|---:|\n' + rows.join('\n') + '\n\n### 每個狀態實際有哪些按鈕\n\n' + detail.join('\n\n') + '\n';
  if (errs.length) console.log('頁面錯誤：', errs);
  const doc = fs.existsSync(DOC) ? fs.readFileSync(DOC, 'utf8') : '';
  const i = doc.indexOf(A), j = doc.indexOf(B);
  if (i < 0 || j < i){ console.log(md); console.log('\n（docs/UI-INVENTORY.md 裡找不到「自動產生」的標記，所以只印出結果，沒有寫檔）'); return; }
  fs.writeFileSync(DOC, doc.slice(0, i + A.length) + '\n\n' + md + '\n' + doc.slice(j));
  console.log('已更新 docs/UI-INVENTORY.md（' + STATES.length + ' 個狀態）');
})();
