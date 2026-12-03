import { addDays, isoWeekday } from '@/domain/civil-date';
import type { DoctorPlace } from '@/domain/doctors';
import type { LocalDate } from '@/domain/types';
import { formatLocalDate, localizeDigits } from '@/lib/format';

/** A known Sunday, used to get the localized short name of weekday 0 to 6. */
const A_SUNDAY: LocalDate = '2026-11-29';

/** The week as people in Bangladesh read it: Saturday first. */
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;

export function weekdayLabel(day: number): string {
  return formatLocalDate(addDays(A_SUNDAY, day), 'weekdayShort');
}

/** Weekday number (0 = Sunday) of a local date. */
export function weekdayOf(date: LocalDate): number {
  return isoWeekday(date) % 7;
}

/** "Sat Mon Wed" */
export function chamberDays(place: DoctorPlace): string {
  return WEEK_ORDER.filter((d) => place.days.includes(d))
    .map(weekdayLabel)
    .join(' ');
}

/** "17:00–21:00" */
export function chamberTime(place: DoctorPlace): string {
  return `${localizeDigits(place.opens)}–${localizeDigits(place.closes)}`;
}

/** One or two letters for the round avatar: "Dr. Anika Rahman" gives "AR". */
export function doctorInitials(name: string): string {
  const words = name
    .replace(/^(prof\.?|dr\.?|ডা\.?)\s*/i, '')
    .split(/\s+/)
    .filter(Boolean);
  const letter = (w: string | undefined) => Array.from(w ?? '')[0] ?? '';
  const first = letter(words[0]);
  const last = words.length > 1 ? letter(words[words.length - 1]) : '';
  return (first + last).toUpperCase();
}
