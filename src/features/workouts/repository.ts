import { and, asc, desc, eq, inArray, isNotNull, lt } from 'drizzle-orm';

import type { Db } from '@/db/client';
import { workoutPoints, workouts, type WorkoutRow } from '@/db/schema';
import {
  acceptFix,
  haversineM,
  MIN_STEP_M,
  STOP_SPEED_MS,
  summarize,
  type Fix,
  type Sport,
  type WorkoutSummary,
} from '@/domain/workout';
import { addSteps } from '@/domain/steps';
import { newId } from '@/lib/id';

type Executor = Pick<Db, 'select' | 'insert' | 'update' | 'delete'>;

/** The workout being recorded or paused, if any. At most one exists. */
export async function getActiveWorkout(db: Executor): Promise<WorkoutRow | null> {
  const [row] = await db
    .select()
    .from(workouts)
    .where(inArray(workouts.status, ['recording', 'paused']))
    .limit(1);
  return row ?? null;
}

export async function startWorkout(db: Executor, sport: Sport, now: number): Promise<string> {
  if (await getActiveWorkout(db)) throw new Error('A workout is already in progress');
  const id = newId();
  await db.insert(workouts).values({
    id,
    sport,
    status: 'recording',
    startedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

function pointRow(workoutId: string, f: Fix) {
  return { workoutId, t: f.t, lat: f.lat, lon: f.lon, accuracy: f.accuracy, altitude: f.altitude };
}

/**
 * Stores the fixes worth keeping and updates the live distance and moving time. Fixes are
 * compared with the last stored one, so batches (the background task delivers several at once,
 * or none for a while) can be any size. Ignored while paused or finished.
 */
export async function addFixes(
  db: Executor,
  workoutId: string,
  fixes: readonly Fix[],
): Promise<void> {
  const [workout] = await db.select().from(workouts).where(eq(workouts.id, workoutId));
  if (!workout || workout.status !== 'recording' || fixes.length === 0) return;

  const [lastRow] = await db
    .select()
    .from(workoutPoints)
    .where(eq(workoutPoints.workoutId, workoutId))
    .orderBy(desc(workoutPoints.t))
    .limit(1);
  let last: Fix | null = lastRow
    ? {
        t: lastRow.t,
        lat: lastRow.lat,
        lon: lastRow.lon,
        accuracy: lastRow.accuracy,
        altitude: lastRow.altitude,
      }
    : null;

  const kept: Fix[] = [];
  let distance = workout.distanceM;
  let moving = workout.movingMs;
  for (const fix of [...fixes].sort((a, b) => a.t - b.t)) {
    if (!acceptFix(last, fix, workout.sport)) continue;
    if (last !== null) {
      const step = haversineM(last, fix);
      if (step < MIN_STEP_M) continue;
      const dt = fix.t - last.t;
      distance += step;
      if (step / (dt / 1000) >= STOP_SPEED_MS) moving += dt;
    }
    kept.push(fix);
    last = fix;
  }
  if (kept.length === 0) return;

  await db.insert(workoutPoints).values(kept.map((f) => pointRow(workoutId, f)));
  await db
    .update(workouts)
    .set({ distanceM: distance, movingMs: moving, updatedAt: kept[kept.length - 1]!.t })
    .where(eq(workouts.id, workoutId));
}

export async function pauseWorkout(db: Executor, id: string, now: number): Promise<void> {
  await db
    .update(workouts)
    .set({ status: 'paused', pausedAt: now, updatedAt: now })
    .where(and(eq(workouts.id, id), eq(workouts.status, 'recording')));
}

export async function resumeWorkout(db: Executor, id: string, now: number): Promise<void> {
  const [row] = await db.select().from(workouts).where(eq(workouts.id, id));
  if (!row || row.status !== 'paused' || row.pausedAt === null) return;
  await db
    .update(workouts)
    .set({
      status: 'recording',
      pausedMs: row.pausedMs + Math.max(0, now - row.pausedAt),
      pausedAt: null,
      updatedAt: now,
    })
    .where(eq(workouts.id, id));
}

/**
 * Starts (or restarts, after a pause) a stretch of step counting from the phone's counter reading.
 * A null reading leaves counting off for the workout.
 */
export async function beginStepCount(
  db: Executor,
  id: string,
  reading: number | null,
): Promise<void> {
  if (reading === null) return;
  const [row] = await db.select().from(workouts).where(eq(workouts.id, id));
  if (!row) return;
  await db
    .update(workouts)
    .set({ steps: row.steps ?? 0, stepsBase: Math.round(reading) })
    .where(eq(workouts.id, id));
}

/** Ends the current stretch of step counting: adds its steps to the total and clears the baseline. */
export async function endStepCount(
  db: Executor,
  id: string,
  reading: number | null,
): Promise<void> {
  const [row] = await db.select().from(workouts).where(eq(workouts.id, id));
  if (!row || row.stepsBase === null) return;
  await db
    .update(workouts)
    .set({
      steps: addSteps(row.steps, row.stepsBase, reading === null ? null : Math.round(reading)),
      stepsBase: null,
    })
    .where(eq(workouts.id, id));
}

export async function getWorkoutTrack(db: Executor, id: string): Promise<Fix[]> {
  const rows = await db
    .select()
    .from(workoutPoints)
    .where(eq(workoutPoints.workoutId, id))
    .orderBy(asc(workoutPoints.t));
  return rows.map((r) => ({
    t: r.t,
    lat: r.lat,
    lon: r.lon,
    accuracy: r.accuracy,
    altitude: r.altitude,
  }));
}

/** Closes the workout and replaces the live totals with exact ones worked out from the stored fixes. */
export async function finishWorkout(
  db: Executor,
  id: string,
  now: number,
): Promise<WorkoutSummary> {
  const [row] = await db.select().from(workouts).where(eq(workouts.id, id));
  if (!row) throw new Error('Workout not found');
  const pausedMs = row.pausedMs + (row.pausedAt === null ? 0 : Math.max(0, now - row.pausedAt));
  const summary = summarize(await getWorkoutTrack(db, id), {
    startedAt: row.startedAt,
    endedAt: now,
    pausedMs,
  });
  await db
    .update(workouts)
    .set({
      status: 'finished',
      endedAt: now,
      pausedMs,
      pausedAt: null,
      distanceM: summary.distanceM,
      movingMs: summary.movingMs,
      ascentM: summary.ascentM,
      updatedAt: now,
    })
    .where(eq(workouts.id, id));
  return summary;
}

/** Finished workouts, newest first. */
export async function listWorkouts(db: Executor): Promise<WorkoutRow[]> {
  return db
    .select()
    .from(workouts)
    .where(and(eq(workouts.status, 'finished'), isNotNull(workouts.endedAt)))
    .orderBy(desc(workouts.startedAt));
}

export async function deleteWorkout(db: Executor, id: string): Promise<void> {
  await db.delete(workouts).where(eq(workouts.id, id));
}

/** Deletes finished workouts (and their points) that ended before `cutoff`; returns how many. */
export async function deleteWorkoutsEndedBefore(db: Executor, cutoff: number): Promise<number> {
  const old = await db
    .select({ id: workouts.id })
    .from(workouts)
    .where(
      and(
        eq(workouts.status, 'finished'),
        isNotNull(workouts.endedAt),
        lt(workouts.endedAt, cutoff),
      ),
    );
  if (old.length === 0) return 0;
  await db.delete(workouts).where(
    inArray(
      workouts.id,
      old.map((w) => w.id),
    ),
  );
  return old.length;
}
