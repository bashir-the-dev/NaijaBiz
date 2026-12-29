import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ToastStack() {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
          ) : toast.tone === 'warning' || toast.tone === 'error' ? (
            <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-primary shrink-0" />
          );

        const surfaceClass =
          toast.tone === 'error'
            ? 'bg-error-container text-on-error-container border-error/30'
            : toast.tone === 'warning'
              ? 'bg-warning-container text-on-warning-container border-warning/30'
              : 'bg-surface text-on-surface border-outline-variant';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium shadow-md transition-all ${surfaceClass}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {icon}
              <span className="truncate">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-on-surface-variant hover:text-on-surface shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
