import { eq, inArray } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import { db } from '@/db/client';
import { workouts, type WorkoutRow } from '@/db/schema';
import { addSteps } from '@/domain/steps';
import type { Fix, LatLon } from '@/domain/workout';
import { keepCutoff, type KeepWorkouts } from '@/domain/workout-retention';

import { deleteWorkoutsEndedBefore, getWorkoutTrack } from './repository';
import { readSteps } from './steps';

/** The workout being recorded or paused, kept up to date as the background task writes to the DB. */
export function useActiveWorkout(): WorkoutRow | null {
  const { data } = useLiveQuery(
    db
      .select()
      .from(workouts)
      .where(inArray(workouts.status, ['recording', 'paused']))
      .limit(1),
  );
  return data[0] ?? null;
}

export function useWorkout(id: string): { workout: WorkoutRow | null; ready: boolean } {
  const { data, error } = useLiveQuery(db.select().from(workouts).where(eq(workouts.id, id)), [id]);
  return { workout: data[0] ?? null, ready: data !== undefined && !error };
}

/** The stored fixes of a workout, reloaded every few seconds while it is still recording. */
export function useTrack(id: string | null, live: boolean): Fix[] {
  const [track, setTrack] = useState<Fix[]>([]);
  useEffect(() => {
    if (id === null) return;
    let cancelled = false;
    const load = () =>
      void getWorkoutTrack(db, id).then((t) => {
        if (!cancelled) setTrack(t);
      });
    load();
    if (!live) return () => void (cancelled = true);
    const timer = setInterval(load, 4000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [id, live]);
  return track;
}

export interface GpsStatus {
  /** Horizontal accuracy in metres of the latest fix, null while still searching. */
  accuracy: number | null;
  /** Where the phone is now, null while still searching. */
  position: LatLon | null;
}

/** Watches the GPS before a workout starts so the person can wait for a good signal. */
export function useGpsLock(enabled: boolean): GpsStatus {
  const [status, setStatus] = useState<GpsStatus>({ accuracy: null, position: null });
  useEffect(() => {
    if (!enabled) return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    void Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
      (l) =>
        setStatus({
          accuracy: l.coords.accuracy,
          position: { lat: l.coords.latitude, lon: l.coords.longitude },
        }),
    ).then((s) => {
      if (cancelled) s.remove();
      else sub = s;
    });
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [enabled]);
  return status;
}

/** Deletes workouts older than the chosen keep time, at app start and when the choice changes. */
export function useWorkoutCleanup(keep: KeepWorkouts): void {
  useEffect(() => {
    const cutoff = keepCutoff(Date.now(), keep);
    if (cutoff === null) return;
    void deleteWorkoutsEndedBefore(db, cutoff).catch(() => undefined); // best effort; retried next start
  }, [keep]);
}

/** Steps so far in the workout being recorded (null when not counting), refreshed every few seconds. */
export function useLiveSteps(active: WorkoutRow | null): number | null {
  const [reading, setReading] = useState<number | null>(null);
  const counting = active !== null && active.status === 'recording' && active.stepsBase !== null;
  useEffect(() => {
    if (!counting) return;
    let cancelled = false;
    const load = () =>
      void readSteps().then((r) => {
        if (!cancelled) setReading(r);
      });
    load();
    const timer = setInterval(load, 4000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [counting]);
  if (!active) return null;
  return addSteps(active.steps, counting ? active.stepsBase : null, counting ? reading : null);
}
