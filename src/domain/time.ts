import { TZDate } from '@date-fns/tz';

import { fromDayNumber, toDayNumber } from './civil-date';
import { wallClockToInstant } from './expand-occurrences';
import type { EpochMs, LocalDate } from './types';

/** Civil date of an instant as seen in `timeZone`. */
export function instantToLocalDate(instant: EpochMs, timeZone: string): LocalDate {
  const d = new TZDate(instant, timeZone);
  const y = String(d.getFullYear()).padStart(4, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Wall-clock `HH:mm` of an instant as seen in `timeZone`. */
export function instantToLocalTime(instant: EpochMs, timeZone: string): string {
  const d = new TZDate(instant, timeZone);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** [start, end) instants of a civil day. Handles 23h/25h DST days correctly. */
export function localDayBounds(
  date: LocalDate,
  timeZone: string,
): { start: EpochMs; end: EpochMs } {
  const next = fromDayNumber(toDayNumber(date) + 1);
  return {
    start: wallClockToInstant(date, '00:00', timeZone),
    end: wallClockToInstant(next, '00:00', timeZone),
  };
}
