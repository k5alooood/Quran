/* quick-search.js — بحث سريع موحّد للإذاعات المباشرة وسور القرآن الكريم */
(function () {
  'use strict';

  var SURAHS = (window.RecitationService && window.RecitationService.SURAHS) || [];
  var worldwideCache = null;
  var worldwideLoaded = false;
  var openBtn = document.getElementById('quickSearchBtn');
  var overlay = document.getElementById('quickSearchModal');
  var input = document.getElementById('qsInput');
  var closeBtn = document.getElementById('qsClose');
  var resultsEl = document.getElementById('qsResults');
  if (!overlay || !input || !resultsEl) return;

  function normAr(s) {
    return String(s || '')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .trim()
      .toLowerCase();
  }

  function toArNum(n) {
    return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; });
  }

  function loadWorldwide() {
    if (worldwideLoaded || location.protocol === 'file:') return;
    worldwideLoaded = true;
    fetch('data/worldwide-quran-radio.json').then(function (r) {
      return r.ok ? r.json() : [];
    }).then(function (list) {
      if (!Array.isArray(list)) return;
      worldwideCache = list.filter(function (x) {
        return x && x.status === 'verified' && x.url && (!window.FailoverEngine || window.FailoverEngine.isSafeStreamUrl(x.url));
      });
      if (!overlay.classList.contains('hidden')) renderResults(input.value);
    }).catch(function () {});
  }

  function getStations() {
    var base = (window.QuranRadioAPI && window.QuranRadioAPI.getStations)
      ? window.QuranRadioAPI.getStations()
      : [];
    if (!worldwideCache || !worldwideCache.length) return base;
    var seen = Object.create(null);
    base.forEach(function (s) { seen[s.url] = true; });
    var merged = base.slice();
    worldwideCache.forEach(function (w) {
      if (!seen[w.url]) {
        seen[w.url] = true;
        merged.push({
          id: w.id,
          name: w.name_ar || w.name_en,
          cat: w.country || w.country_code || 'دولية',
          country: w.country_code || '🌐',
          url: w.url,
          external: true
        });
      }
    });
    return merged;
  }

  function openModal() {
    loadWorldwide();
    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');
    if (window.DialogA11y) {
      window.DialogA11y.open(overlay, { initial: '#qsInput', opener: openBtn || document.activeElement });
    } else {
      input.focus();
    }
    renderResults(input.value);
  }

  function closeModal() {
    overlay.classList.add('hidden');
    overlay.setAttribute('aria-hidden', 'true');
    if (window.DialogA11y) window.DialogA11y.close(overlay);
  }

  function renderResults(rawQ) {
    var q = normAr(rawQ);
    var stations = getStations();
    if (!SURAHS.length && window.RecitationService && window.RecitationService.SURAHS) {
      SURAHS = window.RecitationService.SURAHS;
    }

    var matchedStations = q
      ? stations.filter(function (s) { return normAr(s.name).indexOf(q) !== -1 || normAr(s.cat).indexOf(q) !== -1; }).slice(0, 6)
      : stations.slice(0, 5);

    var matchedSurahs = [];
    for (var i = 0; i < SURAHS.length; i++) {
      var name = SURAHS[i];
      if (!q || normAr(name).indexOf(q) !== -1 || String(i + 1) === q) {
        matchedSurahs.push({ num: i + 1, name: name });
        if (matchedSurahs.length >= (q ? 8 : 5)) break;
      }
    }

    var frag = document.createDocumentFragment();

    if (matchedStations.length) {
      var g1 = document.createElement('div');
      var t1 = document.createElement('div');
      t1.className = 'qs-group-title';
      t1.textContent = 'الإذاعات المباشرة';
      g1.appendChild(t1);
      var l1 = document.createElement('div');
      l1.className = 'qs-list';
      matchedStations.forEach(function (st) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'qs-item';
        var label = document.createElement('span');
        label.textContent = (st.country ? st.country + ' ' : '') + st.name;
        var meta = document.createElement('span');
        meta.className = 'qs-item-meta';
        meta.textContent = 'تشغيل مباشر';
        btn.appendChild(label);
        btn.appendChild(meta);
        btn.addEventListener('click', function () {
          closeModal();
          if (st.external && window.QuranRadioAPI && window.QuranRadioAPI.playExternal) {
            window.QuranRadioAPI.playExternal(st);
          } else if (window.QuranRadioAPI && window.QuranRadioAPI.playById) {
            window.QuranRadioAPI.playById(st.id);
          }
        });
        l1.appendChild(btn);
      });
      g1.appendChild(l1);
      frag.appendChild(g1);
    }

    if (matchedSurahs.length) {
      var g2 = document.createElement('div');
      var t2 = document.createElement('div');
      t2.className = 'qs-group-title';
      t2.textContent = 'سور القرآن الكريم (التلاوات)';
      g2.appendChild(t2);
      var l2 = document.createElement('div');
      l2.className = 'qs-list';
      matchedSurahs.forEach(function (su) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'qs-item';
        var label = document.createElement('span');
        label.textContent = toArNum(su.num) + '. سورة ' + su.name;
        var meta = document.createElement('span');
        meta.className = 'qs-item-meta';
        meta.textContent = 'انتقال للتلاوات';
        btn.appendChild(label);
        btn.appendChild(meta);
        btn.addEventListener('click', function () {
          closeModal();
          var rc = document.getElementById('reciteCard');
          if (rc) rc.scrollIntoView({ behavior: 'smooth', block: 'start' });
          var sr = document.getElementById('rcSurahSearch');
          if (sr && !sr.closest('.hidden')) {
            sr.value = su.name;
            sr.dispatchEvent(new Event('input', { bubbles: true }));
          }
        });
        l2.appendChild(btn);
      });
      g2.appendChild(l2);
      frag.appendChild(g2);
    }

    if (!matchedStations.length && !matchedSurahs.length) {
      var empty = document.createElement('div');
      empty.className = 'qs-empty';
      empty.textContent = 'لا توجد نتائج مطابقة لـ «' + rawQ + '»';
      frag.appendChild(empty);
    }

    resultsEl.replaceChildren(frag);
  }

  if (openBtn) openBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeModal();
  });
  input.addEventListener('input', function () {
    renderResults(input.value);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !overlay.classList.contains('hidden')) {
      closeModal();
      return;
    }
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if ((e.key === '/' && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      openModal();
    }
  });
})();
