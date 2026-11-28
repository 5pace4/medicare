import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';

import migrations from '../../drizzle/migrations';
import { db } from './client';

/** Runs pending migrations at startup. UI must not touch the DB until `success` is true. */
export function useMigratedDb() {
  return useMigrations(db, migrations);
}
