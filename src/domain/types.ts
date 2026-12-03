/** Pure domain types. No React Native / Expo imports allowed in src/domain. */

export const MEDICATION_FORMS = [
  'tablet',
  'capsule',
  'syrup',
  'injection',
  'drops',
  'other',
] as const;
export type MedicationForm = (typeof MEDICATION_FORMS)[number];

/**
 * What an item with a schedule is. Both kinds share the schedule, due-item and reminder code;
 * the kind only decides wording ("Taken" or "Done"), where it is listed and what counts toward
 * the medicine adherence figures.
 */
export const ITEM_KINDS = ['medicine', 'task'] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export const REPEAT_TYPES = ['daily', 'interval', 'weekdays', 'prn'] as const;
/**
 * daily    - every day
 * interval - every N days counted from startDate
 * weekdays - on selected ISO weekdays (1 = Monday ... 7 = Sunday)
 * prn      - as needed; never produces occurrences (no reminders)
 */
export type RepeatType = (typeof REPEAT_TYPES)[number];

export const MEAL_RELATIONS = ['none', 'before', 'after', 'with'] as const;
export type MealRelation = (typeof MEAL_RELATIONS)[number];

export const DOSE_STATUSES = ['pending', 'taken', 'skipped', 'missed', 'snoozed'] as const;
export type DoseStatus = (typeof DOSE_STATUSES)[number];

/** Local calendar date, `YYYY-MM-DD`. */
export type LocalDate = string;
/** Local wall-clock time, `HH:mm` (24h). */
export type LocalTime = string;
/** UTC instant, epoch milliseconds. */
export type EpochMs = number;

export interface ScheduleRule {
  /** Wall-clock times of day, e.g. ["08:00", "20:00"]. */
  times: LocalTime[];
  repeatType: RepeatType;
  /** Only for `interval`: every N days (>= 1). */
  repeatInterval: number;
  /** Only for `weekdays`: ISO weekdays 1..7. */
  weekdays: number[];
  startDate: LocalDate;
  /** Inclusive. null = ongoing. */
  endDate: LocalDate | null;
}

/** Default unit shown next to the dose amount for each medicine form. */
export const DOSE_UNIT_BY_FORM: Record<MedicationForm, string | null> = {
  tablet: 'tablet',
  capsule: 'capsule',
  syrup: 'ml',
  injection: 'dose',
  drops: 'drops',
  other: null,
};
