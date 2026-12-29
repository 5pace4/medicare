import { desc, eq, lt, and } from 'drizzle-orm';
import { File } from 'expo-file-system';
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
import { summarize } from '@/domain/workout';
import { formatClock, formatKm, formatPace, formatSpeed } from '@/domain/workout-format';
import { workoutHighlight, type PastWorkout } from '@/domain/workout-highlight';
import { useTrack, useWorkout } from '@/features/workouts/hooks';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { usePreferences } from '@/lib/preferences';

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
  const [mapReady, setMapReady] = useState(false);
  const [busy, setBusy] = useState(false);
  // A gallery picture used as the card background; only held while this screen is open.
  const [photoUri, setPhotoUri] = useState<string | null>(null);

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

  if (!workout || !summary) return null;

  // The map is only drawn when it is on and the person is not hiding where they were.
  const showMap = mapOnWorkouts && !hideEnds && photoUri === null;
  const ready = !showMap || mapReady || track.length < 2;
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

  const choosePhoto = async () => {
    try {
      const picked = await File.pickFileAsync({ mimeTypes: ['image/*'] });
      if (!picked.canceled) setPhotoUri(picked.result.uri);
    } catch {
      Alert.alert(t('workouts.share.photoFailed'));
    }
  };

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
            // Steps when the phone counted some; otherwise moving time.
            workout.steps !== null && workout.steps > 0
              ? {
                  label: t('workouts.stat.steps'),
                  value: localizeDigits(String(workout.steps)),
                }
              : {
                  label: t('workouts.stat.moving'),
                  value: localizeDigits(formatClock(summary.movingMs)),
                },
            {
              label: t('workouts.stat.avgPace'),
              value: localizeDigits(formatPace(summary.avgPaceSecPerKm)),
              unit: t('workouts.unit.perKm'),
            },
            {
              label: t('workouts.stat.avgSpeed'),
              value: localizeDigits(formatSpeed(summary.avgSpeedKmh)),
              unit: t('workouts.unit.kmh'),
            },
          ]}
          route={track}
          showMap={showMap}
          startLabel={t('workouts.share.start')}
          endLabel={t('workouts.share.end')}
          onMapSettled={() => setMapReady(true)}
          brand="Medicare"
          photoUri={photoUri}
        />
      </View>

      <View style={{ alignSelf: 'stretch', gap: spacing.sm }}>
        {mapOnWorkouts && photoUri === null ? (
          <>
            <SwitchRow
              label={t('workouts.share.hideEnds')}
              value={hideEnds}
              onChange={setHideEnds}
            />
            <Text secondary style={{ paddingHorizontal: spacing.xs }}>
              {t('workouts.share.hideEndsHint')}
            </Text>
          </>
        ) : null}
        <Button
          variant="secondary"
          label={photoUri ? t('workouts.share.photoChange') : t('workouts.share.photoAdd')}
          disabled={busy}
          onPress={() => void choosePhoto()}
        />
        {photoUri ? (
          <Button
            variant="ghost"
            label={t('workouts.share.photoRemove')}
            disabled={busy}
            onPress={() => setPhotoUri(null)}
          />
        ) : (
          <Text secondary style={{ paddingHorizontal: spacing.xs }}>
            {t('workouts.share.photoHint')}
          </Text>
        )}
        <Button
          label={ready ? t('workouts.share.button') : t('workouts.share.preparing')}
          disabled={!ready || busy}
          onPress={() => void share()}
        />
      </View>
    </ScrollView>
  );
}
