import type { ReactNode } from 'react';
import { Pressable, Text as RNText, View } from 'react-native';

import type { AppointmentState } from '@/domain/appointments';
import { formatLocalDate, localizeDigits } from '@/lib/format';

import { MIN_TOUCH, radius, spacing, useRaised, useTheme, withAlpha } from './theme';
import { Text } from './ui';

/** A translucent pill button that sits on the hero. */
export function HeroAction({
  label,
  hint,
  onPress,
}: {
  label: string;
  hint?: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      android_ripple={{ color: withAlpha(theme.onPrimary, 0.3) }}
      style={{
        minHeight: MIN_TOUCH,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: withAlpha(theme.onPrimary, 0.18),
      }}
    >
      <RNText style={{ color: theme.onPrimary, fontSize: 15, fontWeight: '700' }}>{label}</RNText>
    </Pressable>
  );
}

/**
 * The top of a visit: when it is, who it is with, and the quick actions. The color says where the
 * visit stands (blue upcoming, green done, amber not marked, gray cancelled); the pill says it in words.
 */
export function VisitHero({
  state,
  pill,
  doctor,
  specialty,
  date,
  time,
  reason,
  location,
  actions,
}: {
  state: AppointmentState;
  /** Already worded: "Tomorrow", "In 3 hours", "Done". */
  pill: string;
  doctor: string;
  specialty: string | null;
  date: string;
  time: string;
  reason: string | null;
  location: string | null;
  actions: ReactNode;
}) {
  const theme = useTheme();
  const raised = useRaised(2);
  const background =
    state === 'upcoming'
      ? theme.primary
      : state === 'done'
        ? theme.success
        : state === 'overdue'
          ? theme.warning
          : theme.textSecondary;
  const on = theme.onPrimary;

  return (
    <View
      style={[
        {
          backgroundColor: background,
          borderRadius: radius.lg,
          padding: spacing.lg,
          gap: spacing.sm,
        },
        raised,
      ]}
    >
      <View
        style={{
          alignSelf: 'flex-start',
          paddingHorizontal: 12,
          paddingVertical: 5,
          borderRadius: radius.pill,
          backgroundColor: withAlpha(on, 0.2),
        }}
      >
        <RNText style={{ color: on, fontSize: 13, fontWeight: '800' }}>{pill}</RNText>
      </View>

      <Text
        accessibilityRole="header"
        variant="title"
        style={{ color: on, fontSize: 26, lineHeight: 32 }}
      >
        {doctor}
      </Text>
      {specialty ? <Text style={{ color: on, opacity: 0.9 }}>{specialty}</Text> : null}

      <View style={{ marginTop: spacing.xs }}>
        <Text style={{ color: on, fontSize: 40, fontWeight: '800', lineHeight: 46 }}>
          {localizeDigits(time)}
        </Text>
        <Text style={{ color: on, fontSize: 16, fontWeight: '600' }}>
          {formatLocalDate(date, 'full')}
        </Text>
      </View>

      {reason ? <Text style={{ color: on }}>{reason}</Text> : null}
      {location ? <Text style={{ color: on, opacity: 0.9 }}>{location}</Text> : null}

      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}
      >
        {actions}
      </View>
    </View>
  );
}
