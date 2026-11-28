import { eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { db } from '@/db/client';
import { medications, settings } from '@/db/schema';

/** Epoch ms of the last export, or null when there never was one. Live: updates after a backup. */
export function useLastBackupAt(): { ready: boolean; lastBackupAt: number | null } {
  const { data, updatedAt } = useLiveQuery(
    db.select().from(settings).where(eq(settings.key, 'last_backup_at')),
  );
  const value = Number(data[0]?.valueJson);
  return {
    ready: updatedAt !== undefined,
    lastBackupAt: Number.isFinite(value) && value > 0 ? value : null,
  };
}

/** True when the user has at least one medicine (nothing to protect otherwise). */
export function useHasMedicines(): boolean {
  const { data } = useLiveQuery(db.select({ id: medications.id }).from(medications).limit(1));
  return data.length > 0;
}
