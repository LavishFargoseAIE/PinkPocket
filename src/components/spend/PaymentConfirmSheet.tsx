import { AlertCircle, Check, ExternalLink, ShieldAlert } from 'lucide-react';
import { PendingPayment, Transaction } from '../../types';
import { formatINR } from '../../utils/currency';
import { canOpenDirectUpiApp, DIRECT_UPI_APPS, openDirectUpiApp } from '../../utils/directUpi';
import { ModalSheet } from '../ui/ModalSheet';

interface PaymentConfirmSheetProps {
  open: boolean;
  pendingPayment: PendingPayment | null;
  completedInfo: {
    tx: Transaction;
    envelopeName: string;
    envelopeIcon: string;
    newRemaining: number;
  } | null;
  onConfirm: () => void;
  onCancel: () => void;
  onDone: () => void;
}

export function PaymentConfirmSheet({
  open,
  pendingPayment,
  completedInfo,
  onConfirm,
  onCancel,
  onDone,
}: PaymentConfirmSheetProps) {
  if (!open) return null;

  // Success state after confirmation or manual record
  if (completedInfo) {
    return (
      <ModalSheet open={open} onClose={onDone} hideCloseButton maxWidthClass="md:max-w-[400px]">
        <div className="flex flex-col items-center py-4 text-center">
          <div className="animate-check-pop flex h-18 w-18 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60">
            <svg
              viewBox="0 0 36 36"
              className="h-9 w-9 text-emerald-600 dark:text-emerald-400"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M8.5 18.5L15 25L27.5 11.5"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-check-stroke"
              />
            </svg>
          </div>

          <h2 className="mt-5 text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Payment recorded
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            <span className="tabular-nums font-bold text-[var(--text-primary)]">
              {formatINR(completedInfo.tx.amount, true)}
            </span>{' '}
            deducted from {completedInfo.envelopeIcon} {completedInfo.envelopeName}
          </p>

          <div className="mt-5 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              New remaining balance
            </p>
            <p className="tabular-nums mt-0.5 text-2xl font-extrabold text-[var(--text-primary)]">
              {formatINR(completedInfo.newRemaining)}
            </p>
            {completedInfo.tx.note && (
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Note: {completedInfo.tx.note}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onDone}
            className="mt-6 h-12 w-full rounded-2xl bg-pocket-500 text-sm font-bold text-white shadow-sm transition-all hover:bg-pocket-600 active:scale-[0.985]"
          >
            Done
          </button>
        </div>
      </ModalSheet>
    );
  }

  if (!pendingPayment) return null;

  return (
    <ModalSheet
      open={open}
      onClose={onCancel}
      preventBackdropClose
      hideCloseButton
      title="Did you complete the payment?"
      maxWidthClass="md:max-w-[420px]"
    >
      <div className="space-y-4">
        {pendingPayment.method === 'manual' && pendingPayment.directApp && (
          <div className="space-y-2 text-sm text-[var(--text-secondary)]">
            <p>Scan the merchant QR in {DIRECT_UPI_APPS[pendingPayment.directApp].label}, pay the amount below, then return here to confirm.</p>
            {canOpenDirectUpiApp() && (
              <button
                type="button"
                onClick={() => openDirectUpiApp(pendingPayment.directApp!)}
                className="font-semibold text-pocket-600 dark:text-pocket-400"
              >
                Open {DIRECT_UPI_APPS[pendingPayment.directApp].label}
              </button>
            )}
          </div>
        )}
        {pendingPayment.fallbackNeeded && (
          <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50 px-4 py-3 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" />
            <p className="text-xs font-medium leading-relaxed">
              If your UPI app did not open, you can try again. Record the payment only if you paid separately.
            </p>
          </div>
        )}

        {/* Pending payment summary */}
        <div className="rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pocket-50 text-2xl dark:bg-pocket-900/35">
              {pendingPayment.envelopeIcon}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.07em] text-[var(--text-secondary)]">
                {pendingPayment.envelopeName}
              </p>
              <p className="tabular-nums text-2xl font-extrabold text-[var(--text-primary)]">
                {formatINR(pendingPayment.amount, true)}
              </p>
            </div>
          </div>

          {pendingPayment.note && (
            <p className="mt-3 border-t border-[var(--border-subtle)] pt-2.5 text-xs font-medium text-[var(--text-secondary)]">
              Note: <span className="text-[var(--text-primary)]">{pendingPayment.note}</span>
            </p>
          )}
        </div>

        {/* Retry UPI link option if URL exists */}
        {pendingPayment.upiUrl && (
          <a
            href={pendingPayment.upiUrl}
            className="flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] px-4 py-2.5 text-xs font-semibold text-pocket-600 transition-colors hover:bg-pocket-50 dark:text-pocket-400 dark:hover:bg-pocket-900/25"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open UPI app again</span>
          </a>
        )}

        {/* Clear disclaimer */}
        <div className="flex items-start gap-2 rounded-2xl bg-[var(--bg-surface-muted)]/75 px-3.5 py-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
          <span>
            Payment verification is not performed by this app. Confirm only if the payment went
            through in your UPI app.
          </span>
        </div>

        {/* Buttons */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onConfirm}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-pocket-500 px-5 text-[15px] font-bold text-white shadow-sm transition-all hover:bg-pocket-600 active:scale-[0.985]"
          >
            <Check className="h-4.5 w-4.5" strokeWidth={2.5} />
            <span>Yes, payment completed</span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="h-12 w-full rounded-2xl bg-[var(--bg-surface-muted)] px-5 text-sm font-semibold text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            Cancel
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
