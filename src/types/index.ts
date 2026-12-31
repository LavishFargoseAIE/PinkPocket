export type ThemeMode = 'light' | 'dark' | 'system';

export type NavTab = 'home' | 'activity' | 'envelopes' | 'settings';

export type EnvelopeTone =
  | 'rose'
  | 'peach'
  | 'amber'
  | 'sage'
  | 'sky'
  | 'lavender'
  | 'mint'
  | 'slate';

export interface Envelope {
  id: string;
  name: string;
  icon: string;
  weeklyBudget: number;
  createdAt: string;
  tone?: EnvelopeTone;
}

export interface Transaction {
  id: string;
  envelopeId: string;
  amount: number;
  note?: string;
  date: string;
  status: 'completed';
  /** Preserved snapshot so history stays readable if the envelope is deleted */
  envelopeName?: string;
  envelopeIcon?: string;
}

export interface Settings {
  defaultUpiId: string;
  defaultPayeeName: string;
  carryOver: boolean;
  theme: ThemeMode;
  weekStartsOnMonday: boolean;
  weeklyBudgetTarget?: number;
}

export interface PendingPayment {
  id: string;
  envelopeId: string;
  envelopeName: string;
  envelopeIcon: string;
  amount: number;
  note?: string;
  upiUrl?: string;
  createdAt: string;
  launched: boolean;
  method: 'upi' | 'manual';
  fallbackNeeded?: boolean;
  directApp?: DirectUpiApp;
}

export type DirectUpiApp = 'google-pay' | 'phonepe' | 'paytm';

export type SpendStatus = 'healthy' | 'warning' | 'critical' | 'empty';

export interface EnvelopeMetrics {
  envelope: Envelope;
  weekId: string;
  weeklyBudget: number;
  carryOverAmount: number;
  effectiveBudget: number;
  spentThisWeek: number;
  remaining: number;
  percentSpent: number;
  status: SpendStatus;
  safeToSpendToday: number;
  daysLeftInWeek: number;
}

export interface DashboardSummary {
  weekId: string;
  weekRangeLabel: string;
  daysLeftInWeek: number;
  totalWeeklyBudget: number;
  totalCarryOver: number;
  totalEffectiveBudget: number;
  totalSpent: number;
  totalRemaining: number;
  percentSpent: number;
  safeToSpendToday: number;
  envelopeCount: number;
  weeklyBudgetTarget?: number;
  unallocatedBudget?: number;
}

export interface AppStateData {
  envelopes: Envelope[];
  transactions: Transaction[];
  settings: Settings;
  onboardingComplete: boolean;
  pendingPayment: PendingPayment | null;
  lastSeenWeekId: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'warning' | 'error';
}
