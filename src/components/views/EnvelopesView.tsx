import { Pencil, Plus, Send, Trash2 } from 'lucide-react';
import { ENVELOPE_TONES, inferToneForIcon } from '../../constants/envelopes';
import { EnvelopeMetrics } from '../../types';
import { formatINR } from '../../utils/currency';
import { EmptyState } from '../ui/EmptyState';
import { ProgressBar } from '../ui/ProgressBar';

interface EnvelopesViewProps {
  envelopeMetrics: EnvelopeMetrics[];
  totalWeeklyBudget: number;
  weeklyBudgetTarget?: number;
  unallocatedBudget?: number;
  onCreate: () => void;
  onEdit: (envelopeId: string) => void;
  onDelete: (envelopeId: string) => void;
  onSpend: (envelopeId: string) => void;
  onOpenDetail: (envelopeId: string) => void;
  onEditWeeklyBudget: () => void;
}

export function EnvelopesView({
  envelopeMetrics,
  totalWeeklyBudget,
  weeklyBudgetTarget,
  unallocatedBudget,
  onCreate,
  onEdit,
  onDelete,
  onSpend,
  onOpenDetail,
  onEditWeeklyBudget,
}: EnvelopesViewProps) {
  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">
            Manage Budgets
          </p>
          <h1 className="mt-0.5 text-[28px] font-extrabold tracking-tight text-[var(--text-primary)] sm:text-[32px]">
            Envelopes
          </h1>
          {envelopeMetrics.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--text-secondary)]">
              <span>
                <span className="tabular-nums font-bold text-[var(--text-primary)]">
                  {formatINR(totalWeeklyBudget)}
                </span>{' '}
                {weeklyBudgetTarget !== undefined
                  ? `of ${formatINR(weeklyBudgetTarget)} weekly budget`
                  : 'allocated per week'}
              </span>
              <button
                type="button"
                onClick={onEditWeeklyBudget}
                className="inline-flex items-center gap-1 rounded-full bg-pocket-50 px-2.5 py-0.5 text-xs font-bold text-pocket-700 transition-colors hover:bg-pocket-100 dark:bg-pocket-900/35 dark:text-pocket-300"
              >
                <Pencil className="h-3 w-3" />
                Edit budget
              </button>
              {unallocatedBudget !== undefined && unallocatedBudget !== 0 && (
                <span
                  className={`tabular-nums text-xs font-semibold ${
                    unallocatedBudget > 0
                      ? 'text-sky-700 dark:text-sky-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {unallocatedBudget > 0
                    ? `(${formatINR(unallocatedBudget)} unallocated)`
                    : `(${formatINR(Math.abs(unallocatedBudget))} over target)`}
                </span>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onCreate}
          className="mt-1 inline-flex h-11 shrink-0 items-center gap-1.5 rounded-2xl bg-pocket-500 px-4 text-sm font-bold text-white shadow-sm transition-all hover:bg-pocket-600 active:scale-95"
        >
          <Plus className="h-4.5 w-4.5" strokeWidth={2.5} />
          <span>New</span>
        </button>
      </header>

      {envelopeMetrics.length === 0 ? (
        <EmptyState
          emoji="📬"
          title="Your money needs a home."
          description="Create your first envelope and assign a weekly spending amount."
          action={
            <button
              type="button"
              onClick={onCreate}
              className="inline-flex h-12 items-center gap-1.5 rounded-2xl bg-pocket-500 px-6 text-sm font-bold text-white shadow-sm hover:bg-pocket-600 active:scale-[0.98]"
            >
              <Plus className="h-4.5 w-4.5" strokeWidth={2.5} />
              Create Envelope
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {envelopeMetrics.map((m) => {
            const { envelope, remaining, effectiveBudget, spentThisWeek, percentSpent, status } = m;
            const tone = ENVELOPE_TONES[envelope.tone ?? inferToneForIcon(envelope.icon)];
            const isEmpty = status === 'empty';

            return (
              <article
                key={envelope.id}
                className={`surface-card rounded-[24px] p-4 sm:p-5 ${tone.borderTint}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(envelope.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xl ${tone.iconBg}`}
                      aria-hidden="true"
                    >
                      {envelope.icon}
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-[15px] font-bold text-[var(--text-primary)]">
                        {envelope.name}
                      </h2>
                      <p className="tabular-nums text-xs font-medium text-[var(--text-secondary)]">
                        {formatINR(envelope.weeklyBudget)}/week
                        {m.carryOverAmount > 0 && (
                          <span className="ml-1 text-emerald-600 dark:text-emerald-400">
                            · +{formatINR(m.carryOverAmount)}
                          </span>
                        )}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      disabled={isEmpty}
                      onClick={() => onSpend(envelope.id)}
                      aria-label={`Spend from ${envelope.name}`}
                      className={`inline-flex h-8.5 items-center gap-1 rounded-xl px-2.5 text-xs font-bold transition-colors ${
                        isEmpty
                          ? 'cursor-not-allowed bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
                          : 'bg-pocket-50 text-pocket-700 hover:bg-pocket-100 dark:bg-pocket-900/35 dark:text-pocket-300'
                      }`}
                    >
                      <Send className="h-3 w-3" />
                      Spend
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(envelope.id)}
                      aria-label={`Edit ${envelope.name}`}
                      className="flex h-8.5 w-8.5 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(envelope.id)}
                      aria-label={`Delete ${envelope.name}`}
                      className="flex h-8.5 w-8.5 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <ProgressBar
                    percent={percentSpent}
                    status={status}
                    defaultBarClass={tone.barFill}
                    heightClass="h-2"
                    label={`${envelope.name} weekly progress`}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs">
                  <span className="tabular-nums font-semibold text-[var(--text-secondary)]">
                    {formatINR(spentThisWeek)} spent
                  </span>
                  <span className="tabular-nums font-bold text-[var(--text-primary)]">
                    {isEmpty ? 'Envelope empty' : `${formatINR(remaining)} left of ${formatINR(effectiveBudget)}`}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
