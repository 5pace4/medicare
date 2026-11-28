import { parseBackup, type Backup, type BackupParseFailure } from './backup';
import {
  decryptBackup,
  readEncryptedBackup,
  type DecryptFailure,
  type EncryptedBackup,
} from './backup-crypto';

/** First step of an import: is the file plain, or does it need a passphrase? */
export type OpenedBackup =
  | { kind: 'encrypted'; file: EncryptedBackup }
  | { kind: 'plain'; result: ReturnType<typeof parseBackup> };

export function openBackupText(text: string): OpenedBackup {
  const file = readEncryptedBackup(text);
  return file ? { kind: 'encrypted', file } : { kind: 'plain', result: parseBackup(text) };
}

export type UnlockResult =
  { ok: true; backup: Backup } | { ok: false; reason: DecryptFailure | BackupParseFailure };

/** Second step for encrypted files: decrypt, then validate like any plain file. */
export async function unlockBackup(
  file: EncryptedBackup,
  passphrase: string,
  onProgress?: (fraction: number) => void,
): Promise<UnlockResult> {
  const decrypted = await decryptBackup(file, passphrase, onProgress);
  if (!decrypted.ok) return decrypted;
  const parsed = parseBackup(decrypted.text);
  return parsed.ok ? parsed : { ok: false, reason: parsed.reason };
}
