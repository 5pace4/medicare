import { expandOccurrences, occursOn, wallClockToInstant } from '../expand-occurrences';
import type { ScheduleRule } from '../types';

const UTC = 'UTC';
const NY = 'America/New_York';

const base: ScheduleRule = {
  times: ['08:00'],
  repeatType: 'daily',
  repeatInterval: 1,
  weekdays: [],
  startDate: '2025-01-01',
  endDate: null,
};

const iso = (ms: number) => new Date(ms).toISOString();

describe('expandOccurrences', () => {
  it('expands daily multi-time schedules, sorted and deduplicated', () => {
    const rule = { ...base, times: ['20:00', '08:00', '08:00'] };
    const out = expandOccurrences(rule, '2025-01-01', '2025-01-02', UTC).map(iso);
    expect(out).toEqual([
      '2025-01-01T08:00:00.000Z',
      '2025-01-01T20:00:00.000Z',
      '2025-01-02T08:00:00.000Z',
      '2025-01-02T20:00:00.000Z',
    ]);
  });

  it('respects startDate and endDate (inclusive)', () => {
    const rule = { ...base, startDate: '2025-01-03', endDate: '2025-01-04' };
    const out = expandOccurrences(rule, '2025-01-01', '2025-01-10', UTC).map(iso);
    expect(out).toEqual(['2025-01-03T08:00:00.000Z', '2025-01-04T08:00:00.000Z']);
  });

  it('handles every-N-days counted from startDate', () => {
    const rule: ScheduleRule = { ...base, repeatType: 'interval', repeatInterval: 3 };
    const out = expandOccurrences(rule, '2025-01-01', '2025-01-10', UTC).map((m) =>
      iso(m).slice(0, 10),
    );
    expect(out).toEqual(['2025-01-01', '2025-01-04', '2025-01-07', '2025-01-10']);
  });

  it('interval anchor is startDate, not the query window', () => {
    const rule: ScheduleRule = { ...base, repeatType: 'interval', repeatInterval: 2 };
    const out = expandOccurrences(rule, '2025-01-02', '2025-01-06', UTC).map((m) =>
      iso(m).slice(0, 10),
    );
    expect(out).toEqual(['2025-01-03', '2025-01-05']);
  });

  it('handles specific ISO weekdays', () => {
    // 2025-01-06 is Monday. Mon + Thu.
    const rule: ScheduleRule = { ...base, repeatType: 'weekdays', weekdays: [1, 4] };
    const out = expandOccurrences(rule, '2025-01-06', '2025-01-12', UTC).map((m) =>
      iso(m).slice(0, 10),
    );
    expect(out).toEqual(['2025-01-06', '2025-01-09']);
  });

  it('prn schedules never produce occurrences', () => {
    const rule: ScheduleRule = { ...base, repeatType: 'prn' };
    expect(expandOccurrences(rule, '2025-01-01', '2025-12-31', UTC)).toEqual([]);
    expect(occursOn(rule, '2025-01-01')).toBe(false);
  });

  it('returns nothing for empty times or reversed window', () => {
    expect(expandOccurrences({ ...base, times: [] }, '2025-01-01', '2025-01-05', UTC)).toEqual([]);
    expect(expandOccurrences(base, '2025-01-05', '2025-01-01', UTC)).toEqual([]);
  });

  it('keeps wall-clock time stable across timezones (floating local time)', () => {
    const out = expandOccurrences(base, '2025-01-15', '2025-01-15', NY).map(iso);
    expect(out).toEqual(['2025-01-15T13:00:00.000Z']); // 08:00 EST = 13:00Z
  });
});

describe('DST handling', () => {
  it('keeps 08:00 local across spring-forward (offset changes, wall time does not)', () => {
    const out = expandOccurrences(base, '2025-03-08', '2025-03-10', NY).map(iso);
    expect(out).toEqual([
      '2025-03-08T13:00:00.000Z', // EST
      '2025-03-09T12:00:00.000Z', // EDT
      '2025-03-10T12:00:00.000Z',
    ]);
  });

  it('nonexistent local time (gap) resolves forward, dose still fires', () => {
    // 2025-03-09 02:30 does not exist in New York (02:00 -> 03:00).
    const ms = wallClockToInstant('2025-03-09', '02:30', NY);
    expect(iso(ms)).toBe('2025-03-09T07:30:00.000Z'); // 03:30 EDT
  });

  it('repeated local time (overlap) resolves to the first occurrence, fires once', () => {
    // 2025-11-02 01:30 happens twice in New York.
    const ms = wallClockToInstant('2025-11-02', '01:30', NY);
    expect(iso(ms)).toBe('2025-11-02T05:30:00.000Z'); // first pass, EDT
    const out = expandOccurrences({ ...base, times: ['01:30'] }, '2025-11-02', '2025-11-02', NY);
    expect(out).toHaveLength(1);
  });
});
