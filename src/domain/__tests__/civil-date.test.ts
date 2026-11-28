import {
  addDays,
  addMonths,
  endOfMonth,
  startOfMonth,
  compareLocalDates,
  isValidLocalDate,
  isValidLocalTime,
  isoWeekday,
  parseLocalDate,
} from '../civil-date';

describe('civil-date', () => {
  it('parses valid dates and rejects invalid ones', () => {
    expect(parseLocalDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    expect(isValidLocalDate('2025-02-29')).toBe(false);
    expect(isValidLocalDate('2025-13-01')).toBe(false);
    expect(isValidLocalDate('2025-1-1')).toBe(false);
  });

  it('validates HH:mm times', () => {
    expect(isValidLocalTime('00:00')).toBe(true);
    expect(isValidLocalTime('23:59')).toBe(true);
    expect(isValidLocalTime('24:00')).toBe(false);
    expect(isValidLocalTime('8:00')).toBe(false);
    expect(isValidLocalTime('12:60')).toBe(false);
  });

  it('adds days across month, year and leap boundaries', () => {
    expect(addDays('2025-01-31', 1)).toBe('2025-02-01');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01');
    expect(addDays('2025-03-01', -1)).toBe('2025-02-28');
  });

  it('computes ISO weekday (Mon=1..Sun=7)', () => {
    expect(isoWeekday('2025-01-06')).toBe(1); // Monday
    expect(isoWeekday('2025-01-12')).toBe(7); // Sunday
  });

  it('compares dates', () => {
    expect(compareLocalDates('2025-01-01', '2025-01-02')).toBeLessThan(0);
    expect(compareLocalDates('2025-01-02', '2025-01-02')).toBe(0);
  });

  it('computes month boundaries and month arithmetic', () => {
    expect(startOfMonth('2025-03-17')).toBe('2025-03-01');
    expect(endOfMonth('2025-03-17')).toBe('2025-03-31');
    expect(endOfMonth('2024-02-10')).toBe('2024-02-29');
    expect(endOfMonth('2025-12-05')).toBe('2025-12-31');
    expect(addMonths('2025-01-31', 1)).toBe('2025-02-01');
    expect(addMonths('2025-01-15', -1)).toBe('2024-12-01');
    expect(addMonths('2025-11-15', 2)).toBe('2026-01-01');
  });
});
