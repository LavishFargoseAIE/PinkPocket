import { AlertCircle, AlertTriangle, Clock3, Wallet } from 'lucide-react';
import { ENVELOPE_TONES, inferToneForIcon } from '../../constants/envelopes';
import { EnvelopeMetrics } from '../../types';
import { formatINR } from '../../utils/currency';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import { ProgressBar } from '../ui/ProgressBar';

interface EnvelopeCardProps {
  metrics: EnvelopeMetrics;
  onOpen: (envelopeId: string) => void;
  index?: number;
}

export function EnvelopeCard({ metrics, onOpen, index = 0 }: EnvelopeCardProps) {
  const {
    envelope,
    effectiveBudget,
    carryOverAmount,
    spentThisWeek,
    remaining,
    percentSpent,
    status,
  } = metrics;

  const tone = ENVELOPE_TONES[envelope.tone ?? inferToneForIcon(envelope.icon)];
  const isEmpty = status === 'empty';
  const isCritical = status === 'critical';
  const isWarning = status === 'warning';

  const statusBadge = isEmpty ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-neutral-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
      <Wallet className="h-3 w-3" />
      Empty
    </span>
  ) : isCritical ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
      <AlertCircle className="h-3 w-3" />
      Almost empty
    </span>
  ) : isWarning ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
      <AlertTriangle className="h-3 w-3" />
      {Math.round(percentSpent)}% used
    </span>
  ) : carryOverAmount > 0 ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
      <Clock3 className="h-3 w-3" />
      +{formatINR(carryOverAmount)}
    </span>
  ) : null;

  return (
    <button
      type="button"
      onClick={() => onOpen(envelope.id)}
      style={{ animationDelay: `${Math.min(index * 45, 240)}ms` }}
      className={`animate-envelope-in envelope-flap surface-card-interactive group flex w-full flex-col rounded-[24px] bg-gradient-to-b p-4 text-left sm:p-5 ${
        isEmpty
          ? 'from-neutral-100 via-white to-white opacity-85 dark:from-neutral-900 dark:via-[#1b181e] dark:to-[#1b181e]'
          : tone.cardBg
      } ${tone.borderTint}`}
      aria-label={`${envelope.name} envelope. ${formatINR(remaining)} remaining of ${formatINR(effectiveBudget)}. ${formatINR(spentThisWeek)} spent.${isEmpty ? ' Envelope empty.' : ''}`}
    >
      {/* Header row */}
      <div className="relative z-10 flex items-center gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[22px] transition-transform duration-200 group-hover:scale-105 ${
            isEmpty ? 'bg-neutral-200/70 grayscale dark:bg-neutral-800' : tone.iconBg
          }`}
          aria-hidden="true"
        >
          {envelope.icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
            <p className="truncate text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
              {envelope.name}
            </p>
            {statusBadge && <div className="shrink-0">{statusBadge}</div>}
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5">
            <AnimatedNumber
              value={remaining}
              className={`text-[24px] font-extrabold leading-none tracking-tight sm:text-[26px] ${
                isEmpty ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
              }`}
            />
            <span className="text-xs font-medium text-[var(--text-secondary)]">left</span>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="relative z-10 mt-4">
        <ProgressBar
          percent={percentSpent}
          status={status}
          defaultBarClass={tone.barFill}
          heightClass="h-2.5"
          label={`${envelope.name} spending progress`}
        />
      </div>

      {/* Footer stitched ledger line */}
      <div className="envelope-stitch relative z-10 mt-3.5 flex items-center justify-between pt-2.5 text-xs">
        <span className="tabular-nums font-semibold text-[var(--text-secondary)]">
          {formatINR(spentThisWeek)} spent
        </span>
        <span className="tabular-nums font-medium text-[var(--text-muted)]">
          of {formatINR(effectiveBudget)}
        </span>
      </div>
    </button>
  );
}
