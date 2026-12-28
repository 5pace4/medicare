import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { db } from '@/db/client';
import type { Fix } from '@/domain/workout';

import { addFixes, getActiveWorkout } from './repository';

export const WORKOUT_TASK = 'workout-location';

export function locationToFix(l: Location.LocationObject): Fix {
  return {
    t: l.timestamp,
    lat: l.coords.latitude,
    lon: l.coords.longitude,
    accuracy: l.coords.accuracy,
    altitude: l.coords.altitude,
  };
}

// Module scope on purpose (imported from index.ts): with the screen off Android may deliver fixes
// to a headless JS context, and the task has to be defined before the first batch arrives. The
// task writes straight to SQLite, so the recording survives the app being swiped away.
TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
  WORKOUT_TASK,
  async ({ data, error }) => {
    if (error || !data?.locations?.length) return;
    const active = await getActiveWorkout(db);
    if (!active) return;
    await addFixes(db, active.id, data.locations.map(locationToFix));
  },
);
