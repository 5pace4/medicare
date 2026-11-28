import { inArray } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { db } from '@/db/client';
import { doseEvents } from '@/db/schema';

import { handleReminderResponse } from './actions';
import { syncReminders } from './scheduler';

/**
 * Keeps OS alarms in step with the database. Any change to an open dose (add, edit, delete,
 * taken/skipped/undo, snooze, window refill) re-emits the live query and re-syncs. Also syncs on
 * foreground and when the language or lead time changes (text is localized and the trigger time is fixed when
 * scheduled),
 * and listens for button taps while the app is alive; when killed, the background task handles them.
 */
export function useReminderSync(language: string, leadMinutes: number) {
  const { data } = useLiveQuery(
    db
      .select({ id: doseEvents.id })
      .from(doseEvents)
      .where(inArray(doseEvents.status, ['pending', 'snoozed'])),
  );

  useEffect(() => {
    if (data) void syncReminders(db);
  }, [data]);

  useEffect(() => {
    void syncReminders(db, Date.now(), true);
  }, [language, leadMinutes]);

  useEffect(() => {
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncReminders(db);
    });
    const response = Notifications.addNotificationResponseReceivedListener((r) => {
      void handleReminderResponse(r);
    });
    return () => {
      appState.remove();
      response.remove();
    };
  }, []);
}
