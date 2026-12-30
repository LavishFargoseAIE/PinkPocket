import { Home, List, Plus, Settings, WalletCards } from 'lucide-react';
import { NavTab } from '../../types';

interface NavItem {
  id: NavTab;
  label: string;
  icon: typeof Home;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'activity', label: 'Activity', icon: List },
  { id: 'envelopes', label: 'Envelopes', icon: WalletCards },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface BottomNavProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  onQuickCreate: () => void;
}

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-xl md:hidden pb-safe"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 px-2 pt-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`group flex flex-col items-center justify-center gap-1 rounded-2xl py-2 transition-colors ${
                active
                  ? 'text-pocket-600 dark:text-pocket-400'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span
                className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? 'bg-pocket-100/90 dark:bg-pocket-900/45' : ''
                }`}
              >
                <Icon className="h-[20px] w-[20px]" strokeWidth={active ? 2.4 : 1.9} />
              </span>
              <span className={`text-[11px] leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function DesktopSidebar({ activeTab, onChangeTab, onQuickCreate }: BottomNavProps) {
  return (
    <aside className="hidden md:flex md:w-[252px] md:shrink-0 md:flex-col md:justify-between md:border-r md:border-[var(--border-subtle)] md:bg-[var(--bg-surface)]/70 md:px-4 md:py-6 md:backdrop-blur-md">
      <div>
        {/* Brand mark */}
        <div className="mb-7 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-pocket-400 to-pocket-600 text-white shadow-sm">
            <WalletCards className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-[16px] font-extrabold tracking-tight text-[var(--text-primary)]">
              PinkPocket
            </p>
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              Digital Cash Envelopes
            </p>
          </div>
        </div>

        {/* Navigation links */}
        <nav aria-label="Primary navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-sm transition-colors ${
                  active
                    ? 'bg-pocket-50 font-bold text-pocket-700 dark:bg-pocket-900/35 dark:text-pocket-300'
                    : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={active ? 2.3 : 1.9} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onQuickCreate}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-pocket-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-pocket-600 active:scale-[0.98]"
        >
          <Plus className="h-4.5 w-4.5" strokeWidth={2.5} />
          <span>New Envelope</span>
        </button>
      </div>

      {/* Trust badge */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-3.5">
        <p className="text-[11px] font-semibold text-[var(--text-primary)]">
          Private by design
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          No bank link needed. Your data stays on this device only.
        </p>
      </div>
    </aside>
  );
}
