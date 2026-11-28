import {
  appointmentInstant,
  appointmentState,
  countdown,
  describeDuration,
  diffKeyed,
  parseSymptomLines,
  partitionAppointments,
  planAppointmentReminders,
  reminderKey,
  splitListLines,
  startedOnFromDays,
  symptomDays,
  type AppointmentTiming,
} from '../appointments';
import { wallClockToInstant } from '../expand-occurrences';

const TZ = 'Asia/Dhaka';
const MIN = 60_000;
const HOUR = 60 * MIN;
const at = (date: string, time: string) => wallClockToInstant(date, time, TZ);

const appt = (over: Partial<AppointmentTiming> = {}): AppointmentTiming & { id: string } => ({
  id: 'a1',
  date: '2026-12-02',
  time: '10:30',
  status: 'upcoming',
  ...over,
});

describe('appointmentInstant', () => {
  it('turns the local date and time into a UTC instant', () => {
    expect(appointmentInstant(appt(), TZ)).toBe(at('2026-12-02', '10:30'));
  });

  it('follows the device time zone (floating local time)', () => {
    const dhaka = appointmentInstant(appt(), 'Asia/Dhaka');
    const london = appointmentInstant(appt(), 'Europe/London');
    expect(dhaka).not.toBe(london);
  });
});

describe('appointmentState / partitionAppointments', () => {
  const now = at('2026-12-02', '09:00');

  it('is upcoming all day on the day of the visit, even after its time', () => {
    expect(appointmentState(appt(), now, TZ)).toBe('upcoming');
    expect(appointmentState(appt(), at('2026-12-02', '11:31'), TZ)).toBe('upcoming');
    expect(appointmentState(appt(), at('2026-12-02', '23:59'), TZ)).toBe('upcoming');
  });

  it('is missed once the day is over and nothing was marked', () => {
    expect(appointmentState(appt(), at('2026-12-03', '00:01'), TZ)).toBe('missed');
    expect(appointmentState(appt(), at('2026-12-20', '09:00'), TZ)).toBe('missed');
  });

  it('keeps done and cancelled whatever the time', () => {
    expect(appointmentState(appt({ status: 'done' }), now, TZ)).toBe('done');
    expect(appointmentState(appt({ status: 'cancelled' }), now, TZ)).toBe('cancelled');
  });

  it('puts open visits first (soonest first) and the rest after (latest first)', () => {
    const list = [
      appt({ date: '2026-12-10' }),
      appt({ date: '2026-12-02' }),
      appt({ date: '2026-11-20', status: 'done' }),
      appt({ date: '2026-11-25', status: 'cancelled' }),
      appt({ date: '2026-11-01' }),
    ];
    const { upcoming, past } = partitionAppointments(list, now, TZ);
    expect(upcoming.map((a) => a.date)).toEqual(['2026-12-02', '2026-12-10']);
    expect(past.map((a) => a.date)).toEqual(['2026-11-25', '2026-11-20', '2026-11-01']);
  });
});

describe('countdown', () => {
  const visit = at('2026-12-02', '10:30');

  it('counts minutes inside the last hour', () => {
    expect(countdown(visit, visit - 25 * MIN, TZ)).toEqual({ unit: 'minutes', n: 25 });
    expect(countdown(visit, visit - 30_000, TZ)).toEqual({ unit: 'minutes', n: 1 });
  });

  it('counts hours later the same day', () => {
    expect(countdown(visit, at('2026-12-02', '07:00'), TZ)).toEqual({ unit: 'hours', n: 3 });
  });

  it('says tomorrow and then whole calendar days', () => {
    expect(countdown(visit, at('2026-12-01', '23:00'), TZ)).toEqual({ unit: 'tomorrow' });
    expect(countdown(visit, at('2026-11-29', '08:00'), TZ)).toEqual({ unit: 'days', n: 3 });
  });

  it('is now during the grace hour and past after it', () => {
    expect(countdown(visit, visit + 10 * MIN, TZ)).toEqual({ unit: 'now' });
    expect(countdown(visit, visit + 2 * HOUR, TZ)).toEqual({ unit: 'past' });
  });
});

describe('planAppointmentReminders', () => {
  const base = { id: 'a1', date: '2026-12-02', time: '10:30', status: 'upcoming' as const };
  const now = at('2026-11-30', '08:00');

  it('rings once per chosen lead time', () => {
    const plan = planAppointmentReminders([{ ...base, reminders: [1440, 60] }], now, TZ);
    expect(plan).toEqual([
      {
        key: reminderKey('a1', 1440),
        appointmentId: 'a1',
        leadMinutes: 1440,
        at: at('2026-12-01', '10:30'),
      },
      {
        key: reminderKey('a1', 60),
        appointmentId: 'a1',
        leadMinutes: 60,
        at: at('2026-12-02', '09:30'),
      },
    ]);
  });

  it('skips lead times that already passed', () => {
    const late = at('2026-12-01', '12:00');
    const plan = planAppointmentReminders([{ ...base, reminders: [1440, 60] }], late, TZ);
    expect(plan.map((r) => r.leadMinutes)).toEqual([60]);
  });

  it('still rings at the visit time when every lead time already passed', () => {
    const lastMinute = at('2026-12-02', '10:00');
    const plan = planAppointmentReminders([{ ...base, reminders: [1440, 60] }], lastMinute, TZ);
    expect(plan).toEqual([
      {
        key: reminderKey('a1', 0),
        appointmentId: 'a1',
        leadMinutes: 0,
        at: at('2026-12-02', '10:30'),
      },
    ]);
  });

  it('rings nothing for a visit that has started, is done, is cancelled or has no reminders', () => {
    const after = at('2026-12-02', '10:31');
    expect(planAppointmentReminders([{ ...base, reminders: [0] }], after, TZ)).toEqual([]);
    expect(
      planAppointmentReminders([{ ...base, status: 'done', reminders: [60] }], now, TZ),
    ).toEqual([]);
    expect(
      planAppointmentReminders([{ ...base, status: 'cancelled', reminders: [60] }], now, TZ),
    ).toEqual([]);
    expect(planAppointmentReminders([{ ...base, reminders: [] }], now, TZ)).toEqual([]);
  });

  it('ignores duplicate lead times and keeps the earliest ones when over the cap', () => {
    const many = ['2026-12-03', '2026-12-04', '2026-12-05'].map((date, i) => ({
      ...base,
      id: `a${i}`,
      date,
      reminders: [60, 60],
    }));
    const plan = planAppointmentReminders(many, now, TZ, 2);
    expect(plan.map((r) => r.appointmentId)).toEqual(['a0', 'a1']);
  });
});

describe('diffKeyed', () => {
  it('schedules what is new or moved and cancels what is gone', () => {
    const planned = [
      { key: 'a', at: 10 },
      { key: 'b', at: 20 },
    ];
    const scheduled = [
      { key: 'b', at: 25 },
      { key: 'c', at: 30 },
    ];
    expect(diffKeyed(planned, scheduled)).toEqual({
      toSchedule: planned,
      toCancel: ['c'],
    });
  });

  it('does nothing when the schedule already matches', () => {
    const same = [{ key: 'a', at: 10 }];
    expect(diffKeyed(same, same)).toEqual({ toSchedule: [], toCancel: [] });
  });
});

describe('symptom duration', () => {
  it('counts whole days from the start date and never goes negative', () => {
    expect(symptomDays('2026-11-27', '2026-12-02')).toBe(5);
    expect(symptomDays('2026-12-02', '2026-12-02')).toBe(0);
    expect(symptomDays('2026-12-05', '2026-12-02')).toBe(0);
  });

  it('turns typed days into a start date', () => {
    expect(startedOnFromDays(5, '2026-12-02')).toBe('2026-11-27');
    expect(startedOnFromDays(0, '2026-12-02')).toBe('2026-12-02');
  });

  it('describes a duration in the most readable unit', () => {
    expect(describeDuration(0)).toEqual({ unit: 'today' });
    expect(describeDuration(1)).toEqual({ unit: 'days', n: 1 });
    expect(describeDuration(13)).toEqual({ unit: 'days', n: 13 });
    expect(describeDuration(14)).toEqual({ unit: 'weeks', n: 2 });
    expect(describeDuration(45)).toEqual({ unit: 'weeks', n: 6 });
    expect(describeDuration(60)).toEqual({ unit: 'months', n: 2 });
    expect(describeDuration(400)).toEqual({ unit: 'months', n: 13 });
  });
});

describe('splitListLines', () => {
  it('drops bullets, numbering, blanks and surrounding space', () => {
    const text = '- Headache\n  * Nausea  \n\n• Dizzy\n1. Cough\n2) Fever\n';
    expect(splitListLines(text)).toEqual(['Headache', 'Nausea', 'Dizzy', 'Cough', 'Fever']);
  });

  it('keeps a leading number that is part of the text', () => {
    expect(splitListLines('3 days of fever')).toEqual(['3 days of fever']);
  });

  it('limits how many lines one paste can add', () => {
    const many = Array.from({ length: 80 }, (_, i) => `s${i}`).join('\n');
    expect(splitListLines(many)).toHaveLength(50);
  });
});

describe('parseSymptomLines', () => {
  it('reads a trailing duration in several spellings', () => {
    const parsed = parseSymptomLines(
      [
        'Headache - 3 days',
        'Cough, 5d',
        'Fever (2 days)',
        'Knee pain for 2 weeks',
        'Back pain 1 month',
        'Tired since 6 months',
        'Rash 2 wk',
      ].join('\n'),
    );
    expect(parsed).toEqual([
      { text: 'Headache', days: 3 },
      { text: 'Cough', days: 5 },
      { text: 'Fever', days: 2 },
      { text: 'Knee pain', days: 14 },
      { text: 'Back pain', days: 30 },
      { text: 'Tired', days: 180 },
      { text: 'Rash', days: 14 },
    ]);
  });

  it('leaves the duration empty when the line has none', () => {
    expect(parseSymptomLines('Dizzy when standing')).toEqual([
      { text: 'Dizzy when standing', days: null },
    ]);
  });

  it('understands Bangla digits and unit words', () => {
    expect(parseSymptomLines('মাথা ব্যথা - ৩ দিন')).toEqual([{ text: 'মাথা ব্যথা', days: 3 }]);
    expect(parseSymptomLines('কাশি ২ সপ্তাহ')).toEqual([{ text: 'কাশি', days: 14 }]);
  });

  it('keeps the whole line as text when only a duration is written', () => {
    expect(parseSymptomLines('5 days')).toEqual([{ text: '5 days', days: null }]);
  });

  it('ignores an absurd duration instead of storing it', () => {
    expect(parseSymptomLines('Pain 99999 days')).toEqual([{ text: 'Pain 99999 days', days: null }]);
  });
});
