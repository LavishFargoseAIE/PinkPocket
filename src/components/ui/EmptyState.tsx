import React from 'react';

interface EmptyStateProps {
  emoji: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ emoji, title, description, action }: EmptyStateProps) {
  return (
    <div className="surface-card flex flex-col items-center justify-center rounded-[28px] px-6 py-12 text-center">
      <div
        className="mb-4 flex h-16 w-16 items-center justify-center rounded-[22px] bg-pocket-50 text-3xl dark:bg-pocket-900/30"
        aria-hidden="true"
      >
        {emoji}
      </div>
      <h3 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1.5 max-w-[260px] text-sm leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
