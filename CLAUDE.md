# Medicare — Offline Medication Care App

Cross-platform (Android first, min SDK 24; iOS later from same codebase) medication reminder app.
Users add medicines, set schedules (times, repeat pattern, duration), get phone notifications at dose time, and log taken/skipped doses.

**Offline-first. No backend, no accounts, no analytics.** All data lives on the device, and nothing is sent anywhere except one optional feature: the workout map (ADR-0007 and ADR-0008, off by default): the optional online map and the country map downloads use the internet, a downloaded country map works with none; the route and results are never sent. Recording and everything else works with no internet. The release build holds `INTERNET` only for the map.

> Status: **Phase 0 done, Phase 1 mostly done, Phase 2 code written (not device-verified), Phase 3 code written (not device-verified)** (see `doc/progress.md` for the live checklist). App has not yet been run on a device. Commands marked *(planned)* may not exist yet. Update this file as decisions change — it is the source of truth for plan and conventions.

---

## 1. Product scope

### MVP (Phase 1–3)
- Add / edit / archive / delete medicine: name, form (tablet, capsule, syrup, injection, drops, other), strength, unit, notes, color/icon, stock count (optional).
- Schedule per medicine:
  - Times of day (one or many), e.g. 08:00, 14:00, 21:00.
  - Repeat pattern: daily, every N days, specific weekdays, as-needed (PRN, no reminder).
  - Period: start date, end date OR duration in days OR ongoing.
  - Dose amount per time (e.g. 2 tablets).
  - Meal relation tag (before / after / with food) — display only.
- Reliable phone notification at each dose time, with actions: **Taken**, **Snooze**, **Skip**.
- Today view: timeline of doses with status. History view: adherence calendar.
- **Welcome and Profile:** the first launch asks only for a name (skippable) to greet the person; no account, no password, stored on the device and included in the backup. The profile avatar opens Profile, which holds the name and all settings (backup, language, theme, reminders, about). Every main tab starts with a fixed (non-scrolling) header band in the logo blue holding the avatar and, on Today, the date and the person's first name (no greeting); the other tabs show their title.
- **Doctor visits** (ADR-0006): appointment with reminders (at the time, 1 h, 3 h, 1 day, 2 days before), the symptoms to tell the doctor (text, severity mild/moderate/severe, days noticed; can also be noted before any visit exists), questions to ask (tick when asked, write the answer), notes after the visit, a share-able summary that includes the current medicines, and a follow-up that copies the open items.
- **Activities** (called tasks in the code; exercise, a walk, study time): scheduled and reminded like a medicine through the same pipeline (`medications.kind`), listed beside medicines (My plan tab switch), in their own Today section, with a "Done" button; they never count toward medicine adherence.
- **Workouts** (walk, run, cycle; third switch in My plan): GPS route recording as a foreground service (foreground location permission only), accuracy filtering, distance/time/pace/splits, route drawing, share image (optionally over a photo chosen from the gallery); step count from the phone's step counter (Physical activity permission asked at the first workout; no step count if declined); finished workouts auto-delete after a chosen time (default 1 week); optional map behind the route: the detailed online map (ADR-0007) when allowed and connected, else a downloaded country map (offline, MapLibre vector engine, ADR-0008). Pure logic in `src/domain/workout.ts`, data in `workouts`/`workout_points`.
- **Medicine name suggestions:** the name field of a new medicine suggests brand and generic names from a bundled list (`src/lib/medicine-catalog.json`, offline); a tap fills name and form. Typing aid only, no dose claims.
- **Pull to refresh:** Today, My plan, Visits, History and Workouts refresh when pulled down (rebuilds the reminder window, re-reads the clock and queries; `src/lib/refresh.ts`). Map downloads run in Android's DownloadManager (`modules/map-download`) so they continue when the app is left or closed.
- **Alarm reminders:** a Reminders setting ("Ring reminders as an alarm") makes dose and visit reminders ring on the alarm volume with a bundled 60 s tone, also in silent mode; off = plain notification. Custom sound is backlog (feature 8).
- Missed-dose detection (no action within grace window → `missed`).
- **Backup / restore via file**: export all data to a JSON file (optionally passphrase-encrypted) through the Android share sheet; import from file. This is the only way to move data to a new phone or survive uninstall — make it prominent.

### Later (backlog, not now)
Refill reminders and stock tracking, **medicine ordering** (refill order list shared with a pharmacy via share sheet, call or SMS; no in-app checkout or payments; tiers in `doc/backlog.md`), multiple profiles (care for parent/child, still local), doctor/appointment reminders (built on `feat/appointments`, ADR-0006: visits, symptoms with severity and days, questions, share summary), **doctor directory** (doctors from top Bangladesh hospitals; search by division, disease/specialty, hospital; booking info and chamber schedule; online and real-time, fetched from hospital public sources, no doctor data stored on the phone, only a few-minute in-memory cache; reverses the no-network rule for this feature only and needs an ADR first; spec in `doc/backlog.md`), adherence report export (PDF), biometric/PIN app lock, home-screen widget, localization (Bangla first), iOS release, Wear OS.

### Non-goals
- No server, accounts, cloud sync, or multi-device sync. (If ever added, it needs an ADR and a rewrite of the privacy promise.)
- Not a medical device. No dosage recommendations, no diagnosis. Show disclaimer in onboarding and Settings → About.
- No drug database or interaction checks in MVP (free-text names; a licensed DB needs network or a big bundled dataset).
- No remote crash reporting or OTA updates (both need network). Releases ship as signed builds built on the dev machine.

### 1.1 Zero cost, open source only (hard constraint)
The owner builds this for personal day-to-day use and wants **zero recurring and zero required cost**.
- Every library, package, plugin and build tool must be **open source** under a permissive or weak-copyleft license (MIT, Apache-2.0, BSD, ISC, 0BSD, MPL-2.0 for build tooling). No GPL/AGPL in code shipped in the app. Record each direct dependency in `doc/dependencies.md` with its license.
- Every dependency must be **reliable**: repository not archived, a release within the last 12 months, supports the current React Native / Expo SDK, no known unpatched vulnerabilities. Check before adding; reject otherwise (example: Notifee was rejected — archived April 2026).
- No paid or freemium-dependent services: no EAS Build/Submit, Firebase, Sentry, analytics, cloud hosting, paid CI minutes, or "free tier" that can lapse. Builds run locally with Gradle; checks run locally with npm scripts.
- Allowed tools that are free of charge but not open source, because Android development needs them: Android SDK/NDK/emulator, Android Studio. Treat as unavoidable and keep nothing else in that category.
- Known non-zero items to decide consciously: Google Play developer account (one-time USD 25) — avoidable by distributing a signed APK directly or via F-Droid. Apple developer account (USD 99/year) applies only if an iOS release is ever wanted.
- Before adding or upgrading any dependency, run `npm run check:licenses` *(planned)* and update `doc/dependencies.md`.

### 1.2 Lightweight and fast (hard constraint)
- **Release APK under 10 MB** (arm64-v8a build). Checked with `npm run check:size` after `./gradlew assembleRelease`. If a change pushes it over, remove something before merging.
- **No unused libraries.** Every direct dependency must be imported by app code or required by the build/runtime. Before finishing any task, check for dependencies that nothing imports and remove them (`npm uninstall`), then update `doc/dependencies.md`. Peer dependencies of a library count as used only if that library is kept.
- Prefer platform and built-in APIs over packages (e.g. `Intl`, React Native core components, plain React state) when they do the job.
- Release build settings (`plugins/release-size.js`): arm64-v8a + armeabi-v7a (universal APK, ADR-0005: arm64 alone fails to install on 32-bit Android builds), R8 minify, resource shrinking, Hermes. Do not add x86 ABIs without an ADR (each adds several MB).
- Performance targets: cold start to Today screen under 1.5 s on a low-end phone; list screens must stay smooth with a year of dose history (index queries, no full-table reads on startup); no work on the JS thread at startup beyond migrations and a single rescheduling check.
- Prefer fewer, larger-purpose native modules. Every native module adds C++ build time and size, and on Windows long paths.

---

## 2. Tech stack

Verify latest stable versions at scaffold time; pin exact versions in lockfile. Node.js is **tooling only** (npm, scripts, test runner) — there is no Node backend.

| Layer | Choice | Why |
|---|---|---|
| Repo | Single Expo app, npm | No backend → no monorepo needed |
| Mobile | React Native + **Expo (dev builds / prebuild, not Expo Go)**, TypeScript strict | Native modules allowed, fewer native upgrade pains. Built locally with Gradle (no EAS — see 1.1) |
| Navigation | **Own minimal typed stack navigator** (`src/navigation`, ~150 lines, pure reducer + tests). No router/navigation library. | Keeps APK small and avoids native libs (screens, safe-area-context, gesture-handler). Add a screen = one entry in `routes.ts` + one in `screens.tsx` |
| System insets | Local Expo module `modules/window-insets` (Kotlin, ~30 lines) | Android 15+ forces edge-to-edge; replaces react-native-safe-area-context |
| Local DB | SQLite via `expo-sqlite` + Drizzle ORM (+ drizzle-kit migrations bundled in app) | Source of truth for medicines, schedules, dose log |
| UI state | Zustand (small, UI-only); DB reads via hooks/live queries | |
| Forms | react-hook-form + Zod resolver | Zod also validates import files |
| Notifications | **`expo-notifications` + `expo-task-manager`** (ADR-0003). Exact-time `alarmClock` delivery, headless Taken/Snooze/Skip. Its Firebase Messaging dependency is bundled but unused; the release manifest overlay strips `INTERNET` and the c2dm permission. Notifee is excluded (archived). | Local alarms only, no FCM registration, nothing remote. Fallback if size/privacy becomes the priority: small custom Kotlin module. |
| Background work | `expo-background-task` (WorkManager) for window refill; reboot handling depends on notification library choice | |
| Backup | `expo-file-system` (write, read, pick) + `expo-sharing`; AES-256-GCM + scrypt via `@noble/ciphers`/`@noble/hashes` (ADR-0004) | Pure-JS crypto, no native crypto module; format v1 is a public contract with golden-file tests |
| Dates | `@date-fns/tz` (timezone-aware dates only; no other date library) | Needed for DST-correct scheduling |
| i18n | `i18next` | Strings externalized from day one |
| Testing | Jest + React Native Testing Library, Maestro (E2E) | |
| CI/CD | Local scripts are the source of truth (`npm run lint/typecheck/test`, Gradle builds on the dev machine). GitHub Actions workflow is optional (free for public repos; private-repo minutes are limited) | No paid build service |

Android: `minSdkVersion 24` (what Expo SDK 58 supports, ADR-0005; channels exist from 26 and the library skips them below), `targetSdkVersion` = latest required by Google Play (Play enforces a yearly bump).

---

## 3. Repo layout (target)

```
medicare/
├─ CLAUDE.md
├─ src/
│  ├─ App.tsx                 # root: migration gate, navigation provider
│  ├─ navigation/             # stack reducer, routes map, screen registry, Navigator
│  ├─ screens/                # screens (thin; compose features)
│  ├─ domain/                 # PURE TS, no RN imports: schedule expansion, dose planning,
│  │                          #   missed-dose rules, backup schema (Zod). Most tests live here.
│  ├─ db/                     # Drizzle schema, migrations, repositories
│  ├─ features/               # medications/, schedule/, doses/, history/, settings/, backup/
│  ├─ notifications/          # notification-library wrapper: channels, scheduler, handlers, reschedule, health checks
│  ├─ components/             # shared UI
│  └─ lib/                    # time, i18n, logger, config
├─ plugins/                   # Expo config plugins (manifest permissions, release permission overlay, receivers)
├─ e2e/                       # Maestro flows
├─ .github/workflows/
└─ doc/                       # Documentation + progress tracking (see "Documentation and tracking")
   ├─ README.md               # index of all docs
   ├─ progress.md             # phase checklist, status, next steps — update every working session
   ├─ changelog.md            # dated log of what changed and why
   ├─ architecture.md         # living architecture notes (DB, scheduling, notifications)
   ├─ testing.md              # device test matrix + results
   └─ adr/                    # ADRs: NNNN-title.md
```

Feature folders own their screens' logic, hooks, and tests. Cross-feature imports go through the feature's `index.ts`. Screens never call the notification library or raw SQL directly.

---

## 4. Architecture

### 4.1 Local-only data
- SQLite on device is the only store. No sync, no outbox, no tombstones, no server clock — simpler, but **data loss on uninstall/phone loss is the main risk**; mitigate with backup UX (see 4.5).
- Primary keys: UUIDv7 (or ULID) strings — sortable, and makes import/merge safe.
- Migrations are versioned and run at app start inside a transaction; never edit a shipped migration. Test upgrade paths from every released schema version (fixture DBs in tests).
- Soft-delete only for medicines that have dose history (archive); hard-delete cascades to schedules and future doses; past doses keep a denormalized `medication_name` snapshot so history stays readable.

### 4.2 Schedule model and time handling (the hard part — get this right)
- A **schedule** stores *local wall-clock times* (`"08:00"`) plus a repeat rule and start/end dates. It does **not** store UTC instants.
- Occurrences are **expanded** into concrete instants by a pure function in `src/domain` (`expandOccurrences(schedule, fromDate, toDate, timeZone)`), 100% unit tested, including DST gaps/overlaps.
- Timezone policy: default is **floating local time** (8 AM stays 8 AM when user travels). Re-expand and reschedule on timezone-change event and on app foreground.
- `dose_events` rows are materialized for a rolling window (today → +14 days) with: `scheduled_at` (UTC instant), `status` (`pending|taken|skipped|missed|snoozed`), `acted_at`, `snoozed_until`.
- Editing a schedule: future `pending` doses regenerated; past doses and statuses are immutable history.
- Manual device clock changes: treat `TIME_SET` like a timezone change → full reschedule.

### 4.3 Notification reliability (Android) — critical path
With no server, **the local alarm is the only line of defense**. Missed reminders = product failure. Design for these facts:
1. **Exact timing**: trigger notifications (library per open decision 1) with `alarmManager: { type: SET_EXACT_AND_ALLOW_WHILE_IDLE }`. Android 12+ needs `SCHEDULE_EXACT_ALARM`; Android 14+ denies it by default for new installs. Google Play limits `USE_EXACT_ALARM` to alarm/calendar apps — **do not assume medication reminders qualify**. Plan: request `SCHEDULE_EXACT_ALARM`, check `canScheduleExactAlarms`, deep-link user to the settings page, fall back to inexact with a visible warning banner. Revisit with Play policy in Phase 4.
2. **Android 13+**: runtime `POST_NOTIFICATIONS`. Ask in context (after first schedule is created), not on cold start. Permanent denial → settings deep link.
3. **Reboot / app update / timezone / clock change**: alarms are cleared on reboot. Ensure boot receiver is merged (`RECEIVE_BOOT_COMPLETED`) and handle `TIMEZONE_CHANGED`, `TIME_SET`, `MY_PACKAGE_REPLACED` → `rescheduleAll()`.
4. **Pending alarm budget**: schedule a rolling window only (next ~7 days or max ~60 triggers), refill on app open, on action tap, and from a periodic background task. Never schedule a whole 6-month course up front.
5. **OEM battery killers** (Xiaomi, Oppo, Vivo, Huawei, Samsung): onboarding "reliability check" — exact alarm status, notification permission, battery-optimization exemption (deep-link settings; if using `ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, justify in Play declaration), per-OEM autostart guidance. Persistent "Reminders may be unreliable" banner if checks fail.
6. **Channels**: `dose_reminders` (high importance, sound, vibrate), `missed_doses`, `general`. Importance cannot be raised in code after creation — get it right in the first release.
7. **Action buttons** (Taken / Snooze / Skip) handled by a headless handler registered at app entry (background event handler of the chosen library) — must write SQLite without launching UI. Handler and UI share the same repository layer.
8. **Lock-screen privacy**: setting to hide medicine name (`"Time for your medicine"`). Default: show name.
9. **Self-check on every app open**: compare expected pending triggers (from DB) with `getTriggerNotificationIds()`; repair drift silently. Show a "missed while app was closed" summary if doses went past without action.
10. **Local diagnostics screen** (no network): permission states, next trigger time, pending count, last reschedule reason, delivered-vs-acted counts. User can export a redacted log file to share with support manually.

### 4.4 Privacy and security (health data = sensitive)
- Release manifest keeps `INTERNET` **only for the optional workout map and its country downloads** (ADR-0007, ADR-0008); `plugins/release-permissions.js` writes a release-only manifest overlay that removes the unused permissions (push registration, draw-over-apps, legacy storage). Do NOT use `android.blockedPermissions`, it strips debug builds too and breaks Metro. No other code may make network calls. `npm run check:manifest` verifies the config and, when a release APK exists, inspects it with `aapt2`.
- No analytics, ad, or crash SDKs. Audit every new dependency for network calls / bundled trackers.
- Play Data Safety form: *no data collected, no data shared*. State it plainly in store listing.
- `allowBackup=false` by default — otherwise Google Auto Backup may upload the DB (decision in 9). Explicit backup rules if enabled.
- Optional local protection: app lock (PIN/biometric via `expo-local-authentication`), `FLAG_SECURE` toggle, SQLite encryption (SQLCipher) evaluated in Phase 4 ADR.
- Never log medicine names or notes, even locally, except in the user-triggered diagnostics export where names are redacted by default.
- Import files are untrusted input: validate with Zod schema + version field, size limit, transactional apply, never execute anything from them.
- Dependencies: Dependabot + `npm audit` in CI; lockfile committed.
- Only if publishing to Google Play: Data Safety, Health apps declaration, exact-alarm declaration, privacy policy URL (still required even with no data collection), medical disclaimer. Prepare in Phase 4, not at submission time.

### 4.5 Backup and restore
- Export: single JSON (`{ app, schemaVersion, exportedAt, medications[], schedules[], doseEvents[], appointments[], appointmentSymptoms[], appointmentQuestions[], settings }`, schemaVersion 2 (version 1 files are still read)), optionally encrypted with user passphrase (AES-GCM + KDF; parameters in ADR). Saved via share sheet / Storage Access Framework so user chooses Drive, WhatsApp, local storage, etc.
- Import: validate → preview counts → choose *replace* or *merge (by id)* → apply in one transaction → `rescheduleAll()`.
- UX nudges: banner "Last backup: never / N days ago" on Settings and gentle reminder (a local notification, opt-in) every 30 days.
- Backup format is a public contract: version it, keep old-version importers forever, golden-file tests.

### 4.6 Data model (SQLite, initial; evolve via migrations)
```
medications   id, name, kind ('medicine'|'task'), form, strength_value, strength_unit, notes, color, stock_count,
              archived_at, created_at, updated_at
schedules     id, medication_id, times_json ("HH:mm"[]), repeat_type, repeat_interval, weekdays_json,
              dose_amount, dose_unit, meal_relation, start_date, end_date, timezone_mode, created_at, updated_at
dose_events   id, schedule_id, medication_id, medication_name_snapshot, scheduled_at (UTC ms), status,
              acted_at, snoozed_until, updated_at
appointments  id, doctor_name, specialty, location, phone, reason, date, time, notes, visit_notes, status, reminders_json, created_at, updated_at
appointment_symptoms   id, appointment_id, text, severity, started_on, position, created_at
appointment_questions  id, appointment_id, text, asked, answer, position, created_at
settings      key, value_json                 -- grace window, snooze minutes, lock-screen privacy, theme, ...
notif_state   key, value_json                 -- last reschedule time/reason, diagnostics counters
```
Indexes: `dose_events(scheduled_at)`, `dose_events(medication_id, scheduled_at)`, `schedules(medication_id)`.

---

## 5. Conventions

### Code
- TypeScript `strict`, no `any` (use `unknown` + narrowing). ESLint + Prettier enforced in CI. `noUncheckedIndexedAccess` on.
- Never hand-roll date math; never use `new Date("YYYY-MM-DD")` for local dates.
- Instants stored as UTC epoch ms; wall-clock times as `"HH:mm"`; dates as `"YYYY-MM-DD"`.
- Pure logic (`src/domain`) has zero React Native/Expo imports so it runs under plain Jest.
- Native calls (notifications, file system, alarms) wrapped in `src/notifications/` or feature services; screens depend on those, not on libraries.
- Comments explain *why*, not *what*. No dead code, no TODO without an issue reference.

### UI/UX
- Accessibility is a requirement: min touch target 48dp, TalkBack labels, contrast AA, dynamic font scaling, no color-only status. Users skew older.
- Large, clear Today screen; one-tap Taken. Light/dark.
- All user-visible strings via i18n from day one, even if English-only at launch.
- Empty states and first-run onboarding explain: offline-only, backup responsibility, reliability setup.

### Git
- Trunk-based, short-lived branches `feat/…`, `fix/…`, `chore/…`. Conventional Commits. PRs require green CI. Squash merge.
- ADR in `doc/adr/` for any decision costly to reverse (DB encryption, backup format, notification approach).

### Definition of done (per feature)
1. Unit tests for domain logic; component/integration tests for repositories; Maestro happy path for user-facing flows.
2. Works in airplane mode (it must always — and release build has no network permission).
3. Verified on a **real low-end Android device** (not only emulator), incl. app killed + screen off for notification features.
4. Accessibility pass (TalkBack).
5. No new lint/type errors; migration tested from previous schema; CLAUDE.md updated.

---

## 6. Commands *(planned — create in Phase 0)*

```bash
npm install
npm start                     # Expo dev client bundler
npm run android                   # build + run dev build on device/emulator
npm test                      # Jest (domain logic first)
npm run test:domain               # fast pure-logic tests — run these most
npm run lint && npm run typecheck
npm run db:generate               # drizzle-kit: new migration from schema change
npm run check:manifest            # verify release permission overlay; reports INTERNET (map only)
npm run e2e                       # Maestro flows
npm run android                                   # debug build onto emulator/device
cd android && ./gradlew assembleRelease           # release APK, signed with your own keystore (Phase 4)
cd android && ./gradlew bundleRelease             # AAB, only if publishing to Play
```

No env vars or secrets needed (no backend, no API keys). Release signing keystore is generated locally, kept outside the repo, and backed up by the owner (losing it means no more updates under the same app ID).

---

## 7. Roadmap

Each phase ends with something runnable on a real device.

**Phase 0 — Foundations**
Expo dev build boots, TS/ESLint/Prettier, Jest, CI (lint, typecheck, test), `src/domain` skeleton, INTERNET blocked in release + manifest check, ADR-0001 stack.

**Phase 1 — Core local app**
SQLite schema + migrations, medication CRUD, schedule editor (times, repeat, period), `expandOccurrences` fully tested, Today view, dose log (taken/skip), history calendar.

**Phase 2 — Notifications (highest risk, do early)**
Notification library spike (expo-notifications vs react-native-notify-kit; ADR), channels, permission flows, rolling-window scheduler, background action buttons, boot/timezone/clock reschedule, snooze, missed detection, startup self-check, reliability-check screen, diagnostics screen. Test matrix: Pixel + Samsung + Xiaomi/Oppo, Android 8 / 11 / 13 / 14 / 15, killed app, Doze, reboot, DST/timezone change.

**Phase 3 — Backup, restore, safety nets**
Export/import (plain + encrypted), merge/replace, backup-age nudges, golden-file tests, migration upgrade tests, optional app lock.

**Phase 4 — Production hardening and release**
SQLCipher decision, i18n pass (English + Bangla), accessibility audit, perf on low-end devices, Play declarations (only if publishing to Play), privacy policy, store listing, internal → closed testing (20 testers × 14 days for new personal accounts) → production. Staged rollout 5%→100%.

**Phase 5 — Extras**
Stock tracking + refill reminders, multiple local profiles, PDF adherence report, widget.

**Phase 6+ — Growth**
iOS release (64-pending-notification cap already handled by rolling window; research critical alerts), Wear OS.

---

## 8. Open decisions (resolve via ADR before the phase that needs them)

| # | Question | Needed by | Leaning |
|---|---|---|---|
| 1 | ~~Notification library~~ **Decided: `expo-notifications` (ADR-0003).** Still to verify on real devices: killed-app action buttons, OEM alarm deferral | Phase 2 | Done |
| 2 | Exact-alarm permission strategy vs Play policy | Phase 2/4 | `SCHEDULE_EXACT_ALARM` + guided settings flow |
| 3 | Encrypt local DB (SQLCipher)? | Phase 4 | Yes if perf and Expo support OK |
| 4 | Allow Google Auto Backup of the DB (convenience) vs `allowBackup=false` (strict privacy)? | Phase 3 | Off; file export is the backup path. Revisit if users lose data |
| 5 | Floating vs fixed timezone default | Phase 1 | Floating |
| 6 | ~~Export encryption~~ **Decided: scrypt + AES-256-GCM via @noble (ADR-0004)** | Phase 3 | Done |
| 7 | Distribution: signed APK sideload / F-Droid (free) vs Google Play (one-time USD 25 developer fee, not zero cost) | Phase 4 | Sideload APK for personal use; decide on Play only if you want store distribution |
| 8 | Target markets and languages | Phase 4 | English + Bangla |

---

## 9. Working agreements for Claude

- Read this file first each session. Keep it accurate: when a decision is made or a command is added, update the relevant section in the same change.
- Plan before building: for any non-trivial feature, propose a short plan (files, data changes, test approach) and wait for approval.
- Do not scaffold or install beyond the current phase. Do not add dependencies without stating why and checking maintenance status **and that it makes no network calls**.
- **Documentation and tracking live in `doc/` (singular).** Every working session: tick items in `doc/progress.md`, append a dated entry to `doc/changelog.md`, update `doc/architecture.md` / `doc/testing.md` when behavior or test results change, and add an ADR for costly-to-reverse decisions. Code change without matching doc update is not done.
- Local storage is **SQLite on the user's device** (`expo-sqlite`), nothing else holds user data.
- Size gate (see 1.2): keep the release APK under 10 MB, remove any dependency nothing imports, and report the size delta of any new dependency.
- Dependency gate (see 1.1): before adding a package or tool, state its license, last release date, archived/maintained status and any paid tier; only add if open source, maintained, and free. Update `doc/dependencies.md`. Never suggest paid services as the plan.
- UI rules: colors only from `src/components/palette.ts` roles (never a hex in a screen); strings only via `useT()` and both `en.ts` and `bn.ts`; dates via `formatLocalDate`/`localizeDigits`. See `doc/design.md`.
- Never add networking code, backend, analytics, or crash-reporting SDKs. Offline-only is a hard constraint.
- Notification and schedule code: write failing tests first; these are the product's core promise.
- Never commit keystores or signing credentials.
- Do not claim a notification feature works until verified on a real device with app killed. Say what was and was not tested.
- Prefer boring, well-maintained libraries. Flag anything with no release in 12 months.

## 10. License and publishing

- The code is public at https://github.com/5pace4/medicare under the **PolyForm Noncommercial License 1.0.0** (`LICENSE`): free for noncommercial use, no commercial use. Source-available, not OSI open source (ADR-0005). Dependencies must still be open source (1.1).
- The latest installable APK lives in `apk/` (`medicare-latest.apk` + `VERSION.md` with size and SHA-256). Replace it when a new build is shared; keep only the latest. Keep an older APK (named `medicare-<version>.apk`) only when the app version number changes, not for small changes. It is signed with the Expo debug key until a release keystore exists (Phase 4).
- Git commits carry no AI attribution lines (owner's instruction). Use the repo-local author identity, not a company email.
