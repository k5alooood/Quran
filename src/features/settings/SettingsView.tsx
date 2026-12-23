import { useEffect, useState } from 'react';
import {
  Download,
  Monitor,
  Moon,
  PlusSquare,
  Settings,
  Share,
  Smartphone,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { usePwaInstall } from '@/pwa/installHelper';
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

  const { hasPrompt, isInstalled, isIOS, triggerPrompt } = usePwaInstall();

  const [offlineCount, setOfflineCount] = useState(0);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    void listOfflineAudioUrls().then((set) => setOfflineCount(set.size));
  }, []);

  const handleInstallClick = async () => {
    if (isInstalled) return;
    if (hasPrompt) {
      const accepted = await triggerPrompt();
      if (accepted) return;
    }
    setShowInstallGuide(true);
  };

  const handleReset = () => {
    setConfirmResetOpen(true);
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

        <div className="space-y-1.5 p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-[var(--color-text-primary)]">
              تنبيه التكبير عند دخول الوقت
            </span>
            <button
              type="button"
              onClick={togglePrayerBell}
              aria-pressed={prayerBellEnabled}
              className={`touch-target px-4 py-1.5 rounded-full border text-sm font-bold ${
                prayerBellEnabled
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                  : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-separator)]'
              }`}
            >
              {prayerBellEnabled ? 'مفعّل' : 'متوقف'}
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">
            يعمل التنبيه أثناء فتح التطبيق فقط ولا يضمن التشغيل في وضع السكون.
          </p>
        </div>
      </div>

      {/* PWA Install inside Settings (iPhone/iOS & Android/Desktop) */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--color-separator)]">
        <div className="text-sm font-bold text-[var(--color-text-primary)]">تثبيت التطبيق</div>
        <button
          type="button"
          onClick={() => void handleInstallClick()}
          disabled={isInstalled}
          className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-start hover:border-[var(--color-primary)] transition-colors disabled:opacity-60"
        >
          <span className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
            <span className="text-sm font-bold text-[var(--color-text-primary)]">
              {isInstalled ? 'التطبيق مثبّت بالفعل' : 'تثبيت القرآن الكريم مباشر على جهازك'}
            </span>
          </span>
          {!isInstalled && (
            <span className="px-3 py-1 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold shrink-0">
              تثبيت
            </span>
          )}
        </button>

        {showInstallGuide && (
          <div
            className="p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-primary)]/40 space-y-2.5"
            role="region"
            aria-label="تعليمات التثبيت"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--color-primary)]">
                {isIOS ? 'طريقة التثبيت على الآيفون والآيباد (Safari)' : 'طريقة التثبيت من المتصفح'}
              </span>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                aria-label="إغلاق التعليمات"
                className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {isIOS ? (
              <ol className="text-xs text-[var(--color-text-secondary)] space-y-2 list-decimal list-inside leading-relaxed">
                <li className="flex items-center gap-1.5">
                  <Share className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                  <span>اضغط على أيقونة المشاركة (Share) في أسفل متصفح Safari.</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <PlusSquare className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                  <span>
                    اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen) ثم اضغط «إضافة».
                  </span>
                </li>
              </ol>
            ) : (
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                من قائمة المتصفح (⋮) اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية» للوصول
                السريع والعمل دون اتصال.
              </p>
            )}
          </div>
        )}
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

      {/* Privacy Disclosure */}
      <div className="space-y-1.5 pt-2 border-t border-[var(--color-separator)]">
        <div className="text-sm font-bold text-[var(--color-text-primary)]">الخصوصية والبيانات</div>
        <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-relaxed p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
          تُحفظ المفضلة والأذكار والتفضيلات محليًا على جهازك فقط دون إعلانات أو تتبع. عند عدم اختيار
          مدينة يدويًا يُستخدم عنوان IP بشكل تقريبي لتقدير موقعك لمواقيت الصلاة، ولا يُطلب GPS إلا عند
          الضغط على زر تحديث الموقع.
        </p>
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

      {/* Signature & Separate Subtle Version (Settings only, original Cairo font) */}
      <footer className="pt-4 border-t border-[var(--color-separator)] flex flex-col items-center gap-2">
        <a
          href="https://www.linkedin.com/in/k5aloood"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="خالد سامح على لينكدإن"
          className="group touch-target inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-dim)]/60 transition-colors"
        >
          <span
            className="w-6 h-6 rounded-md bg-[var(--color-primary-dim)] border border-[var(--color-border)] group-hover:border-[var(--color-primary)] flex items-center justify-center text-[var(--color-primary)] transition-colors"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
          </span>
          <span className="text-sm font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors leading-none">
            خالد سامح
          </span>
        </a>
        <span className="text-xs font-normal text-[var(--color-text-muted)] tabular-nums" dir="ltr">
          7.2.1
        </span>
      </footer>

      <ConfirmDialog
        open={confirmResetOpen}
        title="إعادة تعيين بيانات التطبيق"
        message="سيتم مسح المفضلة، الموقع المحفوظ، مواقيت الصلاة المخزنة، عداد السبحة، تقدّم الأذكار، التفضيلات، وجميع التلاوات المحفوظة بدون إنترنت على هذا الجهاز. هل تريد المتابعة؟"
        confirmLabel="نعم، مسح الكل"
        cancelLabel="إلغاء"
        variant="danger"
        onConfirm={() => {
          setConfirmResetOpen(false);
          void resetAllUserData();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </section>
  );
}
