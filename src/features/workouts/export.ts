import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { WorkoutRow } from '@/db/schema';
import { toGpx, type Fix } from '@/domain/workout';

const FILE_PREFIX = 'medicare-workout-';

/** Removes earlier exports: the share sheet needs a real file, but nothing should linger. */
function purgeExports(): void {
  try {
    for (const entry of Paths.cache.list()) {
      if (entry instanceof File && entry.name.startsWith(FILE_PREFIX)) entry.delete();
    }
  } catch {
    // Best effort: the cache is app-private and the OS clears it under storage pressure.
  }
}

export function gpxFileName(startedAt: number): string {
  const d = new Date(startedAt);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${FILE_PREFIX}${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.gpx`;
}

export type ShareOutcome = 'shared' | 'unavailable';

/** Writes the route as a GPX file and opens the share sheet, so it can go to Strava, Drive, etc. */
export async function shareGpx(
  workout: WorkoutRow,
  track: readonly Fix[],
  name: string,
  dialogTitle: string,
): Promise<ShareOutcome> {
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  purgeExports();
  const file = new File(Paths.cache, gpxFileName(workout.startedAt));
  file.create({ overwrite: true });
  file.write(toGpx({ name, sport: workout.sport, track }));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/gpx+xml', dialogTitle });
  return 'shared';
}
