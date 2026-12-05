import type { ReactNode } from 'react';

export interface BadgeProps {
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
  children: ReactNode;
}

export function Badge({ tone = 'neutral', children }: BadgeProps) {
  const toneClasses: Record<NonNullable<BadgeProps['tone']>, string> = {
    neutral: 'bg-slate-800 text-slate-200 border-slate-700',
    success: 'bg-emerald-950 text-emerald-300 border-emerald-700/60',
    warning: 'bg-amber-950 text-amber-300 border-amber-700/60',
    danger: 'bg-rose-950 text-rose-300 border-rose-700/60',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}
