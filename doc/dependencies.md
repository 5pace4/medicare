# Dependency register

Policy (CLAUDE.md 1.1): open source, maintained, zero cost. Update this file whenever a dependency is added, removed or replaced. Automated check: `npm run check:licenses`.

Last audited: 2026-11-27 — 984 unique installed packages, all permissive or weak-copyleft.

## Direct runtime dependencies

| Package                       | License    | Purpose                                                                                                                          |
| ----------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------- |
| expo, expo-splash-screen      | MIT        | App framework, native splash                                                                                                     |
| expo-sqlite                   | MIT        | On-device SQLite (the only data store)                                                                                           |
| expo-notifications            | MIT        | Local exact-time dose reminders, channels, action buttons (ADR-0003). Bundles Firebase Messaging; unused, no INTERNET in release |
| expo-task-manager             | MIT        | Runs the Taken/Snooze/Skip handler headlessly when the app is killed                                                             |
| expo-location                 | MIT        | GPS fixes and the "Recording" foreground service for walk/run/cycle tracking (58.0.24, released 2026-12). Foreground permission only; no background location. Uses Google Play Services location when present, else the system provider; no network calls |
| react-native-view-shot        | MIT        | Turns the workout share card into a PNG on the phone (6.1.1, the Expo SDK 58 version; 6.4.0 released 2026-11-28). No network calls; about 260 KB of source |
| expo-crypto                   | MIT        | Random bytes for UUIDv7 and backup salts/nonces                                                                                  |
| expo-file-system              | MIT        | Write the backup file to cache, read and pick a file to restore                                                                  |
| expo-sharing                  | MIT        | Android share sheet for the backup file                                                                                          |
| @noble/ciphers, @noble/hashes | MIT        | AES-256-GCM and scrypt for passphrase-encrypted backups (pure JS, audited, ADR-0004)                                             |
| expo-localization             | MIT        | Device timezone/locale                                                                                                           |
| react-native-svg              | MIT        | Line icons and the progress ring (15.16.0). Plain drawing, no network; adds a small native module                                |
| @maplibre/maplibre-react-native | MIT      | Vector map engine for the workout map (11.5.2, released 2026-12-01, maintained). Draws a downloaded country file or the online map. Adds MapLibre Native (BSD-2) and about 8 MB to the APK. Network use: only the tile and style requests of the online map; none for a downloaded file. Pulls in `@maplibre/maplibre-gl-style-spec` (ISC, types only in our code). |
| react, react-native           | MIT        | UI runtime                                                                                                                       |
| drizzle-orm                   | Apache-2.0 | SQLite query layer                                                                                                               |
| zod                           | MIT        | Validation                                                                                                                       |
| @date-fns/tz                  | MIT        | Date and timezone math                                                                                                           |
| i18next                       | MIT        | Localization                                                                                                                     |

## Dev dependencies

| Package                                       | License    | Purpose              |
| --------------------------------------------- | ---------- | -------------------- |
| typescript                                    | Apache-2.0 | Type checking        |
| eslint, eslint-config-expo, prettier          | MIT        | Lint and format      |
| jest, jest-expo, @types/jest, @types/react    | MIT        | Tests and types      |
| drizzle-kit                                   | MIT        | Migration generation |
| babel-preset-expo, babel-plugin-inline-import | MIT        | Build transforms     |

## Build tooling (free of charge, not all open source)

| Tool                         | Status                              | Note                               |
| ---------------------------- | ----------------------------------- | ---------------------------------- |
| Node.js, npm                 | open source                         |                                    |
| Gradle, Kotlin, CMake, ninja | open source                         |                                    |
| Android Studio               | free, built on open-source IntelliJ | needed only to manage SDK/emulator |
| Android SDK / NDK / emulator | free of charge, Google license      | unavoidable for Android builds     |

## Flagged items

| Item                                                                                        | Why flagged                                                                                                               | Decision                                                                  |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `lightningcss` (MPL-2.0), transitive via Expo tooling                                       | Weak copyleft, file-level                                                                                                 | Accepted: build tooling only, unmodified, not shipped in the app          |
| `caniuse-lite` (CC-BY-4.0), transitive                                                      | Data license                                                                                                              | Accepted: build-time data                                                 |
| `expo-router`, `react-native-screens`, `-reanimated`, `-gesture-handler`, `-worklets` (MIT) | Still present in node_modules only as peers of `@expo/cli` (dev tooling); not direct deps and not autolinked into the app | Accepted; verify with `expo-modules-autolinking` after dependency changes |
| Notifee (`@notifee/react-native`)                                                           | **Rejected**: repository archived April 2026, last release Dec 2024                                                       | Notification library is an open decision (CLAUDE.md section 8, #1)        |
| EAS Build / Submit / Update                                                                 | Proprietary cloud service with free tier that can lapse                                                                   | **Not used.** Build locally with Gradle                                   |
| Google Play developer account                                                               | One-time USD 25                                                                                                           | Optional; sideload or F-Droid is free                                     |

## Candidate dependencies (not installed)

| Package                 | License          | Maintenance                                                          | Status                                                                        |
| ----------------------- | ---------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| expo-notifications      | MIT              | Maintained by Expo, ships with SDK                                   | Spike first in Phase 2                                                        |
| react-native-notify-kit | check at install | Community fork of Notifee; claims Invertase endorsement (unverified) | Fallback candidate; verify license, activity, RN 0.88 support before adopting |
| Maestro (E2E)           | Apache-2.0       | Active                                                               | Use CLI only; Maestro Cloud is paid and not allowed                           |


## Map data and assets (not npm packages)

- **Medicine name list:** `src/lib/medicine-catalog.json`, hand-compiled from common brand and generic names (names only, no data taken from a database or website). No dependency.

- **Map data:** OpenStreetMap contributors (ODbL), shown with the credit "© OpenMapTiles © OpenStreetMap contributors". Country files are built on the dev machine with Planetiler 0.11.2 (Apache-2.0, build tool only, not shipped) from Geofabrik extracts and published as release files of the project repository.
- **PMTiles converter:** go-pmtiles 1.31.2 (BSD-3-Clause), build tool only, not shipped.
- **Fonts in the app:** Noto Sans Regular, Bold and Italic glyph ranges in `assets/map/glyphs` (SIL OFL 1.1), taken from OpenFreeMap's font files.
- **Style and icons:** the "Liberty" look and its sprite in `assets/map/sprite` and `src/lib/map-style-offline.json`, taken from OpenFreeMap. Licence of the style and sprite files still to be confirmed against the OpenFreeMap repository before a public release.
