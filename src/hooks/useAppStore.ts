import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createDemoData, inferToneForIcon } from '../constants/envelopes';
import { createInitialState, storageService } from '../storage/storageService';
import {
  AppStateData,
  DirectUpiApp,
  Envelope,
  EnvelopeMetrics,
  EnvelopeTone,
  PendingPayment,
  Settings,
  ToastMessage,
  Transaction,
} from '../types';
import {
  calculateDashboardSummary,
  calculateEnvelopeMetrics,
  scaleEnvelopesToBudget,
} from '../utils/budget';
import { getLocalDayKey, getWeekId } from '../utils/dates';
import { createId } from '../utils/id';
import { buildUpiUrl } from '../utils/upi';
import { openDirectUpiApp } from '../utils/directUpi';

export interface CreateEnvelopeInput {
  name: string;
  icon: string;
  weeklyBudget: number;
  tone?: EnvelopeTone;
}

export interface StartPaymentInput {
  envelope: Envelope;
  amount: number;
  note?: string;
  upiId?: string;
  payeeName?: string;
  paymentUrl?: string;
}

export function useAppStore() {
  const initialLoad = useMemo(() => storageService.load(), []);
  const [state, setState] = useState<AppStateData>(initialLoad.state);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [showConfirmPayment, setShowConfirmPayment] = useState<boolean>(
    Boolean(initialLoad.state.pendingPayment)
  );
  const [lastCompletedTx, setLastCompletedTx] = useState<{
    tx: Transaction;
    envelopeName: string;
    envelopeIcon: string;
    newRemaining: number;
  } | null>(null);
  const [storageWarningShown, setStorageWarningShown] = useState(false);

  // Track a live clock snapshot so midnight / new-week boundaries update gracefully
  const [now, setNow] = useState<Date>(() => new Date());
  const dayKeyRef = useRef<string>(getLocalDayKey(now));
  const didMountSaveRef = useRef(false);
  const appLeftForUpiRef = useRef(false);
  const fallbackTimerRef = useRef<number | null>(null);

  const pushToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'default') => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Show one-time recovery/availability notices
  useEffect(() => {
    if (storageWarningShown) return;
    if (initialLoad.recoveredFromCorruption) {
      pushToast('Saved data looked corrupted, so we safely reset it.', 'warning');
      setStorageWarningShown(true);
    } else if (!initialLoad.storageAvailable) {
      pushToast('Local storage is unavailable. Changes apply for this session only.', 'warning');
      setStorageWarningShown(true);
    }
  }, [initialLoad.recoveredFromCorruption, initialLoad.storageAvailable, pushToast, storageWarningShown]);

  // Persist state changes cleanly (skipping redundant initial mount write)
  useEffect(() => {
    if (!didMountSaveRef.current) {
      didMountSaveRef.current = true;
      return;
    }
    storageService.save(state);
  }, [state]);

  // Apply light / dark / system theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const useDark =
        state.settings.theme === 'dark' ||
        (state.settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', useDark);

      const metas = document.querySelectorAll('meta[name="theme-color"]');
      metas.forEach((meta) => meta.setAttribute('content', useDark ? '#121014' : '#FAF7F5'));
    };

    applyTheme();
    if (state.settings.theme === 'system') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [state.settings.theme]);

  // Refresh current date only when the local day actually changes & detect week rollover
  useEffect(() => {
    const syncClockIfNeeded = () => {
      const freshNow = new Date();
      const freshDayKey = getLocalDayKey(freshNow);
      if (freshDayKey !== dayKeyRef.current) {
        dayKeyRef.current = freshDayKey;
        setNow(freshNow);
      }

      const currentWeekId = getWeekId(freshNow, state.settings.weekStartsOnMonday);
      if (
        state.onboardingComplete &&
        state.envelopes.length > 0 &&
        state.lastSeenWeekId &&
        state.lastSeenWeekId !== currentWeekId
      ) {
        setState((prev) => ({ ...prev, lastSeenWeekId: currentWeekId }));
        pushToast(
          state.settings.carryOver
            ? 'New week started — unused money carried over.'
            : 'New week started — your envelopes have refreshed.',
          'success'
        );
      }
    };

    const handleResume = () => {
      syncClockIfNeeded();

      if (state.pendingPayment && appLeftForUpiRef.current) {
        appLeftForUpiRef.current = false;
        if (fallbackTimerRef.current !== null) {
          window.clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
        setShowConfirmPayment(true);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && state.pendingPayment) {
        appLeftForUpiRef.current = true;
        if (fallbackTimerRef.current !== null) {
          window.clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
      } else if (document.visibilityState === 'visible') {
        handleResume();
      }
    };

    const handleBlur = () => {
      if (state.pendingPayment) {
        appLeftForUpiRef.current = true;
      }
    };

    const interval = window.setInterval(syncClockIfNeeded, 60_000);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleResume);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('blur', handleBlur);
    };
  }, [state.pendingPayment, state.onboardingComplete, state.envelopes.length, state.lastSeenWeekId, state.settings.weekStartsOnMonday, state.settings.carryOver, pushToast]);

  // Derived weekly metrics & summary
  const envelopeMetrics = useMemo<EnvelopeMetrics[]>(() => {
    return state.envelopes.map((env) =>
      calculateEnvelopeMetrics(env, state.transactions, state.settings, now)
    );
  }, [state.envelopes, state.transactions, state.settings, now]);

  const metricsById = useMemo(() => {
    const map = new Map<string, EnvelopeMetrics>();
    for (const m of envelopeMetrics) {
      map.set(m.envelope.id, m);
    }
    return map;
  }, [envelopeMetrics]);

  const summary = useMemo(() => {
    return calculateDashboardSummary(envelopeMetrics, state.settings, now);
  }, [envelopeMetrics, state.settings, now]);

  const transactionsByEnvelope = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const tx of state.transactions) {
      const list = map.get(tx.envelopeId) ?? [];
      list.push(tx);
      map.set(tx.envelopeId, list);
    }
    return map;
  }, [state.transactions]);

  // Actions
  const completeOnboarding = useCallback(
    (initialEnvelopes: CreateEnvelopeInput[]) => {
      const nowIso = new Date().toISOString();
      const envelopes: Envelope[] = initialEnvelopes
        .filter((e) => e.name.trim() && Number.isFinite(e.weeklyBudget) && e.weeklyBudget > 0)
        .map((e) => ({
          id: createId('env'),
          name: e.name.trim().slice(0, 40),
          icon: e.icon || '💸',
          weeklyBudget: Math.round(e.weeklyBudget * 100) / 100,
          createdAt: nowIso,
          tone: e.tone ?? inferToneForIcon(e.icon),
        }));

      setState((prev) => ({
        ...prev,
        envelopes,
        onboardingComplete: true,
        lastSeenWeekId: getWeekId(new Date(), prev.settings.weekStartsOnMonday),
      }));

      if (envelopes.length > 0) {
        pushToast(
          `Created ${envelopes.length} ${envelopes.length === 1 ? 'envelope' : 'envelopes'}. Ready to budget!`,
          'success'
        );
      }
    },
    [pushToast]
  );

  const createEnvelope = useCallback(
    (input: CreateEnvelopeInput): Envelope => {
      const newEnv: Envelope = {
        id: createId('env'),
        name: input.name.trim().slice(0, 40),
        icon: input.icon || '💸',
        weeklyBudget: Math.round(Math.max(0, input.weeklyBudget) * 100) / 100,
        createdAt: new Date().toISOString(),
        tone: input.tone ?? inferToneForIcon(input.icon),
      };
      setState((prev) => ({
        ...prev,
        envelopes: [...prev.envelopes, newEnv],
      }));
      pushToast(`"${newEnv.name}" envelope created`, 'success');
      return newEnv;
    },
    [pushToast]
  );

  const updateEnvelope = useCallback(
    (id: string, updates: Partial<Pick<Envelope, 'name' | 'icon' | 'weeklyBudget' | 'tone'>>) => {
      setState((prev) => ({
        ...prev,
        envelopes: prev.envelopes.map((env) => {
          if (env.id !== id) return env;
          return {
            ...env,
            ...(updates.name !== undefined ? { name: updates.name.trim().slice(0, 40) } : {}),
            ...(updates.icon !== undefined ? { icon: updates.icon } : {}),
            ...(updates.weeklyBudget !== undefined
              ? { weeklyBudget: Math.round(Math.max(0, updates.weeklyBudget) * 100) / 100 }
              : {}),
            ...(updates.tone !== undefined ? { tone: updates.tone } : {}),
          };
        }),
      }));
      pushToast('Envelope updated', 'success');
    },
    [pushToast]
  );

  const deleteEnvelope = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.envelopes.find((e) => e.id === id);
        if (!target) return prev;
        // Preserve transaction history by keeping all transactions with snapshot labels
        const preservedTransactions = prev.transactions.map((tx) =>
          tx.envelopeId === id
            ? {
                ...tx,
                envelopeName: tx.envelopeName ?? target.name,
                envelopeIcon: tx.envelopeIcon ?? target.icon,
              }
            : tx
        );
        return {
          ...prev,
          envelopes: prev.envelopes.filter((e) => e.id !== id),
          transactions: preservedTransactions,
          pendingPayment: prev.pendingPayment?.envelopeId === id ? null : prev.pendingPayment,
        };
      });
      pushToast('Envelope removed. Past history is kept in Activity.');
    },
    [pushToast]
  );

  const launchUpiPayment = useCallback(
    ({ envelope, amount, note, upiId, payeeName, paymentUrl }: StartPaymentInput): PendingPayment => {
      const targetUpiId = (upiId ?? state.settings.defaultUpiId).trim();
      const targetPayeeName = (payeeName ?? state.settings.defaultPayeeName).trim() || 'Merchant';
      const upiUrl = paymentUrl ?? buildUpiUrl({
        payeeUpiId: targetUpiId,
        payeeName: targetPayeeName,
        amount,
        note,
      });

      const pending: PendingPayment = {
        id: createId('pay'),
        envelopeId: envelope.id,
        envelopeName: envelope.name,
        envelopeIcon: envelope.icon,
        amount: Math.round(amount * 100) / 100,
        note: note?.trim() || undefined,
        upiUrl,
        createdAt: new Date().toISOString(),
        launched: true,
        method: 'upi',
        fallbackNeeded: false,
      };

      appLeftForUpiRef.current = false;
      setState((prev) => ({
        ...prev,
        pendingPayment: pending,
      }));
      setLastCompletedTx(null);

      // Attempt launching UPI deep link safely
      try {
        const anchor = document.createElement('a');
        anchor.href = upiUrl;
        anchor.style.display = 'none';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      } catch {
        // Handled cleanly by fallback timer below
      }

      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }

      // If the page stays visible/focused after ~1.1s, the device likely couldn't open a UPI app
      fallbackTimerRef.current = window.setTimeout(() => {
        fallbackTimerRef.current = null;
        if (!appLeftForUpiRef.current && document.visibilityState === 'visible') {
          setState((prev) =>
            prev.pendingPayment && prev.pendingPayment.id === pending.id
              ? { ...prev, pendingPayment: { ...prev.pendingPayment, fallbackNeeded: true } }
              : prev
          );
        }
        setShowConfirmPayment(true);
      }, 1100);

      return pending;
    },
    [state.settings.defaultUpiId, state.settings.defaultPayeeName]
  );

  const startDirectPayment = useCallback(
    ({ envelope, amount, note, app }: Pick<StartPaymentInput, 'envelope' | 'amount' | 'note'> & { app: DirectUpiApp }) => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      const next = {
        ...state,
        pendingPayment: {
          id: createId('pay'),
          envelopeId: envelope.id,
          envelopeName: envelope.name,
          envelopeIcon: envelope.icon,
          amount: Math.round(amount * 100) / 100,
          note: note?.trim() || undefined,
          createdAt: new Date().toISOString(),
          launched: false,
          method: 'manual' as const,
          directApp: app,
        },
      };
      // Save before leaving the browser so confirmation survives a reload.
      storageService.save(next);
      setState(next);
      setLastCompletedTx(null);
      setShowConfirmPayment(true);
      openDirectUpiApp(app);
    },
    [state]
  );

  const recordPaymentDirectly = useCallback(
    ({ envelope, amount, note }: Pick<StartPaymentInput, 'envelope' | 'amount' | 'note'>) => {
      const tx: Transaction = {
        id: createId('tx'),
        envelopeId: envelope.id,
        envelopeName: envelope.name,
        envelopeIcon: envelope.icon,
        amount: Math.round(amount * 100) / 100,
        note: note?.trim() || undefined,
        date: new Date().toISOString(),
        status: 'completed',
      };

      setState((prev) => {
        const nextTransactions = [tx, ...prev.transactions];
        const envMetrics = calculateEnvelopeMetrics(
          envelope,
          nextTransactions,
          prev.settings,
          new Date()
        );
        setLastCompletedTx({
          tx,
          envelopeName: envelope.name,
          envelopeIcon: envelope.icon,
          newRemaining: envMetrics.remaining,
        });
        return {
          ...prev,
          transactions: nextTransactions,
          pendingPayment: null,
        };
      });

      setShowConfirmPayment(true);
    },
    []
  );

  const confirmPendingPayment = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    setState((prev) => {
      const pending = prev.pendingPayment;
      if (!pending) return prev;

      const env = prev.envelopes.find((e) => e.id === pending.envelopeId);
      const tx: Transaction = {
        id: createId('tx'),
        envelopeId: pending.envelopeId,
        envelopeName: env?.name ?? pending.envelopeName,
        envelopeIcon: env?.icon ?? pending.envelopeIcon,
        amount: pending.amount,
        note: pending.note,
        date: new Date().toISOString(),
        status: 'completed',
      };

      const nextTransactions = [tx, ...prev.transactions];
      const newRemaining = env
        ? calculateEnvelopeMetrics(env, nextTransactions, prev.settings, new Date()).remaining
        : 0;

      setLastCompletedTx({
        tx,
        envelopeName: env?.name ?? pending.envelopeName,
        envelopeIcon: env?.icon ?? pending.envelopeIcon,
        newRemaining,
      });

      return {
        ...prev,
        transactions: nextTransactions,
        pendingPayment: null,
      };
    });
  }, []);

  const cancelPendingPayment = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    appLeftForUpiRef.current = false;
    setState((prev) => ({
      ...prev,
      pendingPayment: null,
    }));
    setLastCompletedTx(null);
    setShowConfirmPayment(false);
    pushToast('Payment record cancelled. Your envelope balance is unchanged.');
  }, [pushToast]);

  const closeConfirmPaymentSheet = useCallback(() => {
    setShowConfirmPayment(false);
    setLastCompletedTx(null);
  }, []);

  const updateSettings = useCallback(
    (partial: Partial<Settings>) => {
      setState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...partial,
        },
      }));
    },
    []
  );

  const setWeeklyBudget = useCallback(
    (target: number | undefined, options?: { scaleEnvelopes?: boolean }) => {
      const normalized =
        target !== undefined && Number.isFinite(target) && target > 0
          ? Math.round(target * 100) / 100
          : undefined;

      setState((prev) => {
        const shouldScale =
          Boolean(options?.scaleEnvelopes) &&
          normalized !== undefined &&
          prev.envelopes.length > 0;
        const nextEnvelopes = shouldScale
          ? scaleEnvelopesToBudget(prev.envelopes, normalized)
          : prev.envelopes;

        return {
          ...prev,
          envelopes: nextEnvelopes,
          settings: {
            ...prev.settings,
            weeklyBudgetTarget: normalized,
          },
        };
      });

      if (normalized === undefined) {
        pushToast('Weekly budget now matches your envelope total.');
      } else if (options?.scaleEnvelopes) {
        pushToast('Weekly budget updated & envelopes scaled.', 'success');
      } else {
        pushToast('Weekly budget updated.', 'success');
      }
    },
    [pushToast]
  );

  const loadDemoData = useCallback(() => {
    const demo = createDemoData(new Date());
    setState((prev) => ({
      ...prev,
      envelopes: demo.envelopes,
      transactions: demo.transactions,
      onboardingComplete: true,
      pendingPayment: null,
      lastSeenWeekId: getWeekId(new Date(), prev.settings.weekStartsOnMonday),
    }));
    pushToast('Loaded sample envelopes & transactions.', 'success');
  }, [pushToast]);

  const resetAllData = useCallback(() => {
    storageService.clear();
    const fresh = createInitialState();
    fresh.onboardingComplete = false;
    setState(fresh);
    setShowConfirmPayment(false);
    setLastCompletedTx(null);
    pushToast('All local data cleared.');
  }, [pushToast]);

  const exportData = useCallback(() => {
    const json = storageService.exportJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pinkpocket-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast('Backup downloaded as JSON.', 'success');
  }, [state, pushToast]);

  return {
    state,
    now,
    envelopeMetrics,
    metricsById,
    summary,
    transactionsByEnvelope,
    toasts,
    dismissToast,
    pushToast,
    showConfirmPayment,
    lastCompletedTx,
    completeOnboarding,
    createEnvelope,
    updateEnvelope,
    deleteEnvelope,
    launchUpiPayment,
    startDirectPayment,
    recordPaymentDirectly,
    confirmPendingPayment,
    cancelPendingPayment,
    closeConfirmPaymentSheet,
    updateSettings,
    setWeeklyBudget,
    loadDemoData,
    resetAllData,
    exportData,
  };
}
