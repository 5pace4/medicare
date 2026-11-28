import { View } from 'react-native';

import type { DoseEventRow } from '@/db/schema';
import { instantToLocalTime } from '@/domain/time';
import type { DoseStatus } from '@/domain/types';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';

import { PillIcon } from './PillIcon';
import { spacing, useTheme } from './theme';
import { Badge, Button, Card, Text } from './ui';

type Action = Extract<DoseStatus, 'taken' | 'skipped' | 'pending'>;

// Standard semantics (see palette.ts): green taken, amber skipped, red missed, blue open.
const TONE = {
  pending: 'primary',
  snoozed: 'primary',
  taken: 'success',
  skipped: 'warning',
  missed: 'danger',
} as const;

/**
 * One dose. With `onSetStatus` it is interactive (Today): open doses show Taken/Skip, finished
 * ones collapse to a compact row with Undo. Without it (History) it is a read-only record.
 */
export function DoseRow({
  dose,
  timeZone,
  onSetStatus,
}: {
  dose: DoseEventRow;
  timeZone: string;
  onSetStatus?: (id: string, status: Action) => void;
}) {
  const t = useT();
  const theme = useTheme();
  const time = localizeDigits(instantToLocalTime(dose.scheduledAt, timeZone));
  const open = dose.status === 'pending' || dose.status === 'snoozed' || dose.status === 'missed';
  const done = dose.status === 'taken' || dose.status === 'skipped';
  const actedTime = dose.actedAt
    ? localizeDigits(instantToLocalTime(dose.actedAt, timeZone))
    : null;
  const actedText =
    actedTime && done
      ? t(dose.status === 'taken' ? 'today.takenAt' : 'today.skippedAt', { time: actedTime })
      : null;

  // Finished doses on Today: one compact line so the open ones stay in focus.
  if (onSetStatus && done) {
    const color = dose.status === 'taken' ? theme.success : theme.warning;
    return (
      <Card style={{ paddingVertical: spacing.sm, flexDirection: 'row', alignItems: 'center' }}>
        <PillIcon
          color={dose.medicationColorSnapshot}
          form={dose.medicationFormSnapshot}
          size={40}
        />
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <Text style={{ fontWeight: '600' }} numberOfLines={1}>
            {dose.medicationNameSnapshot}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
            <Text variant="caption" style={{ color, fontWeight: '600' }}>
              {actedText ?? t(`today.status.${dose.status}`)}
            </Text>
          </View>
        </View>
        <Button
          variant="ghost"
          size="sm"
          label={t('today.undo')}
          onPress={() => onSetStatus(dose.id, 'pending')}
        />
      </Card>
    );
  }

  const missed = dose.status === 'missed';
  return (
    <Card
      style={
        missed
          ? { backgroundColor: theme.dangerSoft, borderColor: theme.danger, borderWidth: 1.5 }
          : undefined
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <PillIcon color={dose.medicationColorSnapshot} form={dose.medicationFormSnapshot} />
        <View style={{ flex: 1 }}>
          <Text variant="heading" numberOfLines={1}>
            {dose.medicationNameSnapshot}
          </Text>
          <Text secondary>
            <Text style={{ fontWeight: '700' }}>{time}</Text>
            {` · ${localizeDigits(dose.doseAmountSnapshot)}`}
          </Text>
        </View>
        <Badge label={t(`today.status.${dose.status}`)} tone={TONE[dose.status]} />
      </View>

      {onSetStatus && open ? (
        <>
          {dose.status === 'missed' ? (
            <Text variant="caption" secondary>
              {t('today.missedHint')}
            </Text>
          ) : null}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Button label={t('today.taken')} onPress={() => onSetStatus(dose.id, 'taken')} />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                variant="secondary"
                label={t('today.skip')}
                onPress={() => onSetStatus(dose.id, 'skipped')}
              />
            </View>
          </View>
        </>
      ) : null}

      {!onSetStatus && actedText ? (
        <Text secondary variant="caption">
          {actedText}
        </Text>
      ) : null}
    </Card>
  );
}
