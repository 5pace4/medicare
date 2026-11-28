import fixture from './fixtures/backup-v1.json';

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

describe('parseBackup', () => {
  it('reads the golden v1 file (this file must keep importing forever)', () => {
    const backup = parsed();
    expect(backup.schemaVersion).toBe(BACKUP_SCHEMA_VERSION);
    expect(countBackup(backup)).toEqual({ medications: 1, schedules: 1, doseEvents: 2 });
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
    expect(parseBackup(JSON.stringify({ ...fixture, schemaVersion: 2 }))).toEqual({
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
