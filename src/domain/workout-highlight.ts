import type { Sport } from './workout';

export interface PastWorkout {
  sport: Sport;
  distanceM: number;
  movingMs: number;
}

export type Highlight = 'longest' | 'fastest' | 'km5' | 'km10' | 'half' | 'full';

/** Earlier workouts shorter than this say nothing about pace. */
const MIN_PACE_DISTANCE_M = 1000;
/** A workout shorter than this is not called "the longest". */
const MIN_LONGEST_M = 500;

const MILESTONES: { km: number; kind: Highlight }[] = [
  { km: 42.195, kind: 'full' },
  { km: 21.0975, kind: 'half' },
  { km: 10, kind: 'km10' },
  { km: 5, kind: 'km5' },
];

const pace = (w: PastWorkout) => w.movingMs / w.distanceM;

/**
 * What is worth celebrating about a workout, compared with the earlier ones of the same sport:
 * longest yet, fastest yet, or the biggest round distance reached. null when nothing stands out.
 */
export function workoutHighlight(
  now: PastWorkout,
  earlier: readonly PastWorkout[],
): Highlight | null {
  const same = earlier.filter((w) => w.sport === now.sport);
  if (
    same.length > 0 &&
    now.distanceM >= MIN_LONGEST_M &&
    same.every((w) => now.distanceM > w.distanceM)
  ) {
    return 'longest';
  }
  const comparable = same.filter((w) => w.distanceM >= MIN_PACE_DISTANCE_M && w.movingMs > 0);
  if (
    comparable.length > 0 &&
    now.distanceM >= MIN_PACE_DISTANCE_M &&
    now.movingMs > 0 &&
    comparable.every((w) => pace(now) < pace(w))
  ) {
    return 'fastest';
  }
  return MILESTONES.find((m) => now.distanceM >= m.km * 1000)?.kind ?? null;
}
