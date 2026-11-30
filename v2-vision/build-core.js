/*
 * 從舊版 index.html 抽出規則函式，產生 v2-vision/core.js。
 * 新畫面直接用同一套規則，不重寫；舊版 index.html 一個字都不改。
 *
 * 用法：node v2-vision/build-core.js        產生 core.js
 *       node v2-vision/build-core.js --check  只檢查 core.js 是不是最新的（測試用）
 *
 * v2 對規則的改動全部列在下面的 PATCHES，每一條都必須在原文剛好出現一次，否則中止。
 */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

/* 一段：從 start 那一行開始，到 end 那一行之前（end 不含）。兩個標記都必須剛好出現一次。 */
function cut(start, end){
  const once = s => { const i = html.indexOf(s); if (i < 0 || html.indexOf(s, i + 1) >= 0) throw new Error('index.html 裡找不到、或不只一處：' + s); return i; };
  const a = once(start), b = once(end);
  if (b <= a) throw new Error('標記順序不對：' + start + ' / ' + end);
  return html.slice(a, b);
}
const PARTS = [
  ['規則、資料、開單、執行、還原、結案', 'const VERSION = ', '/* ================= 畫面 ================= */'],
  ['畫面共用的小工具（用詞、清單格式）', 'const PL = p =>', 'const ICON = {'],
  ['計畫摘要、可退版的物件、下一步', 'function planOf(x){', 'function homeHtml(){'],
  ['Tag、上傳內容的檢查', 'const tagsOf = cid =>', 'function impactHtml(path){'],
  ['線上內容對應的 Tag', 'function matchTag(', 'function verHtml(){'],
  ['逐行差異', 'function diffLines(', 'function layerHtml(){'],
  ['所有動作的總入口 act()（退版、依序執行、全部還原都在這裡）', 'function act(name, arg){', "document.addEventListener('click'"],
];

/* v2 對規則的改動（使用者 2026-11-30 決定） */
const PATCHES = [
  ['Principal 也可以做例外決定（RULES E5）',
   "if (S.role !== 'mgr') return no('需要主管決定');",
   "if (S.role !== 'mgr' && S.role !== 'pri') return no('需要主管或 Principal 決定');"],
  ['例外決定的紀錄寫出實際決定的人',
   "log(o, 'mgr', '核准覆蓋還原 ' + x.obj",
   "log(o, S.role, '核准覆蓋還原 ' + x.obj"],
  ['例外決定的紀錄寫出實際決定的人（保留現況／重新整合）',
   "log(o, 'mgr', (how === 'redo' ?",
   "log(o, S.role, (how === 'redo' ?"],
  ['「下一步」：等例外決定時，Principal 也看得到決定按鈕',
   "if (held.length) return {who:'mgr', text:me === 'mgr' ?",
   "if (held.length) return {who:me === 'pri' ? 'pri' : 'mgr', text:me === 'mgr' || me === 'pri' ?"],
  ['「下一步」：等例外決定時，Principal 也看得到決定按鈕（按鈕）',
   "acts:me === 'mgr' ? held.map(",
   "acts:me === 'mgr' || me === 'pri' ? held.map("],
];

let out = PARTS.map(p => '/* ---------- 抽自 index.html：' + p[0] + ' ---------- */\n' + cut(p[1], p[2])).join('\n');
PATCHES.forEach(p => {
  const i = out.indexOf(p[1]);
  if (i < 0 || out.indexOf(p[1], i + 1) >= 0) throw new Error('改動「' + p[0] + '」的原文找不到或不只一處');
  out = out.slice(0, i) + '/* v2 改動：' + p[0] + ' */ ' + p[2] + out.slice(i + p[1].length);
});
out = '/* 自動產生，請不要手動修改。來源：../index.html；產生方式：node v2-vision/build-core.js */\n' + out;

const dest = path.join(__dirname, 'core.js');
if (process.argv.includes('--check')){
  const cur = fs.existsSync(dest) ? fs.readFileSync(dest, 'utf8') : '';
  if (cur !== out){ console.error('core.js 不是最新的，請執行 node v2-vision/build-core.js'); process.exit(1); }
  console.log('core.js 是最新的');
} else { fs.writeFileSync(dest, out); console.log('已產生 core.js（' + out.split('\n').length + ' 行，' + PATCHES.length + ' 個改動）'); }
