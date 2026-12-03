import { Pressable, View } from 'react-native';

import type { DoseEventRow } from '@/db/schema';
import { instantToLocalTime } from '@/domain/time';
import type { DoseStatus } from '@/domain/types';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';

import { AlertIcon, CheckIcon, MinusIcon } from './icons';
import { spacing, useTheme } from './theme';
import { Text } from './ui';

type Action = Extract<DoseStatus, 'taken' | 'skipped' | 'pending'>;

/** The time of a dose in a small rounded chip. */
function TimePill({ time }: { time: string }) {
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.surfaceAlt,
        borderRadius: 10,
        paddingHorizontal: 9,
        paddingVertical: 4,
        minWidth: 56,
        alignItems: 'center',
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{time}</Text>
    </View>
  );
}

/**
 * One dose on Today, as a checklist row: the time, the medicine and dose, and a round button.
 * Tapping the circle takes the dose; tapping it again undoes it. A missed dose can still be taken.
 * An open dose also has a quiet "Skip".
 */
export function DoseCheckRow({
  dose,
  timeZone,
  first,
  onSetStatus,
}: {
  dose: DoseEventRow;
  timeZone: string;
  first: boolean;
  onSetStatus: (id: string, status: Action) => void;
}) {
  const t = useT();
  const theme = useTheme();
  const time = localizeDigits(instantToLocalTime(dose.scheduledAt, timeZone));
  const open = dose.status === 'pending' || dose.status === 'snoozed';
  const acted = dose.actedAt ? localizeDigits(instantToLocalTime(dose.actedAt, timeZone)) : null;
  const amount = localizeDigits(dose.doseAmountSnapshot);
  const task = dose.kindSnapshot === 'task';

  const look =
    dose.status === 'taken'
      ? {
          fill: theme.success,
          line: theme.success,
          icon: <CheckIcon color={theme.onPrimary} size={20} />,
        }
      : dose.status === 'skipped'
        ? {
            fill: theme.warningSoft,
            line: theme.warning,
            icon: <MinusIcon color={theme.warning} size={20} />,
          }
        : dose.status === 'missed'
          ? {
              fill: theme.dangerSoft,
              line: theme.danger,
              icon: <AlertIcon color={theme.danger} size={20} />,
            }
          : { fill: 'transparent', line: theme.border, icon: null };

  const sub =
    dose.status === 'missed' ? (
      <Text variant="caption" style={{ color: theme.danger, fontWeight: '600' }}>
        {`${amount} · ${t('today.status.missed')}`}
      </Text>
    ) : acted && dose.status === 'taken' ? (
      <Text variant="caption" style={{ color: theme.success, fontWeight: '600' }}>
        {t(task ? 'today.doneAt' : 'today.takenAt', { time: acted })}
      </Text>
    ) : acted && dose.status === 'skipped' ? (
      <Text variant="caption" style={{ color: theme.warning, fontWeight: '600' }}>
        {t('today.skippedAt', { time: acted })}
      </Text>
    ) : amount ? (
      <Text secondary variant="caption">
        {amount}
      </Text>
    ) : null;

  const next: Action = dose.status === 'taken' || dose.status === 'skipped' ? 'pending' : 'taken';
  const label =
    next === 'taken'
      ? t(task ? 'today.a11yDone' : 'today.a11yTake', { name: dose.medicationNameSnapshot })
      : t('today.a11yUndo', { name: dose.medicationNameSnapshot });

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md - 4,
        minHeight: 68,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: theme.border,
      }}
    >
      <TimePill time={time} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600' }}>
          {dose.medicationNameSnapshot}
        </Text>
        {sub}
      </View>
      {open ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('today.skip')}: ${dose.medicationNameSnapshot}`}
          onPress={() => onSetStatus(dose.id, 'skipped')}
          hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
          android_ripple={{ color: theme.ripple }}
          style={{ paddingHorizontal: 6, minHeight: 36, justifyContent: 'center' }}
        >
          <Text secondary style={{ fontSize: 14, fontWeight: '600' }}>
            {t('today.skip')}
          </Text>
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => onSetStatus(dose.id, next)}
        hitSlop={5}
        android_ripple={{ color: theme.ripple, borderless: true }}
      >
        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            borderWidth: 2,
            borderColor: look.line,
            backgroundColor: look.fill,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {look.icon}
        </View>
      </Pressable>
    </View>
  );
}

/** One dose as a read-only line (History): time, medicine and dose, and what happened. */
export function DoseRow({
  dose,
  timeZone,
  first,
}: {
  dose: DoseEventRow;
  timeZone: string;
  first: boolean;
}) {
  const t = useT();
  const theme = useTheme();
  const time = localizeDigits(instantToLocalTime(dose.scheduledAt, timeZone));
  const acted = dose.actedAt ? localizeDigits(instantToLocalTime(dose.actedAt, timeZone)) : null;
  const color =
    dose.status === 'taken'
      ? theme.success
      : dose.status === 'skipped'
        ? theme.warning
        : dose.status === 'missed'
          ? theme.danger
          : theme.textSecondary;
  const word = t(
    dose.kindSnapshot === 'task' && dose.status === 'taken'
      ? 'tasks.status.taken'
      : `today.status.${dose.status}`,
  );
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md - 4,
        minHeight: 60,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: theme.border,
      }}
    >
      <TimePill time={time} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600' }}>
          {dose.medicationNameSnapshot}
        </Text>
        {dose.doseAmountSnapshot ? (
          <Text secondary variant="caption">
            {localizeDigits(dose.doseAmountSnapshot)}
          </Text>
        ) : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text variant="caption" style={{ color, fontWeight: '700' }}>
          {word}
        </Text>
        {acted && (dose.status === 'taken' || dose.status === 'skipped') ? (
          <Text secondary variant="caption">
            {acted}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
