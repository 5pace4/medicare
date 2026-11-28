import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import type {
  DoseStatus,
  LocalTime,
  MealRelation,
  MedicationForm,
  RepeatType,
} from '@/domain/types';

/**
 * SQLite is the only store for user data (offline-only app). IDs are client-generated UUIDv7.
 * Timestamps are epoch milliseconds (UTC). Never edit a shipped migration; add a new one.
 */

export const medications = sqliteTable('medications', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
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

export type MedicationRow = typeof medications.$inferSelect;
export type ScheduleRow = typeof schedules.$inferSelect;
export type DoseEventRow = typeof doseEvents.$inferSelect;
