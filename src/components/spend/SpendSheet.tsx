import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { DirectUpiApp, EnvelopeMetrics, Settings } from '../../types';
import { formatINR, parseAmountInput } from '../../utils/currency';
import { DIRECT_UPI_APPS } from '../../utils/directUpi';
import { buildQrUpiUrl, isConfiguredUpiId, ParsedUpiQr } from '../../utils/upi';
import { ModalSheet } from '../ui/ModalSheet';

interface SpendSheetProps {
  open: boolean;
  metrics: EnvelopeMetrics | null;
  settings: Settings;
  scannedQr?: { data: ParsedUpiQr; id: number } | null;
  onClose: () => void;
  onOpenScanner: () => void;
  onDirectUpi: (payload: { amount: number; note?: string; app: DirectUpiApp }) => void;
  onLaunchUpi: (payload: {
    amount: number;
    note?: string;
    upiId: string;
    payeeName: string;
    paymentUrl?: string;
  }) => void;
  onRecordManual: (payload: { amount: number; note?: string }) => void;
  onSaveDefaultUpi?: (upiId: string, payeeName: string) => void;
}

export function SpendSheet({
  open,
  metrics,
  settings,
  scannedQr,
  onClose,
  onOpenScanner,
  onDirectUpi,
  onLaunchUpi,
  onRecordManual,
  onSaveDefaultUpi,
}: SpendSheetProps) {
  const [amountText, setAmountText] = useState('');
  const [paymentMode, setPaymentMode] = useState<'scan' | 'link'>('scan');
  const [directApp, setDirectApp] = useState<DirectUpiApp>('google-pay');
  const [note, setNote] = useState('');
  const [upiId, setUpiId] = useState(settings.defaultUpiId);
  const [payeeName, setPayeeName] = useState(settings.defaultPayeeName);
  const [isFromQr, setIsFromQr] = useState(false);
  const [qrPayment, setQrPayment] = useState<ParsedUpiQr | null>(null);
  const [showUpiEditor, setShowUpiEditor] = useState(false);
  const [upiError, setUpiError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const lastAppliedScanIdRef = useRef<number | null>(null);
  const activeEnvelopeIdRef = useRef<string | null>(null);
  const currentEnvelopeId = metrics?.envelope.id ?? null;

  useEffect(() => {
    // Reset form only when starting a new spend session for an envelope
    // (NOT when temporarily hiding SpendSheet to open the QR scanner).
    if (!currentEnvelopeId) {
      activeEnvelopeIdRef.current = null;
      lastAppliedScanIdRef.current = null;
      return;
    }

    if (activeEnvelopeIdRef.current !== currentEnvelopeId) {
      activeEnvelopeIdRef.current = currentEnvelopeId;
      lastAppliedScanIdRef.current = null;
      setAmountText('');
      setPaymentMode('scan');
      setNote('');
      setUpiId(settings.defaultUpiId);
      setPayeeName(settings.defaultPayeeName);
      setIsFromQr(false);
      setQrPayment(null);
      setShowUpiEditor(false);
      setUpiError('');

      if (!scannedQr) {
        const isFinePointer =
          typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;
        if (isFinePointer) {
          const t = window.setTimeout(() => inputRef.current?.focus(), 200);
          return () => window.clearTimeout(t);
        }
      }
    }
  }, [currentEnvelopeId, settings.defaultUpiId, settings.defaultPayeeName, scannedQr]);

  // Apply scanned QR payload cleanly without overwriting manual fields unnecessarily
  useEffect(() => {
    if (!open || !scannedQr || lastAppliedScanIdRef.current === scannedQr.id) return;
    lastAppliedScanIdRef.current = scannedQr.id;
    const { data } = scannedQr;
    setUpiId(data.upiId);
    setPayeeName(data.payeeName);
    setIsFromQr(true);
    setPaymentMode('link');
    setQrPayment(data);
    setUpiError('');
    setShowUpiEditor(false);

    setAmountText(data.amount !== undefined ? String(data.amount) : '');
    if (data.note) {
      setNote(data.note);
    } else if (data.payeeName && data.payeeName !== 'Merchant') {
      setNote((prev) => (prev.trim() ? prev : data.payeeName));
    }
  }, [open, scannedQr]);

  if (!metrics) return null;

  const { envelope, remaining } = metrics;
  const parsedAmount = parseAmountInput(amountText);
  const hasInput = amountText.trim().length > 0;
  const isInvalidAmount = hasInput && (!Number.isFinite(parsedAmount) || parsedAmount <= 0);
  const isOverBudget = Number.isFinite(parsedAmount) && parsedAmount > remaining;
  const canProceedAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 && !isOverBudget;
  const fixedQrAmount = paymentMode === 'link' && qrPayment?.amount !== undefined;

  const quickChips = [100, 250, 500].filter((n) => n < remaining);

  const handlePayUpi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canProceedAmount) return;
    if (paymentMode === 'scan') {
      onDirectUpi({ amount: parsedAmount, note: note.trim() || undefined, app: directApp });
      onClose();
      return;
    }

    const cleanUpi = upiId.trim();
    if (!cleanUpi) {
      setShowUpiEditor(true);
      setUpiError('Enter the recipient’s UPI ID or scan their QR code, or record a payment manually.');
      return;
    }
    if (!isConfiguredUpiId(cleanUpi)) {
      setShowUpiEditor(true);
      setUpiError('Enter the recipient’s actual UPI ID or scan their QR code.');
      return;
    }

    setUpiError('');
    const paymentUrl = qrPayment?.paymentUri
      ? buildQrUpiUrl(qrPayment.paymentUri, parsedAmount)
      : undefined;
    if (paymentUrl === null) {
      setUpiError('This QR cannot be opened with this amount. Scan it directly in your UPI app.');
      return;
    }
    // Don't overwrite the user's saved default UPI ID with a one-off merchant QR scan
    if (
      !isFromQr &&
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
      paymentUrl,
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
              readOnly={fixedQrAmount}
              onChange={(e) => setAmountText(e.target.value)}
              placeholder="0"
              aria-label="Amount in Indian Rupees"
              className="tabular-nums w-full bg-transparent text-5xl font-extrabold tracking-tight text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/50 focus:outline-none"
            />
          </div>

          {/* Quick amount chips */}
          {!fixedQrAmount && <div className="mt-4 flex flex-wrap gap-2">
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
          </div>}
          {fixedQrAmount && <p className="mt-2 text-xs text-[var(--text-secondary)]">Amount provided by the merchant QR.</p>}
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

        <div className="flex gap-1 rounded-2xl bg-[var(--bg-surface-muted)] p-1">
          {(['scan', 'link'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={paymentMode === mode}
              onClick={() => { setPaymentMode(mode); setUpiError(''); }}
              className={`flex-1 rounded-xl px-2 py-2 text-xs font-bold ${paymentMode === mode ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs' : 'text-[var(--text-secondary)]'}`}
            >
              {mode === 'scan' ? 'Scan in UPI app' : 'UPI link'}
            </button>
          ))}
        </div>

        {paymentMode === 'scan' && (
          <div className="space-y-2">
            <label htmlFor="direct-upi-app" className="block text-xs font-bold text-[var(--text-secondary)]">UPI app</label>
            <select
              id="direct-upi-app"
              value={directApp}
              onChange={(e) => setDirectApp(e.target.value as DirectUpiApp)}
              className="h-11 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm font-semibold text-[var(--text-primary)]"
            >
              {Object.entries(DIRECT_UPI_APPS).map(([key, app]) => <option key={key} value={key}>{app.label}</option>)}
            </select>
          </div>
        )}

        {/* Configurable UPI Recipient Row + Scan QR */}
        {paymentMode === 'link' && (
        <div
          className={`rounded-2xl border ${
            isFromQr
              ? 'border-emerald-300 bg-emerald-50/50 dark:border-emerald-800/70 dark:bg-emerald-950/20'
              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70'
          }`}
        >
          <div className="flex items-center gap-2 px-4 py-3">
            <button
              type="button"
              onClick={() => setShowUpiEditor((prev) => !prev)}
              className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    {isFromQr ? 'Scanned merchant' : 'Paying UPI ID'}
                  </p>
                  {isFromQr && (
                    <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                      QR
                    </span>
                  )}
                </div>
                <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {isFromQr && payeeName && payeeName !== 'Merchant'
                    ? `${payeeName} · ${upiId}`
                    : upiId.trim() || 'Not set — tap to add'}
                </p>
              </div>
              <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                {showUpiEditor ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenScanner}
              aria-label="Scan UPI QR code"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-pocket-50 px-3 text-xs font-bold text-pocket-700 transition-colors hover:bg-pocket-100 dark:bg-pocket-900/40 dark:text-pocket-300"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Scan QR</span>
            </button>
          </div>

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
                  readOnly={Boolean(qrPayment?.paymentUri)}
                  onChange={(e) => {
                    setUpiId(e.target.value);
                    setIsFromQr(false);
                    setQrPayment(null);
                    if (upiError) setUpiError('');
                  }}
                  placeholder="name@bank"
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
                  readOnly={Boolean(qrPayment?.paymentUri)}
                  onChange={(e) => {
                    setPayeeName(e.target.value);
                  }}
                  placeholder="Merchant"
                  className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] focus:border-pocket-500 focus:outline-none"
                />
              </div>
              {qrPayment?.paymentUri && (
                <div className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                  <p>Merchant details come from the scanned QR.</p>
                  <button
                    type="button"
                    className="font-semibold text-pocket-600 dark:text-pocket-400"
                    onClick={() => {
                      setQrPayment(null);
                      setIsFromQr(false);
                      setUpiId('');
                      setPayeeName('');
                      setUpiError('');
                    }}
                  >
                    Enter a different recipient
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        )}

        {upiError && (
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">
            {upiError}
          </p>
        )}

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
              {paymentMode === 'scan'
                ? `Open ${DIRECT_UPI_APPS[directApp].label}`
                : canProceedAmount ? `Pay ${formatINR(parsedAmount, true)} with UPI` : 'Pay with UPI'}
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
            confirm it. Your bank or UPI app may apply transaction and daily limits.
          </span>
        </div>
      </form>
    </ModalSheet>
  );
}
