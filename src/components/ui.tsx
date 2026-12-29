import React from 'react';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';

export const INPUT_CLASS =
  'w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors';

export const COMPACT_INPUT_CLASS =
  'w-full rounded-lg border border-outline-variant bg-surface px-3 py-1.5 text-xs text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors';

export const SELECT_CLASS =
  'rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors';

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
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-2xl lg:text-[28px] font-bold tracking-tight text-on-surface">
          {title}
        </h2>
        <p className="text-sm text-on-surface-variant mt-0.5">{subtitle}</p>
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
    primary: 'bg-primary-container border-primary/40 text-on-primary-container',
    warning: 'bg-warning-container border-warning/30 text-on-warning-container',
    error: 'bg-error-container border-error/30 text-on-error-container',
  };

  const labelTone: Record<KpiTone, string> = {
    default: 'text-on-surface-variant',
    primary: 'text-on-primary-container',
    warning: 'text-on-warning-container',
    error: 'text-on-error-container',
  };

  const interactiveClass = onClick
    ? 'text-left hover:border-primary/60 transition-colors cursor-pointer'
    : '';

  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-medium ${labelTone[tone]}`}>{label}</span>
        {icon}
      </div>
      <p className="text-xl lg:text-2xl font-bold tabular-nums">{value}</p>
      {meta && <div className="text-xs">{meta}</div>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`border rounded-xl p-4 shadow-sm flex flex-col justify-between gap-1.5 ${toneClasses[tone]} ${interactiveClass}`}
      >
        {content}
      </button>
    );
  }

  return (
    <article
      className={`border rounded-xl p-4 shadow-sm flex flex-col justify-between gap-1.5 ${toneClasses[tone]}`}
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
