import { randomBytes } from 'node:crypto';

import fixture from './fixtures/backup-v1.json';

import { serializeBackup, parseBackup } from '../backup';
import { encryptBackup } from '../backup-crypto';
import { openBackupText, unlockBackup } from '../backup-open';

const random = (n: number) => new Uint8Array(randomBytes(n));
const FAST = { N: 2 ** 4, r: 8, p: 1 };

function plainBackup() {
  const r = parseBackup(JSON.stringify(fixture));
  if (!r.ok) throw new Error(r.reason);
  return r.backup;
}

describe('openBackupText', () => {
  it('recognizes a plain backup', () => {
    const opened = openBackupText(serializeBackup(plainBackup()));
    expect(opened.kind).toBe('plain');
    if (opened.kind === 'plain') expect(opened.result.ok).toBe(true);
  });

  it('reports garbage as a plain parse failure', () => {
    const opened = openBackupText('hello');
    expect(opened).toEqual({ kind: 'plain', result: { ok: false, reason: 'invalid_json' } });
  });

  it('exports and imports an encrypted backup end to end', async () => {
    const backup = plainBackup();
    const text = await encryptBackup(serializeBackup(backup), 'a long passphrase', random, FAST);
    const opened = openBackupText(text);
    if (opened.kind !== 'encrypted') throw new Error('expected encrypted');
    expect(await unlockBackup(opened.file, 'a long passphrase')).toEqual({ ok: true, backup });
    expect(await unlockBackup(opened.file, 'nope')).toEqual({
      ok: false,
      reason: 'wrong_passphrase',
    });
  });

  it('rejects an encrypted file that holds something else', async () => {
    const text = await encryptBackup('{"hello":1}', 'a long passphrase', random, FAST);
    const opened = openBackupText(text);
    if (opened.kind !== 'encrypted') throw new Error('expected encrypted');
    expect(await unlockBackup(opened.file, 'a long passphrase')).toEqual({
      ok: false,
      reason: 'not_a_backup',
    });
  });
});
