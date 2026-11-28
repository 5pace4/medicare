import { Pressable, View } from 'react-native';

import {
  appointmentInstant,
  appointmentState,
  countdown,
  type AppointmentState,
} from '@/domain/appointments';
import type { AppointmentRow } from '@/db/schema';
import { countdownText, useTextTools } from '@/features/appointments';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';

import { TrashIcon } from './icons';
import { radius, spacing, useRaised, useTheme } from './theme';
import { Badge, Text } from './ui';

/** What the card shows next to the doctor: how many symptoms and questions are written down. */
export interface AppointmentCounts {
  symptoms: number;
  questions: number;
}

const SOON = new Set(['now', 'minutes', 'hours', 'tomorrow']);

/** Weekday over a big day number, like a page of a desk calendar. */
export function DateBlock({ date, muted = false }: { date: string; muted?: boolean }) {
  const theme = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: 56,
        height: 64,
        borderRadius: radius.md,
        backgroundColor: muted ? theme.surfaceAlt : theme.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        variant="caption"
        style={{
          color: muted ? theme.textSecondary : theme.primary,
          fontWeight: '700',
          textTransform: 'uppercase',
        }}
      >
        {formatLocalDate(date, 'weekdayShort')}
      </Text>
      <Text
        style={{
          color: muted ? theme.textSecondary : theme.primary,
          fontSize: 24,
          fontWeight: '800',
        }}
      >
        {formatLocalDate(date, 'dayNumber')}
      </Text>
    </View>
  );
}

function StateBadge({ state }: { state: Exclude<AppointmentState, 'upcoming'> }) {
  const t = useT();
  const tone = state === 'done' ? 'success' : state === 'cancelled' ? 'neutral' : 'danger';
  return <Badge label={t(`appointment.states.${state}`)} tone={tone} />;
}

/** One visit in a list: date, doctor, time and place, and how soon or how it ended. */
export function AppointmentCard({
  appointment: a,
  counts,
  now,
  timeZone,
  onPress,
  onDelete,
}: {
  appointment: AppointmentRow;
  counts: AppointmentCounts;
  now: number;
  timeZone: string;
  onPress: () => void;
  /** Shows a trash button on the card; the caller decides how to confirm or undo. */
  onDelete?: () => void;
}) {
  const t = useT();
  const theme = useTheme();
  const raised = useRaised();
  const state = appointmentState(a, now, timeZone);
  const open = state === 'upcoming';
  const c = countdown(appointmentInstant(a, timeZone), now, timeZone);
  const tools = useTextTools();

  const lines = [localizeDigits(a.time), a.specialty ?? a.reason].filter(Boolean).join(' · ');
  const symptoms = t(
    counts.symptoms === 1 ? 'appointment.symptomCountOne' : 'appointment.symptomCount',
    {
      n: localizeDigits(counts.symptoms),
    },
  );
  const questions = t(
    counts.questions === 1 ? 'appointment.questionCountOne' : 'appointment.questionCount',
    { n: localizeDigits(counts.questions) },
  );
  const filled = counts.symptoms + counts.questions > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${a.doctorName}, ${formatLocalDate(a.date, 'full')}, ${localizeDigits(a.time)}`}
      onPress={onPress}
      android_ripple={{ color: theme.ripple }}
      style={[
        {
          flexDirection: 'row',
          gap: spacing.md,
          padding: spacing.md,
          backgroundColor: theme.surface,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: theme.border,
          opacity: open ? 1 : 0.85,
        },
        raised,
      ]}
    >
      <DateBlock date={a.date} muted={!open} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <Text variant="heading" numberOfLines={1} style={{ flex: 1 }}>
            {a.doctorName}
          </Text>
          {onDelete ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('appointment.detail.delete')}
              onPress={onDelete}
              android_ripple={{ color: theme.ripple, borderless: true }}
              style={{
                width: 40,
                height: 40,
                marginVertical: -8,
                marginRight: -8,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <TrashIcon color={theme.textSecondary} size={20} />
            </Pressable>
          ) : null}
        </View>
        <Text secondary numberOfLines={1}>
          {lines}
        </Text>
        {a.location ? (
          <Text secondary variant="caption" numberOfLines={1} style={{ fontSize: 14 }}>
            {a.location}
          </Text>
        ) : null}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: spacing.xs,
            marginTop: spacing.xs,
          }}
        >
          {open ? (
            <Badge
              label={countdownText(tools, c)}
              tone={SOON.has(c.unit) ? 'warning' : 'primary'}
            />
          ) : (
            <StateBadge state={state} />
          )}
          {open && !filled ? (
            <Text variant="caption" style={{ color: theme.primary, fontWeight: '600' }}>
              {t('appointment.prepare')}
            </Text>
          ) : filled ? (
            <Text secondary variant="caption">
              {[counts.symptoms > 0 ? symptoms : null, counts.questions > 0 ? questions : null]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
