import { and, asc, eq, gte, inArray, isNull } from 'drizzle-orm';

import type { Db } from '@/db/client';
import {
  doseEvents,
  medications,
  schedules,
  type MedicationRow,
  type ScheduleRow,
} from '@/db/schema';
import type { ItemKind, ScheduleRule } from '@/domain/types';
import { newId } from '@/lib/id';

import { materializeDoseWindow, type Executor } from '../doses/service';
import type { ParsedMedicationInput } from './schema';

export type MedicationWithSchedule = MedicationRow & { schedule: ScheduleRow | null };

export function scheduleRowToRule(row: ScheduleRow): ScheduleRule {
  return {
    times: row.timesJson,
    repeatType: row.repeatType,
    repeatInterval: row.repeatInterval,
    weekdays: row.weekdaysJson,
    startDate: row.startDate,
    endDate: row.endDate,
  };
}

function medicationValues(input: ParsedMedicationInput, now: number) {
  return {
    name: input.name,
    form: input.form,
    strengthValue: input.strengthValue ?? null,
    strengthUnit: input.strengthUnit ?? null,
    notes: input.notes ?? null,
    color: input.color ?? null,
    stockCount: input.stockCount ?? null,
    updatedAt: now,
  };
}

function scheduleValues(input: ParsedMedicationInput, now: number) {
  const s = input.schedule;
  return {
    timesJson: [...new Set(s.times)].sort(),
    repeatType: s.repeatType,
    repeatInterval: s.repeatInterval,
    weekdaysJson: [...new Set(s.weekdays)].sort(),
    doseAmount: s.doseAmount,
    doseUnit: s.doseUnit ?? null,
    mealRelation: s.mealRelation,
    startDate: s.startDate,
    endDate: s.endDate,
    updatedAt: now,
  };
}

async function insertSchedule(
  tx: Executor,
  medicationId: string,
  input: ParsedMedicationInput,
  now: number,
): Promise<string> {
  const scheduleId = newId();
  await tx
    .insert(schedules)
    .values({ id: scheduleId, medicationId, createdAt: now, ...scheduleValues(input, now) });
  return scheduleId;
}

/** Creates a medicine + its schedule atomically and materializes the upcoming dose window. */
export async function createMedication(
  db: Db,
  input: ParsedMedicationInput,
  timeZone: string,
  now: number = Date.now(),
): Promise<string> {
  const medicationId = newId();
  await db.transaction(async (tx) => {
    await tx.insert(medications).values({
      id: medicationId,
      kind: input.kind,
      createdAt: now,
      ...medicationValues(input, now),
    });
    const scheduleId = await insertSchedule(tx, medicationId, input, now);
    await materializeDoseWindow(tx, scheduleId, timeZone, now);
  });
  return medicationId;
}

/**
 * Edits a medicine and its schedule. Changes apply from `now` on: upcoming pending/snoozed doses
 * are replaced, while doses already taken, skipped, missed, or earlier today stay as history.
 */
export async function updateMedication(
  db: Db,
  id: string,
  input: ParsedMedicationInput,
  timeZone: string,
  now: number = Date.now(),
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.update(medications).set(medicationValues(input, now)).where(eq(medications.id, id));

    const [existing] = await tx
      .select({ id: schedules.id })
      .from(schedules)
      .where(eq(schedules.medicationId, id))
      .limit(1);

    if (!existing) {
      const scheduleId = await insertSchedule(tx, id, input, now);
      await materializeDoseWindow(tx, scheduleId, timeZone, now);
      return;
    }

    await tx.update(schedules).set(scheduleValues(input, now)).where(eq(schedules.id, existing.id));
    await tx
      .delete(doseEvents)
      .where(
        and(
          eq(doseEvents.scheduleId, existing.id),
          inArray(doseEvents.status, ['pending', 'snoozed']),
          gte(doseEvents.scheduledAt, now),
        ),
      );
    await materializeDoseWindow(tx, existing.id, timeZone, now, now);
  });
}

export async function getMedicationWithSchedule(
  db: Db,
  id: string,
): Promise<MedicationWithSchedule | null> {
  const [row] = await db
    .select()
    .from(medications)
    .leftJoin(schedules, eq(schedules.medicationId, medications.id))
    .where(eq(medications.id, id))
    .limit(1);
  return row ? { ...row.medications, schedule: row.schedules } : null;
}

/** Active items of one kind. The default is medicines, so existing callers never see tasks. */
export async function listActiveMedications(
  db: Db,
  kind: ItemKind = 'medicine',
): Promise<MedicationWithSchedule[]> {
  const rows = await db
    .select()
    .from(medications)
    .leftJoin(schedules, eq(schedules.medicationId, medications.id))
    .where(and(isNull(medications.archivedAt), eq(medications.kind, kind)))
    .orderBy(asc(medications.name));
  return rows.map((r) => ({ ...r.medications, schedule: r.schedules }));
}

export async function archiveMedication(db: Db, id: string, now: number = Date.now()) {
  await db
    .update(medications)
    .set({ archivedAt: now, updatedAt: now })
    .where(eq(medications.id, id));
}

/**
 * Hard delete: cascades to schedules. Doses nobody acted on (pending/snoozed) are removed so they
 * stop showing on Today and History; taken/skipped/missed doses stay as history with their name
 * snapshot (dose_events.medication_id is set to NULL).
 */
export async function deleteMedication(db: Db, id: string) {
  await db.transaction(async (tx) => {
    await tx
      .delete(doseEvents)
      .where(
        and(eq(doseEvents.medicationId, id), inArray(doseEvents.status, ['pending', 'snoozed'])),
      );
    await tx.delete(medications).where(eq(medications.id, id));
  });
}
