import { useMemo } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { RouteMap } from '@/components/RouteMap';
import { TileMap } from '@/components/TileMap';
import { spacing } from '@/components/theme';
import { Button, Card, SectionTitle, Text } from '@/components/ui';
import { db } from '@/db/client';
import { splits, summarize } from '@/domain/workout';
import { formatClock, formatKm, formatPace, formatSpeed } from '@/domain/workout-format';
import { deleteWorkout } from '@/features/workouts';
import { shareGpx } from '@/features/workouts/export';
import { useTrack, useWorkout } from '@/features/workouts/hooks';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { usePreferences } from '@/lib/preferences';
import { useNavigation } from '@/navigation/navigation';

function Figure({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value} ${unit ?? ''}`}
      style={{ width: '50%', paddingVertical: spacing.sm, gap: 2 }}
    >
      <Text secondary variant="caption">
        {label}
      </Text>
      <Text style={{ fontSize: 24, fontWeight: '700' }}>
        {localizeDigits(value)}
        {unit ? <Text secondary variant="caption">{` ${unit}`}</Text> : null}
      </Text>
    </View>
  );
}

/** A finished workout: route, totals, splits, and ways to send it elsewhere. */
export function WorkoutScreen({ params }: { params: { id: string } }) {
  const t = useT();
  const nav = useNavigation();
  const insets = useInsets();
  const { workout } = useWorkout(params.id);
  const track = useTrack(params.id, false);
  const { mapOnWorkouts } = usePreferences();

  const summary = useMemo(
    () =>
      workout && workout.endedAt !== null
        ? summarize(track, {
            startedAt: workout.startedAt,
            endedAt: workout.endedAt,
            pausedMs: workout.pausedMs,
          })
        : null,
    [workout, track],
  );
  const parts = useMemo(() => splits(track), [track]);

  if (!workout || !summary) return null;
  const sportName = t(`workouts.sport.${workout.sport}`);
  const date = new Date(workout.startedAt);
  const pad = (n: number) => String(n).padStart(2, '0');
  const localDay = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const when = `${formatLocalDate(localDay, 'full')} · ${localizeDigits(
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  )}`;

  const exportGpx = () =>
    void shareGpx(workout, track, `${sportName} ${when}`, t('workouts.detail.gpx')).then((r) => {
      if (r === 'unavailable') Alert.alert(t('workouts.detail.shareFailed'));
    });

  const confirmDelete = () =>
    Alert.alert(t('workouts.detail.deleteTitle'), t('workouts.detail.deleteBody'), [
      { text: t('medicines.cancel'), style: 'cancel' },
      {
        text: t('medicines.delete'),
        style: 'destructive',
        onPress: () => {
          void deleteWorkout(db, workout.id);
          nav.goBack();
        },
      },
    ]);

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
      }}
    >
      <View style={{ gap: 2 }}>
        <Text accessibilityRole="header" variant="title">
          {sportName}
        </Text>
        <Text secondary>{when}</Text>
      </View>

      {track.length > 1 ? (
        mapOnWorkouts ? (
          <TileMap route={track} height={300} />
        ) : (
          <RouteMap route={track} height={260} />
        )
      ) : (
        <Text secondary>{t('workouts.detail.noRoute')}</Text>
      )}

      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Figure
            label={t('workouts.stat.distance')}
            value={formatKm(summary.distanceM)}
            unit={t('workouts.unit.km')}
          />
          <Figure label={t('workouts.stat.time')} value={formatClock(summary.elapsedMs)} />
          <Figure
            label={t('workouts.stat.avgPace')}
            value={formatPace(summary.avgPaceSecPerKm)}
            unit={t('workouts.unit.perKm')}
          />
          <Figure
            label={t('workouts.stat.avgSpeed')}
            value={formatSpeed(summary.avgSpeedKmh)}
            unit={t('workouts.unit.kmh')}
          />
          <Figure label={t('workouts.stat.moving')} value={formatClock(summary.movingMs)} />
          <Figure
            label={t('workouts.stat.maxSpeed')}
            value={formatSpeed(summary.maxSpeedKmh)}
            unit={t('workouts.unit.kmh')}
          />
        </View>
      </Card>

      {parts.length > 0 ? (
        <View>
          <SectionTitle>{t('workouts.splits')}</SectionTitle>
          <Card>
            {parts.map((s) => (
              <View
                key={s.km}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 4,
                }}
              >
                <Text>
                  {s.partial
                    ? t('workouts.splitPartial', { m: localizeDigits(Math.round(s.distanceM)) })
                    : t('workouts.splitKm', { n: localizeDigits(s.km) })}
                </Text>
                <Text style={{ fontWeight: '700' }}>
                  {localizeDigits(formatPace(s.paceSecPerKm))}
                  <Text secondary variant="caption">{` ${t('workouts.unit.perKm')}`}</Text>
                </Text>
              </View>
            ))}
          </Card>
        </View>
      ) : null}

      <Button
        label={t('workouts.share.button')}
        onPress={() => nav.navigate('workoutShare', { id: workout.id })}
      />
      <Button variant="secondary" label={t('workouts.detail.gpx')} onPress={exportGpx} />
      <Button variant="danger" label={t('workouts.detail.delete')} onPress={confirmDelete} />
    </ScrollView>
  );
}
