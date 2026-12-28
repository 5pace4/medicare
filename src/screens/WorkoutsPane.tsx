import { desc, eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useEffect } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { usePullRefresh } from '@/components/PullRefresh';
import { SummaryCard } from '@/components/SummaryCard';
import { ChevronIcon } from '@/components/icons';
import { MIN_TOUCH, radius, spacing, useRaised, useTheme } from '@/components/theme';
import { Button, Text } from '@/components/ui';
import { db } from '@/db/client';
import { workouts } from '@/db/schema';
import { formatClock, formatKm } from '@/domain/workout-format';
import { reviveRecording } from '@/features/workouts';
import { useActiveWorkout } from '@/features/workouts/hooks';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useNavigation } from '@/navigation/navigation';

const pad = (n: number) => String(n).padStart(2, '0');

/** The Workouts side of My plan: start a recording, and the list of finished ones. */
export function WorkoutsPane() {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const raised = useRaised();
  const active = useActiveWorkout();
  const { control, tick } = usePullRefresh();
  const { data } = useLiveQuery(
    db
      .select()
      .from(workouts)
      .where(eq(workouts.status, 'finished'))
      .orderBy(desc(workouts.startedAt)),
    [tick],
  );

  // The app may have been killed mid-workout: make sure GPS is flowing again.
  useEffect(() => {
    void reviveRecording();
  }, []);

  const totalKm = formatKm(data.reduce((sum, w) => sum + w.distanceM, 0));

  return (
    <FlatList
      refreshControl={control}
      data={data}
      keyExtractor={(w) => w.id}
      contentContainerStyle={{
        paddingTop: spacing.md,
        paddingBottom: 96,
        gap: spacing.sm,
        flexGrow: 1,
      }}
      ListHeaderComponent={
        <View style={{ gap: spacing.md, paddingBottom: spacing.sm }}>
          <SummaryCard
            title={
              data.length === 0
                ? t('workouts.band.none')
                : data.length === 1
                  ? t('workouts.band.one')
                  : t('workouts.band.many', { n: localizeDigits(data.length) })
            }
            subtitle={
              data.length === 0
                ? t('workouts.emptyHint')
                : t('workouts.totals', { km: localizeDigits(totalKm) })
            }
          />
          <View style={{ paddingHorizontal: spacing.md }}>
            {active ? (
              <Button
                label={`${t('workouts.inProgress')} · ${t(`workouts.sport.${active.sport}`)}`}
                onPress={() => nav.navigate('workoutRecord')}
              />
            ) : (
              <Button label={t('workouts.start')} onPress={() => nav.navigate('workoutRecord')} />
            )}
          </View>
        </View>
      }
      renderItem={({ item }) => {
        const d = new Date(item.startedAt);
        const day = formatLocalDate(
          `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
          'full',
        );
        const sport = t(`workouts.sport.${item.sport}`);
        const km = formatKm(item.distanceM);
        const time = formatClock(
          Math.max(0, (item.endedAt ?? item.startedAt) - item.startedAt - item.pausedMs),
        );
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${sport}, ${day}, ${km} ${t('workouts.unit.km')}, ${time}`}
            onPress={() => nav.navigate('workout', { id: item.id })}
            android_ripple={{ color: theme.ripple }}
            style={[
              {
                minHeight: MIN_TOUCH + 16,
                marginHorizontal: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                padding: spacing.md,
                backgroundColor: theme.surface,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: theme.border,
              },
              raised,
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="heading">{sport}</Text>
              <Text secondary variant="caption">
                {day}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text style={{ fontWeight: '700', fontSize: 18 }}>
                {localizeDigits(km)} {t('workouts.unit.km')}
              </Text>
              <Text secondary variant="caption">
                {localizeDigits(time)}
              </Text>
            </View>
            <ChevronIcon color={theme.textSecondary} size={20} />
          </Pressable>
        );
      }}
    />
  );
}
