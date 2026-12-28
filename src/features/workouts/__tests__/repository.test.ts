import { eq } from 'drizzle-orm';

import { createTestDb } from '@/db/testing/test-db';
import { workoutPoints, workouts } from '@/db/schema';
import type { Fix } from '@/domain/workout';

import {
  addFixes,
  beginStepCount,
  endStepCount,
  deleteWorkout,
  deleteWorkoutsEndedBefore,
  finishWorkout,
  getActiveWorkout,
  getWorkoutTrack,
  listWorkouts,
  pauseWorkout,
  resumeWorkout,
  startWorkout,
} from '../repository';

let mockCounter = 0;
jest.mock('@/lib/id', () => ({ newId: () => `w-${++mockCounter}` }));

const T0 = Date.UTC(2026, 11, 9, 1, 0, 0);
const M_PER_DEG_LAT = 111_194.93;

/** Walking north at 2 m/s, one fix every 5 s (10 m apart). */
function walk(count: number, startT = T0, startStep = 0): Fix[] {
  return Array.from({ length: count }, (_, i) => ({
    t: startT + (startStep + i) * 5000,
    lat: 23.8 + ((startStep + i) * 10) / M_PER_DEG_LAT,
    lon: 90.4,
    accuracy: 6,
    altitude: null,
  }));
}

describe('workout lifecycle', () => {
  it('starts recording, and only one workout can be active', async () => {
    const db = createTestDb();
    const id = await startWorkout(db, 'run', T0);
    expect(await getActiveWorkout(db)).toMatchObject({ id, sport: 'run', status: 'recording' });
    await expect(startWorkout(db, 'walk', T0 + 1000)).rejects.toThrow(/already/i);
  });

  it('adds trusted fixes, counts distance live, and drops bad ones', async () => {
    const db = createTestDb();
    const id = await startWorkout(db, 'walk', T0);
    const fixes = walk(11); // 100 m
    const bad: Fix = { ...fixes[5]!, t: fixes[5]!.t + 1, accuracy: 80 };
    await addFixes(db, id, [...fixes.slice(0, 6), bad, ...fixes.slice(6)]);

    const active = await getActiveWorkout(db);
    expect(active!.distanceM).toBeGreaterThan(95);
    expect(active!.distanceM).toBeLessThan(105);
    expect(await db.select().from(workoutPoints)).toHaveLength(11);
  });

  it('keeps going across batches: the next batch compares with the last stored fix', async () => {
    const db = createTestDb();
    const id = await startWorkout(db, 'walk', T0);
    await addFixes(db, id, walk(6));
    await addFixes(db, id, walk(6, T0, 6));
    const active = await getActiveWorkout(db);
    expect(active!.distanceM).toBeGreaterThan(105);
    expect(await db.select().from(workoutPoints)).toHaveLength(12);
  });

  it('ignores fixes while paused', async () => {
    const db = createTestDb();
    const id = await startWorkout(db, 'walk', T0);
    await addFixes(db, id, walk(3));
    await pauseWorkout(db, id, T0 + 20_000);
    await addFixes(db, id, walk(3, T0, 4));
    expect(await db.select().from(workoutPoints)).toHaveLength(3);
    expect((await getActiveWorkout(db))!.status).toBe('paused');
  });

  it('adds the paused time up on resume', async () => {
    const db = createTestDb();
    const id = await startWorkout(db, 'walk', T0);
    await pauseWorkout(db, id, T0 + 10_000);
    await resumeWorkout(db, id, T0 + 70_000);
    const row = (await getActiveWorkout(db))!;
    expect(row).toMatchObject({ status: 'recording', pausedMs: 60_000, pausedAt: null });
  });

  it('finish closes a paused workout too and totals everything from the stored fixes', async () => {
    const db = createTestDb();
    const id = await startWorkout(db, 'run', T0);
    await addFixes(db, id, walk(101)); // 1 km over 500 s
    await pauseWorkout(db, id, T0 + 500_000);
    const summary = await finishWorkout(db, id, T0 + 560_000);

    expect(summary.distanceM).toBeGreaterThan(990);
    expect(summary.distanceM).toBeLessThan(1010);
    expect(summary.elapsedMs).toBe(500_000); // the last 60 s were paused
    const [row] = await db.select().from(workouts);
    expect(row).toMatchObject({ status: 'finished', endedAt: T0 + 560_000, pausedAt: null });
    expect(row!.movingMs).toBeGreaterThan(490_000);
    expect(await getActiveWorkout(db)).toBeNull();
  });

  it('lists finished workouts newest first, and hides the one in progress', async () => {
    const db = createTestDb();
    const a = await startWorkout(db, 'walk', T0);
    await addFixes(db, a, walk(11));
    await finishWorkout(db, a, T0 + 60_000);
    const b = await startWorkout(db, 'cycle', T0 + 86_400_000);
    await addFixes(db, b, walk(11, T0 + 86_400_000));
    await finishWorkout(db, b, T0 + 86_460_000);
    await startWorkout(db, 'run', T0 + 2 * 86_400_000);

    const list = await listWorkouts(db);
    expect(list.map((w) => w.id)).toEqual([b, a]);
  });

  it('returns the stored track in time order and deletes with its points', async () => {
    const db = createTestDb();
    const id = await startWorkout(db, 'walk', T0);
    await addFixes(db, id, walk(5));
    const track = await getWorkoutTrack(db, id);
    expect(track).toHaveLength(5);
    expect(track.map((f) => f.t)).toEqual([...track.map((f) => f.t)].sort((x, y) => x - y));

    await deleteWorkout(db, id);
    expect(await db.select().from(workouts)).toHaveLength(0);
    expect(await db.select().from(workoutPoints)).toHaveLength(0);
  });

  it('deletes finished workouts older than the cutoff, never one in progress', async () => {
    const db = createTestDb();
    const old = await startWorkout(db, 'walk', T0);
    await addFixes(db, old, walk(11));
    await finishWorkout(db, old, T0 + 60_000);
    const recent = await startWorkout(db, 'run', T0 + 8 * 86_400_000);
    await addFixes(db, recent, walk(11, T0 + 8 * 86_400_000));
    await finishWorkout(db, recent, T0 + 8 * 86_400_000 + 60_000);
    const active = await startWorkout(db, 'cycle', T0 + 9 * 86_400_000);

    const removed = await deleteWorkoutsEndedBefore(db, T0 + 7 * 86_400_000);

    expect(removed).toBe(1);
    const ids = (await db.select().from(workouts)).map((w) => w.id).sort();
    expect(ids).toEqual([recent, active].sort());
    const points = await db.select().from(workoutPoints);
    expect(points.every((p) => p.workoutId !== old)).toBe(true);
  });
});

describe('step counting', () => {
  const stepsOf = async (db: ReturnType<typeof createTestDb>, id: string) =>
    (await db.select().from(workouts).where(eq(workouts.id, id)))[0];

  it('adds the steps of each stretch and skips the paused time', async () => {
    const db = createTestDb();
    const id = await startWorkout(db, 'walk', T0);
    await beginStepCount(db, id, 10_000);
    await endStepCount(db, id, 10_400); // paused after 400 steps
    expect(await stepsOf(db, id)).toMatchObject({ steps: 400, stepsBase: null });

    await beginStepCount(db, id, 10_650); // 250 steps while paused are not counted
    await endStepCount(db, id, 10_800);
    expect(await stepsOf(db, id)).toMatchObject({ steps: 550, stepsBase: null });
  });

  it('stays off when the phone cannot give a reading', async () => {
    const db = createTestDb();
    const id = await startWorkout(db, 'walk', T0);
    await beginStepCount(db, id, null);
    await endStepCount(db, id, 500);
    expect(await stepsOf(db, id)).toMatchObject({ steps: null, stepsBase: null });
  });

  it('keeps the steps so far when the final reading is missing or lower (restart)', async () => {
    const db = createTestDb();
    const id = await startWorkout(db, 'walk', T0);
    await beginStepCount(db, id, 10_000);
    await endStepCount(db, id, 10_300);
    await beginStepCount(db, id, 10_300);
    await endStepCount(db, id, 20); // the phone restarted: that stretch counts nothing
    expect(await stepsOf(db, id)).toMatchObject({ steps: 300 });
  });
});
