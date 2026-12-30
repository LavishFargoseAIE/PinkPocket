import { Envelope, EnvelopeTone, Settings, Transaction } from '../types';
import { getLocalWeekStart } from '../utils/dates';

export interface IconPreset {
  emoji: string;
  label: string;
  shortLabel?: string;
  defaultTone: EnvelopeTone;
}

export const ENVELOPE_ICON_PRESETS: IconPreset[] = [
  { emoji: '🍔', label: 'Food', defaultTone: 'peach' },
  { emoji: '🚕', label: 'Travel', defaultTone: 'sky' },
  { emoji: '🎮', label: 'Entertainment', shortLabel: 'Fun', defaultTone: 'lavender' },
  { emoji: '🛍️', label: 'Shopping', defaultTone: 'rose' },
  { emoji: '☕', label: 'Personal', defaultTone: 'amber' },
  { emoji: '🏠', label: 'Bills', defaultTone: 'slate' },
  { emoji: '📚', label: 'Education', shortLabel: 'Study', defaultTone: 'sky' },
  { emoji: '💪', label: 'Fitness', defaultTone: 'mint' },
  { emoji: '🎁', label: 'Gifts', defaultTone: 'rose' },
  { emoji: '💻', label: 'Subscriptions', shortLabel: 'Subs', defaultTone: 'lavender' },
];

export interface ToneStyle {
  id: EnvelopeTone;
  label: string;
  swatch: string;
  cardBg: string;
  iconBg: string;
  accentText: string;
  borderTint: string;
  barFill: string;
}

export const ENVELOPE_TONES: Record<EnvelopeTone, ToneStyle> = {
  rose: {
    id: 'rose',
    label: 'Blush',
    swatch: '#e54c78',
    cardBg: 'from-[#fff2f6] via-white to-white dark:from-[#291a22] dark:via-[#1b181e] dark:to-[#1b181e]',
    iconBg: 'bg-[#ffe1ea] dark:bg-[#3d2130]',
    accentText: 'text-[#c92a59] dark:text-[#ff8fb1]',
    borderTint: 'border-[#f9d1de] dark:border-[#492839]',
    barFill: 'bg-[#e54c78]',
  },
  peach: {
    id: 'peach',
    label: 'Peach',
    swatch: '#e66c45',
    cardBg: 'from-[#fff4ee] via-white to-white dark:from-[#291e1a] dark:via-[#1b181e] dark:to-[#1b181e]',
    iconBg: 'bg-[#ffe4d6] dark:bg-[#3d281f]',
    accentText: 'text-[#c54e29] dark:text-[#ffa585]',
    borderTint: 'border-[#f9d9c8] dark:border-[#4b3125]',
    barFill: 'bg-[#e66c45]',
  },
  amber: {
    id: 'amber',
    label: 'Honey',
    swatch: '#d6901c',
    cardBg: 'from-[#fff8ea] via-white to-white dark:from-[#262016] dark:via-[#1b181e] dark:to-[#1b181e]',
    iconBg: 'bg-[#ffefc8] dark:bg-[#3a2f1a]',
    accentText: 'text-[#9e6508] dark:text-[#f7c56b]',
    borderTint: 'border-[#f7e2b5] dark:border-[#47381f]',
    barFill: 'bg-[#d99420]',
  },
  sage: {
    id: 'sage',
    label: 'Sage',
    swatch: '#3a9b75',
    cardBg: 'from-[#effaf5] via-white to-white dark:from-[#162520] dark:via-[#1b181e] dark:to-[#1b181e]',
    iconBg: 'bg-[#d7f2e6] dark:bg-[#1e372d]',
    accentText: 'text-[#207354] dark:text-[#78d7b2]',
    borderTint: 'border-[#c6ebd9] dark:border-[#244437]',
    barFill: 'bg-[#369873]',
  },
  mint: {
    id: 'mint',
    label: 'Mint',
    swatch: '#1f9d97',
    cardBg: 'from-[#edfafa] via-white to-white dark:from-[#152425] dark:via-[#1b181e] dark:to-[#1b181e]',
    iconBg: 'bg-[#d1f1f0] dark:bg-[#1d3637]',
    accentText: 'text-[#156f6b] dark:text-[#6ad6d1]',
    borderTint: 'border-[#bee7e6] dark:border-[#244344]',
    barFill: 'bg-[#1f9d97]',
  },
  sky: {
    id: 'sky',
    label: 'Sky',
    swatch: '#3d82d6',
    cardBg: 'from-[#eff6ff] via-white to-white dark:from-[#17202d] dark:via-[#1b181e] dark:to-[#1b181e]',
    iconBg: 'bg-[#dbeafe] dark:bg-[#203047]',
    accentText: 'text-[#255da3] dark:text-[#86b9f9]',
    borderTint: 'border-[#c9e0fd] dark:border-[#273a56]',
    barFill: 'bg-[#3d82d6]',
  },
  lavender: {
    id: 'lavender',
    label: 'Lilac',
    swatch: '#7c5cd6',
    cardBg: 'from-[#f5f2ff] via-white to-white dark:from-[#201b2e] dark:via-[#1b181e] dark:to-[#1b181e]',
    iconBg: 'bg-[#e7e0ff] dark:bg-[#2e2647]',
    accentText: 'text-[#5b3cb5] dark:text-[#b7a0ff]',
    borderTint: 'border-[#dbd2fd] dark:border-[#392e58]',
    barFill: 'bg-[#7c5cd6]',
  },
  slate: {
    id: 'slate',
    label: 'Stone',
    swatch: '#6b6570',
    cardBg: 'from-[#f6f4f5] via-white to-white dark:from-[#211f24] dark:via-[#1b181e] dark:to-[#1b181e]',
    iconBg: 'bg-[#e9e4e7] dark:bg-[#312d35]',
    accentText: 'text-[#504954] dark:text-[#c7bfc9]',
    borderTint: 'border-[#dfd9dc] dark:border-[#3d3842]',
    barFill: 'bg-[#756d7a]',
  },
};

export const TONE_LIST = Object.values(ENVELOPE_TONES);

export interface SuggestedEnvelope {
  name: string;
  icon: string;
  weeklyBudget: number;
  tone: EnvelopeTone;
  selected: boolean;
}

export const SUGGESTED_ENVELOPES: SuggestedEnvelope[] = [
  { name: 'Food', icon: '🍔', weeklyBudget: 2000, tone: 'peach', selected: true },
  { name: 'Travel', icon: '🚕', weeklyBudget: 1000, tone: 'sky', selected: true },
  { name: 'Entertainment', icon: '🎮', weeklyBudget: 500, tone: 'lavender', selected: true },
  { name: 'Shopping', icon: '🛍️', weeklyBudget: 1500, tone: 'rose', selected: true },
  { name: 'Personal', icon: '☕', weeklyBudget: 700, tone: 'amber', selected: false },
];

export const DEFAULT_SETTINGS: Settings = {
  defaultUpiId: 'merchant@upi',
  defaultPayeeName: 'Merchant',
  carryOver: false,
  theme: 'system',
  weekStartsOnMonday: true,
};

export function inferToneForIcon(icon: string): EnvelopeTone {
  const match = ENVELOPE_ICON_PRESETS.find((p) => p.emoji === icon);
  return match?.defaultTone ?? 'rose';
}

export function createDemoData(now: Date = new Date()): {
  envelopes: Envelope[];
  transactions: Transaction[];
} {
  const weekStart = getLocalWeekStart(now);
  const createdLastWeek = new Date(weekStart);
  createdLastWeek.setDate(createdLastWeek.getDate() - 7);
  const createdIso = createdLastWeek.toISOString();

  const envelopes: Envelope[] = [
    { id: 'env_food', name: 'Food', icon: '🍔', weeklyBudget: 2000, createdAt: createdIso, tone: 'peach' },
    { id: 'env_travel', name: 'Travel', icon: '🚕', weeklyBudget: 1000, createdAt: createdIso, tone: 'sky' },
    { id: 'env_ent', name: 'Entertainment', icon: '🎮', weeklyBudget: 500, createdAt: createdIso, tone: 'lavender' },
    { id: 'env_shop', name: 'Shopping', icon: '🛍️', weeklyBudget: 1500, createdAt: createdIso, tone: 'rose' },
    { id: 'env_personal', name: 'Personal', icon: '☕', weeklyBudget: 700, createdAt: createdIso, tone: 'amber' },
  ];

  // Put realistic transactions inside the current local week & previous week
  const today = new Date(now);
  today.setHours(Math.min(today.getHours(), 20), 15, 0, 0);

  const inCurrentWeek = (daysBack: number, hour: number, minute: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysBack);
    d.setHours(hour, minute, 0, 0);
    if (d < weekStart) {
      const clamped = new Date(weekStart);
      clamped.setHours(hour, minute, 0, 0);
      return clamped;
    }
    return d;
  };

  const prevWeekDay = (offsetFromPrevMonday: number, hour: number) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() - 7 + offsetFromPrevMonday);
    d.setHours(hour, 20, 0, 0);
    return d;
  };

  const transactions: Transaction[] = [
    {
      id: 'tx_demo_1',
      envelopeId: 'env_food',
      envelopeName: 'Food',
      envelopeIcon: '🍔',
      amount: 350,
      note: "McDonald's",
      date: today.toISOString(),
      status: 'completed',
    },
    {
      id: 'tx_demo_2',
      envelopeId: 'env_travel',
      envelopeName: 'Travel',
      envelopeIcon: '🚕',
      amount: 180,
      note: 'Uber',
      date: new Date(Math.max(today.getTime() - 2 * 60 * 60 * 1000, weekStart.getTime())).toISOString(),
      status: 'completed',
    },
    {
      id: 'tx_demo_3',
      envelopeId: 'env_ent',
      envelopeName: 'Entertainment',
      envelopeIcon: '🎮',
      amount: 199,
      note: 'Streaming pass',
      date: inCurrentWeek(1, 19, 40).toISOString(),
      status: 'completed',
    },
    {
      id: 'tx_demo_4',
      envelopeId: 'env_food',
      envelopeName: 'Food',
      envelopeIcon: '🍔',
      amount: 420,
      note: 'Dinner bowl',
      date: inCurrentWeek(1, 13, 10).toISOString(),
      status: 'completed',
    },
    {
      id: 'tx_demo_5',
      envelopeId: 'env_personal',
      envelopeName: 'Personal',
      envelopeIcon: '☕',
      amount: 260,
      note: 'Third Wave Coffee',
      date: inCurrentWeek(2, 11, 5).toISOString(),
      status: 'completed',
    },
    {
      id: 'tx_demo_6',
      envelopeId: 'env_shop',
      envelopeName: 'Shopping',
      envelopeIcon: '🛍️',
      amount: 1290,
      note: 'Uniqlo essentials',
      date: inCurrentWeek(2, 16, 45).toISOString(),
      status: 'completed',
    },
    // Previous week transactions (demonstrates carryover when toggled ON & keeps history!)
    {
      id: 'tx_demo_prev_1',
      envelopeId: 'env_food',
      envelopeName: 'Food',
      envelopeIcon: '🍔',
      amount: 1550,
      note: 'Weekly groceries & lunch',
      date: prevWeekDay(3, 18).toISOString(),
      status: 'completed',
    },
    {
      id: 'tx_demo_prev_2',
      envelopeId: 'env_travel',
      envelopeName: 'Travel',
      envelopeIcon: '🚕',
      amount: 640,
      note: 'Metro & auto rides',
      date: prevWeekDay(5, 14).toISOString(),
      status: 'completed',
    },
    {
      id: 'tx_demo_prev_3',
      envelopeId: 'env_ent',
      envelopeName: 'Entertainment',
      envelopeIcon: '🎮',
      amount: 450,
      note: 'Movie night',
      date: prevWeekDay(6, 20).toISOString(),
      status: 'completed',
    },
    {
      id: 'tx_demo_prev_4',
      envelopeId: 'env_shop',
      envelopeName: 'Shopping',
      envelopeIcon: '🛍️',
      amount: 1500,
      note: 'Sneakers',
      date: prevWeekDay(2, 17).toISOString(),
      status: 'completed',
    },
    {
      id: 'tx_demo_prev_5',
      envelopeId: 'env_personal',
      envelopeName: 'Personal',
      envelopeIcon: '☕',
      amount: 550,
      note: 'Salon & coffee',
      date: prevWeekDay(4, 15).toISOString(),
      status: 'completed',
    },
  ];

  return { envelopes, transactions };
}
