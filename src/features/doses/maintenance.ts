import { useEffect } from 'react';
import { AppState } from 'react-native';

import { db } from '@/db/client';
import { getDeviceTimeZone } from '@/lib/time';

import { ensureDoseWindows, markOverdueMissed, rebuildDosesOnTimeZoneChange } from './service';

export async function runMaintenance() {
  const timeZone = getDeviceTimeZone();
  await rebuildDosesOnTimeZoneChange(db, timeZone);
  await ensureDoseWindows(db, timeZone);
  await markOverdueMissed(db);
}

/** Runs on mount and every time the app returns to the foreground. */
export function useDoseMaintenance() {
  useEffect(() => {
    void runMaintenance();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void runMaintenance();
    });
    return () => sub.remove();
  }, []);
}
