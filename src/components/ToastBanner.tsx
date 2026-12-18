import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ToastMessage } from '../hooks/useLifepilot';

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  const Icon =
    toast.type === 'error' ? XCircle : toast.type === 'info' ? Info : CheckCircle2;
  const accent =
    toast.type === 'error'
      ? 'text-rose-500 dark:text-rose-400'
      : toast.type === 'info'
        ? 'text-blue-500 dark:text-blue-400'
        : 'text-emerald-500 dark:text-emerald-400';

  return (
    <div
      className="fixed bottom-20 right-4 z-50 md:bottom-6 md:right-6 max-w-sm"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3 rounded-xl lp-surface px-4 py-3 shadow-lg">
        <Icon className={`h-4 w-4 shrink-0 ${accent}`} />
        <p className="text-sm font-medium text-[var(--lp-text)]">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 rounded p-1 text-[var(--lp-text-muted)] hover:text-[var(--lp-text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
