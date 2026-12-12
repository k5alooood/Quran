import { useEffect, useState } from 'react';
import { Download, Monitor, Moon, Settings, Sun, Trash2 } from 'lucide-react';
import { listOfflineAudioUrls } from '@/services/recitationService';
import { useAppStore } from '@/stores/useAppStore';
import { toArabicDigits } from '@/utils/arabic';

export function SettingsView() {
  const theme = useAppStore((s) => s.theme);
  const themeMode = useAppStore((s) => s.themeMode);
  const setTheme = useAppStore((s) => s.setTheme);
  const setThemeModeSystem = useAppStore((s) => s.setThemeModeSystem);
  const madhab = useAppStore((s) => s.madhab);
  const setMadhab = useAppStore((s) => s.setMadhab);
  const prayerBellEnabled = useAppStore((s) => s.prayerBellEnabled);
  const togglePrayerBell = useAppStore((s) => s.togglePrayerBell);
  const resetAllUserData = useAppStore((s) => s.resetAllUserData);

  const [offlineCount, setOfflineCount] = useState(0);

  useEffect(() => {
    void listOfflineAudioUrls().then((set) => setOfflineCount(set.size));
  }, []);

  const handleReset = () => {
    if (
      window.confirm(
        'سيتم مسح المفضلة، عداد السبحة، تقدّم الأذكار، والتفضيلات المحفوظة على هذا الجهاز. متابعة؟',
      )
    ) {
      resetAllUserData();
    }
  };

  return (
    <section className="surface-card p-4 sm:p-6 space-y-5" aria-label="الإعدادات">
      <h1 className="font-display font-bold text-xl text-[var(--color-primary)] flex items-center gap-2">
        <Settings className="w-5 h-5" />
        <span>الإعدادات</span>
      </h1>

      {/* Theme Mode */}
      <div className="space-y-2">
        <div className="text-sm font-bold text-[var(--color-text-primary)]">المظهر</div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="اختيار المظهر">
          <button
            type="button"
            onClick={setThemeModeSystem}
            aria-pressed={themeMode === 'system'}
            className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-bold transition-colors ${
              themeMode === 'system'
                ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'bg-[var(--color-bg-secondary)] border-[var(--color-separator)] text-[var(--color-text-secondary)]'
            }`}
          >
            <Monitor className="w-4 h-4" />
            <span>النظام</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme('light', 'manual')}
            aria-pressed={themeMode === 'manual' && theme === 'light'}
            className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-bold transition-colors ${
              themeMode === 'manual' && theme === 'light'
                ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'bg-[var(--color-bg-secondary)] border-[var(--color-separator)] text-[var(--color-text-secondary)]'
            }`}
          >
            <Sun className="w-4 h-4" />
            <span>فاتح</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark', 'manual')}
            aria-pressed={themeMode === 'manual' && theme === 'dark'}
            className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-bold transition-colors ${
              themeMode === 'manual' && theme === 'dark'
                ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'bg-[var(--color-bg-secondary)] border-[var(--color-separator)] text-[var(--color-text-secondary)]'
            }`}
          >
            <Moon className="w-4 h-4" />
            <span>داكن</span>
          </button>
        </div>
      </div>

      {/* Prayer Settings */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--color-separator)]">
        <div className="text-sm font-bold text-[var(--color-text-primary)]">إعدادات الصلاة</div>
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">
            مذهب صلاة العصر
          </span>
          <button
            type="button"
            onClick={() => setMadhab(madhab === 'shafi' ? 'hanafi' : 'shafi')}
            className="px-4 py-1.5 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)]"
          >
            {madhab === 'hanafi' ? 'الحنفي' : 'الجمهور (الشافعي)'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">
            تنبيه التكبير عند دخول الوقت
          </span>
          <button
            type="button"
            onClick={togglePrayerBell}
            aria-pressed={prayerBellEnabled}
            className={`px-4 py-1.5 rounded-full border text-xs font-bold ${
              prayerBellEnabled
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-separator)]'
            }`}
          >
            {prayerBellEnabled ? 'مفعّل' : 'متوقف'}
          </button>
        </div>
      </div>

      {/* Offline Downloads Info */}
      <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
        <div className="flex items-center gap-2.5">
          <Download className="w-4 h-4 text-[var(--color-primary)]" />
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">
            التلاوات المحفوظة بدون إنترنت
          </span>
        </div>
        <span className="text-xs font-bold text-[var(--color-primary)] tabular-nums">
          {toArabicDigits(offlineCount)} سورة
        </span>
      </div>

      {/* Reset Data */}
      <div className="pt-2 border-t border-[var(--color-separator)]">
        <button
          type="button"
          onClick={handleReset}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[var(--color-error)]/40 bg-[var(--color-error-dim)] text-[var(--color-error)] text-sm font-bold hover:opacity-90 transition-opacity"
        >
          <Trash2 className="w-4 h-4" />
          <span>إعادة تعيين بيانات التطبيق</span>
        </button>
      </div>
    </section>
  );
}
