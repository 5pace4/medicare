import type { DoseStatus } from './types';

/** Only this far ahead is handed to the OS; the rest is refilled on app open / action tap. */
export const REMINDER_HORIZON_DAYS = 7;
/** Android and iOS both cap pending alarms (iOS at 64), so never schedule more than this. */
export const MAX_REMINDERS = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ReminderSource {
  id: string;
  scheduledAt: number;
  status: DoseStatus;
  snoozedUntil: number | null;
}

export interface Reminder {
  doseId: string;
  /** UTC epoch ms when the notification must fire. */
  at: number;
}

/**
 * Which notifications should exist right now: the earliest MAX_REMINDERS future triggers inside
 * the horizon. Reminder id == dose id, so syncing is idempotent. A snoozed dose rings at its
 * `snoozedUntil`; acted-on, missed and already-passed doses ring nothing.
 * `leadMs` rings that long before the dose; if that moment already passed but the dose has not,
 * it rings at the dose time instead (e.g. a dose added 3 minutes ahead with a 10-minute lead).
 */
export function planReminders(
  doses: readonly ReminderSource[],
  now: number,
  horizonDays: number = REMINDER_HORIZON_DAYS,
  max: number = MAX_REMINDERS,
  leadMs: number = 0,
): Reminder[] {
  const limit = now + horizonDays * DAY_MS;
  return doses
    .flatMap((d): Reminder[] => {
      if (d.status !== 'pending' && d.status !== 'snoozed') return [];
      const snoozed = d.status === 'snoozed' && d.snoozedUntil !== null;
      let at = snoozed ? (d.snoozedUntil ?? d.scheduledAt) : d.scheduledAt - leadMs;
      if (!snoozed && at <= now) at = d.scheduledAt;
      return at > now && at <= limit ? [{ doseId: d.id, at }] : [];
    })
    .sort((a, b) => a.at - b.at || a.doseId.localeCompare(b.doseId))
    .slice(0, max);
}

/** What to change so the OS schedule matches the plan. */
export function diffReminders(
  planned: readonly Reminder[],
  scheduled: readonly Reminder[],
): { toSchedule: Reminder[]; toCancel: string[] } {
  const scheduledAt = new Map(scheduled.map((r) => [r.doseId, r.at]));
  const plannedIds = new Set(planned.map((r) => r.doseId));
  return {
    toSchedule: planned.filter((r) => scheduledAt.get(r.doseId) !== r.at),
    toCancel: scheduled.filter((r) => !plannedIds.has(r.doseId)).map((r) => r.doseId),
  };
}
