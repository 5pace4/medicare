import type { LocalDate, LocalTime } from './types';

/**
 * Civil (timezone-free) date math. Everything here works on `YYYY-MM-DD` strings via UTC day
 * numbers so it can never be affected by the device timezone or DST.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MS_PER_DAY = 86_400_000;

export interface CivilDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export function parseLocalDate(value: LocalDate): CivilDate {
  const m = DATE_RE.exec(value);
  if (!m) throw new Error(`Invalid local date: ${value}`);
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new Error(`Invalid local date: ${value}`);
  }
  return { year, month, day };
}

export function parseLocalTime(value: LocalTime): { hour: number; minute: number } {
  const m = TIME_RE.exec(value);
  if (!m) throw new Error(`Invalid local time: ${value}`);
  return { hour: Number(m[1]), minute: Number(m[2]) };
}

export function isValidLocalTime(value: string): boolean {
  return TIME_RE.test(value);
}

export function isValidLocalDate(value: string): boolean {
  try {
    parseLocalDate(value);
    return true;
  } catch {
    return false;
  }
}

/** Days since 1970-01-01 for a civil date. */
export function toDayNumber(value: LocalDate): number {
  const { year, month, day } = parseLocalDate(value);
  return Math.round(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

export function fromDayNumber(dayNumber: number): LocalDate {
  const d = new Date(dayNumber * MS_PER_DAY);
  const y = String(d.getUTCFullYear()).padStart(4, '0');
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(value: LocalDate, days: number): LocalDate {
  return fromDayNumber(toDayNumber(value) + days);
}

/** ISO weekday: 1 = Monday ... 7 = Sunday. */
export function isoWeekday(value: LocalDate): number {
  const dow = new Date(toDayNumber(value) * MS_PER_DAY).getUTCDay(); // 0 = Sunday
  return dow === 0 ? 7 : dow;
}

export function compareLocalDates(a: LocalDate, b: LocalDate): number {
  return toDayNumber(a) - toDayNumber(b);
}

/** `YYYY-MM-01` of the month containing `date`. */
export function startOfMonth(date: LocalDate): LocalDate {
  parseLocalDate(date);
  return `${date.slice(0, 7)}-01`;
}

/** Last day of the month containing `date`. */
export function endOfMonth(date: LocalDate): LocalDate {
  const { year, month } = parseLocalDate(date);
  const next =
    month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`;
  return fromDayNumber(toDayNumber(next) - 1);
}

/** First day of the month `delta` months away (negative = earlier). */
export function addMonths(date: LocalDate, delta: number): LocalDate {
  const { year, month } = parseLocalDate(date);
  const index = year * 12 + (month - 1) + delta;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`;
}
