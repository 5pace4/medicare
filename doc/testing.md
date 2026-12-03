# Testing

## Strategy

- **Domain (`src/domain`)**: pure Jest unit tests. Run most often: `npm run test:domain`.
- **Repositories/services**: need real SQLite. Not covered yet — decide harness (better-sqlite3 adapter vs. on-device instrumented tests).
- **UI flows**: Maestro E2E (`e2e/`), not set up yet.
- **Notifications**: only real-device testing counts (app killed, screen off). Matrix below.

## Automated results

| Date       | Command                              | Result                               |
| ---------- | ------------------------------------ | ------------------------------------ |
| 2026-11-27 | `npm test`                           | 4 suites, 21 tests pass              |
| 2026-11-27 | `npm run typecheck`                  | clean                                |
| 2026-11-27 | `npm run lint`                       | clean                                |
| 2026-11-27 | `npx expo export --platform android` | bundles (Hermes), migrations resolve |
| 2026-12-03 | `assembleRelease` + `npm run check:manifest` | Build passed; release APK has no INTERNET permission. `check:size` reports 38.36 MB, over the 10 MB budget; APK not installed on a device. |

## Doctor visits (2026-11-29)

Automated: 229 tests pass (`npm test`), `tsc` and `eslint` clean. New: `domain/appointments` (28), `features/appointments` repository and summary (22, real SQLite), backup v2 golden file and visit round trips, loose symptoms.

Emulator (Small_Phone, Android 17 x86_64, debug build, English): add visit with reminders; both reminder alarms present in `dumpsys alarm` and channel `appointments` at importance 4; symptoms single and pasted ("Headache - 3 days" and "1 week" read, line without duration takes the chosen days); question tick shows the answer box; share sheet shows the summary text; Visits list with counts; Today "Next visit" card; tap-to-call opens the dialer; symptom noted on the Visits tab attached to a new visit.

Also on the emulator: 13 symptoms folded to six rows with "Show all", swipe-to-delete with undo (and the delete becoming final after the window), the questions checklist (tick, answer under the question, divider), Today showing today and tomorrow visits with the specialty in brackets.

Not tested: a reminder firing and opening the visit on tap (cold start and running), app killed, reboot, Bangla on device, TalkBack, a week passing (day counts are covered by unit tests only), any real phone.

## Emulator runs

| Date       | Device                                        | Build         | Scenario                                                           | Result                                                                                                                                                                                            |
| ---------- | --------------------------------------------- | ------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-28 | Small_Phone AVD, Android 17, x86_64, 720x1280 | debug (Metro) | Cold start to Today screen                                         | Pass. First start after install took about 24 s (Android showed an ANR dialog once); next cold start rendered within about 60 s wait, debug bundle is unminified. Release timing not measured yet |
| 2026-11-28 | same                                          | debug         | Medicines tab to Add medicine, enter name, Save                    | Pass: medicine listed as `08:00 · Every day`                                                                                                                                                      |
| 2026-11-28 | same                                          | debug         | Today shows created dose, Taken, status changes to Taken with Undo | Pass                                                                                                                                                                                              |
| 2026-11-28 | same                                          | debug         | System bar insets (status bar, gesture bar)                        | Pass on this device: no overlap with header or tab bar                                                                                                                                            |
| 2026-11-28 | same                                          | debug         | Slide/fade transition                                              | Not verified: screenshot latency was too long to catch the animation; check by eye                                                                                                                |

| 2026-11-28 | same | debug | Settings: theme dropdown, language dropdown, switch to Bangla and Dark | Pass: applied instantly, persisted across app restart (theme verified; language chosen via UI) |
| 2026-11-28 | same | debug | History in Bangla: calendar, stats, day list, Taken filter | Pass |
| 2026-11-28 | same | debug | Edit screen opens pre-filled; Pick date opens calendar | Pass (saving an edit not exercised) |
| 2026-11-28 | same | debug | Time stepper on 360dp width | Found overflow, fixed; fix not re-verified on device |

Not yet run: Delete flow, Skip/Undo, weekdays/interval schedules, back button behavior, rotation, dark mode, airplane mode, TalkBack.

## Device matrix (Phase 2+)

Nothing run yet.

| Device               | Android | Scenario                                                   | Result  | Date |
| -------------------- | ------- | ---------------------------------------------------------- | ------- | ---- |
| —                    | —       | App boots, migration runs, add medicine, Today shows doses | not run | —    |
| Pixel (target)       | 14/15   | Notification fires with app killed                         | not run | —    |
| Samsung (target)     | 13      | Same + battery optimization on                             | not run | —    |
| Xiaomi/Oppo (target) | 11–13   | Same + autostart off                                       | not run | —    |
| Low-end (target)     | 8       | Same                                                       | not run | —    |

Scenarios to cover per device: killed app, screen off, Doze, reboot, timezone change, DST change, manual clock change, exact-alarm permission revoked, notification permission revoked.

## Notifications — emulator run, 2026-11-28 (Small_Phone, Android 17 x86_64, debug build)

| Check                                                                                                                                               | Result                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Permission banner on Today, system dialog, banner switches to "exact alarms" prompt                                                                 | Pass                                             |
| Alarms registered with AlarmManager (`dumpsys alarm`): exact (`window=0`, alarm-clock flags) once `SCHEDULE_EXACT_ALARM` granted, 1 h window before | Pass                                             |
| Reminder fires at 08:10 with name, "08:10 · 1 tablet", three buttons                                                                                | Pass                                             |
| Snooze tapped with the app process killed (`am kill`): headless task runs, notification dismissed, new alarm at tap time + 10 min                   | Pass (after fixing the `dataString` payload bug) |
| Snoozed reminder actually rings 10 min later (08:18 tap, rang 08:28) with the same text and buttons                                                 | Pass                                             |
| Taken tapped with the app process killed: dose shows "Taken at 08:28" when the app is opened                                                        | Pass                                             |
| Skip from killed app                                                                                                                                | Not checked (same code path as Taken)            |
| Reboot, time-zone change, Doze, OEM battery killers, real device                                                                                    | **Not tested**                                   |
| Force-stop clears alarms (Android behavior); reopening the app does not restore expo's stored triggers until the next sync                          | Known, not mitigated                             |

## Backup and restore — automated

- 34 domain tests (format, golden v1 file, encryption round trip, wrong passphrase, tampering, hostile KDF parameters, base64).
- 13 service tests on a real SQLite engine (`src/db/testing/test-db.ts`): export, replace, merge, merge twice, merge never overwrites, merge de-duplicates doses against the local schedule, preferences, rollback on failure, 2,000-row history, preview counts, last-backup time.
- 5 repository tests on real SQLite: delete removes upcoming doses and keeps history, deleted medicine does not return, snooze/taken idempotency, overdue becomes missed.
- Needs Node 22.16+ (`node:sqlite`).

## Backup and restore — emulator run, 2026-11-28 (Small_Phone, Android 17, debug build)

| Check                                                                                                | Result                                                               |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Settings shows last-backup status and a Backup & restore button                                      | Pass                                                                 |
| Export plain: share sheet opens with `medicare-backup-2026-11-28.json`; "Last backup: today" updates | Pass (shared to nothing: no Drive account on the emulator)           |
| Choose file: system picker opens; a non-backup file is rejected with "This is not a Medicare backup" | Pass                                                                 |
| Encrypted file is detected and asks for a passphrase                                                 | Pass                                                                 |
| Wrong passphrase: "Wrong passphrase, or the file was changed"                                        | Pass                                                                 |
| Correct passphrase: preview shows counts, Merge/Replace choice                                       | Pass                                                                 |
| Merge restore: Metformin (08:00, 20:00) appears in Medicines, existing medicines untouched           | Pass                                                                 |
| **Encryption speed**: pure-JS scrypt (N=2^15) took about 35 s per attempt on the x86 debug emulator  | **Too slow; not measured on a release build or real phone**          |
| Replace restore, plain-file import, encrypted export, restoring on a fresh install                   | **Not run on device** (replace and plain covered by unit tests only) |
| Reading a file from Drive/WhatsApp (content URI), very large files, low-end phone                    | **Not tested**                                                       |
