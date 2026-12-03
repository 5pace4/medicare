import * as Notifications from 'expo-notifications';

import { db } from '@/db/client';
import { applyDoseAction, type DoseAction } from '@/features/doses/service';

import { ACTION_SKIP, ACTION_SNOOZE, ACTION_TAKEN, ALARM_SOUND, reminderChannelId } from './config';

const ACTION_MAP: Record<string, DoseAction | undefined> = {
  [ACTION_TAKEN]: 'taken',
  [ACTION_SKIP]: 'skipped',
  [ACTION_SNOOZE]: 'snoozed',
};

type Content = Notifications.NotificationContent;

/**
 * The live listener delivers `content.data` as an object, but the headless task delivers the raw
 * native payload where it is only a JSON string in `dataString`. Accept both.
 */
export function readData(content: Content): Record<string, unknown> {
  if (content.data) return content.data;
  const raw: unknown = (content as { dataString?: unknown }).dataString;
  if (typeof raw !== 'string') return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/**
 * Handles a tap on a reminder button. Runs both in the live app and in the headless background
 * task, so it only touches SQLite and reuses the notification's own text (no i18n needed here).
 * The default tap (open the app) needs no handling: Today shows the dose.
 */
export async function handleReminderResponse(
  response: Notifications.NotificationResponse,
): Promise<void> {
  const action = ACTION_MAP[response.actionIdentifier];
  const { identifier, content } = response.notification.request;
  const data = readData(content);
  const doseId = typeof data.doseId === 'string' ? data.doseId : null;
  if (!action || !doseId) return;

  const snoozedUntil = await applyDoseAction(db, doseId, action);
  await Notifications.dismissNotificationAsync(identifier);

  if (snoozedUntil !== null) {
    // Read from the notification, not the preferences: the headless task starts without them.
    const alarm = data.alarm === true;
    // Same identifier replaces any pending copy of this reminder.
    await Notifications.scheduleNotificationAsync({
      identifier: doseId,
      content: {
        title: content.title ?? '',
        body: content.body ?? '',
        data: { doseId, at: snoozedUntil, exact: data.exact === true, alarm },
        categoryIdentifier: content.categoryIdentifier ?? undefined,
        sound: alarm ? ALARM_SOUND : undefined,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: snoozedUntil,
        channelId: reminderChannelId(data.kind === 'task' ? 'task' : 'dose', alarm),
        delivery: 'alarmClock',
      },
    });
  }
}
