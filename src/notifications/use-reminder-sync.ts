import { inArray } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { db } from '@/db/client';
import { appointments, doseEvents } from '@/db/schema';

import { handleReminderResponse } from './actions';
import { syncReminders } from './scheduler';

/**
 * Keeps OS alarms in step with the database. Any change to an open dose (add, edit, delete,
 * taken/skipped/undo, snooze, window refill) re-emits the live query and re-syncs. Also syncs on
 * foreground and when the language, lead time or alarm setting changes (text is localized, and the trigger time
 * and channel are fixed when scheduled),
 * and listens for button taps while the app is alive; when killed, the background task handles them.
 */
export function useReminderSync(language: string, leadMinutes: number, asAlarm: boolean) {
  const { data } = useLiveQuery(
    db
      .select({ id: doseEvents.id })
      .from(doseEvents)
      .where(inArray(doseEvents.status, ['pending', 'snoozed'])),
  );

  // Any change to a visit (add, edit, done, cancel, delete) re-plans its reminders.
  const { data: visits } = useLiveQuery(
    db
      .select({
        id: appointments.id,
        date: appointments.date,
        time: appointments.time,
        status: appointments.status,
        reminders: appointments.remindersJson,
        updatedAt: appointments.updatedAt,
      })
      .from(appointments),
  );

  useEffect(() => {
    if (data && visits) void syncReminders(db);
  }, [data, visits]);

  useEffect(() => {
    void syncReminders(db, Date.now(), true);
  }, [language, leadMinutes, asAlarm]);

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
