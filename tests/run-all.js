/*
 * 一次執行全部測試：node tests/run-all.js
 * 任何一項沒過，結束代碼就是 1。
 */
const { spawnSync } = require('child_process'), path = require('path');
const files = ['rules', 'flow', 'offline', 'mixed', 'rollback', 'template', 'slides', 'v2'].map(n => n + '.test.js');
let failed = 0;
const summary = [];
for (const f of files){
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], {encoding:'utf8'});
  const out = (r.stdout || '') + (r.status !== 0 && r.stderr ? r.stderr : '');
  process.stdout.write(out.trimEnd() + '\n\n');
  const head = (out.split('\n').filter(l => /^== /.test(l))[0] || '== ' + f + '：沒有執行結果').replace(/^== /, '');
  if (r.status !== 0) failed++;
  summary.push((r.status === 0 ? 'ok   ' : 'FAIL ') + head);
}
console.log('======== 總結 ========');
console.log(summary.join('\n'));
process.exitCode = failed ? 1 : 0;
