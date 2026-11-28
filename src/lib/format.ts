import { parseLocalDate } from '@/domain/civil-date';
import type { LocalDate } from '@/domain/types';
import bn from '@/locales/bn';
import en from '@/locales/en';

import i18n from './i18n';

const BENGALI_DIGITS = '০১২৩৪৫৬৭৮৯';

/** Digits in the current language (Latin for English, Bengali numerals for Bangla). */
export function localizeDigits(value: string | number): string {
  const s = String(value);
  return i18n.language === 'bn' ? s.replace(/\d/g, (d) => BENGALI_DIGITS.charAt(Number(d))) : s;
}

export type DateStyle =
  | 'dayNumber' // 28
  | 'weekdayShort' // Sat
  | 'weekdayNarrow' // S
  | 'monthYear' // November 2026
  | 'weekdayMonthDay' // Saturday, November 28
  | 'weekdayDayMonth' // Saturday, 28 November
  | 'full'; // Sat, 28 Nov 2026

/**
 * Format a civil date (YYYY-MM-DD) from the app's own month/weekday names. Intl is not used
 * because the JS engine on the phone has no Bangla date data.
 */
export function formatLocalDate(date: LocalDate, style: DateStyle): string {
  const { year, month, day } = parseLocalDate(date);
  const names = (i18n.language === 'bn' ? bn : en).calendar;
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0 = Sunday
  const monthName = names.months[month - 1] ?? '';

  switch (style) {
    case 'dayNumber':
      return localizeDigits(day);
    case 'weekdayShort':
      return names.weekdaysShort[weekday] ?? '';
    case 'weekdayNarrow':
      return names.weekdaysNarrow[weekday] ?? '';
    case 'monthYear':
      return `${monthName} ${localizeDigits(year)}`;
    case 'weekdayMonthDay':
      return `${names.weekdaysLong[weekday] ?? ''}, ${monthName} ${localizeDigits(day)}`;
    case 'weekdayDayMonth':
      return `${names.weekdaysLong[weekday] ?? ''}, ${localizeDigits(day)} ${monthName}`;
    case 'full':
      return `${names.weekdaysShort[weekday] ?? ''}, ${localizeDigits(day)} ${monthName} ${localizeDigits(year)}`;
  }
}
