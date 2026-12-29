# Progress

Last updated: 2026-12-03

Legend: [x] done and verified · [~] done, not yet verified on a real device · [ ] not started

## Current status

Phase 0 complete. Phase 1 core runs on the Android emulator (2026-11-28): add medicine, list, Today, mark Taken verified. Remaining Phase 1 items are listed below. A release APK was built on 2026-12-03 and its no-INTERNET manifest check passed; it has not been installed on a device. APK size is 38.36 MB, above the 10 MB budget.

## Phase 0 — Foundations

- [x] Expo (SDK 58) + TypeScript strict + in-app navigator, npm
- [x] ESLint (expo flat config) + Prettier
- [x] Jest (jest-expo) running; domain tests passing
- [x] `src/domain` pure-logic layer (no RN imports)
- [x] Android manifest policy: `INTERNET` blocked, `allowBackup=false`, `npm run check:manifest`
- [x] CI workflow (lint, typecheck, test, manifest check) — `.github/workflows/ci.yml`, not yet run on GitHub (no repo yet)
- [x] ADR-0001 stack
- [ ] `git init` + first commit (project is not a git repo yet)
- [x] `expo prebuild` verified: generated manifest has `INTERNET` with `tools:node="remove"` and `allowBackup="false"` (`android/` is generated, gitignored)
- [x] Debug build installs and runs on the Android emulator; add-medicine, list, Today and Taken verified (2026-11-28, see testing.md)

## Phase 1 — Core local app

- [x] Domain: civil-date math, `expandOccurrences` (daily, every-N-days, weekdays, PRN, start/end), DST gap/overlap tests
- [x] Domain: UUIDv7, timezone helpers (`instantToLocalDate`, `localDayBounds`)
- [x] SQLite schema (Drizzle) + generated migration `0000`
- [x] Migration runs at startup (`useMigratedDb`), verified on emulator
- [x] Create medicine + schedule (transaction) and materialize 14-day dose window, verified on emulator (idempotency only by design, not tested)
- [~] Today screen (live query): Taken verified on emulator; Skip and Undo not yet exercised
- [~] Medicines screen: list verified on emulator; delete not yet exercised
- [~] Add-medicine form: daily schedule verified on emulator; interval/weekdays/PRN/duration not yet exercised
- [ ] Repository / service tests against real SQLite (needs native SQLite or better-sqlite3 test harness — decide)
- [~] Edit medicine / schedule (future pending doses regenerated, history kept): screen opens pre-filled on emulator; saving an edit not yet exercised, data logic untested without a SQLite harness
- [x] Time stepper (no native lib) and start/duration chips replace free-text inputs; calendar picker for start and end dates (verified opening on emulator)
- [ ] Archive medicine UI
- [x] History tab: month calendar, adherence, streak, per-day list (built 2026-11-28; verify on emulator)
- [x] Re-materialize dose window on app start and foreground (`useDoseMaintenance`)
- [ ] Onboarding + medical disclaimer screen
- [ ] TalkBack accessibility pass

- [x] Settings screen: theme and language (English, Bangla) dropdowns, persisted (verified on emulator)
- [x] History filter by status for the selected calendar day (verified on emulator)

## Phase 2 — Notifications (in progress, code written, device verification pending)

- [x] Library decision: `expo-notifications` + `expo-task-manager` (ADR-0003)
- [x] Config plugin, high-importance channel `dose_reminders`, `SCHEDULE_EXACT_ALARM`, release overlay strips INTERNET + c2dm
- [x] Permission flows: notification permission asked right after the first medicine is saved; exact-alarm banner on Today and status card in Settings
- [x] Rolling-window scheduler: pure planner + diff in `src/domain/reminders.ts` (10 tests), native wrapper `src/notifications/scheduler.ts`, auto-sync from a live query on open doses, foreground and language change
- [x] Lead time setting: remind 0-60 min before the dose (global; per-medicine lead time not built)
- [x] Background action buttons (Taken / Snooze 10 min / Skip) via headless task, shared idempotent `applyDoseAction`
- [x] Boot / package-replaced: handled natively by expo-notifications (not yet device-tested)
- [x] Time-zone change: detected on app open/foreground, future pending doses rebuilt at the same wall-clock times. **Gap:** while the app stays closed, alarms fire at the old absolute instants (needs a native TIMEZONE_CHANGED/TIME_SET receiver)
- [ ] Manual clock change (TIME_SET) while app closed - same gap
- [ ] Missed-dose detection, startup self-check
- [ ] Reliability-check + diagnostics screens
- [ ] Device matrix run (see testing.md): verified on the emulator only (Android 17, x86_64); real phones (Xiaomi/Oppo/Samsung, Doze, reboot) not tested

## Phase 3 — Backup / restore (code written; emulator verification below in testing.md)

- [x] ADR-0004: format v1, scrypt + AES-256-GCM, replace/merge semantics
- [x] Domain: backup schema (Zod, bounds, reference cleanup), encryption, plain/encrypted detection; golden v1 file test
- [x] Service: build, preview, apply (single transaction), last-backup time; tested on real SQLite (rollback, chunking, merge de-dup)
- [x] UI: Backup & restore screen (export plain/encrypted, choose file, unlock, preview, merge or replace, confirm), link in Settings, status line, nudge card on Today after 30 days
- [x] Test harness for repository/service code on real SQLite (`src/db/testing/test-db.ts`); added tests for delete, snooze/taken idempotency, overdue missed
- [~] Device check: plain export + share sheet, picker, encrypted unlock (wrong and right passphrase), merge restore verified on the emulator; replace, plain import, encrypted export not run. **scrypt took ~35 s on the debug emulator**: measure on a release build / real phone and lower N if needed (ADR-0004)
- [ ] Opt-in 30-day backup reminder as a local notification (card only for now)
- [ ] Migration upgrade tests from every released schema version (only schema 0000 -> 0001 exists; fixture DBs not written)
- [ ] Optional app lock (PIN/biometric)

## Doctor visits (branch `feat/appointments`, ADR-0006)

- [x] Domain: visit state, countdown, reminder planning, symptom days, pasted-list parsing (28 tests)
- [x] SQLite migration `0002`, repository (visits, symptoms with or without a visit, questions, follow-up carry-over), summary text; tested on real SQLite
- [x] Reminders per lead time on channel `appointments`, one sync pass with doses, tap opens the visit
- [x] Backup format v2 (v1 still read), golden v1 and v2 files
- [x] UI: Visits tab, form, detail, symptoms card (bullets), "Symptoms I am watching", questions, after-visit notes, share, follow-up, Today card; English and Bangla
- [~] Emulator: all flows above except a reminder firing and its tap (see testing.md). Real phones: not tested
- [x] Welcome (name only), Profile replaces the settings icon, fixed logo-blue header band on all four tabs (Direction B redesign), keyboard fix for Android 15+ (checked on the emulator; real phones not tested)
- [ ] Merge to `main` (owner will merge)
- [ ] Not built: recurring visits, photos of reports, severity over time, per-symptom reminders

## Phase 4 — Hardening and release (not started)

## Phase 5+ — Extras (not started)

## Known gaps / debt

- **APK size unmeasured.** Budget is 10 MB; first measurement needs a successful release build. Expo Router and the libraries it needs were already replaced by an in-app navigator (2026-11-28); remaining levers are in CLAUDE.md 1.2.

- Free-text time and date inputs are error-prone; replace with pickers.
- `src/features/doses/service.ts` `Executor` type is a structural `Pick<Db, ...>`; verify it holds for transaction handles at runtime (typecheck passes).
- Strings in `Today`/`Medicines` use `i18n.t` directly (not reactive to runtime language change). Fine while English-only.
- Node v25 (non-LTS) is on the dev machine; CI should pin an LTS.

## Next steps

1. `git init`, first commit.
2. Run on an Android device/emulator: `npm run android` (needs Android SDK) — fix whatever breaks, record in testing.md.
3. Finish Phase 1 gaps (edit flow, pickers, repository tests).
4. Start Phase 2 with the pure notification planner + tests before touching Notifee.

## Workouts (branch `feat/workouts`)

- [x] Domain: accuracy filtering, distance, pace, splits, climb, polyline, route projection, GPX (26 tests)
- [x] `expo-location` added; migration `0005`; repository (start, pause, resume, finish, fixes, list, delete) tested on real SQLite
- [x] Location foreground-service task and recorder; Workouts list, recording screen, detail with route; English and Bangla
- [ ] Verify on the emulator with simulated GPS (screen off too), then on a real phone, walking outside
- [x] Optional online map (ADR-0007): settings; now drawn by the MapLibre `LiveMap` (raster TileMap and tile cache removed)
- [x] Share image card (trim start/end, highlights), switches for map settings, pinned recording controls

- [x] Share picture: photo from the gallery as the background (no new dependency or permission)

## Medicine suggestions

- [x] Bundled name list (152 entries) + pure `searchCatalog` (11 tests) + suggestions under the medicine name; English and Bangla; checked on the emulator
- [ ] Grow the list from real use (brands people actually type); a name not in the list always works
- [ ] Verify the share card on the emulator, screen-off recording, then a real phone
- [x] Offline country maps (ADR-0008): MapLibre engine, Settings download list, offline style, share-image snapshot; seen working on the emulator with the network off (Bangladesh, zoom 13, 77 MB)
- [x] Release APK 27.5 MB with the engine, steps and compressed native libraries (was 38.6 MB); permissions checked with aapt2 (INTERNET, ACTIVITY_RECOGNITION present)
- [x] Country files and `index.json` published as GitHub release `maps` (Bangladesh, 77 MB)
- [x] Real download, pause and resume tested in the app on the emulator (live release, Bangladesh); dedicated Offline maps screen with flags, regions, search
- [ ] Real phone: outdoor offline tracing, dark theme and Bangla layout of the new Settings section, TalkBack, share card with the map picture
- [x] Step counting: always on, permission asked when the workout screen opens, local `step-counter` module, steps in live screen and detail (domain and repository tested; emulator has no step counter)
- [x] Downloads run in Android DownloadManager (`modules/map-download`): tested on the emulator with the app left, then force-stopped mid-download; it finished and the restarted app re-attached and installed the file
- [x] Map choice: internet map when allowed and reachable, else downloaded, else plain (`chooseMapKind`, `connectivity.ts`); not yet checked on a real phone with signal toggled
- [x] Pull to refresh on Today, My plan, Visits, History, Workouts
- [ ] Verify step counting on a real phone (permission prompt, count while walking indoors, screen off, pause and resume)
- [ ] Steps on the share card, steps as the distance fallback when GPS is weak
- [ ] Backup of workouts, auto-pause, distance across pauses, save card to gallery
