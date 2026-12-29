import React from 'react';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';

export const INPUT_CLASS =
  'w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors duration-150';

export const COMPACT_INPUT_CLASS =
  'w-full rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors duration-150';

export const SELECT_CLASS =
  'rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors duration-150';

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
      <div className="min-w-0">
        <h2 className="text-2xl lg:text-[28px] font-bold tracking-tight text-on-surface leading-tight">
          {title}
        </h2>
        <p className="text-sm text-on-surface-variant mt-1">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

type KpiTone = 'default' | 'primary' | 'warning' | 'error';

export function KpiCard({
  label,
  value,
  meta,
  icon,
  tone = 'default',
  onClick,
}: {
  label: string;
  value: React.ReactNode;
  meta?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: KpiTone;
  onClick?: () => void;
}) {
  const toneClasses: Record<KpiTone, string> = {
    default: 'bg-surface border-outline-variant text-on-surface',
    primary: 'bg-primary-container/85 border-primary/35 text-on-primary-container',
    warning: 'bg-warning-container/70 border-warning/35 text-on-warning-container',
    error: 'bg-error-container/70 border-error/30 text-on-error-container',
  };

  const iconContainerClasses: Record<KpiTone, string> = {
    default: 'bg-surface-container text-on-surface-variant',
    primary: 'bg-surface text-primary border border-primary/20',
    warning: 'bg-surface/80 text-on-warning-container border border-warning/25',
    error: 'bg-surface/80 text-on-error-container border border-error/25',
  };

  const labelTone: Record<KpiTone, string> = {
    default: 'text-on-surface-variant',
    primary: 'text-on-primary-container',
    warning: 'text-on-warning-container',
    error: 'text-on-error-container',
  };

  const interactiveClass = onClick
    ? 'text-left hover:border-primary/60 hover:shadow-[0_4px_14px_rgba(8,116,67,0.08)] active:scale-[0.99] transition-all duration-150 cursor-pointer'
    : 'transition-shadow duration-150';

  const content = (
    <>
      <div className="flex items-start justify-between gap-2.5">
        <span className={`text-xs font-medium leading-snug ${labelTone[tone]}`}>{label}</span>
        {icon && (
          <span
            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${iconContainerClasses[tone]}`}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>
      <p className="text-[22px] lg:text-2xl font-bold tracking-tight tabular-nums leading-tight mt-0.5">
        {value}
      </p>
      {meta && <div className="text-xs leading-snug mt-0.5">{meta}</div>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`border rounded-xl p-4 shadow-[0_1px_2px_rgba(19,32,26,0.04)] flex flex-col justify-between gap-1.5 ${toneClasses[tone]} ${interactiveClass}`}
      >
        {content}
      </button>
    );
  }

  return (
    <article
      className={`border rounded-xl p-4 shadow-[0_1px_2px_rgba(19,32,26,0.04)] flex flex-col justify-between gap-1.5 ${toneClasses[tone]} ${interactiveClass}`}
    >
      {content}
    </article>
  );
}

type SemanticTone = 'success' | 'warning' | 'error' | 'info' | 'muted';

export function StatusLabel({
  tone,
  label,
}: {
  tone: SemanticTone;
  label: string;
}) {
  const styles: Record<SemanticTone, string> = {
    success: 'text-on-success-container',
    warning: 'text-on-warning-container',
    error: 'text-on-error-container',
    info: 'text-on-primary-container',
    muted: 'text-on-surface-variant',
  };

  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? Clock
        : tone === 'error'
          ? XCircle
          : AlertCircle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${styles[tone]}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
