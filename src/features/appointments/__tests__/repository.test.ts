import { isNull } from 'drizzle-orm';

import { appointmentQuestions, appointmentSymptoms, appointments } from '@/db/schema';
import { createTestDb } from '@/db/testing/test-db';

import {
  addQuestions,
  addSymptoms,
  attachSymptoms,
  createAppointment,
  deleteAppointment,
  deleteQuestion,
  deleteSymptom,
  getAppointmentDetail,
  setAppointmentStatus,
  setQuestionAnswer,
  setQuestionAsked,
  setVisitNotes,
  updateAppointment,
  updateSymptom,
} from '../repository';
import { appointmentInputSchema } from '../schema';

let mockCounter = 0;
jest.mock('@/lib/id', () => ({ newId: () => `id-${++mockCounter}` }));

const NOW = Date.UTC(2026, 10, 28, 5, 0);

const input = (over: Record<string, unknown> = {}) =>
  appointmentInputSchema.parse({
    doctorName: ' Dr. Rahman ',
    specialty: 'Cardiologist',
    reason: '',
    location: 'City Clinic',
    address: ' Road 27, Dhanmondi ',
    phone: '০১৭১২-৩৪৫৬৭৮',
    date: '2026-12-02',
    time: '10:30',
    reminders: [60, 1440, 60],
    ...over,
  });

describe('appointment input', () => {
  it('trims text, turns Bangla digits in a phone number into dialable ones', () => {
    const parsed = input();
    expect(parsed.doctorName).toBe('Dr. Rahman');
    expect(parsed.phone).toBe('01712-345678');
  });

  it('needs a doctor or clinic name, a valid date and time, and a sane phone number', () => {
    expect(appointmentInputSchema.safeParse({ ...input(), doctorName: '  ' }).success).toBe(false);
    expect(appointmentInputSchema.safeParse({ ...input(), date: '2026-13-40' }).success).toBe(
      false,
    );
    expect(appointmentInputSchema.safeParse({ ...input(), time: '25:00' }).success).toBe(false);
    expect(appointmentInputSchema.safeParse({ ...input(), phone: 'call me' }).success).toBe(false);
  });

  it('only accepts the offered reminder lead times', () => {
    expect(appointmentInputSchema.safeParse({ ...input(), reminders: [45] }).success).toBe(false);
  });
});

describe('appointments', () => {
  it('stores a visit with blank optional text as nothing and sorted, unique reminders', async () => {
    const db = createTestDb();
    const id = await createAppointment(db, input(), NOW);
    const detail = await getAppointmentDetail(db, id);
    expect(detail).toMatchObject({
      doctorName: 'Dr. Rahman',
      reason: null,
      address: 'Road 27, Dhanmondi',
      status: 'upcoming',
      remindersJson: [1440, 60],
      createdAt: NOW,
    });
    expect(detail?.symptoms).toEqual([]);
  });

  it('edits a visit without touching its symptoms or questions', async () => {
    const db = createTestDb();
    const id = await createAppointment(db, input(), NOW);
    await addSymptoms(db, id, [{ text: 'Headache', severity: 'severe', startedOn: '2026-11-25' }]);
    await addQuestions(db, id, ['Do I need a test?']);
    await updateAppointment(db, id, input({ time: '16:00', reminders: [] }), NOW + 1);
    const detail = await getAppointmentDetail(db, id);
    expect(detail).toMatchObject({ time: '16:00', remindersJson: [], updatedAt: NOW + 1 });
    expect(detail?.symptoms).toHaveLength(1);
    expect(detail?.questions).toHaveLength(1);
  });

  it('marks a visit done or cancelled and keeps the doctor notes', async () => {
    const db = createTestDb();
    const id = await createAppointment(db, input(), NOW);
    await setAppointmentStatus(db, id, 'done', NOW + 5);
    await setVisitNotes(db, id, '  Take rest. Come back in 2 weeks.  ', NOW + 6);
    expect(await getAppointmentDetail(db, id)).toMatchObject({
      status: 'done',
      visitNotes: 'Take rest. Come back in 2 weeks.',
    });
    await setVisitNotes(db, id, '   ');
    expect((await getAppointmentDetail(db, id))?.visitNotes).toBeNull();
  });

  it('deleting a visit deletes its symptoms and questions too', async () => {
    const db = createTestDb();
    const id = await createAppointment(db, input(), NOW);
    await addSymptoms(db, id, [{ text: 'Cough', severity: 'mild', startedOn: '2026-11-20' }]);
    await addQuestions(db, id, ['Is it contagious?']);
    await deleteAppointment(db, id);
    expect(await db.select().from(appointments)).toEqual([]);
    expect(await db.select().from(appointmentSymptoms)).toEqual([]);
    expect(await db.select().from(appointmentQuestions)).toEqual([]);
  });
});

describe('symptoms', () => {
  it('keeps the order they were added in and drops blank ones', async () => {
    const db = createTestDb();
    const id = await createAppointment(db, input(), NOW);
    const added = await addSymptoms(db, id, [
      { text: 'First', severity: 'mild', startedOn: '2026-11-27' },
      { text: '   ', severity: 'mild', startedOn: '2026-11-27' },
      { text: 'Second', severity: 'moderate', startedOn: '2026-11-26' },
    ]);
    await addSymptoms(db, id, [{ text: 'Third', severity: 'severe', startedOn: '2026-11-28' }]);
    expect(added).toBe(2);
    const detail = await getAppointmentDetail(db, id);
    expect(detail?.symptoms.map((s) => [s.text, s.position])).toEqual([
      ['First', 0],
      ['Second', 1],
      ['Third', 2],
    ]);
  });

  it('edits and deletes one symptom', async () => {
    const db = createTestDb();
    const id = await createAppointment(db, input(), NOW);
    await addSymptoms(db, id, [{ text: 'Dizzy', severity: 'mild', startedOn: '2026-11-27' }]);
    const [symptom] = (await getAppointmentDetail(db, id))?.symptoms ?? [];
    await updateSymptom(db, symptom!.id, {
      text: 'Dizzy when standing',
      severity: 'severe',
      startedOn: '2026-11-20',
    });
    expect((await getAppointmentDetail(db, id))?.symptoms[0]).toMatchObject({
      text: 'Dizzy when standing',
      severity: 'severe',
      startedOn: '2026-11-20',
    });
    await deleteSymptom(db, symptom!.id);
    expect((await getAppointmentDetail(db, id))?.symptoms).toEqual([]);
  });
});

describe('questions', () => {
  it('are ticked when asked, and writing the answer ticks them too', async () => {
    const db = createTestDb();
    const id = await createAppointment(db, input(), NOW);
    await addQuestions(db, id, ['Need a scan?', 'Can I drive?', '  ']);
    const [first, second] = (await getAppointmentDetail(db, id))?.questions ?? [];
    expect(first?.asked).toBe(false);

    await setQuestionAsked(db, first!.id, true);
    await setQuestionAnswer(db, second!.id, ' Yes, after a week ');
    const questions = (await getAppointmentDetail(db, id))?.questions;
    expect(questions?.map((q) => [q.asked, q.answer])).toEqual([
      [true, null],
      [true, 'Yes, after a week'],
    ]);

    await setQuestionAnswer(db, second!.id, '');
    expect((await getAppointmentDetail(db, id))?.questions[1]?.answer).toBeNull();
    await deleteQuestion(db, first!.id);
    expect((await getAppointmentDetail(db, id))?.questions).toHaveLength(1);
  });
});

describe('follow-up visit', () => {
  it('carries over symptoms with their start dates and questions not yet asked', async () => {
    const db = createTestDb();
    const first = await createAppointment(db, input(), NOW);
    await addSymptoms(db, first, [
      { text: 'Headache', severity: 'severe', startedOn: '2026-11-20' },
      { text: 'Poor sleep', severity: 'mild', startedOn: '2026-11-25' },
    ]);
    await addQuestions(db, first, ['Asked already', 'Still to ask']);
    const [asked] = (await getAppointmentDetail(db, first))?.questions ?? [];
    await setQuestionAsked(db, asked!.id, true);

    const second = await createAppointment(db, input({ date: '2026-12-16' }), NOW, {
      carryOverFrom: first,
    });
    const detail = await getAppointmentDetail(db, second);
    expect(detail?.symptoms.map((s) => [s.text, s.severity, s.startedOn])).toEqual([
      ['Headache', 'severe', '2026-11-20'],
      ['Poor sleep', 'mild', '2026-11-25'],
    ]);
    expect(detail?.questions.map((q) => q.text)).toEqual(['Still to ask']);
    // The first visit keeps its own copy.
    expect((await getAppointmentDetail(db, first))?.symptoms).toHaveLength(2);
  });
});

describe('symptoms noted before any visit', () => {
  const loose = (db: ReturnType<typeof createTestDb>) =>
    db.select().from(appointmentSymptoms).where(isNull(appointmentSymptoms.appointmentId));

  it('are kept as plain notes, in their own order, apart from any visit', async () => {
    const db = createTestDb();
    const visit = await createAppointment(db, input(), NOW);
    await addSymptoms(db, visit, [
      { text: 'On a visit', severity: 'mild', startedOn: '2026-11-27' },
    ]);
    await addSymptoms(db, null, [
      { text: 'Note one', severity: 'mild', startedOn: '2026-11-26' },
      { text: 'Note two', severity: 'moderate', startedOn: '2026-11-27' },
    ]);
    await addSymptoms(db, null, [
      { text: 'Note three', severity: 'severe', startedOn: '2026-11-28' },
    ]);
    const notes = await loose(db);
    expect(notes.map((s) => [s.text, s.position])).toEqual([
      ['Note one', 0],
      ['Note two', 1],
      ['Note three', 2],
    ]);
    expect((await getAppointmentDetail(db, visit))?.symptoms.map((s) => s.text)).toEqual([
      'On a visit',
    ]);
  });

  it('move onto a visit after what it already has, and leave other visits symptoms alone', async () => {
    const db = createTestDb();
    const a = await createAppointment(db, input(), NOW);
    const b = await createAppointment(db, input({ doctorName: 'Dr. Khan' }), NOW);
    await addSymptoms(db, a, [{ text: 'Already here', severity: 'mild', startedOn: '2026-11-27' }]);
    await addSymptoms(db, b, [{ text: 'Belongs to b', severity: 'mild', startedOn: '2026-11-27' }]);
    await addSymptoms(db, null, [
      { text: 'Note one', severity: 'mild', startedOn: '2026-11-26' },
      { text: 'Note two', severity: 'mild', startedOn: '2026-11-26' },
    ]);
    const ids = [
      ...(await loose(db)).map((s) => s.id),
      (await getAppointmentDetail(db, b))!.symptoms[0]!.id,
    ];

    expect(await attachSymptoms(db, a, ids)).toBe(2);
    expect((await getAppointmentDetail(db, a))?.symptoms.map((s) => [s.text, s.position])).toEqual([
      ['Already here', 0],
      ['Note one', 1],
      ['Note two', 2],
    ]);
    expect((await getAppointmentDetail(db, b))?.symptoms.map((s) => s.text)).toEqual([
      'Belongs to b',
    ]);
    expect(await loose(db)).toEqual([]);
  });

  it('can be put on a new visit when it is created, before carried-over ones', async () => {
    const db = createTestDb();
    const first = await createAppointment(db, input(), NOW);
    await addSymptoms(db, first, [
      { text: 'Carried', severity: 'severe', startedOn: '2026-11-20' },
    ]);
    await addSymptoms(db, null, [{ text: 'Noted', severity: 'mild', startedOn: '2026-11-27' }]);
    const [note] = await loose(db);

    const second = await createAppointment(db, input({ date: '2026-12-16' }), NOW, {
      carryOverFrom: first,
      attachSymptomIds: [note!.id],
    });
    expect(
      (await getAppointmentDetail(db, second))?.symptoms.map((s) => [s.text, s.position]),
    ).toEqual([
      ['Noted', 0],
      ['Carried', 1],
    ]);
    expect(await loose(db)).toEqual([]);
  });

  it('are not deleted when a visit is deleted', async () => {
    const db = createTestDb();
    const visit = await createAppointment(db, input(), NOW);
    await addSymptoms(db, null, [{ text: 'Keep me', severity: 'mild', startedOn: '2026-11-27' }]);
    await deleteAppointment(db, visit);
    expect((await loose(db)).map((s) => s.text)).toEqual(['Keep me']);
  });
});
