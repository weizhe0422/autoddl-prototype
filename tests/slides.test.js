/*
 * 簡報：slides/index.html 裡的畫面不是截圖，而是即時載入原型（index.html?embed=1）。
 * 確認每一個嵌入畫面都有載入完成、沒有錯誤、沒有對外連線。
 * 執行：node tests/slides.test.js      每一頁的截圖在 tests/out/slide-NN.png
 */
const L = require('./lib');

(async () => {
  const T = L.reporter('簡報（即時畫面）');
  const {b, p, errs, net} = await L.open(L.url('slides/index.html'), {width:1280, height:720});
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.waitForTimeout(4000);

  const n = await p.locator('.slide').count();
  T(n >= 10, '投影片頁數', n + ' 頁');

  const shots = await p.evaluate(() => [...document.querySelectorAll('.shot')].map(s => ({id:s.id, ready:s.classList.contains('ready'), w:s.style.width, h:s.style.height})));
  T(shots.length > 0, '有嵌入的即時畫面', shots.length + ' 個');
  shots.forEach(s => T(s.ready && parseFloat(s.w) > 0 && parseFloat(s.h) > 0, '嵌入畫面 ' + s.id + ' 載入完成', s.w + ' × ' + s.h));

  /* 每個嵌入的畫面都要真的顯示出情境，不能是「這份資料裡找不到可以示範的情境」 */
  const frames = p.frames().filter(f => f !== p.mainFrame());
  T(frames.length === shots.length, '每個嵌入畫面都有載入原型', frames.length + ' 個');
  let empty = 0;
  for (const f of frames){ const t = await f.locator('body').innerText().catch(() => ''); if (t.length < 20 || /找不到「/.test(t)) empty++; }
  T(empty === 0, '嵌入畫面都有內容（沒有「找不到可以示範的情境」）', empty ? empty + ' 個是空的' : '');

  for (let i = 0; i < n; i++){
    await p.keyboard.press('Home');
    for (let k = 0; k < i; k++) await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(900);
    await p.screenshot({path:L.shot('slide-' + String(i + 1).padStart(2, '0') + '.png')});
  }

  await b.close();
  T.finish(errs, net);
})();
