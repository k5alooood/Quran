import { Home } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { navigateToUrl } from '@/routing/routeRegistry';

export function NotFoundView() {
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  return (
    <section
      className="surface-card p-8 text-center space-y-4"
      aria-label="الصفحة غير موجودة"
      role="region"
    >
      <div className="font-display font-bold text-5xl text-[var(--color-primary)] tabular-nums">
        ٤٠٤
      </div>
      <h1 className="font-display font-bold text-2xl text-[var(--color-text-primary)]">
        الصفحة المطلوبة غير موجودة
      </h1>
      <p className="text-sm text-[var(--color-text-secondary)] max-w-md mx-auto leading-relaxed">
        يبدو أن هذا الرابط قديم أو غير صحيح. يمكنك العودة إلى الصفحة الرئيسية للوصول إلى الإذاعات
        والمصحف الشريف ومواقيت الصلاة.
      </p>
      <a
        href="/"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          navigateToUrl('/');
          setActiveTab('home');
        }}
        className="touch-target inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-sm font-bold hover:opacity-95"
      >
        <Home className="w-4 h-4" />
        <span>العودة إلى الرئيسية</span>
      </a>
    </section>
  );
}
