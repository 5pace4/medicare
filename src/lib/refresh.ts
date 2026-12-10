import { useSyncExternalStore } from 'react';

import { db } from '@/db/client';
import { syncReminders } from '@/notifications/scheduler';

/**
 * Pull-to-refresh. Lists update by themselves when the data changes, but a change made outside
 * the screen (a reminder button used while the app was closed, the clock passing midnight, a
 * file restored) can be missed. A refresh rebuilds the reminder window from the database and
 * bumps a counter that screens use to read their data and "now" again.
 */
let tick = 0;
let stamp = 0;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** Changes every time the person pulls to refresh; use it as a query dependency. */
export function useRefreshTick(): number {
  return useSyncExternalStore(subscribe, () => tick);
}

/** When the last refresh happened (epoch ms, 0 before the first). */
export function useRefreshStamp(): number {
  return useSyncExternalStore(subscribe, () => stamp);
}

export async function refreshApp(): Promise<void> {
  try {
    await syncReminders(db, Date.now(), true);
  } finally {
    tick += 1;
    stamp = Date.now();
    for (const l of listeners) l();
  }
}
