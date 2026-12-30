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
  paymentUri?: string;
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
  if (!/^upi:\/\/pay\?/i.test(trimmed) || /[\u0000-\u001f\u007f]/.test(trimmed) || trimmed.includes('#')) {
    return null;
  }

  const queryIndex = trimmed.indexOf('?');
  if (queryIndex === -1) return null;

  const queryString = trimmed.slice(queryIndex + 1).split('#')[0];
  const pairs = new Map<string, string>();
  for (const [rawKey, rawValue] of new URLSearchParams(queryString)) {
    const key = rawKey.toLowerCase();
    if (!key || pairs.has(key)) return null;
    pairs.set(key, rawValue.trim());
  }

  const upiId = pairs.get('pa') ?? '';
  if (!isValidUpiId(upiId)) return null;
  if (pairs.has('cu') && pairs.get('cu')?.toUpperCase() !== 'INR') return null;

  const rawPn = pairs.get('pn');
  const fallbackName = upiId.split('@')[0].replace(/[._-]+/g, ' ').trim();
  const payeeName =
    rawPn ||
    (fallbackName ? fallbackName.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Merchant');

  const rawAm = pairs.get('am');
  let amount: number | undefined;
  if (rawAm) {
    if (!/^\d+(\.\d{1,2})?$/.test(rawAm)) return null;
    const num = Number(rawAm);
    if (!Number.isFinite(num) || num <= 0) return null;
    amount = num;
  }

  const note = pairs.get('tn')?.slice(0, 80) || undefined;

  return {
    upiId,
    payeeName,
    ...(amount !== undefined ? { amount } : {}),
    ...(note ? { note } : {}),
  };
}

/** Keep merchant parameters and signatures from the scanned QR intact. */
export function buildQrUpiUrl(paymentUri: string, amount: number): string | null {
  const parsed = parseUpiQr(paymentUri);
  const original = paymentUri.trim();
  if (!parsed || !/^upi:\/\/pay\?/i.test(original) || !Number.isFinite(amount) || amount <= 0) return null;
  if (parsed.amount !== undefined) {
    return formatUpiAmount(parsed.amount) === formatUpiAmount(amount) ? original : null;
  }
  const query = new URLSearchParams(original.slice(original.indexOf('?') + 1));
  // A signature may cover the amount, so signed requests must be used as supplied.
  if ([...query.keys()].some((key) => key.toLowerCase() === 'sign')) return null;
  const base = original.slice(0, original.indexOf('?') + 1);
  const parts = original.slice(base.length).split('&').filter((part) => {
    const key = new URLSearchParams(part).keys().next().value?.toLowerCase();
    return part && key !== 'am' && key !== 'cu';
  });
  return `${base}${parts.join('&')}&am=${formatUpiAmount(amount)}&cu=INR`;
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
