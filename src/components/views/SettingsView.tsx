import { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Database,
  Download,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import { Settings, ThemeMode } from '../../types';
import { formatINR } from '../../utils/currency';
import { isConfiguredUpiId } from '../../utils/upi';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface SettingsViewProps {
  settings: Settings;
  totalWeeklyBudget: number;
  envelopeCount: number;
  transactionCount: number;
  onUpdateSettings: (partial: Partial<Settings>) => void;
  onEditWeeklyBudget: () => void;
  onExportData: () => void;
  onLoadDemo: () => void;
  onResetAll: () => void;
  onShowToast: (msg: string, tone?: 'default' | 'success' | 'warning' | 'error') => void;
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const labelId = `${id}-label`;
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5">
      <div className="min-w-0">
        <label
          id={labelId}
          htmlFor={id}
          className="block cursor-pointer text-sm font-semibold text-[var(--text-primary)]"
        >
          {label}
        </label>
        <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-pocket-500' : 'bg-black/15 dark:bg-white/20'
        }`}
      >
        <span
          className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsView({
  settings,
  totalWeeklyBudget,
  envelopeCount,
  transactionCount,
  onUpdateSettings,
  onEditWeeklyBudget,
  onExportData,
  onLoadDemo,
  onResetAll,
  onShowToast,
}: SettingsViewProps) {
  const [upiId, setUpiId] = useState(settings.defaultUpiId);
  const [payeeName, setPayeeName] = useState(settings.defaultPayeeName);
  const [upiError, setUpiError] = useState('');
  const [upiSaved, setUpiSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);

  useEffect(() => {
    setUpiId(settings.defaultUpiId);
    setPayeeName(settings.defaultPayeeName);
  }, [settings.defaultUpiId, settings.defaultPayeeName]);

  const handleSaveUpi = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUpi = upiId.trim();
    if (cleanUpi && !isConfiguredUpiId(cleanUpi)) {
      setUpiError('Enter the recipient’s actual UPI ID (for example, name@bank).');
      return;
    }
    setUpiError('');
    onUpdateSettings({
      defaultUpiId: cleanUpi,
      defaultPayeeName: payeeName.trim() || 'Merchant',
    });
    setUpiSaved(true);
    onShowToast('UPI settings saved.', 'success');
    window.setTimeout(() => setUpiSaved(false), 1800);
  };

  const themes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">
          Preferences
        </p>
        <h1 className="mt-0.5 text-[28px] font-extrabold tracking-tight text-[var(--text-primary)] sm:text-[32px]">
          Settings
        </h1>
      </header>

      {/* Budget Section */}
      <section aria-label="Budget settings">
        <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
          Budget
        </h2>
        <div className="surface-card divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[24px]">
          <button
            type="button"
            onClick={onEditWeeklyBudget}
            className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-[var(--bg-surface-muted)]/60 sm:px-5"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--text-primary)]">Weekly budget</p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {settings.weeklyBudgetTarget !== undefined
                  ? 'Custom weekly target (envelopes total ' + formatINR(totalWeeklyBudget) + ')'
                  : 'Currently matches the sum of your envelopes.'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="tabular-nums text-sm font-bold text-pocket-600 dark:text-pocket-400">
                {formatINR(settings.weeklyBudgetTarget ?? totalWeeklyBudget)}
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)]" />
            </div>
          </button>
          <ToggleRow
            id="setting-monday"
            label="Week starts on Monday"
            description="When ON, weekly budgets run Monday → Sunday in your local timezone."
            checked={settings.weekStartsOnMonday}
            onChange={(next) => {
              onUpdateSettings({ weekStartsOnMonday: next });
              onShowToast(
                next ? 'Week now starts on Monday.' : 'Week now starts on Sunday.',
                'default'
              );
            }}
          />
          <ToggleRow
            id="setting-carryover"
            label="Carry unused money to next week"
            description="Adds leftover budget from previous weeks to your new weekly envelope."
            checked={settings.carryOver}
            onChange={(next) => {
              onUpdateSettings({ carryOver: next });
              onShowToast(
                next
                  ? 'Carryover enabled — unused money rolls forward.'
                  : 'Carryover turned off — fresh weekly budgets each week.',
                'default'
              );
            }}
          />
        </div>
      </section>

      {/* UPI Section */}
      <section aria-label="UPI settings">
        <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
          UPI
        </h2>
        <form
          onSubmit={handleSaveUpi}
          className="surface-card space-y-4 rounded-[24px] p-4 sm:p-5"
        >
          <div>
            <label
              htmlFor="settings-upi-id"
              className="mb-1.5 block text-xs font-bold text-[var(--text-secondary)]"
            >
              Default UPI ID
            </label>
            <input
              id="settings-upi-id"
              type="text"
              value={upiId}
              onChange={(e) => {
                setUpiId(e.target.value);
                if (upiError) setUpiError('');
              }}
              placeholder="name@bank"
              className="h-11 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pocket-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="settings-payee-name"
              className="mb-1.5 block text-xs font-bold text-[var(--text-secondary)]"
            >
              Default payee name
            </label>
            <input
              id="settings-payee-name"
              type="text"
              value={payeeName}
              onChange={(e) => setPayeeName(e.target.value)}
              placeholder="Merchant"
              className="h-11 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pocket-500 focus:outline-none"
            />
          </div>

          {upiError && (
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">
              {upiError}
            </p>
          )}

          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl bg-pocket-500 px-5 text-sm font-bold text-white transition-all hover:bg-pocket-600 active:scale-[0.985]"
          >
            {upiSaved && <Check className="h-4 w-4" strokeWidth={2.5} />}
            <span>{upiSaved ? 'Saved' : 'Save UPI details'}</span>
          </button>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pocket-500" />
            <span>
              Used to prefill the standard UPI link (<code className="rounded bg-[var(--bg-surface-muted)] px-1 py-0.5 font-mono text-[10px]">upi://pay</code>). PinkPocket never asks for your
              UPI PIN, bank password, or card details.
            </span>
          </p>
        </form>
      </section>

      {/* Appearance Section */}
      <section aria-label="Appearance settings">
        <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
          Appearance
        </h2>
        <div className="surface-card rounded-[24px] p-2">
          <div className="grid grid-cols-3 gap-1.5">
            {themes.map((item) => {
              const Icon = item.icon;
              const active = settings.theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateSettings({ theme: item.id })}
                  className={`flex h-12 items-center justify-center gap-2 rounded-2xl text-sm font-bold transition-all ${
                    active
                      ? 'bg-pocket-500 text-white shadow-xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Data Section */}
      <section aria-label="Data management">
        <h2 className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
          Data
        </h2>
        <div className="surface-card divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[24px]">
          <button
            type="button"
            onClick={onExportData}
            className="flex w-full items-center gap-3.5 px-4 py-4 text-left transition-colors hover:bg-[var(--bg-surface-muted)]/60 sm:px-5"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400">
              <Download className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">Export data</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Download {envelopeCount} envelopes and {transactionCount} transactions as JSON.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              envelopeCount > 0 || transactionCount > 0 ? setConfirmDemo(true) : onLoadDemo()
            }
            className="flex w-full items-center gap-3.5 px-4 py-4 text-left transition-colors hover:bg-[var(--bg-surface-muted)]/60 sm:px-5"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-pocket-50 text-pocket-600 dark:bg-pocket-900/35 dark:text-pocket-300">
              <Database className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">Load sample data</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Try PinkPocket with 5 preset envelopes and example weekly spending.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex w-full items-center gap-3.5 px-4 py-4 text-left transition-colors hover:bg-rose-50/70 dark:hover:bg-rose-950/25 sm:px-5"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              <Trash2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                Reset all data
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Permanently erase all envelopes, history, and settings on this device.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Honest Product Footer */}
      <footer className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 px-4 py-4 text-center text-xs leading-relaxed text-[var(--text-secondary)]">
        <p className="font-bold text-[var(--text-primary)]">PinkPocket · Digital Cash Envelopes</p>
        <p className="mt-1">
          PinkPocket is not a bank or wallet. It does not connect to your bank account or verify
          payments. All data lives locally on your device.
        </p>
      </footer>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={onResetAll}
        destructive
        title="Reset all data?"
        description="This will erase all your envelopes, transaction history, and settings from this device. This cannot be undone."
        confirmLabel="Reset everything"
      />

      <ConfirmDialog
        open={confirmDemo}
        onClose={() => setConfirmDemo(false)}
        onConfirm={onLoadDemo}
        title="Replace with sample data?"
        description="Loading sample data will replace your current envelopes and transactions with demo entries."
        confirmLabel="Load sample data"
      />
    </div>
  );
}
