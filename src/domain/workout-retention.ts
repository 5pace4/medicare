/** How long finished workouts stay on the phone before they are deleted. */
export const KEEP_OPTIONS = ['week', 'month', 'quarter', 'forever'] as const;
export type KeepWorkouts = (typeof KEEP_OPTIONS)[number];

const DAY_MS = 86_400_000;
const KEEP_DAYS: Record<Exclude<KeepWorkouts, 'forever'>, number> = {
  week: 7,
  month: 30,
  quarter: 90,
};

/** Workouts that ended before this instant are deleted; null means nothing is ever deleted. */
export function keepCutoff(now: number, keep: KeepWorkouts): number | null {
  return keep === 'forever' ? null : now - KEEP_DAYS[keep] * DAY_MS;
}
