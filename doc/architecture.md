# Architecture (as built)

Plan and rationale live in [../CLAUDE.md](../CLAUDE.md). This file records what exists in code.

## Layers

```
src/App.tsx         root: migration gate + providers
src/navigation/     typed stack navigator (pure reducer)
src/screens/        screens (thin)                     -> features, components
modules/            local Expo modules (window-insets)
src/features/       use-cases + repositories           -> db, domain
src/db/             Drizzle schema, client, migrations -> expo-sqlite
src/domain/         PURE TypeScript (no RN/Expo)       -> date-fns/@date-fns/tz only
src/lib/            thin wrappers (id, device timezone, i18n)
src/components/     theme + small UI kit
drizzle/            generated migrations (committed; never edit a shipped one)
```

## Data (SQLite, on device only)

Tables: `medications`, `schedules`, `dose_events`, `settings`, `notif_state`. Schema: `src/db/schema.ts`.

- IDs: client-generated UUIDv7 (`src/domain/id.ts`, random source injected from `expo-crypto`).
- Times: epoch ms UTC for instants; `"HH:mm"` and `"YYYY-MM-DD"` strings for wall-clock values.
- `dose_events` keeps `medication_name_snapshot` and `dose_amount_snapshot` so history survives medicine deletion (`medication_id` becomes NULL).
- Unique index `(schedule_id, scheduled_at)` makes dose materialization idempotent.
- `PRAGMA foreign_keys = ON` and WAL set in `src/db/client.ts`.
- Migrations: `npm run db:generate` → committed under `drizzle/`; applied at startup by `useMigratedDb` before any screen renders.

## History and adherence

- Pure logic in `src/domain/adherence.ts`: `summarize`, `adherencePercent` (taken / (taken + skipped + missed); open doses excluded), `dayStatus` (complete, partial, missed, upcoming, none), `currentStreak`, `groupByLocalDate`, `periodOfHour`.
- A dose still pending or snoozed 2 hours after its time becomes `missed` in the database (`markOverdueMissed`), so history is durable. A missed dose can still be marked taken.
- `useDoseMaintenance` runs on start and on every foreground: refills the 14-day dose window for all active schedules and marks overdue doses missed.
- `dose_events` stores snapshots of medicine name, dose amount, color and form so history survives edits and deletion.

## Scheduling

- A schedule stores wall-clock times + repeat rule + start/end date, never UTC instants.
- `expandOccurrences(rule, fromDate, toDate, timeZone)` (`src/domain/expand-occurrences.ts`) turns it into instants.
- DST: nonexistent local time (gap) resolves forward; repeated local time (overlap) resolves to the first occurrence. Covered by tests.
- Timezone policy: floating local time (08:00 stays 08:00 when the device timezone changes).
- Repeat types: `daily`, `interval` (every N days from start date), `weekdays` (ISO 1–7), `prn` (never expands).
- `materializeDoseWindow` (`src/features/doses/service.ts`) creates `pending` rows for today → +14 days; existing rows untouched.

## Privacy / platform policy (enforced)

- Release manifest must not declare `INTERNET`; `allowBackup=false`. Checked by `npm run check:manifest` (also in CI).
- No analytics/crash/network SDKs.

## Backup and restore (ADR-0004)

- `src/domain/backup.ts` (format v1, Zod, bounds, reference cleanup), `backup-crypto.ts` (scrypt + AES-256-GCM, pure JS), `backup-open.ts` (plain vs encrypted detection, unlock). All pure and unit tested, including a golden v1 file.
- `src/features/backup/service.ts`: `buildBackup`, `previewImport`, `applyBackup` (one transaction; replace or merge), last-backup time. `files.ts`: cache file + share sheet, file picker. Screen: `BackupScreen`; nudge card on Today (missing or older than 30 days).
- Tests run the real service against SQLite via `src/db/testing/test-db.ts` (Node `node:sqlite` + the app migrations + Drizzle sqlite-proxy).

## Not built yet

Reliability/diagnostics screens, missed-dose channel, lock-screen privacy, app lock, onboarding.
