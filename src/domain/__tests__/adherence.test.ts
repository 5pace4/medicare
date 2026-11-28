import {
  adherencePercent,
  currentStreak,
  dateRange,
  dayStatus,
  groupByLocalDate,
  periodOfHour,
  summarize,
  type DoseLite,
} from '../adherence';
import type { DoseStatus } from '../types';

const dose = (status: DoseStatus, scheduledAt = 0): DoseLite => ({ status, scheduledAt });

describe('periodOfHour', () => {
  it.each([
    [5, 'morning'],
    [11, 'morning'],
    [12, 'afternoon'],
    [16, 'afternoon'],
    [17, 'evening'],
    [20, 'evening'],
    [21, 'night'],
    [0, 'night'],
    [4, 'night'],
  ])('hour %i is %s', (hour, expected) => {
    expect(periodOfHour(hour)).toBe(expected);
  });
});

describe('summarize and adherence', () => {
  it('counts statuses, treating snoozed as open', () => {
    const s = summarize([
      dose('taken'),
      dose('taken'),
      dose('skipped'),
      dose('missed'),
      dose('pending'),
      dose('snoozed'),
    ]);
    expect(s).toEqual({ total: 6, taken: 2, skipped: 1, missed: 1, open: 2 });
  });

  it('adherence ignores open doses and rounds', () => {
    expect(adherencePercent([dose('taken'), dose('taken'), dose('missed')])).toBe(67);
    expect(adherencePercent([dose('taken'), dose('pending')])).toBe(100);
  });

  it('adherence is null when nothing is decided', () => {
    expect(adherencePercent([])).toBeNull();
    expect(adherencePercent([dose('pending')])).toBeNull();
  });
});

describe('dayStatus', () => {
  it('classifies days', () => {
    expect(dayStatus([])).toBe('none');
    expect(dayStatus([dose('taken'), dose('taken')])).toBe('complete');
    expect(dayStatus([dose('taken'), dose('missed')])).toBe('partial');
    expect(dayStatus([dose('taken'), dose('pending')])).toBe('partial');
    expect(dayStatus([dose('missed'), dose('skipped')])).toBe('missed');
    expect(dayStatus([dose('pending'), dose('snoozed')])).toBe('upcoming');
  });
});

describe('groupByLocalDate', () => {
  it('groups by local calendar day in the given timezone', () => {
    // 2025-01-15 03:30Z is still 2025-01-14 in New York.
    const a = dose('taken', Date.UTC(2025, 0, 15, 3, 30));
    const b = dose('taken', Date.UTC(2025, 0, 15, 15, 0));
    const map = groupByLocalDate([a, b], 'America/New_York');
    expect([...map.keys()].sort()).toEqual(['2025-01-14', '2025-01-15']);
  });
});

describe('currentStreak', () => {
  const day = (...statuses: DoseStatus[]) => statuses.map((s) => dose(s));
  const map = (entries: Record<string, DoseLite[]>) => new Map(Object.entries(entries));

  it('counts consecutive complete days back from today', () => {
    const byDay = map({
      '2025-03-10': day('taken', 'taken'),
      '2025-03-09': day('taken'),
      '2025-03-08': day('taken'),
      '2025-03-07': day('missed'),
      '2025-03-06': day('taken'),
    });
    expect(currentStreak(byDay, '2025-03-10')).toBe(3);
  });

  it('does not break on today while doses are still open', () => {
    const byDay = map({
      '2025-03-10': day('taken', 'pending'),
      '2025-03-09': day('taken'),
    });
    // today is partial (one taken, one open) -> breaks; fully open today does not
    expect(currentStreak(byDay, '2025-03-10')).toBe(0);
    const open = map({ '2025-03-10': day('pending'), '2025-03-09': day('taken') });
    expect(currentStreak(open, '2025-03-10')).toBe(1);
  });

  it('treats days without doses as neutral', () => {
    const byDay = map({ '2025-03-10': day('taken'), '2025-03-08': day('taken') });
    expect(currentStreak(byDay, '2025-03-10', 10)).toBe(2);
  });

  it('an old day left fully open ends the streak', () => {
    const byDay = map({ '2025-03-10': day('taken'), '2025-03-09': day('pending') });
    expect(currentStreak(byDay, '2025-03-10')).toBe(1);
  });
});

describe('dateRange', () => {
  it('is inclusive', () => {
    expect(dateRange('2025-02-27', '2025-03-02')).toEqual([
      '2025-02-27',
      '2025-02-28',
      '2025-03-01',
      '2025-03-02',
    ]);
  });
});
