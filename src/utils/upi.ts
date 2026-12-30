import { formatUpiAmount } from './currency';

const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,64}$/;

export function isValidUpiId(upiId: string): boolean {
  const trimmed = upiId.trim();
  if (!trimmed) return false;
  return UPI_ID_REGEX.test(trimmed);
}

/** The example shipped by earlier versions is not a configured recipient. */
export function isConfiguredUpiId(upiId: string): boolean {
  return isValidUpiId(upiId) && upiId.trim().toLowerCase() !== 'merchant@upi';
}

export interface UpiPaymentParams {
  payeeUpiId: string;
  payeeName: string;
  amount: number;
  note?: string;
}

export interface ParsedUpiQr {
  upiId: string;
  payeeName: string;
  amount?: number;
  note?: string;
}

function safeDecodeParam(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, '%20')).trim();
  } catch {
    return value.replace(/\+/g, ' ').trim();
  }
}

/**
 * Parses a scanned UPI QR code payload (`upi://pay?pa=...&pn=...&am=...&tn=...&cu=INR`)
 * or a plain UPI ID (`name@bank`). Returns null if the QR is not a valid UPI payment code.
 */
export function parseUpiQr(rawText: string): ParsedUpiQr | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Handle plain UPI ID strings directly
  if (isValidUpiId(trimmed)) {
    const fallbackName = trimmed.split('@')[0].replace(/[._-]+/g, ' ').trim();
    return {
      upiId: trimmed,
      payeeName: fallbackName
        ? fallbackName.replace(/\b\w/g, (c) => c.toUpperCase())
        : 'Merchant',
    };
  }

  // Handle standard upi://pay?... QR payloads (case-insensitive scheme/host)
  if (!/^upi:\/\/pay\b/i.test(trimmed)) {
    return null;
  }

  const queryIndex = trimmed.indexOf('?');
  if (queryIndex === -1) return null;

  const queryString = trimmed.slice(queryIndex + 1).split('#')[0];
  const pairs = new Map<string, string>();
  for (const segment of queryString.split('&')) {
    if (!segment) continue;
    const eqIdx = segment.indexOf('=');
    if (eqIdx === -1) continue;
    const key = segment.slice(0, eqIdx).trim().toLowerCase();
    const val = safeDecodeParam(segment.slice(eqIdx + 1));
    if (key && val) {
      pairs.set(key, val);
    }
  }

  const upiId = pairs.get('pa') ?? '';
  if (!isValidUpiId(upiId)) return null;

  const rawPn = pairs.get('pn');
  const fallbackName = upiId.split('@')[0].replace(/[._-]+/g, ' ').trim();
  const payeeName =
    rawPn ||
    (fallbackName ? fallbackName.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Merchant');

  const rawAm = pairs.get('am');
  let amount: number | undefined;
  if (rawAm) {
    const num = Number(rawAm.replace(/[,₹\s]/g, ''));
    if (Number.isFinite(num) && num > 0) {
      amount = Math.round(num * 100) / 100;
    }
  }

  const note = pairs.get('tn')?.slice(0, 80) || undefined;

  return {
    upiId,
    payeeName,
    ...(amount !== undefined ? { amount } : {}),
    ...(note ? { note } : {}),
  };
}

/**
 * Constructs a standard UPI deep-link intent URL:
 * upi://pay?pa=...&pn=...&am=...&cu=INR
 *
 * Uses encodeURIComponent while preserving `@` in `pa` for maximum compatibility
 * across Indian UPI apps (GPay, PhonePe, Paytm, BHIM).
 */
export function buildUpiUrl({ payeeUpiId, payeeName, amount, note }: UpiPaymentParams): string {
  const cleanPa = payeeUpiId.trim();
  const cleanPn = payeeName.trim() || 'Merchant';
  const cleanAm = formatUpiAmount(amount);

  const encodedPa = encodeURIComponent(cleanPa).replace(/%40/g, '@');
  const params = [
    `pa=${encodedPa}`,
    `pn=${encodeURIComponent(cleanPn)}`,
    `am=${encodeURIComponent(cleanAm)}`,
    'cu=INR',
  ];

  const cleanNote = note?.trim();
  if (cleanNote) {
    params.push(`tn=${encodeURIComponent(cleanNote.slice(0, 80))}`);
  }

  return `upi://pay?${params.join('&')}`;
}
