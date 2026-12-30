import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, ExternalLink, ShieldCheck } from 'lucide-react';
import { EnvelopeMetrics, Settings } from '../../types';
import { formatINR, parseAmountInput } from '../../utils/currency';
import { isValidUpiId } from '../../utils/upi';
import { ModalSheet } from '../ui/ModalSheet';

interface SpendSheetProps {
  open: boolean;
  metrics: EnvelopeMetrics | null;
  settings: Settings;
  onClose: () => void;
  onLaunchUpi: (payload: {
    amount: number;
    note?: string;
    upiId: string;
    payeeName: string;
  }) => void;
  onRecordManual: (payload: { amount: number; note?: string }) => void;
  onSaveDefaultUpi?: (upiId: string, payeeName: string) => void;
}

export function SpendSheet({
  open,
  metrics,
  settings,
  onClose,
  onLaunchUpi,
  onRecordManual,
  onSaveDefaultUpi,
}: SpendSheetProps) {
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [upiId, setUpiId] = useState(settings.defaultUpiId);
  const [payeeName, setPayeeName] = useState(settings.defaultPayeeName);
  const [showUpiEditor, setShowUpiEditor] = useState(false);
  const [upiError, setUpiError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setAmountText('');
    setNote('');
    setUpiId(settings.defaultUpiId);
    setPayeeName(settings.defaultPayeeName);
    setShowUpiEditor(false);
    setUpiError('');

    const isFinePointer =
      typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;
    if (!isFinePointer) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 200);
    return () => window.clearTimeout(t);
  }, [open, settings.defaultUpiId, settings.defaultPayeeName]);

  if (!metrics) return null;

  const { envelope, remaining } = metrics;
  const parsedAmount = parseAmountInput(amountText);
  const hasInput = amountText.trim().length > 0;
  const isInvalidAmount = hasInput && (!Number.isFinite(parsedAmount) || parsedAmount <= 0);
  const isOverBudget = Number.isFinite(parsedAmount) && parsedAmount > remaining;
  const canProceedAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 && !isOverBudget;

  const quickChips = [100, 250, 500].filter((n) => n < remaining);

  const handlePayUpi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canProceedAmount) return;

    const cleanUpi = upiId.trim();
    if (!cleanUpi) {
      setShowUpiEditor(true);
      setUpiError('Enter a UPI ID (for example: merchant@upi), or use Record Payment below.');
      return;
    }
    if (!isValidUpiId(cleanUpi)) {
      setShowUpiEditor(true);
      setUpiError('Please enter a valid UPI ID (example: name@bank or merchant@upi).');
      return;
    }

    setUpiError('');
    if (
      onSaveDefaultUpi &&
      (cleanUpi !== settings.defaultUpiId || payeeName.trim() !== settings.defaultPayeeName)
    ) {
      onSaveDefaultUpi(cleanUpi, payeeName.trim() || 'Merchant');
    }

    onLaunchUpi({
      amount: parsedAmount,
      note: note.trim() || undefined,
      upiId: cleanUpi,
      payeeName: payeeName.trim() || 'Merchant',
    });
    onClose();
  };

  const handleManualRecord = () => {
    if (!canProceedAmount) return;
    onRecordManual({
      amount: parsedAmount,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={`Spend from ${envelope.name}`}
      subtitle={`Remaining ${formatINR(remaining)}`}
    >
      <form onSubmit={handlePayUpi} className="space-y-5">
        {/* Large numeric ₹ amount input */}
        <div
          className={`rounded-[24px] border p-5 transition-colors ${
            isOverBudget
              ? 'border-rose-400 bg-rose-50/70 dark:border-rose-700 dark:bg-rose-950/25'
              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus-within:border-pocket-500'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true">{envelope.icon}</span>
              Amount
            </span>
            <span className="tabular-nums">Remaining {formatINR(remaining)}</span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <span
              className={`text-4xl font-bold ${
                isOverBudget ? 'text-rose-500' : 'text-[var(--text-secondary)]'
              }`}
            >
              ₹
            </span>
            <input
              ref={inputRef}
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
              placeholder="0"
              aria-label="Amount in Indian Rupees"
              className="tabular-nums w-full bg-transparent text-5xl font-extrabold tracking-tight text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/50 focus:outline-none"
            />
          </div>

          {/* Quick amount chips */}
          <div className="mt-4 flex flex-wrap gap-2">
            {quickChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setAmountText(String(chip))}
                className="rounded-full bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-secondary)] shadow-xs transition-colors hover:text-[var(--text-primary)]"
              >
                +{formatINR(chip)}
              </button>
            ))}
            {remaining > 0 && (
              <button
                type="button"
                onClick={() => setAmountText(String(remaining))}
                className="rounded-full bg-pocket-50 px-3.5 py-1.5 text-xs font-bold text-pocket-700 transition-colors hover:bg-pocket-100 dark:bg-pocket-900/40 dark:text-pocket-300"
              >
                All {formatINR(remaining)}
              </button>
            )}
          </div>
        </div>

        {/* Strict validation feedback */}
        {isOverBudget && (
          <div
            className="flex items-start gap-2.5 rounded-2xl bg-rose-50 px-4 py-3 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" />
            <div>
              <p className="text-sm font-bold">Not enough money in this envelope.</p>
              <p className="mt-0.5 text-xs font-medium">
                You have {formatINR(remaining)} remaining.
              </p>
            </div>
          </div>
        )}

        {isInvalidAmount && (
          <p
            className="rounded-2xl bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
            role="alert"
          >
            Enter an amount greater than ₹0.
          </p>
        )}

        {/* Optional Note */}
        <div>
          <label
            htmlFor="spend-note"
            className="mb-1.5 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]"
          >
            Add a note <span className="font-medium normal-case text-[var(--text-muted)]">(optional)</span>
          </label>
          <input
            id="spend-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. McDonald's, Auto ride, Coffee"
            maxLength={80}
            className="h-12 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pocket-500 focus:outline-none"
          />
        </div>

        {/* Configurable UPI Recipient Row */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70">
          <button
            type="button"
            onClick={() => setShowUpiEditor((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Paying UPI ID
              </p>
              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {upiId.trim() || 'Not set — tap to add'}
              </p>
            </div>
            <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-pocket-600 dark:text-pocket-400">
              Edit
              {showUpiEditor ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {showUpiEditor && (
            <div className="space-y-2.5 border-t border-[var(--border-subtle)] px-4 py-3.5">
              <div>
                <label
                  htmlFor="spend-upi-id"
                  className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]"
                >
                  UPI ID
                </label>
                <input
                  id="spend-upi-id"
                  type="text"
                  value={upiId}
                  onChange={(e) => {
                    setUpiId(e.target.value);
                    if (upiError) setUpiError('');
                  }}
                  placeholder="merchant@upi"
                  className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] focus:border-pocket-500 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="spend-payee-name"
                  className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]"
                >
                  Payee name
                </label>
                <input
                  id="spend-payee-name"
                  type="text"
                  value={payeeName}
                  onChange={(e) => setPayeeName(e.target.value)}
                  placeholder="Merchant"
                  className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] focus:border-pocket-500 focus:outline-none"
                />
              </div>
              {upiError && (
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">
                  {upiError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-2.5 pt-1">
          <button
            type="submit"
            disabled={!canProceedAmount}
            className={`flex h-13 w-full items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold transition-all ${
              canProceedAmount
                ? 'bg-pocket-500 text-white shadow-sm hover:bg-pocket-600 active:scale-[0.985]'
                : 'cursor-not-allowed bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
            }`}
          >
            <span>
              {canProceedAmount ? `Pay ${formatINR(parsedAmount)} with UPI` : 'Pay with UPI'}
            </span>
            <ExternalLink className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={!canProceedAmount}
            onClick={handleManualRecord}
            className={`flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] px-5 text-sm font-semibold transition-colors ${
              canProceedAmount
                ? 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                : 'cursor-not-allowed text-[var(--text-muted)]/60'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {canProceedAmount
                ? `Record ${formatINR(parsedAmount)} manually`
                : 'Record Payment'}
            </span>
          </button>
        </div>

        {/* Clear privacy & non-verification disclaimer */}
        <div className="flex items-start gap-2 rounded-2xl bg-[var(--bg-surface-muted)]/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pocket-500" />
          <span>
            Payments are made through your UPI app. This app only records the payment after you
            confirm it.
          </span>
        </div>
      </form>
    </ModalSheet>
  );
}
