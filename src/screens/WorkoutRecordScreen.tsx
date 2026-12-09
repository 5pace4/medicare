import { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, View } from 'react-native';

import { RouteMap } from '@/components/RouteMap';
import { TileMap } from '@/components/TileMap';
import { Segmented } from '@/components/Segmented';
import { spacing, useTheme } from '@/components/theme';
import { Button, Card, Text } from '@/components/ui';
import { db } from '@/db/client';
import { SPORTS, paceSecPerKm, type Sport } from '@/domain/workout';
import { formatClock, formatKm, formatPace } from '@/domain/workout-format';
import {
  deleteWorkout,
  finishRecording,
  pauseRecording,
  requestLocationAccess,
  resumeRecording,
  startRecording,
  type LocationAccess,
} from '@/features/workouts';
import { useActiveWorkout, useGpsLock, useTrack } from '@/features/workouts/hooks';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { useNow } from '@/lib/time';
import { usePreferences } from '@/lib/preferences';
import { useNavigation } from '@/navigation/navigation';

/** A fix this close counts as a good start; anything worse the person can still accept. */
const GOOD_LOCK_M = 20;
/** After this long without a good lock, offer to start anyway. */
const START_ANYWAY_AFTER_MS = 30_000;
/** Shorter than this is nothing worth saving. */
const MIN_SAVED_DISTANCE_M = 50;

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value} ${unit ?? ''}`}
      style={{ flex: 1, alignItems: 'center', gap: 2 }}
    >
      <Text secondary variant="caption">
        {label}
      </Text>
      <Text style={{ fontSize: 26, fontWeight: '700' }}>{localizeDigits(value)}</Text>
      {unit ? (
        <Text secondary variant="caption">
          {unit}
        </Text>
      ) : null}
    </View>
  );
}

/** Pick a sport, wait for a good GPS signal, then record: the same screen follows the workout live. */
export function WorkoutRecordScreen() {
  const active = useActiveWorkout();
  return active ? <Recording workoutId={active.id} /> : <Ready />;
}

function Ready() {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const insets = useInsets();
  const [sport, setSport] = useState<Sport>('walk');
  const [access, setAccess] = useState<LocationAccess | 'unknown'>('unknown');
  const [waitedLong, setWaitedLong] = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    void requestLocationAccess().then(setAccess);
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setWaitedLong(true), START_ANYWAY_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  const { accuracy, position } = useGpsLock(access === 'granted');
  const { liveMapWhileRecording } = usePreferences();
  const good = accuracy !== null && accuracy <= GOOD_LOCK_M;
  const begin = () => {
    setStarting(true);
    void startRecording(sport).catch(() => setStarting(false));
  };

  if (access === 'denied' || access === 'blocked') {
    return (
      <ScrollView contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
        <Card>
          <Text variant="heading">{t('workouts.permission.title')}</Text>
          <Text secondary>{t('workouts.permission.body')}</Text>
          <Button
            label={
              access === 'blocked'
                ? t('workouts.permission.settings')
                : t('workouts.permission.allow')
            }
            onPress={() =>
              access === 'blocked'
                ? void Linking.openSettings()
                : void requestLocationAccess().then(setAccess)
            }
          />
        </Card>
      </ScrollView>
    );
  }

  const gpsText =
    accuracy === null
      ? t('workouts.gps.searching')
      : t(good ? 'workouts.gps.ready' : 'workouts.gps.weak', {
          m: localizeDigits(Math.round(accuracy)),
        });

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
      }}
    >
      <Text variant="heading">{t('workouts.chooseSport')}</Text>
      <Segmented
        label={t('workouts.chooseSport')}
        dots={false}
        value={sport}
        onChange={setSport}
        options={SPORTS.map((s) => ({
          key: s,
          label: t(`workouts.sport.${s}`),
          color: theme.primary,
          soft: theme.primarySoft,
        }))}
      />
      {liveMapWhileRecording && position ? (
        <TileMap route={[position]} height={260} follow />
      ) : null}
      <Card>
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: good ? theme.success : theme.warning, fontWeight: '700', fontSize: 18 }}
        >
          {gpsText}
        </Text>
        {!good ? (
          <Text secondary variant="caption">
            {t('workouts.gps.hint')}
          </Text>
        ) : null}
      </Card>
      <Button label={t('workouts.controls.begin')} disabled={!good || starting} onPress={begin} />
      {!good && waitedLong && accuracy !== null ? (
        <Button
          variant="secondary"
          label={t('workouts.gps.startAnyway')}
          disabled={starting}
          onPress={begin}
        />
      ) : null}
      <Button variant="ghost" label={t('medicines.cancel')} onPress={() => nav.goBack()} />
    </ScrollView>
  );
}

function Recording({ workoutId }: { workoutId: string }) {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const insets = useInsets();
  const active = useActiveWorkout();
  const now = useNow(1000);
  const paused = active?.status === 'paused';
  const track = useTrack(workoutId, !paused);
  const { liveMapWhileRecording } = usePreferences();
  const [mapHeight, setMapHeight] = useState(240);

  if (!active) return null;
  const clockEnd = paused && active.pausedAt !== null ? active.pausedAt : now;
  const elapsed = Math.max(0, clockEnd - active.startedAt - active.pausedMs);
  const pace = paceSecPerKm(active.distanceM, active.movingMs);

  const finish = () =>
    Alert.alert(t('workouts.controls.finishTitle'), t('workouts.controls.finishBody'), [
      { text: t('workouts.controls.keepGoing'), style: 'cancel' },
      {
        text: t('workouts.controls.finish'),
        onPress: () =>
          void finishRecording(workoutId).then((summary) => {
            if (summary.distanceM < MIN_SAVED_DISTANCE_M) {
              void deleteWorkout(db, workoutId);
              Alert.alert(t('workouts.tooShort'));
              nav.goBack();
            } else {
              nav.replace('workout', { id: workoutId });
            }
          }),
      },
    ]);

  return (
    <View
      style={{
        flex: 1,
        padding: spacing.md,
        paddingBottom: spacing.md + insets.bottom,
        gap: spacing.md,
      }}
    >
      <Card>
        <Text
          accessibilityLiveRegion="none"
          style={{ fontSize: 48, fontWeight: '800', textAlign: 'center' }}
        >
          {localizeDigits(formatClock(elapsed))}
        </Text>
        {paused ? (
          <Text style={{ color: theme.warning, fontWeight: '700', textAlign: 'center' }}>
            {t('workouts.controls.paused')}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row' }}>
          <Stat
            label={t('workouts.stat.distance')}
            value={formatKm(active.distanceM)}
            unit={t('workouts.unit.km')}
          />
          <Stat
            label={t('workouts.stat.pace')}
            value={formatPace(pace)}
            unit={t('workouts.unit.perKm')}
          />
        </View>
      </Card>
      {/* The map takes whatever room is left, so Pause and Finish never scroll out of reach. */}
      <View
        style={{ flex: 1, minHeight: 160 }}
        onLayout={(e) => setMapHeight(e.nativeEvent.layout.height)}
      >
        {liveMapWhileRecording ? (
          <TileMap route={track} height={mapHeight} follow />
        ) : (
          <RouteMap route={track} height={mapHeight} />
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Button
            variant="secondary"
            label={paused ? t('workouts.controls.resume') : t('workouts.controls.pause')}
            onPress={() =>
              void (paused ? resumeRecording(workoutId, active.sport) : pauseRecording(workoutId))
            }
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button variant="danger" label={t('workouts.controls.finish')} onPress={finish} />
        </View>
      </View>
    </View>
  );
}
