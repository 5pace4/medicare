import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

const DB_NAME = 'medicare.db';

export const sqlite = openDatabaseSync(DB_NAME, { enableChangeListener: true });
// Foreign keys are off by default in SQLite; cascades depend on them. WAL = crash-safe, fast writes.
sqlite.execSync('PRAGMA journal_mode = WAL;');
sqlite.execSync('PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });
export type Db = typeof db;
