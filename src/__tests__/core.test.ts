import { describe, expect, it } from 'vitest';
import {
  calculateDashboardSummary,
  calculateEnvelopeMetrics,
  getSpendStatus,
  scaleEnvelopesToBudget,
} from '../utils/budget';
import { formatINR, formatUpiAmount, parseAmountInput } from '../utils/currency';
import { getDaysLeftInWeek, getLocalWeekStart, getWeekId } from '../utils/dates';
import { buildUpiUrl, isValidUpiId, parseUpiQr } from '../utils/upi';
import { loadAppState, saveAppState } from '../storage/storageService';
import { Envelope, Transaction } from '../types';

describe('currency utils', () => {
  it('formats Indian Rupees with Indian numbering system', () => {
    expect(formatINR(350)).toBe('₹350');
    expect(formatINR(1650)).toBe('₹1,650');
    expect(formatINR(5700)).toBe('₹5,700');
    expect(formatINR(125000)).toBe('₹1,25,000');
    expect(formatINR(0)).toBe('₹0');
  });

  it('parses user rupee inputs safely', () => {
    expect(parseAmountInput('350')).toBe(350);
    expect(parseAmountInput('₹1,650')).toBe(1650);
    expect(parseAmountInput('  ')).toBeNaN();
    expect(parseAmountInput('abc')).toBeNaN();
  });

  it('formats UPI amounts without commas', () => {
    expect(formatUpiAmount(350)).toBe('350');
    expect(formatUpiAmount(125.5)).toBe('125.50');
    expect(formatUpiAmount(1200)).toBe('1200');
  });
});

describe('local week date calculations', () => {
  it('starts week on Monday and ends on Sunday', () => {
    // Wed Dec 30, 2026
    const wed = new Date(2026, 11, 30, 22, 35);
    const start = getLocalWeekStart(wed, true);
    expect(start.getFullYear()).toBe(2026);
    expect(start.getMonth()).toBe(11);
    expect(start.getDate()).toBe(28); // Monday Dec 28, 2026
    expect(getDaysLeftInWeek(wed, true)).toBe(5); // Wed, Thu, Fri, Sat, Sun

    // Sunday Jan 3, 2027 should still belong to the Dec 28 week
    const sun = new Date(2027, 0, 3, 23, 50);
    expect(getWeekId(sun, true)).toBe('2026-12-28');
    expect(getDaysLeftInWeek(sun, true)).toBe(1);

    // Monday Jan 4, 2027 starts a fresh week
    const nextMon = new Date(2027, 0, 4, 0, 5);
    expect(getWeekId(nextMon, true)).toBe('2027-01-04');
    expect(getDaysLeftInWeek(nextMon, true)).toBe(7);
  });
});

describe('weekly budget and carryover calculations', () => {
  const envelope: Envelope = {
    id: 'env_food',
    name: 'Food',
    icon: '🍔',
    weeklyBudget: 2000,
    createdAt: new Date(2026, 11, 21, 9, 0).toISOString(), // Mon Dec 21, 2026
  };

  const transactions: Transaction[] = [
    // Previous week (Mon Dec 21 - Sun Dec 27): spent ₹1,500 -> ₹500 unused
    {
      id: 'tx_prev',
      envelopeId: 'env_food',
      amount: 1500,
      note: 'Groceries',
      date: new Date(2026, 11, 23, 12, 0).toISOString(),
      status: 'completed',
    },
    // Current week (Mon Dec 28 - Sun Jan 3): spent ₹350
    {
      id: 'tx_curr',
      envelopeId: 'env_food',
      amount: 350,
      note: "McDonald's",
      date: new Date(2026, 11, 30, 13, 0).toISOString(),
      status: 'completed',
    },
  ];

  const wed = new Date(2026, 11, 30, 15, 0);

  it('resets weekly budget cleanly when carryover is OFF', () => {
    const metrics = calculateEnvelopeMetrics(
      envelope,
      transactions,
      { carryOver: false, weekStartsOnMonday: true },
      wed
    );
    expect(metrics.carryOverAmount).toBe(0);
    expect(metrics.effectiveBudget).toBe(2000);
    expect(metrics.spentThisWeek).toBe(350);
    expect(metrics.remaining).toBe(1650);
    expect(metrics.safeToSpendToday).toBe(330); // 1650 / 5 days
    expect(metrics.status).toBe('healthy');
  });

  it('carries over unused money from previous week when carryover is ON', () => {
    const metrics = calculateEnvelopeMetrics(
      envelope,
      transactions,
      { carryOver: true, weekStartsOnMonday: true },
      wed
    );
    expect(metrics.carryOverAmount).toBe(500);
    expect(metrics.effectiveBudget).toBe(2500);
    expect(metrics.spentThisWeek).toBe(350);
    expect(metrics.remaining).toBe(2150);
    expect(metrics.safeToSpendToday).toBe(430); // 2150 / 5 days
  });

  it('computes accurate spend status tiers', () => {
    expect(getSpendStatus(25, 1500)).toBe('healthy');
    expect(getSpendStatus(50, 500)).toBe('warning');
    expect(getSpendStatus(79.9, 201)).toBe('warning');
    expect(getSpendStatus(80, 200)).toBe('critical');
    expect(getSpendStatus(100, 0)).toBe('empty');
  });

  it('summarizes totals across envelopes correctly', () => {
    const m1 = calculateEnvelopeMetrics(
      envelope,
      transactions,
      { carryOver: false, weekStartsOnMonday: true },
      wed
    );
    const travel: Envelope = {
      id: 'env_travel',
      name: 'Travel',
      icon: '🚕',
      weeklyBudget: 1000,
      createdAt: new Date(2026, 11, 28, 9, 0).toISOString(),
    };
    const m2 = calculateEnvelopeMetrics(
      travel,
      [],
      { carryOver: false, weekStartsOnMonday: true },
      wed
    );
    const summary = calculateDashboardSummary([m1, m2], { weekStartsOnMonday: true }, wed);
    expect(summary.totalWeeklyBudget).toBe(3000);
    expect(summary.totalSpent).toBe(350);
    expect(summary.totalRemaining).toBe(2650);
    expect(summary.envelopeCount).toBe(2);
    expect(summary.safeToSpendToday).toBe(530); // 2650 / 5
  });

  it('tracks custom weekly budget target and unallocated difference', () => {
    const m1 = calculateEnvelopeMetrics(
      envelope,
      transactions,
      { carryOver: false, weekStartsOnMonday: true },
      wed
    );
    const summary = calculateDashboardSummary(
      [m1],
      { weekStartsOnMonday: true, weeklyBudgetTarget: 3500 },
      wed
    );
    expect(summary.weeklyBudgetTarget).toBe(3500);
    expect(summary.unallocatedBudget).toBe(1500); // 3500 - 2000

    const overSummary = calculateDashboardSummary(
      [m1],
      { weekStartsOnMonday: true, weeklyBudgetTarget: 1500 },
      wed
    );
    expect(overSummary.unallocatedBudget).toBe(-500); // 1500 - 2000
  });

  it('scales envelopes proportionally to match new weekly budget exactly', () => {
    const envs: Envelope[] = [
      { id: '1', name: 'Food', icon: '🍔', weeklyBudget: 2000, createdAt: new Date().toISOString() },
      { id: '2', name: 'Travel', icon: '🚕', weeklyBudget: 1000, createdAt: new Date().toISOString() },
      { id: '3', name: 'Fun', icon: '🎮', weeklyBudget: 500, createdAt: new Date().toISOString() },
    ];
    const scaled = scaleEnvelopesToBudget(envs, 7000);
    expect(scaled.reduce((s, e) => s + e.weeklyBudget, 0)).toBe(7000);
    expect(scaled[0].weeklyBudget).toBe(4000);
    expect(scaled[1].weeklyBudget).toBe(2000);
    expect(scaled[2].weeklyBudget).toBe(1000);
  });
});

describe('UPI deep link builder and validator', () => {
  it('validates UPI IDs accurately', () => {
    expect(isValidUpiId('merchant@upi')).toBe(true);
    expect(isValidUpiId('rohit.sharma@okicici')).toBe(true);
    expect(isValidUpiId('invalid')).toBe(false);
    expect(isValidUpiId('@bank')).toBe(false);
    expect(isValidUpiId('a@123')).toBe(false);
  });

  it('constructs standard upi://pay deep link with INR', () => {
    const url = buildUpiUrl({
      payeeUpiId: 'merchant@upi',
      payeeName: 'Cafe Coffee',
      amount: 350,
      note: 'Latte & toast',
    });
    expect(url).toBe('upi://pay?pa=merchant@upi&pn=Cafe%20Coffee&am=350&cu=INR&tn=Latte%20%26%20toast');
  });

  it('parses merchant UPI QR codes and plain UPI IDs safely', () => {
    expect(
      parseUpiQr('upi://pay?pa=cafe.day@okaxis&pn=Cafe+Coffee+Day&am=245.50&cu=INR&tn=Latte')
    ).toEqual({
      upiId: 'cafe.day@okaxis',
      payeeName: 'Cafe Coffee Day',
      amount: 245.5,
      note: 'Latte',
    });

    expect(parseUpiQr('UPI://PAY?pa=chai.shop@ybl&pn=Sharma%20Tea&cu=INR')).toEqual({
      upiId: 'chai.shop@ybl',
      payeeName: 'Sharma Tea',
    });

    expect(parseUpiQr('rohit@okhdfcbank')).toEqual({
      upiId: 'rohit@okhdfcbank',
      payeeName: 'Rohit',
    });

    expect(parseUpiQr('https://example.com/not-upi')).toBeNull();
    expect(parseUpiQr('upi://pay?pn=MissingAddress')).toBeNull();
  });
});

describe('storage resilience', () => {
  it('falls back safely in memory when window.localStorage is absent', () => {
    const saved = saveAppState({
      envelopes: [
        {
          id: 'e1',
          name: 'Food',
          icon: '🍔',
          weeklyBudget: 2000,
          createdAt: new Date().toISOString(),
        },
      ],
      transactions: [],
      settings: {
        defaultUpiId: 'merchant@upi',
        defaultPayeeName: 'Merchant',
        carryOver: false,
        theme: 'system',
        weekStartsOnMonday: true,
      },
      onboardingComplete: true,
      pendingPayment: null,
      lastSeenWeekId: '2026-12-28',
    });
    expect(typeof saved).toBe('boolean');
    const loaded = loadAppState();
    expect(loaded.state.envelopes).toHaveLength(1);
    expect(loaded.state.envelopes[0].name).toBe('Food');
  });

  it('recovers cleanly without crashing from corrupted localStorage JSON', () => {
    const store = new Map<string, string>();
    store.set('pinkpocket_v1_state', '{corrupted-json!!!');
    const mockLocalStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };
    const origWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: mockLocalStorage },
      configurable: true,
    });
    try {
      const recovered = loadAppState();
      expect(recovered.recoveredFromCorruption).toBe(true);
      expect(recovered.state.envelopes).toEqual([]);
      expect(recovered.state.onboardingComplete).toBe(false);
      // Corrupted raw payload is safely backed up
      expect(store.get('pinkpocket_v1_corrupted_backup')).toBe('{corrupted-json!!!');
    } finally {
      Object.defineProperty(globalThis, 'window', {
        value: origWindow,
        configurable: true,
      });
    }
  });
});
