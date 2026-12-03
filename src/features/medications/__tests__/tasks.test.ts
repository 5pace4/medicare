import { createTestDb } from '@/db/testing/test-db';
import { doseEvents, medications } from '@/db/schema';

import { createMedication, listActiveMedications } from '../repository';
import { medicationInputSchema } from '../schema';

// expo-crypto needs the native module; ids only have to be unique here.
let mockCounter = 0;
jest.mock('@/lib/id', () => ({ newId: () => `id-${++mockCounter}` }));

const TZ = 'Asia/Dhaka';
const NOW = Date.UTC(2026, 10, 28, 3, 0); // 09:00 in Dhaka

const schedule = {
  times: ['07:00'],
  repeatType: 'daily' as const,
  repeatInterval: 1,
  weekdays: [],
  mealRelation: 'none' as const,
  startDate: '2026-11-28',
  endDate: null,
};

const medicine = medicationInputSchema.parse({
  name: 'Napa',
  form: 'tablet',
  schedule: { ...schedule, doseAmount: '1' },
});

const task = medicationInputSchema.parse({
  name: 'Exercise',
  kind: 'task',
  form: 'other',
  schedule: { ...schedule, doseAmount: '30', doseUnit: 'min' },
});

describe('tasks share the medicine pipeline', () => {
  it('an item is a medicine unless it says it is a task', () => {
    expect(medicine.kind).toBe('medicine');
    expect(task.kind).toBe('task');
  });

  it('a task needs no dose amount, a medicine does', () => {
    const base = { name: 'X', form: 'other', schedule: { ...schedule, doseAmount: '' } };
    expect(medicationInputSchema.safeParse({ ...base, kind: 'task' }).success).toBe(true);
    expect(medicationInputSchema.safeParse({ ...base, kind: 'medicine' }).success).toBe(false);
  });

  it('stores the kind and copies it onto every due item', async () => {
    const db = createTestDb();
    await createMedication(db, task, TZ, NOW);
    const [row] = await db.select().from(medications);
    expect(row?.kind).toBe('task');
    const doses = await db.select().from(doseEvents);
    expect(doses.length).toBeGreaterThan(10);
    expect(doses.every((d) => d.kindSnapshot === 'task')).toBe(true);
    expect(doses[0]?.doseAmountSnapshot).toBe('30 min');
  });

  it('medicines keep their kind', async () => {
    const db = createTestDb();
    await createMedication(db, medicine, TZ, NOW);
    const doses = await db.select().from(doseEvents);
    expect(doses.every((d) => d.kindSnapshot === 'medicine')).toBe(true);
  });

  it('lists medicines and tasks apart; the default is medicines', async () => {
    const db = createTestDb();
    await createMedication(db, medicine, TZ, NOW);
    await createMedication(db, task, TZ, NOW);
    expect((await listActiveMedications(db)).map((m) => m.name)).toEqual(['Napa']);
    expect((await listActiveMedications(db, 'task')).map((m) => m.name)).toEqual(['Exercise']);
  });
});
