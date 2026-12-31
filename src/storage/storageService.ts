import { DEFAULT_SETTINGS, inferToneForIcon } from '../constants/envelopes';
import {
  AppStateData,
  Envelope,
  EnvelopeTone,
  PendingPayment,
  Settings,
  ThemeMode,
  Transaction,
} from '../types';
import { getWeekId } from '../utils/dates';

const STORAGE_KEY = 'pinkpocket_v1_state';
const CORRUPTED_BACKUP_KEY = 'pinkpocket_v1_corrupted_backup';

const VALID_TONES = new Set<EnvelopeTone>([
  'rose',
  'peach',
  'amber',
  'sage',
  'sky',
  'lavender',
  'mint',
  'slate',
]);

const VALID_THEMES = new Set<ThemeMode>(['light', 'dark', 'system']);

// In-memory fallback when localStorage is blocked or unavailable (e.g. strict private browsing)
let memoryFallback: string | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeReadRaw(): { raw: string | null; storageAvailable: boolean } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { raw: memoryFallback, storageAvailable: false };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return { raw, storageAvailable: true };
  } catch {
    return { raw: memoryFallback, storageAvailable: false };
  }
}

function safeWriteRaw(value: string): boolean {
  memoryFallback = value;
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(STORAGE_KEY, value);
    return true;
  } catch {
    return false;
  }
}

function sanitizeEnvelope(item: unknown): Envelope | null {
  if (!isRecord(item)) return null;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  if (typeof item.name !== 'string' || !item.name.trim()) return null;
  if (typeof item.weeklyBudget !== 'number' || !Number.isFinite(item.weeklyBudget) || item.weeklyBudget < 0) {
    return null;
  }

  const icon = typeof item.icon === 'string' && item.icon.trim() ? item.icon.trim() : '💸';
  const createdAt =
    typeof item.createdAt === 'string' && !Number.isNaN(new Date(item.createdAt).getTime())
      ? item.createdAt
      : new Date().toISOString();
  const tone =
    typeof item.tone === 'string' && VALID_TONES.has(item.tone as EnvelopeTone)
      ? (item.tone as EnvelopeTone)
      : inferToneForIcon(icon);

  return {
    id: item.id,
    name: item.name.trim().slice(0, 40),
    icon,
    weeklyBudget: Math.round(item.weeklyBudget * 100) / 100,
    createdAt,
    tone,
  };
}

function sanitizeTransaction(item: unknown): Transaction | null {
  if (!isRecord(item)) return null;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  if (typeof item.envelopeId !== 'string' || !item.envelopeId.trim()) return null;
  if (typeof item.amount !== 'number' || !Number.isFinite(item.amount) || item.amount <= 0) {
    return null;
  }
  if (typeof item.date !== 'string' || Number.isNaN(new Date(item.date).getTime())) {
    return null;
  }

  return {
    id: item.id,
    envelopeId: item.envelopeId,
    amount: Math.round(item.amount * 100) / 100,
    note: typeof item.note === 'string' && item.note.trim() ? item.note.trim().slice(0, 100) : undefined,
    date: item.date,
    status: 'completed',
    envelopeName:
      typeof item.envelopeName === 'string' && item.envelopeName.trim()
        ? item.envelopeName.trim()
        : undefined,
    envelopeIcon:
      typeof item.envelopeIcon === 'string' && item.envelopeIcon.trim()
        ? item.envelopeIcon.trim()
        : undefined,
  };
}

function sanitizeSettings(item: unknown): Settings {
  if (!isRecord(item)) return { ...DEFAULT_SETTINGS };
  return {
    defaultUpiId:
      typeof item.defaultUpiId === 'string' && item.defaultUpiId.trim().toLowerCase() !== 'merchant@upi'
        ? item.defaultUpiId.trim()
        : DEFAULT_SETTINGS.defaultUpiId,
    defaultPayeeName:
      typeof item.defaultPayeeName === 'string'
        ? item.defaultPayeeName.trim()
        : DEFAULT_SETTINGS.defaultPayeeName,
    carryOver: typeof item.carryOver === 'boolean' ? item.carryOver : DEFAULT_SETTINGS.carryOver,
    theme:
      typeof item.theme === 'string' && VALID_THEMES.has(item.theme as ThemeMode)
        ? (item.theme as ThemeMode)
        : DEFAULT_SETTINGS.theme,
    weekStartsOnMonday:
      typeof item.weekStartsOnMonday === 'boolean'
        ? item.weekStartsOnMonday
        : DEFAULT_SETTINGS.weekStartsOnMonday,
    weeklyBudgetTarget:
      typeof item.weeklyBudgetTarget === 'number' &&
      Number.isFinite(item.weeklyBudgetTarget) &&
      item.weeklyBudgetTarget > 0
        ? Math.round(item.weeklyBudgetTarget * 100) / 100
        : undefined,
  };
}

function sanitizePendingPayment(item: unknown): PendingPayment | null {
  if (!isRecord(item)) return null;
  if (typeof item.id !== 'string' || typeof item.envelopeId !== 'string') return null;
  if (typeof item.amount !== 'number' || !Number.isFinite(item.amount) || item.amount <= 0) return null;
  if (typeof item.createdAt !== 'string' || Number.isNaN(new Date(item.createdAt).getTime())) return null;

  return {
    id: item.id,
    envelopeId: item.envelopeId,
    envelopeName: typeof item.envelopeName === 'string' ? item.envelopeName : 'Envelope',
    envelopeIcon: typeof item.envelopeIcon === 'string' ? item.envelopeIcon : '💸',
    amount: Math.round(item.amount * 100) / 100,
    note: typeof item.note === 'string' ? item.note : undefined,
    upiUrl: typeof item.upiUrl === 'string' ? item.upiUrl : undefined,
    createdAt: item.createdAt,
    launched: Boolean(item.launched),
    method: item.method === 'manual' ? 'manual' : 'upi',
    fallbackNeeded: Boolean(item.fallbackNeeded),
    directApp: item.directApp === 'google-pay' || item.directApp === 'phonepe' || item.directApp === 'paytm'
      ? item.directApp : undefined,
  };
}

export function createInitialState(): AppStateData {
  return {
    envelopes: [],
    transactions: [],
    settings: { ...DEFAULT_SETTINGS },
    onboardingComplete: false,
    pendingPayment: null,
    lastSeenWeekId: getWeekId(new Date(), true),
  };
}

export interface LoadResult {
  state: AppStateData;
  recoveredFromCorruption: boolean;
  storageAvailable: boolean;
}

export function loadAppState(): LoadResult {
  const { raw, storageAvailable } = safeReadRaw();
  if (!raw) {
    return {
      state: createInitialState(),
      recoveredFromCorruption: false,
      storageAvailable,
    };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      throw new Error('Root state is not an object');
    }

    const envelopes = Array.isArray(parsed.envelopes)
      ? parsed.envelopes.map(sanitizeEnvelope).filter((e): e is Envelope => e !== null)
      : [];

    const transactions = Array.isArray(parsed.transactions)
      ? parsed.transactions
          .map(sanitizeTransaction)
          .filter((t): t is Transaction => t !== null)
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      : [];

    const settings = sanitizeSettings(parsed.settings);
    const onboardingComplete = Boolean(parsed.onboardingComplete);
    const pendingPayment = sanitizePendingPayment(parsed.pendingPayment);
    const lastSeenWeekId =
      typeof parsed.lastSeenWeekId === 'string' && parsed.lastSeenWeekId.trim()
        ? parsed.lastSeenWeekId
        : getWeekId(new Date(), settings.weekStartsOnMonday);

    return {
      state: {
        envelopes,
        transactions,
        settings,
        onboardingComplete,
        pendingPayment,
        lastSeenWeekId,
      },
      recoveredFromCorruption: false,
      storageAvailable,
    };
  } catch {
    // Preserve corrupted payload for safety and recover cleanly without crashing
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(CORRUPTED_BACKUP_KEY, raw);
      }
    } catch {
      // Ignore secondary storage errors
    }
    const fresh = createInitialState();
    safeWriteRaw(JSON.stringify(fresh));
    return {
      state: fresh,
      recoveredFromCorruption: true,
      storageAvailable,
    };
  }
}

export function saveAppState(state: AppStateData): boolean {
  try {
    const serialized = JSON.stringify(state);
    return safeWriteRaw(serialized);
  } catch {
    return false;
  }
}

export function clearAppState(): void {
  memoryFallback = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function exportAppDataJson(state: AppStateData): string {
  return JSON.stringify(
    {
      app: 'PinkPocket',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      envelopes: state.envelopes,
      transactions: state.transactions,
      settings: state.settings,
    },
    null,
    2
  );
}

/**
 * Storage service abstraction so a backend sync layer can replace this later
 * without changing UI components.
 */
export const storageService = {
  load: loadAppState,
  save: saveAppState,
  clear: clearAppState,
  exportJson: exportAppDataJson,
};
