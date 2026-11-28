import { joinTime, parseTimePart, shiftTime } from '../time-of-day';

describe('shiftTime', () => {
  it('shifts hours and wraps around midnight', () => {
    expect(shiftTime('08:00', 60)).toBe('09:00');
    expect(shiftTime('23:30', 60)).toBe('00:30');
    expect(shiftTime('00:15', -30)).toBe('23:45');
  });

  it('shifts minutes within the hour or across it', () => {
    expect(shiftTime('08:55', 5)).toBe('09:00');
    expect(shiftTime('08:00', -5)).toBe('07:55');
  });

  it('falls back to 08:00 on invalid input', () => {
    expect(shiftTime('', 5)).toBe('08:05');
    expect(shiftTime('99:99', 0)).toBe('08:00');
  });
});

describe('parseTimePart', () => {
  it('reads digits and caps at the maximum', () => {
    expect(parseTimePart('7', 23)).toBe(7);
    expect(parseTimePart('07', 23)).toBe(7);
    expect(parseTimePart('75', 59)).toBe(59);
    expect(parseTimePart('99', 23)).toBe(23);
  });

  it('ignores non-digits and extra characters', () => {
    expect(parseTimePart(' 1a2 ', 59)).toBe(12);
    expect(parseTimePart('123', 59)).toBe(12);
  });

  it('gives null for empty or non-numeric text', () => {
    expect(parseTimePart('', 59)).toBeNull();
    expect(parseTimePart('ab', 59)).toBeNull();
  });
});

describe('joinTime', () => {
  it('pads parts', () => {
    expect(joinTime(8, 5)).toBe('08:05');
    expect(joinTime(0, 0)).toBe('00:00');
    expect(joinTime(23, 59)).toBe('23:59');
  });
});

describe('shiftTime by one minute', () => {
  it('moves one minute and wraps', () => {
    expect(shiftTime('08:59', 1)).toBe('09:00');
    expect(shiftTime('00:00', -1)).toBe('23:59');
  });
});
