import { addDays } from '../civil-date';
import { MAX_DURATION_DAYS, parseDurationDays } from '../course';
import { expandOccurrences } from '../expand-occurrences';

describe('parseDurationDays', () => {
  it('reads whole numbers of days', () => {
    expect(parseDurationDays('3')).toBe(3);
    expect(parseDurationDays('007')).toBe(7);
    expect(parseDurationDays(' 14 ')).toBe(14);
    expect(parseDurationDays(String(MAX_DURATION_DAYS))).toBe(MAX_DURATION_DAYS);
  });

  it('rejects empty, zero, too large and non-numeric input', () => {
    expect(parseDurationDays('')).toBeNull();
    expect(parseDurationDays('abc')).toBeNull();
    expect(parseDurationDays('0')).toBeNull();
    expect(parseDurationDays(String(MAX_DURATION_DAYS + 1))).toBeNull();
  });
});

describe('a course of N days', () => {
  it('ends N-1 days after the start, so the last day is included', () => {
    const start = '2026-11-28';
    const end = addDays(start, 3 - 1);
    expect(end).toBe('2026-11-30');
    const rule = {
      times: ['08:00'],
      repeatType: 'daily' as const,
      repeatInterval: 1,
      weekdays: [],
      startDate: start,
      endDate: end,
    };
    expect(expandOccurrences(rule, '2026-11-28', '2026-12-10', 'Asia/Dhaka')).toHaveLength(3);
  });
});
