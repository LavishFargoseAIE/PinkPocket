import { CalendarDays, Pencil, Plus, QrCode, Sparkles, WalletCards } from 'lucide-react';
import { DashboardSummary, EnvelopeMetrics } from '../../types';
import { formatINR } from '../../utils/currency';
import { getGreeting } from '../../utils/dates';
import { getSpendStatus } from '../../utils/budget';
import { EnvelopeCard } from '../envelopes/EnvelopeCard';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import { EmptyState } from '../ui/EmptyState';
import { ProgressBar } from '../ui/ProgressBar';

interface HomeViewProps {
  now: Date;
  summary: DashboardSummary;
  envelopeMetrics: EnvelopeMetrics[];
  carryOverEnabled: boolean;
  onOpenEnvelope: (envelopeId: string) => void;
  onCreateEnvelope: () => void;
  onEditWeeklyBudget: () => void;
  onScanToPay: () => void;
  onLoadDemo: () => void;
}

export function HomeView({
  now,
  summary,
  envelopeMetrics,
  carryOverEnabled,
  onOpenEnvelope,
  onCreateEnvelope,
  onEditWeeklyBudget,
  onScanToPay,
  onLoadDemo,
}: HomeViewProps) {
  const greeting = getGreeting(now);
  const overallStatus =
    summary.totalEffectiveBudget === 0
      ? 'healthy'
      : getSpendStatus(summary.percentSpent, summary.totalRemaining);

  return (
    <div className="space-y-6">
      {/* Top header */}
      <header className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 md:hidden">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-pocket-500 text-white">
              <WalletCards className="h-3.5 w-3.5" strokeWidth={2.4} />
            </span>
            <span className="text-xs font-extrabold tracking-tight text-pocket-600 dark:text-pocket-400">
              PinkPocket
            </span>
          </div>
          <p className="mt-2 text-sm font-medium text-[var(--text-secondary)] md:mt-0">
            {greeting} <span aria-hidden="true">👋</span>
          </p>
          <h1 className="mt-0.5 text-[28px] font-extrabold leading-tight tracking-tight text-[var(--text-primary)] sm:text-[32px]">
            Your Envelopes
          </h1>
        </div>

        <div className="mt-1 flex shrink-0 items-center gap-2">
          {envelopeMetrics.length > 0 && (
            <button
              type="button"
              onClick={onScanToPay}
              aria-label="Scan QR to pay"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs transition-colors hover:bg-[var(--bg-surface-muted)] active:scale-95 sm:w-auto sm:gap-1.5 sm:px-3.5"
            >
              <QrCode className="h-5 w-5 text-pocket-500" />
              <span className="hidden text-sm font-bold sm:inline">Scan</span>
            </button>
          )}
          <button
            type="button"
            onClick={onCreateEnvelope}
            aria-label="Create Envelope"
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pocket-500 text-white shadow-sm transition-colors hover:bg-pocket-600 active:scale-95 sm:w-auto sm:gap-1.5 sm:px-4"
          >
            <Plus className="h-5 w-5" strokeWidth={2.5} />
            <span className="hidden text-sm font-bold sm:inline">Add</span>
          </button>
        </div>
      </header>

      {/* Weekly Summary Hero Card */}
      <section
        aria-label="Weekly budget summary"
        className="envelope-flap surface-card rounded-[28px] bg-gradient-to-br from-[#fff2f6] via-white to-[#fff9f6] p-5 sm:p-6 dark:from-[#291822] dark:via-[#1b181e] dark:to-[#1e191a]"
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--text-secondary)]">
            This week
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.045] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] dark:bg-white/[0.07]">
            <CalendarDays className="h-3 w-3" />
            {summary.weekRangeLabel}
          </span>
        </div>

        <div className="relative z-10 mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <AnimatedNumber
            value={summary.totalRemaining}
            className="text-[42px] font-extrabold leading-none tracking-[-0.03em] text-[var(--text-primary)] sm:text-[48px]"
          />
          <span className="text-base font-semibold text-[var(--text-secondary)]">remaining</span>
        </div>

        <div className="relative z-10 mt-4">
          <ProgressBar
            percent={summary.percentSpent}
            status={overallStatus}
            defaultBarClass="bg-gradient-to-r from-pocket-500 to-pocket-400"
            heightClass="h-3"
            label="Total weekly spending progress"
          />
        </div>

        <div className="relative z-10 mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="tabular-nums font-semibold text-[var(--text-secondary)]">
            <strong className="font-bold text-[var(--text-primary)]">
              {formatINR(summary.totalSpent)}
            </strong>{' '}
            spent this week
          </span>
          <button
            type="button"
            onClick={onEditWeeklyBudget}
            className="tabular-nums inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-[var(--text-muted)] transition-colors hover:bg-black/[0.05] hover:text-[var(--text-primary)] dark:hover:bg-white/[0.08]"
            aria-label="Edit weekly budget"
          >
            <span>
              {formatINR(summary.weeklyBudgetTarget ?? summary.totalEffectiveBudget)} weekly budget
              {carryOverEnabled && summary.totalCarryOver > 0 && summary.weeklyBudgetTarget === undefined && (
                <span className="ml-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  (+{formatINR(summary.totalCarryOver)})
                </span>
              )}
            </span>
            <Pencil className="h-3 w-3 shrink-0" />
          </button>
        </div>

        {summary.unallocatedBudget !== undefined && summary.unallocatedBudget !== 0 && (
          <div className="relative z-10 mt-2.5 flex items-center justify-between border-t border-dashed border-[var(--border-subtle)] pt-2.5 text-[11px]">
            <span className="font-medium text-[var(--text-secondary)]">
              {formatINR(summary.totalWeeklyBudget)} allocated across envelopes
            </span>
            <button
              type="button"
              onClick={onEditWeeklyBudget}
              className={`tabular-nums rounded-full px-2 py-0.5 font-bold ${
                summary.unallocatedBudget > 0
                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
              }`}
            >
              {summary.unallocatedBudget > 0
                ? `${formatINR(summary.unallocatedBudget)} unallocated`
                : `${formatINR(Math.abs(summary.unallocatedBudget))} over budget`}
            </button>
          </div>
        )}
      </section>

      {/* Safe to spend today informational card */}
      {envelopeMetrics.length > 0 && (
        <section
          aria-label="Daily spending estimate"
          className="surface-card flex items-center justify-between gap-4 rounded-[22px] px-4 py-3.5 sm:px-5"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-pocket-50 text-pocket-600 dark:bg-pocket-900/35 dark:text-pocket-300">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--text-primary)]">Safe to spend today</p>
              <p className="text-[11px] leading-snug text-[var(--text-muted)]">
                Your remaining weekly budget divided by {summary.daysLeftInWeek}{' '}
                {summary.daysLeftInWeek === 1 ? 'day' : 'days'} left.
              </p>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <AnimatedNumber
              value={summary.safeToSpendToday}
              className="text-xl font-extrabold tracking-tight text-pocket-600 dark:text-pocket-400"
            />
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
              per day
            </p>
          </div>
        </section>
      )}

      {/* Envelope list */}
      <section aria-label="Envelopes list">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
            {summary.envelopeCount}{' '}
            {summary.envelopeCount === 1 ? 'envelope' : 'envelopes'}
          </h2>
          {envelopeMetrics.length > 0 && (
            <button
              type="button"
              onClick={onCreateEnvelope}
              className="inline-flex items-center gap-1 text-xs font-bold text-pocket-600 transition-colors hover:text-pocket-700 dark:text-pocket-400"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
              New
            </button>
          )}
        </div>

        {envelopeMetrics.length === 0 ? (
          <EmptyState
            emoji="💌"
            title="Your money needs a home."
            description="Create your first envelope and start budgeting your weekly spending."
            action={
              <div className="flex flex-col items-center gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={onCreateEnvelope}
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-pocket-500 px-6 text-sm font-bold text-white shadow-sm transition-all hover:bg-pocket-600 active:scale-[0.98]"
                >
                  <Plus className="h-4.5 w-4.5" strokeWidth={2.5} />
                  Create Envelope
                </button>
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="inline-flex h-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  Try sample data
                </button>
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {envelopeMetrics.map((m, idx) => (
              <EnvelopeCard
                key={m.envelope.id}
                metrics={m}
                index={idx}
                onOpen={onOpenEnvelope}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
