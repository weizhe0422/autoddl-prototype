/*
 * 產生 v2/index.html（第二版介面原型）。
 *
 * 第二版只換畫面，規則完全沿用現在這版：
 * 這個腳本從上一層的 index.html 取出樣式和程式（規則函式、act()、各種視窗），
 * 再加上 v2/src/ 裡的新畫面，合成一個可以離線開啟的 v2/index.html。
 *
 * 現在這版的規則有改動時，重新執行一次：node v2/build.js
 * 產生的 v2/index.html 也放進版控，這樣不用安裝任何東西就能直接開啟。
 */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), SRC = path.join(__dirname, 'src');
const v1 = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const cut = (s, a, b, from) => { const i = s.indexOf(a, from || 0); if (i < 0) throw new Error('index.html 找不到 ' + a); const j = s.indexOf(b, i + a.length); if (j < 0) throw new Error('index.html 找不到 ' + b); return s.slice(i + a.length, j); };

/* 現在這版的樣式：字型路徑改成從 v2/ 往上一層找 */
const css1 = cut(v1, '<style>', '</style>').replace(/url\(fonts\//g, 'url(../fonts/');

/* 現在這版的程式：整段主程式（規則、act()、視窗、原型工具） */
const sStart = v1.indexOf('<script>\n(function(){');
if (sStart < 0) throw new Error('index.html 找不到主程式的開頭');
const js1 = cut(v1, '<script>\n', '</script>', sStart);

/* 新畫面插在「投影片嵌入模式」之前：這時候所有規則函式都已經宣告，啟動程式還沒執行 */
const MARK = '/* ================= 投影片嵌入模式';
const at = js1.indexOf(MARK);
if (at < 0) throw new Error('index.html 找不到插入新畫面的位置（' + MARK + '）');
const ui = fs.readFileSync(path.join(SRC, 'v2.js'), 'utf8');
const js = js1.slice(0, at) + ui + '\n' + js1.slice(at);

const shell = fs.readFileSync(path.join(SRC, 'shell.html'), 'utf8');
const css2 = fs.readFileSync(path.join(SRC, 'v2.css'), 'utf8');
const out = shell
  .replace('/*CSS1*/', () => css1)
  .replace('/*CSS2*/', () => css2)
  .replace('/*JS*/', () => js);

const head = '<!-- 這個檔案由 v2/build.js 產生，請改 v2/src/ 裡的檔案，再執行 node v2/build.js -->\n';
fs.writeFileSync(path.join(__dirname, 'index.html'), out.replace('<!doctype html>\n', '<!doctype html>\n' + head));
console.log('已產生 v2/index.html（' + Math.round(out.length / 1024) + ' KB）');
