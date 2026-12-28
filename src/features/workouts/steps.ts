import { PermissionsAndroid, Platform } from 'react-native';

import {
  hasStepCounter,
  readStepCounter,
  startStepWatch,
  stopStepWatch,
} from '../../../modules/step-counter';

/** True when this phone has a step counter sensor. */
export function stepCounterExists(): boolean {
  return hasStepCounter();
}

async function hasStepAccess(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  // Before Android 10 the sensor needs no permission.
  if (Number(Platform.Version) < 29) return true;
  return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION);
}

export type StepAccess = 'granted' | 'denied' | 'missing';

/** Asks for "Physical activity" (Android 10+) when a workout is about to start. */
export async function requestStepAccess(): Promise<StepAccess> {
  if (!stepCounterExists()) return 'missing';
  if (await hasStepAccess()) return 'granted';
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
  );
  return result === PermissionsAndroid.RESULTS.GRANTED ? 'granted' : 'denied';
}

/** The phone's step total right now, or null when not allowed or not possible. */
export async function readSteps(): Promise<number | null> {
  if (!(await hasStepAccess())) return null;
  return readStepCounter();
}

/** Keeps the counter registered while a workout records; only when allowed. */
export async function watchSteps(): Promise<void> {
  if (await hasStepAccess()) startStepWatch();
}

export function unwatchSteps(): void {
  stopStepWatch();
}
