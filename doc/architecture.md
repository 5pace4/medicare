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

Tables: `medications`, `schedules`, `dose_events`, `appointments`, `appointment_symptoms`, `appointment_questions`, `settings`, `notif_state`. Schema: `src/db/schema.ts`.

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

## Doctor visits (ADR-0006)

- Pure logic in `src/domain/appointments.ts`: visit instant from local date and time, state (`upcoming`, `overdue` = time passed and not marked, `done`, `cancelled`; one hour of grace after the start), partition into upcoming and past, countdown ("In 3 hours", "Tomorrow"), reminder planning (`planAppointmentReminders`, `diffKeyed`), symptom days (`symptomDays`, `describeDuration`) and pasted-list parsing (`parseSymptomLines`: "Headache - 3 days", "Cough 5d", "কাশি ২ সপ্তাহ").
- `src/features/appointments/`: Zod input schema, repository (create with optional carry-over from an earlier visit, edit, status, notes, symptoms, questions), `summary.ts` (plain-text summary for the share sheet), `format.ts` (duration and countdown wording through injected `t`), hooks (`useAppointmentDetail`, `useTextTools`).
- Notifications: `syncReminders` plans doses and visits in one pass. Visit reminders are keyed `appt:<id>:<leadMinutes>`, on channel `appointments`, with the visit's `updatedAt` in the payload so edits replace stale text. `NotificationRouter` opens the visit when a reminder is tapped.
- Alarm mode: with the "Ring reminders as an alarm" setting on, `reminderChannelId` sends doses and visits to the channel `alarm_reminders` (audio usage ALARM, bundled 60 s tone `alarm.wav`). Each scheduled reminder stores `alarm` in its data: the diff treats a reminder scheduled in the other mode as stale, and a snooze copies the flag (the headless task has no preferences).
- Symptoms may exist without a visit (`appointment_id` null, "Symptoms I am watching" on the Visits tab); `attachSymptoms` / `createAppointment({ attachSymptomIds })` move them onto a visit.
- UI: Visits tab (upcoming and past, counts), form (add, edit, follow-up), detail screen (symptoms, questions, notes, after-the-visit notes, share, follow-up), "Next visit" card on Today for visits within 7 days.

## Profile, welcome and header band

- `profile_name` is a setting (`settings` table): absent means the welcome screen has not been answered, empty means it was skipped. `src/domain/profile.ts` cleans the name and makes the avatar initials (per character, Bangla-safe). `src/lib/preferences.ts` holds it with the other preferences; `profile_name` is on the backup settings whitelist.
- `App.tsx` shows `WelcomeScreen` while `profileName` is null. Profile is the route `profile` (was `settings`).
- `TabHeader` is the fixed band at the top of the main tabs, rendered once by `MainScreen` above the active tab (the root navigator frame adds no top padding, the band applies the insets itself); Today shows the first word of the profile name (the app name when none is set), no greeting. `useKeyboardOverlap` (`src/lib/keyboard.ts`) keeps fields above the keyboard on Android 15+, where the edge-to-edge window does not resize.

## Privacy / platform policy (enforced)

- Release manifest must not declare `INTERNET`; `allowBackup=false`. Checked by `npm run check:manifest` (also in CI).
- No analytics/crash/network SDKs.

## Backup and restore (ADR-0004)

- `src/domain/backup.ts` (format v2 with visits; v1 files are read as v2 without visits; Zod, bounds, reference cleanup), `backup-crypto.ts` (scrypt + AES-256-GCM, pure JS), `backup-open.ts` (plain vs encrypted detection, unlock). All pure and unit tested, including golden v1 and v2 files.
- `src/features/backup/service.ts`: `buildBackup`, `previewImport`, `applyBackup` (one transaction; replace or merge), last-backup time. `files.ts`: cache file + share sheet, file picker. Screen: `BackupScreen`; nudge card on Today (missing or older than 30 days).
- Tests run the real service against SQLite via `src/db/testing/test-db.ts` (Node `node:sqlite` + the app migrations + Drizzle sqlite-proxy).

## Not built yet

Reliability/diagnostics screens, missed-dose channel, lock-screen privacy, app lock, onboarding.

## Workouts (GPS tracking)

- **Pure logic** in `src/domain/workout.ts`: `acceptFix`/`buildTrack` (accuracy, speed and jitter filters), `distanceM`, `paceSecPerKm`, `splits`, `ascentM`, `summarize`, polyline encode/decode, `projectRoute` (equirectangular, north up). `workout-retention.ts` gives the keep-time cutoff. `workout-format.ts` turns figures into text.
- **Data.** `workouts` (sport, status recording|paused|finished, started/ended, paused ms, live and final totals) and `workout_points` (one row per kept fix, index on workout and time, cascade delete). Fixes are written as they arrive; the finished totals are recomputed from the stored points.
- **Recorder.** `recorder.ts` starts/stops `Location.startLocationUpdatesAsync` as a foreground service (task `workout-location`, `location-task.ts`, imported from `index.ts`). `addFixes` compares each batch with the last stored fix, so batch size does not matter. Only one workout can be active.
- **Screens.** `WorkoutsPane` (My plan switch), `WorkoutRecordScreen`, `WorkoutScreen`; the route is `RouteMap` (SVG, no map) or `LiveMap` (MapLibre vector map, ADR-0008). `src/lib/map-style.ts` picks the map: country files in `documents/maps` (managed on the Offline maps screen, `OfflineMapsScreen`; `src/lib/offline-maps.ts`: catalog, download manager, installed list; pure logic in `src/domain/offline-maps.ts`); downloads run in Android's DownloadManager (`modules/map-download`, progress polled, `<id>.dl` marker survives an app restart). `useMapChoice` draws the online OpenFreeMap style when allowed and reachable (`src/lib/connectivity.ts`, `chooseMapKind`), else a downloaded file that covers the place, else a plain background. The offline style is `src/lib/map-style-offline.json` with fonts and icons from `assets/map`, copied into the Android assets by `plugins/map-assets.js`. The share image uses `MapSnapshot` (still picture from the engine, route drawn into the style). Finished workouts older than the "Keep finished workouts" choice (1 week default, 1 month, 3 months, forever) are deleted with their points by `useWorkoutCleanup` at app start and when the choice changes (`deleteWorkoutsEndedBefore`); a workout in progress is never deleted. There is no GPX export. Steps: the local module `modules/step-counter` keeps the sensor registered while a workout records (`startWatching` / `stopWatching`) and returns the phone's running step total; `recorder.ts` reads it at start, pause, resume and finish (`beginStepCount` / `endStepCount` in the repository, sum in `src/domain/steps.ts`), only when the Physical activity permission is granted (asked when the workout screen opens, after location); `workouts.steps` is null when not counted.
- Privacy: nothing leaves the phone; permission is foreground location only; the foreground-service notification tells the person GPS is in use.

## Medicine name suggestions

`src/lib/medicine-catalog.json` (name, generic, form) is bundled and searched by the pure `searchCatalog` in `src/domain/medicine-catalog.ts`; `MedicineSuggestions` shows the matches under the name field of the medicine form and fills name and form on a tap. Typing aid only, never a dosage or equivalence source; free text still works. No network.

## Tasks share the medicine pipeline

`medications.kind` ('medicine' or 'task') and `dose_events.kind_snapshot` tell the two apart; everything else (schedule expansion, the rolling dose window, missed detection, reminders, snooze) is the same code. The kind only decides wording, list, channel (`task_reminders`) and notification buttons (Done instead of Taken), and what counts toward adherence: the progress ring, day dots, adherence percentage and streak read medicine rows only. `listActiveMedications(db, kind = 'medicine')` defaults to medicines so medicine-only callers (the visit summary) stay correct. The kind travels in each scheduled notification's data so a snooze from the headless task picks the right channel without preferences.
