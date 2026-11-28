import type { MedicationWithSchedule } from '@/features/medications';

import { countdownText, durationText } from '../format';
import type { AppointmentDetail } from '../repository';
import { buildVisitSummary } from '../summary';

/** Keys echo back with their values, so the test checks structure rather than wording. */
const t = (key: string, options?: Record<string, unknown>) =>
  options ? `${key}(${Object.values(options).join('|')})` : key;
const tools = { t, digits: (v: string | number) => String(v), date: (d: string) => `D:${d}` };

const appointment: AppointmentDetail = {
  id: 'a1',
  doctorName: 'Dr. Rahman',
  specialty: 'Cardiologist',
  location: 'City Clinic',
  address: 'Road 27, Dhanmondi',
  phone: null,
  reason: 'Blood pressure',
  date: '2026-12-02',
  time: '10:30',
  notes: 'Bring old reports',
  visitNotes: null,
  status: 'upcoming',
  remindersJson: [60],
  createdAt: 1,
  updatedAt: 1,
  symptoms: [
    {
      id: 's1',
      appointmentId: 'a1',
      text: 'Headache',
      severity: 'severe',
      startedOn: '2026-11-27',
      position: 0,
      createdAt: 1,
    },
    {
      id: 's2',
      appointmentId: 'a1',
      text: 'Poor sleep',
      severity: 'mild',
      startedOn: '2026-12-02',
      position: 1,
      createdAt: 1,
    },
  ],
  questions: [
    {
      id: 'q1',
      appointmentId: 'a1',
      text: 'Need a scan?',
      asked: true,
      answer: 'Not yet',
      position: 0,
      createdAt: 1,
    },
    {
      id: 'q2',
      appointmentId: 'a1',
      text: 'Can I drive?',
      asked: false,
      answer: null,
      position: 1,
      createdAt: 1,
    },
  ],
};

const medicine = (over: Partial<MedicationWithSchedule>): MedicationWithSchedule =>
  ({
    id: 'm',
    name: 'Napa',
    form: 'tablet',
    strengthValue: '500',
    strengthUnit: 'mg',
    notes: null,
    color: null,
    stockCount: null,
    archivedAt: null,
    createdAt: 1,
    updatedAt: 1,
    schedule: {
      id: 's',
      medicationId: 'm',
      timesJson: ['08:00', '20:00'],
      repeatType: 'daily',
      repeatInterval: 1,
      weekdaysJson: [],
      doseAmount: '1',
      doseUnit: 'tablet',
      mealRelation: 'none',
      startDate: '2026-11-01',
      endDate: null,
      createdAt: 1,
      updatedAt: 1,
    },
    ...over,
  }) as MedicationWithSchedule;

describe('buildVisitSummary', () => {
  it('lists who and when, symptoms with severity and days, questions, medicines and notes', () => {
    const text = buildVisitSummary({
      appointment,
      medicines: [medicine({})],
      asOf: '2026-12-02',
      today: '2026-11-30',
      tools,
    });
    expect(text.split('\n')).toEqual([
      'appointment.summary.visit(Dr. Rahman (Cardiologist))',
      'appointment.summary.when(D:2026-12-02|10:30)',
      'City Clinic',
      'Road 27, Dhanmondi',
      'appointment.summary.reason(Blood pressure)',
      '',
      'appointment.summary.symptoms',
      '• Headache — appointment.severity.severe, appointment.summary.for(appointment.duration.days(5))',
      '• Poor sleep — appointment.severity.mild, appointment.summary.startedToday',
      '',
      'appointment.summary.questions',
      '• Need a scan?',
      '  appointment.summary.answer(Not yet)',
      '• Can I drive?',
      '',
      'appointment.summary.medicines',
      '• Napa 500 mg — 1 tablet · 08:00, 20:00',
      '',
      'appointment.summary.notes',
      'Bring old reports',
    ]);
  });

  it('leaves out empty sections and finished courses', () => {
    const bare = {
      ...appointment,
      symptoms: [],
      questions: [],
      notes: null,
      reason: null,
      location: null,
      address: null,
    };
    const finished = medicine({
      schedule: { ...medicine({}).schedule!, endDate: '2026-11-10' },
    });
    const text = buildVisitSummary({
      appointment: bare,
      medicines: [finished],
      asOf: '2026-12-02',
      today: '2026-11-30',
      tools,
    });
    expect(text.split('\n')).toEqual([
      'appointment.summary.visit(Dr. Rahman (Cardiologist))',
      'appointment.summary.when(D:2026-12-02|10:30)',
    ]);
  });

  it('shows as-needed medicines without times', () => {
    const prn = medicine({
      schedule: { ...medicine({}).schedule!, repeatType: 'prn', timesJson: [] },
    });
    const text = buildVisitSummary({
      appointment: { ...appointment, symptoms: [], questions: [] },
      medicines: [prn],
      asOf: '2026-12-02',
      today: '2026-11-30',
      tools,
    });
    expect(text).toContain('• Napa 500 mg — 1 tablet · medicines.asNeeded');
  });
});

describe('text helpers', () => {
  it('picks the singular key for one day, week, month and hour', () => {
    expect(durationText(tools, { unit: 'days', n: 1 })).toBe('appointment.duration.dayOne(1)');
    expect(durationText(tools, { unit: 'weeks', n: 3 })).toBe('appointment.duration.weeks(3)');
    expect(durationText(tools, { unit: 'months', n: 1 })).toBe('appointment.duration.monthOne(1)');
    expect(countdownText(tools, { unit: 'hours', n: 1 })).toBe('appointment.countdown.hourOne(1)');
    expect(countdownText(tools, { unit: 'tomorrow' })).toBe('appointment.countdown.tomorrow');
  });
});
