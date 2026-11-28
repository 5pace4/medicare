import { isValidLocalTime, parseLocalTime } from './civil-date';
import type { LocalTime } from './types';

const DAY_MIN = 24 * 60;

/** Add (or subtract) minutes to an `HH:mm` time, wrapping around midnight. Invalid input -> 08:00. */
export function shiftTime(time: LocalTime, deltaMinutes: number): LocalTime {
  const base = isValidLocalTime(time) ? parseLocalTime(time) : { hour: 8, minute: 0 };
  const total = (((base.hour * 60 + base.minute + deltaMinutes) % DAY_MIN) + DAY_MIN) % DAY_MIN;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Reads what someone typed into the hour or minute box. Digits only; a too-large number is
 * capped at `max` (typing 75 minutes gives 59). Empty or non-numeric text gives null, so the
 * caller can keep the previous value.
 */
export function parseTimePart(text: string, max: number): number | null {
  const digits = text.replace(/\D/g, '');
  if (digits === '') return null;
  return Math.min(Number(digits.slice(0, 2)), max);
}

/** `HH:mm` from separate parts, zero-padded. */
export function joinTime(hour: number, minute: number): LocalTime {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}
