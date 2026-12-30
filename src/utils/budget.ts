import {
  DashboardSummary,
  Envelope,
  EnvelopeMetrics,
  Settings,
  SpendStatus,
  Transaction,
} from '../types';
import {
  addWeeks,
  formatWeekRange,
  getDaysLeftInWeek,
  getLocalWeekStart,
  getWeekId,
} from './dates';

/**
 * Determines the visual status tier for an envelope based on percent spent.
 *   0–50%:  healthy (normal)
 *  50–80%:  warning (subtle warning)
 *  80–99%:  critical (strong warning)
 *   100%+:  empty
 */
export function getSpendStatus(percentSpent: number, remaining: number): SpendStatus {
  if (remaining <= 0 || percentSpent >= 100) return 'empty';
  if (percentSpent >= 80) return 'critical';
  if (percentSpent >= 50) return 'warning';
  return 'healthy';
}

export function getStatusLabel(status: SpendStatus): string {
  switch (status) {
    case 'empty':
      return 'Envelope empty';
    case 'critical':
      return 'Almost empty';
    case 'warning':
      return 'Watch pace';
    case 'healthy':
      return 'On track';
  }
}

/**
 * Computes weekly metrics for a single envelope including optional carryover
 * from previous completed weeks.
 */
export function calculateEnvelopeMetrics(
  envelope: Envelope,
  transactions: Transaction[],
  settings: Pick<Settings, 'carryOver' | 'weekStartsOnMonday'>,
  now: Date = new Date()
): EnvelopeMetrics {
  const startsOnMonday = settings.weekStartsOnMonday ?? true;
  const currentWeekStart = getLocalWeekStart(now, startsOnMonday);
  const currentWeekId = getWeekId(now, startsOnMonday);
  const daysLeftInWeek = getDaysLeftInWeek(now, startsOnMonday);

  // Sum transactions for this envelope grouped by local weekId
  const spendByWeek = new Map<string, number>();
  let earliestTxWeekStart: Date | null = null;

  for (const tx of transactions) {
    if (tx.envelopeId !== envelope.id || tx.status !== 'completed') continue;
    const txDate = new Date(tx.date);
    if (Number.isNaN(txDate.getTime())) continue;
    const txWeekStart = getLocalWeekStart(txDate, startsOnMonday);
    const txWeekId = getWeekId(txDate, startsOnMonday);
    spendByWeek.set(txWeekId, (spendByWeek.get(txWeekId) ?? 0) + tx.amount);

    if (!earliestTxWeekStart || txWeekStart < earliestTxWeekStart) {
      earliestTxWeekStart = txWeekStart;
    }
  }

  let carryOverAmount = 0;

  if (settings.carryOver) {
    const createdDate = new Date(envelope.createdAt);
    const createdWeekStart = Number.isNaN(createdDate.getTime())
      ? currentWeekStart
      : getLocalWeekStart(createdDate, startsOnMonday);

    let cursor = createdWeekStart;
    if (earliestTxWeekStart && earliestTxWeekStart < cursor) {
      cursor = earliestTxWeekStart;
    }

    // Safety cap: roll forward up to 104 prior weeks max
    const maxPriorStart = addWeeks(currentWeekStart, -104);
    if (cursor < maxPriorStart) {
      cursor = maxPriorStart;
    }

    while (cursor < currentWeekStart) {
      const wId = getWeekId(cursor, startsOnMonday);
      const spent = spendByWeek.get(wId) ?? 0;
      const available = envelope.weeklyBudget + carryOverAmount;
      carryOverAmount = Math.max(0, available - spent);
      cursor = addWeeks(cursor, 1);
    }
  }

  const weeklyBudget = Math.max(0, envelope.weeklyBudget);
  const effectiveBudget = weeklyBudget + carryOverAmount;
  const spentThisWeek = Math.round((spendByWeek.get(currentWeekId) ?? 0) * 100) / 100;
  const remaining = Math.max(0, Math.round((effectiveBudget - spentThisWeek) * 100) / 100);
  const percentSpent =
    effectiveBudget > 0 ? Math.min(100, (spentThisWeek / effectiveBudget) * 100) : spentThisWeek > 0 ? 100 : 100;

  const status = getSpendStatus(percentSpent, remaining);
  const safeToSpendToday = daysLeftInWeek > 0 ? Math.floor(remaining / daysLeftInWeek) : 0;

  return {
    envelope,
    weekId: currentWeekId,
    weeklyBudget,
    carryOverAmount,
    effectiveBudget,
    spentThisWeek,
    remaining,
    percentSpent,
    status,
    safeToSpendToday,
    daysLeftInWeek,
  };
}

/**
 * Computes the overall dashboard weekly summary across all envelopes.
 */
export function calculateDashboardSummary(
  envelopeMetrics: EnvelopeMetrics[],
  settings: Pick<Settings, 'weekStartsOnMonday'>,
  now: Date = new Date()
): DashboardSummary {
  const startsOnMonday = settings.weekStartsOnMonday ?? true;
  const weekId = getWeekId(now, startsOnMonday);
  const daysLeftInWeek = getDaysLeftInWeek(now, startsOnMonday);
  const weekRangeLabel = formatWeekRange(now, startsOnMonday);

  const totalWeeklyBudget = envelopeMetrics.reduce((acc, m) => acc + m.weeklyBudget, 0);
  const totalCarryOver = envelopeMetrics.reduce((acc, m) => acc + m.carryOverAmount, 0);
  const totalEffectiveBudget = envelopeMetrics.reduce((acc, m) => acc + m.effectiveBudget, 0);
  const totalSpent = envelopeMetrics.reduce((acc, m) => acc + m.spentThisWeek, 0);
  const totalRemaining = envelopeMetrics.reduce((acc, m) => acc + m.remaining, 0);
  const percentSpent =
    totalEffectiveBudget > 0 ? Math.min(100, (totalSpent / totalEffectiveBudget) * 100) : 0;
  const safeToSpendToday = daysLeftInWeek > 0 ? Math.floor(totalRemaining / daysLeftInWeek) : 0;

  return {
    weekId,
    weekRangeLabel,
    daysLeftInWeek,
    totalWeeklyBudget,
    totalCarryOver,
    totalEffectiveBudget,
    totalSpent,
    totalRemaining,
    percentSpent,
    safeToSpendToday,
    envelopeCount: envelopeMetrics.length,
  };
}
