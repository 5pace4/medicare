import { getRandomBytes } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { Db } from '@/db/client';
import { backupFileName, serializeBackup } from '@/domain/backup';
import { encryptBackup } from '@/domain/backup-crypto';
import { openBackupText, type OpenedBackup } from '@/domain/backup-open';
import { todayLocal } from '@/lib/time';

import { buildBackup, setLastBackupAt } from './service';

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const FILE_PREFIX = 'medicare-backup-';

/**
 * The share sheet needs a real file, so a copy of the user's data sits in the app-private cache
 * until the next export or visit to the backup screen removes it.
 */
export function purgeBackupCache(): void {
  try {
    for (const entry of Paths.cache.list()) {
      if (entry instanceof File && entry.name.startsWith(FILE_PREFIX)) entry.delete();
    }
  } catch {
    // Best effort: the cache is app-private and the OS clears it under storage pressure.
  }
}

export type ExportOutcome = 'shared' | 'unavailable';

export async function exportBackup(
  db: Db,
  passphrase: string | null,
  dialogTitle: string,
  onProgress?: (fraction: number) => void,
): Promise<ExportOutcome> {
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  const json = serializeBackup(await buildBackup(db));
  const text =
    passphrase === null
      ? json
      : await encryptBackup(json, passphrase, getRandomBytes, undefined, onProgress);

  purgeBackupCache();
  const file = new File(Paths.cache, backupFileName(todayLocal(), passphrase !== null));
  file.create({ overwrite: true });
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle });
  await setLastBackupAt(db);
  return 'shared';
}

export type PickOutcome =
  | { status: 'canceled' }
  | { status: 'too_large' }
  | { status: 'unreadable' }
  | { status: 'opened'; opened: OpenedBackup };

/** Lets the user choose a backup file and reads it. Nothing is applied yet. */
export async function pickBackupFile(): Promise<PickOutcome> {
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (picked.canceled) return { status: 'canceled' };
  try {
    if ((picked.result.size ?? 0) > MAX_FILE_BYTES) return { status: 'too_large' };
    return { status: 'opened', opened: openBackupText(await picked.result.text()) };
  } catch {
    return { status: 'unreadable' };
  }
}
