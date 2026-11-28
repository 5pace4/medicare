import { formatLocalDate, localizeDigits } from '../format';
import i18n from '../i18n';

describe('date formatting (own names, no Intl)', () => {
  afterEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('formats in English', async () => {
    await i18n.changeLanguage('en');
    // 2025-11-28 is a Friday.
    expect(formatLocalDate('2025-11-28', 'weekdayMonthDay')).toBe('Friday, November 28');
    expect(formatLocalDate('2025-11-28', 'weekdayDayMonth')).toBe('Friday, 28 November');
    expect(formatLocalDate('2025-11-28', 'full')).toBe('Fri, 28 November 2025');
    expect(formatLocalDate('2025-11-28', 'monthYear')).toBe('November 2025');
    expect(formatLocalDate('2025-11-28', 'weekdayShort')).toBe('Fri');
    expect(formatLocalDate('2025-11-28', 'dayNumber')).toBe('28');
    expect(localizeDigits('08:05')).toBe('08:05');
  });

  it('formats in Bangla with Bengali digits', async () => {
    await i18n.changeLanguage('bn');
    expect(formatLocalDate('2025-11-28', 'weekdayMonthDay')).toBe('শুক্রবার, নভেম্বর ২৮');
    expect(formatLocalDate('2025-11-28', 'weekdayDayMonth')).toBe('শুক্রবার, ২৮ নভেম্বর');
    expect(formatLocalDate('2025-11-28', 'monthYear')).toBe('নভেম্বর ২০২৫');
    expect(formatLocalDate('2025-11-28', 'dayNumber')).toBe('২৮');
    expect(localizeDigits('08:05')).toBe('০৮:০৫');
  });

  it('every weekday and month has a name in every language', async () => {
    for (const lng of ['en', 'bn']) {
      await i18n.changeLanguage(lng);
      for (let d = 1; d <= 7; d++) {
        expect(formatLocalDate(`2025-01-0${d}`, 'weekdayShort')).not.toBe('');
      }
      for (let m = 1; m <= 12; m++) {
        const mm = String(m).padStart(2, '0');
        expect(formatLocalDate(`2025-${mm}-15`, 'monthYear').length).toBeGreaterThan(5);
      }
    }
  });
});
