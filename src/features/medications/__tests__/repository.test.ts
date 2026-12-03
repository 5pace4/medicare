import { createTestDb } from '@/db/testing/test-db';
import { doseEvents, medications, schedules } from '@/db/schema';

import { applyDoseAction, ensureDoseWindows, markOverdueMissed } from '../../doses/service';
import { createMedication, deleteMedication } from '../repository';
import type { ParsedMedicationInput } from '../schema';

// expo-crypto needs the native module; ids only have to be unique here.
let mockCounter = 0;
jest.mock('@/lib/id', () => ({ newId: () => `id-${++mockCounter}` }));

const TZ = 'Asia/Dhaka';
const NOW = Date.UTC(2026, 10, 28, 3, 0); // 09:00 in Dhaka

const input: ParsedMedicationInput = {
  name: 'Napa',
  kind: 'medicine',
  form: 'tablet',
  schedule: {
    times: ['08:00', '21:00'],
    repeatType: 'daily',
    repeatInterval: 1,
    weekdays: [],
    doseAmount: '1',
    mealRelation: 'none',
    startDate: '2026-11-28',
    endDate: null,
  },
} as ParsedMedicationInput;

describe('deleteMedication', () => {
  it('removes upcoming doses so they stop showing, but keeps acted-on history', async () => {
    const db = createTestDb();
    const id = await createMedication(db, input, TZ, NOW);
    const all = await db.select().from(doseEvents);
    expect(all.length).toBeGreaterThan(10); // 14-day window

    const [first] = all.sort((a, b) => a.scheduledAt - b.scheduledAt);
    await applyDoseAction(db, first!.id, 'taken', NOW);

    await deleteMedication(db, id);

    const rest = await db.select().from(doseEvents);
    expect(rest).toHaveLength(1);
    expect(rest[0]).toMatchObject({
      status: 'taken',
      medicationId: null,
      medicationNameSnapshot: 'Napa',
    });
    expect(await db.select().from(medications)).toHaveLength(0);
    expect(await db.select().from(schedules)).toHaveLength(0);
  });

  it('ensureDoseWindows does not bring a deleted medicine back', async () => {
    const db = createTestDb();
    const id = await createMedication(db, input, TZ, NOW);
    await deleteMedication(db, id);
    await ensureDoseWindows(db, TZ, NOW);
    expect(await db.select().from(doseEvents)).toHaveLength(0);
  });
});

describe('applyDoseAction', () => {
  async function oneDose() {
    const db = createTestDb();
    await createMedication(db, input, TZ, NOW);
    const [dose] = (await db.select().from(doseEvents)).sort(
      (a, b) => a.scheduledAt - b.scheduledAt,
    );
    return { db, dose: dose! };
  }

  it('snoozes once: a second tap while snoozed changes nothing', async () => {
    const { db, dose } = await oneDose();
    const until = await applyDoseAction(db, dose.id, 'snoozed', NOW, 10);
    expect(until).toBe(NOW + 10 * 60_000);
    expect(await applyDoseAction(db, dose.id, 'snoozed', NOW + 1000, 10)).toBeNull();
    const row = (await db.select().from(doseEvents)).find((d) => d.id === dose.id);
    expect(row).toMatchObject({ status: 'snoozed', snoozedUntil: NOW + 10 * 60_000 });
  });

  it('ignores actions on a dose that is already taken or skipped', async () => {
    const { db, dose } = await oneDose();
    await applyDoseAction(db, dose.id, 'taken', NOW);
    expect(await applyDoseAction(db, dose.id, 'skipped', NOW + 5)).toBeNull();
    const row = (await db.select().from(doseEvents)).find((d) => d.id === dose.id);
    expect(row?.status).toBe('taken');
  });
});

describe('markOverdueMissed', () => {
  it('marks open doses long past as missed, leaves recent and acted ones', async () => {
    const db = createTestDb();
    await createMedication(db, input, TZ, NOW);
    const rows = await db.select().from(doseEvents);
    const missedCount = await markOverdueMissed(db, NOW + 2 * 24 * 60 * 60_000, 60 * 60_000);
    expect(missedCount).toBeGreaterThan(0);
    const after = await db.select().from(doseEvents);
    expect(after.filter((d) => d.status === 'missed').length).toBe(missedCount);
    expect(after.length).toBe(rows.length);
  });
});
