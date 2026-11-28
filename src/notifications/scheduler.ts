import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';

import { eq } from 'drizzle-orm';

import type { Db } from '@/db/client';
import { appointments, type AppointmentRow, type DoseEventRow } from '@/db/schema';
import {
  diffKeyed,
  planAppointmentReminders,
  type AppointmentReminder,
} from '@/domain/appointments';
import { compareLocalDates } from '@/domain/civil-date';
import { instantToLocalDate, instantToLocalTime } from '@/domain/time';
import {
  diffReminders,
  MAX_REMINDERS,
  planReminders,
  REMINDER_HORIZON_DAYS,
  type Reminder,
} from '@/domain/reminders';
import { listOpenDoses, SNOOZE_MINUTES } from '@/features/doses/service';
import { formatLocalDate, localizeDigits } from '@/lib/format';
import i18n from '@/lib/i18n';
import { getPreferences } from '@/lib/preferences';
import { getDeviceTimeZone } from '@/lib/time';

import { getReminderStatus } from './permissions';
import {
  ACTION_SKIP,
  ACTION_SNOOZE,
  ACTION_TAKEN,
  APPOINTMENT_CHANNEL_ID,
  CATEGORY_ID,
  CHANNEL_ID,
} from './config';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Channel importance cannot be raised after creation, so it is HIGH from the first release.
 * Re-running only refreshes the localized name/description.
 */
async function ensureChannelsAndCategory(): Promise<void> {
  const t = i18n.t.bind(i18n);
  await Notifications.setNotificationChannelAsync(APPOINTMENT_CHANNEL_ID, {
    name: t('appointment.channelName'),
    description: t('appointment.channelDescription'),
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: t('reminder.channelName'),
    description: t('reminder.channelDescription'),
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  });
  await Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    {
      identifier: ACTION_TAKEN,
      buttonTitle: t('reminder.actionTaken'),
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTION_SNOOZE,
      buttonTitle: t('reminder.actionSnooze', { minutes: localizeDigits(String(SNOOZE_MINUTES)) }),
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTION_SKIP,
      buttonTitle: t('reminder.actionSkip'),
      options: { opensAppToForeground: false },
    },
  ]);
}

function contentFor(dose: DoseEventRow, at: number, exact: boolean, timeZone: string) {
  const time = localizeDigits(instantToLocalTime(dose.scheduledAt, timeZone));
  return {
    title: dose.medicationNameSnapshot,
    body: i18n.t('reminder.body', { time, amount: localizeDigits(dose.doseAmountSnapshot) }),
    data: { doseId: dose.id, at, exact },
    categoryIdentifier: CATEGORY_ID,
  };
}

/**
 * Reminders scheduled while exact alarms were off (or on) are reported with an impossible time,
 * so the diff reschedules them as soon as the permission changes.
 */
function readScheduled(requests: Notifications.NotificationRequest[], exact: boolean): Reminder[] {
  return requests.flatMap((r) => {
    const { doseId, at, exact: wasExact } = r.content.data ?? {};
    if (typeof doseId !== 'string' || typeof at !== 'number') return [];
    return [{ doseId, at: wasExact === exact ? at : -1 }];
  });
}

export interface SyncResult {
  scheduled: number;
  cancelled: number;
}

/** "Today", "Tomorrow" or the date: how the visit is described at the moment the reminder rings. */
function visitDay(visitDate: string, at: number, timeZone: string): string {
  const days = compareLocalDates(visitDate, instantToLocalDate(at, timeZone));
  if (days === 0) return i18n.t('appointment.today');
  if (days === 1) return i18n.t('appointment.countdown.tomorrow');
  return formatLocalDate(visitDate, 'full');
}

function appointmentContent(
  a: AppointmentRow,
  reminder: AppointmentReminder,
  exact: boolean,
  timeZone: string,
) {
  const when = i18n.t('appointment.reminderWhen', {
    day: visitDay(a.date, reminder.at, timeZone),
    time: localizeDigits(a.time),
  });
  return {
    title: a.doctorName,
    body: a.location ? `${when} · ${a.location}` : when,
    data: {
      appointmentId: a.id,
      leadMinutes: reminder.leadMinutes,
      at: reminder.at,
      exact,
      // Changes whenever the visit is edited, so the text on a scheduled reminder never goes stale.
      rev: a.updatedAt,
    },
  };
}

/**
 * Appointment reminders already handed to the OS, in the shape the diff needs. One scheduled with
 * another exact-alarm state or from an older edit of the visit is reported with an impossible
 * time, so the diff replaces it.
 */
function readScheduledAppointments(
  requests: Notifications.NotificationRequest[],
  exact: boolean,
  revisions: ReadonlyMap<string, number>,
): { key: string; at: number }[] {
  return requests.flatMap((r) => {
    const { appointmentId, at, exact: wasExact, rev } = r.content.data ?? {};
    if (typeof appointmentId !== 'string' || typeof at !== 'number') return [];
    const current = wasExact === exact && rev === revisions.get(appointmentId);
    return [{ key: r.identifier, at: current ? at : -1 }];
  });
}

async function syncAppointments(
  db: Db,
  now: number,
  exact: boolean,
  timeZone: string,
  requests: Notifications.NotificationRequest[],
): Promise<SyncResult> {
  const rows = await db.select().from(appointments).where(eq(appointments.status, 'upcoming'));
  const planned = planAppointmentReminders(
    rows.map((a) => ({
      id: a.id,
      date: a.date,
      time: a.time,
      status: a.status,
      reminders: a.remindersJson,
    })),
    now,
    timeZone,
  );
  const revisions = new Map(rows.map((a) => [a.id, a.updatedAt]));
  const { toSchedule, toCancel } = diffKeyed(
    planned,
    readScheduledAppointments(requests, exact, revisions),
  );
  await Promise.all(toCancel.map((key) => Notifications.cancelScheduledNotificationAsync(key)));

  const byId = new Map(rows.map((a) => [a.id, a]));
  const byKey = new Map(planned.map((r) => [r.key, r]));
  for (const { key } of toSchedule) {
    const reminder = byKey.get(key);
    const appointment = reminder ? byId.get(reminder.appointmentId) : undefined;
    if (!reminder || !appointment) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: key,
      content: appointmentContent(appointment, reminder, exact, timeZone),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminder.at,
        channelId: APPOINTMENT_CHANNEL_ID,
        delivery: 'alarmClock',
      },
    });
  }
  return { scheduled: toSchedule.length, cancelled: toCancel.length };
}

async function runSync(db: Db, now: number, force: boolean): Promise<SyncResult> {
  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    return { scheduled: 0, cancelled: 0 };
  }

  await ensureChannelsAndCategory();
  const { exactAlarm } = await getReminderStatus();
  const timeZone = getDeviceTimeZone();
  // Look back one day so a dose snoozed past its original time is still found.
  const doses = await listOpenDoses(db, now - DAY_MS, now + (REMINDER_HORIZON_DAYS + 1) * DAY_MS);
  const leadMs = getPreferences().reminderLeadMinutes * 60_000;
  const planned = planReminders(doses, now, REMINDER_HORIZON_DAYS, MAX_REMINDERS, leadMs);

  if (force) await Notifications.cancelAllScheduledNotificationsAsync();
  const requests = force ? [] : await Notifications.getAllScheduledNotificationsAsync();
  const scheduled = readScheduled(requests, exactAlarm);
  const { toSchedule, toCancel } = diffReminders(planned, scheduled);

  await Promise.all(toCancel.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  const byId = new Map(doses.map((d) => [d.id, d]));
  for (const reminder of toSchedule) {
    const dose = byId.get(reminder.doseId);
    if (!dose) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: reminder.doseId,
      content: contentFor(dose, reminder.at, exactAlarm, timeZone),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminder.at,
        channelId: CHANNEL_ID,
        delivery: 'alarmClock',
      },
    });
  }
  const visits = await syncAppointments(db, now, exactAlarm, timeZone, requests);
  return {
    scheduled: toSchedule.length + visits.scheduled,
    cancelled: toCancel.length + visits.cancelled,
  };
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * Makes the OS alarm list match the dose table (rolling window, see domain/reminders).
 * Safe to call any time and as often as needed: calls run one after another so two syncs never
 * interleave, and only what differs is touched. `force` rebuilds everything (language change).
 */
export function syncReminders(
  db: Db,
  now: number = Date.now(),
  force = false,
): Promise<SyncResult> {
  const next = queue.then(() => runSync(db, now, force));
  queue = next.catch(() => undefined);
  return next;
}
