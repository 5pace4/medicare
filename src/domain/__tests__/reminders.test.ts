import { diffReminders, MAX_REMINDERS, planReminders, REMINDER_HORIZON_DAYS } from '../reminders';

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const NOW = Date.UTC(2026, 10, 28, 8, 0);

const dose = (id: string, at: number, status = 'pending', snoozedUntil: number | null = null) => ({
  id,
  scheduledAt: at,
  status: status as 'pending' | 'snoozed' | 'missed' | 'taken' | 'skipped',
  snoozedUntil,
});

describe('planReminders', () => {
  it('plans future pending doses in time order', () => {
    const plan = planReminders([dose('b', NOW + 2 * MIN), dose('a', NOW + MIN)], NOW);
    expect(plan).toEqual([
      { doseId: 'a', at: NOW + MIN },
      { doseId: 'b', at: NOW + 2 * MIN },
    ]);
  });

  it('skips doses that already happened or were acted on', () => {
    const plan = planReminders(
      [
        dose('past', NOW - MIN),
        dose('now', NOW),
        dose('taken', NOW + MIN, 'taken'),
        dose('skipped', NOW + MIN, 'skipped'),
        dose('missed', NOW + MIN, 'missed'),
        dose('ok', NOW + MIN),
      ],
      NOW,
    );
    expect(plan.map((p) => p.doseId)).toEqual(['ok']);
  });

  it('uses snoozedUntil for snoozed doses', () => {
    const plan = planReminders([dose('s', NOW - 5 * MIN, 'snoozed', NOW + 10 * MIN)], NOW);
    expect(plan).toEqual([{ doseId: 's', at: NOW + 10 * MIN }]);
  });

  it('drops a snoozed dose whose snooze already ended', () => {
    expect(planReminders([dose('s', NOW - 20 * MIN, 'snoozed', NOW - MIN)], NOW)).toEqual([]);
  });

  it('keeps only the horizon window', () => {
    const inside = NOW + REMINDER_HORIZON_DAYS * DAY - MIN;
    const outside = NOW + REMINDER_HORIZON_DAYS * DAY + MIN;
    const plan = planReminders([dose('in', inside), dose('out', outside)], NOW);
    expect(plan.map((p) => p.doseId)).toEqual(['in']);
  });

  it('caps the count at the earliest triggers (Android/iOS pending-alarm budget)', () => {
    const doses = Array.from({ length: MAX_REMINDERS + 10 }, (_, i) =>
      dose(`d${i}`, NOW + (i + 1) * MIN),
    );
    const plan = planReminders(doses, NOW);
    expect(plan).toHaveLength(MAX_REMINDERS);
    expect(plan[plan.length - 1]?.doseId).toBe(`d${MAX_REMINDERS - 1}`);
  });
});

describe('planReminders lead time', () => {
  const LEAD = 10 * MIN;

  it('rings the lead time before the dose', () => {
    const plan = planReminders([dose('a', NOW + 30 * MIN)], NOW, REMINDER_HORIZON_DAYS, 60, LEAD);
    expect(plan).toEqual([{ doseId: 'a', at: NOW + 20 * MIN }]);
  });

  it('falls back to the dose time when the lead time already passed', () => {
    const plan = planReminders([dose('a', NOW + 4 * MIN)], NOW, REMINDER_HORIZON_DAYS, 60, LEAD);
    expect(plan).toEqual([{ doseId: 'a', at: NOW + 4 * MIN }]);
  });

  it('does not shift a snoozed dose', () => {
    const plan = planReminders(
      [dose('s', NOW - 5 * MIN, 'snoozed', NOW + 10 * MIN)],
      NOW,
      REMINDER_HORIZON_DAYS,
      60,
      LEAD,
    );
    expect(plan).toEqual([{ doseId: 's', at: NOW + 10 * MIN }]);
  });
});

describe('diffReminders', () => {
  const planned = [
    { doseId: 'a', at: 100 },
    { doseId: 'b', at: 200 },
  ];

  it('schedules everything when nothing is scheduled', () => {
    expect(diffReminders(planned, [])).toEqual({ toSchedule: planned, toCancel: [] });
  });

  it('does nothing when scheduled matches planned', () => {
    expect(diffReminders(planned, planned)).toEqual({ toSchedule: [], toCancel: [] });
  });

  it('cancels reminders that are no longer planned', () => {
    const result = diffReminders([planned[0]!], planned);
    expect(result).toEqual({ toSchedule: [], toCancel: ['b'] });
  });

  it('reschedules a reminder whose time changed', () => {
    const result = diffReminders(planned, [
      { doseId: 'a', at: 150 },
      { doseId: 'b', at: 200 },
    ]);
    expect(result).toEqual({ toSchedule: [{ doseId: 'a', at: 100 }], toCancel: [] });
  });
});
