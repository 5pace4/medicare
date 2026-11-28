import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { db } from '@/db/client';
import { appointments } from '@/db/schema';
import { appointmentInstant, countdown, partitionAppointments } from '@/domain/appointments';
import { addDays } from '@/domain/civil-date';
import { countdownText, useTextTools } from '@/features/appointments';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { getDeviceTimeZone, useNow, useTodayLocal } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

import { VisitIcon } from './icons';
import { radius, spacing, useRaised, useTheme } from './theme';
import { IconTile, Text } from './ui';

/** How far ahead a visit is worth a card on Today. */
const SHOW_WITHIN_DAYS = 7;

/** The next doctor visit within a week, on Today, so it is not forgotten between doses. */
export function NextVisitCard({ inset = false }: { inset?: boolean }) {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const raised = useRaised();
  const tools = useTextTools();
  const timeZone = getDeviceTimeZone();
  const now = useNow();
  const today = useTodayLocal();
  const { data } = useLiveQuery(db.select().from(appointments));

  const next = useMemo(
    () => partitionAppointments(data, now, timeZone).upcoming[0],
    [data, now, timeZone],
  );
  if (!next || next.date > addDays(today, SHOW_WITHIN_DAYS)) return null;

  const when = countdown(appointmentInstant(next, timeZone), now, timeZone);
  return (
    <View style={inset ? { paddingHorizontal: spacing.md } : undefined}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('appointment.nextVisit')}: ${next.doctorName}, ${countdownText(tools, when)}, ${localizeDigits(next.time)}`}
        onPress={() => nav.navigate('appointment', { id: next.id })}
        android_ripple={{ color: theme.ripple }}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.md,
            borderRadius: radius.lg,
            backgroundColor: theme.surface,
            borderWidth: 1,
            borderColor: theme.border,
          },
          raised,
        ]}
      >
        <IconTile tint={theme.primarySoft} size={44}>
          <VisitIcon color={theme.primary} size={22} />
        </IconTile>
        <View style={{ flex: 1 }}>
          <Text secondary variant="caption" style={{ fontWeight: '700' }}>
            {t('appointment.nextVisit')}
          </Text>
          <Text variant="heading" numberOfLines={1}>
            {next.doctorName}
          </Text>
          <Text secondary numberOfLines={1}>
            {countdownText(tools, when)} · {localizeDigits(next.time)}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}
