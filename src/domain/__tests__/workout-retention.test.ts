import { KEEP_OPTIONS, keepCutoff } from '../workout-retention';

const NOW = Date.UTC(2026, 11, 10, 12, 0, 0);
const DAY = 86_400_000;

describe('keepCutoff', () => {
  it('is the moment one week ago for "week"', () => {
    expect(keepCutoff(NOW, 'week')).toBe(NOW - 7 * DAY);
  });

  it('grows with the longer choices', () => {
    expect(keepCutoff(NOW, 'month')).toBe(NOW - 30 * DAY);
    expect(keepCutoff(NOW, 'quarter')).toBe(NOW - 90 * DAY);
  });

  it('is null when workouts are kept forever', () => {
    expect(keepCutoff(NOW, 'forever')).toBeNull();
  });

  it('lists the choices from shortest to forever', () => {
    expect(KEEP_OPTIONS).toEqual(['week', 'month', 'quarter', 'forever']);
  });
});
