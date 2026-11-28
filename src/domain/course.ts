/** Longest course the form accepts, in days. */
export const MAX_DURATION_DAYS = 365;

/**
 * Whole number of days from what was typed in the "number of days" box, or null when it is empty
 * or outside 1..MAX_DURATION_DAYS (so the form can ask again instead of guessing).
 */
export function parseDurationDays(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  if (digits === '') return null;
  const n = Number(digits);
  return n >= 1 && n <= MAX_DURATION_DAYS ? n : null;
}
