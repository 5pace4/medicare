import { addDays, compareLocalDates } from './civil-date';
import { instantToLocalDate } from './time';
import type { DoseStatus, EpochMs, LocalDate } from './types';

/** Minimal dose shape the history logic needs. */
export interface DoseLite {
  scheduledAt: EpochMs;
  status: DoseStatus;
}

/** A dose still pending/snoozed this long after its time is considered missed. */
export const MISSED_GRACE_MS = 2 * 60 * 60 * 1000;

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';

/** Morning 05-11, afternoon 12-16, evening 17-20, night 21-04 (local hour). */
export function periodOfHour(hour: number): DayPeriod {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export interface Summary {
  total: number;
  taken: number;
  skipped: number;
  missed: number;
  /** pending + snoozed */
  open: number;
}

export function summarize(doses: readonly DoseLite[]): Summary {
  const s: Summary = { total: doses.length, taken: 0, skipped: 0, missed: 0, open: 0 };
  for (const d of doses) {
    if (d.status === 'taken') s.taken++;
    else if (d.status === 'skipped') s.skipped++;
    else if (d.status === 'missed') s.missed++;
    else s.open++;
  }
  return s;
}

/**
 * Adherence = taken / (taken + skipped + missed), as a whole percent.
 * Doses still open are excluded. Returns null when nothing has been decided yet.
 */
export function adherencePercent(doses: readonly DoseLite[]): number | null {
  const s = summarize(doses);
  const decided = s.taken + s.skipped + s.missed;
  return decided === 0 ? null : Math.round((s.taken / decided) * 100);
}

export type DayStatus = 'none' | 'complete' | 'partial' | 'missed' | 'upcoming';

/**
 * complete: every dose taken · partial: some taken · missed: none taken but some skipped/missed ·
 * upcoming: everything still open · none: no doses that day.
 */
export function dayStatus(doses: readonly DoseLite[]): DayStatus {
  if (doses.length === 0) return 'none';
  const s = summarize(doses);
  if (s.taken === s.total) return 'complete';
  if (s.taken > 0) return 'partial';
  if (s.skipped + s.missed > 0) return 'missed';
  return 'upcoming';
}

export function groupByLocalDate<T extends DoseLite>(
  doses: readonly T[],
  timeZone: string,
): Map<LocalDate, T[]> {
  const map = new Map<LocalDate, T[]>();
  for (const d of doses) {
    const key = instantToLocalDate(d.scheduledAt, timeZone);
    const list = map.get(key);
    if (list) list.push(d);
    else map.set(key, [d]);
  }
  return map;
}

/**
 * Consecutive days with every dose taken, counting back from `today`.
 * Days without doses are neutral. Today does not break the streak while doses are still open.
 * Any partial or missed day ends it.
 */
export function currentStreak(
  byDay: ReadonlyMap<LocalDate, readonly DoseLite[]>,
  today: LocalDate,
  maxDays = 365,
): number {
  let streak = 0;
  for (let i = 0; i < maxDays; i++) {
    const date = addDays(today, -i);
    const status = dayStatus(byDay.get(date) ?? []);
    if (status === 'complete') streak++;
    else if (status === 'partial' || status === 'missed') break;
    else if (status === 'upcoming' && i > 0) break; // an old day left fully open counts as missed
  }
  return streak;
}

/** Inclusive list of dates from `from` to `to`. */
export function dateRange(from: LocalDate, to: LocalDate): LocalDate[] {
  const out: LocalDate[] = [];
  for (let d = from; compareLocalDates(d, to) <= 0; d = addDays(d, 1)) out.push(d);
  return out;
}
