import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import type { AppointmentStatus, SymptomSeverity } from '@/domain/appointments';
import type {
  DoseStatus,
  ItemKind,
  LocalTime,
  MealRelation,
  MedicationForm,
  RepeatType,
} from '@/domain/types';
import type { Sport } from '@/domain/workout';

export type WorkoutStatus = 'recording' | 'paused' | 'finished';

/**
 * SQLite is the only store for user data (offline-only app). IDs are client-generated UUIDv7.
 * Timestamps are epoch milliseconds (UTC). Never edit a shipped migration; add a new one.
 */

export const medications = sqliteTable('medications', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  /** A medicine, or a task such as exercise. Tasks use the same schedule and reminders. */
  kind: text('kind').$type<ItemKind>().notNull().default('medicine'),
  form: text('form').$type<MedicationForm>().notNull().default('tablet'),
  strengthValue: text('strength_value'),
  strengthUnit: text('strength_unit'),
  notes: text('notes'),
  color: text('color'),
  stockCount: integer('stock_count'),
  archivedAt: integer('archived_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export const schedules = sqliteTable(
  'schedules',
  {
    id: text('id').primaryKey(),
    medicationId: text('medication_id')
      .notNull()
      .references(() => medications.id, { onDelete: 'cascade' }),
    timesJson: text('times_json', { mode: 'json' }).$type<LocalTime[]>().notNull(),
    repeatType: text('repeat_type').$type<RepeatType>().notNull(),
    repeatInterval: integer('repeat_interval').notNull().default(1),
    weekdaysJson: text('weekdays_json', { mode: 'json' }).$type<number[]>().notNull(),
    doseAmount: text('dose_amount').notNull().default('1'),
    doseUnit: text('dose_unit'),
    mealRelation: text('meal_relation').$type<MealRelation>().notNull().default('none'),
    startDate: text('start_date').notNull(),
    endDate: text('end_date'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('schedules_medication_idx').on(t.medicationId)],
);

export const doseEvents = sqliteTable(
  'dose_events',
  {
    id: text('id').primaryKey(),
    scheduleId: text('schedule_id').references(() => schedules.id, { onDelete: 'set null' }),
    medicationId: text('medication_id').references(() => medications.id, {
      onDelete: 'set null',
    }),
    /** Snapshot so history stays readable after the medicine is deleted. */
    medicationNameSnapshot: text('medication_name_snapshot').notNull(),
    doseAmountSnapshot: text('dose_amount_snapshot').notNull(),
    medicationColorSnapshot: text('medication_color_snapshot'),
    medicationFormSnapshot: text('medication_form_snapshot').$type<MedicationForm>(),
    /** Kept so history stays right after the item is deleted. */
    kindSnapshot: text('kind_snapshot').$type<ItemKind>().notNull().default('medicine'),
    scheduledAt: integer('scheduled_at').notNull(),
    status: text('status').$type<DoseStatus>().notNull().default('pending'),
    actedAt: integer('acted_at'),
    snoozedUntil: integer('snoozed_until'),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [
    index('dose_events_scheduled_idx').on(t.scheduledAt),
    // Makes window materialization idempotent.
    uniqueIndex('dose_events_schedule_time_uq').on(t.scheduleId, t.scheduledAt),
    index('dose_events_med_scheduled_idx').on(t.medicationId, t.scheduledAt),
  ],
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  valueJson: text('value_json', { mode: 'json' }).$type<unknown>().notNull(),
});

export const notifState = sqliteTable('notif_state', {
  key: text('key').primaryKey(),
  valueJson: text('value_json', { mode: 'json' }).$type<unknown>().notNull(),
});

/** A doctor's visit. Date and time are floating local time, like dose times. */
export const appointments = sqliteTable(
  'appointments',
  {
    id: text('id').primaryKey(),
    doctorName: text('doctor_name').notNull(),
    specialty: text('specialty'),
    /** Hospital or clinic name. */
    location: text('location'),
    /** Street address or branch, a line under the name (a hospital can have several branches). */
    address: text('address'),
    phone: text('phone'),
    reason: text('reason'),
    date: text('date').notNull(),
    time: text('time').notNull(),
    /** What to bring or remember, written before the visit. */
    notes: text('notes'),
    /** What the doctor said, written after the visit. */
    visitNotes: text('visit_notes'),
    status: text('status').$type<AppointmentStatus>().notNull().default('upcoming'),
    /** Minutes before the visit, one reminder each. */
    remindersJson: text('reminders_json', { mode: 'json' }).$type<number[]>().notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('appointments_date_idx').on(t.date)],
);

/** Something the person noticed, to tell the doctor. `startedOn` keeps the days count honest. */
export const appointmentSymptoms = sqliteTable(
  'appointment_symptoms',
  {
    id: text('id').primaryKey(),
    /** Null while the symptom is only a note, before the person has decided to see a doctor. */
    appointmentId: text('appointment_id').references(() => appointments.id, {
      onDelete: 'cascade',
    }),
    text: text('text').notNull(),
    severity: text('severity').$type<SymptomSeverity>().notNull().default('mild'),
    startedOn: text('started_on').notNull(),
    position: integer('position').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('appointment_symptoms_appointment_idx').on(t.appointmentId)],
);

/** Something to ask the doctor; ticked once asked, with room for the answer. */
export const appointmentQuestions = sqliteTable(
  'appointment_questions',
  {
    id: text('id').primaryKey(),
    appointmentId: text('appointment_id')
      .notNull()
      .references(() => appointments.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    asked: integer('asked', { mode: 'boolean' }).notNull().default(false),
    answer: text('answer'),
    position: integer('position').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('appointment_questions_appointment_idx').on(t.appointmentId)],
);

/**
 * A recorded walk, run or ride. Points are written as they arrive (so a crash or a killed app
 * loses nothing); the summary columns are filled when the workout is finished.
 */
export const workouts = sqliteTable(
  'workouts',
  {
    id: text('id').primaryKey(),
    sport: text('sport').$type<Sport>().notNull(),
    status: text('status').$type<WorkoutStatus>().notNull().default('recording'),
    startedAt: integer('started_at').notNull(),
    endedAt: integer('ended_at'),
    /** Total time spent paused, in ms. While paused, `pausedAt` holds when the pause began. */
    pausedMs: integer('paused_ms').notNull().default(0),
    pausedAt: integer('paused_at'),
    distanceM: integer('distance_m').notNull().default(0),
    movingMs: integer('moving_ms').notNull().default(0),
    ascentM: integer('ascent_m').notNull().default(0),
    /** Steps counted so far; null when step counting was off, not allowed or not possible. */
    steps: integer('steps'),
    /** The phone's step counter when the current stretch began; null while paused or not counting. */
    stepsBase: integer('steps_base'),
    note: text('note'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('workouts_started_idx').on(t.startedAt)],
);

export const workoutPoints = sqliteTable(
  'workout_points',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    workoutId: text('workout_id')
      .notNull()
      .references(() => workouts.id, { onDelete: 'cascade' }),
    /** UTC epoch ms of the fix. */
    t: integer('t').notNull(),
    lat: real('lat').notNull(),
    lon: real('lon').notNull(),
    accuracy: real('accuracy'),
    altitude: real('altitude'),
  },
  (t) => [index('workout_points_workout_idx').on(t.workoutId, t.t)],
);

export type MedicationRow = typeof medications.$inferSelect;
export type WorkoutRow = typeof workouts.$inferSelect;
export type WorkoutPointRow = typeof workoutPoints.$inferSelect;
export type ScheduleRow = typeof schedules.$inferSelect;
export type DoseEventRow = typeof doseEvents.$inferSelect;
export type AppointmentRow = typeof appointments.$inferSelect;
export type SymptomRow = typeof appointmentSymptoms.$inferSelect;
export type QuestionRow = typeof appointmentQuestions.$inferSelect;
