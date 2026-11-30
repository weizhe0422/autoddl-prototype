/*
 * SOP 規則檢查（在瀏覽器裡、直接呼叫原型的函式執行；由 rules.test.js 載入）。
 * 這裡不點畫面，檢查的是「規則是不是由程式邏輯保證」，所以畫面怎麼改都應該繼續通過。
 * 對照文件：docs/RULES.md。
 */
const R = [], T = (ok, l, extra) => R.push((ok ? 'ok   ' : 'FAIL ') + l + (extra !== undefined && extra !== '' ? '  [' + extra + ']' : ''));
const proc = (n, v) => 'CREATE OR REPLACE PROCEDURE ' + n + ' IS\nBEGIN\n  NULL; -- ' + v + '\nEND;';
const table = (n, v) => 'CREATE TABLE ' + n + ' (ID NUMBER, ' + v + ' NUMBER);';
const mk = (cid, fab, cp, purpose, tag, files) => { S.role = 'eng'; S.form = {type:'', cid, fab, cp, purpose, tag, files}; const r = createOrder(); return r.ok ? order(S.sel) : r; };
const sign = o => { S.role = 'mgr'; signOrder(o, true); S.role = 'eng'; };
const addTag = (cid, tag, files) => { S.xtags[cid] = S.xtags[cid] || {}; const f = {}; Object.keys(files).forEach(k => f[k] = intern(files[k])); S.xtags[cid][tag] = f; };
const ticket = (cid, cp) => CP[cid].filter(x => x.id === cp)[0];
const scope = (cid, cp, obj) => { const c = ticket(cid, cp); if (c.objs.indexOf(obj) < 0) c.objs.push(obj); };
const cl = (o, out, ver, reason) => { S.role = 'eng'; return closeOrder(o, {out, ver, note:'測試說明', reason:reason || ''}); };
const reset = () => { S = initState(); };

/* 範例資料：C1234 有 F99（CP-2410，今天）和 F12（CP-2418）兩個廠 */
const C = 'C1234', P = 'MAJOR/ALL/ACC_SP.sp', P2 = 'MAJOR/ALL/ACC2_SP.sp';
const tamper = v => setLive(C, 'F99', 'ACC_SP', intern(proc('ACC_SP', v)));
let r;

/* ---------- 驗收情境 1：A 廠 2.1、B 廠 2.2，A 廠測完由平台帶回 2.1 ---------- */
reset();
['CP-2410', 'CP-2418', 'CP-2421'].forEach(c => scope(C, c, 'ACC_SP'));
addTag(C, 'M9.0.0.1', {[P]:proc('ACC_SP', '2.1')}); addTag(C, 'M9.0.0.2', {[P]:proc('ACC_SP', '2.2')}); addTag(C, 'M9.0.0.3', {[P]:proc('ACC_SP', '2.3')}); addTag(C, 'M9.0.0.4', {[P]:proc('ACC_SP', '2.4')});
const K = t => S.xtags[C][t][P];
const rc0 = roundCount(C, 'F99', 'CP-2410');
r = mk(C, 'F99', 'CP-2410', '', 'M9.0.0.1', [P]); T(r.ok === false, '開單一定要選目的（正式上線或 PI Run），沒有預設值', r.msg);
setLive(C, 'F99', 'ACC_SP', K('M9.0.0.1')); setLive(C, 'F12', 'ACC_SP', K('M9.0.0.2'));
const a = mk(C, 'F99', 'CP-2410', 'restore', 'M9.0.0.3', [P]); sign(a); S.sel = a.id;
r = runObj(a, 0); T(r.ok, '情境 1：F99 以 PI Run 部署 2.3', r.msg);
r = restoreObj(a, 0); T(r.ok && liveOf(C, 'F99', 'ACC_SP') === K('M9.0.0.1') && liveOf(C, 'F12', 'ACC_SP') === K('M9.0.0.2'), '情境 1：還原後 F99 回到自己的 2.1，F12 仍是 2.2（還原不用選版本）');
r = cl(a, 'done', 'fail'); T(r.ok && a.result.ver === 'fail', '情境 1：PI Run 可以用「測試失敗、還原成功」結案', r.msg);

/* ---------- 驗收情境 2：同一輪連測 2.3、2.4，還原基準仍是 2.1 ---------- */
const o1 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.0.0.3', [P]); sign(o1); runObj(o1, 0); r = cl(o1, 'done', 'pass'); T(r.ok, '情境 2：同一輪第二張單部署 2.3 並結案', r.msg);
T(recOf(C, 'F99', 'ACC_SP').prev.key === K('M9.0.0.1'), '情境 2：版本紀錄記下的退版目標是本輪還原基準 2.1');
const o2 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.0.0.4', [P]); sign(o2); runObj(o2, 0);
T(o2.objs[0].baseline === K('M9.0.0.1') && o2.objs[0].from === a.id, '情境 2：第三張單部署 2.4，還原基準沿用本輪第一次變更前的 2.1', '來自單號 ' + o2.objs[0].from);
T(o2.objs[0].before === K('M9.0.0.3'), '情境 2：另外記下「這次執行前」是 2.3');
r = restoreObj(o2, 0); T(liveOf(C, 'F99', 'ACC_SP') === K('M9.0.0.1'), '情境 2：還原回到 2.1，不是 2.3');
T(roundCount(C, 'F99', 'CP-2410') === rc0 + 3, '同一張 Change Platform 單算同一輪：這一輪多了 3 張單');

/* ---------- 驗收情境 3：部分執行後中止 ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); scope(C, 'CP-2410', 'ACC2_SP');
addTag(C, 'M9.1.0.0', {[P]:proc('ACC_SP', 'x'), [P2]:proc('ACC2_SP', 'y')});
const pr = mk(C, 'F99', 'CP-2410', 'restore', 'M9.1.0.0', [P, P2]); sign(pr);
runObj(pr, 0); restoreObj(pr, 0);
r = cl(pr, 'done', 'pass'); T(!r.ok, '情境 3：PI Run 一個已還原、一個還在 Wait，不能以「完成」結案', r.msg);
r = cl(pr, 'partial', 'pass', ''); T(!r.ok, '情境 3：中止或部分完成一定要寫原因', r.msg);
r = cl(pr, 'partial', 'pass', '第二個物件改下一張'); T(r.ok && pr.objs[1].st === 'Cancelled', '情境 3：寫了原因才能結案，沒做完的物件標為「取消」', r.msg);
const kp = mk(C, 'F99', 'CP-2410', 'keep', 'M9.1.0.0', [P, P2]); sign(kp); runObj(kp, 0);
r = cl(kp, 'partial', 'pass', '只上第一個'); T(r.ok && recOf(C, 'F99', 'ACC_SP').order === kp.id && !recOf(C, 'F99', 'ACC2_SP'), '情境 3：正式上線部分完成，版本紀錄只寫入真的成功的物件', r.msg);
r = closeOrder(kp, {out:'done', ver:'', note:'', reason:''}); T(!r.ok, '已結案的單不能再結案');

/* ---------- 驗收情境 4：部署期間有人直接修改線上 ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.2.0.0', {[P]:proc('ACC_SP', 'new')});
setLive(C, 'F99', 'ACC_SP', intern(proc('ACC_SP', 'base')));
const h = mk(C, 'F99', 'CP-2410', 'restore', 'M9.2.0.0', [P]); sign(h); runObj(h, 0);
tamper('outside1'); r = restoreObj(h, 0); T(!r.ok && h.objs[0].hold, '情境 4：還原前發現線上被改過，不直接覆蓋，送主管決定');
T(/等主管決定/.test(closeCheck(h)), '情境 4：等主管決定時不能結案');
S.role = 'eng'; r = decideHold(h, 0, 'keep', ''); T(!r.ok, '情境 4：只有主管能決定');
S.role = 'mgr'; r = decideHold(h, 0, 'approve', ''); T(!r.ok, '情境 4：核准覆蓋還原一定要寫原因');
r = decideHold(h, 0, 'approve', '臨時修補可覆蓋'); T(r.ok && h.objs[0].ap && h.objs[0].ap.code === hashOf(liveOf(C, 'F99', 'ACC_SP')), '情境 4：核准綁定主管當時看到的線上內容代碼');
T(/還沒執行/.test(closeCheck(h)), '情境 4：主管核准了但還沒還原，不能結案');
tamper('outside2'); S.role = 'eng'; r = restoreObj(h, 0); T(!r.ok && h.objs[0].hold && !h.objs[0].ap, '情境 4：核准後線上又被改，核准失效，重新送主管');
S.role = 'mgr'; decideHold(h, 0, 'approve', '再次確認'); const seen = liveOf(C, 'F99', 'ACC_SP');
S.role = 'eng'; r = restoreObj(h, 0); T(r.ok && h.objs[0].arc === seen && liveOf(C, 'F99', 'ACC_SP') === h.objs[0].baseline, '情境 4：依核准還原，被覆蓋的內容有存檔');
const h2 = mk(C, 'F99', 'CP-2410', 'restore', 'M9.2.0.0', [P]); sign(h2); runObj(h2, 0); tamper('outside3'); restoreObj(h2, 0);
S.role = 'mgr'; r = decideHold(h2, 0, 'keep', ''); T(r.ok && h2.objs[0].st === 'Kept' && liveOf(C, 'F99', 'ACC_SP') === intern(proc('ACC_SP', 'outside3')), '情境 4：主管選「保留現況並中止還原」，線上不動');
r = cl(h2, 'done', 'pass'); T(!r.ok, '情境 4：保留現況的單不能以「完成」結案');

/* ---------- Change Platform 單的核對（第二輪檢視 #1） ---------- */
reset(); addTag(C, 'M9.3.0.0', {[P]:proc('ACC_SP', 'z')}); scope(C, 'CP-2410', 'ACC_SP');
const c1 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.3.0.0', [P]); sign(c1);
c1.cp = 'CP-NOPE'; r = runObj(c1, 0); T(!r.ok && c1.objs[0].blk.some(c => /查不到/.test(c[1])), '查不到 Change Platform 單：不能執行');
c1.cp = 'CP-2418'; scope(C, 'CP-2418', 'ACC_SP'); S.day = ticket(C, 'CP-2418').day; r = runObj(c1, 0); T(!r.ok && c1.objs[0].blk.some(c => /廠區是 F12/.test(c[1])), 'Change Platform 單核准的廠區不同：不能執行');
S.day = 0; c1.cp = 'CP-2410'; ticket(C, 'CP-2410').objs = ticket(C, 'CP-2410').objs.filter(x => x !== 'ACC_SP');
r = runObj(c1, 0); T(!r.ok && c1.objs[0].blk.some(c => /不在 CP-2410 的核准範圍/.test(c[1])), '物件不在 Change Platform 單的核准範圍：不能執行');
const fo = fileCheck({cid:C, fab:'F99', cp:'CP-2410', tag:'M9.3.0.0'}, P); T(fo[0] === 0 && /核准的物件範圍/.test(fo[1]), '開單時：核准範圍外的檔案不能選', fo[1]);
r = mk(C, 'F99', 'CP-2410', 'keep', 'M9.3.0.0', [P]); T(r.ok === false && /核准的物件範圍/.test(r.msg), '開單時：硬選範圍外的檔案會被擋下，訊息說明原因', r.msg);
scope(C, 'CP-2410', 'ACC_SP');
ticket(C, 'CP-2410').st = '審核中'; T(!cpList(C, 'F99').some(c => c.id === 'CP-2410'), '還沒核准的 Change Platform 單不會出現在開單畫面');
r = runObj(c1, 0); T(!r.ok && c1.objs[0].blk.some(c => /不是已核准/.test(c[1])), 'Change Platform 單不是已核准：不能執行');
ticket(C, 'CP-2410').st = '已核准';
S.day = 1; T(!cpList(C, 'F99').some(c => c.id === 'CP-2410'), '執行日已經過了的 Change Platform 單不會出現在開單畫面');
r = runObj(c1, 0); T(!r.ok && c1.objs[0].blk.some(c => /執行日是/.test(c[1]) && c[0] === 0), 'Change Platform 單的執行日不是今天：不能執行'); S.day = 0;
T(c1.objs[0].runs === 0 && !c1.objs[0].cap, '被執行前檢查擋下時，沒有任何變更，也沒有擷取備份');

/* ---------- 簽核與身分 ---------- */
addTag(C, 'M9.3.0.1', {[P]:proc('ACC_SP', 'z2')});
const s1 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.3.0.0', [P]);
r = runObj(s1, 0); T(!r.ok && s1.objs[0].blk.some(c => /還沒簽核/.test(c[1])), '主管還沒簽核：不能執行');
S.role = 'eng'; r = signOrder(s1, true); T(!r.ok, '工程師不能簽核');
sign(s1); S.role = 'mgr'; r = runObj(s1, 0); T(!r.ok, '主管不能執行'); S.role = 'eng';
r = runObj(s1, 0); T(r.ok, '簽核後由工程師執行', r.msg);
r = runObj(s1, 0); T(!r.ok, '已經 Success 的物件不能再執行');
const s2 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.3.0.1', [P]); T(!!s2.id, '另一張單正在使用同一個物件時仍可開單（開單畫面會提醒）');
sign(s2); r = runObj(s2, 0); T(!r.ok && s2.objs[0].blk.some(c => /正在使用/.test(c[1])), '另一張單正在使用同一個物件：執行時擋下');
S.form = {type:'', cid:C, fab:'F99', cp:'CP-2410', purpose:'keep', tag:'M9.3.0.1', files:[P]}; S.role = 'mgr'; r = createOrder(); S.role = 'eng'; T(!r.ok, '主管不能開單');

/* ---------- 執行前核對線上內容 ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.3.1.0', {[P]:proc('ACC_SP', 'w')});
setLive(C, 'F99', 'ACC_SP', intern(proc('ACC_SP', 'base')));
const w1 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.3.1.0', [P]); sign(w1);
T(w1.objs[0].prepared === intern(proc('ACC_SP', 'base')), '開單時記下當時的線上內容');
tamper('changed-after-open'); const wl = liveOf(C, 'F99', 'ACC_SP');
r = runObj(w1, 0); T(!r.ok && w1.objs[0].blk.some(c => c[2] === 'live' && c[0] === 0) && liveOf(C, 'F99', 'ACC_SP') === wl && !w1.objs[0].cap, '開單後線上被改過：執行前檢查擋下，沒有覆蓋');
r = recompare(w1, 0); T(r.ok && w1.sign === '待簽核', '出口：以目前線上內容重新比對，送主管重新簽核');
sign(w1); r = runObj(w1, 0); T(r.ok && w1.objs[0].baseline === wl, '重新簽核後可以執行；備份到的是當時線上真正在跑的內容（包含流程外修改）', r.msg);

/* ---------- 新建的物件（第二輪檢視 #2） ---------- */
reset(); scope(C, 'CP-2410', 'NEW_SP'); const PN2 = 'MAJOR/ALL/NEW_SP.sp'; addTag(C, 'M9.4.0.0', {[PN2]:proc('NEW_SP', '1')}); addTag(C, 'M9.4.0.1', {[PN2]:proc('NEW_SP', '2')});
const n1 = mk(C, 'F99', 'CP-2410', 'restore', 'M9.4.0.0', [PN2]); sign(n1); runObj(n1, 0);
const n2 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.4.0.1', [PN2]); sign(n2); r = runObj(n2, 0); T(!r.ok && n2.objs[0].blk.some(c => /正在使用/.test(c[1])), '新建的物件在單子結束前也算「使用中」，另一張單不能動它');
r = restoreObj(n1, 0); T(r.ok && liveOf(C, 'F99', 'NEW_SP') === null, '還原新建的物件就是把它移除');

/* ---------- 檔案內容與檔名（第二輪檢視 #3） ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.5.0.0', {[P]:proc('OTHER_SP', 'x')});
const fc = fileCheck({cid:C, fab:'F99', cp:'CP-2410', tag:'M9.5.0.0'}, P); T(fc[0] === 0 && /OTHER_SP/.test(fc[1]), '從 GitLab Tag 開單：內容建立的物件和檔名不一致，不能選', fc[1]);

/* ---------- 開單時的其他規則 ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); scope(C, 'CP-2410', 'T_ACC');
const PT = 'MINOR/ALL/T_ACC.sql', PF = 'MAJOR/F99/ACC_SP.sp';
addTag(C, 'M9.5.1.0', {[P]:proc('ACC_SP', 'all'), [PF]:proc('ACC_SP', 'f99'), [PT]:table('T_ACC', 'A')});
addTag(C, 'D9.5.1.0', {[P]:proc('ACC_SP', 'dev')});
r = mk(C, 'F99', 'CP-2410', 'restore', 'M9.5.1.0', [PT, P]); T(r.ok === false && /PI Run 不能包含資料表/.test(r.msg), 'PI Run 不能包含資料表（資料表不提供還原）', r.msg);
r = mk(C, 'F99', 'CP-2410', 'keep', 'M9.5.1.0', [P, PF]); T(r.ok === false && /只能選一份/.test(r.msg), '同一個物件不能同時選 ALL 和廠別兩份', r.msg);
const mx = mk(C, 'F99', 'CP-2410', 'keep', 'M9.5.1.0', [PT, P]); sign(mx);
r = runObj(mx, 1); T(!r.ok && mx.objs[1].blk.some(c => /資料表還沒全部成功/.test(c[1])), '同一張單的資料表全部成功之前，程式物件不能執行');
S.mrule = 'block'; r = mk(C, 'F99', 'CP-2410', 'keep', 'D9.5.1.0', [P]); T(r.ok === false && /M 開頭/.test(r.msg), 'D Tag 正式上線：規則切到「擋下」時不能開單', r.msg);
S.mrule = 'warn'; const dk = mk(C, 'F99', 'CP-2410', 'keep', 'D9.5.1.0', [P]); T(dk.dkeep === true, 'D Tag 正式上線：緩衝期可以開單，單子上會標記');

/* ---------- 結案時核對線上（第二輪檢視 #4） ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.6.0.0', {[P]:proc('ACC_SP', 'k')});
const k4 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.6.0.0', [P]); sign(k4); runObj(k4, 0); tamper('after');
r = cl(k4, 'done', 'pass'); T(!r.ok && /不是這次部署/.test(r.msg), '正式上線：結案前線上被改過，不能以「完成」結案', r.msg);
setLive(C, 'F99', 'ACC_SP', k4.objs[0].newKey);
r = closeOrder(k4, {out:'done', ver:'', note:'x', reason:''}); T(!r.ok, '結案一定要填驗證結果');
r = closeOrder(k4, {out:'done', ver:'pass', note:'  ', reason:''}); T(!r.ok, '結案一定要寫驗證說明');
r = cl(k4, 'done', 'fail'); T(!r.ok, '正式上線：驗證未通過不能以「完成並保留新版」結案');
r = cl(k4, 'done', 'pass'); T(r.ok, '正式上線：線上仍是這次的內容、驗證通過，可以結案');

/* ---------- 逾時、驗證失敗、還原失敗（第一輪檢視 #5） ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.7.0.0', {[P]:proc('ACC_SP', 't')});
const t0 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.7.0.0', [P]); sign(t0); const b0 = liveOf(C, 'F99', 'ACC_SP');
S.next = 'Fail'; r = runObj(t0, 0); S.next = 'Success'; T(!r.ok && t0.objs[0].st === 'Fail' && liveOf(C, 'F99', 'ACC_SP') === b0, '失敗（未改到資料庫）：線上沒變，可以重跑');
r = cl(t0, 'partial', 'fail', '放棄這次上線'); T(r.ok && t0.objs[0].st === 'Cancelled', '失敗後可以用「中止或部分完成」結案');
const t1 = mk(C, 'F99', 'CP-2410', 'restore', 'M9.7.0.0', [P]); sign(t1); S.next = 'Timeout'; r = runObj(t1, 0); S.next = 'Success';
T(t1.objs[0].st === 'Unknown' && /未確認/.test(closeCheck(t1)), '逾時：狀態是「待確認」，不能結案');
T(runObj(t1, 0).ok === false, '逾時：查詢現況之前不能再執行');
T(nextOf(t1).acts[0][0] === 'probe', '逾時：下一步是「查詢資料庫現況」');
r = probeObj(t1, 0); T(r.ok && t1.objs[0].st === 'Success', '查詢後線上是這次的內容：判定 Success');
S.nextR = 'Fail'; r = restoreObj(t1, 0); T(!r.ok && t1.objs[0].st === 'RestoreFail' && /還原失敗/.test(closeCheck(t1)), '還原失敗：線上沒變，不能結案');
S.nextR = 'Success'; r = restoreObj(t1, 0); T(r.ok && t1.objs[0].st === 'Restored', '還原失敗後可以再還原一次');
S.next = 'Verify'; const t2 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.7.0.0', [P]); sign(t2); const bf = liveOf(C, 'F99', 'ACC_SP'); runObj(t2, 0); S.next = 'Success';
T(t2.objs[0].st === 'Fail' && liveOf(C, 'F99', 'ACC_SP') === bf, '已更新但驗證失敗：自動還原到這次執行前的內容');

/* ---------- 驗證失敗、自動還原也失敗：再還原要回到「這次執行前」 ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.7.1.0', {[P]:proc('ACC_SP', 'v1')}); addTag(C, 'M9.7.1.1', {[P]:proc('ACC_SP', 'v2')});
setLive(C, 'F99', 'ACC_SP', intern(proc('ACC_SP', 'v0')));
const u1 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.7.1.0', [P]); sign(u1); runObj(u1, 0); cl(u1, 'done', 'pass');
const u2 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.7.1.1', [P]); sign(u2); S.next = 'Verify'; S.nextR = 'Fail'; runObj(u2, 0); S.next = 'Success';
T(u2.objs[0].st === 'RestoreFail' && liveOf(C, 'F99', 'ACC_SP') === u2.objs[0].newKey && /還原失敗/.test(closeCheck(u2)), '已更新但驗證失敗、自動還原也失敗：狀態是「還原失敗」，線上仍是這次的內容，不能結案');
S.nextR = 'Success'; r = restoreObj(u2, 0);
T(r.ok && u2.objs[0].st === 'Fail' && liveOf(C, 'F99', 'ACC_SP') === intern(proc('ACC_SP', 'v1')), '再還原：回到這次執行前的內容（同一輪上一張單已驗收的版本），不是更早的還原基準', r.msg);
r = runObj(u2, 0); T(r.ok && u2.objs[0].baseline === intern(proc('ACC_SP', 'v0')), '之後可以重跑；這一輪的還原基準不變', r.msg);

/* ---------- 還原與退版的順序、內容識別（第二輪檢視的另外兩點） ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); scope(C, 'CP-2410', 'ACC2_SP'); addTag(C, 'M9.8.0.0', {[P]:proc('ACC_SP', 'a'), [P2]:proc('ACC2_SP', 'b')});
const ra = mk(C, 'F99', 'CP-2410', 'restore', 'M9.8.0.0', [P, P2]); sign(ra); runObj(ra, 0); runObj(ra, 1); S.sel = ra.id; act('restoreAll');
const rl = ra.log.filter(l => /還原：/.test(l[2])).map(l => l[2].split(' ')[0]); T(rl.join(',') === 'ACC2_SP,ACC_SP', '「全部還原」照實際執行順序倒過來', rl.join(','));
T(intern(proc('ACC_SP', 'a')) === S.xtags[C]['M9.8.0.0'][P], '內容相同就是同一份（不論從哪裡來）');

/* ---------- 已結案之後的退版 ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.9.0.0', {[P]:proc('ACC_SP', 'new')});
setLive(C, 'F99', 'ACC_SP', intern(proc('ACC_SP', 'base'))); const base = liveOf(C, 'F99', 'ACC_SP');
const d1 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.9.0.0', [P]); sign(d1); runObj(d1, 0); cl(d1, 'done', 'pass');
T(rbItems(d1).length === 1 && !rbItems(d1)[0].why, '已結案的正式上線單可以退版');
S.sel = d1.id; S.role = 'mgr'; act('rborder'); act('rbocreate'); T(S.sel === d1.id, '只有工程師能開退版單'); S.role = 'eng';
act('rborder'); act('rbocreate'); const rb = order(S.sel);
T(rb.purpose === 'rollback' && rb.objs[0].newKey === base, '退版單的內容由平台帶入還原基準，不用選版本');
r = runObj(rb, 0); T(!r.ok && rb.objs[0].blk.some(c => /還沒簽核/.test(c[1])), '退版單也要主管簽核');
sign(rb); r = runObj(rb, 0); T(r.ok && liveOf(C, 'F99', 'ACC_SP') === base, '退版後線上回到還原基準');
tamper('drift'); T(drifted(C, 'F99', 'ACC_SP'), '線上被直接修改：平台偵測得到（流程外修改）');

/* ---------- 開單時每個檔案的檢查 ---------- */
reset();
const F1 = {cid:C, fab:'F99', cp:'CP-2410', tag:'M1.1.0.0'};
T(fileCheck(F1, 'MAJOR/ALL/XXX_SP.sp')[0] === 0 && /線上相同/.test(fileCheck(F1, 'MAJOR/ALL/XXX_SP.sp')[1]), '開單時：和該廠線上內容相同的檔案不能選（不需要部署）');
T(filesFor(F1).every(q => q.split('/')[1] === 'ALL' || q.split('/')[1] === 'F99') && !filesFor(F1).some(q => /T_TMP_ORDER|NOTE/.test(q)), '開單時：別廠的資料夾、類型和資料夾不符或讀不出類型的檔案不會出現');
setLive(C, 'F99', 'V_ORDER_SUM', intern(src(liveOf(C, 'F99', 'V_ORDER_SUM')).join('\n') + '\n-- 線上直接修改'));
const fd = fileCheck(F1, 'MAJOR/ALL/V_ORDER_SUM.sql'); T(fd[0] === 2 && /不是 Auto DDL 最後部署/.test(fd[1]), '開單時：線上有流程外修改的物件會提醒，主管簽核時看得到', fd[1]);
T(matchTag(C, 'F12', 'XXX_SP', liveOf(C, 'F12', 'XXX_SP')) === 'M1.0.0.0' && matchTag(C, 'F99', 'V_ORDER_SUM', liveOf(C, 'F99', 'V_ORDER_SUM')) === '', '版本現況：用內容找出對應的 Tag；找不到就是「未對應 Tag」');

/* ---------- 別廠的檔案、不合法的單（當初事故的那條路） ---------- */
reset();
const XF = 'MAJOR/F12/YY_SP.sp';
T(tagsOf(C)['M1.1.0.0'][XF] !== liveOf(C, 'F99', 'YY_SP') && fileCheck(F1, XF)[0] === 0 && /不是 F99 可以部署的資料夾/.test(fileCheck(F1, XF)[1]), '開單時：別廠資料夾的檔案（F12 的版本）不能給 F99 用', fileCheck(F1, XF)[1]);
r = mk(C, 'F99', 'CP-2410', 'keep', 'M1.1.0.0', [XF]); T(r.ok === false && /不是 F99 可以部署的資料夾/.test(r.msg), '開單時：就算繞過畫面硬選別廠的檔案，函式也會擋下', r.msg);
const xo = mk(C, 'F99', 'CP-2410', 'keep', 'M1.1.0.0', ['MAJOR/F99/YY_SP.sp']); sign(xo);
xo.objs[0].path = XF; xo.objs[0].newKey = tagsOf(C)['M1.1.0.0'][XF];
r = runObj(xo, 0); T(!r.ok && xo.objs[0].blk.some(c => c[0] === 0 && /不是 F99 可以部署的資料夾/.test(c[1])) && liveOf(C, 'F99', 'YY_SP') !== tagsOf(C)['M1.1.0.0'][XF], '執行前：單子上的檔案如果來自別廠的資料夾，擋下，線上不變');
r = mk(C, 'F99', 'CP-2418', 'keep', 'M1.1.0.0', ['MAJOR/F99/YY_SP.sp']); T(r.ok === false && /不能用/.test(r.msg), '開單時：別廠的 Change Platform 單不能用', r.msg);
ticket(C, 'CP-2410').st = '審核中'; r = mk(C, 'F99', 'CP-2410', 'keep', 'M1.1.0.0', ['MAJOR/F99/YY_SP.sp']); ticket(C, 'CP-2410').st = '已核准';
T(r.ok === false && /不能用/.test(r.msg), '開單時：還沒核准的 Change Platform 單不能用', r.msg);
r = mk(C, 'F99', 'CP-2410', 'keep', 'M0.0.0.0', ['MAJOR/F99/YY_SP.sp']); T(r.ok === false && /沒有 Tag/.test(r.msg), '開單時：不存在的 Tag 不能用', r.msg);
r = mk(C, 'F77', 'CP-2410', 'keep', 'M1.1.0.0', ['MAJOR/ALL/XXX_SP.sp']); T(r.ok === false && /沒有廠區/.test(r.msg), '開單時：這個系統沒有的廠區不能用', r.msg);
r = mk(C, 'F99', 'CP-2410', 'rollback', 'M1.1.0.0', ['MAJOR/F99/YY_SP.sp']); T(r.ok === false, '開單時：不能自己把目的填成退版（退版單只能由平台帶出）', r.msg);

/* ---------- 駁回、順序、資料表 ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); scope(C, 'CP-2410', 'ACC2_SP'); scope(C, 'CP-2410', 'T_ACC');
addTag(C, 'M9.8.1.0', {[P]:proc('ACC_SP', 'a'), [P2]:proc('ACC2_SP', 'b'), 'MINOR/ALL/T_ACC.sql':table('T_ACC', 'A')});
const rj = mk(C, 'F99', 'CP-2410', 'keep', 'M9.8.1.0', [P]); S.role = 'mgr'; signOrder(rj, false); S.role = 'eng';
T(rj.sign === '已駁回' && !runObj(rj, 0).ok && closeCheck(rj) === '已駁回' && nextOf(rj).acts[0][2] === '重新開單', '駁回的單不能執行也不能結案，下一步是重新開單');
const sq = mk(C, 'F99', 'CP-2410', 'keep', 'M9.8.1.0', [P, P2]); sign(sq); S.sel = sq.id; act('run', '1');
T(sq.objs[1].st === 'Success' && sq.log.some(l => /未照開單順序/.test(l[2])), '可以不照開單順序執行，但會記進紀錄');
scope(C, 'CP-2418', 'ACC_SP'); scope(C, 'CP-2418', 'ACC2_SP');
const sa = mk(C, 'F12', 'CP-2418', 'keep', 'M9.8.1.0', [P, P2]); sign(sa); S.day = ticket(C, 'CP-2418').day;
S.sel = sa.id; S.next = 'Fail'; act('doRunAll'); S.next = 'Success';
T(sa.objs[0].st === 'Fail' && sa.objs[1].st === 'Wait', '依序執行：遇到失敗就停，後面的物件不會執行'); S.day = 0;
const tb = mk(C, 'F99', 'CP-2410', 'keep', 'M9.8.1.0', ['MINOR/ALL/T_ACC.sql']); sign(tb); S.next = 'Verify'; runObj(tb, 0); S.next = 'Success';
T(tb.objs[0].st === 'Manual' && liveOf(C, 'F99', 'T_ACC') === tb.objs[0].newKey && /人工確認/.test(tb.objs[0].note), '資料表已更新但驗證失敗：不會自動還原，標為「已變更待人工確認」');
r = restoreObj(tb, 0); T(!r.ok && /資料表不提供還原/.test(r.msg), '資料表不提供還原', r.msg);

/* ---------- 退版的條件與例外退版 ---------- */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.9.1.0', {[P]:proc('ACC_SP', 'v1')}); addTag(C, 'M9.9.1.1', {[P]:proc('ACC_SP', 'v2')});
setLive(C, 'F99', 'ACC_SP', intern(proc('ACC_SP', 'v0')));
const g0 = mk(C, 'F99', 'CP-2410', 'restore', 'M9.9.1.0', [P]); sign(g0); runObj(g0, 0); restoreObj(g0, 0); cl(g0, 'done', 'pass');
T(rbItems(g0).length === 0, 'PI Run 的單結案後沒有退版（線上已經還原）');
const g1 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.9.1.0', [P]); sign(g1); runObj(g1, 0); cl(g1, 'done', 'pass');
const g2 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.9.1.1', [P]); sign(g2); runObj(g2, 0);
T(/正在使用/.test(rbItems(g1)[0].why) || /其他單部署過/.test(rbItems(g1)[0].why), '物件正被另一張單使用時，不能從舊單退版', rbItems(g1)[0].why);
cl(g2, 'done', 'pass');
T(/其他單部署過/.test(rbItems(g1)[0].why) && !rbItems(g2)[0].why, '只有「最後一次部署這個物件的單」可以退版；更早的單不行', rbItems(g1)[0].why);
T(recOf(C, 'F99', 'ACC_SP').prev.key === intern(proc('ACC_SP', 'v0')), '同一輪連續正式上線兩版，退版目標仍是這一輪第一次變更前的內容');
tamper('outside-after-close');
T(/例外退版/.test(rbItems(g2)[0].why), '線上有流程外修改時，不能一鍵退版，要走例外退版', rbItems(g2)[0].why);
const archived = liveOf(C, 'F99', 'ACC_SP');
S.role = 'eng'; act('rbopen', C + '|F99|ACC_SP'); T(S.modal && S.modal.exc === true, '例外退版：平台認出線上有流程外修改');
const before9 = S.orders.length; act('rbcreate'); T(S.orders.length === before9, '例外退版：沒選要退回哪一版、沒寫原因，不能開單');
S.modal.exc = false; act('rbcreate'); T(S.orders.length === before9 && S.modal.exc === true, '例外退版：就算繞過畫面當成一般退版送出，平台也會重新核對線上，仍然要走例外');
S.modal.target = 'prev'; S.modal.reason = '臨時修補要撤掉'; act('rbcreate'); const ex = order(S.sel);
T(ex.purpose === 'rollback' && ex.exc && ex.exc.archive === archived && ex.exc.reason === '臨時修補要撤掉' && ex.sign === '待簽核', '例外退版：寫了原因才開單，被覆蓋的流程外內容存檔在單子上，仍要主管簽核');
sign(ex); r = runObj(ex, 0); T(r.ok && liveOf(C, 'F99', 'ACC_SP') === intern(proc('ACC_SP', 'v0')), '例外退版單簽核後執行，線上回到選定的版本', r.msg);
S.modal = {kind:'rb', exc:false, target:'', reason:'', cid:C, fab:'F99', obj:'ACC_SP', cp:'CP-2410'}; const before10 = S.orders.length; act('rbcreate');
T(S.orders.length === before10, '物件正被一張還沒結案的單使用時，不能再開退版單'); S.modal = null;
S.modal = {kind:'rb', exc:false, target:'', reason:'', cid:C, fab:'F12', obj:'T_ORDER_HIST', cp:'CP-2418'}; act('rbcreate');
T(S.orders.length === before10 && S.modal === null, '沒有部署前備份的物件不能退版');

/* ---------- 上傳檔案與送 MR ---------- */
reset();
const e = edState(); e.cid = C; e.branch = 'master'; e.chg = {}; e.seen = {}; e.revert = {}; e.msg = '';
const UP = 'MAJOR/ALL/XXX_SP.sp', nowText = textOf(edFiles()[UP]), oldText = textOf(tagsOf(C)['M1.0.0.0'][UP]);
T(edBase() === 'M1.1.0.0', '上傳：以該 branch 最新的 Tag 為基準', edBase());
T(historyChecks(UP, nowText)[0][0] === 0, '上傳：和目前版本完全相同，擋下');
let hc = historyChecks(UP, oldText); T(hc.some(c => c[0] === 0 && /舊版 M1\.0\.0\.0/.test(c[1])), '上傳：和舊 Tag 完全相同（可能傳成舊檔），擋下並指出是哪一版');
e.revert[UP] = 'M1.0.0.0'; hc = historyChecks(UP, oldText); T(!hc.some(c => c[0] === 0) && hc.some(c => c[0] === 2 && /刻意恢復/.test(c[1])), '上傳：聲明「刻意恢復舊版」後才放行，並留下標示'); e.revert = {};
setLive(C, 'F12', 'YY_SP', intern(proc('YY_SP', 'f12-only')));
hc = historyChecks('MAJOR/F99/YY_SP.sp', proc('YY_SP', 'f12-only')); T(hc.some(c => c[0] === 2 && /放錯廠/.test(c[1])) && !hc.some(c => c[0] === 0), '上傳：內容和別廠線上的版本相同，目前只提醒（是否改成擋下還在討論）');
T(contentChecks(UP, '')[0][0] === 0, '上傳：內容是空的，擋下');
T(contentChecks(UP, 'SELECT 1 FROM DUAL;').some(c => c[0] === 0), '上傳：讀不出要建立的物件，擋下');
T(contentChecks('MAJOR/ALL/T_X.sql', table('T_X', 'A')).some(c => c[0] === 0 && /只能放/.test(c[1])), '上傳：資料表放在 /MAJOR，擋下');
T(contentChecks(UP, proc('OTHER_SP', 'x')).some(c => c[0] === 0 && /不一致/.test(c[1])), '上傳：內容建立的物件和檔名不一致，擋下');
const newText = proc('XXX_SP', 'new-upload');
e.chg[UP] = newText; e.cur = UP;
S.role = 'eng'; act('mrsubmit'); T(S.mrs.length === 0, '送 MR：還沒勾「我已確認差異和影響範圍」不能送');
e.seen[UP] = true; act('mrsubmit'); T(S.mrs.length === 0, '送 MR：沒寫 Commit 說明不能送');
e.msg = '調整計算'; S.role = 'mgr'; act('mrsubmit'); T(S.mrs.length === 0, '送 MR：只有工程師能送'); S.role = 'eng';
act('mrsubmit'); T(S.mrs.length === 1 && S.mrs[0].st === 'review', '送 MR：檢查都過了才建立 MR');
const want = nextTag(C, 'master'); act('mrmerge', String(S.mrs[0].id));
T(S.mrs[0].st === 'merged' && S.mrs[0].tag === want && want === 'M1.1.0.1' && tagsOf(C)[want][UP] === intern(newText), 'MR 合併後平台自動遞增版號並打 Tag', want);
const e2 = edState(); e2.cid = C; e2.branch = 'master'; e2.chg = {[UP]:proc('XXX_SP', 'urgent-fix')}; e2.seen = {[UP]:true}; e2.msg = '緊急修正'; e2.urg = true; e2.cur = UP;
act('mrsubmit'); const um = S.mrs[0];
T(um.urg && um.st === 'review', '緊急修正：送出後等主管審核');
act('mrmerge', String(um.id)); T(um.st === 'review', '緊急修正：工程師不能自己審核通過');
S.role = 'mgr'; act('mrmerge', String(um.id)); T(um.st === 'merged' && um.tag === 'M1.1.0.2', '緊急修正：主管審核通過後才合併並打 Tag', um.tag); S.role = 'eng';
const e3 = edState(); e3.cid = C; e3.branch = 'master'; e3.chg = {[UP]:proc('XXX_SP', 'needs-rework')}; e3.seen = {[UP]:true}; e3.msg = '緊急修正二'; e3.urg = true; e3.cur = UP;
act('mrsubmit'); const rm = S.mrs[0];
act('mrreject', String(rm.id)); T(rm.st === 'review', '緊急修正：工程師不能自己要求修改或結束審核');
S.role = 'mgr'; act('mrreject', String(rm.id)); S.role = 'eng'; T(rm.st === 'rejected', '審查沒過是「要求修改」');
act('mrmerge', String(rm.id)); T(rm.st === 'rejected' && !rm.tag, '已經被要求修改的 MR 不能再通過');
act('mrmerge', String(um.id)); T(um.tag === 'M1.1.0.2' && !tagsOf(C)['M1.1.0.3'], '已經合併的 MR 不會被重複合併');
act('mrfix', String(rm.id)); T(rm.st === 'closed' && edState().chg[UP] === proc('XXX_SP', 'needs-rework') && !(edState().seen || {})[UP], '作者把修改載回來重新上傳，要重新確認差異');

/* ---------- 批評後補上的規則（2026-11-30） ---------- */
const DD = '資深 D（代理主管）', as = (role, name) => { S.role = role; S.who[role] = name; };
/* J1 個人身分與職務分離 */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.10.0.0', {[P]:proc('ACC_SP', 'j1')});
as('eng', DD); const j1 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.0.0', [P]);
T(j1.by === DD && j1.log[0][3] === DD, '紀錄記下是哪一個人，不只是角色', j1.log[0][3]);
as('mgr', DD); r = signOrder(j1, true); T(!r.ok && j1.sign === '待簽核', '同一個人不能簽核自己開的單（例如代理主管的資深工程師）', r.msg);
r = signOrder(j1, false); T(r.ok && j1.sign === '已駁回', '自己開的單仍然可以駁回（撤回）');
as('eng', DD); const j1b = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.0.0', [P]); as('mgr', ROLE.mgr); r = signOrder(j1b, true);
T(r.ok && j1b.signBy === ROLE.mgr, '由另一位主管簽核才通過，簽核者記在單上');
as('eng', ROLE.eng);
/* 緊急修正：送 MR 的人不能自己審；審內容的主管不能再簽部署 */
reset(); scope(C, 'CP-2410', 'XXX_SP');
const eu = edState(); eu.cid = C; eu.branch = 'master'; eu.chg = {[UP]:proc('XXX_SP', 'urgent-j1')}; eu.seen = {[UP]:true}; eu.msg = '緊急修正 J1'; eu.urg = true; eu.cur = UP;
as('eng', DD); act('mrsubmit'); const ju = S.mrs[0];
as('mgr', DD); act('mrmerge', String(ju.id)); T(ju.st === 'review', '緊急修正：送 MR 的人不能自己審核（即使有主管身分）');
as('mgr', ROLE.mgr); act('mrmerge', String(ju.id)); T(ju.st === 'merged' && ju.revBy === ROLE.mgr, '緊急修正：由另一位主管審核，審核者記在 MR 上');
as('eng', ROLE.eng); const ju2 = mk(C, 'F99', 'CP-2410', 'keep', ju.tag, [UP]);
as('mgr', ROLE.mgr); r = signOrder(ju2, true); T(!r.ok && ju2.sign === '待簽核', '緊急修正：審核內容的主管不能再簽這個 Tag 的部署', r.msg);
as('mgr', DD); r = signOrder(ju2, true); T(r.ok, '緊急修正：由另一位主管簽部署');
as('eng', ROLE.eng);
/* J2 稽核身分只能看 */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.10.1.0', {[P]:proc('ACC_SP', 'j2')});
const j2 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.1.0', [P]); S.role = 'aud';
T(!signOrder(j2, true).ok && !runObj(j2, 0).ok && !closeOrder(j2, {out:'done', ver:'pass', note:'x'}).ok, '稽核身分不能簽核、執行、結案');
S.form = {type:'', cid:C, fab:'F99', cp:'CP-2410', purpose:'keep', tag:'M9.10.1.0', files:[P]}; T(!createOrder().ok, '稽核身分不能開單');
T(evidence(j2).some(e => e[1] === '主管簽核' && e[0] === 'n'), '證據摘要：還沒簽核的單標示「✗ 主管簽核」');
sign(j2); T(evidence(j2).some(e => e[1] === '主管簽核' && e[0] === 'y' && /和開單的人不同/.test(e[2])), '證據摘要：簽核者和開單者不同時標示 ✓');
S.role = 'eng';

/* J3 逾時後線上變成第三份內容：不接受、送主管，不能直接重跑覆蓋 */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.10.2.0', {[P]:proc('ACC_SP', 'j3')});
setLive(C, 'F99', 'ACC_SP', intern(proc('ACC_SP', 'j3-before')));
const j3 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.2.0', [P]); sign(j3); S.next = 'Timeout'; runObj(j3, 0); S.next = 'Success';
tamper('j3-hotfix'); r = probeObj(j3, 0); const x3 = j3.objs[0];
T(!r.ok && x3.hold && x3.exp === x3.before && x3.st === 'Fail', '逾時後查到第三份內容：平台不把它當成預期，送主管決定', x3.note);
r = runObj(j3, 0); T(!r.ok && liveOf(C, 'F99', 'ACC_SP') === intern(proc('ACC_SP', 'j3-hotfix')), '等主管決定時不能重跑，線上的第三份內容沒有被覆蓋');
T(/等主管決定/.test(closeCheck(j3)), '等主管決定時不能結案');
S.role = 'mgr'; r = decideHold(j3, 0, 'approve', '臨時修補已併進新版'); S.role = 'eng';
tamper('j3-again'); r = runObj(j3, 0); T(!r.ok && x3.hold && !x3.ap, '主管核准後線上又被改：核准失效，重新送主管', r.msg);
S.role = 'mgr'; decideHold(j3, 0, 'approve', '確認覆蓋'); S.role = 'eng'; const L3 = liveOf(C, 'F99', 'ACC_SP');
r = runObj(j3, 0); T(r.ok && x3.st === 'Success' && x3.arc === L3 && !x3.ap, '主管核准後重新執行：被覆蓋的內容存檔', r.msg);
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.10.2.1', {[P]:proc('ACC_SP', 'j3b')});
const j3b = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.2.1', [P]); sign(j3b); S.next = 'Timeout'; runObj(j3b, 0); S.next = 'Success'; tamper('j3b-hotfix'); probeObj(j3b, 0);
S.role = 'mgr'; decideHold(j3b, 0, 'keep', ''); S.role = 'eng';
T(j3b.objs[0].st === 'Kept' && !holder(C, 'F99', 'ACC_SP', null), '主管決定保留現況：物件不再被這張單占用');

/* J4 資料表已更新但驗證失敗：不能重跑、不會標為取消，照實寫入版本紀錄 */
reset(); scope(C, 'CP-2410', 'T_ACC'); addTag(C, 'M9.10.3.0', {['MINOR/ALL/T_ACC.sql']:table('T_ACC', 'J4')});
const j4 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.3.0', ['MINOR/ALL/T_ACC.sql']); sign(j4); S.next = 'Verify'; runObj(j4, 0); S.next = 'Success';
r = runObj(j4, 0); T(!r.ok && j4.objs[0].runs === 1, '資料表已變更待人工確認：不能重跑（避免同一個 DDL 執行兩次）');
T(!cl(j4, 'done', 'pass').ok, '資料表已變更待人工確認：不能以「完成」結案');
r = cl(j4, 'partial', 'fail', '資料表驗證失敗，人工確認中');
T(r.ok && j4.objs[0].st === 'Manual' && recOf(C, 'F99', 'T_ACC') && recOf(C, 'F99', 'T_ACC').key === liveOf(C, 'F99', 'T_ACC') && recOf(C, 'F99', 'T_ACC').manual, '中止結案：資料表不標為取消，照資料庫實際內容寫入版本紀錄');
setLive(C, 'F99', 'T_ACC', intern(table('T_ACC', 'J4X'))); T(drifted(C, 'F99', 'T_ACC'), '之後有人直接改這個資料表，平台偵測得到');

/* J5 部署前備份是流程外版本：不能一鍵退版，要走例外 */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.10.4.0', {[P]:proc('ACC_SP', 'j5')});
setLive(C, 'F99', 'ACC_SP', intern(proc('ACC_SP', 'j5-rec'))); S.rec[C].F99.ACC_SP = {key:liveOf(C, 'F99', 'ACC_SP'), tag:'M9.0.0.9', order:'1', prev:null};
tamper('j5-outside'); const j5 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.4.0', [P]);
T(j5.drift.indexOf('ACC_SP') >= 0, '開單時記下哪些物件有流程外修改');
S.role = 'mgr'; T(/成為這一輪的還原基準/.test(nextOf(j5).text), '主管簽核時看到：簽核後流程外內容會成為還原基準'); S.role = 'eng';
sign(j5); runObj(j5, 0); cl(j5, 'done', 'pass');
T(outsidePrev(recOf(C, 'F99', 'ACC_SP')) && /流程外版本/.test(rbItems(j5)[0].why), '部署前備份是流程外版本：不能從 Order List 一鍵退版', rbItems(j5)[0].why);
S.modal = {kind:'rb', exc:false, target:'', reason:'', cid:C, fab:'F99', obj:'ACC_SP', cp:'CP-2410'}; act('rbcreate');
T(S.modal && S.modal.exc === true && !S.orders.some(o => o.purpose === 'rollback'), '部署前備份是流程外版本：一般退版會被改成例外退版，要選版本、寫原因');
S.modal = null;
/* 同一輪第二張單：基準沿用第一張的，不會被誤判成流程外版本 */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.10.5.0', {[P]:proc('ACC_SP', 'r1')}); addTag(C, 'M9.10.5.1', {[P]:proc('ACC_SP', 'r2')}); setLive(C, 'F99', 'ACC_SP', intern(proc('ACC_SP', 'r0')));
const k1 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.5.0', [P]); sign(k1); runObj(k1, 0); cl(k1, 'done', 'pass');
const k2 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.5.1', [P]); sign(k2); runObj(k2, 0); cl(k2, 'done', 'pass');
T(!rbItems(k2)[0].why, '同一輪第二張單結案後可以一般退版（基準是本輪第一次變更前，不是流程外版本）', rbItems(k2)[0].why);

/* J6 執行日已過還沒結案：提醒 */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.10.6.0', {[P]:proc('ACC_SP', 'j6')});
const j6 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.6.0', [P]); sign(j6); runObj(j6, 0); S.day += 3;
T(overdue(j6) === 3 && /執行日已經過了 3 天/.test(nextOf(j6).text), '執行日已過還沒結案：下一步提醒，物件仍被占用'); S.day -= 3;

/* J7 退版單簽核文字顯示原單號 */
reset(); scope(C, 'CP-2410', 'ACC_SP'); addTag(C, 'M9.10.7.0', {[P]:proc('ACC_SP', 'j7')}); setLive(C, 'F99', 'ACC_SP', intern(proc('ACC_SP', 'j7-0')));
const j7 = mk(C, 'F99', 'CP-2410', 'keep', 'M9.10.7.0', [P]); sign(j7); runObj(j7, 0); cl(j7, 'done', 'pass');
S.sel = j7.id; act('rborder'); act('rbocreate'); const j7r = order(S.sel); S.role = 'mgr';
T(j7r.from === j7.id && nextOf(j7r).text.indexOf('退回單號 ' + j7.id) >= 0, '退版單：主管看到的是原單號，不是物件名稱'); S.role = 'eng';

return R;
