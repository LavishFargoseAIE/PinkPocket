import { AlertCircle, AlertTriangle, Pencil, QrCode, Send, Trash2 } from 'lucide-react';
import { ENVELOPE_TONES, inferToneForIcon } from '../../constants/envelopes';
import { EnvelopeMetrics, Transaction } from '../../types';
import { formatINR } from '../../utils/currency';
import { formatTransactionTime, getRelativeDayLabel } from '../../utils/dates';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import { ModalSheet } from '../ui/ModalSheet';
import { ProgressBar } from '../ui/ProgressBar';

interface EnvelopeDetailSheetProps {
  open: boolean;
  metrics: EnvelopeMetrics | null;
  transactions: Transaction[];
  onClose: () => void;
  onSpend: (envelopeId: string) => void;
  onScanToPay: (envelopeId: string) => void;
  onEdit: (envelopeId: string) => void;
  onDelete: (envelopeId: string) => void;
}

export function EnvelopeDetailSheet({
  open,
  metrics,
  transactions,
  onClose,
  onSpend,
  onScanToPay,
  onEdit,
  onDelete,
}: EnvelopeDetailSheetProps) {
  if (!metrics) return null;

  const {
    envelope,
    weeklyBudget,
    carryOverAmount,
    effectiveBudget,
    spentThisWeek,
    remaining,
    percentSpent,
    status,
    safeToSpendToday,
    daysLeftInWeek,
  } = metrics;

  const tone = ENVELOPE_TONES[envelope.tone ?? inferToneForIcon(envelope.icon)];
  const isEmpty = status === 'empty';
  const recentTx = transactions.slice(0, 12);

  return (
    <ModalSheet open={open} onClose={onClose} hideCloseButton={false} title={envelope.name}>
      {/* Tactile Envelope Hero */}
      <div
        className={`envelope-flap rounded-[24px] border bg-gradient-to-b p-5 ${tone.cardBg} ${tone.borderTint}`}
      >
        <div className="relative z-10 flex items-center justify-between">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${tone.iconBg}`}
            aria-hidden="true"
          >
            {envelope.icon}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onEdit(envelope.id)}
              aria-label={`Edit ${envelope.name} envelope`}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] dark:bg-black/30"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(envelope.id)}
              aria-label={`Delete ${envelope.name} envelope`}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-[var(--text-secondary)] transition-colors hover:text-rose-600 dark:bg-black/30 dark:hover:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
            {envelope.name}
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <AnimatedNumber
              value={remaining}
              className="text-4xl font-extrabold tracking-tight text-[var(--text-primary)]"
            />
            <span className="text-sm font-medium text-[var(--text-secondary)]">remaining</span>
          </div>

          <div className="mt-4">
            <ProgressBar
              percent={percentSpent}
              status={status}
              defaultBarClass={tone.barFill}
              heightClass="h-3"
              label={`${envelope.name} budget progress`}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="tabular-nums font-semibold text-[var(--text-secondary)]">
              {formatINR(spentThisWeek)} spent
            </span>
            <span className="tabular-nums font-medium text-[var(--text-secondary)]">
              {formatINR(effectiveBudget)} budget
              {carryOverAmount > 0 && (
                <span className="ml-1 text-emerald-600 dark:text-emerald-400">
                  ({formatINR(weeklyBudget)} + {formatINR(carryOverAmount)} carried)
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Status Banner */}
      {isEmpty ? (
        <div className="mt-3.5 flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3 text-sm text-[var(--text-secondary)]">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 text-[var(--text-muted)]" />
          <span className="font-medium">
            Envelope empty — you&apos;ve reached this week&apos;s limit.
          </span>
        </div>
      ) : status === 'critical' ? (
        <div className="mt-3.5 flex items-center gap-2.5 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
          <AlertCircle className="h-4.5 w-4.5 shrink-0" />
          <span className="font-medium">
            Almost empty — {formatINR(remaining)} left for {daysLeftInWeek}{' '}
            {daysLeftInWeek === 1 ? 'day' : 'days'}.
          </span>
        </div>
      ) : status === 'warning' ? (
        <div className="mt-3.5 flex items-center gap-2.5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-950/35 dark:text-amber-300">
          <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
          <span className="font-medium">
            Safe to spend {formatINR(safeToSpendToday)}/day over the next {daysLeftInWeek}{' '}
            {daysLeftInWeek === 1 ? 'day' : 'days'}.
          </span>
        </div>
      ) : (
        <p className="mt-3.5 px-1 text-center text-xs font-medium text-[var(--text-secondary)]">
          About <span className="tabular-nums font-bold text-[var(--text-primary)]">{formatINR(safeToSpendToday)}</span>/day left across {daysLeftInWeek}{' '}
          {daysLeftInWeek === 1 ? 'day' : 'days'} this week
        </p>
      )}

      {/* Primary CTAs */}
      <div className="mt-4 flex gap-2.5">
        <button
          type="button"
          disabled={isEmpty}
          onClick={() => onSpend(envelope.id)}
          className={`flex h-13 flex-1 items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold transition-colors ${
            isEmpty
              ? 'cursor-not-allowed bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
              : 'bg-pocket-500 text-white shadow-sm hover:bg-pocket-600 active:scale-[0.985]'
          }`}
        >
          <Send className="h-4.5 w-4.5" />
          <span>{isEmpty ? 'Envelope Empty' : 'Spend Money'}</span>
        </button>

        {!isEmpty && (
          <button
            type="button"
            onClick={() => onScanToPay(envelope.id)}
            aria-label={`Scan QR to pay from ${envelope.name}`}
            className="flex h-13 shrink-0 items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-muted)] active:scale-[0.985]"
          >
            <QrCode className="h-4.5 w-4.5 text-pocket-500" />
            <span>Scan QR</span>
          </button>
        )}
      </div>

      {/* Recent Transactions */}
      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
            Recent Transactions
          </h3>
          {transactions.length > 0 && (
            <span className="text-xs font-medium text-[var(--text-muted)]">
              {transactions.length} total
            </span>
          )}
        </div>

        {recentTx.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] px-4 py-6 text-center">
            <p className="text-sm font-semibold text-[var(--text-primary)]">No spending yet.</p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Your transactions will appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50">
            {recentTx.map((tx) => (
              <li key={tx.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {tx.note || envelope.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {getRelativeDayLabel(tx.date)} · {formatTransactionTime(tx.date)}
                  </p>
                </div>
                <span className="tabular-nums shrink-0 text-sm font-bold text-[var(--text-primary)]">
                  - {formatINR(tx.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ModalSheet>
  );
}
