import { formatUpiAmount } from './currency';

const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,64}$/;

export function isValidUpiId(upiId: string): boolean {
  const trimmed = upiId.trim();
  if (!trimmed) return false;
  return UPI_ID_REGEX.test(trimmed);
}

export interface UpiPaymentParams {
  payeeUpiId: string;
  payeeName: string;
  amount: number;
  note?: string;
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
