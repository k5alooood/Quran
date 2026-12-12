'use strict';
/* اختبارات انحدار لإصلاحات Phase 1:
   1. تغطية sw.js ASSETS لكل ملفات JS في index.html (بما فيها dialog-a11y.js).
   2. استخراج timezone من استجابة ipwho.is عند عودتها ككائن { id: ... } وحفظها في الكاش.
   3. خلوّ offline.html من السكربتات المضمّنة ووجود CSP.
   تشغيل: node tests/unit/swAssetsAndLocation.test.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0;
const ok = (cond, label) => { console.log((cond ? 'PASS' : 'FAIL') + ' — ' + label); cond ? pass++ : fail++; };

(async () => {
  console.log('=== SW ASSETS & offline.html CSP ===');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const offline = fs.readFileSync(path.join(ROOT, 'offline.html'), 'utf8');

  const scriptMatches = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m => './' + m[1]);
  ok(scriptMatches.length >= 12, 'index.html scripts detected (' + scriptMatches.length + ')');
  for (const s of scriptMatches) {
    ok(sw.includes("'" + s + "'"), 'sw.js ASSETS includes ' + s);
  }
  ok(!sw.includes('ip-api.com'), 'sw.js BYPASS no longer references HTTP-only ip-api.com');
  ok(sw.includes('get.geojs.io'), 'sw.js BYPASS includes HTTPS get.geojs.io');
  ok(/valid\s*=\s*\[[^\]]*OFFLINE_AUDIO_CACHE/.test(sw) || /valid\s*=\s*\[[^\]]*quran-offline-audio-v1/.test(sw), 'sw.js activate preserves offline audio cache');
  ok(offline.includes('http-equiv="Content-Security-Policy"'), 'offline.html has CSP meta tag');
  ok(offline.includes('<script src="js/boot.js"></script>'), 'offline.html uses external js/boot.js');

  console.log('=== LocationService ipwho.is object timezone ===');
  const store = {};
  const ctx = {
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; },
    },
    fetch: (url) => {
      if (url.includes('ipwho.is')) {
        return Promise.resolve({
          ok: true,
          headers: { get: () => 'application/json' },
          json: () => Promise.resolve({
            latitude: 30.0444,
            longitude: 31.2357,
            city: 'Cairo',
            country: 'Egypt',
            country_code: 'EG',
            timezone: { id: 'Africa/Cairo', abbr: 'EET' }
          })
        });
      }
      return Promise.reject(new Error('network_blocked'));
    },
    AbortController, setTimeout, clearTimeout, Intl, Date, Math, JSON, Number, Array, Object, String, Promise, console,
    navigator: {},
  };
  vm.createContext(ctx);
  const locSrc = fs.readFileSync(path.join(ROOT, 'js', 'locationService.js'), 'utf8');
  vm.runInContext(locSrc + '\n;this.__m = LocationService;', ctx);
  const svc = ctx.__m;

  const detected = await svc.detect(true, false);
  ok(detected && detected.timezone === 'Africa/Cairo', 'detect() extracts string timezone from ipwho.is object');
  /* Second call with forceRefresh=false must read from localStorage cache via sanitizeLocation */
  const cached = await svc.detect(false, false);
  ok(cached && cached.timezone === 'Africa/Cairo', 'detect(false) cached read preserves Africa/Cairo instead of falling back to UTC');
  ok(!locSrc.includes('ip-api.com'), 'locationService.js no longer uses HTTP-only ip-api.com');

  console.log('\nTOTAL: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
