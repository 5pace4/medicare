import * as Location from 'expo-location';

import { db } from '@/db/client';
import type { Sport, WorkoutSummary } from '@/domain/workout';
import i18n from '@/lib/i18n';

import { WORKOUT_TASK } from './location-task';
import { readSteps, unwatchSteps, watchSteps } from './steps';
import {
  beginStepCount,
  endStepCount,
  finishWorkout,
  getActiveWorkout,
  pauseWorkout,
  resumeWorkout,
  startWorkout,
} from './repository';

/** Fix interval per sport: faster movement needs more fixes to keep the line true on bends. */
const INTERVAL_MS: Record<Sport, number> = { walk: 2000, run: 1000, cycle: 1000 };

export type LocationAccess = 'granted' | 'denied' | 'blocked';

export async function requestLocationAccess(): Promise<LocationAccess> {
  const current = await Location.getForegroundPermissionsAsync();
  if (current.granted) return 'granted';
  if (!current.canAskAgain) return 'blocked';
  const asked = await Location.requestForegroundPermissionsAsync();
  if (asked.granted) return 'granted';
  return asked.canAskAgain ? 'denied' : 'blocked';
}

async function startUpdates(sport: Sport): Promise<void> {
  if (await Location.hasStartedLocationUpdatesAsync(WORKOUT_TASK)) return;
  await Location.startLocationUpdatesAsync(WORKOUT_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: INTERVAL_MS[sport],
    distanceInterval: 1,
    // Never let the system stop updates because it thinks we stood still: standing is handled by us.
    pausesUpdatesAutomatically: false,
    // Keeps recording with the screen off. The notification is required by Android and tells the
    // person the phone is using GPS.
    foregroundService: {
      notificationTitle: i18n.t('workouts.notifTitle'),
      notificationBody: i18n.t('workouts.notifBody'),
      killServiceOnDestroy: false,
    },
  });
}

async function stopUpdates(): Promise<void> {
  if (await Location.hasStartedLocationUpdatesAsync(WORKOUT_TASK)) {
    await Location.stopLocationUpdatesAsync(WORKOUT_TASK);
  }
}

export async function startRecording(sport: Sport): Promise<string> {
  const id = await startWorkout(db, sport, Date.now());
  await watchSteps();
  await beginStepCount(db, id, await readSteps());
  await startUpdates(sport);
  return id;
}

export async function pauseRecording(id: string): Promise<void> {
  await endStepCount(db, id, await readSteps());
  unwatchSteps();
  await pauseWorkout(db, id, Date.now());
  await stopUpdates();
}

export async function resumeRecording(id: string, sport: Sport): Promise<void> {
  await resumeWorkout(db, id, Date.now());
  await watchSteps();
  await beginStepCount(db, id, await readSteps());
  await startUpdates(sport);
}

export async function finishRecording(id: string): Promise<WorkoutSummary> {
  await stopUpdates();
  await endStepCount(db, id, await readSteps());
  unwatchSteps();
  return finishWorkout(db, id, Date.now());
}

/** App opened while a workout is recording (it may have been killed): make sure GPS is flowing. */
export async function reviveRecording(): Promise<void> {
  const active = await getActiveWorkout(db);
  if (active?.status === 'recording') {
    // The process may have been restarted: counting needs the sensor registered again.
    if (active.stepsBase !== null) await watchSteps();
    await startUpdates(active.sport);
  }
}
