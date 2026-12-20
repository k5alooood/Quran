import { useEffect, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Monitor,
  Moon,
  PlusSquare,
  Settings,
  Share,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { usePwaInstall } from '@/pwa/installHelper';
import { listOfflineAudioUrls } from '@/services/recitationService';
import { useAppStore } from '@/stores/useAppStore';
import { toArabicDigits } from '@/utils/arabic';
import {
  downloadJsonBackup,
  isValidUserBackup,
  type ExportedUserBackup,
} from '@/utils/userDataBackup';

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
  const exportUserBackup = useAppStore((s) => s.exportUserBackup);
  const importUserBackup = useAppStore((s) => s.importUserBackup);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const showToast = useAppStore((s) => s.showToast);

  const { hasPrompt, isInstalled, isIOS, triggerPrompt } = usePwaInstall();

  const [offlineCount, setOfflineCount] = useState(0);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<ExportedUserBackup | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

      {/* Local Backup Export / Import */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--color-separator)]">
        <div className="text-sm font-bold text-[var(--color-text-primary)]">
          النسخ الاحتياطي المحلي
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              downloadJsonBackup(exportUserBackup());
              showToast('تم تصدير النسخة الاحتياطية بنجاح');
            }}
            className="touch-target flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-primary-dim)]/60 text-xs font-bold text-[var(--color-primary)]"
          >
            <Download className="w-4 h-4" />
            <span>تصدير البيانات</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="touch-target flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[var(--color-separator)] bg-[var(--color-bg-secondary)] text-xs font-bold text-[var(--color-text-primary)]"
          >
            <Upload className="w-4 h-4 text-[var(--color-primary)]" />
            <span>استيراد البيانات</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              void file.text().then((txt) => {
                try {
                  const parsed = JSON.parse(txt) as unknown;
                  if (isValidUserBackup(parsed)) {
                    setPendingImport(parsed);
                  } else {
                    showToast('ملف النسخة الاحتياطية غير صالح');
                  }
                } catch {
                  showToast('تعذر قراءة الملف المختار');
                }
              });
            }}
          />
        </div>
      </div>

      {/* Info & Privacy Links */}
      <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--color-separator)]">
        {(
          [
            { id: 'about', label: 'من نحن' },
            { id: 'privacy', label: 'سياسة الخصوصية' },
            { id: 'sources', label: 'مصادر المحتوى' },
            { id: 'faq', label: 'الأسئلة الشائعة' },
            { id: 'contact', label: 'تواصل معنا' },
          ] as const
        ).map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => setActiveTab(link.id)}
            className="px-3 py-1.5 rounded-full border border-[var(--color-separator)] text-xs font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          >
            {link.label}
          </button>
        ))}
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

      {/* Electronic Signature / Developer Credit */}
      <footer className="pt-3 border-t border-[var(--color-separator)] text-center text-xs text-[var(--color-text-muted)] space-y-1">
        <p className="flex items-center justify-center gap-1.5 flex-wrap">
          <span>تم التطوير بواسطة</span>
          <a
            href="https://www.linkedin.com/in/k5aloood"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="خالد سامح على LinkedIn"
            className="inline-flex items-center gap-1 font-bold text-[var(--color-primary)] hover:underline"
          >
            <span>خالد سامح</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <span>·</span>
          <span dir="ltr">v8.0.0</span>
        </p>
      </footer>

      <ConfirmDialog
        open={pendingImport !== null}
        title="استيراد نسخة احتياطية"
        message="هل تريد استبدال بياناتك الحالية بالنسخة المستوردة؟ (اختر إلغاء للاحتفاظ ببياناتك الحالية)."
        confirmLabel="نعم، استعادة البيانات"
        cancelLabel="إلغاء"
        onConfirm={() => {
          if (pendingImport) {
            importUserBackup(pendingImport, 'replace');
          }
          setPendingImport(null);
        }}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        title="إعادة تعيين بيانات التطبيق"
        message="سيتم مسح المفضلة، عداد السبحة، تقدّم الأذكار، والتفضيلات المحفوظة على هذا الجهاز. هل تريد المتابعة؟"
        confirmLabel="نعم، مسح البيانات"
        cancelLabel="إلغاء"
        variant="danger"
        onConfirm={() => {
          setConfirmResetOpen(false);
          resetAllUserData();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </section>
  );
}
