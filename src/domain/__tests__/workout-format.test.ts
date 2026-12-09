import { formatClock, formatKm, formatPace, formatSpeed } from '../workout-format';

describe('formatClock', () => {
  it('shows minutes and seconds under an hour', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(65_000)).toBe('1:05');
    expect(formatClock(3_599_000)).toBe('59:59');
  });
  it('adds hours from one hour', () => {
    expect(formatClock(3_600_000)).toBe('1:00:00');
    expect(formatClock(3_725_000)).toBe('1:02:05');
  });
  it('never shows negative time', () => {
    expect(formatClock(-5000)).toBe('0:00');
  });
});

describe('formatPace', () => {
  it('shows minutes and seconds per km', () => {
    expect(formatPace(330)).toBe('5:30');
    expect(formatPace(299.6)).toBe('5:00');
  });
  it('shows dashes when there is no pace yet', () => {
    expect(formatPace(null)).toBe('--:--');
  });
  it('shows dashes for absurdly slow pace (standing still)', () => {
    expect(formatPace(5000)).toBe('--:--');
  });
});

describe('formatKm', () => {
  it('uses two decimals', () => {
    expect(formatKm(0)).toBe('0.00');
    expect(formatKm(2345)).toBe('2.35');
    expect(formatKm(12_000)).toBe('12.00');
  });
});

describe('formatSpeed', () => {
  it('uses one decimal', () => {
    expect(formatSpeed(18.04)).toBe('18.0');
  });
});
