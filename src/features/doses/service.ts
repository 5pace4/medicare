import { and, asc, eq, gte, inArray, isNull, lt } from 'drizzle-orm';

import type { Db } from '@/db/client';
import { doseEvents, medications, schedules, settings, type DoseEventRow } from '@/db/schema';
import { MISSED_GRACE_MS } from '@/domain/adherence';
import { expandOccurrences } from '@/domain/expand-occurrences';
import { addDays } from '@/domain/civil-date';
import { instantToLocalDate, localDayBounds } from '@/domain/time';
import type { DoseStatus, LocalDate, ScheduleRule } from '@/domain/types';
import { newId } from '@/lib/id';

/** Anything with the query builders - works for both `db` and a transaction handle. */
export type Executor = Pick<Db, 'select' | 'insert' | 'update' | 'delete'>;

/** How far ahead dose rows are materialized. Notification window (Phase 2) is a subset. */
export const DOSE_WINDOW_DAYS = 14;

/**
 * Idempotently create `pending` dose rows for [today, today + DOSE_WINDOW_DAYS].
 * Existing rows (same schedule + instant) are left untouched, so history is never overwritten.
 * `fromInstant` skips earlier occurrences (used when a schedule is edited: changes apply from now on).
 */
export async function materializeDoseWindow(
  db: Executor,
  scheduleId: string,
  timeZone: string,
  now: number = Date.now(),
  fromInstant?: number,
): Promise<number> {
  const [row] = await db
    .select({
      schedule: schedules,
      medicationName: medications.name,
      medicationColor: medications.color,
      medicationForm: medications.form,
      kind: medications.kind,
    })
    .from(schedules)
    .innerJoin(medications, eq(medications.id, schedules.medicationId))
    .where(eq(schedules.id, scheduleId))
    .limit(1);
  if (!row) return 0;

  const s = row.schedule;
  const rule: ScheduleRule = {
    times: s.timesJson,
    repeatType: s.repeatType,
    repeatInterval: s.repeatInterval,
    weekdays: s.weekdaysJson,
    startDate: s.startDate,
    endDate: s.endDate,
  };

  const today = instantToLocalDate(now, timeZone);
  const instants = expandOccurrences(
    rule,
    today,
    addDays(today, DOSE_WINDOW_DAYS),
    timeZone,
  ).filter((at) => fromInstant === undefined || at >= fromInstant);
  if (instants.length === 0) return 0;

  await db
    .insert(doseEvents)
    .values(
      instants.map((scheduledAt) => ({
        id: newId(),
        scheduleId: s.id,
        medicationId: s.medicationId,
        medicationNameSnapshot: row.medicationName,
        medicationColorSnapshot: row.medicationColor,
        medicationFormSnapshot: row.medicationForm,
        kindSnapshot: row.kind,
        doseAmountSnapshot: s.doseUnit ? `${s.doseAmount} ${s.doseUnit}` : s.doseAmount,
        scheduledAt,
        status: 'pending' as const,
        updatedAt: now,
      })),
    )
    .onConflictDoNothing();
  return instants.length;
}

export async function listDosesForDay(
  db: Db,
  date: LocalDate,
  timeZone: string,
): Promise<DoseEventRow[]> {
  const { start, end } = localDayBounds(date, timeZone);
  return db
    .select()
    .from(doseEvents)
    .where(and(gte(doseEvents.scheduledAt, start), lt(doseEvents.scheduledAt, end)))
    .orderBy(asc(doseEvents.scheduledAt));
}

export async function setDoseStatus(
  db: Db,
  doseId: string,
  status: Extract<DoseStatus, 'taken' | 'skipped' | 'pending'>,
  now: number = Date.now(),
) {
  await db
    .update(doseEvents)
    .set({
      status,
      actedAt: status === 'pending' ? null : now,
      snoozedUntil: null,
      updatedAt: now,
    })
    .where(eq(doseEvents.id, doseId));
}

export const SNOOZE_MINUTES = 10;

export type DoseAction = 'taken' | 'skipped' | 'snoozed';

/**
 * Applies a notification button (or in-app) action. Idempotent on purpose: with the app alive in
 * the background both the JS listener and the headless task can deliver the same tap.
 * Returns the new `snoozedUntil` when the dose was snoozed, otherwise null.
 */
export async function applyDoseAction(
  db: Db,
  doseId: string,
  action: DoseAction,
  now: number = Date.now(),
  snoozeMinutes: number = SNOOZE_MINUTES,
): Promise<number | null> {
  const [dose] = await db.select().from(doseEvents).where(eq(doseEvents.id, doseId)).limit(1);
  if (!dose || dose.status === 'taken' || dose.status === 'skipped') return null;

  if (action === 'snoozed') {
    if (dose.status === 'snoozed' && (dose.snoozedUntil ?? 0) > now) return null;
    const snoozedUntil = now + snoozeMinutes * 60_000;
    await db
      .update(doseEvents)
      .set({ status: 'snoozed', snoozedUntil, updatedAt: now })
      .where(eq(doseEvents.id, doseId));
    return snoozedUntil;
  }

  await setDoseStatus(db, doseId, action, now);
  return null;
}

/** Doses that may still need a reminder: open, scheduled between `from` and `to`. */
export async function listOpenDoses(db: Db, from: number, to: number): Promise<DoseEventRow[]> {
  return db
    .select()
    .from(doseEvents)
    .where(
      and(
        inArray(doseEvents.status, ['pending', 'snoozed']),
        gte(doseEvents.scheduledAt, from),
        lt(doseEvents.scheduledAt, to),
      ),
    )
    .orderBy(asc(doseEvents.scheduledAt));
}

/**
 * Doses still pending/snoozed long after their time become `missed` (kept as history).
 * Returns how many rows changed.
 */
export async function markOverdueMissed(
  db: Executor,
  now: number = Date.now(),
  graceMs: number = MISSED_GRACE_MS,
): Promise<number> {
  const overdue = await db
    .select({ id: doseEvents.id })
    .from(doseEvents)
    .where(
      and(
        inArray(doseEvents.status, ['pending', 'snoozed']),
        lt(doseEvents.scheduledAt, now - graceMs),
      ),
    );
  if (overdue.length === 0) return 0;
  await db
    .update(doseEvents)
    .set({ status: 'missed', updatedAt: now })
    .where(
      and(
        inArray(doseEvents.status, ['pending', 'snoozed']),
        lt(doseEvents.scheduledAt, now - graceMs),
      ),
    );
  return overdue.length;
}

/** Keeps every active schedule materialized 14 days ahead (call on app start / foreground). */
const TIME_ZONE_KEY = 'dose_time_zone';

/**
 * Dose rows hold absolute instants, so after the device time zone changes (travel) the future
 * pending ones are at the wrong local time. Drop them; `ensureDoseWindows` recreates them at the
 * same wall-clock times in the new zone (floating local time, ADR-0001). Acted-on history stays.
 * Returns true when a change was detected.
 */
export async function rebuildDosesOnTimeZoneChange(
  db: Db,
  timeZone: string,
  now: number = Date.now(),
): Promise<boolean> {
  const [row] = await db.select().from(settings).where(eq(settings.key, TIME_ZONE_KEY)).limit(1);
  if (row?.valueJson === timeZone) return false;
  await db.transaction(async (tx) => {
    if (row) {
      await tx
        .delete(doseEvents)
        .where(and(eq(doseEvents.status, 'pending'), gte(doseEvents.scheduledAt, now)));
    }
    await tx
      .insert(settings)
      .values({ key: TIME_ZONE_KEY, valueJson: timeZone })
      .onConflictDoUpdate({ target: settings.key, set: { valueJson: timeZone } });
  });
  return true;
}

export async function ensureDoseWindows(
  db: Db,
  timeZone: string,
  now: number = Date.now(),
): Promise<void> {
  const rows = await db
    .select({ id: schedules.id })
    .from(schedules)
    .innerJoin(medications, eq(medications.id, schedules.medicationId))
    .where(isNull(medications.archivedAt));
  await db.transaction(async (tx) => {
    // Open doses whose medicine was deleted (older versions kept them) can never be taken.
    await tx
      .delete(doseEvents)
      .where(
        and(isNull(doseEvents.medicationId), inArray(doseEvents.status, ['pending', 'snoozed'])),
      );
    for (const row of rows) await materializeDoseWindow(tx, row.id, timeZone, now);
  });
}
