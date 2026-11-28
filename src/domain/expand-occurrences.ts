import { TZDate } from '@date-fns/tz';

import {
  addDays,
  compareLocalDates,
  isoWeekday,
  parseLocalDate,
  parseLocalTime,
  toDayNumber,
} from './civil-date';
import type { EpochMs, LocalDate, LocalTime, ScheduleRule } from './types';

/**
 * Resolve a wall-clock moment in an IANA timezone to a UTC instant.
 *
 * DST behaviour (covered by tests):
 * - Gap (clock jumps forward, e.g. 02:30 does not exist): resolves forward by the gap length,
 *   so the dose still fires, shortly after the clock change.
 * - Overlap (clock repeats, e.g. 01:30 happens twice): resolves to the first (earlier) occurrence,
 *   so the dose fires once.
 */
export function wallClockToInstant(date: LocalDate, time: LocalTime, timeZone: string): EpochMs {
  const { year, month, day } = parseLocalDate(date);
  const { hour, minute } = parseLocalTime(time);
  return new TZDate(year, month - 1, day, hour, minute, 0, timeZone).getTime();
}

/** Does `rule` produce occurrences on this civil date? */
export function occursOn(rule: ScheduleRule, date: LocalDate): boolean {
  if (rule.repeatType === 'prn') return false;
  if (compareLocalDates(date, rule.startDate) < 0) return false;
  if (rule.endDate !== null && compareLocalDates(date, rule.endDate) > 0) return false;

  switch (rule.repeatType) {
    case 'daily':
      return true;
    case 'interval': {
      const n = Math.max(1, Math.floor(rule.repeatInterval));
      return (toDayNumber(date) - toDayNumber(rule.startDate)) % n === 0;
    }
    case 'weekdays':
      return rule.weekdays.includes(isoWeekday(date));
  }
}

/**
 * Expand a schedule into concrete dose instants for civil dates in [fromDate, toDate] inclusive.
 * Pure: depends only on its arguments. Result is sorted ascending and de-duplicated.
 */
export function expandOccurrences(
  rule: ScheduleRule,
  fromDate: LocalDate,
  toDate: LocalDate,
  timeZone: string,
): EpochMs[] {
  if (rule.repeatType === 'prn' || rule.times.length === 0) return [];

  const times = [...new Set(rule.times)].sort();
  const result = new Set<EpochMs>();
  const last = toDayNumber(toDate);

  for (let d = toDayNumber(fromDate); d <= last; d++) {
    const date = addDays(fromDate, d - toDayNumber(fromDate));
    if (!occursOn(rule, date)) continue;
    for (const time of times) {
      result.add(wallClockToInstant(date, time, timeZone));
    }
  }
  return [...result].sort((a, b) => a - b);
}
