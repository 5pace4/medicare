import { createTestDb } from '@/db/testing/test-db';
import { doseEvents } from '@/db/schema';
import { instantToLocalDate } from '@/domain/time';

import { ensureDoseWindows } from '../../doses/service';
import { createMedication, updateMedication } from '../repository';
import type { ParsedMedicationInput } from '../schema';

let mockCounter = 0;
jest.mock('@/lib/id', () => ({ newId: () => `id-${++mockCounter}` }));

const TZ = 'Asia/Dhaka';
const NOW = Date.UTC(2026, 10, 28, 5, 0); // 11:00 on 2026-11-28 in Dhaka

function input(endDate: string | null, times = ['08:00', '20:00']): ParsedMedicationInput {
  return {
    name: 'Course',
    kind: 'medicine',
    form: 'tablet',
    schedule: {
      times,
      repeatType: 'daily',
      repeatInterval: 1,
      weekdays: [],
      doseAmount: '1',
      mealRelation: 'none',
      startDate: '2026-11-28',
      endDate,
    },
  } as ParsedMedicationInput;
}

async function days(db: ReturnType<typeof createTestDb>) {
  const rows = await db.select().from(doseEvents);
  return [...new Set(rows.map((r) => instantToLocalDate(r.scheduledAt, TZ)))].sort();
}

describe('a medicine with an end date', () => {
  it('only gets doses up to and including the end date (3-day course)', async () => {
    const db = createTestDb();
    await createMedication(db, input('2026-11-30'), TZ, NOW);
    expect(await days(db)).toEqual(['2026-11-28', '2026-11-29', '2026-11-30']);
  });

  it('keeps that limit after the app refills the dose window later', async () => {
    const db = createTestDb();
    await createMedication(db, input('2026-11-30'), TZ, NOW);
    await ensureDoseWindows(db, TZ, NOW + 24 * 60 * 60_000);
    await ensureDoseWindows(db, TZ, NOW + 5 * 24 * 60 * 60_000);
    expect(await days(db)).toEqual(['2026-11-28', '2026-11-29', '2026-11-30']);
  });

  it('editing an ongoing medicine to a 3-day course removes the later doses', async () => {
    const db = createTestDb();
    const id = await createMedication(db, input(null), TZ, NOW);
    expect((await days(db)).length).toBeGreaterThan(10);
    await updateMedication(db, id, input('2026-11-30'), TZ, NOW);
    expect(await days(db)).toEqual(['2026-11-28', '2026-11-29', '2026-11-30']);
  });

  it('a one-day course gives doses on that day only', async () => {
    const db = createTestDb();
    await createMedication(db, input('2026-11-28'), TZ, NOW);
    expect(await days(db)).toEqual(['2026-11-28']);
  });
});
