import { Pressable, View } from 'react-native';

import type { DayStatus } from '@/domain/adherence';
import {
  addDays,
  addMonths,
  compareLocalDates,
  endOfMonth,
  isoWeekday,
  startOfMonth,
} from '@/domain/civil-date';
import type { LocalDate } from '@/domain/types';
import { formatLocalDate } from '@/lib/format';
import { useT } from '@/lib/i18n';

import { useTheme } from './theme';
import { Button, Text } from './ui';

const MONDAY = '2025-01-06';
const COL = `${100 / 7}%` as const;

/**
 * Month grid (Monday first). Used by History (with per-day status colors) and by the date
 * picker in the medicine form. Days outside [minDate, maxDate] are disabled.
 */
export function MonthCalendar({
  month,
  onMonthChange,
  selected,
  today,
  onSelect,
  statusOf,
  minDate,
  maxDate,
}: {
  /** Any date in the month to show (normalized to the first of the month). */
  month: LocalDate;
  onMonthChange: (firstOfMonth: LocalDate) => void;
  selected: LocalDate | null;
  today: LocalDate;
  onSelect: (date: LocalDate) => void;
  statusOf?: (date: LocalDate) => DayStatus;
  minDate?: LocalDate;
  maxDate?: LocalDate;
}) {
  const t = useT();
  const theme = useTheme();
  const first = startOfMonth(month);
  const last = endOfMonth(first);

  const days: LocalDate[] = [];
  for (let d = first; compareLocalDates(d, last) <= 0; d = addDays(d, 1)) days.push(d);
  const blanks = isoWeekday(first) - 1;

  const canGoPrev = !minDate || compareLocalDates(startOfMonth(minDate), first) < 0;
  const canGoNext = !maxDate || compareLocalDates(first, startOfMonth(maxDate)) < 0;

  const palette: Record<DayStatus, { bg: string; fg: string }> = {
    complete: { bg: theme.successSoft, fg: theme.success },
    partial: { bg: theme.warningSoft, fg: theme.warning },
    missed: { bg: theme.dangerSoft, fg: theme.danger },
    upcoming: { bg: theme.primarySoft, fg: theme.primary },
    none: { bg: 'transparent', fg: theme.text },
  };

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Button
          variant="ghost"
          size="sm"
          label="‹"
          accessibilityLabel={t('calendar.prev')}
          disabled={!canGoPrev}
          onPress={() => onMonthChange(addMonths(first, -1))}
        />
        <Text variant="heading" style={{ flex: 1, textAlign: 'center' }}>
          {formatLocalDate(first, 'monthYear')}
        </Text>
        <Button
          variant="ghost"
          size="sm"
          label="›"
          accessibilityLabel={t('calendar.next')}
          disabled={!canGoNext}
          onPress={() => onMonthChange(addMonths(first, 1))}
        />
      </View>

      <View style={{ flexDirection: 'row' }}>
        {Array.from({ length: 7 }, (_, i) => (
          <Text key={i} secondary variant="caption" style={{ width: COL, textAlign: 'center' }}>
            {formatLocalDate(addDays(MONDAY, i), 'weekdayNarrow')}
          </Text>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: blanks }, (_, i) => (
          <View key={`b${i}`} style={{ width: COL, height: 48 }} />
        ))}
        {days.map((date) => {
          const status = statusOf ? statusOf(date) : 'none';
          const isSelected = date === selected;
          const isToday = date === today;
          const disabled =
            (minDate !== undefined && compareLocalDates(date, minDate) < 0) ||
            (maxDate !== undefined && compareLocalDates(date, maxDate) > 0);
          return (
            <View
              key={date}
              style={{ width: COL, height: 48, alignItems: 'center', justifyContent: 'center' }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected, disabled }}
                accessibilityLabel={formatLocalDate(date, 'full')}
                disabled={disabled}
                onPress={() => onSelect(date)}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isSelected && !statusOf ? theme.primary : palette[status].bg,
                  borderWidth: isSelected ? 2.5 : isToday ? 1.5 : 0,
                  borderColor: isSelected ? theme.primary : theme.textSecondary,
                  opacity: disabled ? 0.3 : 1,
                }}
              >
                <Text
                  style={{
                    color: isSelected && !statusOf ? theme.onPrimary : palette[status].fg,
                    fontWeight: status === 'none' && !isToday && !isSelected ? '400' : '700',
                  }}
                >
                  {formatLocalDate(date, 'dayNumber')}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}
