import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { Envelope } from '../../types';
import { scaleEnvelopesToBudget } from '../../utils/budget';
import { formatINR, parseAmountInput } from '../../utils/currency';
import { ModalSheet } from '../ui/ModalSheet';

interface WeeklyBudgetSheetProps {
  open: boolean;
  envelopes: Envelope[];
  allocatedTotal: number;
  currentTarget?: number;
  onClose: () => void;
  onSave: (target: number | undefined, options?: { scaleEnvelopes?: boolean }) => void;
}

const PRESETS = [3000, 5000, 7000, 10000, 15000];

export function WeeklyBudgetSheet({
  open,
  envelopes,
  allocatedTotal,
  currentTarget,
  onClose,
  onSave,
}: WeeklyBudgetSheetProps) {
  const [amountText, setAmountText] = useState('');
  const [scaleEnvelopes, setScaleEnvelopes] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const initial = currentTarget ?? (allocatedTotal > 0 ? allocatedTotal : 5000);
    setAmountText(String(initial));
    setScaleEnvelopes(false);
    setError('');
  }, [open, currentTarget, allocatedTotal]);

  const parsedBudget = parseAmountInput(amountText);
  const isValid = Number.isFinite(parsedBudget) && parsedBudget > 0;
  const difference = isValid ? Math.round((parsedBudget - allocatedTotal) * 100) / 100 : 0;

  const previewScaled = useMemo(() => {
    if (!scaleEnvelopes || !isValid || envelopes.length === 0) return null;
    return scaleEnvelopesToBudget(envelopes, parsedBudget);
  }, [scaleEnvelopes, isValid, envelopes, parsedBudget]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) {
      setError('Enter a weekly budget greater than ₹0.');
      return;
    }
    onSave(parsedBudget, { scaleEnvelopes: scaleEnvelopes && envelopes.length > 0 });
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Weekly Budget"
      subtitle="Set how much you plan to spend each week."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Large numeric ₹ input */}
        <div className="rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 focus-within:border-pocket-500">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
            <span>Weekly budget</span>
            <span className="tabular-nums">Envelopes: {formatINR(allocatedTotal)}</span>
          </div>

          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-3xl font-bold text-[var(--text-secondary)]">₹</span>
            <input
              type="number"
              inputMode="decimal"
              min="1"
              step="any"
              value={amountText}
              onChange={(e) => {
                setAmountText(e.target.value);
                if (error) setError('');
              }}
              placeholder="7000"
              aria-label="Weekly budget in Indian Rupees"
              className="tabular-nums w-full bg-transparent text-4xl font-extrabold tracking-tight text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/50 focus:outline-none"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setAmountText(String(preset));
                  if (error) setError('');
                }}
                className="rounded-full bg-[var(--bg-surface)] px-3 py-1 text-xs font-bold text-[var(--text-secondary)] shadow-xs transition-colors hover:text-[var(--text-primary)]"
              >
                {formatINR(preset)}
              </button>
            ))}
          </div>
        </div>

        {/* Comparison feedback */}
        {isValid && envelopes.length > 0 && !scaleEnvelopes && (
          <div
            className={`flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-medium ${
              difference === 0
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/35 dark:text-emerald-300'
                : difference > 0
                  ? 'bg-sky-50 text-sky-800 dark:bg-sky-950/35 dark:text-sky-300'
                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950/35 dark:text-amber-300'
            }`}
          >
            {difference < 0 ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span className="leading-snug">
              {difference === 0 && 'Matches your current envelope budgets exactly.'}
              {difference > 0 && (
                <>
                  <strong className="tabular-nums">{formatINR(difference)}</strong> unallocated
                  above your current envelopes.
                </>
              )}
              {difference < 0 && (
                <>
                  Your envelopes are{' '}
                  <strong className="tabular-nums">{formatINR(Math.abs(difference))}</strong> over
                  this weekly target.
                </>
              )}
            </span>
          </div>
        )}

        {/* Proportional scaling toggle */}
        {envelopes.length > 0 && isValid && difference !== 0 && (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="scale-envelopes-toggle"
                  className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-pocket-500" />
                  Scale envelopes proportionally
                </label>
                <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                  Adjusts each envelope so their total equals {formatINR(parsedBudget)}.
                </p>
              </div>
              <button
                id="scale-envelopes-toggle"
                type="button"
                role="switch"
                aria-checked={scaleEnvelopes}
                aria-label="Scale envelopes proportionally"
                onClick={() => setScaleEnvelopes((prev) => !prev)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  scaleEnvelopes ? 'bg-pocket-500' : 'bg-black/15 dark:bg-white/20'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                    scaleEnvelopes ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {previewScaled && (
              <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-[var(--border-subtle)] pt-3">
                {previewScaled.map((env) => (
                  <div
                    key={env.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px]"
                  >
                    <span className="truncate font-medium text-[var(--text-secondary)]">
                      {env.icon} {env.name}
                    </span>
                    <span className="tabular-nums shrink-0 font-bold text-[var(--text-primary)]">
                      {formatINR(env.weeklyBudget)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {error && (
          <p
            className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
            role="alert"
          >
            {error}
          </p>
        )}

        <div className="space-y-2 pt-1">
          <button
            type="submit"
            disabled={!isValid}
            className={`h-12 w-full rounded-2xl px-6 text-[15px] font-bold transition-colors ${
              isValid
                ? 'bg-pocket-500 text-white shadow-sm hover:bg-pocket-600 active:scale-[0.985]'
                : 'cursor-not-allowed bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
            }`}
          >
            {scaleEnvelopes && envelopes.length > 0 && difference !== 0
              ? `Save ${formatINR(parsedBudget)} & scale envelopes`
              : 'Save weekly budget'}
          </button>

          {currentTarget !== undefined && (
            <button
              type="button"
              onClick={() => {
                onSave(undefined);
                onClose();
              }}
              className="h-10 w-full rounded-2xl text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
            >
              Use sum of envelopes ({formatINR(allocatedTotal)})
            </button>
          )}
        </div>
      </form>
    </ModalSheet>
  );
}
