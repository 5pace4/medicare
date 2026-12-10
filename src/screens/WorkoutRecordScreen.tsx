import { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, View } from 'react-native';

import { RouteMap } from '@/components/RouteMap';
import { LiveMap } from '@/components/LiveMap';
import { Segmented } from '@/components/Segmented';
import { StartButton } from '@/components/StartButton';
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
import {
  useActiveWorkout,
  useGpsLock,
  useLiveSteps,
  useTrack,
} from '@/features/workouts/hooks';
import { requestStepAccess } from '@/features/workouts/steps';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { useNow } from '@/lib/time';
import { usePreferences } from '@/lib/preferences';
import { useNavigation } from '@/navigation/navigation';

/** A fix this close counts as a good lock; the Start rings only brighten from here. */
const GOOD_LOCK_M = 20;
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
  const theme = useTheme();
  const insets = useInsets();
  const [sport, setSport] = useState<Sport>('walk');
  const [access, setAccess] = useState<LocationAccess | 'unknown'>('unknown');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    // Location first; then Physical activity for the step count. Declining it only means no steps.
    void requestLocationAccess().then((a) => {
      setAccess(a);
      if (a === 'granted') void requestStepAccess();
    });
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

  // Start is always allowed: fixes that are too inaccurate are dropped while recording, so
  // starting early only costs the first few metres. The rings dim and slow until there is a lock.
  const showMap = liveMapWhileRecording;

  return (
    <View
      style={{
        flex: 1,
        padding: spacing.md,
        paddingBottom: spacing.xs + insets.bottom,
        gap: spacing.md,
      }}
    >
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
      {/* No text here: until the position is known (or with the map off) the space stays empty. */}
      {showMap && position ? <LiveMap route={[position]} follow /> : <View style={{ flex: 1 }} />}
      <StartButton
        label={t('workouts.controls.begin')}
        calm={!good}
        disabled={starting}
        onPress={begin}
      />
    </View>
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
  const steps = useLiveSteps(active);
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
          {steps !== null ? <Stat label={t('workouts.stat.steps')} value={String(steps)} /> : null}
        </View>
      </Card>
      {/* The map takes whatever room is left, so Pause and Finish never scroll out of reach. */}
      <View
        style={{ flex: 1, minHeight: 160 }}
        onLayout={(e) => setMapHeight(e.nativeEvent.layout.height)}
      >
        {liveMapWhileRecording ? (
          <LiveMap route={track} height={mapHeight} follow />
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
