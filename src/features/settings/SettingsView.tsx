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
import { APP_VERSION } from '@/data/constants';
import { usePwaInstall } from '@/pwa/installHelper';
import { runtimeEnv } from '@/lib/env';
import {
  clearLocationDataAndConsent,
  getLocationConsent,
  setLocationConsent,
} from '@/services/locationService';
import {
  getPushStatusReport,
  subscribeToAdhanPush,
  unsubscribeFromAdhanPush,
} from '@/services/pushService';
import { listOfflineAudioUrls } from '@/services/recitationService';
import {
  getTelemetryConsent,
  isDntOrGpcEnabled,
  setTelemetryConsent,
} from '@/services/telemetryService';
import { useAppStore } from '@/stores/useAppStore';
import { toArabicDigits } from '@/utils/arabic';
import {
  downloadJsonBackup,
  parseAndMigrateUserBackupText,
  type ExportedUserBackup,
} from '@/utils/userDataBackup';

export function SettingsView() {
  const theme = useAppStore((s) => s.theme);
  const themeMode = useAppStore((s) => s.themeMode);
  const setTheme = useAppStore((s) => s.setTheme);
  const setThemeModeSystem = useAppStore((s) => s.setThemeModeSystem);
  const amoledMode = useAppStore((s) => s.amoledMode);
  const toggleAmoledMode = useAppStore((s) => s.toggleAmoledMode);
  const dataSaverEnabled = useAppStore((s) => s.dataSaverEnabled);
  const toggleDataSaver = useAppStore((s) => s.toggleDataSaver);
  const madhab = useAppStore((s) => s.madhab);
  const setMadhab = useAppStore((s) => s.setMadhab);
  const prayerBellEnabled = useAppStore((s) => s.prayerBellEnabled);
  const togglePrayerBell = useAppStore((s) => s.togglePrayerBell);
  const resetPreferencesOnly = useAppStore((s) => s.resetPreferencesOnly);
  const resetAllUserData = useAppStore((s) => s.resetAllUserData);
  const exportUserBackup = useAppStore((s) => s.exportUserBackup);
  const importUserBackup = useAppStore((s) => s.importUserBackup);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const showToast = useAppStore((s) => s.showToast);

  const { hasPrompt, isInstalled, isIOS, triggerPrompt } = usePwaInstall();

  const [offlineCount, setOfflineCount] = useState(0);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [confirmPrefsResetOpen, setConfirmPrefsResetOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    backup: ExportedUserBackup;
    migratedFromV8: boolean;
  } | null>(null);
  const [locConsent, setLocConsent] = useState(() => getLocationConsent());
  const [pushStatus, setPushStatus] = useState(() => getPushStatusReport());
  const [pushBusy, setPushBusy] = useState(false);
  const [telemetryConsent, setTelemetryConsentState] = useState(() => getTelemetryConsent());
  const dntActive = isDntOrGpcEnabled();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void listOfflineAudioUrls().then((set) => setOfflineCount(set.size));
    const recheckPush = () => setPushStatus(getPushStatusReport());
    document.addEventListener('visibilitychange', recheckPush);
    return () => document.removeEventListener('visibilitychange', recheckPush);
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

        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
          <div className="space-y-0.5">
            <span className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] block">
              وضع AMOLED الأسود الخالص (اختياري)
            </span>
            <span className="text-[11px] text-[var(--color-text-muted)] block">
              خلفية سوداء كاملة مع الوضع الداكن للحفاظ على بطارية شاشات OLED.
            </span>
          </div>
          <button
            type="button"
            onClick={toggleAmoledMode}
            aria-pressed={amoledMode}
            className={`px-3.5 py-1.5 rounded-full border text-xs font-bold shrink-0 ${
              amoledMode
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-separator)]'
            }`}
          >
            {amoledMode ? 'مفعّل' : 'متوقف'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
          <div className="space-y-0.5">
            <span className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] block">
              وضع توفير البيانات
            </span>
            <span className="text-[11px] text-[var(--color-text-muted)] block">
              يقلّل الجلب الاستباقي للصفحات ويطلب تأكيدًا قبل التنزيلات الكبيرة.
            </span>
          </div>
          <button
            type="button"
            onClick={toggleDataSaver}
            aria-pressed={dataSaverEnabled}
            className={`px-3.5 py-1.5 rounded-full border text-xs font-bold shrink-0 ${
              dataSaverEnabled
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-separator)]'
            }`}
          >
            {dataSaverEnabled ? 'مفعّل' : 'متوقف'}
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

        {/* Future Web Push Adhan Notifications (separate from in-app audio bell) */}
        <div className="p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] space-y-2">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="space-y-0.5 min-w-0">
              <span className="text-sm font-semibold text-[var(--color-text-primary)] block">
                إشعارات الأذان عبر الخادم (Web Push)
              </span>
              <span className="text-[11px] text-[var(--color-text-muted)] block">
                {pushStatus.messageAr}
              </span>
            </div>
            {runtimeEnv.pushEnabled && pushStatus.state === 'subscribed' ? (
              <button
                type="button"
                disabled={pushBusy}
                onClick={() => {
                  setPushBusy(true);
                  void unsubscribeFromAdhanPush()
                    .then(setPushStatus)
                    .finally(() => setPushBusy(false));
                }}
                className="px-3.5 py-1.5 rounded-full border border-[var(--color-error)]/40 text-xs font-bold text-[var(--color-error)]"
              >
                إيقاف الإشعارات
              </button>
            ) : runtimeEnv.pushEnabled && pushStatus.state === 'ready' ? (
              <button
                type="button"
                disabled={pushBusy}
                onClick={() => {
                  setPushBusy(true);
                  const loc = useAppStore.getState().location;
                  void subscribeToAdhanPush({
                    timezone: loc?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
                    ...(loc?.city ? { city: loc.city } : {}),
                    madhab,
                    ...(loc ? { approxLat: loc.lat, approxLon: loc.lon } : {}),
                    exactCoordsConsent: false,
                  })
                    .then(setPushStatus)
                    .finally(() => setPushBusy(false));
                }}
                className="px-3.5 py-1.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold"
              >
                تفعيل إشعارات الأذان
              </button>
            ) : (
              <span className="px-3 py-1 rounded-full bg-[var(--color-surface)] border border-[var(--color-separator)] text-[11px] font-bold text-[var(--color-text-muted)] shrink-0">
                غير متاح حاليًا
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Optional Privacy-First Telemetry & Sync Status */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--color-separator)]">
        <div className="text-sm font-bold text-[var(--color-text-primary)]">
          الخدمات السحابية الاختيارية
        </div>
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
          <div className="space-y-0.5 min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] block">
              مشاركة إحصاءات استخدام مجهولة
            </span>
            <span className="text-[11px] text-[var(--color-text-muted)] block">
              {dntActive
                ? 'تم احترام إشارة عدم التتبع (DNT/GPC) وإيقاف الإرسال تلقائيًا.'
                : runtimeEnv.telemetryEnabled
                  ? 'لا تشمل أي موقع أو نصوص بحث أو ملفات تعريف ارتباط.'
                  : 'غير مفعّل في هذا البناء الثابت — لا تُرسل أي بيانات لخادم خارجي.'}
            </span>
          </div>
          <button
            type="button"
            disabled={dntActive || !runtimeEnv.telemetryEnabled}
            aria-pressed={telemetryConsent && !dntActive}
            onClick={() => {
              const next = !telemetryConsent;
              setTelemetryConsent(next);
              setTelemetryConsentState(next);
            }}
            className="px-3.5 py-1.5 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)] disabled:opacity-50 shrink-0"
          >
            {telemetryConsent && !dntActive ? 'مفعّل' : 'متوقف'}
          </button>
        </div>
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-xs">
          <span className="font-semibold text-[var(--color-text-primary)]">
            المزامنة المشفّرة بين الأجهزة
          </span>
          <span className="text-[var(--color-text-muted)]">
            {runtimeEnv.syncEnabled ? 'جاهز للربط' : 'محلي فقط في هذا البناء'}
          </span>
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

      {/* Privacy & Location Consent Controls */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--color-separator)]">
        <div className="text-sm font-bold text-[var(--color-text-primary)]">
          الخصوصية والموقع الجغرافي
        </div>
        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
          الاختيار اليدوي للمدينة يعمل محليًا بالكامل بدون أي طلبات خارجية. الخيارات التالية معطّلة
          افتراضيًا ويمكنك سحب الموافقة في أي وقت.
        </p>

        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
          <div className="space-y-0.5">
            <span className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] block">
              السماح بتقدير المدينة عبر عنوان IP
            </span>
            <span className="text-[11px] text-[var(--color-text-muted)] block">
              يتصل بخدمة خارجية (ipwho.is / geojs.io / ipapi.co) عند عدم وجود مدينة محفوظة.
            </span>
          </div>
          <button
            type="button"
            aria-pressed={locConsent.allowIpLookup}
            onClick={() => {
              const next = setLocationConsent({ allowIpLookup: !locConsent.allowIpLookup });
              setLocConsent(next);
              showToast(
                next.allowIpLookup
                  ? 'تم تفعيل التقدير عبر IP'
                  : 'تم سحب الموافقة على التقدير عبر IP',
              );
            }}
            className={`px-3.5 py-1.5 rounded-full border text-xs font-bold shrink-0 ${
              locConsent.allowIpLookup
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-separator)]'
            }`}
          >
            {locConsent.allowIpLookup ? 'مسموح' : 'معطّل'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
          <div className="space-y-0.5">
            <span className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] block">
              جلب اسم المدينة العربي بعد GPS (Nominatim)
            </span>
            <span className="text-[11px] text-[var(--color-text-muted)] block">
              يرسل إحداثيات مقرّبة لمنزلتين عشريتين فقط (~١٫١ كم) إلى OpenStreetMap.
            </span>
          </div>
          <button
            type="button"
            aria-pressed={locConsent.allowReverseGeocode}
            onClick={() => {
              const next = setLocationConsent({
                allowReverseGeocode: !locConsent.allowReverseGeocode,
              });
              setLocConsent(next);
              showToast(
                next.allowReverseGeocode
                  ? 'تم تفعيل جلب اسم المدينة عبر Nominatim'
                  : 'تم سحب الموافقة على إرسال الإحداثيات إلى Nominatim',
              );
            }}
            className={`px-3.5 py-1.5 rounded-full border text-xs font-bold shrink-0 ${
              locConsent.allowReverseGeocode
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-separator)]'
            }`}
          >
            {locConsent.allowReverseGeocode ? 'مسموح' : 'معطّل'}
          </button>
        </div>

        {(locConsent.allowIpLookup || locConsent.allowReverseGeocode) && (
          <button
            type="button"
            onClick={() => {
              clearLocationDataAndConsent();
              setLocConsent({ allowIpLookup: false, allowReverseGeocode: false });
              showToast('تم سحب موافقات الموقع وحذف الكاش المحلي للموقع');
            }}
            className="text-xs font-bold text-[var(--color-error)] hover:underline"
          >
            سحب جميع موافقات الموقع ومسح موقعه المحفوظ
          </button>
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
                const res = parseAndMigrateUserBackupText(txt);
                if (res.ok) {
                  setPendingImport({ backup: res.backup, migratedFromV8: res.migratedFromV8 });
                } else {
                  showToast(res.error);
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

      {/* Separated Reset Preferences vs Wipe All Local Data */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--color-separator)]">
        <div className="text-sm font-bold text-[var(--color-text-primary)]">
          إعادة الضبط وحذف البيانات
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setConfirmPrefsResetOpen(true)}
            className="touch-target flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] text-[var(--color-text-primary)] text-xs font-bold hover:border-[var(--color-primary)] transition-colors"
          >
            <span>إعادة ضبط التفضيلات فقط</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="touch-target flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--color-error)]/40 bg-[var(--color-error-dim)] text-[var(--color-error)] text-xs font-bold hover:opacity-90 transition-opacity"
          >
            <Trash2 className="w-4 h-4" />
            <span>حذف جميع بياناتي</span>
          </button>
        </div>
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
          <span dir="ltr">v{APP_VERSION}</span>
        </p>
      </footer>

      {pendingImport && (
        <div
          className="fixed inset-0 z-[var(--z-modal)] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="معاينة استيراد النسخة الاحتياطية"
        >
          <div className="surface-elevated w-full max-w-md p-5 space-y-4">
            <h2 className="font-display font-bold text-lg text-[var(--color-primary)]">
              معاينة النسخة الاحتياطية
            </h2>
            <div className="text-xs text-[var(--color-text-secondary)] space-y-1.5 leading-relaxed">
              {pendingImport.migratedFromV8 && (
                <p className="font-bold text-[var(--color-primary)]">
                  تم اكتشاف نسخة V8 وسيتم ترحيلها تلقائيًا إلى مخطط V9.
                </p>
              )}
              <ul className="grid grid-cols-2 gap-1.5 bg-[var(--color-bg-secondary)] p-3 rounded-xl border border-[var(--color-separator)]">
                <li>المفضلة: {toArabicDigits(pendingImport.backup.favorites.length)}</li>
                <li>العلامات: {toArabicDigits(pendingImport.backup.mushafBookmarks.length)}</li>
                <li>قوائم التشغيل: {toArabicDigits(pendingImport.backup.playlists.length)}</li>
                <li>السجل: {toArabicDigits(pendingImport.backup.history.length)}</li>
              </ul>
              <p>اختر دمج البيانات مع بياناتك الحالية أو استبدالها بالكامل.</p>
            </div>
            <div className="flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="touch-target px-4 rounded-xl border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)]"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  importUserBackup(pendingImport.backup, 'merge');
                  setPendingImport(null);
                }}
                className="touch-target px-4 rounded-xl border border-[var(--color-primary)] bg-[var(--color-primary-dim)] text-xs font-bold text-[var(--color-primary)]"
              >
                دمج مع بياناتي
              </button>
              <button
                type="button"
                onClick={() => {
                  importUserBackup(pendingImport.backup, 'replace');
                  setPendingImport(null);
                }}
                className="touch-target px-4 rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold"
              >
                استبدال الكل
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmPrefsResetOpen}
        title="إعادة ضبط التفضيلات فقط"
        message="سيتم إعادة المظهر، ومستوى الصوت، والمذهب، وحجم خط المصحف إلى القيم الافتراضية فقط. ستبقى المفضلة، والإشارات المرجعية، والتنزيلات، وقوائم التشغيل، والسبحة محفوظة كما هي."
        confirmLabel="إعادة ضبط التفضيلات"
        cancelLabel="إلغاء"
        onConfirm={() => {
          setConfirmPrefsResetOpen(false);
          resetPreferencesOnly();
        }}
        onCancel={() => setConfirmPrefsResetOpen(false)}
      />

      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-[var(--z-modal)] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="حذف جميع بياناتي"
        >
          <div className="surface-elevated w-full max-w-md p-5 space-y-4">
            <h2 className="font-display font-bold text-lg text-[var(--color-error)]">
              حذف جميع بياناتي المحلية
            </h2>
            <div className="text-xs text-[var(--color-text-secondary)] space-y-2 leading-relaxed">
              <p>سيتم إيقاف التشغيل وحذف البيانات المحلية التالية المملوكة للتطبيق فقط:</p>
              <ul className="list-disc list-inside space-y-0.5 bg-[var(--color-bg-secondary)] p-3 rounded-xl border border-[var(--color-separator)]">
                <li>المفضلة وسجل الاستماع وقوائم التشغيل</li>
                <li>موضع القراءة والإشارات المرجعية وخطط الختمة</li>
                <li>عدّاد السبحة وتقدّم الأذكار والإحصاءات المحلية</li>
                <li>التلاوات وصفحات المصحف المحفوظة دون إنترنت (Dexie والكاش المملوك)</li>
                <li>إعدادات وموافقات الموقع والتنبيهات المحلية</li>
              </ul>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                ملاحظة: لا يؤكد هذا الإجراء حذف أي بيانات بعيدة على خادم خارجي. يُنصح بتصدير نسخة
                احتياطية قبل المتابعة.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  downloadJsonBackup(exportUserBackup());
                  showToast('تم تصدير النسخة الاحتياطية قبل الحذف');
                }}
                className="touch-target px-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-primary-dim)]/60 text-xs font-bold text-[var(--color-primary)] inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تصدير أولًا</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="touch-target px-3.5 rounded-xl border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)]"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  void resetAllUserData().then(() => setOfflineCount(0));
                }}
                className="touch-target px-4 rounded-xl bg-[var(--color-error)] text-white text-xs font-bold"
              >
                نعم، احذف جميع بياناتي
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
