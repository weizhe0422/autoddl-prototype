/* ================= 第二版介面（v2）=================
 * 這段由 v2/build.js 插進現在這版的主程式裡，所以可以直接使用所有規則函式
 * （createOrder、runObj、restoreObj、closeOrder、nextOf…）和 act()、各種視窗（layerHtml）。
 * 這裡只負責畫面：重新定義 render()，不改任何規則。
 *
 * 畫面（見設計說明）：
 *   待我處理（每個人的首頁）、開始一次異動、上傳新版、一次異動（含物件抽屜與時間線）、
 *   所有異動、版本現況、證據頁（上三層主管與稽核）、本週摘要（各層級主管）。
 */
ROLE.exec = ROLE.exec || '上三層主管／稽核';

const vKey = o => o.cid + '|' + o.fab + '|' + o.cp;
const vGroupOf = o => S.orders.filter(x => vKey(x) === vKey(o));
const vLead = g => g.filter(o => !o.closed && o.sign !== '已駁回')[0] || g[0];
function vGroups(){
  const m = new Map();
  S.orders.forEach(o => { const k = vKey(o); if (!m.has(k)) m.set(k, []); m.get(k).push(o); });
  return [...m.values()];
}
const vLast = g => Math.max.apply(null, g.map(o => Math.max.apply(null, [o.day].concat(o.log.map(e => e[0])))));
const vSys = c => '<span class="mono">' + c + '</span> ' + esc(SYS[c] ? SYS[c].name : '');
const vTitle = o => '<span class="mono">' + esc(o.cp) + '</span> · <span class="mono">' + o.fab + '</span>';
const vb = (label, v, a, cls, extra) => '<button class="btn ' + (cls || '') + '" type="button" data-v="' + v + '" data-a="' + esc(a === undefined ? '' : a) + '"' + (extra || '') + '>' + esc(label) + '</button>';
const eb = (label, name, arg, cls, extra) => '<button class="btn ' + (cls || '') + '" type="button" data-do="' + name + '" data-arg="' + esc(arg === undefined ? '' : arg) + '"' + (extra || '') + '>' + esc(label) + '</button>';
const vWho = w => w === 'sys' ? '平台' : (ROLE[w] || w);
/* 共用的「下一步」說明寫的是現在這版的畫面，新介面把「下方表格」換成點一列 */
const vText = t => String(t).replace('也可以在下方表格直接執行任一個物件，順序由你決定。', '也可以點任一個物件單獨執行，順序由你決定。');
const vPill = (t, c) => '<span class="pill ' + ({done:'ok', bad:'no', wait:'wait', run:'wait', na:'na'})[c] + '">' + esc(t) + '</span>';
const vDiff = d => '<pre class="vdiff">' + d.map(z => '<span class="dl ' + (z[0] === '+' ? 'a' : z[0] === '-' ? 'd' : '') + '">' + z[0] + ' ' + esc(z[1]) + '</span>').join('') + '</pre>';

/* 一張單現在的狀況，一句話 */
function vState(o){
  if (o.closed){
    const R = o.result;
    if (!R) return {t:'已結案', c:'done'};
    if (R.out === 'partial') return {t:'已結案：中止或部分完成', c:'done'};
    return {t:o.purpose === 'rollback' ? '已結案：退版完成' : (isKeep(o) ? '已結案：完成並保留新版' : '已結案：測試完成並已還原'), c:'done'};
  }
  if (o.sign === '已駁回') return {t:'已駁回', c:'bad'};
  if (o.sign === '待簽核') return {t:'等主管簽核', c:'wait'};
  const f = st => o.objs.filter(x => x.st === st).length;
  if (o.objs.some(x => x.hold)) return {t:'待主管決定', c:'bad'};
  if (f('Unknown')) return {t:'結果待確認', c:'bad'};
  if (f('RestoreFail')) return {t:'還原失敗', c:'bad'};
  if (o.objs.some(x => x.blk)) return {t:'被執行前檢查擋下', c:'bad'};
  const parts = [[f('Success'), '成功'], [f('Restored'), '已還原'], [f('Fail'), '失敗'], [f('Wait'), '還沒跑'], [f('Kept'), '保留現況']].filter(z => z[0]).map(z => z[0] + ' 個' + z[1]);
  return {t:'執行中：' + o.objs.length + ' 個物件，' + parts.join('、'), c:f('Fail') ? 'bad' : 'run'};
}

/* ---------- 狀態初始化與頁面對應 ---------- */
const vHome = () => S.role === 'exec' ? 'summary' : 'inbox';
function vInit(){
  if (S.vp === undefined){ S.vp = vHome(); S.vq = ''; S.vflt = 'open'; S.vdraw = null; S.vcell = null; S.vst = null; S.vrole = S.role; S.page = 'v2'; }
  if (S.vrole !== S.role){ S.vrole = S.role; S.vp = vHome(); S.vdraw = null; S.vcell = null; }
  /* 共用的程式（act）切換頁面時，對應到新介面的頁面 */
  if (S.page !== 'v2'){
    if (S.page === 'list'){ S.vp = order(S.sel) ? 'change' : vHome(); }
    else if (S.page === 'open'){ const f = S.form || {}; S.vst = {cid:f.cid || '', cp:f.cid && f.cp ? f.cid + '|' + f.cp : '', purpose:'', tag:f.want || '', files:null, adj:false}; S.vp = 'start'; }
    else if (S.page === 'files') S.vp = 'upload';
    else if (S.page === 'ver') S.vp = 'ver';
    S.vdraw = null; S.vcell = null; S.page = 'v2';
  }
  if (S.vp === 'change' && !order(S.sel)) S.vp = vHome();
}

/* ---------- 導覽 ---------- */
const VNAV = {eng:[['inbox', '待我處理'], ['changes', '所有異動'], ['ver', '版本現況']], mgr:[['inbox', '待我處理'], ['changes', '所有異動'], ['summary', '本週摘要']], exec:[['summary', '本週摘要'], ['changes', '所有異動'], ['ver', '版本現況']]};
function vNav(){
  const n = vTodo().length, cur = S.vp === 'change' ? 'changes' : (S.vp === 'start' || S.vp === 'upload' ? 'inbox' : S.vp);
  return (VNAV[S.role] || VNAV.eng).map(p => '<button type="button" data-v="go" data-a="' + p[0] + '"' + (cur === p[0] ? ' aria-current="page"' : '') + '>' + p[1] + (p[0] === 'inbox' && n ? '<span class="n">' + n + '</span>' : '') + '</button>').join('');
}

/* ---------- 待我處理 ---------- */
function vTodo(){
  const out = [];
  if (S.role === 'exec') return out;
  myTodo().forEach(t => {
    const o = t[0], n = t[1], a = n.acts[0];
    /* 簽核要先看差異：打開這次異動，不在清單上直接簽 */
    const btn = a[0] === 'sign' ? vb('打開並簽核', 'open', o.id, 'go') : vb(a[2], 'do', o.id + '|' + a[0] + '|' + a[1], 'go');
    out.push({id:o.id, title:vTitle(o) + ' · ' + vSys(o.cid), sub:'Auto DDL 單 ' + o.id + ' · ' + PN(o.purpose), text:vText(n.text).replace('請看下方每個物件的差異與檢查，再簽核或駁回。', '打開後看每個物件的差異與檢查，再簽核或駁回。'), btn:btn});
  });
  (S.mrs || []).forEach(m => {
    if (S.role === 'mgr' && m.st === 'review' && m.urg)
      out.push({title:'緊急修正 MR !' + m.id + ' · ' + vSys(m.cid), sub:esc(m.by) + ' · ' + m.branch, text:'「' + m.msg + '」等你審核。看過差異後通過，平台會合併並打 Tag。',
        btn:eb('審核通過並合併', 'mrmerge', String(m.id), 'go') + eb('要求修改', 'mrreject', String(m.id)) + eb('看差異', 'mrdiff', String(m.id), 'ghost')});
    if (S.role === 'eng' && m.st === 'rejected')
      out.push({title:'MR !' + m.id + ' 被要求修改 · ' + vSys(m.cid), sub:m.branch, text:'「' + m.msg + '」審查沒過。載回來後在 IDE 修好重新上傳。', btn:vb('載回來修改', 'mrfix', String(m.id), 'go')});
    if (S.role === 'eng' && m.st === 'merged' && !S.orders.some(o => o.cid === m.cid && o.tag === m.tag))
      out.push({title:'MR !' + m.id + ' 已合併成 Tag ' + m.tag + ' · ' + vSys(m.cid), sub:m.branch, text:'可以用這個 Tag 開始一次異動。', btn:vb('用 ' + m.tag + ' 開始異動', 'usetag', String(m.id), 'go')});
  });
  return out;
}
function vInbox(){
  const td = vTodo();
  let h = '<div class="vhead"><div><h1>' + (td.length ? '你有 ' + td.length + ' 件事要處理' : '目前沒有要你處理的事') + '</h1><p class="sub">每一件只有一個主要按鈕，就是那件事的下一步。點標題可以打開整次異動。</p></div>' +
    (S.role === 'eng' ? '<div class="vacts">' + vb('開始一次異動', 'start', '', 'go') + vb('上傳新版', 'upload', '') + '</div>' : '') + '</div>';
  if (!td.length) return h + '<section class="card"><p class="empty">沒有輪到你的事。</p></section>';
  return h + '<div class="vcards">' + td.map(t => '<section class="card vcard">' +
    (t.id ? '<h2><span class="vlink" role="link" tabindex="0" data-v="open" data-a="' + t.id + '">' + t.title + '</span></h2>' : '<h2>' + t.title + '</h2>') +
    '<p class="sub">' + t.sub + '</p><p>' + esc(t.text) + '</p><div class="vacts">' + t.btn + '</div></section>').join('') + '</div>';
}

/* ---------- 開始一次異動 ---------- */
function vTickets(){
  const out = [], only = S.vst && S.vst.cid;
  Object.keys(SYS).forEach(c => { if (only && only !== c) return; SYS[c].fabs.forEach(fb => cpList(c, fb).forEach(t => out.push({cid:c, fab:fb, t:t}))); });
  return out.sort((a, b) => a.t.day - b.t.day || (a.t.id < b.t.id ? -1 : 1));
}
function vForm(){
  const st = S.vst || {}, p = (st.cp || '').split('|'), cid = p[0] || '', t = cid ? (CP[cid] || []).filter(x => x.id === p[1])[0] : null;
  const f = {cid:cid, fab:t ? t.fab : '', cp:t ? t.id : '', purpose:st.purpose || '', tag:''};
  if (cid) f.tag = st.tag && tagsOf(cid)[st.tag] ? st.tag : (latestTag(cid, 'master') || latestTag(cid, 'develop') || '');
  return f;
}
/* 平台幫你挑：這個廠和 ALL 的檔案裡，和線上不同、在核准範圍內、內容檢查通過的 */
function vAuto(f){
  const pick = [], skip = [];
  if (!f.cid || !f.fab || !f.tag) return {pick:pick, skip:skip, cand:[]};
  const cand = filesFor(f).filter(p => fileCheck(f, p)[0] !== 0);
  filesFor(f).forEach(p => { const c = fileCheck(f, p); if (c[0] === 0) skip.push([p, c[1]]); });
  const by = {};
  cand.forEach(p => { const n = objName(p); if (!by[n] || p.split('/')[1] !== 'ALL') by[n] = p; });
  cand.forEach(p => {
    if (by[objName(p)] !== p) skip.push([p, '同一個物件也有 ' + f.fab + ' 專用的版本，預設用專用版']);
    else if (f.purpose === 'restore' && kindOfContent(tagsOf(f.cid)[f.tag][p]) === 'TABLE') skip.push([p, 'PI Run 不能包含資料表（資料表不提供還原）']);
    else pick.push(p);
  });
  return {pick:tablesFirst(f, pick), skip:skip, cand:cand};
}
function vStart(){
  const st = S.vst || (S.vst = {cid:'', cp:'', purpose:'', tag:'', files:null, adj:false});
  const ts = vTickets();
  if (!st.cp && ts.length === 1) st.cp = ts[0].cid + '|' + ts[0].t.id;
  const f = vForm();
  let h = '<div class="vhead"><div><h1>開始一次異動</h1><p class="sub">選今天要做的 Change Platform 單和目的，其餘由平台帶入。' + (st.cid ? '只列出 ' + st.cid + ' 的單。' : '') + '</p></div></div>';
  h += '<section class="card vstep"><h2><b class="num">1</b>Change Platform 單</h2>';
  if (!ts.length) h += '<p class="empty">沒有可以用的 Change Platform 單（要已核准、執行日還沒過）。</p>';
  else h += '<div class="opts vtickets">' + ts.map(z => { const k = z.cid + '|' + z.t.id, n = roundCount(z.cid, z.fab, z.t.id);
    return '<label><input type="radio" name="vcp" data-vb="vcp" value="' + k + '"' + (st.cp === k ? ' checked' : '') + '><span><b><span class="mono">' + z.t.id + '</span> · <span class="mono">' + z.fab + '</span> · ' + vSys(z.cid) + '</b><em>執行日 ' + dl(z.t.day) + (z.t.day === S.day ? '（今天）' : '') + ' · 核准 ' + z.t.objs.length + ' 個物件' + (n ? ' · 這一輪已有 ' + n + ' 張 Auto DDL 單' : '') + '</em></span></label>'; }).join('') + '</div>';
  h += '</section>';
  if (!f.cp) return h;
  h += '<section class="card vstep"><h2><b class="num">2</b>目的</h2><div class="opts purp">' + [['keep', '正式上線', '部署後保留新版'], ['restore', 'PI Run（測完還原）', '在正式環境測試，測完全部還原才能結案']].map(z =>
    '<label><input type="radio" name="vpur" data-vb="vpur" value="' + z[0] + '"' + (f.purpose === z[0] ? ' checked' : '') + '><span><b>' + z[1] + '</b><em>' + z[2] + '</em></span></label>').join('') + '</div><p class="sub">沒有預設值，一定要選。</p></section>';
  if (!f.purpose) return h;
  const A = vAuto(f), files = st.adj && st.files ? st.files : A.pick, all = Object.keys(tagsOf(f.cid)).sort(cmpTag).reverse();
  h += '<section class="card vstep"><h2><b class="num">3</b>平台排好的計畫</h2>';
  h += '<div class="vrow"><label for="v-tag">Tag</label><select id="v-tag" data-vb="vtag">' + all.map(t => '<option value="' + t + '"' + (t === f.tag ? ' selected' : '') + '>' + TL(t) + (t === (latestTag(f.cid, 'master') || '') ? ' · 最新正式版' : '') + '</option>').join('') + '</select><span class="sub">預設最新的 M Tag，可以換。</span></div>';
  if (f.tag[0] === 'D' && f.purpose === 'keep') h += '<p class="warnline">正式上線使用開發版 Tag ' + f.tag + (S.mrule === 'block' ? '：規則已切到擋下，不能開單。' : '：緩衝期允許，會記在單上讓主管簽核時看到。') + '</p>';
  if (!A.pick.length && !(st.adj && st.files && st.files.length)){
    h += '<div class="box w"><b>Tag ' + f.tag + ' 裡沒有要部署到 ' + f.fab + ' 的內容</b><span>' + (A.skip.length ? '在範圍內的檔案都和線上相同，或不能選（原因在下方）。' : '這個 Tag 裡沒有 ' + f.fab + ' 或 ALL 的檔案。') + '如果新版還沒上傳，先上傳並送 MR，合併後回到這裡就會帶入新的 Tag。</span><div class="acts">' + vb('上傳新版', 'upload', '', 'go') + '</div></div>';
  } else {
    h += '<ol class="vplan">' + files.map((p, i) => { const k = tagsOf(f.cid)[f.tag][p], L = liveOf(f.cid, f.fab, objName(p)), d = diffLines(L ? src(L) : [], src(k)), c = fileCheck(f, p);
      return '<li' + (c[0] === 2 ? ' class="w"' : '') + '><span class="ord">' + (i + 1) + '</span><span class="mono">' + esc(objName(p)) + '</span><span class="sub">' + (KNAME[kindOfContent(k)] || '') + ' · /' + esc(p) + '</span><span>' + (L ? '修改' : '新增') + ' ' + DLN(d.filter(z => z[0] === '+').length, d.filter(z => z[0] === '-').length) + '</span><span class="sub">' + esc(c[1]) + '</span>' +
        (st.adj ? '<span class="vmv">' + vb('↑', 'vmv', i + ':-1', 'sm ghost', ' aria-label="往前"') + vb('↓', 'vmv', i + ':1', 'sm ghost', ' aria-label="往後"') + '</span>' : '') + '</li>'; }).join('') + '</ol>';
    if (st.adj) h += '<div class="vadj"><b>要部署的檔案</b>' + A.cand.map(p => '<label><input type="checkbox" data-vb="vfile" value="' + esc(p) + '"' + (files.indexOf(p) >= 0 ? ' checked' : '') + '> <span class="mono">/' + esc(p) + '</span></label>').join('') + '<p class="sub">資料表固定排在最前面；同一個物件只能選 ALL 或廠別其中一份。</p></div>';
  }
  if (A.skip.length) h += '<details class="vskip"><summary>沒有列入的檔案（' + A.skip.length + '）</summary><ul>' + A.skip.map(z => '<li><span class="mono">/' + esc(z[0]) + '</span>：' + esc(z[1]) + '</li>').join('') + '</ul></details>';
  const can = files.length > 0;
  h += '<div class="vfoot">' + (A.cand.length > 1 || st.adj ? vb(st.adj ? '收起調整' : '調整檔案或順序', 'adj', '', 'ghost') : '') + '<span class="sp"></span>' + vb('送主管簽核', 'create', '', 'go', can ? '' : ' disabled') + '</div></section>';
  return h;
}

/* ---------- 上傳新版 ---------- */
function vUpload(){
  const e = edState(), sys = SYS[e.cid], chg = edChanged();
  if (chg.length && chg.indexOf(e.cur) < 0) e.cur = chg[0];
  let h = '<div class="vhead"><div><h1>上傳新版</h1><p class="sub">在自己的 IDE 改好後上傳。可以在提 Change Platform 單之前先做；MR 合併後，開始異動時就會帶入新的 Tag。</p></div></div>';
  h += '<section class="card"><div class="vrow"><label for="v-ecid">系統</label><select id="v-ecid" data-bind="ecid">' + Object.keys(SYS).map(c => '<option value="' + c + '"' + (c === e.cid ? ' selected' : '') + '>' + c + '　' + esc(SYS[c].name) + '</option>').join('') + '</select>' +
    '<span class="lb">branch</span><span class="segr2">' + [['master', 'master（正式版）'], ['develop', 'develop（開發版）']].map(b => '<label><input type="radio" name="ebr" data-bind="ebr" value="' + b[0] + '"' + (e.branch === b[0] ? ' checked' : '') + '> ' + b[1] + '</label>').join('') + '</span></div>';
  if (!e.branch) return h + '<p class="sub">選好 branch 後就能上傳。</p></section>';
  const dirs = ['MAJOR', 'MINOR'].reduce((a, r) => a.concat([r + '/ALL'].concat(sys.fabs.map(f => r + '/' + f))), []);
  h += '<div class="vrow"><label for="e-dir">放到</label><select id="e-dir" data-bind="eup">' + dirs.map(d => '<option value="' + d + '"' + (d === (e.up || 'MAJOR/ALL') ? ' selected' : '') + '>/' + d + '</option>').join('') + '</select>' +
    '<label class="vfile">選擇檔案<input type="file" data-bind="efile"></label><span class="sub">基準是 ' + (edBase() || '（還沒有 Tag）') + '</span></div></section>';
  if (chg.length){
    const p = e.cur, text = edText(p), base = edFiles()[p], older = olderTagOf(p, text);
    h += '<section class="card"><h2>這次上傳的檔案</h2>';
    if (chg.length > 1) h += '<div class="chips">' + chg.map(q => eb(objName(q) + (edReady(q) ? ' ✓' : ''), 'edopen', q, 'chip', ' aria-pressed="' + (q === p) + '"')).join('') + '</div>';
    h += '<p><b class="mono">/' + esc(p) + '</b> · ' + (base ? '修改' : '新增') + ' ' + eb('不上傳這個檔案', 'eddrop', '', 'sm ghost') + '</p>' + ckList(fullChecks(p, text)) + impactHtml(p) +
      '<details open><summary>和 ' + (edBase() || '') + ' 的差異</summary>' + vDiff(diffLines(base ? src(base) : [], text.split('\n'))) + '</details>' +
      (older ? '<label class="vchk"><input type="checkbox" data-bind="erevert" value="' + older + '"' + ((e.revert || {})[p] ? ' checked' : '') + '> 我是刻意要恢復成舊版 ' + older + '</label>' : '') +
      '<label class="vchk"><input type="checkbox" data-bind="eseen"' + ((e.seen || {})[p] ? ' checked' : '') + '> 我已確認差異和影響範圍</label></section>';
    const ready = chg.every(edReady) && (e.msg || '').trim();
    h += '<section class="card"><div class="vrow"><label for="v-msg">說明</label><input type="text" id="v-msg" data-bind="emsg" value="' + esc(e.msg || '') + '" placeholder="例如：XXX_SP 加上急件費用"></div>' +
      '<label class="vchk"><input type="checkbox" data-bind="eurg"' + (e.urg ? ' checked' : '') + '> 緊急修正（改由主管在 Auto DDL 審核）</label>' +
      '<div class="vfoot"><span class="why" id="mrwhy">' + (ready ? '合併後會打 ' + nextTag(e.cid, e.branch) + '。' : '每個檔案都要確認差異，並寫說明。') + '</span><span class="sp"></span>' + eb('送出 MR 到 ' + e.branch, 'mrsubmit', '', 'go', ready ? '' : ' disabled') + '</div></section>';
  }
  const mrs = (S.mrs || []).filter(m => m.cid === e.cid);
  if (mrs.length) h += '<section class="card"><h2>' + e.cid + ' 的 MR</h2><ul class="vmrs">' + mrs.map(m => '<li><span><b class="mono">!' + m.id + '</b> ' + esc(m.msg) + ' <span class="sub">' + m.branch + '</span></span>' +
    (m.st === 'review' ? '<span class="sub">' + (m.urg ? '等主管審核（緊急修正）' : '等 GitLab 審查') + '</span>' + (m.urg ? '' : '<span class="proto">' + eb('原型：模擬通過', 'mrmerge', String(m.id), 'sm') + eb('原型：模擬要求修改', 'mrreject', String(m.id), 'sm') + '</span>') :
     m.st === 'merged' ? '<span>已合併，Tag <b class="mono">' + m.tag + '</b></span>' + (S.role === 'eng' ? vb('用 ' + m.tag + ' 開始異動', 'usetag', String(m.id), 'sm go') : '') :
     m.st === 'rejected' ? '<span class="sub">被要求修改</span>' + (S.role === 'eng' ? vb('載回來修改', 'mrfix', String(m.id), 'sm') : '') : '<span class="sub">已載回修改</span>') + '</li>').join('') + '</ul></section>';
  return h;
}

/* ---------- 一次異動 ---------- */
const VBATCH = ['confirmRun', 'restoreAll'];
function vNext(o){
  const nx = nextOf(o), mine = nx.who === S.role && nx.acts.length;
  let h = '<div class="next' + (mine ? ' mine' : '') + '"><div class="ntext"><span class="nlab">下一步' + (nx.who ? ' · ' + (mine ? '由你處理' : '等待 ' + ROLE[nx.who]) : '') + '</span><p>' + esc(vText(nx.text)) + '</p></div>';
  if (mine){
    const a0 = nx.acts[0], vis = nx.acts.slice(1).filter(a => VBATCH.indexOf(a[0]) >= 0 || (a[0] === 'sign' && a[1] === 'no')), more = nx.acts.slice(1).filter(a => vis.indexOf(a) < 0);
    h += '<div class="nacts">' + eb(a0[2], a0[0], a0[1], 'go') + vis.map(a => eb(a[2], a[0], a[1])).join('') +
      (more.length ? '<details class="vmore"><summary>其他做法</summary><div>' + more.map(a => eb(a[2], a[0], a[1])).join('') + '</div></details>' : '') + '</div>';
  }
  return h + '</div>';
}
function vCards(o){
  let h = '';
  o.objs.forEach((x, i) => {
    if (x.blk){
      const bad = x.blk.filter(c => c[0] !== 1), re = !x.cap && x.blk.some(c => c[2] === 'live' && !c[0]) && S.role === 'eng';
      h += '<div class="box vex"><b>' + esc(x.obj) + ' 被執行前檢查擋下，線上沒有任何變更</b>' + ckList(bad.length ? bad : x.blk) +
        '<span class="sub">' + (re ? '線上內容和簽核時不同。重新比對後，單子會回到主管重新簽核。' : '處理好上面的原因後，再按「下一步」，平台會重新檢查。') + '</span>' +
        '<div class="acts">' + (re ? eb('以目前線上內容重新比對', 'recompare', String(i), 'go') : '') + eb('收起', 'dismiss', String(i), 'ghost sm') + '</div></div>';
    }
    if (x.hold) h += '<div class="box w vex"><b>' + esc(x.obj) + '：還原前發現線上被改過</b><span>' + o.fab + ' 線上 ' + chipH(liveOf(o.cid, o.fab, x.obj)) + ' 不是平台預期的 ' + chipH(x.exp) + '。平台沒有直接覆蓋，' + (S.role === 'mgr' ? '請比對三份內容後決定。' : '等主管決定。') + '</span>' +
      (S.role === 'mgr' ? '<div class="acts">' + eb('比對三份內容並決定', 'holdDlg', String(i), 'warn') + '</div>' : '') + '</div>';
    else if (x.ap && !o.closed) h += '<div class="box w vex"><b>主管已核准覆蓋還原 ' + esc(x.obj) + '</b><span>核准時線上是 <span class="mono">' + x.ap.code + '</span>。原因：' + esc(x.ap.reason) + '</span></div>';
  });
  return h;
}
function vTimeline(g){
  const ent = [];
  g.forEach(o => o.log.forEach((e, i) => ent.push({d:e[0], w:e[1], t:e[2], id:o.id, i:i})));
  ent.sort((a, b) => b.d - a.d || (a.id === b.id ? b.i - a.i : (parseInt(b.id, 10) || 0) - (parseInt(a.id, 10) || 0)));
  return '<section class="card"><h2>時間線 <span class="sub">這一輪的每一步，就是證據</span></h2><ol class="vtl">' + ent.map(e => '<li><span class="t">' + dl(e.d, true) + '</span><span class="w">' + vWho(e.w) + '</span><span>' + (g.length > 1 ? '<span class="mono sub">' + e.id + '</span> ' : '') + rich(e.t) + '</span></li>').join('') + '</ol></section>';
}
function vChange(){
  const o = order(S.sel), g = vGroupOf(o), stt = vState(o), cp = cpOf(o);
  let h = '<div class="vhead"><div><p class="sub">一次異動 · ' + vSys(o.cid) + '</p><h1>' + vTitle(o) + ' ' + vPill(stt.t, stt.c) + '</h1>' +
    '<p class="sub">Change Platform 單 <span class="mono">' + esc(o.cp) + '</span>（' + (cp ? cp.st + '，執行日 ' + dl(cp.day) : '查不到這張單') + '）· Auto DDL 單 ' +
    g.map(x => x === o ? '<b class="mono">' + x.id + '</b>' : '<button class="link mono" type="button" data-v="open" data-a="' + x.id + '">' + x.id + '</button>').join('、') +
    ' · ' + PN(o.purpose) + ' · Tag <span class="mono">' + esc(TL(o.tag)) + '</span></p>' +
    '<p class="sub">這張 Change Platform 單如果還有其他平台的項目（例如執行檔），不在 Auto DDL 管理。</p>' +
    (o.from ? '<p class="sub"><span class="pill wait">退版</span> 退回單號 <button class="link mono" type="button" data-v="open" data-a="' + o.from + '">' + o.from + '</button> 部署前的版本</p>' : '') +
    (o.exc ? '<p class="sub"><span class="pill no">例外退版</span> 原因：' + esc(o.exc.reason) + ' · 流程外內容 <span class="mono">' + hashOf(o.exc.archive) + '</span> 已存檔 ' + eb('看存檔', 'arc', '', 'sm ghost') + '</p>' : '') + '</div></div>';
  if (S.role === 'exec') return h + vEvidence(g) + vTimeline(g);
  h += '<section class="card">' + vNext(o) + vCards(o);
  h += '<table class="vobj"><thead><tr><th>#</th><th>物件</th><th>狀態</th><th>變更</th><th></th></tr></thead><tbody>' + o.objs.map((x, i) => { const p = planOf(x);
    return '<tr class="vrowc' + (S.vdraw === i ? ' sel' : '') + (x.blk || x.hold ? ' bad' : '') + '" data-v="draw" data-a="' + i + '" tabindex="0"><td class="ord">' + (i + 1) + '</td><td><span class="mono">' + esc(x.obj) + '</span><span class="sub2">' + x.kind + (x.note ? ' · ' + esc(x.note) : '') + '</span></td><td><span class="st ' + x.st + '">' + STL[x.st] + '</span></td><td class="nowrap">' + p.action + ' ' + DLN(p.add, p.del) + '</td><td class="sub">›</td></tr>'; }).join('') + '</tbody></table>' +
    '<p class="sub vhint">點一列可以看差異、SQL，或單獨執行、還原這個物件。和「下一步」是同一套檢查。</p>';
  if (o.closed && o.result) h += '<div class="result"><b>結案結果</b><span>' + vState(o).t.replace('已結案：', '') + ' · ' + ({pass:isKeep(o) ? '驗證通過' : '測試通過', fail:isKeep(o) ? '驗證未通過' : '測試失敗'})[o.result.ver] + '：' + esc(o.result.note) + (o.result.reason ? ' · 未完成原因：' + esc(o.result.reason) : '') + '</span></div>';
  return h + '</section>' + vTimeline(g);
}
/* 物件抽屜：這個物件的差異、SQL、單獨操作、紀錄 */
function vDrawer(){
  if (S.vp === 'change' && S.vdraw !== null && S.vdraw !== undefined){
    const o = order(S.sel), i = S.vdraw, x = o && o.objs[i];
    if (!x) return '';
    const active = !o.closed && o.sign === '已簽核', eng = S.role === 'eng';
    const canRun = active && runnable(o, x) && !x.hold && eng, canRes = active && !isTbl(x) && (x.st === 'Success' || x.st === 'RestoreFail') && !x.hold && eng;
    const L = liveOf(o.cid, o.fab, x.obj), d = diffLines(x.prepared ? src(x.prepared) : [], src(x.newKey));
    return '<aside class="vdraw" role="dialog" aria-label="' + esc(x.obj) + '"><header><b class="mono">#' + (i + 1) + ' ' + esc(x.obj) + '</b>' + vb('關閉', 'undraw', '', 'ghost sm') + '</header><div class="vdbody">' +
      '<p><span class="st ' + x.st + '">' + STL[x.st] + '</span> ' + esc(x.note || '') + '</p>' +
      '<dl class="vs"><dt>檔案</dt><dd class="mono">/' + esc(x.path) + '</dd><dt>類型</dt><dd>' + x.kind + '</dd><dt>已執行</dt><dd>' + x.runs + ' 次</dd>' +
      '<dt>目前線上</dt><dd>' + chipH(L) + '</dd><dt>還原基準</dt><dd>' + (isTbl(x) ? '<span class="sub">資料表不適用</span>' : x.cap ? (x.baseline === null ? '原本沒有（新建）' : chipH(x.baseline)) + (x.from && x.from !== o.id ? ' <span class="sub">本輪第一次變更前（單號 ' + x.from + '）</span>' : '') : '<span class="sub">第一次執行前自動備份</span>') + '</dd></dl>' +
      '<div class="acts">' + (canRun ? eb(x.st === 'Fail' ? '重新 Run' : 'Run', 'run', String(i), 'go') : '') + (canRes ? eb(x.st === 'RestoreFail' ? '再還原' : '還原', 'restore', String(i)) : '') +
      (active && eng && x.st === 'Unknown' ? eb('查詢資料庫現況', 'probe', String(i), 'go') : '') + eb('看 SQL', 'preview', String(i), 'ghost') + '</div>' +
      '<h3>和開單時的線上相比（' + d.filter(z => z[0] !== ' ').length + ' 行不同）</h3>' + vDiff(d) +
      '<h3>這個物件的紀錄</h3><ol class="vtl">' + o.log.filter(e => e[2].indexOf(x.obj) >= 0).reverse().map(e => '<li><span class="t">' + dl(e[0], true) + '</span><span class="w">' + vWho(e[1]) + '</span><span>' + rich(e[2]) + '</span></li>').join('') + '</ol></div></aside>';
  }
  if (S.vp === 'ver' && S.vcell) return vCellDrawer(S.vcell);
  return '';
}

/* ---------- 證據頁（上三層主管、稽核） ---------- */
function vExceptions(g, inRange){
  const out = [], ok2 = d => !inRange || inRange(d);
  g.forEach(o => {
    o.log.forEach(e => {
      if (!ok2(e[0])) return;
      if (/執行前檢查擋下/.test(e[2])) out.push([e[0], '執行前檢查擋下', e[2], o.id]);
      else if (/未照開單順序/.test(e[2])) out.push([e[0], '沒照開單順序執行', e[2], o.id]);
      else if (e[1] === 'mgr' && /核准覆蓋還原|保留現況|重新整合/.test(e[2])) out.push([e[0], '主管的例外決定', e[2], o.id]);
      else if (/逾時/.test(e[2]) && e[1] === 'eng') out.push([e[0], 'DBA API 逾時', e[2], o.id]);
      else if (/還原失敗/.test(e[2]) && e[1] === 'sys') out.push([e[0], '還原失敗', e[2], o.id]);
    });
    if (ok2(o.day)){
      if (o.exc) out.push([o.day, '例外退版', '線上有流程外修改，退回 ' + (o.exc.target || '部署前備份') + '。原因：' + o.exc.reason, o.id]);
      if (o.dkeep) out.push([o.day, '正式上線用開發版 Tag', 'Tag ' + o.tag, o.id]);
      if (o.src && o.src.urg) out.push([o.day, '緊急修正', 'MR !' + o.src.id + ' 由主管在 Auto DDL 審核', o.id]);
      if (o.src && o.src.revert && o.src.revert.length) out.push([o.day, '刻意恢復舊版', o.src.revert.join('、'), o.id]);
    }
    if (o.closed && o.result && o.result.out === 'partial'){ const e = o.log.filter(l => /^結案/.test(l[2])).pop(); if (!e || ok2(e[0])) out.push([e ? e[0] : o.day, '中止或部分完成', o.result.reason, o.id]); }
  });
  return out.sort((a, b) => b[0] - a[0]);
}
function vEvidence(g){
  const live = g.filter(o => o.sign !== '已駁回'), o0 = g[0], cp = cpOf(o0);
  const signs = []; g.forEach(o => o.log.forEach(e => { if (e[1] === 'mgr' && /^(簽核|駁回)/.test(e[2])) signs.push([e[0], e[2] + ' 單號 ' + o.id]); }));
  const objs = {}; live.slice().reverse().forEach(o => o.objs.forEach(x => { objs[x.obj] = {o:o, x:x}; }));
  const ex = vExceptions(g);
  const Q = (q, a) => '<div class="vq"><h3>' + q + '</h3>' + a + '</div>';
  let h = '<section class="card vev"><h2>證據 <span class="sub">用白話回答五個問題。每一項都可以在下方時間線找到原始紀錄。</span>' + vb('匯出', 'print', '', 'sm') + '</h2>';
  h += Q('1. 誰核准的', '<ul><li>Change Platform 單 <span class="mono">' + esc(o0.cp) + '</span>：' + (cp ? cp.st + '，核准 ' + o0.fab + '、' + cp.objs.length + ' 個物件，執行日 ' + dl(cp.day, true) : '查不到') + '</li>' + (signs.length ? signs.map(s => '<li>' + dl(s[0], true) + ' ' + esc(ROLE.mgr) + ' ' + esc(s[1]) + '</li>').join('') : '<li class="sub">主管還沒簽核</li>') + '</ul>');
  h += Q('2. 改了哪些物件', '<ul>' + Object.keys(objs).map(n => { const z = objs[n]; return '<li><span class="mono">' + esc(n) + '</span>：' + STL[z.x.st] + ' · Tag ' + esc(z.o.tag) + ' · 單號 ' + z.o.id + '</li>'; }).join('') + '</ul>');
  h += Q('3. 改之前是什麼（還原基準）', '<ul>' + Object.keys(objs).map(n => { const x = objs[n].x; return '<li><span class="mono">' + esc(n) + '</span>：' + (isTbl(x) ? '資料表不擷取還原基準' : x.cap ? (x.baseline === null ? '原本沒有這個物件' : '內容代碼 ' + chipH(x.baseline)) + '，第一次執行前由平台自動擷取' : '還沒執行，還沒擷取') + '</li>'; }).join('') + '</ul>');
  const closed = live.filter(o => o.closed && o.result);
  h += Q('4. 結果有沒有驗證', closed.length ? '<ul>' + closed.map(o => '<li>單號 ' + o.id + '：' + vState(o).t.replace('已結案：', '') + '，' + ({pass:isKeep(o) ? '驗證通過' : '測試通過', fail:isKeep(o) ? '驗證未通過' : '測試失敗'})[o.result.ver] + '。' + esc(o.result.note) + '</li>').join('') + '</ul>' : '<p class="sub">還沒結案。結案時一定要填驗證或測試結果。</p>');
  h += Q('5. 有沒有例外，誰決定的', ex.length ? '<ul>' + ex.map(e => '<li>' + dl(e[0], true) + ' <b>' + esc(e[1]) + '</b>：' + rich(e[2]) + '</li>').join('') + '</ul>' : '<p>沒有例外。</p>');
  return h + '</section>';
}

/* ---------- 所有異動 ---------- */
function vChanges(){
  const F = S.vflt || 'open', Q = (S.vq || '').trim().toUpperCase();
  const gs = vGroups().filter(g => { const o = vLead(g), open = g.some(x => !x.closed && x.sign !== '已駁回');
    if (F === 'open' && !open) return false; if (F === 'closed' && open) return false;
    if (!Q) return true;
    return g.some(x => (x.cp + ' ' + x.id + ' ' + x.cid + ' ' + x.fab + ' ' + x.tag + ' ' + SYS[x.cid].name + ' ' + x.objs.map(y => y.obj).join(' ')).toUpperCase().indexOf(Q) >= 0); })
    .sort((a, b) => vLast(b) - vLast(a));
  let h = '<div class="vhead"><div><h1>所有異動</h1><p class="sub">一次異動 = 一張 Change Platform 單在一個廠。Change Platform 單號和 Auto DDL 單號都能搜尋。</p></div></div>';
  h += '<section class="card"><div class="lbar"><div class="chips" role="group" aria-label="篩選">' + [['open', '進行中'], ['closed', '已結案'], ['all', '全部']].map(c => vb(c[1], 'flt', c[0], 'chip', ' aria-pressed="' + (F === c[0]) + '"')).join('') + '</div>' +
    '<input type="search" id="vq" data-vb="vq" placeholder="Change Platform 單號、Auto DDL 單號、系統、物件" aria-label="搜尋" value="' + esc(S.vq || '') + '"></div>';
  if (!gs.length) return h + '<p class="empty">沒有符合條件的異動。</p></section>';
  h += '<div class="tbl"><table class="vlist"><thead><tr><th>異動</th><th>系統</th><th>目的</th><th>Auto DDL 單</th><th>狀況</th><th>最後動作</th></tr></thead><tbody>' + gs.map(g => { const o = vLead(g), s = vState(o);
    return '<tr class="vrowc" data-v="open" data-a="' + o.id + '" tabindex="0"><td>' + vTitle(o) + '</td><td>' + vSys(o.cid) + '</td><td class="nowrap">' + PN(o.purpose) + '</td><td class="mono">' + g.map(x => x.id).join('、') + '</td><td>' + vPill(s.t, s.c) + '</td><td class="mono nowrap">' + dl(vLast(g), true) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  return h;
}

/* ---------- 版本現況 ---------- */
function vCells(){
  const out = [];
  Object.keys(SYS).forEach(c => { const objs = {}; SYS[c].fabs.forEach(fb => Object.keys(S.live[c][fb] || {}).forEach(o => { objs[o] = 1; }));
    Object.keys(objs).sort().forEach(o => SYS[c].fabs.forEach(fb => { const L = liveOf(c, fb, o); if (L === null) { out.push({c:c, fb:fb, o:o, s:'none'}); return; }
      const hd = holder(c, fb, o, null); out.push({c:c, fb:fb, o:o, s:drifted(c, fb, o) ? 'drift' : (hd ? 'busy' : 'ok'), hd:hd, L:L}); })); });
  return out;
}
function vVer(){
  const cells = vCells(), prob = cells.filter(z => z.s === 'drift' || z.s === 'busy'), nd = cells.filter(z => z.s === 'drift').length;
  let h = '<div class="vhead"><div><h1>版本現況</h1><p class="sub">各廠資料庫裡實際的物件，和 Auto DDL 的紀錄比對。共 ' + Object.keys(SYS).length + ' 個系統、' + cells.filter(z => z.s !== 'none').length + ' 個物件位置；' + (nd ? nd + ' 個有流程外修改，' : '沒有流程外修改，') + cells.filter(z => z.s === 'busy').length + ' 個正在異動中。</p></div></div>';
  const cell = z => '<button class="vcell ' + z.s + (S.vcell === z.c + '|' + z.fb + '|' + z.o ? ' sel' : '') + '" type="button" data-v="cell" data-a="' + z.c + '|' + z.fb + '|' + z.o + '"><span>' + ({drift:'流程外修改', busy:'單號 ' + (z.hd ? z.hd.id : '') + ' 使用中', ok:'和紀錄相同'})[z.s] + '</span><span class="mono">' + hashOf(z.L) + '</span></button>';
  if (prob.length) h += '<section class="card"><h2>需要注意</h2><div class="vprob">' + prob.sort((a, b) => (a.s === 'drift' ? 0 : 1) - (b.s === 'drift' ? 0 : 1)).map(z => '<div><span class="mono">' + z.c + ' · ' + z.fb + ' · ' + esc(z.o) + '</span>' + cell(z) + '</div>').join('') + '</div></section>';
  Object.keys(SYS).forEach(c => {
    const objs = [...new Set(cells.filter(z => z.c === c).map(z => z.o))];
    h += '<section class="card"><h2>' + vSys(c) + '</h2><div class="tbl"><table class="vver"><thead><tr><th>物件</th>' + SYS[c].fabs.map(f => '<th>' + f + '</th>').join('') + '</tr></thead><tbody>' +
      objs.map(o => '<tr><td class="mono">' + esc(o) + '</td>' + SYS[c].fabs.map(fb => { const z = cells.filter(y => y.c === c && y.fb === fb && y.o === o)[0]; return '<td>' + (z.s === 'none' ? '<span class="sub">—</span>' : cell(z)) + '</td>'; }).join('') + '</tr>').join('') + '</tbody></table></div></section>';
  });
  return h;
}
function vCellDrawer(key){
  const a = key.split('|'), c = a[0], fb = a[1], o = a[2], L = liveOf(c, fb, o), r = recOf(c, fb, o), hd = holder(c, fb, o, null), hx2 = hd ? hd.objs.filter(y => y.obj === o)[0] : null, mt = r && r.key === L && r.tag ? r.tag : matchTag(c, fb, o, L), dft = drifted(c, fb, o);
  const canRb = r && r.prev && !hd && kindOfContent(r.prev.key) !== 'TABLE';
  const why = !r ? '沒有 Auto DDL 的部署紀錄' : !r.prev ? '沒有部署前備份' : hd ? '單號 ' + hd.id + ' 正在使用' : kindOfContent(r.prev.key) === 'TABLE' ? '資料表不提供退版（待決議）' : '';
  return '<aside class="vdraw" role="dialog" aria-label="' + esc(o) + '"><header><b class="mono">' + c + ' · ' + fb + ' · ' + esc(o) + '</b>' + vb('關閉', 'uncell', '', 'ghost sm') + '</header><div class="vdbody">' +
    (dft ? '<p class="errline">線上內容不是 Auto DDL 最後部署的版本（流程外修改）。</p>' : '') +
    '<dl class="vs"><dt>實際運行</dt><dd>' + chipH(L) + ' <span class="sub">' + (mt ? '對應 Tag ' + mt : '未對應 Tag') + ' · ' + dl(S.day) + ' 讀取</span></dd>' +
    '<dt>最新變更</dt><dd>' + (hx2 ? '單號 ' + hd.id + '（' + STL[hx2.st] + '）' : '<span class="sub">沒有進行中的單</span>') + '</dd>' +
    '<dt>本輪還原基準</dt><dd>' + (hx2 && hx2.cap ? (hx2.baseline === null ? '原本沒有' : chipH(hx2.baseline)) + ' <span class="sub">單號 ' + hx2.from + ' 第一次變更前</span>' : '<span class="sub">沒有進行中的一輪</span>') + '</dd>' +
    '<dt>最近結案</dt><dd>' + (r && r.tag ? 'Tag ' + r.tag + ' · 單號 ' + r.order : '<span class="sub">沒有結案紀錄</span>') + '</dd>' +
    '<dt>部署前備份</dt><dd>' + (r && r.prev ? chipH(r.prev.key) + ' <span class="sub">' + esc(PL(r.prev)) + '</span>' : '<span class="sub">沒有</span>') + '</dd></dl>' +
    '<div class="acts">' + (S.role === 'eng' && canRb ? (dft ? eb('線上被改過，走例外退版', 'rbopen', key, 'warn') : eb('開退版單：退回部署前備份', 'rbopen', key, 'go')) : '') +
    (hd ? vb('打開單號 ' + hd.id, 'open', hd.id, 'ghost') : '') + '</div>' +
    (!canRb && why ? '<p class="sub">不能從這裡退版：' + esc(why) + '。</p>' : '') +
    (S.role === 'eng' && canRb ? '<p class="sub">退版的目標由平台帶入，不能選更早的版本；要更早的版本請重新上傳，走一次新流程。</p>' : '') + '</div></aside>';
}

/* ---------- 本週摘要（各層級主管） ---------- */
function vSummary(){
  const lo = S.day - 6, inR = d => d >= lo && d <= S.day;
  const touched = S.orders.filter(o => inR(o.day) || o.log.some(e => inR(e[0])));
  const groups = new Set(touched.map(vKey)), closedIn = touched.filter(o => o.closed && o.log.some(e => inR(e[0]) && /^結案/.test(e[2])));
  const tiles = [['異動', groups.size], ['完成並保留新版', closedIn.filter(o => o.result && o.result.out === 'done' && isKeep(o) && o.purpose !== 'rollback').length], ['PI Run', touched.filter(o => o.purpose === 'restore').length],
    ['退版', touched.filter(o => o.purpose === 'rollback').length], ['中止或部分完成', closedIn.filter(o => o.result && o.result.out === 'partial').length], ['還在進行', touched.filter(o => !o.closed && o.sign !== '已駁回').length]];
  const ex = vExceptions(touched, inR), drift = vCells().filter(z => z.s === 'drift');
  let h = '<div class="vhead"><div><h1>本週摘要 <span class="sub">' + dl(lo, true) + '–' + dl(S.day, true) + '</span></h1><p class="sub">每週一由平台送給團隊各層級主管（管道待確認）。不用登入也能從信裡點進每次異動的證據。</p></div></div>';
  h += '<section class="card"><p class="vlead">這週 ' + groups.size + ' 次異動，' + (ex.length + drift.length ? '有 ' + (ex.length + drift.length) + ' 件例外要知道。' : '沒有例外。') + '</p><div class="kpis">' + tiles.map(t => '<div class="kpi"><b>' + t[1] + '</b><span>' + t[0] + '</span></div>').join('') + '</div></section>';
  h += '<section class="card"><h2>例外</h2>';
  if (!ex.length && !drift.length) h += '<p>這週沒有例外。</p>';
  else h += '<ul class="vexl">' + drift.map(z => '<li><b>流程外修改</b> <span class="mono">' + z.c + ' · ' + z.fb + ' · ' + esc(z.o) + '</span>：線上內容不是 Auto DDL 最後部署的版本 ' + vb('看版本', 'cellgo', z.c + '|' + z.fb + '|' + z.o, 'sm ghost') + '</li>').join('') +
    ex.map(e => { const o = order(e[3]); return '<li><span class="mono sub">' + dl(e[0], true) + '</span> <b>' + esc(e[1]) + '</b> ' + vTitle(o) + '：' + rich(e[2]) + ' ' + vb('看證據', 'open', e[3], 'sm ghost') + '</li>'; }).join('') + '</ul>';
  h += '</section><section class="card"><h2>這週的異動</h2><ul class="vexl">' + [...groups].map(k => { const g = S.orders.filter(o => vKey(o) === k), o = vLead(g), s = vState(o);
    return '<li>' + vTitle(o) + ' · ' + vSys(o.cid) + ' · ' + PN(o.purpose) + ' ' + vPill(s.t, s.c) + ' ' + vb('打開', 'open', o.id, 'sm ghost') + '</li>'; }).join('') + '</ul></section>';
  return h;
}

/* ---------- 畫面 ---------- */
function render(){
  if (FROZEN) return;
  vInit();
  $('who').textContent = ROLE[S.role] || S.role;
  document.body.classList.toggle('marks', !!S.marks);
  $('vnav').innerHTML = vNav();
  const dataErr = DATA_ERRORS.length ? '<section class="card" style="border:2px solid var(--no)"><h2>資料檔有 ' + DATA_ERRORS.length + ' 個問題</h2><ul>' + DATA_ERRORS.slice(0, 12).map(e => '<li>' + esc(e) + '</li>').join('') + '</ul></section>' : '';
  const P = {inbox:vInbox, start:vStart, upload:vUpload, change:vChange, changes:vChanges, ver:vVer, summary:vSummary}[S.vp] || vInbox;
  $('vmain').innerHTML = dataErr + P();
  $('vdrawer').innerHTML = vDrawer();
  document.body.classList.toggle('vdrawn', !!$('vdrawer').innerHTML);
  $('layer').innerHTML = layerHtml();
}

function vAct(v, a){
  const st = S.vst;
  if (v === 'go'){ S.vp = a; S.vdraw = null; S.vcell = null; toast(); }
  else if (v === 'open'){ S.sel = a; S.vp = 'change'; S.vdraw = null; S.vcell = null; toast(); window.scrollTo(0, 0); }
  else if (v === 'do'){ const p = a.split('|'); S.sel = p[0]; act(p[1], p[2]); return; }
  else if (v === 'start'){ S.vst = {cid:'', cp:'', purpose:'', tag:'', files:null, adj:false}; S.vp = 'start'; }
  else if (v === 'upload'){
    const f = st ? vForm() : null, cid = (f && f.cid) || (S.ed && S.ed.cid) || Object.keys(SYS)[0];
    if (!S.ed || S.ed.cid !== cid || !S.ed.branch) S.ed = {cid:cid, branch:'master', chg:{}, cur:'', msg:'', up:f && f.fab ? 'MAJOR/' + f.fab : 'MAJOR/ALL', seen:{}, revert:{}};
    S.vp = 'upload';
  }
  else if (v === 'usetag'){ const m = S.mrs.filter(x => String(x.id) === a)[0]; S.vst = {cid:m.cid, cp:'', purpose:'', tag:m.tag, files:null, adj:false}; S.vp = 'start'; }
  else if (v === 'mrfix'){ S.vp = 'upload'; act('mrfix', a); return; }
  else if (v === 'adj'){ st.adj = !st.adj; if (st.adj && !st.files) st.files = vAuto(vForm()).pick.slice(); }
  else if (v === 'vmv'){ const p = a.split(':'), i = +p[0], j = i + (+p[1]), F = st.files, f = vForm(), T = q => kindOfContent(tagsOf(f.cid)[f.tag][q]) === 'TABLE';
    if (j >= 0 && j < F.length && T(F[i]) === T(F[j])){ const x = F[i]; F[i] = F[j]; F[j] = x; } else toast(no('資料表固定排在最前面，不能和程式物件交換')); }
  else if (v === 'create'){
    const f = vForm(), files = st.adj && st.files ? st.files : vAuto(f).pick;
    S.form = {type:'', cid:f.cid, fab:f.fab, cp:f.cp, purpose:f.purpose, tag:f.tag, files:files.slice()};
    const r = createOrder();
    S.form = {type:'', cid:'', fab:'', cp:'', purpose:'', tag:'', files:[]};
    toast(r);
    if (r.ok){ S.vst = null; S.vp = 'change'; S.vdraw = null; }
  }
  else if (v === 'draw'){ S.vdraw = S.vdraw === +a ? null : +a; }
  else if (v === 'undraw') S.vdraw = null;
  else if (v === 'cell'){ S.vcell = S.vcell === a ? null : a; }
  else if (v === 'cellgo'){ S.vp = 'ver'; S.vcell = a; }
  else if (v === 'uncell') S.vcell = null;
  else if (v === 'flt') S.vflt = a;
  else if (v === 'print'){ window.print(); return; }
  render();
}
document.addEventListener('click', e => {
  const t = e.target.closest ? e.target.closest('[data-v]') : null;
  if (!t || t.disabled) return;
  e.stopPropagation();
  vAct(t.dataset.v, t.dataset.a);
}, true);
document.addEventListener('keydown', e => {
  const t = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && t && t.dataset && t.dataset.v && t.tagName !== 'BUTTON'){ e.preventDefault(); vAct(t.dataset.v, t.dataset.a); }
  if (e.key === 'Escape' && !S.modal && (S.vdraw !== null || S.vcell)){ S.vdraw = null; S.vcell = null; render(); }
});
document.addEventListener('change', e => {
  const t = e.target, b = t && t.dataset && t.dataset.vb, st = S.vst;
  if (!b || !st) return;
  if (b === 'vcp'){ st.cp = t.value; st.tag = st.tag && st.cid ? st.tag : ''; st.files = null; st.adj = false; }
  else if (b === 'vpur'){ st.purpose = t.value; st.files = null; st.adj = false; }
  else if (b === 'vtag'){ st.tag = t.value; st.files = null; st.adj = false; }
  else if (b === 'vfile'){ const F = st.files || (st.files = []); const i = F.indexOf(t.value); if (t.checked && i < 0) F.push(t.value); if (!t.checked && i >= 0) F.splice(i, 1); const f = vForm(); st.files = tablesFirst(f, F); }
  render();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (!t || !t.dataset || t.dataset.vb !== 'vq') return;
  S.vq = t.value; const pos = t.selectionStart; render();
  const q = $('vq'); if (q){ q.focus(); try { q.setSelectionRange(pos, pos); } catch (er) {} }
});
