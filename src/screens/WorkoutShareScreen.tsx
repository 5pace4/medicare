import { desc, eq, lt, and } from 'drizzle-orm';
import * as Sharing from 'expo-sharing';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { SwitchRow } from '@/components/SwitchRow';
import {
  SHARE_CARD_HEIGHT,
  SHARE_CARD_WIDTH,
  WorkoutShareCard,
} from '@/components/WorkoutShareCard';
import { spacing } from '@/components/theme';
import { Button, Text } from '@/components/ui';
import { db } from '@/db/client';
import { workouts } from '@/db/schema';
import { summarize, trimRoute } from '@/domain/workout';
import { formatClock, formatKm, formatPace, formatSpeed } from '@/domain/workout-format';
import { workoutHighlight, type PastWorkout } from '@/domain/workout-highlight';
import { useTrack, useWorkout } from '@/features/workouts/hooks';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { usePreferences } from '@/lib/preferences';

/** How much of each end of the route is left out of the picture when "hide start and end" is on. */
const HIDE_ENDS_M = 200;
/** Take the picture anyway if the map pictures have not all loaded by then (poor connection). */
const MAP_WAIT_MS = 8000;
/** The card is drawn at 340 x 425 dp and saved three times larger. */
const SCALE = 3;

const pad = (n: number) => String(n).padStart(2, '0');

/** A designed picture of a finished workout, ready to post: choose what to hide, then share. */
export function WorkoutShareScreen({ params }: { params: { id: string } }) {
  const t = useT();
  const insets = useInsets();
  const { mapOnWorkouts } = usePreferences();
  const { workout } = useWorkout(params.id);
  const track = useTrack(params.id, false);
  const cardRef = useRef<ComponentRef<typeof View>>(null);
  const [hideEnds, setHideEnds] = useState(true);
  const [earlier, setEarlier] = useState<PastWorkout[]>([]);
  const [mapReady, setMapReady] = useState(!mapOnWorkouts);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!workout) return;
    void db
      .select()
      .from(workouts)
      .where(and(eq(workouts.status, 'finished'), lt(workouts.startedAt, workout.startedAt)))
      .orderBy(desc(workouts.startedAt))
      .then((rows) =>
        setEarlier(
          rows.map((r) => ({ sport: r.sport, distanceM: r.distanceM, movingMs: r.movingMs })),
        ),
      );
  }, [workout]);

  // A weak connection must not block sharing: after a while, go ahead with what has loaded.
  useEffect(() => {
    if (mapReady) return;
    const timer = setTimeout(() => setMapReady(true), MAP_WAIT_MS);
    return () => clearTimeout(timer);
  }, [mapReady]);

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
  const route = useMemo(
    () => (hideEnds ? trimRoute(track, HIDE_ENDS_M) : track),
    [hideEnds, track],
  );

  if (!workout || !summary) return null;

  // With no route drawn there is no map to wait for.
  const ready = mapReady || route.length < 2;
  const sportName = t(`workouts.sport.${workout.sport}`);
  const d = new Date(workout.startedAt);
  const dateText = formatLocalDate(
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    'full',
  );
  const kind = workoutHighlight(
    { sport: workout.sport, distanceM: summary.distanceM, movingMs: summary.movingMs },
    earlier,
  );
  const highlight = kind
    ? t(`workouts.share.highlight.${kind}`, { sport: sportName.toLowerCase() })
    : null;

  const share = async () => {
    setBusy(true);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(t('workouts.detail.shareFailed'));
        return;
      }
      const uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
        width: SHARE_CARD_WIDTH * SCALE,
        height: SHARE_CARD_HEIGHT * SCALE,
      });
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: t('workouts.share.title'),
      });
    } catch {
      Alert.alert(t('workouts.share.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
        alignItems: 'center',
      }}
    >
      <View ref={cardRef} collapsable={false}>
        <WorkoutShareCard
          sportName={sportName}
          dateText={dateText}
          highlight={highlight}
          distance={localizeDigits(formatKm(summary.distanceM))}
          distanceUnit={t('workouts.unit.km')}
          stats={[
            {
              label: t('workouts.stat.time'),
              value: localizeDigits(formatClock(summary.elapsedMs)),
            },
            {
              label: t('workouts.stat.moving'),
              value: localizeDigits(formatClock(summary.movingMs)),
            },
            {
              label: t('workouts.stat.avgPace'),
              value: `${localizeDigits(formatPace(summary.avgPaceSecPerKm))} ${t('workouts.unit.perKm')}`,
            },
            {
              label: t('workouts.stat.avgSpeed'),
              value: `${localizeDigits(formatSpeed(summary.avgSpeedKmh))} ${t('workouts.unit.kmh')}`,
            },
          ]}
          route={route}
          showMap={mapOnWorkouts}
          hideEnds={hideEnds}
          onMapSettled={() => setMapReady(true)}
          brand="Medicare"
        />
      </View>

      <View style={{ alignSelf: 'stretch', gap: spacing.sm }}>
        <SwitchRow label={t('workouts.share.hideEnds')} value={hideEnds} onChange={setHideEnds} />
        <Text secondary style={{ paddingHorizontal: spacing.xs }}>
          {hideEnds && route.length === 0
            ? t('workouts.share.tooShort')
            : t('workouts.share.hideEndsHint')}
        </Text>
        <Button
          label={ready ? t('workouts.share.button') : t('workouts.share.preparing')}
          disabled={!ready || busy}
          onPress={() => void share()}
        />
      </View>
    </ScrollView>
  );
}
