import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary caught an error:', error, info.componentStack);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false });
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-dvh flex items-center justify-center p-6 bg-[var(--color-bg)] text-[var(--color-text-primary)]"
          role="alert"
        >
          <div className="surface-card max-w-md w-full p-6 text-center space-y-4">
            <h1 className="font-display font-bold text-xl text-[var(--color-primary)]">
              حدث خطأ غير متوقع في عرض الصفحة
            </h1>
            <p className="text-sm text-[var(--color-text-secondary)]">
              قد يكون السبب انقطاعًا مؤقتًا أثناء تحميل أحد أجزاء التطبيق. أعد تحميل الصفحة للمتابعة.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="touch-target px-5 py-2.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold text-sm inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>إعادة تحميل التطبيق</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
