import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { db } from '@/db/client';

import {
  getReminderStatus,
  openAppSettings,
  requestExactAlarmPermission,
  requestNotificationPermission,
  type ReminderStatus,
} from './permissions';
import { syncReminders } from './scheduler';

/** Ask for notification permission, then schedule whatever is already due in the window. */
export async function enableReminders(): Promise<boolean> {
  const granted = await requestNotificationPermission();
  if (granted) await syncReminders(db);
  return granted;
}

/**
 * Live permission state. Re-checked when the app returns to the foreground, because the user
 * changes these in system settings, outside the app.
 */
export function useReminderStatus() {
  const [status, setStatus] = useState<ReminderStatus | null>(null);

  const refresh = useCallback(() => getReminderStatus().then(setStatus), []);

  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const allowNotifications = useCallback(async () => {
    if (status && !status.canAskAgain) await openAppSettings();
    else await enableReminders();
    await refresh();
  }, [status, refresh]);

  const allowExactAlarms = useCallback(async () => {
    await requestExactAlarmPermission();
    await syncReminders(db, Date.now(), true);
    await refresh();
  }, [refresh]);

  return { status, allowNotifications, allowExactAlarms };
}
