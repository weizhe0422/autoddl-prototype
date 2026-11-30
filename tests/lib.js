/*
 * 測試共用工具：找到 Playwright 與瀏覽器、開啟原型、回報結果。
 * 所有路徑都以 repo 為準，不用改任何設定就能在別台電腦執行。
 *
 * 需要：Node.js 18 以上、Playwright（npm install playwright）、Chrome 或 Chromium。
 * 找不到時可以用環境變數指定：
 *   PLAYWRIGHT_PATH  Playwright 模組的位置
 *   CHROME_PATH      瀏覽器執行檔的位置
 */
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out');           // 截圖與暫存檔，不進版控

function loadPlaywright(){
  const tried = [];
  for (const c of [process.env.PLAYWRIGHT_PATH, 'playwright', 'playwright-core', '/opt/npm-tools/node_modules/playwright'].filter(Boolean)){
    try { return require(c); } catch (e) { tried.push(c); }
  }
  throw new Error('找不到 Playwright（試過：' + tried.join('、') + '）。請先執行 npm install playwright，或設定環境變數 PLAYWRIGHT_PATH。');
}

async function launch(){
  const { chromium } = loadPlaywright();
  const exe = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(f => fs.existsSync(f))[0];
  return chromium.launch(Object.assign({args:['--no-sandbox']}, exe ? {executablePath:exe} : {}));
}

/* repo 裡某個檔案的 file:// 網址 */
const url = rel => pathToFileURL(path.join(ROOT, rel)).href;

/* 截圖存放位置（自動建立資料夾） */
function shot(name){ fs.mkdirSync(OUT, {recursive:true}); return path.join(OUT, name); }

/*
 * 產生一份「測試用的原型」：內容和 index.html 完全相同，只多一行，讓測試可以直接呼叫原型裡的函式。
 * 不修改 repo 裡的 index.html。dataFile 可以換成別的資料檔（例如 data.template.js）。
 */
function harness(name, dataFile){
  const dir = path.join(OUT, 'harness-' + name);
  fs.mkdirSync(dir, {recursive:true});
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), i = html.lastIndexOf('})();');
  if (i < 0) throw new Error('index.html 的結構和預期不同，找不到主程式的結尾');
  fs.writeFileSync(path.join(dir, 'index.html'), html.slice(0, i) + 'window.__ev = c => eval(c);\n' + html.slice(i));
  fs.copyFileSync(path.join(ROOT, dataFile || 'data.js'), path.join(dir, 'data.js'));
  return pathToFileURL(path.join(dir, 'index.html')).href;
}

/* 開一個頁面，同時收集頁面錯誤與對外連線（離線版不應該有任何對外連線） */
async function open(target, viewport){
  const b = await launch();
  const ctx = await b.newContext({viewport:viewport || {width:1440, height:900}});
  const net = [], errs = [];
  ctx.on('request', r => { if (!r.url().startsWith('file:')) net.push(r.url()); });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(target);
  return {b, p, errs, net};
}

/* 回報：T(條件, 說明, 補充)；finish() 印出結果並決定結束代碼 */
function reporter(name){
  const lines = []; let fail = 0;
  const T = (ok, label, extra) => { if (!ok) fail++; lines.push((ok ? 'ok   ' : 'FAIL ') + label + (extra !== undefined && extra !== '' ? '  [' + extra + ']' : '')); };
  T.note = s => lines.push('     ' + s);
  T.lines = ls => ls.forEach(l => { if (/^FAIL/.test(l)) fail++; lines.push(l); });
  T.finish = (errs, net) => {
    if (errs && errs.length){ fail++; lines.push('FAIL 頁面出現錯誤：' + errs.slice(0, 3).join(' / ')); }
    if (net && net.length){ fail++; lines.push('FAIL 離線版不應該對外連線：' + net.slice(0, 3).join(' / ')); }
    const pass = lines.filter(l => /^ok/.test(l)).length;
    console.log('== ' + name + '：' + (fail ? '有 ' + fail + ' 項沒過' : '全部通過') + '（通過 ' + pass + ' 項）');
    console.log(lines.join('\n'));
    process.exitCode = fail ? 1 : 0;
  };
  return T;
}

/* 畫面操作的小幫手 */
function ui(p, T){
  const text = () => p.locator('body').innerText();
  return {
    has: async (re, label) => T(re.test(await text()), label),
    lacks: async (re, label) => T(!re.test(await text()), label),
    step: async (label, fn) => { try { await fn(); } catch (e) { T(false, label, e.message.split('\n')[0]); } },
    /* 在右下角「原型工具」裡按一個按鈕（切換身分、指定下一次 Run 的結果…） */
    tool: async name => {
      if (!(await p.locator('.tools').count())) await p.getByRole('button', {name:'原型工具'}).click();
      await p.locator('.tools').getByRole('button', {name:name, exact:true}).click();
      await p.getByRole('button', {name:'原型工具'}).click();
    },
    /* 結案視窗：選驗證／測試結果、寫說明、確認 */
    close: async (ver, note) => {
      await p.locator('input[data-bind="cver"][value="' + ver + '"]').check();
      await p.fill('#c-note', note);
      await p.getByRole('button', {name:'確認結案'}).click();
    }
  };
}

module.exports = {ROOT, OUT, url, shot, harness, open, reporter, ui};
