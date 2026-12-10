/* boot.js — v5.8: يحلّ محل كل ما كان مضمّنًا في <head> (سكربت الثيم، onload الخط، onerror لـ adhan)
   كي تعمل سياسة CSP بـ script-src 'self' بلا 'unsafe-inline'. يُحمَّل متزامنًا أول <head> وهو صغير جدًا
   (لتفادي وميض الثيم الخاطئ قبل أول رسم). */
(function(){
  /* (1) الثيم واللغة المحفوظان قبل أول رسم */
  try {
    var lang = localStorage.getItem('qr_lang');
    if (lang === 'en') {
      document.documentElement.setAttribute('lang', 'en');
      document.documentElement.setAttribute('dir', 'ltr');
    }
    var mode = localStorage.getItem('qr_theme_mode');
    var saved = localStorage.getItem('qr_theme');
    var manual = (mode === 'manual') || (mode !== 'system' && saved);
    var theme = manual && (saved === 'light' || saved === 'dark')
      ? saved
      : (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.setAttribute('data-theme', theme);
  } catch (_) {}

  /* (2) فشل تحميل vendor/adhan: أحداث error لا تطفو، فنلتقطها في مرحلة الـcapture على window */
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'SCRIPT' && /adhan/.test(t.src || '')) window.__adhanLoadFailed = true;
  }, true);

  /* (3) الخط غير الحاجب للرسم: الرابط يبدأ media="print" ثم يُحوَّل إلى all عند اكتمال تحميله.
     حدث load للروابط لا يطفو أيضًا، فنستمع له بالـcapture؛ وعند load للنافذة شبكة أمان إن فاتنا الحدث */
  document.addEventListener('load', function (e) {
    var t = e.target;
    if (t && t.tagName === 'LINK' && t.hasAttribute('data-async-font')) t.media = 'all';
  }, true);
  window.addEventListener('load', function () {
    var l = document.querySelectorAll('link[data-async-font]');
    for (var i = 0; i < l.length; i++) l[i].media = 'all';
  });
})();
