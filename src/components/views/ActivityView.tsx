import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Envelope, Transaction } from '../../types';
import { formatINR } from '../../utils/currency';
import { formatTransactionTime, getLocalDayKey, getRelativeDayLabel } from '../../utils/dates';
import { EmptyState } from '../ui/EmptyState';

interface ActivityViewProps {
  transactions: Transaction[];
  envelopes: Envelope[];
  now: Date;
}

export function ActivityView({ transactions, envelopes, now }: ActivityViewProps) {
  const [selectedEnvelopeId, setSelectedEnvelopeId] = useState<string>('all');
  const [query, setQuery] = useState('');

  const envelopeMap = useMemo(() => {
    const map = new Map<string, Envelope>();
    for (const env of envelopes) map.set(env.id, env);
    return map;
  }, [envelopes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (selectedEnvelopeId !== 'all' && tx.envelopeId !== selectedEnvelopeId) return false;
      if (!q) return true;
      const env = envelopeMap.get(tx.envelopeId);
      const envName = (env?.name ?? tx.envelopeName ?? '').toLowerCase();
      const note = (tx.note ?? '').toLowerCase();
      return envName.includes(q) || note.includes(q);
    });
  }, [transactions, selectedEnvelopeId, query, envelopeMap]);

  const grouped = useMemo(() => {
    const groups: { key: string; label: string; items: Transaction[]; dayTotal: number }[] = [];
    const indexByKey = new Map<string, number>();

    for (const tx of filtered) {
      const d = new Date(tx.date);
      const key = Number.isNaN(d.getTime()) ? 'unknown' : getLocalDayKey(d);
      let idx = indexByKey.get(key);
      if (idx === undefined) {
        idx = groups.length;
        indexByKey.set(key, idx);
        groups.push({
          key,
          label: getRelativeDayLabel(tx.date, now),
          items: [],
          dayTotal: 0,
        });
      }
      groups[idx].items.push(tx);
      groups[idx].dayTotal += tx.amount;
    }

    return groups;
  }, [filtered, now]);

  const totalFiltered = filtered.reduce((sum, tx) => sum + tx.amount, 0);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">
          Spending Log
        </p>
        <div className="mt-0.5 flex items-baseline justify-between gap-3">
          <h1 className="text-[28px] font-extrabold tracking-tight text-[var(--text-primary)] sm:text-[32px]">
            Activity
          </h1>
          {filtered.length > 0 && (
            <span className="tabular-nums text-sm font-bold text-[var(--text-secondary)]">
              {formatINR(totalFiltered)} total
            </span>
          )}
        </div>
      </header>

      {/* Search & Filter chips */}
      {transactions.length > 0 && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes or envelopes..."
              aria-label="Search transactions"
              className="h-11 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-9 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-pocket-500 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {envelopes.length > 0 && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedEnvelopeId('all')}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  selectedEnvelopeId === 'all'
                    ? 'bg-pocket-500 text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                All
              </button>
              {envelopes.map((env) => (
                <button
                  key={env.id}
                  type="button"
                  onClick={() => setSelectedEnvelopeId(env.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    selectedEnvelopeId === env.id
                      ? 'bg-pocket-500 text-white'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span aria-hidden="true">{env.icon}</span>
                  {env.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Transaction groups */}
      {transactions.length === 0 ? (
        <EmptyState
          emoji="🧾"
          title="No spending yet."
          description="Your transactions will appear here once you confirm a payment."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          emoji="🔍"
          title="No matching transactions."
          description="Try clearing your search or selecting another envelope."
        />
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <section key={group.key} aria-label={group.label}>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--text-secondary)]">
                  {group.label}
                </h2>
                <span className="tabular-nums text-[11px] font-semibold text-[var(--text-muted)]">
                  - {formatINR(group.dayTotal)}
                </span>
              </div>

              <ul className="surface-card divide-y divide-[var(--border-subtle)] overflow-hidden rounded-[24px]">
                {group.items.map((tx) => {
                  const env = envelopeMap.get(tx.envelopeId);
                  const envName = env?.name ?? tx.envelopeName ?? 'Envelope';
                  const envIcon = env?.icon ?? tx.envelopeIcon ?? '💸';
                  const isRemoved = !env;

                  return (
                    <li
                      key={tx.id}
                      className="flex items-center gap-3.5 px-4 py-3.5 sm:px-5"
                    >
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-surface-muted)] text-xl"
                        aria-hidden="true"
                      >
                        {envIcon}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-xs font-bold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                            {envName}
                          </p>
                          {isRemoved && (
                            <span className="rounded-full bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                              Deleted
                            </span>
                          )}
                        </div>
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {tx.note || 'Payment'}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {formatTransactionTime(tx.date)}
                        </p>
                      </div>

                      <span className="tabular-nums shrink-0 text-[15px] font-extrabold text-[var(--text-primary)]">
                        - {formatINR(tx.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
