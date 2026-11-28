import { addDays, compareLocalDates, toDayNumber } from './civil-date';
import { wallClockToInstant } from './expand-occurrences';
import { instantToLocalDate } from './time';
import type { EpochMs, LocalDate, LocalTime } from './types';

/**
 * Doctor appointments, the symptoms to tell the doctor and the reminders for the visit.
 * Pure logic: no React Native or Expo imports, so it runs under plain Jest.
 */

export const APPOINTMENT_STATUSES = ['upcoming', 'done', 'cancelled'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const SYMPTOM_SEVERITIES = ['mild', 'moderate', 'severe'] as const;
export type SymptomSeverity = (typeof SYMPTOM_SEVERITIES)[number];

/** Minutes before the visit that a reminder can ring. 0 = at the visit time. */
export const APPOINTMENT_LEAD_OPTIONS = [0, 60, 180, 1440, 2880] as const;
/** The day before (time to prepare) and an hour before (time to leave). */
export const DEFAULT_APPOINTMENT_LEADS: readonly number[] = [1440, 60];

/** How long after its start a visit still reads "Now" in the countdown (then "Passed"). */
export const APPOINTMENT_GRACE_MS = 60 * 60_000;
/** Appointments are few, so all of them are handed to the OS, but never more than this. */
export const MAX_APPOINTMENT_REMINDERS = 30;

/** Longest time a symptom can be noted as present: ten years. */
export const MAX_SYMPTOM_DAYS = 3650;
/** One paste adds at most this many lines. */
export const MAX_LIST_LINES = 50;
const MAX_LINE_LENGTH = 200;

const MIN_MS = 60_000;
const HOUR_MS = 60 * MIN_MS;

export interface AppointmentTiming {
  date: LocalDate;
  time: LocalTime;
  status: AppointmentStatus;
}

/** The visit as a UTC instant. The date and time are floating local time, like dose times. */
export function appointmentInstant(
  a: Pick<AppointmentTiming, 'date' | 'time'>,
  timeZone: string,
): EpochMs {
  return wallClockToInstant(a.date, a.time, timeZone);
}

/**
 * `missed`: the day of the visit is over and it was never marked done or cancelled. It is the
 * date that counts, not the time: a visit today stays upcoming until midnight, so it can still be
 * marked done in the evening.
 */
export type AppointmentState = 'upcoming' | 'missed' | 'done' | 'cancelled';

export function appointmentState(
  a: AppointmentTiming,
  now: EpochMs,
  timeZone: string,
): AppointmentState {
  if (a.status !== 'upcoming') return a.status;
  return a.date >= instantToLocalDate(now, timeZone) ? 'upcoming' : 'missed';
}

/** Open visits soonest first, then everything else latest first. */
export function partitionAppointments<T extends AppointmentTiming>(
  list: readonly T[],
  now: EpochMs,
  timeZone: string,
): { upcoming: T[]; past: T[] } {
  const instant = (a: T) => appointmentInstant(a, timeZone);
  const upcoming = list
    .filter((a) => appointmentState(a, now, timeZone) === 'upcoming')
    .sort((a, b) => instant(a) - instant(b));
  const past = list
    .filter((a) => appointmentState(a, now, timeZone) !== 'upcoming')
    .sort((a, b) => instant(b) - instant(a));
  return { upcoming, past };
}

export type Countdown =
  | { unit: 'now' }
  | { unit: 'past' }
  | { unit: 'minutes'; n: number }
  | { unit: 'hours'; n: number }
  | { unit: 'tomorrow' }
  | { unit: 'days'; n: number };

/** How far away a visit is, in the unit a person would say it in. */
export function countdown(instant: EpochMs, now: EpochMs, timeZone: string): Countdown {
  const diff = instant - now;
  if (diff < -APPOINTMENT_GRACE_MS) return { unit: 'past' };
  if (diff <= 0) return { unit: 'now' };
  if (diff < HOUR_MS) return { unit: 'minutes', n: Math.ceil(diff / MIN_MS) };
  const today = instantToLocalDate(now, timeZone);
  const day = instantToLocalDate(instant, timeZone);
  if (day === today) return { unit: 'hours', n: Math.floor(diff / HOUR_MS) };
  const days = toDayNumber(day) - toDayNumber(today);
  return days === 1 ? { unit: 'tomorrow' } : { unit: 'days', n: days };
}

export interface AppointmentReminderSource extends AppointmentTiming {
  id: string;
  /** Minutes before the visit, one reminder each. */
  reminders: readonly number[];
}

export interface AppointmentReminder {
  /** Notification identifier. */
  key: string;
  appointmentId: string;
  leadMinutes: number;
  /** UTC epoch ms when the notification must fire. */
  at: EpochMs;
}

export const reminderKey = (appointmentId: string, leadMinutes: number) =>
  `appt:${appointmentId}:${leadMinutes}`;

/**
 * Which notifications should exist for visits right now. A lead time that already passed is
 * skipped; if all of them passed but the visit is still ahead, one reminder rings at the visit
 * time so that a visit added at the last minute still gets its reminder. Visits that started,
 * were marked done or cancelled, or have no reminders ring nothing.
 */
export function planAppointmentReminders(
  list: readonly AppointmentReminderSource[],
  now: EpochMs,
  timeZone: string,
  max: number = MAX_APPOINTMENT_REMINDERS,
): AppointmentReminder[] {
  return list
    .flatMap((a): AppointmentReminder[] => {
      if (a.status !== 'upcoming') return [];
      const visit = appointmentInstant(a, timeZone);
      if (visit <= now) return [];
      const leads = [...new Set(a.reminders)].sort((x, y) => y - x);
      const upcoming = leads
        .map((leadMinutes) => ({ leadMinutes, at: visit - leadMinutes * MIN_MS }))
        .filter((r) => r.at > now);
      const chosen =
        upcoming.length === 0 && leads.length > 0 ? [{ leadMinutes: 0, at: visit }] : upcoming;
      return chosen.map((r) => ({
        key: reminderKey(a.id, r.leadMinutes),
        appointmentId: a.id,
        leadMinutes: r.leadMinutes,
        at: r.at,
      }));
    })
    .sort((x, y) => x.at - y.at || x.key.localeCompare(y.key))
    .slice(0, max);
}

/** What to change so the OS schedule matches the plan, for anything identified by a key. */
export function diffKeyed(
  planned: readonly { key: string; at: number }[],
  scheduled: readonly { key: string; at: number }[],
): { toSchedule: { key: string; at: number }[]; toCancel: string[] } {
  const scheduledAt = new Map(scheduled.map((r) => [r.key, r.at]));
  const plannedKeys = new Set(planned.map((r) => r.key));
  return {
    toSchedule: planned.filter((r) => scheduledAt.get(r.key) !== r.at),
    toCancel: scheduled.filter((r) => !plannedKeys.has(r.key)).map((r) => r.key),
  };
}

/** Whole days a symptom has been there as of `asOf`. */
export function symptomDays(startedOn: LocalDate, asOf: LocalDate): number {
  return Math.max(0, compareLocalDates(asOf, startedOn));
}

/** The start date for "noticed N days ago". */
export function startedOnFromDays(days: number, today: LocalDate): LocalDate {
  return addDays(today, -days);
}

export type DurationLabel =
  | { unit: 'today' }
  | { unit: 'days'; n: number }
  | { unit: 'weeks'; n: number }
  | { unit: 'months'; n: number };

/** "3 days", "2 weeks", "4 months": the unit a person would use for that long. */
export function describeDuration(days: number): DurationLabel {
  if (days <= 0) return { unit: 'today' };
  if (days < 14) return { unit: 'days', n: days };
  if (days < 60) return { unit: 'weeks', n: Math.floor(days / 7) };
  return { unit: 'months', n: Math.floor(days / 30) };
}

const BULLET = /^\s*(?:[-*•·–—▪●]+\s*|\d{1,2}[.)]\s+)/u;

/** Lines of a pasted list without bullets, numbering or blanks (at most MAX_LIST_LINES). */
export function splitListLines(input: string): string[] {
  return input
    .split(/\r?\n/)
    .map((line) => line.replace(BULLET, '').trim().slice(0, MAX_LINE_LENGTH))
    .filter((line) => line !== '')
    .slice(0, MAX_LIST_LINES);
}

export interface ParsedSymptom {
  text: string;
  /** Days noticed, when the line said so. */
  days: number | null;
}

const BENGALI_DIGITS = '০১২৩৪৫৬৭৮৯';
const DURATION_TAIL =
  /^(.*?)[\s,;:\-–—]*[(\[]?\s*(?:for\s+|since\s+)?([\d০-৯]{1,5})\s*(days?|d|weeks?|wks?|w|months?|mos?|mo|years?|yrs?|y|দিন|সপ্তাহ|মাস|বছর)\s*[)\]]?\s*$/iu;

function unitDays(unit: string): number {
  switch (unit) {
    case 'দিন':
      return 1;
    case 'সপ্তাহ':
      return 7;
    case 'মাস':
      return 30;
    case 'বছর':
      return 365;
  }
  const first = unit.toLowerCase().charAt(0);
  return first === 'w' ? 7 : first === 'm' ? 30 : first === 'y' ? 365 : 1;
}

/** Bangla digits to Latin ones, so typed numbers and phone numbers work in either script. */
export function toAsciiDigits(value: string): string {
  return value.replace(/[০-৯]/gu, (d) => String(BENGALI_DIGITS.indexOf(d)));
}

/**
 * Turns pasted lines into symptoms. A trailing duration ("- 3 days", "(2 weeks)", "5d",
 * "for 1 month", "৩ দিন") becomes the days noticed; everything else stays as written.
 */
export function parseSymptomLines(input: string): ParsedSymptom[] {
  return splitListLines(input).map((line) => {
    const m = DURATION_TAIL.exec(line);
    const text = m?.[1]?.trim() ?? '';
    if (!m || text === '') return { text: line, days: null };
    const days = Number(toAsciiDigits(m[2] ?? '')) * unitDays(m[3] ?? '');
    return days <= MAX_SYMPTOM_DAYS ? { text, days } : { text: line, days: null };
  });
}
