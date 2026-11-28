import { createTestDb } from '@/db/testing/test-db';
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
import { parseBackup, serializeBackup } from '@/domain/backup';

import {
  applyBackup,
  buildBackup,
  getLastBackupAt,
  previewImport,
  setLastBackupAt,
} from '../service';

const NOW = Date.UTC(2026, 10, 28, 8, 0);

async function seedMedicine(db: Db, id: string, name: string, scheduleId = `s-${id}`) {
  await db.insert(medications).values({
    id,
    name,
    form: 'tablet',
    createdAt: NOW,
    updatedAt: NOW,
  });
  await db.insert(schedules).values({
    id: scheduleId,
    medicationId: id,
    timesJson: ['08:00', '20:00'],
    repeatType: 'daily',
    weekdaysJson: [],
    startDate: '2026-11-01',
    createdAt: NOW,
    updatedAt: NOW,
  });
}

async function seedDose(
  db: Db,
  id: string,
  medicationId: string | null,
  scheduleId: string | null,
  at: number,
  status: 'pending' | 'taken' | 'missed' = 'taken',
) {
  await db.insert(doseEvents).values({
    id,
    medicationId,
    scheduleId,
    medicationNameSnapshot: 'Snapshot',
    doseAmountSnapshot: '1',
    scheduledAt: at,
    status,
    updatedAt: NOW,
  });
}

async function seedAppointment(db: Db, id: string) {
  await db.insert(appointments).values({
    id,
    doctorName: 'Dr. Rahman',
    date: '2026-12-02',
    time: '10:30',
    remindersJson: [1440, 60],
    createdAt: NOW,
    updatedAt: NOW,
  });
  await db.insert(appointmentSymptoms).values({
    id: `sy-${id}`,
    appointmentId: id,
    text: 'Headache',
    severity: 'severe',
    startedOn: '2026-11-25',
    position: 0,
    createdAt: NOW,
  });
  await db.insert(appointmentQuestions).values({
    id: `q-${id}`,
    appointmentId: id,
    text: 'Need a scan?',
    position: 0,
    createdAt: NOW,
  });
}

async function counts(db: Db) {
  return {
    medications: (await db.select().from(medications)).length,
    schedules: (await db.select().from(schedules)).length,
    doseEvents: (await db.select().from(doseEvents)).length,
    appointments: (await db.select().from(appointments)).length,
    symptoms: (await db.select().from(appointmentSymptoms)).length,
    questions: (await db.select().from(appointmentQuestions)).length,
  };
}

/** A phone with one medicine, and its backup file. */
async function source() {
  const db = createTestDb();
  await seedMedicine(db, 'm1', 'Metformin');
  await seedDose(db, 'd1', 'm1', 's-m1', NOW + 1000);
  await seedDose(db, 'd2', 'm1', 's-m1', NOW + 2000, 'missed');
  await seedDose(db, 'orphan', null, null, NOW - 5000); // history of a deleted medicine
  await seedAppointment(db, 'ap1');
  await db.insert(settings).values([
    { key: 'theme', valueJson: 'dark' },
    { key: 'dose_time_zone', valueJson: 'Asia/Dhaka' },
  ]);
  return { db, backup: await buildBackup(db, NOW) };
}

describe('buildBackup', () => {
  it('exports everything the user owns and only whitelisted settings', async () => {
    const { backup } = await source();
    expect(backup.medications).toHaveLength(1);
    expect(backup.schedules[0]).toMatchObject({ times: ['08:00', '20:00'], weekdays: [] });
    expect(backup.doseEvents).toHaveLength(3);
    expect(backup.appointments[0]).toMatchObject({
      doctorName: 'Dr. Rahman',
      reminders: [1440, 60],
    });
    expect(backup.appointmentSymptoms).toHaveLength(1);
    expect(backup.appointmentQuestions).toHaveLength(1);
    expect(backup.settings).toEqual({ theme: 'dark' });
    expect(backup.exportedAt).toBe(NOW);
  });

  it('produces a file the importer accepts unchanged', async () => {
    const { backup } = await source();
    expect(parseBackup(serializeBackup(backup))).toEqual({ ok: true, backup });
  });
});

describe('applyBackup', () => {
  it('restores into an empty phone (new device)', async () => {
    const { backup } = await source();
    const fresh = createTestDb();
    await applyBackup(fresh, backup, 'replace');
    expect(await counts(fresh)).toEqual({
      medications: 1,
      schedules: 1,
      doseEvents: 3,
      appointments: 1,
      symptoms: 1,
      questions: 1,
    });
    expect(await buildBackup(fresh, NOW)).toEqual(backup);
  });

  it('replace discards what was on the phone', async () => {
    const { backup } = await source();
    const other = createTestDb();
    await seedMedicine(other, 'x1', 'Other');
    await seedDose(other, 'dx', 'x1', 's-x1', NOW);
    await applyBackup(other, backup, 'replace');
    const names = (await other.select().from(medications)).map((m) => m.name);
    expect(names).toEqual(['Metformin']);
    expect((await other.select().from(doseEvents)).map((d) => d.id).sort()).toEqual([
      'd1',
      'd2',
      'orphan',
    ]);
  });

  it('merge keeps local data and adds only what is missing', async () => {
    const { backup } = await source();
    const other = createTestDb();
    await seedMedicine(other, 'x1', 'Other');
    await applyBackup(other, backup, 'merge');
    expect((await other.select().from(medications)).map((m) => m.id).sort()).toEqual(['m1', 'x1']);
    expect((await counts(other)).doseEvents).toBe(3);
  });

  it('merge twice is a no-op', async () => {
    const { backup } = await source();
    const other = createTestDb();
    await applyBackup(other, backup, 'merge');
    const once = await counts(other);
    await applyBackup(other, backup, 'merge');
    expect(await counts(other)).toEqual(once);
  });

  it('merge never overwrites a row that already exists', async () => {
    const { backup } = await source();
    const other = createTestDb();
    await seedMedicine(other, 'm1', 'Renamed on this phone');
    await applyBackup(other, backup, 'merge');
    const [med] = await other.select().from(medications);
    expect(med?.name).toBe('Renamed on this phone');
  });

  it('merge attaches doses to the local schedule of a medicine that already exists', async () => {
    const { backup } = await source();
    const other = createTestDb();
    // Same medicine id, but this phone created its schedule under a different id.
    await seedMedicine(other, 'm1', 'Metformin', 'local-schedule');
    await seedDose(other, 'local-d1', 'm1', 'local-schedule', NOW + 1000); // same dose as file's d1
    await applyBackup(other, backup, 'merge');
    expect(await other.select().from(schedules)).toHaveLength(1);
    const doses = await other.select().from(doseEvents);
    expect(doses.filter((d) => d.scheduledAt === NOW + 1000)).toHaveLength(1);
    expect(doses.find((d) => d.id === 'd2')?.scheduleId).toBe('local-schedule');
  });

  it('replace restores preferences, merge leaves them alone', async () => {
    const { backup } = await source();
    const a = createTestDb();
    await a.insert(settings).values({ key: 'theme', valueJson: 'light' });
    await applyBackup(a, backup, 'merge');
    expect((await a.select().from(settings))[0]?.valueJson).toBe('light');
    await applyBackup(a, backup, 'replace');
    expect((await a.select().from(settings))[0]?.valueJson).toBe('dark');
  });

  it('rolls everything back when the file cannot be applied', async () => {
    const { backup } = await source();
    const other = createTestDb();
    await seedMedicine(other, 'x1', 'Keep me');
    await seedAppointment(other, 'keep');
    const broken = {
      ...backup,
      // Violates the schema's NOT NULL: the insert fails after replace already deleted rows.
      doseEvents: [{ ...backup.doseEvents[0]!, medicationNameSnapshot: null as unknown as string }],
    };
    await expect(applyBackup(other, broken, 'replace')).rejects.toThrow();
    expect(await counts(other)).toEqual({
      medications: 1,
      schedules: 1,
      doseEvents: 0,
      appointments: 1,
      symptoms: 1,
      questions: 1,
    });
    expect((await other.select().from(medications))[0]?.name).toBe('Keep me');
  });

  it('handles a large history (chunked inserts)', async () => {
    const { backup } = await source();
    const many = {
      ...backup,
      doseEvents: Array.from({ length: 2_000 }, (_, i) => ({
        ...backup.doseEvents[0]!,
        id: `bulk-${i}`,
        scheduledAt: NOW + i * 60_000,
      })),
    };
    const fresh = createTestDb();
    await applyBackup(fresh, many, 'replace');
    expect((await counts(fresh)).doseEvents).toBe(2_000);
  });
});

describe('appointments in a backup', () => {
  it('replace swaps the visits on the phone for those in the file, with their details', async () => {
    const { backup } = await source();
    const other = createTestDb();
    await seedAppointment(other, 'local');
    await applyBackup(other, backup, 'replace');
    expect((await other.select().from(appointments)).map((a) => a.id)).toEqual(['ap1']);
    expect(await counts(other)).toMatchObject({ appointments: 1, symptoms: 1, questions: 1 });
  });

  it('merge keeps local visits, adds the missing ones and never duplicates a row', async () => {
    const { backup } = await source();
    const other = createTestDb();
    await seedAppointment(other, 'local');
    await applyBackup(other, backup, 'merge');
    await applyBackup(other, backup, 'merge');
    expect((await other.select().from(appointments)).map((a) => a.id).sort()).toEqual([
      'ap1',
      'local',
    ]);
    expect(await counts(other)).toMatchObject({ appointments: 2, symptoms: 2, questions: 2 });
  });
});

describe('symptoms noted without a visit', () => {
  it('survive a backup and restore, and are kept by both modes', async () => {
    const db = createTestDb();
    await db.insert(appointmentSymptoms).values({
      id: 'note-1',
      appointmentId: null,
      text: 'Tired all day',
      severity: 'moderate',
      startedOn: '2026-11-25',
      position: 0,
      createdAt: NOW,
    });
    const backup = await buildBackup(db, NOW);
    expect(backup.appointmentSymptoms).toHaveLength(1);

    const fresh = createTestDb();
    await applyBackup(fresh, backup, 'replace');
    expect(await buildBackup(fresh, NOW)).toEqual(backup);

    await applyBackup(fresh, backup, 'merge');
    expect(await counts(fresh)).toMatchObject({ symptoms: 1 });
  });
});

describe('previewImport', () => {
  it('reports what the file holds, what merge adds and what replace deletes', async () => {
    const { backup } = await source();
    const other = createTestDb();
    await seedMedicine(other, 'x1', 'Other');
    await seedDose(other, 'dx', 'x1', 's-x1', NOW);
    await applyBackup(other, { ...backup, doseEvents: [backup.doseEvents[0]!] }, 'merge');
    expect(await previewImport(other, backup)).toEqual({
      file: { medications: 1, schedules: 1, doseEvents: 3, appointments: 1 },
      added: { medications: 0, schedules: 0, doseEvents: 2, appointments: 0 },
      current: { medications: 2, schedules: 2, doseEvents: 2, appointments: 1 },
    });
  });
});

describe('last backup time', () => {
  it('is null until the first export, then remembers it', async () => {
    const db = createTestDb();
    expect(await getLastBackupAt(db)).toBeNull();
    await setLastBackupAt(db, NOW);
    expect(await getLastBackupAt(db)).toBe(NOW);
    await setLastBackupAt(db, NOW + 5);
    expect(await getLastBackupAt(db)).toBe(NOW + 5);
  });
});
