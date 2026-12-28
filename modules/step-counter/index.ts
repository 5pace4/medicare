import { requireNativeModule } from 'expo';

interface StepCounterNative {
  isAvailable(): boolean;
  startWatching(): void;
  stopWatching(): void;
  read(): Promise<number | null>;
}

let native: StepCounterNative | null = null;
try {
  native = requireNativeModule<StepCounterNative>('StepCounter');
} catch {
  // Not available (unit tests, non-Android): behave as if the phone has no step counter.
}

/** True when the phone has a step counter sensor. */
export function hasStepCounter(): boolean {
  return native?.isAvailable() ?? false;
}

/** Steps counted by the phone since it last started, or null when it cannot be read right now. */
export async function readStepCounter(): Promise<number | null> {
  if (!native) return null;
  try {
    return await native.read();
  } catch {
    return null;
  }
}

/** Keeps the sensor registered (needed on phones whose counter only counts while in use). */
export function startStepWatch(): void {
  try {
    native?.startWatching();
  } catch {
    // Reading then falls back to one-off readings.
  }
}

export function stopStepWatch(): void {
  try {
    native?.stopWatching();
  } catch {
    // Nothing to stop.
  }
}
