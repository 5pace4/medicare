import { randomBytes } from 'node:crypto';

import {
  decryptBackup,
  encryptBackup,
  fromBase64,
  readEncryptedBackup,
  toBase64,
  type EncryptedBackup,
} from '../backup-crypto';

const random = (n: number) => new Uint8Array(randomBytes(n));
// Cheap KDF so the suite stays fast; the production cost is bounded by the checks below.
const FAST = { N: 2 ** 4, r: 8, p: 1 };

async function encrypted(text: string, pass = 'correct horse') {
  const file = readEncryptedBackup(await encryptBackup(text, pass, random, FAST));
  if (!file) throw new Error('not encrypted');
  return file;
}

describe('backup encryption', () => {
  it('round-trips, including non-ASCII text', async () => {
    const text = JSON.stringify({ name: 'প্যারাসিটামল ৫০০ mg' });
    const result = await decryptBackup(await encrypted(text), 'correct horse');
    expect(result).toEqual({ ok: true, text });
  });

  it('rejects a wrong passphrase', async () => {
    const result = await decryptBackup(await encrypted('secret'), 'wrong');
    expect(result).toEqual({ ok: false, reason: 'wrong_passphrase' });
  });

  it('rejects a modified file', async () => {
    const file = await encrypted('secret');
    const bytes = fromBase64(file.ciphertext);
    bytes[0] = (bytes[0] ?? 0) ^ 1;
    const result = await decryptBackup({ ...file, ciphertext: toBase64(bytes) }, 'correct horse');
    expect(result).toEqual({ ok: false, reason: 'wrong_passphrase' });
  });

  it('uses a fresh salt and nonce every time', async () => {
    const a = await encrypted('same');
    const b = await encrypted('same');
    expect(a.kdf.salt).not.toBe(b.kdf.salt);
    expect(a.nonce).not.toBe(b.nonce);
    expect(a.ciphertext).not.toBe(b.ciphertext);
  });

  it('treats different Unicode forms of one passphrase as equal', async () => {
    const file = await encrypted('x', 'café');
    expect((await decryptBackup(file, 'café')).ok).toBe(true);
  });

  it('refuses hostile KDF parameters instead of allocating gigabytes', async () => {
    const file = await encrypted('x');
    const hostile: EncryptedBackup = { ...file, kdf: { ...file.kdf, N: 2 ** 24 } };
    expect(await decryptBackup(hostile, 'correct horse')).toEqual({
      ok: false,
      reason: 'unsupported',
    });
    const odd: EncryptedBackup = { ...file, kdf: { ...file.kdf, N: 1000 } };
    expect((await decryptBackup(odd, 'correct horse')).ok).toBe(false);
  });

  it('refuses unknown format versions', async () => {
    const file = await encrypted('x');
    const future = { ...file, format: 2 } as unknown as EncryptedBackup;
    expect(await decryptBackup(future, 'correct horse')).toEqual({
      ok: false,
      reason: 'unsupported',
    });
  });

  it('readEncryptedBackup only recognizes encrypted backups', () => {
    expect(readEncryptedBackup('{"app":"medicare","schemaVersion":1}')).toBeNull();
    expect(readEncryptedBackup('garbage')).toBeNull();
  });
});

describe('base64', () => {
  it('round-trips all byte values and large buffers', () => {
    const all = Uint8Array.from({ length: 256 }, (_, i) => i);
    expect(fromBase64(toBase64(all))).toEqual(all);
    const big = random(100_000);
    expect(fromBase64(toBase64(big))).toEqual(big);
  });
});
