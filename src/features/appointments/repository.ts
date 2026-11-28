import { and, asc, eq, inArray, isNull } from 'drizzle-orm';

import type { Db } from '@/db/client';
import {
  appointmentQuestions,
  appointmentSymptoms,
  appointments,
  type AppointmentRow,
  type QuestionRow,
  type SymptomRow,
} from '@/db/schema';
import type { AppointmentStatus } from '@/domain/appointments';
import { newId } from '@/lib/id';

import { symptomInputSchema, type ParsedAppointmentInput, type SymptomInput } from './schema';

export type AppointmentDetail = AppointmentRow & {
  symptoms: SymptomRow[];
  questions: QuestionRow[];
};

const MAX_QUESTION_LENGTH = 500;
const MAX_ANSWER_LENGTH = 2_000;
const MAX_VISIT_NOTES_LENGTH = 10_000;

/** Empty or blank text is stored as "nothing", never as an empty string. */
const clean = (value: string | null | undefined): string | null => value?.trim() || null;

function appointmentValues(input: ParsedAppointmentInput, now: number) {
  return {
    doctorName: input.doctorName,
    specialty: clean(input.specialty),
    reason: clean(input.reason),
    location: clean(input.location),
    address: clean(input.address),
    phone: clean(input.phone),
    date: input.date,
    time: input.time,
    notes: clean(input.notes),
    remindersJson: [...new Set(input.reminders)].sort((a, b) => b - a),
    updatedAt: now,
  };
}

/**
 * Creates a visit.
 * - `carryOverFrom` is for a follow-up: the earlier visit's symptoms (with their original start
 *   dates, so the days keep counting) and its questions that were never asked come along, and the
 *   person can delete what no longer applies.
 * - `attachSymptomIds` moves symptoms that were only noted (no visit yet) onto the new visit.
 */
export async function createAppointment(
  db: Db,
  input: ParsedAppointmentInput,
  now: number = Date.now(),
  options: { carryOverFrom?: string; attachSymptomIds?: readonly string[] } = {},
): Promise<string> {
  const { carryOverFrom, attachSymptomIds = [] } = options;
  const id = newId();
  await db.transaction(async (tx) => {
    await tx.insert(appointments).values({ id, createdAt: now, ...appointmentValues(input, now) });
    if (attachSymptomIds.length > 0) await attach(tx, id, attachSymptomIds);
    if (!carryOverFrom) return;

    const symptoms = await tx
      .select()
      .from(appointmentSymptoms)
      .where(eq(appointmentSymptoms.appointmentId, carryOverFrom))
      .orderBy(asc(appointmentSymptoms.position));
    const first = await nextPosition(tx, appointmentSymptoms, id);
    for (const [i, s] of symptoms.entries()) {
      await tx.insert(appointmentSymptoms).values({
        id: newId(),
        appointmentId: id,
        text: s.text,
        severity: s.severity,
        startedOn: s.startedOn,
        position: first + i,
        createdAt: now,
      });
    }
    const questions = await tx
      .select()
      .from(appointmentQuestions)
      .where(eq(appointmentQuestions.appointmentId, carryOverFrom))
      .orderBy(asc(appointmentQuestions.position));
    for (const [position, q] of questions.filter((x) => !x.asked).entries()) {
      await tx.insert(appointmentQuestions).values({
        id: newId(),
        appointmentId: id,
        text: q.text,
        position,
        createdAt: now,
      });
    }
  });
  return id;
}

export async function updateAppointment(
  db: Db,
  id: string,
  input: ParsedAppointmentInput,
  now: number = Date.now(),
): Promise<void> {
  await db.update(appointments).set(appointmentValues(input, now)).where(eq(appointments.id, id));
}

export async function getAppointmentDetail(db: Db, id: string): Promise<AppointmentDetail | null> {
  const [appointment] = await db.select().from(appointments).where(eq(appointments.id, id));
  if (!appointment) return null;
  const [symptoms, questions] = await Promise.all([
    db
      .select()
      .from(appointmentSymptoms)
      .where(eq(appointmentSymptoms.appointmentId, id))
      .orderBy(asc(appointmentSymptoms.position)),
    db
      .select()
      .from(appointmentQuestions)
      .where(eq(appointmentQuestions.appointmentId, id))
      .orderBy(asc(appointmentQuestions.position)),
  ]);
  return { ...appointment, symptoms, questions };
}

/** Symptoms and questions go with it (foreign-key cascade). */
export async function deleteAppointment(db: Db, id: string): Promise<void> {
  await db.delete(appointments).where(eq(appointments.id, id));
}

export async function setAppointmentStatus(
  db: Db,
  id: string,
  status: AppointmentStatus,
  now: number = Date.now(),
): Promise<void> {
  await db.update(appointments).set({ status, updatedAt: now }).where(eq(appointments.id, id));
}

/** What the doctor said, written after the visit. Blank clears it. */
export async function setVisitNotes(
  db: Db,
  id: string,
  text: string,
  now: number = Date.now(),
): Promise<void> {
  await db
    .update(appointments)
    .set({ visitNotes: clean(text)?.slice(0, MAX_VISIT_NOTES_LENGTH) ?? null, updatedAt: now })
    .where(eq(appointments.id, id));
}

type Executor = Pick<Db, 'select' | 'update'>;

/** The next free position in a visit's list, or in the list of loose notes when `appointmentId` is null. */
async function nextPosition(
  db: Executor,
  table: typeof appointmentSymptoms | typeof appointmentQuestions,
  appointmentId: string | null,
): Promise<number> {
  const owner =
    appointmentId === null ? isNull(table.appointmentId) : eq(table.appointmentId, appointmentId);
  const rows = await db.select({ position: table.position }).from(table).where(owner);
  return rows.reduce((max, r) => Math.max(max, r.position + 1), 0);
}

/** Moves loose symptoms onto a visit, after the ones it already has. Others are left alone. */
async function attach(db: Executor, appointmentId: string, symptomIds: readonly string[]) {
  const loose = await db
    .select({ id: appointmentSymptoms.id })
    .from(appointmentSymptoms)
    .where(
      and(
        isNull(appointmentSymptoms.appointmentId),
        inArray(appointmentSymptoms.id, [...symptomIds]),
      ),
    )
    .orderBy(asc(appointmentSymptoms.position));
  const first = await nextPosition(db, appointmentSymptoms, appointmentId);
  for (const [i, row] of loose.entries()) {
    await db
      .update(appointmentSymptoms)
      .set({ appointmentId, position: first + i })
      .where(eq(appointmentSymptoms.id, row.id));
  }
  return loose.length;
}

/** Puts symptoms that were only noted onto a visit. Returns how many moved. */
export function attachSymptoms(
  db: Db,
  appointmentId: string,
  symptomIds: readonly string[],
): Promise<number> {
  return db.transaction((tx) => attach(tx, appointmentId, symptomIds));
}

/**
 * Adds symptoms after the existing ones; blank or invalid ones are dropped. Returns how many.
 * `appointmentId` null keeps them as plain notes until the person books a visit.
 */
export async function addSymptoms(
  db: Db,
  appointmentId: string | null,
  items: readonly SymptomInput[],
  now: number = Date.now(),
): Promise<number> {
  const valid = items.flatMap((i) => {
    const parsed = symptomInputSchema.safeParse(i);
    return parsed.success ? [parsed.data] : [];
  });
  if (valid.length === 0) return 0;
  const start = await nextPosition(db, appointmentSymptoms, appointmentId);
  await db.insert(appointmentSymptoms).values(
    valid.map((s, i) => ({
      id: newId(),
      appointmentId,
      text: s.text,
      severity: s.severity,
      startedOn: s.startedOn,
      position: start + i,
      createdAt: now,
    })),
  );
  return valid.length;
}

export async function updateSymptom(db: Db, id: string, patch: SymptomInput): Promise<void> {
  const parsed = symptomInputSchema.parse(patch);
  await db.update(appointmentSymptoms).set(parsed).where(eq(appointmentSymptoms.id, id));
}

export async function deleteSymptom(db: Db, id: string): Promise<void> {
  await db.delete(appointmentSymptoms).where(eq(appointmentSymptoms.id, id));
}

/** Adds questions after the existing ones; blank ones are dropped. Returns how many. */
export async function addQuestions(
  db: Db,
  appointmentId: string,
  texts: readonly string[],
  now: number = Date.now(),
): Promise<number> {
  const valid = texts.map((t) => t.trim().slice(0, MAX_QUESTION_LENGTH)).filter((t) => t !== '');
  if (valid.length === 0) return 0;
  const start = await nextPosition(db, appointmentQuestions, appointmentId);
  await db.insert(appointmentQuestions).values(
    valid.map((text, i) => ({
      id: newId(),
      appointmentId,
      text,
      position: start + i,
      createdAt: now,
    })),
  );
  return valid.length;
}

export async function updateQuestionText(db: Db, id: string, text: string): Promise<void> {
  const value = text.trim().slice(0, MAX_QUESTION_LENGTH);
  if (value === '') return;
  await db.update(appointmentQuestions).set({ text: value }).where(eq(appointmentQuestions.id, id));
}

export async function setQuestionAsked(db: Db, id: string, asked: boolean): Promise<void> {
  await db.update(appointmentQuestions).set({ asked }).where(eq(appointmentQuestions.id, id));
}

/** The doctor's answer, written down. Writing one also ticks the question as asked; blank clears it. */
export async function setQuestionAnswer(db: Db, id: string, answer: string): Promise<void> {
  const value = clean(answer)?.slice(0, MAX_ANSWER_LENGTH) ?? null;
  await db
    .update(appointmentQuestions)
    .set(value === null ? { answer: null } : { answer: value, asked: true })
    .where(eq(appointmentQuestions.id, id));
}

export async function deleteQuestion(db: Db, id: string): Promise<void> {
  await db.delete(appointmentQuestions).where(eq(appointmentQuestions.id, id));
}
