import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { drizzle } from 'drizzle-orm/sqlite-proxy';

import type { Db } from '../client';
import * as schema from '../schema';

const MIGRATIONS = join(__dirname, '..', '..', '..', 'drizzle');

/**
 * Real SQLite (Node's built-in engine) with the app's actual migrations, wrapped in the same
 * Drizzle query layer the app uses. Lets repository/service code run under plain Jest: foreign
 * keys, unique indexes, cascades and transactions behave like on the device.
 */
export function createTestDb(): Db {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  const files = readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of files) {
    for (const statement of readFileSync(join(MIGRATIONS, file), 'utf8').split(
      '--> statement-breakpoint',
    )) {
      sqlite.exec(statement);
    }
  }

  const db = drizzle(
    async (sql, params, method) => {
      const statement = sqlite.prepare(sql);
      const args = params as (string | number | null)[];
      if (method === 'run') {
        statement.run(...args);
        return { rows: [] };
      }
      statement.setReturnArrays(true);
      const rows = statement.all(...args) as unknown as unknown[][];
      return { rows: method === 'get' ? (rows[0] as unknown[]) : rows };
    },
    { schema },
  );
  return db as unknown as Db;
}
