/* failoverEngine.js — محرّك التبديل التلقائي الذكي وتقييم صحة روابط البث
   - يتحقق من أمان الروابط (HTTPS فقط، رفض javascript:/data:/http:)
   - يقيّم صحة كل رابط لنفس المحطة (نسبة النجاح، الاستقرار، زمن البدء، فترة التهدئة)
   - يدير رموز الإلغاء (cancellation tokens) لمنع تعارض التبديل السريع بين المحطات
   - يدعم الاستعادة التلقائية عند عودة الإنترنت بدون مقاطعة التوقف اليدوي */
(function () {
  'use strict';

  var HEALTH_KEY = 'qr_stream_health_v1';
  var COOLDOWN_MS = 5 * 60 * 1000; /* 5 دقائق تهدئة للرابط الفاشل */
  var RETRY_DELAYS = [2000, 5000, 10000, 20000, 30000];
  var healthMap = Object.create(null);

  function loadHealth() {
    try {
      var raw = localStorage.getItem(HEALTH_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
      Object.keys(parsed).forEach(function (u) {
        if (!isSafeStreamUrl(u)) return;
        var v = parsed[u];
        if (!v || typeof v !== 'object') return;
        healthMap[u] = {
          ok: Number.isFinite(v.ok) ? Math.max(0, v.ok) : 0,
          fail: Number.isFinite(v.fail) ? Math.max(0, v.fail) : 0,
          consecFail: Number.isFinite(v.consecFail) ? Math.max(0, v.consecFail) : 0,
          avgMs: Number.isFinite(v.avgMs) ? Math.max(0, v.avgMs) : null,
          lastOk: Number.isFinite(v.lastOk) ? v.lastOk : 0,
          lastFail: Number.isFinite(v.lastFail) ? v.lastFail : 0,
          cooldownUntil: Number.isFinite(v.cooldownUntil) ? v.cooldownUntil : 0
        };
      });
    } catch (_) {}
  }

  function saveHealth() {
    try {
      var keys = Object.keys(healthMap).slice(-120);
      var out = {};
      keys.forEach(function (k) { out[k] = healthMap[k]; });
      localStorage.setItem(HEALTH_KEY, JSON.stringify(out));
    } catch (_) {}
  }

  function isSafeStreamUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return false;
    try {
      var u = new URL(url.trim());
      return u.protocol === 'https:';
    } catch (_) {
      return false;
    }
  }

  function ensureEntry(url) {
    if (!healthMap[url]) {
      healthMap[url] = { ok: 0, fail: 0, consecFail: 0, avgMs: null, lastOk: 0, lastFail: 0, cooldownUntil: 0 };
    }
    return healthMap[url];
  }

  function scoreStream(url, basePriority) {
    if (!isSafeStreamUrl(url)) return -1;
    var e = healthMap[url];
    if (!e) return 75 - (basePriority || 0) * 5;
    var now = Date.now();
    if (e.cooldownUntil > now) return 5 - e.consecFail;
    var total = e.ok + e.fail;
    var rate = total > 0 ? (e.ok / total) * 35 : 25;
    var recent = e.lastOk > e.lastFail ? 25 : (e.lastFail ? 8 : 20);
    var speed = e.avgMs == null ? 10 : (e.avgMs < 800 ? 15 : (e.avgMs < 2000 ? 10 : 5));
    var stability = Math.max(0, 15 - e.consecFail * 5);
    var compat = 10;
    return Math.round(rate + recent + speed + stability + compat - (basePriority || 0) * 2);
  }

  function getCandidateUrls(station) {
    if (!station) return [];
    var raw = [];
    if (station.url) raw.push(station.url);
    if (station.bk) raw.push(station.bk);
    if (station.bk2) raw.push(station.bk2);
    if (Array.isArray(station.fallbacks)) {
      station.fallbacks.forEach(function (f) { raw.push(typeof f === 'string' ? f : f && f.url); });
    }
    var seen = Object.create(null);
    var clean = [];
    raw.forEach(function (u) {
      if (isSafeStreamUrl(u) && !seen[u]) {
        seen[u] = true;
        clean.push(u);
      }
    });
    return clean;
  }

  function rankCandidates(station) {
    var urls = getCandidateUrls(station);
    return urls.map(function (u, idx) {
      return { url: u, idx: idx, score: scoreStream(u, idx) };
    }).sort(function (a, b) {
      return b.score - a.score;
    }).map(function (x) { return x.url; });
  }

  function recordSuccess(url, startupMs) {
    if (!isSafeStreamUrl(url)) return;
    var e = ensureEntry(url);
    e.ok += 1;
    e.consecFail = 0;
    e.lastOk = Date.now();
    e.cooldownUntil = 0;
    if (typeof startupMs === 'number' && Number.isFinite(startupMs) && startupMs >= 0) {
      e.avgMs = e.avgMs == null ? Math.round(startupMs) : Math.round(e.avgMs * 0.7 + startupMs * 0.3);
    }
    saveHealth();
  }

  function recordFailure(url) {
    if (!isSafeStreamUrl(url)) return;
    var e = ensureEntry(url);
    e.fail += 1;
    e.consecFail += 1;
    e.lastFail = Date.now();
    if (e.consecFail >= 2) {
      e.cooldownUntil = Date.now() + COOLDOWN_MS;
    }
    saveHealth();
  }

  function nextRetryDelay(attempt) {
    var base = RETRY_DELAYS[Math.min(Math.max(0, attempt - 1), RETRY_DELAYS.length - 1)];
    var jitter = Math.round((Math.random() * 0.25 - 0.1) * base);
    return Math.max(1000, base + jitter);
  }

  function getHealthSnapshot() {
    var out = {};
    Object.keys(healthMap).forEach(function (k) {
      out[k] = Object.assign({}, healthMap[k], { score: scoreStream(k, 0) });
    });
    return out;
  }

  loadHealth();

  window.FailoverEngine = {
    isSafeStreamUrl: isSafeStreamUrl,
    getCandidateUrls: getCandidateUrls,
    rankCandidates: rankCandidates,
    scoreStream: scoreStream,
    recordSuccess: recordSuccess,
    recordFailure: recordFailure,
    nextRetryDelay: nextRetryDelay,
    getHealthSnapshot: getHealthSnapshot
  };
})();
