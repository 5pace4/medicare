import { eq } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';

import { db } from '@/db/client';
import { settings } from '@/db/schema';

import { useNow } from './time';

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

/** Drizzle queries only run when awaited, so this must be awaited (or .run()). */
async function remember(key: string): Promise<void> {
  const value = String(Date.now());
  await db
    .insert(settings)
    .values({ key, valueJson: value })
    .onConflictDoUpdate({ target: settings.key, set: { valueJson: value } });
}

/**
 * "Remove this banner for a while". The time of the dismissal is stored in SQLite (settings), so
 * it survives restarts, and the banner returns once `hideForMs` has passed. Hidden until the
 * stored value has loaded, so a dismissed banner never flashes on screen.
 */
export function useDismissal(
  key: string,
  hideForMs: number,
): { hidden: boolean; dismiss: () => void } {
  const now = useNow();
  const { data, updatedAt } = useLiveQuery(db.select().from(settings).where(eq(settings.key, key)));
  const at = Number(data[0]?.valueJson);
  const recent = Number.isFinite(at) && at > 0 && now - at < hideForMs;
  return {
    hidden: updatedAt === undefined || recent,
    dismiss: () => void remember(key),
  };
}
