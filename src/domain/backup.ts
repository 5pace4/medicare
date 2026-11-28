import { z } from 'zod';

import { DOSE_STATUSES, MEAL_RELATIONS, MEDICATION_FORMS, REPEAT_TYPES } from './types';

/**
 * Backup file format (CLAUDE.md 4.5). A public contract: never change what version 1 means,
 * add a new version and keep this importer forever. Files are untrusted input, so everything is
 * validated and bounded before it reaches the database.
 */

export const BACKUP_APP = 'medicare';
export const BACKUP_SCHEMA_VERSION = 1;

/** Settings that travel with a backup. Device state (time zone, notification bookkeeping) stays out. */
export const BACKUP_SETTING_KEYS = ['theme', 'language', 'reminder_lead_minutes'] as const;

const MAX_MEDICATIONS = 2_000;
const MAX_SCHEDULES = 4_000;
const MAX_DOSE_EVENTS = 200_000;

const id = z.string().min(1).max(64);
const epoch = z.number().int().nonnegative();
const shortText = z.string().max(200);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

const medication = z.object({
  id,
  name: z.string().min(1).max(200),
  form: z.enum(MEDICATION_FORMS),
  strengthValue: shortText.nullable(),
  strengthUnit: shortText.nullable(),
  notes: z.string().max(5_000).nullable(),
  color: shortText.nullable(),
  stockCount: z.number().int().nonnegative().nullable(),
  archivedAt: epoch.nullable(),
  createdAt: epoch,
  updatedAt: epoch,
});

const schedule = z.object({
  id,
  medicationId: id,
  times: z.array(time).min(1).max(48),
  repeatType: z.enum(REPEAT_TYPES),
  repeatInterval: z.number().int().min(1).max(365),
  weekdays: z.array(z.number().int().min(1).max(7)).max(7),
  doseAmount: shortText,
  doseUnit: shortText.nullable(),
  mealRelation: z.enum(MEAL_RELATIONS),
  startDate: date,
  endDate: date.nullable(),
  createdAt: epoch,
  updatedAt: epoch,
});

const doseEvent = z.object({
  id,
  scheduleId: id.nullable(),
  medicationId: id.nullable(),
  medicationNameSnapshot: z.string().max(200),
  doseAmountSnapshot: shortText,
  medicationColorSnapshot: shortText.nullable(),
  medicationFormSnapshot: z.enum(MEDICATION_FORMS).nullable(),
  scheduledAt: epoch,
  status: z.enum(DOSE_STATUSES),
  actedAt: epoch.nullable(),
  snoozedUntil: epoch.nullable(),
  updatedAt: epoch,
});

const backupSchema = z.object({
  app: z.literal(BACKUP_APP),
  schemaVersion: z.literal(BACKUP_SCHEMA_VERSION),
  exportedAt: epoch,
  medications: z.array(medication).max(MAX_MEDICATIONS),
  schedules: z.array(schedule).max(MAX_SCHEDULES),
  doseEvents: z.array(doseEvent).max(MAX_DOSE_EVENTS),
  settings: z.record(z.string(), z.string().max(100)),
});

export type BackupMedication = z.infer<typeof medication>;
export type BackupSchedule = z.infer<typeof schedule>;
export type BackupDoseEvent = z.infer<typeof doseEvent>;
export type Backup = z.infer<typeof backupSchema>;

export interface BackupCounts {
  medications: number;
  schedules: number;
  doseEvents: number;
}

export function countBackup(backup: Backup): BackupCounts {
  return {
    medications: backup.medications.length,
    schedules: backup.schedules.length,
    doseEvents: backup.doseEvents.length,
  };
}

export type BackupParseFailure =
  'invalid_json' | 'not_a_backup' | 'unsupported_version' | 'invalid_data';

export type BackupParseResult =
  { ok: true; backup: Backup } | { ok: false; reason: BackupParseFailure };

/**
 * Drops dangling references so the file can be applied under foreign keys: a schedule whose
 * medicine is absent is removed with its doses' link, a dose pointing nowhere keeps its history
 * (name snapshot) but loses the link. Duplicate ids keep the first occurrence.
 */
function normalize(backup: Backup): Backup {
  const unique = <T extends { id: string }>(rows: T[]): T[] => {
    const seen = new Set<string>();
    return rows.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
  };
  const medications = unique(backup.medications);
  const medicationIds = new Set(medications.map((m) => m.id));
  const schedules = unique(backup.schedules).filter((s) => medicationIds.has(s.medicationId));
  const scheduleIds = new Set(schedules.map((s) => s.id));
  const doseEvents = unique(backup.doseEvents).map((d) => ({
    ...d,
    scheduleId: d.scheduleId !== null && scheduleIds.has(d.scheduleId) ? d.scheduleId : null,
    medicationId:
      d.medicationId !== null && medicationIds.has(d.medicationId) ? d.medicationId : null,
  }));
  const settings = Object.fromEntries(
    Object.entries(backup.settings).filter(([k]) =>
      (BACKUP_SETTING_KEYS as readonly string[]).includes(k),
    ),
  );
  return { ...backup, medications, schedules, doseEvents, settings };
}

/** Parses decrypted/plain backup text. Never throws. */
export function parseBackup(text: string): BackupParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }
  if (typeof json !== 'object' || json === null) return { ok: false, reason: 'not_a_backup' };
  const head = json as { app?: unknown; schemaVersion?: unknown };
  if (head.app !== BACKUP_APP || typeof head.schemaVersion !== 'number') {
    return { ok: false, reason: 'not_a_backup' };
  }
  if (head.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, reason: 'unsupported_version' };
  }
  const parsed = backupSchema.safeParse(json);
  return parsed.success
    ? { ok: true, backup: normalize(parsed.data) }
    : { ok: false, reason: 'invalid_data' };
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify(backup);
}

/** `medicare-backup-2026-11-28` (local date, so the name matches the user's calendar). */
export function backupFileName(localDate: string, encrypted: boolean): string {
  return `medicare-backup-${localDate}${encrypted ? '-encrypted' : ''}.json`;
}

const DAY_MS = 24 * 60 * 60 * 1000;
export const BACKUP_STALE_DAYS = 30;

/** Whole days since the last backup, or null when there never was one. */
export function daysSinceBackup(lastBackupAt: number | null, now: number): number | null {
  if (lastBackupAt === null) return null;
  return Math.max(0, Math.floor((now - lastBackupAt) / DAY_MS));
}
