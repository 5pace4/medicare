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

/**
 * Doctor visits for today and tomorrow, on Today, so they are not forgotten between doses. Later
 * visits stay on the Visits tab. A visit that passes unmarked turns into "Missed" and is listed
 * in History instead.
 */
export function SoonVisits({ inset = false }: { inset?: boolean }) {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const raised = useRaised();
  const tools = useTextTools();
  const timeZone = getDeviceTimeZone();
  const now = useNow();
  const today = useTodayLocal();
  const { data } = useLiveQuery(db.select().from(appointments));

  const tomorrow = addDays(today, 1);
  const soon = useMemo(
    () => partitionAppointments(data, now, timeZone).upcoming.filter((a) => a.date <= tomorrow),
    [data, now, timeZone, tomorrow],
  );
  if (soon.length === 0) return null;

  return (
    <View style={[inset ? { paddingHorizontal: spacing.md } : null, { gap: spacing.sm }]}>
      {soon.map((visit) => {
        const when = countdownText(
          tools,
          countdown(appointmentInstant(visit, timeZone), now, timeZone),
        );
        const day = t(
          visit.date === today ? 'appointment.visitToday' : 'appointment.visitTomorrow',
        );
        const time = localizeDigits(visit.time);
        // The specialty follows the name in brackets, only when there is one.
        const name = visit.specialty
          ? `${visit.doctorName} (${visit.specialty})`
          : visit.doctorName;
        return (
          <Pressable
            key={visit.id}
            accessibilityRole="button"
            accessibilityLabel={`${day}: ${name}, ${time}`}
            onPress={() => nav.navigate('appointment', { id: visit.id })}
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
                {day}
              </Text>
              <Text variant="heading" numberOfLines={1}>
                {name}
              </Text>
              <Text secondary numberOfLines={1}>
                {visit.date === today ? `${time} · ${when}` : time}
                {visit.location ? ` · ${visit.location}` : ''}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
