import { eq } from 'drizzle-orm';

import type { Db } from '@/db/client';
import {
  appointmentQuestions,
  appointmentSymptoms,
  appointments,
  doseEvents,
  medications,
  schedules,
  settings,
} from '@/db/schema';
import {
  BACKUP_APP,
  BACKUP_SCHEMA_VERSION,
  BACKUP_SETTING_KEYS,
  countBackup,
  type Backup,
  type BackupCounts,
} from '@/domain/backup';

export type ImportMode = 'replace' | 'merge';

const LAST_BACKUP_KEY = 'last_backup_at';
/** Keeps every statement far below SQLite's bound-variable limit. */
const CHUNK = 50;

/** Snapshot of everything the user owns, in the public backup format. */
export async function buildBackup(db: Db, now: number = Date.now()): Promise<Backup> {
  const [meds, scheds, doses, appts, symptoms, questions, prefs] = await Promise.all([
    db.select().from(medications),
    db.select().from(schedules),
    db.select().from(doseEvents),
    db.select().from(appointments),
    db.select().from(appointmentSymptoms),
    db.select().from(appointmentQuestions),
    db.select().from(settings),
  ]);
  const wanted: readonly string[] = BACKUP_SETTING_KEYS;
  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now,
    medications: meds,
    schedules: scheds.map(({ timesJson, weekdaysJson, ...s }) => ({
      ...s,
      times: timesJson,
      weekdays: weekdaysJson,
    })),
    doseEvents: doses,
    appointments: appts.map(({ remindersJson, ...a }) => ({ ...a, reminders: remindersJson })),
    appointmentSymptoms: symptoms,
    appointmentQuestions: questions,
    settings: Object.fromEntries(
      prefs.filter((p) => wanted.includes(p.key)).map((p) => [p.key, String(p.valueJson)]),
    ),
  };
}

export interface ImportPreview {
  /** What the file contains. */
  file: BackupCounts;
  /** What merge would add (rows whose id is not on this phone yet). */
  added: BackupCounts;
  /** What replace would delete (current contents of this phone). */
  current: BackupCounts;
}

export async function previewImport(db: Db, backup: Backup): Promise<ImportPreview> {
  const [meds, scheds, doses, appts] = await Promise.all([
    db.select({ id: medications.id }).from(medications),
    db.select({ id: schedules.id }).from(schedules),
    db.select({ id: doseEvents.id }).from(doseEvents),
    db.select({ id: appointments.id }).from(appointments),
  ]);
  const missing = (rows: { id: string }[], have: { id: string }[]) => {
    const ids = new Set(have.map((r) => r.id));
    return rows.filter((r) => !ids.has(r.id)).length;
  };
  return {
    file: countBackup(backup),
    added: {
      medications: missing(backup.medications, meds),
      schedules: missing(backup.schedules, scheds),
      doseEvents: missing(backup.doseEvents, doses),
      appointments: missing(backup.appointments, appts),
    },
    current: {
      medications: meds.length,
      schedules: scheds.length,
      doseEvents: doses.length,
      appointments: appts.length,
    },
  };
}

function chunks<T>(rows: readonly T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += CHUNK) out.push(rows.slice(i, i + CHUNK));
  return out;
}

/**
 * Applies a validated backup in one transaction (all or nothing).
 * - replace: the phone ends up exactly like the file.
 * - merge: rows whose id already exists are kept as they are; only new ones are added. A medicine
 *   already on the phone keeps its own schedule, and the file's doses for it are attached to that
 *   schedule so the same dose is never created twice.
 * Callers run dose maintenance afterwards (re-materialize the window, mark overdue).
 */
export async function applyBackup(db: Db, backup: Backup, mode: ImportMode): Promise<void> {
  await db.transaction(async (tx) => {
    if (mode === 'replace') {
      await tx.delete(doseEvents);
      await tx.delete(schedules);
      await tx.delete(medications);
      // Cascades to their symptoms and questions.
      await tx.delete(appointments);
    }

    const existingMeds = new Set(
      mode === 'merge'
        ? (await tx.select({ id: medications.id }).from(medications)).map((r) => r.id)
        : [],
    );
    const dbScheduleByMed = new Map(
      mode === 'merge'
        ? (await tx.select({ id: schedules.id, m: schedules.medicationId }).from(schedules)).map(
            (r) => [r.m, r.id] as const,
          )
        : [],
    );

    for (const part of chunks(backup.medications)) {
      await tx.insert(medications).values(part).onConflictDoNothing();
    }

    // File schedule id -> the schedule that will actually hold its doses.
    const scheduleFor = new Map<string, string>();
    const toInsert = backup.schedules.filter((s) => {
      const own = existingMeds.has(s.medicationId)
        ? dbScheduleByMed.get(s.medicationId)
        : undefined;
      scheduleFor.set(s.id, own ?? s.id);
      return own === undefined;
    });
    for (const part of chunks(toInsert)) {
      await tx
        .insert(schedules)
        .values(
          part.map(({ times, weekdays, ...s }) => ({
            ...s,
            timesJson: times,
            weekdaysJson: weekdays,
          })),
        )
        .onConflictDoNothing();
    }

    for (const part of chunks(backup.doseEvents)) {
      await tx
        .insert(doseEvents)
        .values(
          part.map((d) => ({
            ...d,
            scheduleId: d.scheduleId === null ? null : (scheduleFor.get(d.scheduleId) ?? null),
          })),
        )
        .onConflictDoNothing();
    }

    // Same id means same row and it is kept as it is; new symptoms and questions are added, even to
    // a visit that is already on the phone.
    for (const part of chunks(backup.appointments)) {
      await tx
        .insert(appointments)
        .values(part.map(({ reminders, ...a }) => ({ ...a, remindersJson: reminders })))
        .onConflictDoNothing();
    }
    for (const part of chunks(backup.appointmentSymptoms)) {
      await tx.insert(appointmentSymptoms).values(part).onConflictDoNothing();
    }
    for (const part of chunks(backup.appointmentQuestions)) {
      await tx.insert(appointmentQuestions).values(part).onConflictDoNothing();
    }

    if (mode === 'replace') {
      for (const [key, value] of Object.entries(backup.settings)) {
        await tx
          .insert(settings)
          .values({ key, valueJson: value })
          .onConflictDoUpdate({ target: settings.key, set: { valueJson: value } });
      }
    }
  });
}

export async function getLastBackupAt(db: Db): Promise<number | null> {
  const [row] = await db.select().from(settings).where(eq(settings.key, LAST_BACKUP_KEY)).limit(1);
  const value = Number(row?.valueJson);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export async function setLastBackupAt(db: Db, now: number = Date.now()): Promise<void> {
  await db
    .insert(settings)
    .values({ key: LAST_BACKUP_KEY, valueJson: String(now) })
    .onConflictDoUpdate({ target: settings.key, set: { valueJson: String(now) } });
}
