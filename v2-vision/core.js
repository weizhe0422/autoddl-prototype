/* 自動產生，請不要手動修改。來源：../index.html；產生方式：node v2-vision/build-core.js */
/* ---------- 抽自 index.html：規則、資料、開單、執行、還原、結案 ---------- */
const VERSION = 15;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
const $ = id => document.getElementById(id);
const ok = (m, x) => Object.assign({ok:true, msg:m}, x || {}), no = m => ({ok:false, msg:m});

/* ================= 物件內容：用名稱與幾個特性產生原始碼，雜湊由原始碼算出 ================= */
function src(c){
  if (c.indexOf('RAW|') === 0){ const v = DB[c]; return (v !== undefined ? v : (((S && S.blobs) || {})[c.slice(4)] || '')).split('\n'); }
  const p = c.split('|'), kind = p[0], name = p[1], f = (p[2] || '').split(',').filter(Boolean), has = x => f.indexOf(x) >= 0, L = [];
  if (kind === 'NONE') return ['-- 說明：這次異動的備註'];
  if (kind === 'TABLE'){
    L.push('CREATE TABLE ' + name + ' (', '  ID        NUMBER        NOT NULL,', '  FAB       VARCHAR2(10)  NOT NULL,');
    if (has('fee')) L.push('  FEE       NUMBER(10,2),');
    if (has('cols')) L.push('  NOTE      VARCHAR2(200),');
    L.push('  UPDATE_TM DATE          DEFAULT SYSDATE,', '  CONSTRAINT PK_' + name + ' PRIMARY KEY (ID)', ');');
    if (has('idx')) L.push('CREATE INDEX IX_' + name + '_FAB ON ' + name + ' (FAB);');
    return L;
  }
  if (kind === 'VIEW'){
    L.push('CREATE OR REPLACE VIEW ' + name + ' AS', '  SELECT ORDER_ID, FAB, SUM(AMOUNT) AS AMOUNT');
    if (has('rush')) L.push('       , SUM(RUSH_FEE) AS RUSH_FEE');
    L.push('    FROM T_ORDER', '   GROUP BY ORDER_ID, FAB;');
    return L;
  }
  const fn = kind === 'FUNCTION';
  L.push('CREATE OR REPLACE ' + kind + ' ' + name + (fn ? '(p_id IN NUMBER) RETURN NUMBER IS' : '(p_id IN NUMBER) IS'), '  v_rate NUMBER := 0;', '  v_fee  NUMBER := 0;', 'BEGIN');
  L.push('  IF order_qty(p_id) >= 100 THEN', '    v_rate := v_rate + 0.05;', '  END IF;');
  if (has('vip')) L.push("  IF cust_level(p_id) = 'VIP' THEN", '    v_rate := v_rate + 0.03;', '  END IF;');
  if (has('rush') || has('rush15')) L.push("  IF is_rush(p_id) = 'Y' THEN", '    v_fee := ' + (has('rush15') ? '0.15' : '0.10') + ';', '  END IF;');
  if (has('f99')) L.push('  -- F99 專用：夜班加成', '  v_rate := v_rate + fab99_night(p_id);');
  if (has('f12')) L.push('  -- F12 專用：量測站扣除', '  v_rate := v_rate - fab12_metro(p_id);');
  if (has('f77')) L.push('  -- F77 專用：報價有效期', '  check_quote_valid(p_id);');
  if (has('hot')) L.push('  -- 線上直接修改：臨時調整', '  v_rate := v_rate + 0.01;');
  L.push(fn ? '  RETURN subtotal(p_id) * (1 - v_rate) * (1 + v_fee);' : '  set_amount(p_id, subtotal(p_id) * (1 - v_rate) * (1 + v_fee));', 'END;');
  return L;
}
function fnv(s){ let h = 0x811c9dc5; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return ('0000000' + (h >>> 0).toString(16)).slice(-8).slice(0, 7); }
const HC = {};
const hashOf = c => c ? (HC[c] || (HC[c] = fnv(src(c).join('\n')))) : '—';
const kindOfContent = c => { const m = /CREATE\s+(?:OR\s+REPLACE\s+)?(PROCEDURE|VIEW|FUNCTION|TABLE|PACKAGE)/i.exec(src(c).join('\n')); return m ? m[1].toUpperCase() : ''; };
const KNAME = {PROCEDURE:'Procedure', VIEW:'View', FUNCTION:'Function', TABLE:'Table'};
const withF = (c, f) => { const p = c.split('|'), a = (p[2] || '').split(',').filter(Boolean); if (a.indexOf(f) < 0) a.push(f); return p[0] + '|' + p[1] + '|' + a.sort().join(','); };
const K = (kind, name, f) => kind + '|' + name + '|' + (f || []).slice().sort().join(',');

/* ================= 虛擬資料 ================= */
/* ================= 資料：全部來自 data.js（window.AUTODDL_DATA），替換成公司內部資料即可 ================= */
const D = window.AUTODDL_DATA;
if (!D){ document.body.innerHTML = '<p style="padding:24px;font:16px/1.6 sans-serif">找不到資料檔 <b>data.js</b>。請確認 data.js 和 index.html 放在同一個資料夾。</p>'; throw new Error('AUTODDL_DATA missing'); }
/* 內容以完整文字保存；相同文字共用同一個 key，平台用 key 是否相同判斷內容是否一致 */
const DB = {}, TXT = new Map(); let DN = 0;
const intern = t => { if (t === null || t === undefined) return null; t = String(t).replace(/\r\n/g, '\n').replace(/\s+$/, ''); if (TXT.has(t)) return TXT.get(t); const k = 'RAW|d' + (++DN); TXT.set(t, k); DB[k] = t; return k; };
const T0 = Date.parse(D.today + 'T00:00:00Z');
const dayOf = s => Math.round((Date.parse(String(s).slice(0, 10) + 'T00:00:00Z') - T0) / 864e5);
const SYS = {};
Object.keys(D.systems || {}).forEach(c => { const s = D.systems[c]; SYS[c] = {name:s.name || c, fabs:(s.fabs || []).slice(), tags:{}};
  Object.keys(s.tags || {}).forEach(t => { SYS[c].tags[t] = {}; Object.keys(s.tags[t]).forEach(p => { SYS[c].tags[t][p] = intern(s.tags[t][p]); }); }); });
const CP = {};
Object.keys(D.changeTickets || {}).forEach(c => { CP[c] = D.changeTickets[c].map(x => ({id:x.id, fab:x.fab, day:dayOf(x.date), st:x.status || '', objs:(x.objects || []).map(String)})); });
const GRANT = Object.assign({read:'APP_READ_ROLE', write:'APP_WRITE_ROLE'}, D.grants || {});
/* 資料檢查：有問題時在畫面上方列出，方便替換資料時除錯 */
function validateData(){
  const err = [], fabs = c => (SYS[c] ? SYS[c].fabs : []);
  if (!D.today || isNaN(T0)) err.push('today 必須是 YYYY-MM-DD');
  if (!Object.keys(SYS).length) err.push('systems 至少要有一個 CID');
  (D.orders || []).forEach(o => {
    const w = '單號 ' + o.id + '：';
    if (!SYS[o.cid]) { err.push(w + '找不到 CID ' + o.cid); return; }
    if (fabs(o.cid).indexOf(o.fab) < 0) err.push(w + o.cid + ' 沒有廠區 ' + o.fab);
    if (!SYS[o.cid].tags[o.tag] && o.purpose !== 'rollback') err.push(w + o.cid + ' 沒有 Tag ' + o.tag);
    (o.objects || []).forEach(x => { if (x.content === undefined && !(SYS[o.cid].tags[o.tag] || {})[x.path]) err.push(w + 'Tag ' + o.tag + ' 裡沒有檔案 ' + x.path + '（或在物件上直接提供 content）'); });
  });
  Object.keys(D.changeTickets || {}).forEach(c => { if (!SYS[c]) err.push('changeTickets 的 ' + c + ' 不在 systems 裡'); });
  return err;
}
const DATA_ERRORS = validateData();
const WD = ['日', '一', '二', '三', '四', '五', '六'];
function dl(d, full){ const t = new Date(T0 + d * 864e5); const m = t.getUTCMonth() + 1, dd = t.getUTCDate(); return (full ? t.getUTCFullYear() + '/' : '') + m + '/' + (dd < 10 ? '0' : '') + dd + (full ? '' : '（' + WD[t.getUTCDay()] + '）'); }
const objName = path => path.split('/').pop().replace(/\.[^.]+$/, '');
const ROLE = Object.assign({eng:'工程師', mgr:'主管'}, D.roles || {});

function initState(){
  const m3 = (o, f) => { const r = {}; Object.keys(o || {}).forEach(k => { r[k] = f(o[k]); }); return r; };
  const L = m3(D.live, fabs => m3(fabs, objs => m3(objs, intern)));
  const R = m3(D.records, fabs => m3(fabs, objs => m3(objs, r => ({key:intern(r.content), tag:r.tag || '', order:String(r.order || ''),
    prev:r.prev ? {key:intern(r.prev.content), tag:r.prev.tag || '', order:String(r.prev.order || ''), outside:!!r.prev.outside, recTag:r.prev.recordTag || ''} : null}))));
  Object.keys(SYS).forEach(c => { L[c] = L[c] || {}; R[c] = R[c] || {}; SYS[c].fabs.forEach(f => { L[c][f] = L[c][f] || {}; R[c][f] = R[c][f] || {}; }); });
  let CS = 0;
  const orders = (D.orders || []).filter(o => SYS[o.cid]).map(o => {
    const files = SYS[o.cid].tags[o.tag] || {};
    return {id:String(o.id), day:dayOf(o.date), type:o.type || 'Major', purpose:o.purpose || 'keep', cid:o.cid, fab:o.fab, tag:o.tag, cp:o.cp || '', sign:(o.sign === '已退單' ? '已駁回' : o.sign) || '待簽核', closed:!!o.closed, src:null, dkeep:false,
      objs:(o.objects || []).map(x => { const nk = x.content !== undefined ? intern(x.content) : files[x.path];
        return {path:x.path, obj:objName(x.path), kind:KNAME[kindOfContent(nk)] || '', newKey:nk, prepared:intern(x.before), st:x.status || 'Wait', baseline:x.backup === null || x.backup === undefined ? null : intern(x.backup), runs:x.runs || 0, hold:false, blk:null, note:x.note || ''}; }).map(x => {
        x.cap = x.baseline !== null || x.st !== 'Wait'; x.exp = x.st === 'Success' ? x.newKey : (x.cap ? x.baseline : x.prepared); x.before = x.cap ? x.baseline : null; x.from = x.cap ? String(o.id) : ''; x.ap = null; x.arc = null; x.cseq = x.cap ? ++CS : 0; x.rseq = x.st === 'Success' ? ++CS : 0; return x; }),
      log:(o.log || []).map(l => [dayOf(l.date), l.who, l.text])};
  });
  const ids = orders.map(o => parseInt(o.id, 10)).filter(n => !isNaN(n)), first = Object.keys(SYS)[0] || '', ff = first ? (SYS[first].fabs[0] || '') : '';
  const open = orders.filter(o => !o.closed && o.sign !== '已駁回')[0];
  return {v:VERSION, day:0, seq:ids.length ? Math.max.apply(null, ids) : 9000, live:L, rec:R, orders:orders, role:'eng', page:'list', flt:'mine', sel:open ? open.id : (orders[0] ? orders[0].id : ''), next:'Success', nextR:'Success', cseq:CS, rseq:CS, marks:false, tools:false, xtags:{}, blobs:{}, bseq:0, mrs:[], mseq:40, ed:null, mrule:'warn', modal:null, toast:null,
    form:{type:'Major', cid:'', fab:'', cp:'', purpose:'', tag:'', files:[]}, vcid:first, tcid:first, tfab:ff, tobj:first && ff ? (Object.keys(L[first][ff] || {})[0] || '') : ''};
}
let S = null;
const order = id => S.orders.filter(o => o.id === id)[0] || null;
const liveOf = (cid, fab, obj) => (S.live[cid] && S.live[cid][fab] && S.live[cid][fab][obj]) || null;
const setLive = (cid, fab, obj, k) => { S.live[cid][fab] = S.live[cid][fab] || {}; S.live[cid][fab][obj] = k; };
const recOf = (cid, fab, obj) => (S.rec[cid] && S.rec[cid][fab] && S.rec[cid][fab][obj]) || null;
function log(o, who, text){ o.log.push([S.day, who, text]); }
const hx = k => '[[' + hashOf(k) + ']]';

/* 哪一張未結案的單正在使用這個物件（已部署、還沒還原或結案） */
/* 物件被一張單占用：已經擷取過部署前內容（包含原本不存在的新物件），而且還沒還原、沒保留現況、沒取消 */
const holds = x => x.cap && ['Restored', 'Kept', 'Cancelled'].indexOf(x.st) < 0;
function holder(cid, fab, obj, except){
  return S.orders.filter(o => !o.closed && o.sign !== '已駁回' && o.id !== except && o.cid === cid && o.fab === fab && o.objs.some(x => x.obj === obj && holds(x)))[0] || null;
}
/* 一輪 = 一張 Change Platform 單：同一張 CP 單、同一廠、同一物件，第一次變更前的內容就是整輪的還原基準 */
function roundBase(o, x){
  if (o.purpose === 'rollback') return null;
  let best = null;
  S.orders.forEach(o2 => { if (o2 === o || o2.purpose === 'rollback' || o2.sign === '已駁回' || o2.cid !== o.cid || o2.fab !== o.fab || o2.cp !== o.cp) return;
    o2.objs.forEach(y => { if (y.obj === x.obj && y.cap && (!best || y.cseq < best.y.cseq)) best = {y:y, o:o2}; }); });
  return best ? {key:best.y.baseline, from:best.y.from || best.o.id} : null;
}
const roundCount = (cid, fab, cp) => S.orders.filter(o => o.cid === cid && o.fab === fab && o.cp === cp && o.sign !== '已駁回').length;
const baseTxt = (o, x) => x.baseline === null ? '原本沒有這個物件' : hx(x.baseline);
const STL = {Wait:'Wait', Success:'Success', Fail:'Fail', Restored:'Restored', Unknown:'待確認', RestoreFail:'還原失敗', Kept:'保留現況', Cancelled:'取消'};
const runnable = (o, x) => ['Wait', 'Fail'].indexOf(x.st) >= 0 || (x.st === 'Restored' && o.purpose !== 'restore');
/* 平台預期線上應該是什麼：有單在用就是那張單部署的內容，否則是版本紀錄 */
function expected(cid, fab, obj){
  const h = holder(cid, fab, obj, null);
  if (h){ const x = h.objs.filter(y => y.obj === obj)[0]; return x.exp; }
  const r = recOf(cid, fab, obj);
  return r ? r.key : null;
}
const drifted = (cid, fab, obj) => { const L = liveOf(cid, fab, obj), e = expected(cid, fab, obj); return L !== null && e !== null && L !== e; };

/* ================= 開單 ================= */
const ENTRY_KINDS = {MAJOR:['PROCEDURE', 'VIEW', 'FUNCTION'], MINOR:['TABLE']};
const isTbl = x => kindOfContent(x.newKey) === 'TABLE';
/* 畫面上不再用 Major／Minor：程式物件＝Procedure／View／Function，資料表＝Table */
const typeOf = objs => { const t = objs.filter(isTbl).length, m = objs.length - t; return [m ? m + ' 個程式物件' : '', t ? t + ' 個資料表' : ''].filter(Boolean).join('、') || '—'; };
const kindsOf = objs => { const t = objs.some(isTbl), m = objs.some(x => !isTbl(x)); return t && m ? '程式物件 + 資料表' : (t ? '資料表' : '程式物件'); };
/* Table 一律排在前面：同一張單裡 Proc／View 依賴的 Table 要先成功 */
const tablesFirst = (f, list) => list.filter(p => kindOfContent(tagsOf(f.cid)[f.tag][p]) === 'TABLE').concat(list.filter(p => kindOfContent(tagsOf(f.cid)[f.tag][p]) !== 'TABLE'));
function filesFor(f){
  if (!f.cid || !f.fab || !f.tag) return [];
  const files = tagsOf(f.cid)[f.tag];
  return Object.keys(files).filter(p => { const seg = p.split('/'); return ENTRY_KINDS[seg[0]] && (seg[1] === 'ALL' || seg[1] === f.fab) && ENTRY_KINDS[seg[0]].indexOf(kindOfContent(files[p])) >= 0; });
}
/* 開單時對每個檔案做的檢查，回傳 [等級, 說明]：0 不能選、1 正常、2 提醒 */
function fileCheck(f, path){
  const files = tagsOf(f.cid)[f.tag] || {}, seg = path.split('/');
  if (!files[path]) return [0, 'Tag ' + f.tag + ' 裡沒有這個檔案'];
  if (!ENTRY_KINDS[seg[0]] || (seg[1] !== 'ALL' && seg[1] !== f.fab)) return [0, '這個檔案在 /' + seg[0] + '/' + seg[1] + '/，不是 ' + f.fab + ' 可以部署的資料夾'];
  const k = files[path], obj = objName(path), L = liveOf(f.cid, f.fab, obj);
  if (L === k) return [0, '和 ' + f.fab + ' 線上相同，不需要部署'];
  const bad = contentChecks(path, src(k).join('\n')).filter(c => c[0] === 0)[0];
  if (bad) return [0, '內容檢查不通過：' + bad[1]];
  const cp = (CP[f.cid] || []).filter(c => c.id === f.cp)[0];
  if (cp && cp.objs.indexOf(obj) < 0) return [0, '不在 ' + f.cp + ' 核准的物件範圍內'];
  const h = holder(f.cid, f.fab, obj, null);
  if (h) return [2, '單號 ' + h.id + ' 正在使用這個物件，執行時會擋下'];
  if (drifted(f.cid, f.fab, obj)) return [2, f.fab + ' 線上內容不是 Auto DDL 最後部署的版本，簽核時主管會看到'];
  if (L === null) return [1, f.fab + ' 還沒有這個物件，會新建'];
  return [1, '和 ' + f.fab + ' 線上有差異'];
}
function createOrder(){
  const f = S.form;
  if (S.role !== 'eng') return no('開單由工程師操作');
  if (!f.cid || !f.fab || !f.cp || !f.purpose || !f.tag) return no('請依序完成 CID、廠區、Change Platform 單、目的和 Tag');
  if (!SYS[f.cid] || SYS[f.cid].fabs.indexOf(f.fab) < 0) return no(f.cid + ' 沒有廠區 ' + f.fab);
  if (['keep', 'restore'].indexOf(f.purpose) < 0) return no('目的只能是正式上線或 PI Run');
  if (!tagsOf(f.cid)[f.tag]) return no(f.cid + ' 沒有 Tag ' + f.tag);
  if (!cpList(f.cid, f.fab).some(c => c.id === f.cp)) return no(f.cp + ' 不能用：要選這個 CID、這個廠、已核准、執行日還沒過的 Change Platform 單');
  if (S.mrule === 'block' && f.tag[0] === 'D' && f.purpose === 'keep') return no('正式上線只能用 M 開頭的 Tag');
  if (!f.files.length) return no('請至少勾選一個檔案');
  const names = f.files.map(objName), dup = names.filter((n, i) => names.indexOf(n) !== i)[0];
  if (dup) return no(dup + ' 同時選了 ALL 和 ' + f.fab + ' 兩份，同一個物件只能選一份');
  const bad = f.files.filter(p => fileCheck(f, p)[0] === 0)[0];
  if (bad) return no(objName(bad) + '：' + fileCheck(f, bad)[1]);
  if (f.purpose === 'restore' && f.files.some(p => kindOfContent(tagsOf(f.cid)[f.tag][p]) === 'TABLE')) return no('PI Run 不能包含資料表（資料表不提供還原）');
  const id = String(++S.seq), files = tagsOf(f.cid)[f.tag];
  const o = {id:id, day:S.day, type:'', purpose:f.purpose, cid:f.cid, fab:f.fab, tag:f.tag, cp:f.cp, sign:'待簽核', closed:false, log:[],
    objs:f.files.map(p => ({path:p, obj:objName(p), kind:KNAME[kindOfContent(files[p])], newKey:files[p], prepared:liveOf(f.cid, f.fab, objName(p)), st:'Wait', baseline:null, runs:0, hold:false, blk:null, note:'', cap:false, exp:null, before:null, from:'', ap:null, arc:null, cseq:0, rseq:0}))};
  const src0 = (S.mrs || []).filter(m => m.st === 'merged' && m.cid === f.cid && m.tag === f.tag)[0];
  o.src = src0 ? {id:src0.id, by:src0.by, rev:src0.rev, urg:src0.urg, msg:src0.msg, revert:Object.values(src0.revert || {})} : null;
  o.dkeep = f.tag[0] === 'D' && f.purpose === 'keep';
  o.type = kindsOf(o.objs);
  log(o, 'eng', '開單：' + typeOf(o.objs) + '，' + PN(o.purpose) + '，' + o.cid + ' · ' + o.fab + ' · Tag ' + o.tag + ' · ' + o.cp);
  log(o, 'sys', '讀取 ' + o.fab + ' 線上內容並比對：' + o.objs.length + ' 個物件有差異' + (o.objs.some(x => drifted(o.cid, o.fab, x.obj)) ? '；有物件的線上內容不是最後部署的版本' : ''));
  log(o, 'sys', o.src ? 'Tag ' + o.tag + ' 來自 Auto DDL MR !' + o.src.id + '：' + o.src.msg + '（' + o.src.by + ' 修改，' + o.src.rev + ' 審核）' : 'Tag ' + o.tag + ' 是在 GitLab 建立的');
  if (o.dkeep) log(o, 'sys', '正式上線使用 develop Tag ' + o.tag + '（緩衝期允許，主管簽核時會看到）');
  o.objs.forEach(x => { x.exp = x.prepared; });
  S.orders.unshift(o); S.sel = id;
  return ok('已開立 Auto DDL 單 ' + id + '，等待主管簽核');
}

/* ================= 單的操作 ================= */
const cpOf = o => (CP[o.cid] || []).filter(c => c.id === o.cp)[0] || null;
/* 可以選的 Change Platform 單：已核准、廠區相同、執行日還沒過 */
const cpList = (cid, fab) => (CP[cid] || []).filter(c => c.fab === fab && c.day >= S.day && c.st === '已核准');
function runChecks(o, x){
  const L = liveOf(o.cid, o.fab, x.obj), h = holder(o.cid, o.fab, x.obj, o.id), cp = cpOf(o);
  const ck = [[o.sign === '已簽核' ? 1 : 0, o.sign === '已簽核' ? '主管已簽核' : '主管還沒簽核']];
  if (!cp) ck.push([0, '在 Change Platform 查不到 ' + o.cp + '，不能執行']);
  else {
    ck.push([cp.st === '已核准' ? 1 : 0, cp.st === '已核准' ? o.cp + ' 已核准' : o.cp + ' 目前是「' + (cp.st || '狀態不明') + '」，不是已核准']);
    ck.push([cp.fab === o.fab ? 1 : 0, cp.fab === o.fab ? o.cp + ' 核准的廠區是 ' + o.fab : o.cp + ' 核准的廠區是 ' + cp.fab + '，不是 ' + o.fab]);
    ck.push([cp.objs.indexOf(x.obj) >= 0 ? 1 : 0, cp.objs.indexOf(x.obj) >= 0 ? x.obj + ' 在 ' + o.cp + ' 的核准範圍內' : x.obj + ' 不在 ' + o.cp + ' 的核准範圍內']);
    ck.push([cp.day === S.day ? 1 : 0, cp.day === S.day ? o.cp + ' 的執行日是今天' : o.cp + ' 的執行日是 ' + dl(cp.day) + '，今天是 ' + dl(S.day)]);
  }
  ck.push([L === x.exp ? 1 : 0, L === x.exp ? o.fab + ' 線上內容和平台預期的相同 ' + hx(L) : o.fab + ' 線上內容 ' + hx(L) + ' 和平台預期的 ' + hx(x.exp) + ' 不同', 'live']);
  const seg = x.path.split('/'), okDir = seg[1] === 'ALL' || seg[1] === o.fab;
  ck.push([okDir ? 1 : 0, okDir ? '檔案來自 /' + seg[0] + '/' + seg[1] + '/，是 ' + o.fab + ' 可以部署的資料夾' : '檔案來自 /' + seg[0] + '/' + seg[1] + '/，不是 ' + o.fab + ' 可以部署的資料夾']);
  const bad = contentChecks(x.path, src(x.newKey).join('\n')).filter(c => c[0] === 0);
  ck.push([bad.length ? 0 : 1, bad.length ? '內容檢查：' + bad.map(c => c[1]).join('；') : '內容建立的物件就是 ' + x.obj]);
  ck.push([h ? 0 : 1, h ? '單號 ' + h.id + ' 正在使用 ' + x.obj : '沒有其他單正在使用 ' + x.obj]);
  return ck.concat(!isTbl(x) && o.objs.some(y => isTbl(y) && y.st !== 'Success') ? [[0, '同一張單的資料表還沒全部成功：' + o.objs.filter(y => isTbl(y) && y.st !== 'Success').map(y => y.obj).join('、') + ' 要先執行']] : []);
}
function runObj(o, i){
  if (S.role !== 'eng') return no('Run 由工程師操作');
  const x = o.objs[i];
  if (o.closed || o.sign === '已駁回' || !x || !runnable(o, x) || x.hold) return no('這個物件現在不能執行');
  const ck = runChecks(o, x);
  if (!ck.every(c => c[0] === 1)){ x.blk = ck; log(o, 'sys', x.obj + ' 執行前檢查擋下：' + ck.filter(c => !c[0]).map(c => c[1]).join('；')); return no(x.obj + ' 被執行前檢查擋下，沒有任何變更'); }
  x.blk = null;
  if (!x.cap){
    const rb = roundBase(o, x);
    x.cap = true; x.cseq = ++S.cseq; x.baseline = rb ? rb.key : liveOf(o.cid, o.fab, x.obj); x.from = rb ? rb.from : o.id;
    log(o, 'sys', rb ? x.obj + ' 執行前檢查通過。' + o.cp + ' 這一輪之前已經變更過，還原基準沿用本輪第一次變更前的內容 ' + baseTxt(o, x) + '（單號 ' + x.from + '）'
      : x.obj + ' 執行前檢查通過，自動備份部署前內容 ' + baseTxt(o, x) + '，作為 ' + o.cp + ' 這一輪的還原基準');
  }
  x.before = liveOf(o.cid, o.fab, x.obj); x.runs++; x.undo = false;
  const R = S.next;
  if (R === 'Success'){
    setLive(o.cid, o.fab, x.obj, x.newKey); x.st = 'Success'; x.exp = x.newKey; x.rseq = ++S.rseq; x.note = '';
    log(o, 'eng', 'Run ' + x.obj + '：Success，線上內容 ' + hx(x.newKey));
    return ok(x.obj + ' 執行成功');
  }
  if (R === 'Timeout'){
    setLive(o.cid, o.fab, x.obj, x.newKey); x.st = 'Unknown'; x.exp = null; x.note = 'DBA API 逾時，結果未確認';
    log(o, 'eng', 'Run ' + x.obj + '：DBA API 逾時，結果未確認。在查詢資料庫現況之前，這個物件不能再執行或結案');
    return no(x.obj + ' 逾時，結果未確認；請按「查詢資料庫現況」');
  }
  if (R === 'Fail'){
    x.st = 'Fail'; x.exp = x.before; x.note = '失敗，資料庫沒有變更';
    log(o, 'eng', 'Run ' + x.obj + '：Fail（DBA API 回傳錯誤，資料庫沒有變更）');
    return no(x.obj + ' 執行失敗，資料庫沒有變更；修正後可以再按 Run');
  }
  /* 已更新但驗證失敗 */
  setLive(o.cid, o.fab, x.obj, x.newKey);
  log(o, 'eng', 'Run ' + x.obj + '：已更新 ' + hx(x.newKey) + '，但驗證失敗');
  if (isTbl(x)){ x.st = 'Fail'; x.exp = x.newKey; x.note = '資料表已更新但驗證失敗；資料表不提供還原，請人工確認'; return no(x.obj + ' 已更新但驗證失敗；資料表不提供還原，請人工確認'); }
  if (S.nextR === 'Fail'){ x.st = 'RestoreFail'; x.exp = x.newKey; x.undo = true; x.note = '驗證失敗，自動還原也失敗：線上仍是這次的內容'; log(o, 'sys', x.obj + ' 自動還原到這次執行前的內容失敗，線上仍是 ' + hx(x.newKey)); return no(x.obj + ' 驗證失敗，自動還原也失敗；請再按還原'); }
  setLive(o.cid, o.fab, x.obj, x.before); x.st = 'Fail'; x.exp = x.before; x.note = '驗證失敗，已自動還原到這次執行前的內容';
  log(o, 'sys', x.obj + ' 驗證失敗，立即自動還原到這次執行前的內容 ' + (x.before === null ? '（原本沒有，已移除）' : hx(x.before)));
  return no(x.obj + ' 驗證失敗，已自動還原到這次執行前的內容；修正後可以再按 Run');
}
function probeObj(o, i){
  if (S.role !== 'eng') return no('需要工程師身分');
  const x = o.objs[i];
  if (!x || x.st !== 'Unknown') return no('這個物件不需要查詢');
  const L = liveOf(o.cid, o.fab, x.obj);
  if (L === x.newKey){ x.st = 'Success'; x.exp = L; x.rseq = ++S.rseq; x.note = '查詢後確認已部署'; log(o, 'sys', '查詢 ' + o.fab + ' 資料庫現況：' + x.obj + ' 是這次的內容 ' + hx(L) + '，判定 Success'); return ok(x.obj + ' 查詢後確認已部署成功'); }
  if (L === x.before){ x.st = 'Fail'; x.exp = L; x.note = '查詢後確認資料庫沒有變更'; log(o, 'sys', '查詢 ' + o.fab + ' 資料庫現況：' + x.obj + ' 仍是執行前的內容 ' + hx(L) + '，判定 Fail（沒有變更）'); return no(x.obj + ' 查詢後確認沒有變更，可以再執行'); }
  x.st = 'Fail'; x.exp = L; x.note = '查詢後發現線上內容和這次、執行前都不同，請查明';
  log(o, 'sys', '查詢 ' + o.fab + ' 資料庫現況：' + x.obj + ' 是 ' + hx(L) + '，和這次 ' + hx(x.newKey) + '、執行前 ' + hx(x.before) + ' 都不同');
  return no(x.obj + ' 線上內容和預期都不同，請查明');
}
function restoreObj(o, i){
  if (S.role !== 'eng') return no('還原由工程師操作');
  const x = o.objs[i];
  if (isTbl(x)) return no('資料表不提供還原（待決議）');
  if (['Success', 'RestoreFail'].indexOf(x.st) < 0 || o.closed || x.hold) return no('這個物件現在不能還原');
  const L = liveOf(o.cid, o.fab, x.obj);
  if (L !== x.exp){
    if (x.ap && x.ap.code === hashOf(L)){ x.arc = L; log(o, 'sys', x.obj + ' 依主管核准覆蓋還原：線上 ' + hx(L) + ' 和核准時相同，已完整存檔後覆蓋。核准原因：' + x.ap.reason); }
    else {
      const was = x.ap; x.ap = null; x.hold = true;
      log(o, 'sys', was ? x.obj + ' 主管核准時線上是 [[' + was.code + ']]，現在是 ' + hx(L) + '，核准失效，重新送主管決定' : x.obj + ' 還原前核對擋下：' + o.fab + ' 線上內容 ' + hx(L) + ' 不是平台預期的 ' + hx(x.exp) + '，送主管決定');
      return no(was ? '主管核准後線上又被改過，核准失效，已重新送主管決定' : '線上內容被改過，平台沒有直接覆蓋，已送主管決定');
    }
  }
  return doRestore(o, x);
}
function doRestore(o, x){
  if (S.nextR === 'Fail'){ x.st = 'RestoreFail'; x.note = '還原失敗，線上內容沒有改變'; log(o, 'sys', x.obj + ' 還原失敗（DBA API 回傳錯誤），線上仍是 ' + hx(liveOf(o.cid, o.fab, x.obj))); return no(x.obj + ' 還原失敗，線上沒有改變；可以再按還原'); }
  if (x.undo){
    /* 補做失敗的自動還原：回到「這次執行前」的內容（和自動還原的目標相同），不是整輪的還原基準 */
    setLive(o.cid, o.fab, x.obj, x.before); x.st = 'Fail'; x.exp = x.before; x.undo = false; x.hold = false; x.ap = null; x.note = '驗證失敗，已還原到這次執行前的內容';
    log(o, 'sys', x.obj + ' 還原到這次執行前的內容 ' + (x.before === null ? '（原本沒有，已移除）' : hx(x.before)) + '；修正後可以再執行');
    return ok(x.obj + ' 已還原到這次執行前的內容');
  }
  setLive(o.cid, o.fab, x.obj, x.baseline); x.st = 'Restored'; x.exp = x.baseline; x.hold = false; x.ap = null; x.note = '';
  log(o, 'sys', x.obj + ' 還原：平台帶入本輪還原基準 ' + baseTxt(o, x) + (x.from && x.from !== o.id ? '（單號 ' + x.from + ' 第一次變更前）' : '') + '，線上內容等於基準');
  return ok(x.obj + ' 已還原到基準');
}
/* 還原前發現線上被改過：主管三選一 */
function decideHold(o, i, how, reason){
  /* v2 改動：Principal 也可以做例外決定（RULES E5） */ if (S.role !== 'mgr' && S.role !== 'pri') return no('需要主管或 Principal 決定');
  const x = o.objs[i];
  if (!x || !x.hold) return no('這個物件不需要決定');
  const L = liveOf(o.cid, o.fab, x.obj), why = (reason || '').trim();
  if (how === 'approve'){
    if (!why) return no('核准覆蓋還原需要填寫原因');
    x.hold = false; x.ap = {code:hashOf(L), reason:why};
    /* v2 改動：例外決定的紀錄寫出實際決定的人 */ log(o, S.role, '核准覆蓋還原 ' + x.obj + '：核准時線上是 ' + hx(L) + '。原因：' + why);
    return ok('已核准。工程師還原時，線上必須仍是 ' + hashOf(L) + '，否則會重新送你決定');
  }
  x.hold = false; x.st = 'Kept'; x.exp = L;
  x.note = how === 'redo' ? '主管決定重新整合：把線上修改併進新版重新上傳，同一輪再開一張單' : '主管決定保留現況，中止還原';
  /* v2 改動：例外決定的紀錄寫出實際決定的人（保留現況／重新整合） */ log(o, S.role, (how === 'redo' ? '重新整合 ' : '保留現況並中止還原 ') + x.obj + '：線上維持 ' + hx(L) + (why ? '。說明：' + why : ''));
  return ok(x.note);
}
function recompare(o, i){
  if (S.role !== 'eng') return no('需要工程師身分');
  const x = o.objs[i];
  if (x.cap) return no('這個物件已經執行過，不能重新比對');
  x.prepared = liveOf(o.cid, o.fab, x.obj); x.exp = x.prepared; x.blk = null;
  if (o.sign === '已簽核') o.sign = '待簽核';
  log(o, 'eng', '以 ' + o.fab + ' 目前的線上內容 ' + hx(x.prepared) + ' 重新比對 ' + x.obj + '，差異改變，送主管重新簽核');
  return ok('已重新比對，等待主管重新簽核');
}
function signOrder(o, pass){
  if (S.role !== 'mgr') return no('簽核和駁回由主管操作');
  if (o.sign !== '待簽核') return no('這張單不是待簽核');
  o.sign = pass ? '已簽核' : '已駁回';
  log(o, 'mgr', pass ? '簽核' : '駁回');
  return ok('單號 ' + o.id + (pass ? ' 已簽核' : ' 已駁回，需要重新開立 Auto DDL 單'));
}
/* 任何結案方式都要先處理完的事 */
function closeCheck(o){
  if (o.closed) return '已結案';
  if (o.sign === '已駁回') return '已駁回';
  if (o.sign !== '已簽核') return '還沒簽核';
  const f = st => o.objs.filter(x => x.st === st).map(x => x.obj).join('、');
  if (o.objs.some(x => x.hold)) return o.objs.filter(x => x.hold).map(x => x.obj).join('、') + ' 在等主管決定';
  if (f('Unknown')) return f('Unknown') + ' 結果未確認，請先查詢資料庫現況';
  if (f('RestoreFail')) return f('RestoreFail') + ' 還原失敗，請再還原一次';
  if (o.objs.some(x => x.ap)) return o.objs.filter(x => x.ap).map(x => x.obj).join('、') + ' 主管已核准覆蓋還原，還沒執行';
  return '';
}
/* 「完成」結案的條件：正式上線全部 Success 且線上仍是這次的內容；PI Run 全部還原且線上等於基準 */
function fullCheck(o){
  if (isKeep(o)){
    const n = o.objs.filter(x => x.st !== 'Success');
    if (n.length) return n.map(x => x.obj + ' 是 ' + STL[x.st]).join('、');
    const d = o.objs.filter(x => liveOf(o.cid, o.fab, x.obj) !== x.newKey);
    return d.length ? d.map(x => x.obj).join('、') + ' 的線上內容已經不是這次部署的版本' : '';
  }
  const n = o.objs.filter(x => x.st !== 'Restored');
  if (n.length) return n.map(x => x.obj + ' 是 ' + STL[x.st]).join('、');
  const d = o.objs.filter(x => liveOf(o.cid, o.fab, x.obj) !== x.baseline);
  return d.length ? d.map(x => x.obj).join('、') + ' 的線上內容不等於還原基準' : '';
}
function closeOrder(o, res){
  if (S.role !== 'eng') return no('結案由工程師操作');
  const why = closeCheck(o);
  if (why) return no('不能結案：' + why);
  res = res || {};
  if (['done', 'partial'].indexOf(res.out) < 0) return no('請選擇結案方式');
  if (!res.ver) return no(isKeep(o) ? '請填驗證結果' : '請填測試結果');
  if (!(res.note || '').trim()) return no('請寫驗證說明');
  if (res.out === 'done'){
    const f = fullCheck(o);
    if (f) return no('不能以完成結案：' + f);
    if (isKeep(o) && res.ver !== 'pass') return no('驗證未通過不能以「完成並保留新版」結案；請先還原，或選「中止或部分完成」');
  } else {
    if (!(res.reason || '').trim()) return no('請填寫中止或部分完成的原因');
    if (!isKeep(o) && o.objs.some(x => x.st === 'Success')) return no('PI Run 已部署的物件要先還原：' + o.objs.filter(x => x.st === 'Success').map(x => x.obj).join('、'));
  }
  const cancel = o.objs.filter(x => ['Wait', 'Fail'].indexOf(x.st) >= 0 || (x.st === 'Restored' && isKeep(o)));
  if (res.out === 'partial') cancel.forEach(x => { x.st = 'Cancelled'; x.note = '結案時取消：' + res.reason.trim(); });
  o.closed = true; o.result = {out:res.out, ver:res.ver, note:res.note.trim(), reason:(res.reason || '').trim()};
  const kept = [];
  if (isKeep(o)) o.objs.forEach(x => {
    if (x.st !== 'Success' || liveOf(o.cid, o.fab, x.obj) !== x.newKey) return;
    S.rec[o.cid][o.fab] = S.rec[o.cid][o.fab] || {};
    const old = S.rec[o.cid][o.fab][x.obj], bk = x.cap ? x.baseline : x.prepared, same = old && old.key === bk;
    S.rec[o.cid][o.fab][x.obj] = {key:x.newKey, tag:o.tag, order:o.id, prev:bk ? {key:bk, tag:same ? old.tag : '', order:x.from || o.id, outside:!same, recTag:old ? old.tag : ''} : null};
    kept.push(x.obj);
  });
  const VL = isKeep(o) ? {pass:'驗證通過', fail:'驗證未通過'} : {pass:'測試通過', fail:'測試失敗'};
  log(o, 'eng', '結案：' + (res.out === 'done' ? (isKeep(o) ? '完成並保留新版' : '測試完成並還原') : '中止或部分完成') + '。' + VL[res.ver] + '：' + o.result.note + (o.result.reason ? '。未完成原因：' + o.result.reason : ''));
  if (cancel.length && res.out === 'partial') log(o, 'sys', '未完成的物件標為取消：' + cancel.map(x => x.obj).join('、'));
  log(o, 'sys', (kept.length ? '更新 ' + o.fab + ' 的版本紀錄：' + kept.join('、') + ' 為 Tag ' + o.tag + '，' : (isKeep(o) ? '沒有物件寫入版本紀錄，' : '線上已回到還原基準，版本紀錄不變，')) + '回寫 ' + o.cp);
  return ok('單號 ' + o.id + ' 已結案');
}


/* ---------- 抽自 index.html：畫面共用的小工具（用詞、清單格式） ---------- */
const PL = p => p.tag ? 'Tag ' + p.tag : '流程外版本（沒有 Tag）';
const DLN = (a, b) => '<span class="dln" title="多 ' + a + ' 行、少 ' + b + ' 行"><span class="plus">+' + a + '</span> <span class="minus">−' + b + '</span></span>';
const TL = t => t + (t && t[0] === 'M' ? '（正式版）' : (t && t[0] === 'D' ? '（開發版）' : ''));
const PN = p => ({keep:'正式上線', restore:'PI Run（測完還原）', rollback:'退版'})[p] || p;
const isKeep = o => o.purpose !== 'restore';
const signPill = o => o.closed ? '<span class="pill na">已結案</span>' : '<span class="pill ' + (o.sign === '已簽核' ? 'ok' : (o.sign === '已駁回' ? 'no' : 'wait')) + '">' + o.sign + '</span>';
const sop = t => '<span class="sop">SOP：' + esc(t) + '</span>';
const chipH = k => '<span class="mono code" title="內容代碼：內容相同，代碼就相同">' + hashOf(k) + '</span>';
const rich = s => esc(s).replace(/\[\[([0-9a-f]{7}|—)\]\]/g, (m, h) => '<span class="mono">' + h + '</span>');
const ckList = ck => '<ul class="checks">' + ck.map(c => '<li class="' + (c[0] === 1 ? '' : (c[0] === 2 ? 'w' : (c[0] === 3 ? 'n' : 'x'))) + '"><i aria-hidden="true">' + (c[0] === 1 ? '✓' : (c[0] === 2 ? '!' : (c[0] === 3 ? '…' : '✕'))) + '</i><span>' + rich(c[1]) + '</span></li>').join('') + '</ul>';
const succ = o => o.objs.filter(x => x.st === 'Success').length;

/* ---------- 抽自 index.html：計畫摘要、可退版的物件、下一步 ---------- */
function planOf(x){
  const before = x.prepared ? src(x.prepared) : [], d = diffLines(before, src(x.newKey));
  return {action:x.prepared ? '修改' : '新增', add:d.filter(z => z[0] === '+').length, del:d.filter(z => z[0] === '-').length};
}
function planSummary(o){
  const p = o.objs.map(planOf), add = p.filter(z => z.action === '新增').length;
  return o.objs.length + ' 個物件：' + (add ? add + ' 個新增、' : '') + (o.objs.length - add) + ' 個修改，共 +' + p.reduce((s, z) => s + z.add, 0) + ' −' + p.reduce((s, z) => s + z.del, 0) + ' 行';
}

/* ---------- 下一步：每張單在同一個位置，只給目前身分該做的一件事 ---------- */
/* 已結案的單：哪些物件還能退回這張單部署前的備份（這張單仍是該物件最後一次部署、有備份、不是資料表） */
function rbItems(o){
  if (!o.closed || o.purpose === 'restore') return [];
  return o.objs.map(x => { const r = recOf(o.cid, o.fab, x.obj); let why = '';
    if (isTbl(x)) why = '資料表不提供退版（待決議）';
    else if (!r || r.order !== o.id) why = '之後已有其他單部署過，請到版本現況處理';
    else if (!r.prev) why = '沒有部署前備份';
    else if (holder(o.cid, o.fab, x.obj, null)) why = '有其他單正在使用';
    else if (drifted(o.cid, o.fab, x.obj)) why = '線上有流程外修改，請到版本現況走例外退版';
    return {x:x, r:r, why:why}; });
}
function nextOf(o){
  const me = S.role, pend = o.objs.filter(x => x.st !== 'Success'), done = o.objs.filter(x => x.st === 'Success');
  if (o.closed){ const ok2 = rbItems(o).filter(z => !z.why);
    const R = o.result, VL = isKeep(o) ? {pass:'驗證通過', fail:'驗證未通過'} : {pass:'測試通過', fail:'測試失敗'}, again = cpList(o.cid, o.fab).some(c => c.id === o.cp);
    const acts = me === 'eng' ? (ok2.length ? [['rborder', '', '退回這張單部署前的版本（' + ok2.length + ' 個）', '']] : []).concat(again && o.purpose !== 'rollback' ? [['again', '', '同一輪再開一張（' + o.cp + '）', '']] : []) : [];
    return {who:acts.length ? 'eng' : '', text:'這張單已結案' + (R ? '：' + (R.out === 'done' ? (isKeep(o) ? '完成並保留新版' : '測試完成並還原') : '中止或部分完成') + '，' + VL[R.ver] + '（' + R.note + '）' + (R.reason ? '，未完成原因：' + R.reason : '') : '') + '。' + (ok2.length ? '如果上線後有問題，可以把這張單部署的 ' + ok2.length + ' 個物件退回本輪還原基準。' : ''), acts:acts}; }
  if (o.sign === '已駁回') return {who:'eng', text:'這張單已駁回。要修改內容，請重新開立 Auto DDL 單。', acts:me === 'eng' ? [['page', 'open', '重新開單', 'go']] : []};
  if (o.sign === '待簽核') return {who:'mgr', text:me === 'mgr' ? (o.purpose === 'rollback' ? (o.exc ? '這是例外退版：' + o.fab + ' 線上有流程外修改，工程師選擇退回 Tag ' + o.tag + '。原因：' + o.exc.reason + '。流程外內容已存檔。' : '這是退版單：退回單號 ' + o.objs[0].obj + ' 上次部署前自動備份的版本，不審內容，確認要退版後簽核。') : '請看下方每個物件的差異與檢查，再簽核或駁回。') + (o.dkeep ? '注意：這張正式上線用的是 develop Tag ' + o.tag + '。' : '') + (o.src && o.src.urg ? '這個 Tag 來自緊急修正。' : '') : '等待主管簽核。簽核後才能執行。',
    acts:me === 'mgr' ? [['sign', 'ok', '簽核', 'go'], ['sign', 'no', '駁回', '']] : []};
  const held = o.objs.filter(x => x.hold), ix = x => o.objs.indexOf(x), lab = x => '#' + (ix(x) + 1) + ' ' + x.obj;
  /* v2 改動：「下一步」：等例外決定時，Principal 也看得到決定按鈕 */ if (held.length) return {who:me === 'pri' ? 'pri' : 'mgr', text:me === 'mgr' || me === 'pri' ? held.map(x => x.obj).join('、') + ' 在還原前發現線上內容被改過。請打開比對三份內容，決定保留現況、重新整合，或核准覆蓋還原。' : '有物件的還原在等主管決定。',
    /* v2 改動：「下一步」：等例外決定時，Principal 也看得到決定按鈕（按鈕） */ acts:me === 'mgr' || me === 'pri' ? held.map(x => ['holdDlg', String(ix(x)), '決定 ' + x.obj, 'warn']) : []};
  if (me !== 'eng') return {who:'eng', text:'接下來由工程師處理，你不需要動作。', acts:[]};
  const unk = o.objs.filter(x => x.st === 'Unknown')[0];
  if (unk) return {who:'eng', text:lab(unk) + ' 的 DBA API 逾時，結果未確認。先查詢 ' + o.fab + ' 資料庫現況，平台會依實際內容判定成功或失敗。', acts:[['probe', String(ix(unk)), '查詢資料庫現況', 'go']]};
  const ap = o.objs.filter(x => x.ap)[0];
  if (ap) return {who:'eng', text:'主管已核准覆蓋還原 ' + lab(ap) + '。執行時平台會再核對線上仍是核准時的 ' + ap.ap.code + '，被覆蓋的內容會存檔。', acts:[['restore', String(ix(ap)), '依主管核准還原 ' + ap.obj, 'go']]};
  const rf = o.objs.filter(x => x.st === 'RestoreFail')[0];
  if (rf) return {who:'eng', text:lab(rf) + ' 還原失敗，線上仍是這次的內容。可以再還原一次。', acts:[['restore', String(ix(rf)), '再還原一次 ' + rf.obj, 'go']]};
  const ran = o.objs.some(x => x.runs), part = ran ? [['closeDlg', 'partial', '中止或部分完成', '']] : [];
  if (!fullCheck(o)) return {who:'eng', text:(isKeep(o) ? '全部物件都 Success，線上也還是這次的內容。' : '全部物件都已還原，線上等於還原基準。') + '結案時要填' + (isKeep(o) ? '驗證' : '測試') + '結果。', acts:[['closeDlg', 'done', '結案', 'go']]};
  const wait = o.objs.filter(x => runnable(o, x));
  if (o.purpose === 'restore' && done.length && !o.objs.some(x => x.st === 'Wait')){
    const last = done.slice().sort((a, b) => b.rseq - a.rseq)[0], acts = [['restore', String(ix(last)), '還原 ' + lab(last), 'go']];
    if (done.length > 1) acts.push(['restoreAll', '', '依執行順序倒著還原全部（' + done.length + ' 個）', '']);
    return {who:'eng', text:'測試完成後逐個還原，從最後執行的物件往回還原。還原內容由平台帶入本輪還原基準，不用選 Tag。', acts:acts.concat(part)};
  }
  if (!wait.length) return {who:'eng', text:'沒有可以再執行的物件。' + (isKeep(o) ? '還沒完成的部分請用「中止或部分完成」結案並寫原因。' : ''), acts:part.length ? part : [['closeDlg', 'partial', '中止或部分完成', '']]};
  const nx = wait[0], acts = [['run', String(ix(nx)), (nx.st === 'Fail' ? '重新執行 ' : '執行 ') + lab(nx), 'go']];
  if (wait.length > 1) acts.push(['confirmRun', '', '依序執行剩下 ' + wait.length + ' 個', '']);
  if (o.purpose === 'restore' && done.length) acts.push(['restoreAll', '', '全部還原（' + done.length + ' 個）', '']);
  return {who:'eng', text:'照開單時排的順序，下一個是 ' + lab(nx) + '。也可以在下方表格直接執行任一個物件，順序由你決定。', acts:acts.concat(part)};
}
function myTodo(){
  const out = [];
  S.orders.forEach(o => { if (o.closed) return; const n = nextOf(o); if (n.acts.length && n.who === S.role) out.push([o, n]); });
  return out;
}


/* ---------- 抽自 index.html：Tag、上傳內容的檢查 ---------- */
const tagsOf = cid => Object.assign({}, SYS[cid].tags, (S.xtags && S.xtags[cid]) || {});
const verNum = t => t.slice(1).split('.').map(Number);
const cmpTag = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < 4; i++){ if (x[i] !== y[i]) return x[i] - y[i]; } return 0; };
const PFX = {master:'M', develop:'D'};
function latestTag(cid, br){ const t = Object.keys(tagsOf(cid)).filter(x => x[0] === PFX[br]).sort(cmpTag); return t[t.length - 1] || null; }
function nextTag(cid, br){
  const all = Object.keys(tagsOf(cid)).sort(cmpTag), last = latestTag(cid, br) || (PFX[br] + all[all.length - 1].slice(1));
  const v = verNum(last); v[3]++;
  return PFX[br] + v.join('.');
}
const textOf = c => src(c).join('\n');
/* 檢查一個檔案的內容：回傳 [[等級, 說明], ...]；等級 0 表示會擋 */
function contentChecks(path, text){
  const out = [], root = path.split('/')[0], kinds = root === 'MAJOR' ? ['PROCEDURE', 'VIEW', 'FUNCTION'] : ['TABLE'];
  const m = /CREATE\s+(?:OR\s+REPLACE\s+)?(PROCEDURE|VIEW|FUNCTION|TABLE|PACKAGE)\s+(?:"?[\w$#]+"?\.)?"?([\w$#]+)"?/i.exec(text || '');
  if (!text || !text.trim()) return [[0, '內容是空的']];
  if (!m) out.push([0, '讀不出要建立的物件類型（找不到 CREATE …）']);
  else {
    const k = m[1].toUpperCase();
    out.push(kinds.indexOf(k) >= 0 ? [1, '類型 ' + (KNAME[k] || k) + '，符合 /' + root] : [0, '/' + root + ' 底下只能放 ' + kinds.map(x => KNAME[x]).join('／') + '，這個檔案是 ' + (KNAME[k] || k) + '，開單時不會出現']);
    if ((k === 'PROCEDURE' || k === 'FUNCTION') && !/\bEND\b[^;]*;\s*\/?\s*$/i.test(text.trim())) out.push([2, '結尾沒有 END;，可能是語法不完整']);
    if (k !== 'PROCEDURE' && k !== 'FUNCTION' && !/;\s*\/?\s*$/.test(text.trim())) out.push([2, '結尾沒有分號']);
    out.push(m[2].toUpperCase() === objName(path).toUpperCase() ? [1, '物件名稱 ' + m[2].toUpperCase() + ' 和檔名一致'] : [0, '內容建立的是 ' + m[2].toUpperCase() + '，和檔名 ' + objName(path) + ' 不一致']);
  }
  return out;
}
function edState(){
  if (!S.ed) S.ed = {cid:Object.keys(SYS)[0] || '', branch:'', chg:{}, cur:'', msg:'', up:''};
  return S.ed;
}
function edBase(){ const e = edState(); return e.branch ? latestTag(e.cid, e.branch) : null; }
function edFiles(){ const b = edBase(); return b ? tagsOf(edState().cid)[b] : {}; }
function edText(path){ const e = edState(), f = edFiles(); return e.chg[path] !== undefined ? e.chg[path] : (f[path] ? textOf(f[path]) : ''); }
function edChanged(){ return Object.keys(edState().chg); }
/* 上傳檔案的歷史檢查：舊檔、沒有修改、放錯廠 */
function historyChecks(path, text){
  const e = edState(), out = [], base = edBase(), files = edFiles(), seg = path.split('/'), obj = objName(path), all = tagsOf(e.cid);
  if (files[path] && textOf(files[path]) === text) return [[0, '和目前 ' + base + ' 的版本完全相同，沒有修改']];
  const same = Object.keys(all).filter(t => t !== base && Object.keys(all[t]).some(q => objName(q) === obj && q.split('/')[0] === seg[0] && textOf(all[t][q]) === text)).sort(cmpTag);
  const older = same.filter(t => cmpTag(t, base) < 0), newer = same.filter(t => cmpTag(t, base) > 0);
  const rv = (e.revert || {})[path];
  if (older.length) out.push(rv ? [2, '刻意恢復成舊版 ' + rv + '：會標示在 MR 和之後的 Auto DDL 單上'] : [0, '內容和舊版 ' + older[older.length - 1] + ' 完全相同，可能傳成舊檔。如果是刻意要恢復成這一版，請在下方勾選']);
  else if (newer.length) out.push([1, '內容和 ' + newer[0] + ' 相同（從其他 branch 帶過來）']);
  const fabs = SYS[e.cid].fabs;
  if (seg[1] !== 'ALL'){
    fabs.filter(fb => fb !== seg[1]).forEach(fb => {
      const L = liveOf(e.cid, fb, obj), f2 = files[seg[0] + '/' + fb + '/' + path.split('/').pop()];
      if ((L && textOf(L) === text) || (f2 && textOf(f2) === text)) out.push([2, '內容和 ' + fb + ' 的版本相同，確認是不是放錯廠']);
    });
  } else {
    fabs.forEach(fb => { const q = Object.keys(files).filter(x => x.indexOf(seg[0] + '/' + fb + '/') === 0 && objName(x) === obj)[0]; if (q && textOf(files[q]) === text) out.push([2, '內容和 ' + fb + ' 專用的版本相同，放進 ALL 會套用到其他廠']); });
  }
  return out;
}
const olderTagOf = (p, t) => { const e = edState(), base = edBase(), all = tagsOf(e.cid), obj = objName(p), seg = p.split('/'); const o = Object.keys(all).filter(x => x !== base && cmpTag(x, base) < 0 && Object.keys(all[x]).some(q => objName(q) === obj && q.split('/')[0] === seg[0] && textOf(all[x][q]) === t)).sort(cmpTag); return o[o.length - 1] || ''; };
const fullChecks = (p, t) => historyChecks(p, t).concat(contentChecks(p, t));
const edReady = p => !fullChecks(p, edText(p)).some(c => c[0] === 0) && edState().seen && edState().seen[p];

/* ---------- 抽自 index.html：線上內容對應的 Tag ---------- */
function matchTag(cid, fab, obj, key){
  if (!key) return '';
  const hk = hashOf(key), T = tagsOf(cid);
  return Object.keys(T).sort(cmpTag).reverse().filter(t => Object.keys(T[t]).some(p => objName(p) === obj && (p.split('/')[1] === fab || p.split('/')[1] === 'ALL') && hashOf(T[t][p]) === hk))[0] || '';
}

/* ---------- 抽自 index.html：逐行差異 ---------- */
function diffLines(a, b){
  const n = a.length, m = b.length, t = [];
  for (let i = 0; i <= n; i++){ t.push(new Array(m + 1).fill(0)); }
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < n && j < m){ if (a[i] === b[j]){ out.push([' ', a[i]]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) out.push(['-', a[i++]]); else out.push(['+', b[j++]]); }
  while (i < n) out.push(['-', a[i++]]); while (j < m) out.push(['+', b[j++]]);
  return out;
}
const closeReady = m => !!(m.out && m.ver && m.note.trim() && (m.out !== 'partial' || m.reason.trim()));

/* ---------- 抽自 index.html：所有動作的總入口 act()（退版、依序執行、全部還原都在這裡） ---------- */
function act(name, arg){
  const o = order(S.sel);
  let r = null;
  if (name === 'page'){ S.page = arg === 'major' || arg === 'minor' ? 'open' : arg; toast(); }
  else if (name === 'select'){ S.sel = arg; toast(); }
  else if (name === 'run'){
    const i = +arg, skip = o.objs.slice(0, i).filter(y => y.st !== 'Success').map(y => y.obj);
    if (skip.length) log(o, 'eng', '未照開單順序：先執行 ' + o.objs[i].obj + '（' + skip.join('、') + ' 還沒成功）');
    r = runObj(o, i);
  }
  else if (name === 'restore') r = restoreObj(o, +arg);
  else if (name === 'recompare') r = recompare(o, +arg);
  else if (name === 'dismiss') o.objs[+arg].blk = null;
  else if (name === 'sign') r = signOrder(o, arg === 'ok');
  else if (name === 'closeDlg'){ const full = !fullCheck(o); S.modal = {kind:'close', id:o.id, out:arg === 'partial' || !full ? 'partial' : 'done', ver:'', note:'', reason:''}; }
  else if (name === 'closeDo'){ const m = S.modal; r = closeOrder(o, m); if (r.ok) S.modal = null; }
  else if (name === 'probe') r = probeObj(o, +arg);
  else if (name === 'holdDlg') S.modal = {kind:'hold', id:o.id, i:+arg, reason:''};
  else if (name === 'holdDo'){ const m = S.modal; r = decideHold(o, m.i, arg, m.reason); if (r.ok) S.modal = null; }
  else if (name === 'again'){ S.form = {type:'', cid:o.cid, fab:o.fab, cp:o.cp, purpose:'', tag:'', files:[]}; S.page = 'open'; r = ok('已帶入 ' + o.cid + ' · ' + o.fab + ' · ' + o.cp + '，請選目的和 Tag'); }
  else if (name === 'nextR') S.nextR = arg;
  else if (name === 'log') S.modal = {kind:'log', id:o.id};
  else if (name === 'diff' || name === 'preview') S.modal = {kind:name, id:o.id, i:+arg};
  else if (name === 'mclose') S.modal = null;
  else if (name === 'openOrder'){ S.sel = arg; S.page = 'list'; toast(); render(); const d = $('detail'); if (d) try { d.scrollIntoView({block:'start'}); } catch (e) {} return; }
  else if (name === 'tofiles'){ const e = edState(); if (S.form.cid && e.cid !== S.form.cid){ e.cid = S.form.cid; e.branch = ''; e.chg = {}; e.cur = ''; } S.page = 'files'; }
  else if (name === 'edopen'){ edState().cur = arg; }
  else if (name === 'eddrop'){ const e = edState(); delete e.chg[e.cur]; if (e.seen) delete e.seen[e.cur]; if (e.revert) delete e.revert[e.cur]; if (!edFiles()[e.cur]) e.cur = ''; }
  else if (name === 'mrsubmit'){
    const e = edState(), chg = edChanged(), c = {};
    if (S.role !== 'eng') r = no('上傳和送 MR 由工程師操作');
    else if (!e.branch || !chg.length) r = no('請先選 branch 並上傳檔案');
    else if (!chg.every(edReady)) r = no('還有檔案沒通過檢查，或還沒確認差異和影響範圍');
    else if (!(e.msg || '').trim()) r = no('請寫 Commit 說明');
    else {
      chg.forEach(p => { c[p] = e.chg[p]; });
      const m = {id:++S.mseq, cid:e.cid, branch:e.branch, base:edBase(), chg:c, msg:e.msg.trim(), st:'review', tag:'', urg:!!e.urg, by:ROLE.eng, rev:'', revert:Object.assign({}, e.revert || {})};
      S.mrs.unshift(m); S.ed = {cid:e.cid, branch:'', chg:{}, cur:'', msg:'', up:''};
      r = ok('已用你的身分 commit，並建立 MR !' + m.id + ' 到 ' + m.branch + (m.urg ? '，等主管審核（緊急修正）' : '，等 GitLab 審查'));
    }
  }
  else if (name === 'mrmerge'){
    const m = S.mrs.filter(x => String(x.id) === arg)[0];
    if (!m || m.st !== 'review'){ toast(no('這筆 MR 不在審查中')); render(); return; }
    const base = tagsOf(m.cid)[latestTag(m.cid, m.branch) || m.base] || {}, files = Object.assign({}, base);
    Object.keys(m.chg).forEach(p => { files[p] = intern(m.chg[p]); });
    if (m.urg && S.role !== 'mgr'){ toast(no('緊急修正由主管審核')); render(); return; }
    m.tag = nextTag(m.cid, m.branch); S.xtags[m.cid] = S.xtags[m.cid] || {}; S.xtags[m.cid][m.tag] = files; m.st = 'merged'; m.rev = m.urg ? ROLE.mgr + '（緊急修正）' : 'GitLab 審查者';
    r = ok('MR !' + m.id + ' 已合併，平台打了 Tag ' + m.tag);
  }
  else if (name === 'mrdiff') S.modal = {kind:'mrdiff', mr:arg};
  else if (name === 'arc') S.modal = {kind:'arc', id:o.id};
  else if (name === 'mrreject'){
    const m = S.mrs.filter(x => String(x.id) === arg)[0];
    if (!m || m.st !== 'review'){ r = no('這筆 MR 不在審查中'); }
    else if (m.urg && S.role !== 'mgr'){ r = no('緊急修正由主管審核'); }
    else { m.st = 'rejected'; m.rev = m.urg ? ROLE.mgr : 'GitLab 審查者'; r = ok('MR !' + m.id + ' 已要求修改，作者可以繼續修改'); }
  }
  else if (name === 'mrfix'){
    const m = S.mrs.filter(x => String(x.id) === arg)[0];
    if (!m || m.st !== 'rejected' || S.role !== 'eng'){ r = no('只有被要求修改的 MR，可以由工程師載回來繼續修改'); }
    else {
      S.ed = {cid:m.cid, branch:m.branch, chg:Object.assign({}, m.chg), cur:Object.keys(m.chg)[0], msg:m.msg, up:'', urg:m.urg, seen:{}}; m.st = 'closed';
      r = ok('已把 MR !' + m.id + ' 的修改載回來。請在 IDE 修好後重新上傳，再送出');
    }
  }
  else if (name === 'mruse'){
    const m = S.mrs.filter(x => String(x.id) === String(arg).split(':')[0])[0];
    S.form = {type:'', cid:m.cid, fab:'', cp:'', purpose:'', tag:'', files:[], want:m.tag}; S.page = 'open';
    r = ok('已帶入 ' + m.cid + ' 和 Tag ' + m.tag + '，選好廠區和 Change Platform 單後會自動選這個 Tag');
  }
  else if (name === 'rbopen'){ const a = arg.split('|'), cps = cpList(a[0], a[1]); S.modal = {kind:'rb', exc:drifted(a[0], a[1], a[2]), target:'', reason:'', cid:a[0], fab:a[1], obj:a[2], cp:(cps.filter(c => c.day === S.day)[0] || cps[0] || {}).id || ''}; }
  else if (name === 'rborder'){ const cps = cpList(o.cid, o.fab); S.modal = {kind:'rbo', id:o.id, cp:(cps.filter(c => c.day === S.day)[0] || cps[0] || {}).id || ''}; }
  else if (name === 'rbocreate'){
    const m = S.modal, src0 = order(m.id), items = rbItems(src0).filter(z => !z.why).reverse();
    if (S.role !== 'eng') r = no('退版單由工程師開立');
    else if (!m.cp) r = no('請選擇 Change Platform 單');
    else if (!items.length) r = no('沒有可以退版的物件');
    else {
      const id = String(++S.seq), no2 = {id:id, day:S.day, type:'程式物件', purpose:'rollback', cid:src0.cid, fab:src0.fab, tag:'部署前備份', cp:m.cp, sign:'待簽核', closed:false, log:[], src:null, dkeep:false, from:src0.id,
        objs:items.map(z => ({path:z.x.path, obj:z.x.obj, kind:KNAME[kindOfContent(z.r.prev.key)], newKey:z.r.prev.key, prepared:liveOf(src0.cid, src0.fab, z.x.obj), st:'Wait', baseline:null, runs:0, hold:false, blk:null, note:'', cap:false, exp:null, before:null, from:'', ap:null, arc:null, cseq:0, rseq:0}))};
      log(no2, 'eng', '開單（退版）：退回單號 ' + src0.id + ' 部署前的版本，' + src0.cid + ' · ' + src0.fab + ' · ' + items.length + ' 個物件 · ' + m.cp);
      items.forEach(z => log(no2, 'sys', z.x.obj + '：目前線上 ' + hx(liveOf(src0.cid, src0.fab, z.x.obj)) + '（Tag ' + src0.tag + '）→ 部署前備份 ' + hx(z.r.prev.key) + '（' + PL(z.r.prev) + '）'));
      no2.objs.forEach(x => { x.exp = x.prepared; });
      log(no2, 'sys', '退版照部署順序倒過來執行；不審內容');
      log(src0, 'eng', '開立退版單 ' + id + '，退回這張單部署前的版本');
      S.orders.unshift(no2); S.sel = id; S.modal = null; S.page = 'list'; S.flt = 'open';
      r = ok('已開立退版單 ' + id + '，等待主管簽核');
    }
  }
  else if (name === 'rbcreate'){
    const m = S.modal, r0 = recOf(m.cid, m.fab, m.obj), L = liveOf(m.cid, m.fab, m.obj), hd0 = holder(m.cid, m.fab, m.obj, null), dr0 = drifted(m.cid, m.fab, m.obj);
    if (S.role !== 'eng'){ r = no('退版單由工程師開立'); }
    else if (!r0 || !r0.prev){ S.modal = null; r = no(m.obj + ' 沒有部署前備份，不能退版'); }
    else if (kindOfContent(r0.prev.key) === 'TABLE'){ S.modal = null; r = no('資料表不提供退版（待決議）'); }
    else if (hd0){ r = no('單號 ' + hd0.id + ' 正在使用 ' + m.obj + '，不能退版'); }
    else if (dr0 !== !!m.exc){ m.exc = dr0; m.target = ''; r = no(m.fab + ' 線上的 ' + m.obj + ' 和剛才打開視窗時不同了，請重新確認'); }
    else if (!m.cp){ r = no('請選擇 Change Platform 單'); }
    else if (m.exc && (!m.target || !m.reason.trim())){ r = no('請選擇要退回的版本並填寫原因'); }
    else {
      const tgt = m.exc && m.target === 'rec' ? {key:r0.key, tag:r0.tag, order:r0.order} : r0.prev, files2 = tagsOf(m.cid)[tgt.tag] || {};
      const path = Object.keys(files2).filter(q => objName(q) === m.obj && (q.split('/')[1] === m.fab || q.split('/')[1] === 'ALL')).sort((a, b) => (b.split('/')[1] === m.fab) - (a.split('/')[1] === m.fab))[0] || ('MAJOR/' + m.fab + '/' + m.obj);
      const id = String(++S.seq), o = {id:id, day:S.day, type:'Major', purpose:'rollback', cid:m.cid, fab:m.fab, tag:tgt.tag || '部署前備份', cp:m.cp, sign:'待簽核', closed:false, log:[], src:null, dkeep:false,
        exc:m.exc ? {reason:m.reason.trim(), archive:L, target:tgt.tag} : null,
        objs:[{path:path, obj:m.obj, kind:KNAME[kindOfContent(tgt.key)], newKey:tgt.key, prepared:L, st:'Wait', baseline:null, runs:0, hold:false, blk:null, note:'', cap:false, exp:null, before:null, from:'', ap:null, arc:null, cseq:0, rseq:0}]};
      o.objs[0].exp = L;
      log(o, 'eng', '開單（退版）：' + m.cid + ' · ' + m.fab + ' · ' + m.obj + ' · ' + m.cp);
      if (m.exc){
        log(o, 'sys', m.fab + ' 線上有流程外修改 [[' + hashOf(L) + ']]，不是 Auto DDL 最後部署的 [[' + hashOf(r0.key) + ']]（Tag ' + r0.tag + '）。流程外的內容已完整存檔在這張單');
        log(o, 'eng', '例外退版：選擇退回' + (m.target === 'rec' ? 'Auto DDL 最後部署的 Tag ' + tgt.tag : '單號 ' + tgt.order + ' 部署前備份（' + PL(tgt) + '）') + ' [[' + hashOf(tgt.key) + ']]。原因：' + m.reason.trim());
      } else log(o, 'sys', '退回單號 ' + r0.prev.order + ' 部署前的自動備份 [[' + hashOf(r0.prev.key) + ']]（' + PL(r0.prev) + '）；目前線上 [[' + hashOf(L) + ']]（Tag ' + r0.tag + '）。退版不審內容');
      S.orders.unshift(o); S.sel = id; S.modal = null; S.page = 'list'; S.flt = 'open';
      r = ok('已開立' + (m.exc ? '例外' : '') + '退版單 ' + id + '，等待主管簽核');
    }
  }
  else if (name === 'flt'){ S.flt = arg; S.page = 'list'; }
  else if (name === 'mv'){ const a = arg.split(':'), i = +a[0], j = i + (+a[1]), F = S.form.files; if (j >= 0 && j < F.length && (kindOfContent(tagsOf(S.form.cid)[S.form.tag][F[i]]) === 'TABLE') === (kindOfContent(tagsOf(S.form.cid)[S.form.tag][F[j]]) === 'TABLE')){ const t = F[i]; F[i] = F[j]; F[j] = t; } render(); const b = document.querySelector('[data-do="mv"][data-arg="' + j + ':' + a[1] + '"]'); if (b && !b.disabled) b.focus(); return; }
  else if (name === 'confirmRun') S.modal = {kind:'confirm', id:o.id};
  else if (name === 'doRunAll'){
    S.modal = null;
    const list = o.objs.map((x, i) => i).filter(i => runnable(o, o.objs[i]));
    let n = 0;
    for (const i of list){ r = runObj(o, i); if (!r.ok) break; n++; }
    if (r && r.ok) r = ok('已依序執行 ' + n + ' 個物件，全部 Success');
    else if (r) r = no((n ? '已成功 ' + n + ' 個；' : '') + r.msg + '，後面的物件沒有執行');
  }
  else if (name === 'restoreAll'){
    let n = 0;
    const seq = o.objs.map((x, i) => i).filter(i => o.objs[i].st === 'Success' && !isTbl(o.objs[i])).sort((a, b) => o.objs[b].rseq - o.objs[a].rseq);
    for (const i of seq){ r = restoreObj(o, i); if (!r.ok) break; n++; }
    if (r && r.ok) r = ok('已依執行順序倒著還原 ' + n + ' 個物件到基準');
    else if (r) r = no((n ? '已還原 ' + n + ' 個；' : '') + r.msg + '，其餘沒有還原');
  }
  else if (name === 'tools') S.tools = !S.tools;
  else if (name === 'role'){ S.role = arg; toast(); }
  else if (name === 'next') S.next = arg;
  else if (name === 'marks') S.marks = !S.marks;
  else if (name === 'mrule') S.mrule = arg;
  else if (name === 'tick'){ S.day++; r = ok('日期前進到 ' + dl(S.day)); }
  else if (name === 'tamper'){ const k = liveOf(S.tcid, S.tfab, S.tobj), MK = '-- 線上直接修改（原型模擬）'; if (!k || src(k).join('\n').indexOf(MK) >= 0) r = no('這個物件已經被直接修改過了'); else { setLive(S.tcid, S.tfab, S.tobj, intern(src(k).join('\n') + '\n' + MK)); r = ok('有人直接修改了 ' + S.tfab + ' 的 ' + S.tobj); } }
  else if (name === 'reset'){ const t = S.tools; S = initState(); S.tools = t; r = ok('已復原至初始狀態'); }
  else if (name === 'create'){ r = createOrder(); if (r.ok){ S.page = 'list'; S.flt = 'open'; S.form = {type:S.form.type, cid:'', fab:'', cp:'', purpose:'', tag:'', files:[]}; } }
  if (r) toast(r);
  render();
}
