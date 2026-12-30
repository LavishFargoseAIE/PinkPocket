import { QrCode, Wallet } from 'lucide-react';
import { EnvelopeMetrics } from '../../types';
import { formatINR } from '../../utils/currency';
import { ParsedUpiQr } from '../../utils/upi';
import { ModalSheet } from '../ui/ModalSheet';

interface ScannedEnvelopePickerSheetProps {
  open: boolean;
  scannedQr: ParsedUpiQr | null;
  envelopeMetrics: EnvelopeMetrics[];
  onClose: () => void;
  onSelectEnvelope: (envelopeId: string) => void;
}

export function ScannedEnvelopePickerSheet({
  open,
  scannedQr,
  envelopeMetrics,
  onClose,
  onSelectEnvelope,
}: ScannedEnvelopePickerSheetProps) {
  if (!scannedQr) return null;

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Choose an envelope"
      subtitle="Pick which envelope to pay this merchant from."
      maxWidthClass="md:max-w-[440px]"
    >
      <div className="space-y-4">
        {/* Scanned merchant summary */}
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
            <QrCode className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[var(--text-primary)]">
              {scannedQr.payeeName}
            </p>
            <p className="truncate text-xs font-medium text-[var(--text-secondary)]">
              {scannedQr.upiId}
            </p>
          </div>
          {scannedQr.amount !== undefined && (
            <span className="tabular-nums shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-emerald-700 dark:bg-black/30 dark:text-emerald-300">
              {formatINR(scannedQr.amount, true)}
            </span>
          )}
        </div>

        {/* Envelopes list */}
        <div className="space-y-2">
          {envelopeMetrics.map((m) => {
            const isEmpty = m.status === 'empty';
            const tooLow =
              scannedQr.amount !== undefined && scannedQr.amount > m.remaining && !isEmpty;
            return (
              <button
                key={m.envelope.id}
                type="button"
                disabled={isEmpty}
                onClick={() => onSelectEnvelope(m.envelope.id)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                  isEmpty
                    ? 'cursor-not-allowed border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 opacity-65'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-pocket-400 hover:bg-pocket-50/40 dark:hover:bg-pocket-950/20'
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-xl shadow-xs">
                  {m.envelope.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {m.envelope.name}
                  </p>
                  <p className="tabular-nums text-xs text-[var(--text-secondary)]">
                    {isEmpty ? (
                      'Envelope empty'
                    ) : tooLow ? (
                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                        Only {formatINR(m.remaining)} left
                      </span>
                    ) : (
                      `${formatINR(m.remaining)} remaining`
                    )}
                  </p>
                </div>
                {isEmpty && <Wallet className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />}
              </button>
            );
          })}
        </div>
      </div>
    </ModalSheet>
  );
}
