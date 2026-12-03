import fixture from './fixtures/backup-v1.json';
import fixtureV2 from './fixtures/backup-v2.json';

import {
  backupFileName,
  BACKUP_SCHEMA_VERSION,
  countBackup,
  daysSinceBackup,
  parseBackup,
  serializeBackup,
} from '../backup';

const DAY = 24 * 60 * 60 * 1000;

function parsed() {
  const r = parseBackup(JSON.stringify(fixture));
  if (!r.ok) throw new Error(r.reason);
  return r.backup;
}

describe('parseBackup, kind of item', () => {
  it('reads a file written before tasks existed as medicines only', () => {
    const b = parsed();
    expect(b.medications.every((m) => m.kind === 'medicine')).toBe(true);
    expect(b.doseEvents.every((d) => d.kindSnapshot === 'medicine')).toBe(true);
  });

  it('keeps the kind of a task and of its due items', () => {
    const file = JSON.parse(JSON.stringify(fixtureV2));
    file.medications[0].kind = 'task';
    file.doseEvents[0].kindSnapshot = 'task';
    const r = parseBackup(JSON.stringify(file));
    if (!r.ok) throw new Error(r.reason);
    expect(r.backup.medications[0]?.kind).toBe('task');
    expect(r.backup.doseEvents[0]?.kindSnapshot).toBe('task');
  });

  it('refuses an unknown kind', () => {
    const file = JSON.parse(JSON.stringify(fixtureV2));
    file.medications[0].kind = 'habit';
    expect(parseBackup(JSON.stringify(file)).ok).toBe(false);
  });
});

describe('parseBackup', () => {
  it('reads the golden v1 file as a file without appointments (it must keep importing forever)', () => {
    const backup = parsed();
    expect(backup.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    expect(countBackup(backup)).toEqual({
      medications: 1,
      schedules: 1,
      doseEvents: 2,
      appointments: 0,
    });
    expect(backup.medications[0]?.name).toBe('Metformin');
    expect(backup.schedules[0]?.times).toEqual(['08:00', '20:00']);
  });

  it('keeps only whitelisted settings', () => {
    expect(parsed().settings).toEqual({ theme: 'dark', language: 'bn' });
  });

  it('unlinks doses that point at missing rows but keeps their history', () => {
    const orphan = parsed().doseEvents.find((d) => d.id === 'd2');
    expect(orphan).toMatchObject({ scheduleId: null, medicationId: null, status: 'missed' });
  });

  it('round-trips through serialize', () => {
    const backup = parsed();
    expect(parseBackup(serializeBackup(backup))).toEqual({ ok: true, backup });
  });

  it('rejects non-JSON, foreign JSON and future versions', () => {
    expect(parseBackup('nope')).toEqual({ ok: false, reason: 'invalid_json' });
    expect(parseBackup('[]')).toEqual({ ok: false, reason: 'not_a_backup' });
    expect(parseBackup('{"app":"other","schemaVersion":1}')).toEqual({
      ok: false,
      reason: 'not_a_backup',
    });
    expect(parseBackup(JSON.stringify({ ...fixture, schemaVersion: 3 }))).toEqual({
      ok: false,
      reason: 'unsupported_version',
    });
  });

  it('rejects malformed content', () => {
    const bad = { ...fixture, medications: [{ ...fixture.medications[0], form: 'potion' }] };
    expect(parseBackup(JSON.stringify(bad))).toEqual({ ok: false, reason: 'invalid_data' });
    const badTime = {
      ...fixture,
      schedules: [{ ...fixture.schedules[0], times: ['25:99'] }],
    };
    expect(parseBackup(JSON.stringify(badTime))).toEqual({ ok: false, reason: 'invalid_data' });
  });

  it('drops schedules whose medicine is missing and duplicate ids', () => {
    const data = {
      ...fixture,
      medications: [fixture.medications[0], fixture.medications[0]],
      schedules: [fixture.schedules[0], { ...fixture.schedules[0], id: 's2', medicationId: 'zzz' }],
    };
    const r = parseBackup(JSON.stringify(data));
    if (!r.ok) throw new Error(r.reason);
    expect(r.backup.medications).toHaveLength(1);
    expect(r.backup.schedules.map((s) => s.id)).toEqual(['s1']);
  });
});

describe('parseBackup, version 2', () => {
  const read = (data: unknown) => {
    const r = parseBackup(JSON.stringify(data));
    if (!r.ok) throw new Error(r.reason);
    return r.backup;
  };

  it('reads the golden v2 file with visits, symptoms and questions', () => {
    const backup = read(fixtureV2);
    expect(countBackup(backup)).toMatchObject({ medications: 1, appointments: 1 });
    expect(backup.appointments[0]).toMatchObject({
      doctorName: 'Dr. Rahman',
      reminders: [1440, 60],
      status: 'upcoming',
    });
    expect(backup.appointmentSymptoms[0]).toMatchObject({
      severity: 'severe',
      startedOn: '2026-11-27',
    });
    expect(backup.appointmentQuestions[0]).toMatchObject({ asked: false, answer: null });
  });

  it('drops symptoms and questions whose visit is missing, and duplicate visit ids', () => {
    const backup = read({
      ...fixtureV2,
      appointments: [fixtureV2.appointments[0], fixtureV2.appointments[0]],
    });
    expect(backup.appointments).toHaveLength(1);
    // The symptom of a missing visit goes; a note that never belonged to a visit stays.
    expect(backup.appointmentSymptoms.map((s) => s.id)).toEqual(['sy1', 'sy-note']);
  });

  it('rejects a v2 file whose visit data is malformed', () => {
    const badStatus = {
      ...fixtureV2,
      appointments: [{ ...fixtureV2.appointments[0], status: 'lost' }],
    };
    const badLead = {
      ...fixtureV2,
      appointments: [{ ...fixtureV2.appointments[0], reminders: [45] }],
    };
    const badSeverity = {
      ...fixtureV2,
      appointmentSymptoms: [{ ...fixtureV2.appointmentSymptoms[0], severity: 'awful' }],
    };
    for (const bad of [badStatus, badLead, badSeverity]) {
      expect(parseBackup(JSON.stringify(bad))).toEqual({ ok: false, reason: 'invalid_data' });
    }
  });

  it('needs the appointment lists a v2 file promises', () => {
    const { appointments: _omit, ...without } = fixtureV2;
    expect(parseBackup(JSON.stringify(without))).toEqual({ ok: false, reason: 'invalid_data' });
  });

  it('reads a visit address, and a file without one as having none', () => {
    expect(read(fixtureV2).appointments[0]?.address).toBe('Road 27, Dhanmondi, Dhaka');
    const { address: _address, ...old } = fixtureV2.appointments[0] as Record<string, unknown>;
    const backup = read({ ...fixtureV2, appointments: [old] });
    expect(backup.appointments[0]?.address).toBeNull();
  });

  it('keeps the profile name among the settings', () => {
    const backup = read({
      ...fixtureV2,
      settings: { theme: 'dark', profile_name: 'Rahim', secret: 'x' },
    });
    expect(backup.settings).toEqual({ theme: 'dark', profile_name: 'Rahim' });
  });

  it('round-trips through serialize', () => {
    const backup = read(fixtureV2);
    expect(parseBackup(serializeBackup(backup))).toEqual({ ok: true, backup });
  });
});

describe('helpers', () => {
  it('names files by local date', () => {
    expect(backupFileName('2026-11-28', false)).toBe('medicare-backup-2026-11-28.json');
    expect(backupFileName('2026-11-28', true)).toBe('medicare-backup-2026-11-28-encrypted.json');
  });

  it('counts whole days since the last backup', () => {
    const now = 100 * DAY;
    expect(daysSinceBackup(null, now)).toBeNull();
    expect(daysSinceBackup(now - 3.5 * DAY, now)).toBe(3);
    expect(daysSinceBackup(now + DAY, now)).toBe(0);
  });
});
