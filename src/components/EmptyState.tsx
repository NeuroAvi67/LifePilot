import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="rounded-xl lp-surface px-6 py-12 text-center">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl lp-elevated text-blue-500 dark:text-blue-400">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[var(--lp-text)]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--lp-text-muted)]">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center justify-center rounded-lg lp-gradient-brand px-4 py-2 text-sm font-medium text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
