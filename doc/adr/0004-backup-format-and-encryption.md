# ADR-0004: Backup file format, encryption and restore semantics

Status: accepted · Date: 2026-11-28 · Closes open decision #6 (and confirms #4)

## Context

Data lives only on the phone, so a lost or reset phone loses the medication history. The backup file is the only recovery path (Google Auto Backup stays off, decision #4). The file contains health data, may be sent through Drive or WhatsApp, and must still open years from now. Constraints: offline, open source, zero cost, small APK, no unused libraries.

## Decision

**File format (public contract).** One JSON document: `{ app: "medicare", schemaVersion: 1, exportedAt, medications[], schedules[], doseEvents[], settings }`. Schedules carry `times` and `weekdays` as real arrays (not the DB's JSON text). Only preferences travel (`theme`, `language`, `reminder_lead_minutes`); device state (time zone, last backup time, notification bookkeeping) does not. A version-1 reader stays forever: `src/domain/backup.ts` validates with Zod, bounds every array and string, drops dangling references (history keeps its name snapshot) and ignores unknown settings. A golden v1 file in `src/domain/__tests__/fixtures/` must always import. A new format means `schemaVersion: 2` plus a second reader; version 1 is never edited.

**Encryption (optional, passphrase).** scrypt (N=2^15, r=8, p=1, 16-byte salt, NFKC-normalized passphrase) derives a 256-bit key; AES-256-GCM with a random 12-byte nonce encrypts the JSON; a fixed AAD string binds the ciphertext to this format. The wrapper is `{ app, encrypted: true, format: 1, kdf{name,N,r,p,salt}, cipher, nonce, ciphertext }` (base64). KDF cost is stored in the file, so it can be raised later without breaking old backups; on import it is bounded (N ≤ 2^16, r ≤ 8, p ≤ 2) so a hostile file cannot demand gigabytes. GCM authenticates, so a wrong passphrase or a modified file fails the same way ("wrong passphrase or file changed"). Minimum passphrase length 8; it cannot be recovered, and the UI says so.

**Libraries.** `@noble/ciphers` and `@noble/hashes` (MIT, pure JS, independently audited, maintained by one author with a long record, no native code, no network). Chosen over a native module (more build and size cost, more Windows long-path trouble) and over `expo-crypto` (no AES). The cost is speed: scrypt in pure JS is slower than native. `asyncTick` keeps the UI responsive and a progress percentage is shown. Revisit the cost parameter after measuring on a low-end phone.

**File I/O.** `expo-file-system` (write to cache, read the picked file, and its built-in `File.pickFileAsync` picker) and `expo-sharing` (Android share sheet). `expo-document-picker` was rejected as redundant. The share sheet needs a real file, so a plaintext copy sits in the app-private cache; it is purged before each export and when the backup screen opens or closes.

**Restore semantics.** Validate, then preview counts, then apply in one transaction (all or nothing), then re-run dose maintenance (re-materialize the 14-day window, mark overdue doses missed); reminders resync from the live query.

- _Replace_: delete all medicines, schedules and doses, insert the file, apply its preferences.
- _Merge_: rows whose id already exists are kept untouched; only new ids are added; preferences are not touched. A medicine already on the phone keeps its own schedule, and the file's doses for it are attached to that schedule, so the unique `(schedule, time)` index prevents duplicates.
- No conflict resolution by `updatedAt`: merge never overwrites. This is simple and safe; a "newest wins" mode can be added later without a format change.

## Consequences

- The format and its readers are a permanent maintenance obligation (golden files for every released version).
- Pure-JS scrypt at N=2^15 takes seconds on a low-end phone; needs measuring on a real device (not done).
- Passphrase loss means data loss for that file. Plain export remains available for users who prefer that.
- The restore path is tested on a real SQLite engine (`src/db/testing/test-db.ts`, Node's `node:sqlite` with the app's migrations), including rollback, chunked inserts and merge de-duplication. CI must run Node 22.16+ (`setReturnArrays`).
- Backup reminders are an in-app card on Today (shown when the last backup is missing or older than 30 days), not a notification. An opt-in 30-day local notification is not built.
