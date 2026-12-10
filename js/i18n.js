/* i18n.js — دعم اللغة الإنجليزية الكاملة مع التبديل الفوري من القائمة المنسدلة (AR <-> EN) */
(function () {
  'use strict';

  var LANG_KEY = 'qr_lang';
  var currentLang = 'ar';
  try {
    if (localStorage.getItem(LANG_KEY) === 'en') currentLang = 'en';
  } catch (_) {}

  var ORIGINAL_TEXT = new WeakMap();
  var ORIGINAL_ATTR = new WeakMap();

  var MAP = [
    ['.logo > span', 'Quran Kareem Live'],
    ['.dnav-brand > span', 'Quran Kareem Live'],
    ['.skip-link', 'Skip to player'],
    ['[data-target="npCard"] > span', 'Home'],
    ['[data-target="stationsCard"] > span', 'Radio'],
    ['[data-target="reciteCard"] > span', 'Recitations'],
    ['[data-target="prayerSection"] > span', 'Prayer'],
    ['[data-target="worshipSection"] > span', 'Azkar & Tasbih'],
    ['[data-target="favCard"] > span', 'Favorites'],
    ['[data-target="settingsCard"] > span', 'Settings'],
    ['#dnavQiblaBtn > span', 'Qibla Direction'],
    ['#focusbtn .ami-txt', 'Focus Mode'],
    ['#sharebtn .ami-txt', 'Share App'],
    ['[role="menuitem"][href="#favCard"] .ami-txt', 'Favorites'],
    ['[role="menuitem"][href="#settingsCard"] .ami-txt', 'Settings'],
    ['.hero-title', 'Quran Kareem Live'],
    ['.hero-sub', 'Live Quran radio, full recitations, and accurate prayer times'],
    ['.hero-primary span, .hero-primary', null],
    ['#npCard .np-sub', 'Live Stream · 24/7'],
    ['#stationsCard .sec-title', 'Radio Stations'],
    ['#reciteCard .sec-title', 'Recitations'],
    ['#favCard .sec-title', 'Favorites'],
    ['#settingsCard .sec-title', 'Settings'],
    ['#tbCard .tb-title', 'Digital Tasbih'],
    ['#azCard .az-title', 'Azkar'],
    ['#detMorning > summary', 'Morning Azkar'],
    ['#detEvening > summary', 'Evening Azkar'],
    ['#stgInstallBtn .stg-row-txt', 'Install App on Device'],
    ['[href="#prayerSection"] .stg-row-txt', 'Prayer Times & Madhab'],
    ['#stgResetBtn .stg-row-txt', 'Reset App Data'],
    ['.stg-theme-btn[data-mode="system"] span', 'System'],
    ['.stg-theme-btn[data-mode="light"] span', 'Light'],
    ['.stg-theme-btn[data-mode="dark"] span', 'Dark'],
    ['.ftit', 'Quran Kareem Live'],
    ['.sptxt', 'Connecting...'],
    ['#emsg', 'Connection failed'],
    ['#rbtn', 'Retry']
  ];

  var ATTRS = [
    ['#stSearch', 'placeholder', 'Search station or reciter...'],
    ['#rcReciterSearch', 'placeholder', 'Search reciter...'],
    ['#rcSurahSearch', 'placeholder', 'Search surah...'],
    ['#qsInput', 'placeholder', 'Search radio station or Quran surah...'],
    ['#quickSearchBtn', 'aria-label', 'Quick search for stations and Quran'],
    ['#menuBtn', 'aria-label', 'Menu']
  ];

  function setTextNodeKeepChildren(el, enText) {
    if (!el || enText == null) return;
    if (!ORIGINAL_TEXT.has(el)) {
      var textOnly = '';
      for (var i = 0; i < el.childNodes.length; i++) {
        if (el.childNodes[i].nodeType === 3 && el.childNodes[i].textContent.trim()) {
          textOnly = el.childNodes[i].textContent;
          break;
        }
      }
      ORIGINAL_TEXT.set(el, textOnly || el.textContent);
    }
    var target = currentLang === 'en' ? enText : ORIGINAL_TEXT.get(el);
    if (!target) return;
    var updated = false;
    for (var j = 0; j < el.childNodes.length; j++) {
      if (el.childNodes[j].nodeType === 3 && el.childNodes[j].textContent.trim()) {
        el.childNodes[j].textContent = ' ' + target + ' ';
        updated = true;
        break;
      }
    }
    if (!updated && !el.children.length) el.textContent = target;
  }

  function applyDom() {
    var html = document.documentElement;
    html.setAttribute('lang', currentLang);
    html.setAttribute('dir', currentLang === 'en' ? 'ltr' : 'rtl');

    MAP.forEach(function (pair) {
      if (!pair[1]) return;
      document.querySelectorAll(pair[0]).forEach(function (el) {
        setTextNodeKeepChildren(el, pair[1]);
      });
    });

    ATTRS.forEach(function (item) {
      var el = document.querySelector(item[0]);
      if (!el) return;
      if (!ORIGINAL_ATTR.has(el)) ORIGINAL_ATTR.set(el, {});
      var saved = ORIGINAL_ATTR.get(el);
      if (!(item[1] in saved)) saved[item[1]] = el.getAttribute(item[1]) || '';
      el.setAttribute(item[1], currentLang === 'en' ? item[2] : saved[item[1]]);
    });

    /* Group labels in desktop sidebar & settings */
    var dnavGroups = document.querySelectorAll('.dnav-group-label');
    var enGroups = ['Listen', 'Worship', 'Me'];
    dnavGroups.forEach(function (el, idx) {
      if (!ORIGINAL_TEXT.has(el)) ORIGINAL_TEXT.set(el, el.textContent);
      el.textContent = currentLang === 'en' ? (enGroups[idx] || el.textContent) : ORIGINAL_TEXT.get(el);
    });

    var stgTitles = document.querySelectorAll('#settingsCard .stg-group-title');
    var enStg = ['Appearance', 'App', 'Data', 'About'];
    stgTitles.forEach(function (el, idx) {
      if (!ORIGINAL_TEXT.has(el)) ORIGINAL_TEXT.set(el, el.textContent);
      el.textContent = currentLang === 'en' ? (enStg[idx] || el.textContent) : ORIGINAL_TEXT.get(el);
    });

    var langLbl = document.getElementById('langBtnLabel');
    if (langLbl) langLbl.textContent = currentLang === 'en' ? 'العربية' : 'English';

    document.title = currentLang === 'en'
      ? 'Quran Kareem Live — Live Quran Radio, Recitations & Prayer Times'
      : 'القرآن الكريم مباشر — إذاعات القرآن بث حي، التلاوات، مواقيت الصلاة والأذكار';

    document.dispatchEvent(new CustomEvent('qr:langchange', { detail: { lang: currentLang } }));
  }

  function setLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'ar';
    try { localStorage.setItem(LANG_KEY, currentLang); } catch (_) {}
    applyDom();
  }

  function toggle() {
    setLang(currentLang === 'en' ? 'ar' : 'en');
  }

  function init() {
    var btn = document.getElementById('langBtn');
    if (btn) btn.addEventListener('click', toggle);
    if (currentLang === 'en') applyDom();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.QuranI18n = {
    getLang: function () { return currentLang; },
    setLang: setLang,
    toggle: toggle,
    t: function (ar, en) { return currentLang === 'en' ? en : ar; }
  };
})();
