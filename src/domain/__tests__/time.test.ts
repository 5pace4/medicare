import { instantToLocalDate, instantToLocalTime, localDayBounds } from '../time';

const NY = 'America/New_York';

describe('time helpers', () => {
  it('maps an instant to the local civil date in a timezone', () => {
    const instant = Date.UTC(2025, 0, 15, 3, 30); // 03:30Z = 22:30 previous day in NY
    expect(instantToLocalDate(instant, NY)).toBe('2025-01-14');
    expect(instantToLocalDate(instant, 'UTC')).toBe('2025-01-15');
    expect(instantToLocalTime(instant, NY)).toBe('22:30');
  });

  it('day bounds are 23h on spring-forward and 25h on fall-back days', () => {
    const spring = localDayBounds('2025-03-09', NY);
    expect((spring.end - spring.start) / 3_600_000).toBe(23);
    const fall = localDayBounds('2025-11-02', NY);
    expect((fall.end - fall.start) / 3_600_000).toBe(25);
    const normal = localDayBounds('2025-06-01', NY);
    expect((normal.end - normal.start) / 3_600_000).toBe(24);
  });
});
