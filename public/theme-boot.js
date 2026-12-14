(function () {
  try {
    var mode = localStorage.getItem('qr_theme_mode');
    var saved = localStorage.getItem('qr_theme');
    var v7Raw = localStorage.getItem('qr_v7_prefs');
    if (v7Raw) {
      var v7 = JSON.parse(v7Raw);
      if (v7 && (v7.themeMode === 'manual' || v7.themeMode === 'system')) {
        mode = v7.themeMode;
      }
      if (v7 && (v7.theme === 'light' || v7.theme === 'dark')) {
        saved = v7.theme;
      }
    }
    var manual = mode === 'manual' || (mode !== 'system' && Boolean(saved));
    var theme =
      manual && (saved === 'light' || saved === 'dark')
        ? saved
        : window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.getElementById('themeColorMeta');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#f0f1ee' : '#0e0d0a');
    }
  } catch (_) {}
})();
