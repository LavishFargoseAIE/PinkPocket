/**
 * All weekly calculations use the user's LOCAL timezone (Monday → Sunday by default).
 * Never uses UTC slices for day/week boundaries so IST and other offsets stay exact.
 */

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Returns local calendar day key: YYYY-MM-DD
 */
export function getLocalDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Returns the start of the local week (00:00:00.000) for a given date.
 * When startsOnMonday is true (default), Monday is day 0 and Sunday is day 6.
 */
export function getLocalWeekStart(date: Date, startsOnMonday = true): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const jsDay = d.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diff = startsOnMonday ? (jsDay === 0 ? -6 : 1 - jsDay) : -jsDay;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Returns the end of the local week (Sunday 23:59:59.999 when Monday-start).
 */
export function getLocalWeekEnd(date: Date, startsOnMonday = true): Date {
  const start = getLocalWeekStart(date, startsOnMonday);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
  return end;
}

/**
 * Stable week identifier in local timezone, e.g. "2026-W-2026-12-28".
 */
export function getWeekId(date: Date, startsOnMonday = true): string {
  return getLocalDayKey(getLocalWeekStart(date, startsOnMonday));
}

/**
 * Add whole weeks to a week-start date safely across DST transitions.
 */
export function addWeeks(weekStart: Date, weeks: number): Date {
  return new Date(
    weekStart.getFullYear(),
    weekStart.getMonth(),
    weekStart.getDate() + weeks * 7,
    0,
    0,
    0,
    0
  );
}

/**
 * Remaining days in the current week INCLUDING today (1 on Sunday, 7 on Monday).
 */
export function getDaysLeftInWeek(now: Date, startsOnMonday = true): number {
  const jsDay = now.getDay();
  if (startsOnMonday) {
    const dayIndex = jsDay === 0 ? 6 : jsDay - 1; // Mon=0 ... Sun=6
    return 7 - dayIndex;
  }
  return 7 - jsDay; // Sun=0 ... Sat=6
}

/**
 * Readable week label, e.g. "Dec 28 – Jan 3"
 */
export function formatWeekRange(date: Date, startsOnMonday = true): string {
  const start = getLocalWeekStart(date, startsOnMonday);
  const end = getLocalWeekEnd(date, startsOnMonday);
  const fmtMonthDay = new Intl.DateTimeFormat('en-IN', { month: 'short', day: 'numeric' });
  const fmtDay = new Intl.DateTimeFormat('en-IN', { day: 'numeric' });

  if (start.getMonth() === end.getMonth()) {
    return `${fmtMonthDay.format(start)} – ${fmtDay.format(end)}`;
  }
  return `${fmtMonthDay.format(start)} – ${fmtMonthDay.format(end)}`;
}

/**
 * Time-of-day greeting for the Home screen header.
 */
export function getGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/**
 * Groups label for transactions: "Today", "Yesterday", or "Mon, 28 Dec".
 */
export function getRelativeDayLabel(isoDate: string, now: Date = new Date()): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return 'Earlier';

  const dayKey = getLocalDayKey(d);
  const todayKey = getLocalDayKey(now);
  if (dayKey === todayKey) return 'Today';

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (dayKey === getLocalDayKey(yesterday)) return 'Yesterday';

  const sameYear = d.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(d);
}

export function formatTransactionTime(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function isSameLocalWeek(a: Date, b: Date, startsOnMonday = true): boolean {
  return getWeekId(a, startsOnMonday) === getWeekId(b, startsOnMonday);
}
