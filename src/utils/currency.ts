const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/**
 * Formats a number in Indian Rupees with Indian numbering system (e.g. ₹1,25,000).
 */
export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const rounded = showDecimals ? abs : Math.round(abs);
  const formatted = showDecimals
    ? inrDecimalFormatter.format(rounded)
    : inrFormatter.format(rounded);
  return `${isNegative ? '-' : ''}₹${formatted}`;
}

/**
 * Parses a numeric rupee input string safely.
 */
export function parseAmountInput(raw: string): number {
  const cleaned = raw.replace(/[,₹\s]/g, '').trim();
  if (!cleaned) return NaN;
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return NaN;
  return Math.round(value * 100) / 100;
}

/**
 * Formats an amount for UPI `am` query parameter (up to 2 decimal places, no commas).
 */
export function formatUpiAmount(amount: number): string {
  const safe = Math.max(0, Math.round(amount * 100) / 100);
  return Number.isInteger(safe) ? String(safe) : safe.toFixed(2);
}
