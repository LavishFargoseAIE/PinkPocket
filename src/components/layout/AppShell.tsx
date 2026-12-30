import React from 'react';
import { NavTab } from '../../types';
import { BottomNav, DesktopSidebar } from './BottomNav';

interface AppShellProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  onQuickCreate: () => void;
  children: React.ReactNode;
}

export function AppShell({ activeTab, onChangeTab, onQuickCreate, children }: AppShellProps) {
  return (
    <div className="flex min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <DesktopSidebar
        activeTab={activeTab}
        onChangeTab={onChangeTab}
        onQuickCreate={onQuickCreate}
      />

      <main className="relative flex-1 overflow-x-hidden pb-28 md:pb-12">
        <div className="mx-auto w-full max-w-[680px] px-4 pt-5 pt-safe sm:px-6 md:max-w-[780px] md:px-10 md:pt-8">
          {children}
        </div>
      </main>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={onChangeTab}
        onQuickCreate={onQuickCreate}
      />
    </div>
  );
}
