/**
 * Step counting during a workout. The phone's step counter holds a running total since the phone
 * last started; a workout keeps the reading taken when it began (or resumed) and adds the
 * difference to its own total when it pauses or ends. `null` means "no step count" (turned off,
 * no permission, or no sensor), which is different from zero steps.
 */

/** Steps taken since `base`. A reading below the baseline means the phone restarted: count none. */
function since(base: number | null, reading: number | null): number {
  if (base === null || reading === null || reading < base) return 0;
  return reading - base;
}

/**
 * The workout's total once the stretch that began at `base` ends with `reading`. While recording
 * the same sum, with the latest reading, gives the live figure.
 */
export function addSteps(
  total: number | null,
  base: number | null,
  reading: number | null,
): number | null {
  return total === null ? null : total + since(base, reading);
}
