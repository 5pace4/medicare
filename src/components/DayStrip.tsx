import { Pressable, ScrollView, View } from 'react-native';

import { addDays } from '@/domain/civil-date';
import type { DayStatus } from '@/domain/adherence';
import type { LocalDate } from '@/domain/types';
import { formatLocalDate } from '@/lib/format';
import { useT } from '@/lib/i18n';

import { radius, spacing, useTheme } from './theme';
import { Text } from './ui';

const CELL = 54;
const GAP = spacing.sm;
const DAYS_BACK = 6;
const DAYS_AHEAD = 7;

/** Horizontal strip of days around today; each shows a status dot. */
export function DayStrip({
  today,
  selected,
  onSelect,
  statuses,
}: {
  today: LocalDate;
  selected: LocalDate;
  onSelect: (date: LocalDate) => void;
  statuses: ReadonlyMap<LocalDate, DayStatus>;
}) {
  useT(); // re-render when the language changes (weekday names are localized)
  const theme = useTheme();
  const dots: Record<DayStatus, string> = {
    complete: theme.success,
    partial: theme.warning,
    missed: theme.danger,
    upcoming: theme.primary,
    none: 'transparent',
  };

  const days: LocalDate[] = [];
  for (let i = -DAYS_BACK; i <= DAYS_AHEAD; i++) days.push(addDays(today, i));

  return (
    <ScrollView
      horizontal
      // Start with today near the left edge so upcoming days are visible.
      contentOffset={{ x: (DAYS_BACK - 2) * (CELL + GAP), y: 0 }}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: spacing.md, gap: GAP }}
    >
      {days.map((date) => {
        const isSelected = date === selected;
        const isToday = date === today;
        const status = statuses.get(date) ?? 'none';
        return (
          <Pressable
            key={date}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={formatLocalDate(date, 'weekdayMonthDay')}
            onPress={() => onSelect(date)}
            style={{
              width: CELL,
              height: 76,
              borderRadius: radius.md,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              backgroundColor: isSelected ? theme.primary : theme.surface,
              borderWidth: 1.5,
              borderColor: isSelected ? theme.primary : isToday ? theme.primary : theme.border,
            }}
          >
            <Text
              variant="caption"
              style={{ color: isSelected ? theme.onPrimary : theme.textSecondary }}
            >
              {formatLocalDate(date, 'weekdayShort')}
            </Text>
            <Text variant="heading" style={{ color: isSelected ? theme.onPrimary : theme.text }}>
              {formatLocalDate(date, 'dayNumber')}
            </Text>
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                backgroundColor: isSelected && status !== 'none' ? theme.onPrimary : dots[status],
              }}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
