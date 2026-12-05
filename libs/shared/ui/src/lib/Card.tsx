import type { ReactNode } from 'react';

export interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Card({ title, children, className = '' }: CardProps) {
  return (
    <section
      className={`rounded-xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg ${className}`}
    >
      {title ? <h2 className="mb-3 text-lg font-semibold text-white">{title}</h2> : null}
      {children}
    </section>
  );
}
