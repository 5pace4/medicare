# ADR-0005: Release ABIs (arm64 + 32-bit ARM) and project license

Status: accepted · Date: 2026-11-28 · Supersedes the "arm64-v8a only" rule in CLAUDE.md 1.2

## Context

The first test APKs contained native code for `arm64-v8a` only. On an Android 13 phone the installer answered "App not installed as app isn't compatible with your phone". Android 13 is well inside the app's range (`minSdkVersion` 24), so the cause was the CPU architecture: many budget phones ship a 32-bit Android build (including Android Go editions) even when the chip is 64-bit, and such a phone can only run `armeabi-v7a` code.

The app is meant for ordinary people on whatever phone they have, so "works on old and new phones" outweighs the size budget.

## Decision

- Release builds ship `arm64-v8a` and `armeabi-v7a` in one universal APK (`plugins/release-size.js`, `reactNativeArchitectures`). One file installs on every ARM phone, old or new, and testers never have to pick a variant.
- `x86` and `x86_64` stay out. They only matter for emulators and a few Chromebooks, and each ABI adds several MB. Debug builds for the emulator still build x86_64 when asked (`-PreactNativeArchitectures=x86_64`).
- Supported Android versions: 7.0 (API 24) up to the newest. Target SDK 36, compiled against 37, run on an Android 17 emulator. The older goal of "minimum 26" in CLAUDE.md is relaxed to 24: that is what Expo SDK 58 supports, and notification channels (26+) are skipped by the library on 24/25. Android 7 and 8 have not been tested.

## Consequences

- The APK grows by roughly the size of the 32-bit native libraries (the 10 MB budget was already exceeded; size work stays deferred).
- 32-bit builds are slower and use more memory on very low-end phones; scrypt-based backup encryption may be noticeably slow there (to be measured).
- If a future size push needs to drop 32-bit again, publish per-ABI APKs next to the universal one instead of silently breaking installs.

## License of the project

The source is published under the **PolyForm Noncommercial License 1.0.0**: anyone may read, run, modify and share it for noncommercial purposes; commercial use is not allowed. This is "source-available", not "open source" in the OSI sense (the Open Source Definition forbids restricting commercial use). The owner chose the noncommercial restriction knowingly. Dependencies must still be open source (CLAUDE.md 1.1): the project license applies to our own code only. Contributions are accepted under the same license (CONTRIBUTING.md); there is no contributor license agreement, so relicensing later would need contributors' consent.
