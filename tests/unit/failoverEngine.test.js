'use strict';
/* اختبارات محرّك التبديل التلقائي (FailoverEngine):
   - أمان الروابط (HTTPS فقط، رفض http/javascript/data/malformed)
   - ترتيب المرشحين وتقييم الصحة (recordSuccess / recordFailure / cooldown)
   - التبديل التلقائي عند فشل الأساسي واستعادة الأهلية
   - تأخير إعادة المحاولة الأسي مع jitter
   تشغيل: node tests/unit/failoverEngine.test.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0;
const ok = (cond, label) => { console.log((cond ? 'PASS' : 'FAIL') + ' — ' + label); cond ? pass++ : fail++; };

const store = {};
const ctx = {
  window: {},
  localStorage: {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
  },
  URL, Date, Math, JSON, Number, Array, Object, String, console,
};
ctx.window = ctx;
vm.createContext(ctx);
const src = fs.readFileSync(path.join(ROOT, 'js', 'failoverEngine.js'), 'utf8');
vm.runInContext(src, ctx);
const FE = ctx.window.FailoverEngine;

console.log('=== URL Security Validation (Test 12) ===');
ok(FE.isSafeStreamUrl('https://stream.radiojar.com/8s5u5tpdtwzuv') === true, 'accepts valid HTTPS URL');
ok(FE.isSafeStreamUrl('http://www.quran-radio.org:8002/') === false, 'rejects insecure HTTP URL');
ok(FE.isSafeStreamUrl('javascript:alert(1)') === false, 'rejects javascript: URL');
ok(FE.isSafeStreamUrl('data:text/html,<h1>x</h1>') === false, 'rejects data: URL');
ok(FE.isSafeStreamUrl('not-a-url') === false, 'rejects malformed URL');
ok(FE.isSafeStreamUrl('') === false, 'rejects empty URL');

console.log('=== Candidate Ranking & Failover (Tests 1-3, 9) ===');
const st = {
  id: 'ae-shj',
  url: 'https://primary.example.com/live',
  bk: 'https://backup1.example.com/live',
  bk2: 'https://backup2.example.com/live'
};
const initial = FE.rankCandidates(st);
ok(initial[0] === st.url && initial.length === 3, 'healthy primary ranked first with 3 safe candidates');

FE.recordFailure(st.url);
FE.recordFailure(st.url);
FE.recordSuccess(st.bk, 320);
const afterFail = FE.rankCandidates(st);
ok(afterFail[0] === st.bk, 'after 2 primary failures, healthy backup1 promoted to #1');

FE.recordFailure(st.bk);
FE.recordFailure(st.bk);
FE.recordSuccess(st.bk2, 410);
const afterSecondFail = FE.rankCandidates(st);
ok(afterSecondFail[0] === st.bk2, 'after backup1 fails, backup2 promoted to #1');

FE.recordSuccess(st.url, 180);
const afterRecovery = FE.rankCandidates(st);
ok(afterRecovery.includes(st.url) && FE.scoreStream(st.url, 0) > 50, 'primary recovery restores high health score');

console.log('=== Exponential Backoff & Health Snapshot (Test 4) ===');
const d1 = FE.nextRetryDelay(1);
const d3 = FE.nextRetryDelay(3);
const d5 = FE.nextRetryDelay(5);
ok(d1 >= 1500 && d1 <= 2600, 'attempt 1 delay ~2s (' + d1 + 'ms)');
ok(d3 >= 8500 && d3 <= 13000, 'attempt 3 delay ~10s (' + d3 + 'ms)');
ok(d5 >= 25000 && d5 <= 38000, 'attempt 5 delay ~30s (' + d5 + 'ms)');
const snap = FE.getHealthSnapshot();
ok(snap[st.url] && typeof snap[st.url].score === 'number', 'health snapshot persisted & readable');

console.log('\nTOTAL: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
