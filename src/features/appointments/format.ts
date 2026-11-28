import type { Countdown, DurationLabel } from '@/domain/appointments';

/** The bits of i18n and number formatting the text helpers need, so they stay testable. */
export interface TextTools {
  t: (key: string, options?: Record<string, unknown>) => string;
  /** Digits in the current language. */
  digits: (value: string | number) => string;
}

/** "Today", "1 day", "5 days", "2 weeks", "3 months". */
export function durationText({ t, digits }: TextTools, d: DurationLabel): string {
  if (d.unit === 'today') return t('appointment.duration.today');
  const n = digits(d.n);
  if (d.unit === 'days')
    return t(d.n === 1 ? 'appointment.duration.dayOne' : 'appointment.duration.days', { n });
  if (d.unit === 'weeks')
    return t(d.n === 1 ? 'appointment.duration.weekOne' : 'appointment.duration.weeks', { n });
  return t(d.n === 1 ? 'appointment.duration.monthOne' : 'appointment.duration.months', { n });
}

/** "In 25 minutes", "In 3 hours", "Tomorrow", "In 5 days", "Now", "Passed". */
export function countdownText({ t, digits }: TextTools, c: Countdown): string {
  switch (c.unit) {
    case 'now':
      return t('appointment.countdown.now');
    case 'past':
      return t('appointment.countdown.past');
    case 'tomorrow':
      return t('appointment.countdown.tomorrow');
    case 'minutes':
      return t('appointment.countdown.minutes', { n: digits(c.n) });
    case 'hours':
      return t(c.n === 1 ? 'appointment.countdown.hourOne' : 'appointment.countdown.hours', {
        n: digits(c.n),
      });
    case 'days':
      return t('appointment.countdown.days', { n: digits(c.n) });
  }
}
